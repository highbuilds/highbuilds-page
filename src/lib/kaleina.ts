// Kaleina's chat, shared by the phone in Preguntas frecuentes and /faq.
// Same API as highbuilds.com (worker/ in that repo): POST /api/chat with the
// conversation, answered as server-sent events:
//   txt   → text for the current bubble
//   corte → close the bubble and start a new one
//   card  → action card: whatsapp | agenda | cotizar | proyectos
//   sug   → suggested replies (ignored here)
//   error → friendly error text
//   fin   → end of the reply
// The conversation lives in sessionStorage, so the phone and /faq show the
// same one. The team's phone keeps one per member (`store`), kept between
// visits (`persist`: localStorage), and sends a `topic` so Kaleina answers
// about that team member (worker/profiles.js).

export type ChatItem =
  | { role: 'user' | 'bot'; text: string; error?: boolean }
  | { role: 'card'; card: string };

const API = '/api/chat';
const STORE = 'hb-kaleina';
const SID = 'hb-kaleina-sid';
const WHATSAPP = 'https://wa.me/573508475497';

export type Card = { label: string; href: string; external?: boolean; download?: boolean };
export interface ChatOptions {
  /** sessionStorage key of the conversation. */
  store?: string;
  /** Team member Kaleina answers about. */
  topic?: string;
  /** Keep the conversation between visits (localStorage), not just in this tab. */
  persist?: boolean;
}

export const cards: Record<string, Card> = {
  whatsapp: { label: 'Seguir por WhatsApp', href: WHATSAPP, external: true },
  agenda: { label: 'Agendar una llamada', href: 'https://cal.com/highbuilds/agenda', external: true },
  cotizar: { label: 'Pedir cotización', href: '/#contacto' },
  proyectos: { label: 'Ver proyectos', href: '/nosotros#proyectos-hb' },
};

const NETWORK_ERROR =
  'Perdí la conexión y no pude responder. Inténtalo en un momento o escríbele al equipo por WhatsApp.';

const box = (persist = false) => (persist ? localStorage : sessionStorage);

function read<T>(key: string, fallback: T, persist = false): T {
  try {
    const v = box(persist).getItem(key);
    return v === null ? fallback : (JSON.parse(v) as T);
  } catch {
    return fallback;
  }
}
function write(key: string, value: unknown, persist = false) {
  try {
    box(persist).setItem(key, JSON.stringify(value));
  } catch {
    /* private mode: the chat still works, it just isn't kept */
  }
}

export function loadItems(store = STORE, persist = false): ChatItem[] {
  const items = read<ChatItem[]>(store, [], persist);
  return Array.isArray(items) ? items : [];
}

function sessionId() {
  let id = read<string>(SID, '');
  if (!id) {
    id = crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2);
    write(SID, id);
  }
  return id;
}

/** What the model sees: one reply's bubbles and cards merged into one turn, with its own markers. */
function historyForApi(items: ChatItem[]) {
  const out: { role: 'user' | 'assistant'; content: string }[] = [];
  items.forEach((item) => {
    if ('error' in item && item.error) return;
    const role = item.role === 'user' ? 'user' : 'assistant';
    const text = item.role === 'card' ? `[[${item.card}]]` : item.text;
    const last = out[out.length - 1];
    if (last && last.role === role && role === 'assistant') {
      last.content += (item.role === 'card' ? '\n' : '\n[[corte]]\n') + text;
    } else out.push({ role, content: text });
  });
  return out.slice(-16);
}

/** Escaped text with **bold**, *italic* and line breaks. */
export function formatText(text: string) {
  const esc = text.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
  return esc
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*\w])\*([^\s*](?:[^*\n]*[^\s*])?)\*(?![*\w])/g, '$1<em>$2</em>')
    .replace(/\n/g, '<br>');
}

/**
 * Sends `text` and streams the reply. `onChange` runs after every change with
 * the whole conversation (the last bot item may still be growing).
 */
export async function send(
  text: string,
  onChange: (items: ChatItem[], busy: boolean) => void,
  { store = STORE, topic, persist = false }: ChatOptions = {},
) {
  const msg = text.trim().slice(0, 1000);
  if (!msg) return;
  const items = loadItems(store, persist);
  items.push({ role: 'user', text: msg });
  write(store, items, persist);
  onChange(items, true);

  let current: { role: 'bot'; text: string } | null = null;
  try {
    const res = await fetch(API, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ messages: historyForApi(items), lang: 'es', page: location.pathname, session: sessionId(), topic }),
    });
    if (!res.ok || !res.body) throw new Error('http');
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let done = false;
    while (!done) {
      const chunk = await reader.read();
      if (chunk.done) break;
      buffer += decoder.decode(chunk.value, { stream: true });
      const parts = buffer.split('\n\n');
      buffer = parts.pop() ?? '';
      for (const part of parts) {
        const line = part.trim();
        if (!line.startsWith('data:')) continue;
        let ev: { t: string; v?: unknown };
        try {
          ev = JSON.parse(line.slice(5));
        } catch {
          continue;
        }
        if (ev.t === 'txt') {
          if (!current) {
            current = { role: 'bot', text: '' };
            items.push(current);
          }
          current.text += String(ev.v ?? '');
        } else if (ev.t === 'corte') {
          current = null;
        } else if (ev.t === 'card' && typeof ev.v === 'string') {
          current = null;
          items.push({ role: 'card', card: ev.v });
        } else if (ev.t === 'error') {
          current = null;
          items.push({ role: 'bot', text: String(ev.v ?? NETWORK_ERROR), error: true });
        } else if (ev.t === 'fin') {
          done = true;
        }
        onChange(items, true);
      }
    }
    if (items[items.length - 1].role === 'user') throw new Error('empty');
  } catch {
    items.push({ role: 'bot', text: NETWORK_ERROR, error: true }, { role: 'card', card: 'whatsapp' });
  }
  write(store, items, persist);
  onChange(items, false);
}

/** Markup for one item, for every chat. `extra` adds the cards only that chat has. */
export function itemHtml(item: ChatItem, extra: Record<string, Card> = {}) {
  if (item.role === 'card') {
    const c = extra[item.card] ?? cards[item.card];
    if (!c) return '';
    const ext = (c.external ? ' target="_blank" rel="noopener"' : '') + (c.download ? ' download' : '');
    return `<a class="k-card" href="${c.href}"${ext}>${c.label} <span aria-hidden="true">→</span></a>`;
  }
  const cls = item.role === 'user' ? 'k-msg k-msg--user' : `k-msg k-msg--bot${'error' in item && item.error ? ' k-msg--error' : ''}`;
  return `<div class="${cls}">${formatText(item.text)}</div>`;
}
