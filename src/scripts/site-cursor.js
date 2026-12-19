/* ==== Site cursor (from the old highbuilds.com: src/js/cursor.js and the ring
   of src/js/hero-hold.js) ====
   Fine pointers only. A dot replaces the native cursor and takes the tone of
   what is under it: white on the lavender, ink on light surfaces, lavender on
   dark ones. Over form fields the native cursor comes back and the dot hides.
   Over the hero ([data-hero]) the pointer also wears the "Mantén presionado"
   ring; pressing fills it. What a full press does is not decided yet: the
   hero gets a `hero-hold` event when the ring closes. Styles:
   src/styles/site-cursor.css. */
if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
  const root = document.documentElement;
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  const INK = '#1f1f1e';
  const WHITE = '#ffffff';
  const VIOLET = getComputedStyle(root).getPropertyValue('--violet').trim() || '#b19cf8';
  const FIELD = 'input, textarea, select, [contenteditable="true"]';
  const SKIP_TAGS = /^(IMG|VIDEO|CANVAS|PICTURE|SVG|IFRAME|PATH|G|CIRCLE|TEXT|TEXTPATH)$/i;

  const dot = document.createElement('div');
  dot.className = 'cur-dot';
  dot.setAttribute('aria-hidden', 'true');
  document.body.append(dot);

  let px = -100;
  let py = -100;
  let tracking = false;
  let queued = false;
  let tone = '';
  let merged = null;

  // ---- tone of what is under the pointer ----
  const rgbOf = (c) => {
    const m = c && c.match(/rgba?\(([^)]+)\)/);
    if (!m) return null;
    const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number);
    return p.length > 3 && p[3] < 0.5 ? null : [p[0], p[1], p[2]];
  };
  // Surfaces that hit-testing cannot see (pointer-events: none, cut with a
  // clip-path, like the hero's lavender panel), tested against their own path.
  const probe = document.createElement('canvas').getContext('2d');
  const surfaceHits = (x, y) => {
    const hits = [];
    document.querySelectorAll('[data-nav-surface]').forEach((el) => {
      const r = el.getBoundingClientRect();
      if (x < r.left || x > r.right || y < r.top || y > r.bottom) return;
      const m = getComputedStyle(el).clipPath.match(/path\(["'](.+)["']\)/);
      if (m && probe && !probe.isPointInPath(new Path2D(m[1]), x - r.left, y - r.top)) return;
      hits.push(el);
    });
    return hits;
  };
  const colorAt = (x, y) => {
    const surfaces = surfaceHits(x, y);
    for (const el of document.elementsFromPoint(x, y)) {
      if (el === dot || el === ring || dot.contains(el) || (ring && ring.contains(el))) continue;
      const surface = surfaces.find((s) => el !== s && el.contains(s));
      if (surface) {
        const c = rgbOf(getComputedStyle(surface).backgroundColor);
        if (c) return c;
      }
      if (SKIP_TAGS.test(el.tagName)) continue;
      const c = rgbOf(getComputedStyle(el).backgroundColor);
      if (c) return c;
    }
    return rgbOf(getComputedStyle(document.body).backgroundColor) || [255, 255, 255];
  };
  // Lavender -> white, light -> ink, dark -> lavender.
  const toneFor = ([r, g, b]) => {
    const max = Math.max(r, g, b) / 255;
    const min = Math.min(r, g, b) / 255;
    const l = (max + min) / 2;
    const s = max === min ? 0 : (max - min) / (1 - Math.abs(2 * l - 1));
    if (s > 0.35 && b > r && b > g && l > 0.45) return WHITE;
    const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
    return lum > 0.55 ? INK : VIOLET;
  };
  const setTone = (c) => {
    if (c === tone) return;
    tone = c;
    root.style.setProperty('--cur-color', c);
  };

  // ---- melting into [data-cur-fill] buttons ----
  const aim = (btn) => {
    const r = btn.getBoundingClientRect();
    const x = px - r.left;
    const y = py - r.top;
    btn.style.setProperty('--cur-x', `${x}px`);
    btn.style.setProperty('--cur-y', `${y}px`);
    return { r, x, y };
  };
  const merge = (btn) => {
    if (btn === merged) {
      if (btn) aim(btn);
      return;
    }
    if (merged) {
      aim(merged);
      merged.style.setProperty('--cur-r', '0px');
    }
    merged = btn;
    if (btn) {
      btn.style.setProperty('--cur-fill', tone || WHITE);
      btn.classList.add('cur-snap');
      const { r, x, y } = aim(btn);
      btn.style.setProperty('--cur-r', '10px');
      btn.getBoundingClientRect();
      btn.classList.remove('cur-snap');
      const far = Math.hypot(Math.max(x, r.width - x), Math.max(y, r.height - y));
      btn.style.setProperty('--cur-r', `${Math.ceil(far) + 2}px`);
    }
    dot.style.visibility = btn ? 'hidden' : '';
  };

  // ---- "Mantén presionado" ring, hero only ----
  const hero = document.querySelector('[data-hero]');
  const ARC = 2 * Math.PI * 34;
  const LAG = 110; // ms, time constant of the chase
  const HOLD_MS = 1600; // press length that closes the ring
  const MIN = 0.06; // the words land on a stroke that is already there
  let ring = null;
  let arc = null;
  let rx = 0;
  let ry = 0;
  let chase = 0;
  let chaseT = 0;
  let held = false;
  let holdT0 = 0;
  let holdRaf = 0;

  const makeRing = () => {
    if (ring) return;
    ring = document.createElement('div');
    ring.className = 'cur-ring';
    ring.setAttribute('aria-hidden', 'true');
    ring.innerHTML =
      '<svg viewBox="0 0 140 140">' +
      '<defs>' +
      '<path id="crTop" d="M 21,70 A 49,49 0 0 1 119,70"></path>' +
      '<path id="crBot" d="M 21,70 A 49,49 0 0 0 119,70"></path>' +
      '</defs>' +
      '<g class="cr-copy">' +
      '<text text-anchor="middle"><textPath href="#crTop" startOffset="50%">Mantén</textPath></text>' +
      '<text text-anchor="middle" dominant-baseline="hanging"><textPath href="#crBot" startOffset="50%">presionado</textPath></text>' +
      '</g>' +
      '<g class="cr-dial">' +
      '<circle class="cr-track" cx="70" cy="70" r="34"></circle>' +
      `<circle class="cr-arc" cx="70" cy="70" r="34" stroke-dasharray="${ARC.toFixed(2)}" stroke-dashoffset="${ARC.toFixed(2)}"></circle>` +
      '</g>' +
      '</svg>';
    arc = ring.querySelector('.cr-arc');
    document.body.append(ring);
    jump();
  };
  const placeRing = () => {
    if (ring) ring.style.transform = `translate3d(${rx.toFixed(1)}px,${ry.toFixed(1)}px,0)`;
  };
  const jump = () => {
    rx = px;
    ry = py;
    placeRing();
  };
  const chaseTick = (now) => {
    chase = requestAnimationFrame(chaseTick);
    const dt = Math.min(now - chaseT, 64);
    chaseT = now;
    const k = still.matches ? 1 : 1 - Math.exp(-dt / LAG);
    rx += (px - rx) * k;
    ry += (py - ry) * k;
    placeRing();
  };
  const runChase = (on) => {
    if (on && !chase) {
      chaseT = performance.now();
      chase = requestAnimationFrame(chaseTick);
    } else if (!on && chase) {
      cancelAnimationFrame(chase);
      chase = 0;
    }
  };
  const showRing = (on) => {
    if (on) makeRing();
    if (!ring) return;
    if (on && !ring.classList.contains('is-on')) jump();
    ring.classList.toggle('is-on', on);
    runChase(on || held);
  };
  const arcTo = (p) => {
    if (arc) arc.style.strokeDashoffset = (ARC * (1 - p)).toFixed(2);
  };
  const holdTick = () => {
    holdRaf = requestAnimationFrame(holdTick);
    const t = Math.min((performance.now() - holdT0) / HOLD_MS, 1);
    arcTo(MIN + (1 - MIN) * t);
    if (t >= 1) {
      cancelAnimationFrame(holdRaf);
      holdRaf = 0;
      ring.classList.remove('is-on');
      hero.dispatchEvent(new CustomEvent('hero-hold', { bubbles: true }));
    }
  };
  // Over the hero, and not on something that does its own thing when pressed.
  // Only on the first screen: with the scroll scene running, hero-scene.ts says
  // which part is up (data-stage); without it, the intro section itself.
  const overHero = (el) =>
    !!(
      hero &&
      el &&
      el.nodeType === 1 &&
      hero.contains(el) &&
      !el.closest('a, button, input, select, textarea, label') &&
      (hero.dataset.stage ? hero.dataset.stage === 'intro' : !!el.closest('.hero__intro'))
    );

  const holdStart = (e) => {
    if (e.button !== 0 || e.pointerType === 'touch' || !overHero(e.target)) return;
    held = true;
    holdT0 = performance.now();
    makeRing();
    arcTo(0);
    ring.classList.add('is-on', 'is-holding');
    root.classList.add('cur-holding');
    runChase(true);
    if (!holdRaf) holdRaf = requestAnimationFrame(holdTick);
  };
  const holdEnd = () => {
    if (!held) return;
    held = false;
    cancelAnimationFrame(holdRaf);
    holdRaf = 0;
    root.classList.remove('cur-holding');
    if (ring) {
      ring.classList.remove('is-holding');
      arcTo(0);
    }
    showRing(overHero(document.elementFromPoint(px, py)));
  };

  // ---- pointer ----
  const place = (el) => {
    const field = !!(el && el.closest && el.closest(FIELD));
    root.classList.toggle('cur-on', tracking && !field);
    if (field) {
      merge(null);
      showRing(false);
      return;
    }
    setTone(toneFor(colorAt(px, py)));
    merge(el && el.closest ? el.closest('[data-cur-fill]') : null);
    if (!held) showRing(overHero(el));
  };
  const update = () => {
    queued = false;
    if (tracking) place(document.elementFromPoint(px, py));
  };
  const queue = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(update);
  };

  document.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType === 'touch') return;
      px = e.clientX;
      py = e.clientY;
      tracking = true;
      dot.style.transform = `translate3d(${px}px,${py}px,0)`;
      queue();
    },
    { passive: true },
  );
  document.addEventListener('pointerdown', holdStart);
  window.addEventListener('pointerup', holdEnd);
  window.addEventListener('pointercancel', holdEnd);
  // Left the window or went into an iframe
  const leave = () => {
    tracking = false;
    root.classList.remove('cur-on');
    merge(null);
    showRing(false);
    holdEnd();
  };
  document.addEventListener('pointerout', (e) => {
    if (!e.relatedTarget) leave();
  });
  window.addEventListener('blur', leave);
  // The page moves under a still pointer: re-check what is under it.
  window.addEventListener('scroll', () => tracking && queue(), { passive: true });
}
