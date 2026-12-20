// Contáctanos covers the page's last section, which stays fixed: on the home
// page the FAQ (with its phone) never moves up. Everything above that section
// (Servicios on the home page) keeps scrolling up until it is off screen, and
// Contáctanos slides up over the fixed section from the first pixel.
//
// How: <main> is sticky (html.contact-armed, --main-stick) from the moment
// its last section's top reaches the top of the screen (or, if that section is
// shorter than the screen, its bottom reaches the bottom), and Contáctanos is
// pulled up (--contact-pull) so it starts covering at that moment. The elements before the last section would stop
// with it, so they get a `translate` that grows with the scroll from that point
// on, at the page's pace: they keep moving as if nothing were stuck.
//
// Where the browser has scroll-driven animations that offset is a
// scroll-timeline animation, applied in the same frame as the scroll (a scroll
// listener lands a frame late and the section jitters); elsewhere a scroll
// listener sets it.

const root = document.documentElement;
const main = document.getElementById('main');
const stack = document.querySelector<HTMLElement>('.contact-stack');

// Every other page (/highbos, /highpos, /servicios, /nosotros...): nothing is
// held for long and nothing else moves differently. The page scrolls as usual
// until its end reaches the bottom of the screen; from there <main> stays put
// (sticky, its bottom on the screen's bottom) and Contáctanos slides up over
// the last section.
if (main && stack && !main.querySelector('[data-cover-dwell]')) {
  root.classList.add('has-contact-cover');
  const mainTop = () =>
    stack.offsetTop - (parseFloat(getComputedStyle(stack).marginTop) || 0) - main.offsetHeight;
  const stickAt = () => mainTop() + main.offsetHeight - window.innerHeight;
  const arm = () => root.classList.toggle('contact-armed', window.scrollY >= stickAt() - window.innerHeight / 2);
  const build = () => {
    root.style.setProperty('--main-stick', `${Math.min(0, window.innerHeight - main.offsetHeight)}px`);
    root.style.setProperty('--contact-pull', '0px');
    arm();
  };
  window.addEventListener('scroll', arm, { passive: true });
  window.addEventListener('resize', build, { passive: true });
  new ResizeObserver(build).observe(main);
  build();
}

// The home page: its last section (the FAQ, marked data-cover-dwell) stays
// fixed while what is above it scrolls away, then Contáctanos covers it.
if (main && stack && main.querySelector('[data-cover-dwell]')) {
  root.classList.add('has-contact-cover');

  type ST = new (o: object) => AnimationTimeline;
  const ScrollTimelineCtor = (window as unknown as { ScrollTimeline?: ST }).ScrollTimeline;

  // The page's last section (on the home page the FAQ, last inside the
  // Servicios/FAQ stack) and what comes right before it in its own parent.
  const isContent = (el: Element) => !/^(SCRIPT|STYLE|LINK|TEMPLATE|NOSCRIPT)$/.test(el.tagName);
  // Last child that is page content: a component's <script> can come after its
  // section (the FAQ's does), and must not count as the last section.
  const lastContent = (parent: Element) => {
    let el = parent.lastElementChild;
    while (el && !isContent(el)) el = el.previousElementSibling;
    return el as HTMLElement | null;
  };
  const lastSection = () => {
    let el = lastContent(main);
    while (el && el.hasAttribute('data-svc-stack')) {
      const inner = lastContent(el);
      if (!inner) break;
      el = inner;
    }
    return el;
  };
  const last = lastSection();
  const above: HTMLElement[] = [];
  for (let el = last?.previousElementSibling as HTMLElement | null; el; el = el.previousElementSibling as HTMLElement | null) {
    if (isContent(el)) above.push(el);
  }

  // A last section marked data-cover-dwell (the FAQ) gets DWELL screens of
  // scroll, once what is above it has gone, before Contáctanos comes up; their
  // start sends it 'cover:dwell' (the FAQ turns its phone on).
  const DWELL = 0.8;
  const dwell = () => (last?.hasAttribute('data-cover-dwell') ? Math.round(DWELL * window.innerHeight) : 0);
  let dwelt = false;
  // Lets the section make room for what it shows during the dwell (the FAQ's banner).
  if (last?.hasAttribute('data-cover-dwell')) last.classList.add('is-cover-last');
  const checkDwell = () => {
    if (dwelt || !last || !dwell()) return;
    // Contáctanos' top reaches the bottom of the screen at stack.offsetTop - vh.
    if (window.scrollY >= stack.offsetTop - window.innerHeight - dwell()) {
      dwelt = true;
      last.dispatchEvent(new CustomEvent('cover:dwell'));
    }
  };

  let anims: Animation[] = [];
  // How much of <main>'s end stays on screen while it is stuck: the last
  // section from its top (it never moves up, even if taller than the screen),
  // or the last screen if that section is shorter.
  const hold = () => Math.max(last ? last.offsetHeight : 0, window.innerHeight);
  // <main>'s top in the page as laid out. Not main.offsetTop: while main is
  // stuck that reports the stuck position, which grows with the scroll (in
  // browsers without scroll timelines that froze Servicios). The stack after it
  // is not sticky.
  const mainTop = () =>
    stack.offsetTop - (parseFloat(getComputedStyle(stack).marginTop) || 0) - main.offsetHeight;
  // Scroll position at which <main> sticks.
  const stickAt = () => mainTop() + main.offsetHeight - hold();

  // <main> is made sticky (html.contact-armed) only from half a screen before
  // it would stick: until it sticks, sticky and static look the same, so the
  // switch is invisible, and before it <main> is no stacking context of its
  // own (the sections inside keep their layers).
  const arm = () => root.classList.toggle('contact-armed', window.scrollY >= stickAt() - window.innerHeight / 2);

  const onScroll = () => {
    checkDwell();
    arm();
    if (anims.length || !above.length) return;
    const y = Math.min(0, Math.round(stickAt() - window.scrollY));
    for (const el of above) el.style.translate = y ? `0 ${y}px` : '';
  };

  const build = () => {
    const vh = window.innerHeight;
    const h = hold();
    root.style.setProperty('--main-stick', `${Math.min(0, h - main.offsetHeight)}px`);
    // Contáctanos starts rising the moment what is above the last section has
    // left the screen: pulled up when that section is taller than the screen
    // (held from its top, nothing above it is left), pushed down by what is
    // still showing above it when it is shorter.
    root.style.setProperty('--contact-pull', `${Math.round(vh - (last ? last.offsetHeight : vh)) + dwell()}px`);
    anims.forEach((a) => a.cancel());
    anims = [];
    const scroller = document.scrollingElement || document.documentElement;
    const max = scroller.scrollHeight - vh;
    const at = stickAt();
    arm();
    if (!above.length || !ScrollTimelineCtor || max <= 0 || at >= max) return onScroll();
    const frames: Keyframe[] = [
      { offset: 0, translate: '0 0px' },
      { offset: Math.max(0, at / max), translate: '0 0px' },
      { offset: 1, translate: `0 ${-Math.round(max - at)}px` },
    ];
    const timeline = new ScrollTimelineCtor({ source: scroller, axis: 'block' });
    for (const el of above) el.style.translate = '';
    anims = above.map((el) => el.animate(frames, { timeline, fill: 'both', easing: 'linear' }));
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', build, { passive: true });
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
  build();
  checkDwell();
}
