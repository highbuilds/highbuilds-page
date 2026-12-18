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
  computeLayout,
  morphShape,
  screenShape,
  shapePath,
  type Layout,
  type Shape,
} from './geometry';
import { motionQuery } from './motion-query';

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
  r.hero.classList.toggle('is-mobile-layout', L.mobile);
}

function clearInline(r: Refs) {
  for (const el of [r.content, r.clients, r.characterImg, r.characterLayer, r.card, r.hand, r.inner]) {
    el.removeAttribute('style');
  }
  gsap.set([r.title, ...r.reveal, r.clients], { clearProps: 'all' });
  r.hero.classList.remove('is-laid-out', 'is-motion', 'is-mobile-layout');
}

/** Pinned, scroll-driven transition. */
function setupMotion(r: Refs) {
  r.hero.classList.add('is-laid-out', 'is-motion');

  const measure = measurer(r);
  const state = { title: 0, hand: 0, m: 0, char: 0 };
  let layout: Layout | null = null;
  let screen: Shape | null = null;
  let travel = 0;

  const render = () => {
    if (!layout || !screen) return;
    r.card.style.clipPath = `path('${shapePath(morphShape(screen, layout.shape, state.m))}')`;
    r.hand.style.transform = `translate3d(0, ${px(state.hand * travel)}, 0)`;
    r.characterImg.style.transform = `translate3d(0, ${px((1 - state.char) * layout.characterHide)}, 0)`;
  };

  const relayout = () => {
    const pw = r.stage.clientWidth;
    const ph = r.stage.clientHeight;
    if (!pw || !ph) return;
    layout = computeLayout(pw, ph, NAV_BOTTOM - frameSize(r), measure);
    applyLayout(r, layout);

    // Screen rectangle from the hand image's box, at sub-pixel precision
    // (offset* values are rounded) and without the current scroll translation.
    const handRect = r.hand.getBoundingClientRect();
    const stageRect = r.stage.getBoundingClientRect();
    const k = handRect.width / HAND.w;
    const hx = handRect.left - stageRect.left;
    const hy = handRect.top - stageRect.top - state.hand * travel;
    screen = screenShape(
      {
        x: hx + HAND.screen.x * k,
        y: hy + HAND.screen.y * k,
        w: HAND.screen.w * k,
        h: HAND.screen.h * k,
      },
      HAND.screen.r * k,
    );
    travel = ph - (hy + HAND.top * k) + 24;
    render();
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
    },
  });

  tl.to(r.title, { autoAlpha: 0, y: -48, ease: 'power1.in', duration: 0.2 }, 0)
    .to(state, { hand: 1, ease: 'power1.in', duration: 0.34, onUpdate: render }, 0.04)
    .to(state, { m: 1, ease: 'power2.inOut', duration: 0.46, onUpdate: render }, 0.04)
    .fromTo(
      r.reveal,
      { autoAlpha: 0, y: 28 },
      { autoAlpha: 1, y: 0, ease: 'power2.out', duration: 0.14, stagger: 0.04 },
      0.5,
    )
    .fromTo(r.clients, { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, ease: 'power2.out', duration: 0.14 }, 0.6)
    .to(state, { char: 1, ease: 'power2.out', duration: 0.26, onUpdate: render }, 0.62)
    .to({}, { duration: 0.12 }, 0.88);

  ScrollTrigger.addEventListener('refresh', relayout);

  return () => {
    ScrollTrigger.removeEventListener('refresh', relayout);
    clearInline(r);
  };
}

/** No pin: hero and card are two consecutive sections, already in their final state. */
function setupStatic(r: Refs) {
  r.hero.classList.add('is-laid-out');
  const measure = measurer(r);

  const relayout = () => {
    const pw = r.software.clientWidth;
    const ph = r.software.clientHeight;
    if (!pw || !ph) return;
    const L = computeLayout(pw, ph, NAV_BOTTOM - frameSize(r), measure);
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
    window.removeEventListener('resize', onResize);
    clearInline(r);
  };
}

export function initHeroScene(hero: HTMLElement) {
  const refs = getRefs(hero);
  if (!refs) return;

  const mm = gsap.matchMedia();
  // Pinned transition needs motion allowed and enough height for the card.
  mm.add(motionQuery('(prefers-reduced-motion: no-preference) and (min-height: 540px)'), () => setupMotion(refs));
  mm.add(motionQuery('(prefers-reduced-motion: reduce), (max-height: 539px)'), () => setupStatic(refs));

  // Web fonts change the text height: re-measure once they are in.
  document.fonts?.ready.then(() => ScrollTrigger.refresh());

  // Dev only: lets a browser check step the ticker when the tab is throttled.
  if (import.meta.env.DEV) {
    (window as unknown as { __heroDebug: unknown }).__heroDebug = { gsap, ScrollTrigger };
  }
}
