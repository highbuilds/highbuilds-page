// «Ingresar» on the home page: the page goes up to the hero and the camera pushes
// into the phone's screen until its black covers everything; /login starts on the
// same black. The screen is off for the whole trip: a visitor already on the hero
// sees it lock as the push begins, one coming from below finds it off.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { cta } from '../../data/site';
import { OFF_LEAD } from './hero-scene';

/** Seconds the trip up takes: by distance (viewports per second), within these. */
const RISE = { min: 0.6, max: 2.2, pace: 4.5 };
const ZOOM = 1.1;
/** The screen ends this much larger than the viewport, so its round corners stay outside. */
const COVER = 1.25;

/**
 * Leaves quickly and spends most of its time slowing down: what is below the hero
 * goes by fast, and the hero's own sequence (its last stretch) plays softly.
 */
const riseEase = (t: number) => 1 - (1 - t ** 1.4) ** 1.9;

async function rise(hero: HTMLElement) {
  const st = ScrollTrigger.getAll().find((trigger) => trigger.trigger === hero);
  const root = document.documentElement;
  const go = (y: number) => {
    if (!st) return window.scrollTo({ top: y, behavior: 'instant' });
    // The hero follows the scroll with scrub smoothing. Here the ease is the
    // smoothing: catch up at once, so it arrives with the page and not after it.
    st.scroll(y);
    st.update();
    st.getTween()?.progress(1);
  };
  // st.scroll() has no `behavior`: the page's smooth scrolling would delay it.
  root.style.scrollBehavior = 'auto';
  // Nothing on the hero moves over its first OFF_LEAD viewports: the trip ends
  // where they start, and that still stretch is skipped.
  const still = window.innerHeight * OFF_LEAD;
  const pos = { y: window.scrollY };
  if (pos.y > still) {
    await gsap.to(pos, {
      y: still,
      duration: gsap.utils.clamp(RISE.min, RISE.max, (pos.y - still) / window.innerHeight / RISE.pace),
      ease: riseEase,
      onUpdate: () => go(pos.y),
    });
  }
  go(0);
  root.style.scrollBehavior = '';
}

async function zoom(hero: HTMLElement, screen: HTMLElement) {
  const s = screen.getBoundingClientRect();
  const h = hero.getBoundingClientRect();
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const scale = Math.max(vw / s.width, vh / s.height) * COVER;
  // The one point that stays still while the screen's centre travels to the viewport's.
  const still = (view: number, centre: number) => (view / 2 - scale * centre) / (1 - scale);
  const x = still(vw, s.left + s.width / 2) - h.left;
  const y = still(vh, s.top + s.height / 2) - h.top;

  // The scaled hero must not widen the page. On <main>, so the scrollbar stays put.
  hero.closest('main')?.style.setProperty('overflow', 'clip');
  hero.style.transformOrigin = `${x}px ${y}px`;

  const cam = { t: 0 };
  await gsap.to(cam, {
    t: 1,
    duration: ZOOM,
    // Starts gently but at once: the trip up has just slowed down to nothing.
    ease: (t) => t ** 1.5,
    // Exponential: a linear scale would rush at first and crawl at the end.
    onUpdate: () => {
      hero.style.transform = `scale(${scale ** cam.t})`;
    },
  });
}

export function initEnterLogin(hero: HTMLElement) {
  const chat = hero.querySelector<HTMLElement>('[data-hero-chat]');
  const say = hero.querySelector<HTMLElement>('[data-hero-say]');
  const nav = document.querySelector<HTMLElement>('[data-nav]');
  if (!chat) return;

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  /** Set while the trip runs: aborting it gives the scroll back. */
  let trip: AbortController | null = null;

  // The trip is ours: the visitor's own scrolling would fight it.
  const block = (e: Event) => e.preventDefault();
  const SCROLL_KEYS = new Set([' ', 'ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End']);
  const blockKeys = (e: KeyboardEvent) => {
    if (SCROLL_KEYS.has(e.key)) e.preventDefault();
  };

  const play = async (href: string) => {
    trip = new AbortController();
    const { signal } = trip;
    window.addEventListener('wheel', block, { passive: false, signal });
    window.addEventListener('touchmove', block, { passive: false, signal });
    window.addEventListener('keydown', blockKeys, { signal });
    const prefetch = document.createElement('link');
    prefetch.rel = 'prefetch';
    prefetch.href = href;
    document.head.append(prefetch);
    try {
      // From the click: coming from below, the title never shows on the way up.
      hero.classList.add('is-entering');
      chat.classList.add('is-locked');
      say?.classList.add('is-locked');
      if (nav) gsap.to(nav, { autoAlpha: 0, y: -24, duration: 0.3, ease: 'power2.in' });
      await rise(hero);
      await zoom(hero, chat);
    } finally {
      // Whatever happens to the animation, the link still works.
      window.location.assign(href);
    }
  };

  document.addEventListener('click', (e) => {
    const link = (e.target as Element).closest?.<HTMLAnchorElement>('a[href]');
    if (link?.getAttribute('href') !== cta.login.href) return;
    if (trip) return e.preventDefault();
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || reduce.matches) return;
    e.preventDefault();
    void play(link.href);
  });

  // Back from /login with the page kept in memory: undo the zoom.
  window.addEventListener('pageshow', (e) => {
    if (!e.persisted || !trip) return;
    trip.abort();
    trip = null;
    hero.classList.remove('is-entering');
    chat.classList.remove('is-locked');
    say?.classList.remove('is-locked');
    hero.style.transform = '';
    hero.style.transformOrigin = '';
    hero.closest('main')?.style.removeProperty('overflow');
    if (nav) gsap.set(nav, { clearProps: 'opacity,visibility,transform' });
  });
}
