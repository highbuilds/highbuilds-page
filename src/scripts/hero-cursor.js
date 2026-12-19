/* ==== Hero mouse follower (from the old highbuilds.com, src/js/cursor.js) ====
   Over the hero ([data-hero], home only) a lavender dot replaces the native
   cursor and tracks it 1:1; elsewhere the dot hides. The zone is re-checked on
   scroll too, since the hero scrolls away under a still pointer. The nav
   counts as hero while it sits over it. Styles: src/styles/hero-cursor.css. */
const hero = document.querySelector('[data-hero]');
if (hero && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
  const R = 10; // dot radius (20px dot, top-left corner on the pointer)
  const root = document.documentElement;
  const nav = document.querySelector('[data-nav]');
  const dot = document.createElement('div');
  dot.className = 'cur-dot';
  dot.setAttribute('aria-hidden', 'true');
  document.body.append(dot);

  let px = 0;
  let py = 0;
  let on = false;
  let tracking = false;
  let scrollQueued = false;
  let merged = null; // button the dot is merged into

  const isHero = (el) => {
    if (!el || el.nodeType !== 1) return false;
    if (hero.contains(el)) return true;
    return !!(nav && nav.contains(el) && py < hero.getBoundingClientRect().bottom);
  };

  // Fill circle center = dot center, in the button's own box
  const aim = (btn) => {
    const r = btn.getBoundingClientRect();
    const x = px + R - r.left;
    const y = py + R - r.top;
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
      // Snap a dot-sized circle under the dot, then let it grow
      btn.classList.add('cur-snap');
      const { r, x, y } = aim(btn);
      btn.style.setProperty('--cur-r', `${R}px`);
      btn.getBoundingClientRect();
      btn.classList.remove('cur-snap');
      const far = Math.hypot(Math.max(x, r.width - x), Math.max(y, r.height - y));
      btn.style.setProperty('--cur-r', `${Math.ceil(far) + 2}px`);
    }
    dot.style.visibility = btn ? 'hidden' : '';
  };

  const show = (next) => {
    if (!next) merge(null);
    if (next === on) return;
    on = next;
    dot.style.opacity = on ? '1' : '0';
    root.classList.toggle('cur-in-hero', on);
  };
  const place = (el) => {
    const inHero = isHero(el);
    show(inHero);
    if (inHero) merge(el.closest('[data-cur-fill]'));
  };

  document.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType === 'touch') return;
      px = e.clientX;
      py = e.clientY;
      tracking = true;
      dot.style.transform = `translate3d(${px}px,${py}px,0)`;
      place(e.target);
    },
    { passive: true },
  );

  // Left the window or went into an iframe
  document.addEventListener('pointerout', (e) => {
    if (!e.relatedTarget) {
      tracking = false;
      show(false);
    }
  });
  window.addEventListener('blur', () => {
    tracking = false;
    show(false);
  });

  window.addEventListener(
    'scroll',
    () => {
      if (!tracking || scrollQueued) return;
      scrollQueued = true;
      requestAnimationFrame(() => {
        scrollQueued = false;
        if (tracking) place(document.elementFromPoint(px, py));
      });
    },
    { passive: true },
  );
}
