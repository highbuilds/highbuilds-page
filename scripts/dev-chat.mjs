// Dev-only bridge: lets `pnpm dev` answer /api/* with the real Worker code
// (worker/index.js) running inside Node. astro.config.mjs plugs it into
// Astro's dev server; the build and production never load it.
//
// - By default (CHAT_PROVIDER=workers-ai, like production) the `AI` binding is a local mock that streams canned replies
//   using every marker, so the widget can be built and tested offline.
// - CHAT_PROVIDER=auto + ANTHROPIC_API_KEY (.dev.vars or env) calls Claude (paid).
// To try real Workers AI instead, use `pnpm worker` (needs `npx wrangler login`).

import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

export async function createChatHandler(root) {
  // As a file:// URL: import() rejects Windows drive paths (C:\...).
  const worker = (await import(pathToFileURL(join(root, 'worker', 'index.js')).href)).default;
  // same default as wrangler.jsonc: free Workers AI (mocked here)
  const env = { CHAT_PROVIDER: 'workers-ai', ...(await readDevVars(root)), AI: mockAI };
  for (const key of ['ANTHROPIC_API_KEY', 'CHAT_PROVIDER', 'CLAUDE_MODEL', 'CLAUDE_EFFORT', 'ALLOWED_ORIGINS']) {
    if (process.env[key]) env[key] = process.env[key];
  }
  const provider = env.ANTHROPIC_API_KEY && env.CHAT_PROVIDER !== 'workers-ai' ? 'Claude' : 'mock local de Workers AI';

  const handle = async (req, res) => {
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const body = chunks.length ? Buffer.concat(chunks) : undefined;
    const request = new Request(`http://${req.headers.host || 'localhost'}${req.url}`, {
      method: req.method,
      headers: Object.entries(req.headers).filter(([, v]) => typeof v === 'string'),
      body: req.method === 'GET' || req.method === 'HEAD' ? undefined : body,
      duplex: 'half',
    });
    const response = await worker.fetch(request, env, { waitUntil: () => {} });
    res.writeHead(response.status, Object.fromEntries(response.headers));
    if (!response.body) return res.end();
    const reader = response.body.getReader();
    req.on('close', () => reader.cancel().catch(() => {}));
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      res.write(value);
    }
    res.end();
  };
  return { handle, provider };
}

async function readDevVars(root) {
  try {
    const text = await readFile(join(root, '.dev.vars'), 'utf8');
    return Object.fromEntries(
      text.split('\n')
        .map((l) => l.trim())
        .filter((l) => l && !l.startsWith('#') && l.includes('='))
        .map((l) => {
          const i = l.indexOf('=');
          return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, '')];
        }),
    );
  } catch {
    return {};
  }
}

// --- mock Workers AI binding -------------------------------------------------

const CANNED = [
  {
    match: /precio|cuesta|cost|price|cotiz|quote/i,
    es: 'Depende del alcance, por eso no manejamos paquetes a ciegas. [[corte]] Cuéntale al equipo qué necesitas y te envían una **propuesta con precio fijo** en menos de 24 horas hábiles.\n[[whatsapp]]\n[[sug: ¿Cuánto tardan? | Prefiero una llamada | Ver proyectos]]',
    en: 'It depends on the scope, so we don\'t sell blind packages. [[corte]] Tell the team what you need and they\'ll send a **fixed-price proposal** within 24 business hours.\n[[whatsapp]]\n[[sug: How long does it take? | I\'d rather call | See projects]]',
  },
  {
    match: /llamada|agenda|call|meet/i,
    es: 'Claro. Elige el horario que te sirva y hablas directo con el equipo.\n[[agenda]]',
    en: 'Sure. Pick a time that works and you\'ll talk straight to the team.\n[[agenda]]',
  },
  {
    match: /proyecto|trabajo|portafolio|project|work/i,
    es: 'Algunos trabajos: Hermanos Javela, Le Morita, Glassitas, SoPhIC, CaDS, KBot y Aro.\n[[proyectos]]\n[[sug: Quiero algo parecido | ¿Qué hacen exactamente?]]',
    en: 'Some of our work: Hermanos Javela, Le Morita, Glassitas, SoPhIC, CaDS, KBot and Aro.\n[[proyectos]]\n[[sug: I want something similar | What do you do exactly?]]',
  },
];
const FALLBACK = {
  es: '(Modo demo local: respuesta simulada.) Soy Kaleina. Hacemos **páginas web**, anuncios con IA, chatbots y automatizaciones. [[corte]] ¿Qué tipo de negocio tienes y qué te gustaría resolver?\n[[sug: Necesito una página web | ¿Cuánto cuesta? | Prefiero una llamada]]',
  en: '(Local demo mode: simulated reply.) I\'m Kaleina. We build **websites**, AI ads, chatbots and automations. [[corte]] What kind of business do you have and what would you like to solve?\n[[sug: I need a website | How much is it? | I\'d rather call]]',
};

const mockAI = {
  async run(_model, { messages }) {
    const last = messages[messages.length - 1]?.content || '';
    const en = /Contexto.*inglés/.test(messages[0]?.content || '');
    const pick = CANNED.find((c) => c.match.test(last)) || FALLBACK;
    const text = en ? pick.en : pick.es;
    const encoder = new TextEncoder();
    const pieces = text.match(/.{1,7}/gs) || [];
    return new ReadableStream({
      async pull(controller) {
        const piece = pieces.shift();
        if (piece === undefined) {
          controller.enqueue(encoder.encode('data: [DONE]\n\n'));
          controller.close();
          return;
        }
        await new Promise((r) => setTimeout(r, 35));
        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ response: piece })}\n\n`));
      },
    });
  },
};
