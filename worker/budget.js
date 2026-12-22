// Daily Workers AI budget, so the chat never goes past the free allocation
// (10,000 neurons/day, reset at 00:00 UTC). On the Workers Paid plan anything
// above that is billed; this cap makes Kaleina stop before it happens.
//
// Workers AI doesn't report neurons per request, so they are estimated from
// the published per-token prices (neurons per million tokens) and a
// deliberately pessimistic ~3 characters per token. Before each call the
// worst case (whole prompt + max output) is reserved; afterwards the
// reservation is settled with what the reply actually used.
//
// The counter lives in one Durable Object (ChatBudget): a single instance
// handles requests one at a time, so concurrent visitors can't overspend.

// Workers AI pricing, neurons per 1M tokens [input, output]:
// https://developers.cloudflare.com/workers-ai/platform/pricing/
const NEURONS_PER_M = {
  '@cf/meta/llama-3.3-70b-instruct-fp8-fast': [26668, 204805],
  '@cf/zai-org/glm-4.7-flash': [5500, 36364],
  '@cf/google/gemma-4-26b-a4b-it': [9091, 27273],
  '@cf/meta/llama-3.2-3b-instruct': [4625, 30475],
  '@cf/meta/llama-4-scout-17b-16e-instruct': [24545, 77273],
  '@cf/mistralai/mistral-small-3.1-24b-instruct': [31876, 50488],
  '@cf/google/gemma-3-12b-it': [31371, 50560],
};
// unknown model: assume the priciest of the list
const FALLBACK_RATES = [32000, 205000];
const CHARS_PER_TOKEN = 3;

export function estimateNeurons(model, inputChars, outputTokens) {
  const [inRate, outRate] = NEURONS_PER_M[model] || FALLBACK_RATES;
  const inputTokens = Math.ceil(inputChars / CHARS_PER_TOKEN);
  return Math.ceil((inputTokens * inRate + outputTokens * outRate) / 1e6);
}

export const tokensFromChars = (chars) => Math.ceil(chars / CHARS_PER_TOKEN);

const today = () => new Date().toISOString().slice(0, 10); // UTC day

// Returns { ok, settle(actualNeurons) }. Without the binding (local dev) the
// budget is not enforced.
export async function reserveNeurons(env, neurons) {
  if (!env.CHAT_BUDGET) return { ok: true, settle: async () => {} };
  const limit = Number(env.CHAT_DAILY_NEURONS) || 9000;
  const stub = env.CHAT_BUDGET.get(env.CHAT_BUDGET.idFromName('workers-ai'));
  const call = (path, body) => stub.fetch(`https://budget/${path}`, {
    method: 'POST',
    body: JSON.stringify(body),
  }).then((r) => r.json());

  const day = today();
  const { ok } = await call('reserve', { day, neurons, limit });
  return {
    ok,
    settle: (actual) => call('settle', { day, delta: actual - neurons }).catch(() => {}),
  };
}

export class ChatBudget {
  constructor(state) {
    this.storage = state.storage;
  }

  async fetch(request) {
    const { pathname } = new URL(request.url);
    const input = await request.json();
    const storedDay = await this.storage.get('day');
    // a new UTC day starts from zero
    let spent = storedDay === input.day ? (await this.storage.get('spent')) || 0 : 0;

    if (pathname === '/reserve') {
      if (spent + input.neurons > input.limit) return Response.json({ ok: false, spent });
      spent += input.neurons;
    } else {
      // settle: a reservation from yesterday doesn't touch today's count
      if (storedDay !== input.day) return Response.json({ ok: true, spent });
      spent = Math.max(0, spent + input.delta);
    }
    await this.storage.put({ day: input.day, spent });
    return Response.json({ ok: true, spent });
  }
}
