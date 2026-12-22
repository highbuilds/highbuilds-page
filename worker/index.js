// HighBuilds Worker — serves the static site (dist/) and the chat API.
//
// wrangler.jsonc routes only /api/* through this code (`run_worker_first`);
// every other request is answered straight from the assets, so a problem in
// the chat can never take the site down. (Copied from the old site's repo,
// highbuilds/highbuilds-preview, without its preview.highbuilds.com login.)
//
//   GET  /api/chat           → health check: { ok, provider }
//   POST /api/chat           → streams Kaleina's reply as server-sent events
//                              (`topic: 'kevin'` → she answers about that
//                              team member from their CV, profiles.js)
//   POST /api/chat/feedback  → 👍/👎 on a reply (stored only if CHAT_LOGS exists)
//
// Bindings (see worker/README.md): AI, CHAT_LIMITER (per-IP rate limit),
// CHAT_BUDGET (daily neuron cap, budget.js) and, optionally, CHAT_LOGS (KV
// with conversations and feedback).

import { SYSTEM_PROMPT } from './knowledge.js';
import { PROFILE_PROMPTS } from './profiles.js';
import { pickProvider, streamReply, RefusalError, workersAIModel, WORKERS_AI_MAX_TOKENS } from './llm.js';
import { createMarkerParser } from './markers.js';
import { estimateNeurons, reserveNeurons, tokensFromChars } from './budget.js';

export { ChatBudget } from './budget.js';

const MAX_BODY_BYTES = 40_000;
const MAX_TURNS = 16;          // history sent to the model
const MAX_CHARS = 1_500;       // per message
const LOG_TTL = 60 * 60 * 24 * 90;

const COPY = {
  es: {
    busy: 'Estoy atendiendo a mucha gente a la vez. Dame un momento o sigue con el equipo por WhatsApp.',
    error: 'Se me cruzaron los cables y no pude responder. Inténtalo otra vez o escríbele al equipo por WhatsApp.',
    refusal: 'Con eso no te puedo ayudar por aquí, pero el equipo sí puede orientarte por WhatsApp.',
    offline: 'El chat no está disponible en este momento. Escríbele al equipo por WhatsApp.',
    rate: 'Vas muy rápido. Espera unos segundos y vuelve a escribir.',
    quota: 'Por hoy ya atendí todas las conversaciones que puedo. Escríbele al equipo por WhatsApp y te responden.',
  },
  en: {
    busy: 'I\'m talking to a lot of people right now. Give me a moment or continue with the team on WhatsApp.',
    error: 'My wires got crossed and I couldn\'t answer. Try again or message the team on WhatsApp.',
    refusal: 'I can\'t help with that here, but the team can point you in the right direction on WhatsApp.',
    offline: 'The chat isn\'t available right now. Message the team on WhatsApp.',
    rate: 'You\'re going a bit fast. Wait a few seconds and try again.',
    quota: 'I\'ve handled all the conversations I can for today. Message the team on WhatsApp and they\'ll reply.',
  },
};

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/')) {
      // The portfolios (kevin.highbuilds.com) call the chat from their own
      // origin: answer the preflight and let allowed origins read the reply.
      const cross = crossOrigin(request, env, url);
      if (request.method === 'OPTIONS') {
        return new Response(null, { status: cross ? 204 : 403, headers: cross ? corsHeaders(cross) : {} });
      }
      const response = await route(request, env, ctx, url);
      if (cross) for (const [k, v] of Object.entries(corsHeaders(cross))) response.headers.set(k, v);
      return response;
    }
    return env.ASSETS ? env.ASSETS.fetch(request) : new Response('Not found', { status: 404 });
  },
};

function route(request, env, ctx, url) {
  if (url.pathname === '/api/chat') return handleChat(request, env, ctx, url);
  if (url.pathname === '/api/chat/feedback') return handleFeedback(request, env, ctx, url);
  return json({ error: 'not_found' }, 404);
}

// --- /api/chat ----------------------------------------------------------------

async function handleChat(request, env, ctx, url) {
  if (request.method === 'GET') {
    return json({ ok: true, provider: pickProvider(env) });
  }
  if (request.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);
  if (!originAllowed(request, env, url)) return json({ error: 'forbidden' }, 403);

  const input = await readJson(request);
  const lang = input?.lang === 'en' ? 'en' : 'es';
  const copy = COPY[lang];
  const messages = cleanMessages(input?.messages);
  if (!messages) return json({ error: 'bad_request' }, 400);

  if (env.CHAT_LIMITER) {
    const ip = request.headers.get('cf-connecting-ip') || 'unknown';
    const { success } = await env.CHAT_LIMITER.limit({ key: ip });
    if (!success) return json({ error: 'rate_limited', message: copy.rate }, 429);
  }

  const provider = pickProvider(env);
  if (!provider) return json({ error: 'unavailable', message: copy.offline }, 503);

  const session = cleanId(input.session);
  const page = typeof input.page === 'string' ? input.page.slice(0, 120) : '/';
  const context = `Contexto de esta conversación: el visitante está en la página "${page}" y el sitio se muestra en ${lang === 'en' ? 'inglés' : 'español'}.`;
  const system = (typeof input?.topic === 'string' && Object.hasOwn(PROFILE_PROMPTS, input.topic))
    ? PROFILE_PROMPTS[input.topic]
    : SYSTEM_PROMPT;

  // Free tier guard: reserve the worst case before calling Workers AI. If the
  // counter can't be reached, don't call the model at all (never risk a bill).
  let budget = null;
  const usage = {};
  const model = provider === 'workers-ai' ? workersAIModel(env) : '';
  const inputChars = system.length + context.length
    + messages.reduce((n, m) => n + m.content.length, 0);
  if (provider === 'workers-ai') {
    try {
      budget = await reserveNeurons(env, estimateNeurons(model, inputChars, WORKERS_AI_MAX_TOKENS));
    } catch (err) {
      console.error('budget error', err?.message || err);
      return json({ error: 'unavailable', message: copy.offline }, 503);
    }
    if (!budget.ok) return json({ error: 'quota', message: copy.quota }, 429);
  }

  const { readable, writable } = new TransformStream();
  const writer = writable.getWriter();
  const encoder = new TextEncoder();
  const abort = new AbortController();
  let clientGone = false;
  const send = (event) => {
    if (clientGone) return;
    writer.write(encoder.encode(`data: ${JSON.stringify(event)}\n\n`)).catch(() => {
      // visitor closed the tab: stop paying for tokens nobody will read
      clientGone = true;
      abort.abort();
    });
  };

  const run = async () => {
    const parser = createMarkerParser(send);
    let reply = '';
    try {
      for await (const chunk of streamReply(provider, env, {
        system, context, messages, signal: abort.signal, usage,
      })) {
        parser.push(chunk);
      }
      reply = parser.end();
      if (!reply) throw new Error('empty reply');
    } catch (err) {
      reply = parser.end();
      if (!clientGone) {
        console.error('chat error', provider, err?.status || '', err?.message || err);
        const status = err?.status;
        // Workers AI error 4006 = free daily neuron allocation used up
        const outOfQuota = /4006|daily free allocation/i.test(String(err?.message || err));
        const message = err instanceof RefusalError ? copy.refusal
          : outOfQuota ? copy.quota
          : status === 429 || status === 529 ? copy.busy
          : copy.error;
        send({ t: 'error', v: message });
        send({ t: 'card', v: 'whatsapp' });
      }
    }
    send({ t: 'fin' });
    await writer.close().catch(() => {});

    if (budget) {
      const outTokens = usage.outTokens || tokensFromChars(usage.outChars || 0);
      await budget.settle(estimateNeurons(model, inputChars, outTokens));
    }

    if (env.CHAT_LOGS && session && reply) {
      await env.CHAT_LOGS.put(`chat:${session}`, JSON.stringify({
        updated: new Date().toISOString(), page, lang, provider,
        messages: [...messages, { role: 'assistant', content: reply }],
      }), { expirationTtl: LOG_TTL, metadata: { updated: Date.now(), page } }).catch(() => {});
    }
  };

  if (ctx?.waitUntil) ctx.waitUntil(run()); else run();

  return new Response(readable, {
    headers: {
      'content-type': 'text/event-stream; charset=utf-8',
      'cache-control': 'no-store',
      'x-accel-buffering': 'no',
      'x-content-type-options': 'nosniff',
    },
  });
}

// --- /api/chat/feedback -------------------------------------------------------

async function handleFeedback(request, env, ctx, url) {
  if (request.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);
  if (!originAllowed(request, env, url)) return json({ error: 'forbidden' }, 403);
  const input = await readJson(request);
  const session = cleanId(input?.session);
  const index = Number.isInteger(input?.index) ? input.index : -1;
  if (!session || index < 0 || typeof input.useful !== 'boolean') {
    return json({ error: 'bad_request' }, 400);
  }
  if (env.CHAT_LOGS) {
    const write = env.CHAT_LOGS.put(`feedback:${session}:${index}`, JSON.stringify({
      at: new Date().toISOString(),
      useful: input.useful,
      reply: typeof input.reply === 'string' ? input.reply.slice(0, MAX_CHARS) : '',
    }), { expirationTtl: LOG_TTL, metadata: { useful: input.useful } }).catch(() => {});
    if (ctx?.waitUntil) ctx.waitUntil(write); else await write;
  }
  return new Response(null, { status: 204 });
}

// --- helpers ------------------------------------------------------------------

// Browsers always send Origin on POST. Accept the Worker's own origin (covers
// preview URLs) plus whatever ALLOWED_ORIGINS lists.
function originAllowed(request, env, url) {
  const origin = request.headers.get('origin');
  if (!origin) return false;
  return origin === url.origin || listedOrigin(origin, env);
}

function listedOrigin(origin, env) {
  return (env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean)
    .includes(origin);
}

// The request's origin when it is another site that ALLOWED_ORIGINS lists.
function crossOrigin(request, env, url) {
  const origin = request.headers.get('origin');
  return origin && origin !== url.origin && listedOrigin(origin, env) ? origin : '';
}

function corsHeaders(origin) {
  return {
    'access-control-allow-origin': origin,
    'access-control-allow-methods': 'POST, OPTIONS',
    'access-control-allow-headers': 'content-type',
    'access-control-max-age': '86400',
    vary: 'origin',
  };
}

async function readJson(request) {
  const length = Number(request.headers.get('content-length') || 0);
  if (length > MAX_BODY_BYTES) return null;
  try {
    const text = await request.text();
    return text.length > MAX_BODY_BYTES ? null : JSON.parse(text);
  } catch {
    return null;
  }
}

// Keep only well-formed turns, trim them, cap the history and make sure it
// starts and ends with the visitor (the greeting bubble is client-side only).
function cleanMessages(raw) {
  if (!Array.isArray(raw)) return null;
  const turns = raw
    .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .map((m) => ({ role: m.role, content: m.content.trim().slice(0, MAX_CHARS) }))
    .filter((m) => m.content)
    .slice(-MAX_TURNS);
  while (turns.length && turns[0].role !== 'user') turns.shift();
  if (!turns.length || turns[turns.length - 1].role !== 'user') return null;
  return turns;
}

function cleanId(value) {
  return typeof value === 'string' && /^[\w-]{8,64}$/.test(value) ? value : '';
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    // nosniff is set here because _headers only covers static assets, and
    // /api/* is answered by this Worker before the assets layer runs
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
    },
  });
}
