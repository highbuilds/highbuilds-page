// Nav knockout: a two-tone pill with cut-out lettering.
// Ported from highbuilds.com (highbuilds-preview, src/js/nav-knockout.js).
//
// Once the nav is the pill, its surface becomes the inverse tone of the section
// behind it (#1F1F1E over light sections, #E4E4E4 over dark ones), split right
// where two sections meet. Its mask is a canvas: the logo name and the links are
// holes (the page shows through the letters) and the CTA is a hole with its label
// drawn back in. The real text stays in the DOM for clicks and screen readers.

const TONE_ROWS = 14;
const SKIP_TAGS = /^(IMG|VIDEO|CANVAS|PICTURE|SVG|IFRAME)$/;
const DARK = '#1F1F1E';
const LIGHT = '#E4E4E4';

type RGB = [number, number, number];

const rgbOf = (c: string | null): RGB | null => {
  const m = c && c.match(/rgba?\(([^)]+)\)/);
  if (!m) return null;
  const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number);
  return p.length > 3 && p[3] < 0.5 ? null : [p[0], p[1], p[2]];
};
const isLight = (c: RGB) => (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255 > 0.5;
const css = (c: RGB) => `rgb(${c[0]},${c[1]},${c[2]})`;

// A rect that has nothing in common with the pill (the phone panel) is not a hole.
const overlaps = (r: DOMRect, box: DOMRect) =>
  r.right > box.left && r.left < box.right && r.bottom > box.top && r.top < box.bottom;
const visible = (el: HTMLElement | null): el is HTMLElement => !!el && el.offsetParent !== null;

/** Draws each text line of `el` at its own place inside `box`; returns how many landed on it. */
function drawText(ctx: CanvasRenderingContext2D, el: HTMLElement, box: DOMRect) {
  const cs = getComputedStyle(el);
  ctx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
  if ('letterSpacing' in ctx) {
    (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing =
      cs.letterSpacing === 'normal' ? '0px' : cs.letterSpacing;
  }
  ctx.textBaseline = 'alphabetic';
  let drawn = 0;
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = (node.textContent ?? '').replace(/\s+/g, ' ').trim();
    if (!text) continue;
    const range = document.createRange();
    range.selectNodeContents(node);
    const r = [...range.getClientRects()].find((q) => q.width > 0);
    if (!r) continue;
    const m = ctx.measureText(text);
    const size = parseFloat(cs.fontSize);
    const ascent = m.fontBoundingBoxAscent || size * 0.93;
    const descent = m.fontBoundingBoxDescent || size * 0.24;
    const baseline = r.top + (r.height - ascent - descent) / 2 + ascent;
    ctx.fillText(text, r.left - box.left, baseline - box.top);
    if (overlaps(r, box)) drawn++;
  }
  return drawn;
}

export function initNavKnockout(nav: HTMLElement) {
  const bg = nav.querySelector<HTMLElement>('[data-nav-bg]');
  if (!bg) return null;

  const canvas = document.createElement('canvas');
  let on = false;
  // Only written when it really changes: swapping the image every frame blinks.
  let lastMask = '';
  const setMask = (v: string) => {
    if (v === lastMask) return;
    lastMask = v;
    nav.style.setProperty('--nav-mask', v);
  };

  function drawMask() {
    const box = bg!.getBoundingClientRect();
    if (!box.width || !box.height) return false;
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    canvas.width = Math.round(box.width * dpr); // also clears it
    canvas.height = Math.round(box.height * dpr);
    const ctx = canvas.getContext('2d');
    if (!ctx) return false;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, box.width, box.height);

    // Holes: logo name and links.
    let holes = 0;
    ctx.globalCompositeOperation = 'destination-out';
    nav.querySelectorAll<HTMLElement>('.nav__logo .wordmark, .nav__links a').forEach((el) => {
      if (visible(el)) holes += drawText(ctx, el, box);
    });
    // CTA: a pill-shaped hole with its label put back.
    const cta = nav.querySelector<HTMLElement>('.nav__cta');
    if (visible(cta)) {
      const c = cta.getBoundingClientRect();
      if (overlaps(c, box)) holes++;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(c.left - box.left, c.top - box.top, c.width, c.height, c.height / 2);
      else ctx.rect(c.left - box.left, c.top - box.top, c.width, c.height);
      ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
      const label = cta.querySelector<HTMLElement>('span');
      if (label) drawText(ctx, label, box);
    }
    // Phones: nothing is cut out (logo name and CTA hidden, links in the panel).
    setMask(holes === 0 ? 'none' : `url("${canvas.toDataURL()}")`);
    return true;
  }

  // ---- Tones: read the section behind each row of the pill. Content narrower
  // than most of the page (cards, images, the hero's character) is skipped, so
  // only a real section edge splits the pill.
  const pageFallback = (): RGB =>
    rgbOf(getComputedStyle(document.body).backgroundColor) ??
    rgbOf(getComputedStyle(document.documentElement).backgroundColor) ?? [31, 31, 30];

  // Surfaces that hit-testing cannot see (pointer-events: none, cut with a
  // clip-path, like the hero's lavender panel): tested against their own path.
  const probe = document.createElement('canvas').getContext('2d');
  function surfaceHits(x: number, y: number) {
    const hits: HTMLElement[] = [];
    document.querySelectorAll<HTMLElement>('[data-nav-surface]').forEach((el) => {
      const r = el.getBoundingClientRect();
      if (x < r.left || x > r.right || y < r.top || y > r.bottom) return;
      const clip = getComputedStyle(el).clipPath;
      const m = clip.match(/path\(["'](.+)["']\)/);
      if (m && probe && !probe.isPointInPath(new Path2D(m[1]), x - r.left, y - r.top)) return;
      hits.push(el);
    });
    return hits;
  }

  // A section can fix the tone it gives the pill with data-nav-tone="#rrggbb":
  // the hero does (white), so over its dark frames the pill stays black with
  // white lettering instead of flipping to light.
  const forcedTone = (el: Element): RGB | null => {
    const v = (el as HTMLElement).dataset?.navTone;
    const m = v && v.match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i);
    return m ? [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)] : null;
  };
  let solid = false;

  function sectionColor(x: number, y: number): RGB {
    const minW = window.innerWidth * 0.85;
    const surfaces = surfaceHits(x, y);
    for (const el of document.elementsFromPoint(x, y)) {
      if (nav.contains(el)) continue;
      const tone = forcedTone(el) ?? forcedTone(el.closest('[data-nav-tone]') ?? el);
      if (tone) {
        solid = true;
        return tone;
      }
      const surface = surfaces.find((s) => el !== s && el.contains(s));
      if (surface) {
        const c = rgbOf(getComputedStyle(surface).backgroundColor);
        if (c) return c;
      }
      if (nav.contains(el) || SKIP_TAGS.test(el.tagName.toUpperCase())) continue;
      if (el.getBoundingClientRect().width < minW) continue;
      const c = rgbOf(getComputedStyle(el).backgroundColor);
      if (c) return c;
    }
    return pageFallback();
  }

  // Rows -> a hard-stop gradient; consecutive equal rows share one band.
  function bands(rows: { y: number; c: RGB }[], h: number, colorOf: (c: RGB) => string) {
    const stops: string[] = [];
    let start = 0;
    for (let i = 1; i <= rows.length; i++) {
      if (i < rows.length && colorOf(rows[i].c) === colorOf(rows[start].c)) continue;
      const from = start ? (rows[start].y + rows[start - 1].y) / 2 : 0;
      const to = i < rows.length ? (rows[i].y + rows[i - 1].y) / 2 : h;
      stops.push(`${colorOf(rows[start].c)} ${from.toFixed(1)}px ${to.toFixed(1)}px`);
      start = i;
    }
    // Always a gradient, even for one band, so the value never flips type.
    return `linear-gradient(${stops.join(',')})`;
  }

  let toneKey = '';
  function paintTones() {
    if (!on) return;
    const box = bg!.getBoundingClientRect();
    if (!box.width || !box.height) return;
    const x = box.left + box.width / 2;
    const rows: { y: number; c: RGB }[] = [];
    let solidRows = 0;
    for (let i = 0; i < TONE_ROWS; i++) {
      const y = ((i + 0.5) * box.height) / TONE_ROWS;
      solid = false;
      rows.push({ y, c: sectionColor(x, box.top + y) });
      if (solid) solidRows++;
    }
    // Over a section with a fixed tone the letters show that tone flat, with no
    // content bleeding through (the hero's frames would make them flicker).
    nav.toggleAttribute('data-nav-solid', solidRows > TONE_ROWS / 2);
    const page = bands(rows, box.height, css);
    const pill = bands(rows, box.height, (c) => (isLight(c) ? DARK : LIGHT));
    const key = page + '|' + pill;
    if (key === toneKey) return;
    toneKey = key;
    nav.style.setProperty('--nav-page', page);
    nav.style.setProperty('--nav-pill', pill);
    nav.style.setProperty('--nav-bar', css(rows[TONE_ROWS >> 1].c));
  }

  let toneQueued = false;
  const queueTones = () => {
    if (toneQueued || !on) return;
    toneQueued = true;
    requestAnimationFrame(() => {
      toneQueued = false;
      paintTones();
    });
  };

  function set(next: boolean) {
    if (next === on) return;
    on = next;
    if (!on) {
      nav.classList.remove('is-knockout');
      return;
    }
    toneKey = '';
    paintTones();
    if (drawMask()) nav.classList.add('is-knockout');
  }

  const redraw = () => {
    if (on) drawMask();
  };

  window.addEventListener('scroll', queueTones, { passive: true });
  // Sections move on their own too (pinned hero, cover/reveal): re-read now and then.
  setInterval(() => {
    if (!document.hidden) queueTones();
  }, 400);

  // Only width changes move the letters (mobile toolbars change the height).
  let lastWidth = window.innerWidth;
  window.addEventListener('resize', () => {
    queueTones();
    if (window.innerWidth === lastWidth) return;
    lastWidth = window.innerWidth;
    requestAnimationFrame(redraw);
  });
  if ('ResizeObserver' in window) {
    const ro = new ResizeObserver(() => requestAnimationFrame(redraw));
    nav.querySelectorAll('.nav__links a, .nav__cta, .nav__logo').forEach((el) => ro.observe(el));
  }
  document.fonts?.ready.then(redraw);
  document.fonts?.addEventListener?.('loadingdone', redraw);

  return { set };
}
