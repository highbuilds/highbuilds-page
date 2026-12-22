// Turns the model's raw text stream into chat events for the widget.
// The prompt (knowledge.js) lets the model write inline markers:
//   [[corte]]                → start a new message bubble
//   [[whatsapp]] [[agenda]]  → action cards (also [[cotizar]], [[proyectos]];
//                              [[cv]], [[portfolio]], [[contacto]] in profiles.js)
//   [[sug: a | b | c]]       → suggested replies
// Markers can arrive split across chunks, so text that might be the start of
// one is held back until it closes (or clearly isn't a marker). Whitespace
// around markers is dropped so bubbles don't start or end with blank lines.

export const CARDS = new Set(['whatsapp', 'agenda', 'cotizar', 'proyectos', 'cv', 'portfolio', 'contacto']);
const MAX_MARKER = 240;

export function createMarkerParser(emit) {
  let buf = '';
  let heldSpace = '';     // trailing whitespace, only emitted if text follows
  let bubbleHasText = false;
  let transcript = '';    // clean reply for logs / the next turn

  const emitText = (s) => {
    if (!bubbleHasText) s = s.replace(/^\s+/, '');
    if (!s) return;
    const trail = s.match(/\s+$/);
    const body = trail ? s.slice(0, trail.index) : s;
    if (body) {
      const out = heldSpace + body;
      heldSpace = '';
      bubbleHasText = true;
      transcript += out;
      emit({ t: 'txt', v: out });
    }
    if (trail) heldSpace += trail[0];
  };

  const breakBubble = () => {
    heldSpace = '';
    if (bubbleHasText) transcript += '\n\n';
    bubbleHasText = false;
  };

  const handleMarker = (raw) => {
    const inner = raw.trim();
    const name = inner.split(':')[0].trim().toLowerCase();
    if (name === 'corte') {
      if (bubbleHasText) emit({ t: 'corte' });
      breakBubble();
    } else if (CARDS.has(name)) {
      breakBubble();
      transcript += `[[${name}]]\n\n`;
      emit({ t: 'card', v: name });
    } else if (name === 'sug') {
      const options = inner.slice(inner.indexOf(':') + 1)
        .split('|')
        .map((o) => o.trim())
        .filter((o) => o && o.length <= 60)
        .slice(0, 3);
      if (options.length) emit({ t: 'sug', v: options });
    }
    // unknown markers are dropped silently
  };

  const drain = (final) => {
    while (buf) {
      const open = buf.indexOf('[[');
      if (open === -1) {
        // a lone trailing "[" may become "[[" with the next chunk
        const keep = !final && buf.endsWith('[') ? 1 : 0;
        emitText(buf.slice(0, buf.length - keep));
        buf = buf.slice(buf.length - keep);
        return;
      }
      if (open > 0) {
        emitText(buf.slice(0, open));
        buf = buf.slice(open);
      }
      const close = buf.indexOf(']]');
      const end = close === -1 ? buf.length : close;
      // markers are single-line and don't nest: a newline or another "[["
      // before the closing "]]" means this "[[" was plain text
      const nl = buf.indexOf('\n');
      const reopen = buf.indexOf('[[', 2);
      const broken = (nl !== -1 && nl < end) || (reopen !== -1 && reopen < end);
      if (broken || (close === -1 && (final || buf.length >= MAX_MARKER))) {
        emitText(buf.slice(0, 2));
        buf = buf.slice(2);
        continue;
      }
      if (close === -1) return; // wait for the rest
      handleMarker(buf.slice(2, close));
      buf = buf.slice(close + 2);
    }
  };

  return {
    push(chunk) { buf += chunk; drain(false); },
    end() { drain(true); return transcript.trim(); },
  };
}
