// LLM providers for the chat. Both expose the same shape:
//   streamReply(provider, env, { system, context, messages, signal })
//     → async iterable of text chunks
// `system` is the frozen prompt (cached); `context` is the small per-request
// note (page, language) sent after it so it doesn't break the cache.
//
// - Claude (Anthropic API): used when the ANTHROPIC_API_KEY secret exists.
// - Workers AI: zero-config fallback through the `AI` binding, so the chat
//   works right after deploy even before a key is configured.
// CHAT_PROVIDER ("auto" | "claude" | "workers-ai") forces one of them.

import Anthropic from '@anthropic-ai/sdk';

const DEFAULT_CLAUDE_MODEL = 'claude-opus-5';
const DEFAULT_WORKERS_AI_MODEL = '@cf/zai-org/glm-4.7-flash';
// replies are a few sentences; output neurons are the priciest part
export const WORKERS_AI_MAX_TOKENS = 512;
export const workersAIModel = (env) => env.WORKERS_AI_MODEL || DEFAULT_WORKERS_AI_MODEL;

export function pickProvider(env) {
  const forced = (env.CHAT_PROVIDER || 'auto').toLowerCase();
  if (forced === 'claude') return env.ANTHROPIC_API_KEY ? 'claude' : null;
  if (forced === 'workers-ai') return env.AI ? 'workers-ai' : null;
  if (env.ANTHROPIC_API_KEY) return 'claude';
  if (env.AI) return 'workers-ai';
  return null;
}

export class RefusalError extends Error {}

export function streamReply(provider, env, opts) {
  return provider === 'claude' ? streamClaude(env, opts) : streamWorkersAI(env, opts);
}

// --- Claude -----------------------------------------------------------------

async function* streamClaude(env, { system, context, messages, signal }) {
  const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY, maxRetries: 1 });
  const stream = client.beta.messages.stream(
    {
      model: env.CLAUDE_MODEL || DEFAULT_CLAUDE_MODEL,
      // Chat replies are a few sentences; the cap bounds cost per message.
      max_tokens: 4096,
      thinking: { type: 'adaptive' },
      // Short conversational answers don't need deep reasoning, and low effort
      // keeps time-to-first-token down.
      output_config: { effort: env.CLAUDE_EFFORT || 'low' },
      // Frozen per deploy → cacheable prefix across every visitor.
      system: [
        { type: 'text', text: system, cache_control: { type: 'ephemeral' } },
        { type: 'text', text: context },
      ],
      messages,
      // If the model declines, the API re-runs the request on its recommended
      // fallback model instead of returning a refusal.
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
    },
    { signal },
  );

  for await (const event of stream) {
    if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
      yield event.delta.text;
    }
  }
  const final = await stream.finalMessage();
  if (final.stop_reason === 'refusal') throw new RefusalError('refusal');
}

// --- Workers AI -------------------------------------------------------------

// `usage` (optional) is filled in as the reply streams: output characters and,
// if the model reports it, the real completion token count (for the budget).
async function* streamWorkersAI(env, { system, context, messages, signal, usage = {} }) {
  const model = workersAIModel(env);
  // GLM and Gemma 4 reason before answering unless told not to: the hidden
  // tokens cost neurons and can use up max_tokens, leaving no answer at all.
  // Models that don't reason ignore the flag (tried on 2026-12-21).
  const body = await env.AI.run(model, {
    messages: [{ role: 'system', content: `${system}\n\n${context}` }, ...messages],
    stream: true,
    max_tokens: WORKERS_AI_MAX_TOKENS,
    temperature: 0.4,
    chat_template_kwargs: { enable_thinking: false },
  });
  usage.outChars = 0;

  // The binding streams server-sent events: `data: {"response":"…"}` (most
  // models) or OpenAI-style `data: {"choices":[{"delta":{"content":"…"}}]}`.
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  const visible = createThinkingFilter();
  try {
    while (true) {
      if (signal?.aborted) return;
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';
      for (const line of lines) {
        const text = visible(parseWorkersAILine(line, usage));
        if (text) yield text;
      }
    }
    const tail = visible(parseWorkersAILine(buffer, usage), true);
    if (tail) yield tail;
  } finally {
    reader.releaseLock();
  }
}

// Reasoning models may stream <think>…</think> before the answer;
// the visitor should only see the answer. One filter per stream (tags can be
// split across chunks, so a trailing partial tag is held back).
function createThinkingFilter() {
  let thinking = false;
  let pending = '';
  const partialTag = (text, tag) => {
    for (let n = Math.min(tag.length - 1, text.length); n > 0; n--) {
      if (tag.startsWith(text.slice(-n))) return n;
    }
    return 0;
  };
  return (text, final = false) => {
    let rest = pending + (text || '');
    pending = '';
    let out = '';
    while (rest) {
      const tag = thinking ? '</think>' : '<think>';
      const at = rest.indexOf(tag);
      if (at === -1) {
        const hold = final ? 0 : partialTag(rest, tag);
        if (!thinking) out += rest.slice(0, rest.length - hold);
        pending = hold ? rest.slice(-hold) : '';
        break;
      }
      if (!thinking) out += rest.slice(0, at);
      thinking = !thinking;
      rest = rest.slice(at + tag.length);
    }
    return out;
  };
}

function parseWorkersAILine(line, usage) {
  const trimmed = line.trim();
  if (!trimmed.startsWith('data:')) return '';
  const data = trimmed.slice(5).trim();
  if (!data || data === '[DONE]') return '';
  try {
    const json = JSON.parse(data);
    if (json.usage?.completion_tokens) usage.outTokens = json.usage.completion_tokens;
    const delta = json.choices?.[0]?.delta;
    // count hidden reasoning too: it is billed like the answer
    usage.outChars += (delta?.reasoning_content || delta?.reasoning || '').length;
    const text = typeof json.response === 'string' ? json.response : delta?.content || '';
    usage.outChars += text.length;
    return text;
  } catch {
    return '';
  }
}
