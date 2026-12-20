// Contáctanos enters like «¿Te suena?» on the home page: the page above it
// stays still and the section slides up over it, its top edge at 1 - coverAt(t)
// of the screen across COVER_SCROLL screens of scroll.
//
// How: <main> is sticky (html.has-contact-cover, --main-stick), so once its
// last section is on screen it stays put while Contáctanos covers it; the stack gets a gap of
// (COVER_SCROLL - 1) screens above it so <main> already holds when the section
// first shows; and an offset pulls the stack up into that gap at the eased
// pace. Same maths as the hero hold in hero-scene.ts (liftAt).
//
// Where the browser has scroll-driven animations the offset is a
// scroll-timeline animation, applied in the same frame as the scroll; elsewhere
// a scroll listener sets it. With reduced motion there is no offset or gap:
// the section simply covers the still page at scroll speed.

// One screen at the page's pace: Contáctanos starts covering the moment the
// page above stops (no slow start, which left a screen of plain white).
// Raise COVER_SCROLL and use an eased coverAt (t * t) for a slow entrance.
const COVER_SCROLL = 1;
const coverAt = (t: number) => t;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

const root = document.documentElement;
const stack = document.querySelector<HTMLElement>('.contact-stack');
const main = document.getElementById('main');

const section = stack?.querySelector<HTMLElement>('.legacy-contact') ?? stack;

if (stack && main && section) {
  root.classList.add('has-contact-cover');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  type ST = new (o: object) => AnimationTimeline;
  const ScrollTimelineCtor = (window as unknown as { ScrollTimeline?: ST }).ScrollTimeline;
  let anim: Animation | null = null;

  // Offset (px) of the stack at cover progress t, for a screen of vh px.
  const offsetAt = (t: number, vh: number) =>
    Math.round(vh * (1 - coverAt(t) - COVER_SCROLL * (1 - t)));

  const range = () => {
    const vh = window.innerHeight;
    // offsetTop is the layout position: unaffected by <main> being stuck.
    const start = stack.offsetTop - COVER_SCROLL * vh;
    return { vh, start, length: COVER_SCROLL * vh };
  };

  // The page's last section (on the home page the FAQ, last inside the
  // Servicios/FAQ stack).
  const lastSection = () => {
    let el = main.lastElementChild as HTMLElement | null;
    while (el && el.hasAttribute('data-svc-stack') && el.lastElementChild) el = el.lastElementChild as HTMLElement;
    return el;
  };
  // Sticky top that holds <main> once its last section's top reaches the top
  // of the screen, so everything above it (Servicios on the home page) has
  // scrolled out of view; a last section taller than the screen is held at its
  // end instead, so all of it can be read.
  const stick = () => {
    const vh = window.innerHeight;
    const last = lastSection();
    const shown = Math.min(last ? last.offsetHeight : vh, vh);
    root.style.setProperty('--main-stick', `${Math.min(0, shown - main.offsetHeight)}px`);
  };

  const setStatic = () => {
    anim?.cancel();
    anim = null;
    section.style.transform = '';
    root.style.setProperty('--contact-gap', '0px');
  };

  const onScroll = () => {
    if (reduce.matches || anim) return;
    const { vh, start, length } = range();
    const t = clamp((window.scrollY - start) / length, 0, 1);
    section.style.transform = `translate3d(0, ${offsetAt(t, vh)}px, 0)`;
  };

  const build = () => {
    stick();
    if (reduce.matches) return setStatic();
    const vh = window.innerHeight;
    root.style.setProperty('--contact-gap', `${Math.round((COVER_SCROLL - 1) * vh)}px`);
    const scroller = document.scrollingElement || document.documentElement;
    const max = scroller.scrollHeight - vh;
    anim?.cancel();
    anim = null;
    if (!ScrollTimelineCtor || max <= 0) {
      section.style.transform = '';
      return onScroll();
    }
    const { start, length } = range();
    const steps = 24;
    const frames: Keyframe[] = [{ offset: 0, transform: `translate3d(0, ${offsetAt(0, vh)}px, 0)` }];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      frames.push({
        offset: clamp((start + t * length) / max, 0, 1),
        transform: `translate3d(0, ${offsetAt(t, vh)}px, 0)`,
      });
    }
    frames.push({ offset: 1, transform: 'translate3d(0, 0px, 0)' });
    for (let i = 1; i < frames.length; i++) {
      frames[i].offset = Math.max(frames[i].offset as number, frames[i - 1].offset as number);
    }
    section.style.transform = '';
    anim = section.animate(frames, {
      timeline: new ScrollTimelineCtor({ source: scroller, axis: 'block' }),
      fill: 'both',
      easing: 'linear',
    });
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', build, { passive: true });
  reduce.addEventListener('change', build);
  // Keyframes are fractions of the page's scroll length: place them again
  // whenever the page grows or shrinks (images, the hero pin, open questions).
  let lastHeight = 0;
  new ResizeObserver(() => {
    const h = document.documentElement.scrollHeight;
    if (h !== lastHeight) {
      lastHeight = h;
      build();
    }
  }).observe(document.body);
  const stickWatch = new ResizeObserver(stick);
  stickWatch.observe(main);
  const last = lastSection();
  if (last) stickWatch.observe(last);
  build();
}
