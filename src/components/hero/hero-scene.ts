// Hero -> "Software a tu medida" transition.
// The phone screen and the card are the same element ([data-card]): a white layer
// whose visible shape is a clip-path that morphs from the screen rectangle to the
// stepped card. The timeline only animates normalized values (0..1); `render()`
// turns them into px with the current geometry, so a resize or ScrollTrigger
// refresh can re-measure at any time without rebuilding the timeline.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  HAND,
  NAV_BOTTOM,
  STACKED_QUERY,
  computeLayout,
  handBox,
  morphShape,
  screenOf,
  shapePath,
  type Layout,
  type Shape,
} from './geometry';

gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });

/** Pinned scroll length, in viewport heights. */
const PIN_LENGTH = 1.8;

interface Refs {
  hero: HTMLElement;
  stage: HTMLElement;
  software: HTMLElement;
  title: HTMLElement;
  hand: HTMLElement;
  card: HTMLElement;
  content: HTMLElement;
  inner: HTMLElement;
  reveal: HTMLElement[];
  clients: HTMLElement;
  characterLayer: HTMLElement;
  characterImg: HTMLElement;
}

function getRefs(hero: HTMLElement): Refs | null {
  const q = <T extends HTMLElement>(sel: string) => hero.querySelector<T>(sel);
  const refs = {
    hero,
    stage: q('[data-hero-stage]'),
    software: q('[data-software]'),
    title: q('[data-hero-title]'),
    hand: q('[data-hand]'),
    card: q('[data-card]'),
    content: q('[data-card-content]'),
    inner: q('[data-card-inner]'),
    reveal: Array.from(hero.querySelectorAll<HTMLElement>('[data-reveal]')),
    clients: q('[data-clients-box]'),
    characterLayer: q('[data-character]'),
    characterImg: q('[data-character-img]'),
  };
  for (const value of Object.values(refs)) if (!value) return null;
  return refs as Refs;
}

function px(v: number) {
  return `${Math.round(v * 100) / 100}px`;
}

function place(el: HTMLElement, b: { x: number; y: number; w: number; h: number }) {
  el.style.left = px(b.x);
  el.style.top = px(b.y);
  el.style.width = px(b.w);
  el.style.height = px(b.h);
}

/** Natural height of the card text at a given width. */
function measurer(r: Refs) {
  return (width: number) => {
    r.content.style.width = px(width);
    r.inner.style.height = 'auto';
    const h = r.inner.offsetHeight;
    r.inner.style.height = '';
    return h;
  };
}

/** Stacked (mobile) card layout: phones and portrait tablets. Same query as the CSS in Hero.astro. */
const mobileQuery = window.matchMedia(STACKED_QUERY);

/** Panel size at sub-pixel precision (client* values are rounded). */
function panelSize(el: HTMLElement) {
  const rect = el.getBoundingClientRect();
  return { pw: rect.width, ph: rect.height };
}

function textPad(r: Refs) {
  return parseFloat(getComputedStyle(r.inner).paddingLeft) || 0;
}

function frameSize(r: Refs) {
  return parseFloat(getComputedStyle(r.hero).paddingTop) || 0;
}

/** Positions text, client slots and character for a final layout. */
function applyLayout(r: Refs, L: Layout) {
  place(r.content, L.content);
  place(r.clients, L.clients);
  place(r.characterImg, L.character);
  r.characterLayer.style.clipPath = L.characterClip;
  r.characterLayer.style.display = L.showCharacter ? '' : 'none';
}

function clearInline(r: Refs) {
  for (const el of [r.content, r.clients, r.characterImg, r.characterLayer, r.card, r.hand, r.inner]) {
    el.removeAttribute('style');
  }
  gsap.set([r.title, ...r.reveal, r.clients], { clearProps: 'all' });
  r.hero.classList.remove('is-laid-out', 'is-motion');
}

/** Pinned, scroll-driven transition. */
function setupMotion(r: Refs) {
  r.hero.classList.add('is-laid-out', 'is-motion');

  const measure = measurer(r);
  const state = { hand: 0, m: 0, char: 0 };
  // Last rendered values: overlapping tweens call render() several times per frame.
  const last = { hand: NaN, m: NaN, char: NaN };
  let layout: Layout | null = null;
  let screen: Shape | null = null;
  let travel = 0;

  /** Writes only what changed; `force` after a relayout, when the geometry changed. */
  const render = (force = false) => {
    if (!layout || !screen) return;
    if (force || state.m !== last.m) {
      r.card.style.clipPath = `path('${shapePath(morphShape(screen, layout.shape, state.m))}')`;
    }
    if (force || state.hand !== last.hand) {
      r.hand.style.transform = `translate3d(0, ${px(state.hand * travel)}, 0)`;
    }
    if (force || state.char !== last.char) {
      r.characterImg.style.transform = `translate3d(0, ${px((1 - state.char) * layout.characterHide)}, 0)`;
    }
    Object.assign(last, state);
  };

  const relayout = () => {
    const { pw, ph } = panelSize(r.stage);
    if (!pw || !ph) return;
    const mobile = mobileQuery.matches;
    layout = computeLayout(pw, ph, NAV_BOTTOM - frameSize(r), mobile, textPad(r), measure);
    applyLayout(r, layout);

    // The hand box comes from the panel size, never from the DOM: during a
    // refresh the timeline can jump without onUpdate, so the hand's current
    // transform may not match `state`.
    const hand = handBox(pw, ph, mobile);
    screen = screenOf(hand);
    travel = ph - (hand.y + (HAND.top * hand.h) / HAND.h) + 24;
    render(true);
  };

  relayout();

  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: r.hero,
      start: 'top top',
      end: () => `+=${Math.round(window.innerHeight * PIN_LENGTH)}`,
      pin: true,
      scrub: 0.6,
      anticipatePin: 1,
      invalidateOnRefresh: true,
      // Re-sync the DOM with `state` after every refresh, whatever progress it lands on.
      onRefresh: () => render(true),
    },
  });

  // Only opacity and y: the card text and buttons must stay focusable and in the
  // accessibility tree at every scroll position (no visibility: hidden).
  tl.to(r.title, { opacity: 0, y: -48, ease: 'power1.in', duration: 0.2 }, 0)
    .to(state, { hand: 1, ease: 'power1.in', duration: 0.34, onUpdate: render }, 0.04)
    .to(state, { m: 1, ease: 'power2.inOut', duration: 0.46, onUpdate: render }, 0.04)
    .fromTo(
      r.reveal,
      { opacity: 0, y: 28 },
      { opacity: 1, y: 0, ease: 'power2.out', duration: 0.14, stagger: 0.04 },
      0.5,
    )
    .fromTo(r.clients, { opacity: 0, y: 20 }, { opacity: 1, y: 0, ease: 'power2.out', duration: 0.14 }, 0.6)
    .to(state, { char: 1, ease: 'power2.out', duration: 0.26, onUpdate: render }, 0.62)
    .to({}, { duration: 0.12 }, 0.88);

  ScrollTrigger.addEventListener('refresh', relayout);

  // Keyboard focus inside the card before it has formed: jump to the end of the
  // pin so the focused element is visible.
  const onFocusIn = () => {
    const st = tl.scrollTrigger;
    if (st && st.progress < 1) window.scrollTo({ top: st.end, behavior: 'instant' });
  };
  r.card.addEventListener('focusin', onFocusIn);

  return () => {
    ScrollTrigger.removeEventListener('refresh', relayout);
    r.card.removeEventListener('focusin', onFocusIn);
    clearInline(r);
  };
}

/** No pin: hero and card are two consecutive sections, already in their final state. */
function setupStatic(r: Refs) {
  r.hero.classList.add('is-laid-out');
  const measure = measurer(r);

  let active = true;

  const relayout = () => {
    if (!active) return;
    const { pw, ph } = panelSize(r.software);
    if (!pw || !ph) return;
    const L = computeLayout(pw, ph, NAV_BOTTOM - frameSize(r), mobileQuery.matches, textPad(r), measure);
    applyLayout(r, L);
    r.card.style.clipPath = `path('${shapePath(L.shape)}')`;
  };

  let queued = false;
  const onResize = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      relayout();
    });
  };

  relayout();
  window.addEventListener('resize', onResize);
  document.fonts?.ready.then(relayout);

  return () => {
    active = false;
    window.removeEventListener('resize', onResize);
    clearInline(r);
  };
}

export function initHeroScene(hero: HTMLElement) {
  const refs = getRefs(hero);
  if (!refs) return;

  const mm = gsap.matchMedia();
  // Pinned transition needs motion allowed and enough height for the card.
  mm.add('(prefers-reduced-motion: no-preference) and (min-height: 540px)', () => setupMotion(refs));
  mm.add('(prefers-reduced-motion: reduce), (max-height: 539px)', () => setupStatic(refs));

  // Web fonts change the text height: re-measure once they are in.
  document.fonts?.ready.then(() => ScrollTrigger.refresh());

}
