// «Ingresar» on the home page: the page goes up to the hero, the phone locks
// (its screen goes black) and the camera pushes into that screen until the black
// covers everything; /login starts on the same black.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { cta } from '../../data/site';

/** Seconds: the trip up (by distance, within these), the lit phone, the lock (.hchat__off) and the zoom. */
const RISE = { min: 0.5, max: 1.1 };
const LIT = 0.25;
const LOCK = 0.45;
const ZOOM = 1.1;
/** Longest wait for the hero's scrubbed timeline to come to rest at the top. */
const SETTLE_MS = 900;
/** The screen ends this much larger than the viewport, so its round corners stay outside. */
const COVER = 1.25;

const wait = (s: number) => new Promise<void>((done) => setTimeout(done, s * 1000));

async function rise() {
  const from = window.scrollY;
  if (from < 1) return;
  const pos = { y: from };
  await gsap.to(pos, {
    y: 0,
    duration: gsap.utils.clamp(RISE.min, RISE.max, from / 3000),
    ease: 'power2.inOut',
    onUpdate: () => window.scrollTo({ top: pos.y, behavior: 'instant' }),
  });
}

/** The hero follows the scroll with scrub smoothing: let its first frame arrive. */
async function settle(hero: HTMLElement) {
  const timeline = ScrollTrigger.getAll().find((st) => st.trigger === hero)?.animation;
  const limit = performance.now() + SETTLE_MS;
  while (timeline && timeline.progress() > 0.001 && performance.now() < limit) await wait(0.03);
}

async function zoom(hero: HTMLElement, screen: HTMLElement, nav: HTMLElement | null) {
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
  if (nav) gsap.to(nav, { autoAlpha: 0, y: -24, duration: 0.35, ease: 'power2.in' });

  const cam = { t: 0 };
  await gsap.to(cam, {
    t: 1,
    duration: ZOOM,
    ease: 'power1.in',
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
      await rise();
      await settle(hero);
      await wait(LIT);
      chat.classList.add('is-locked');
      say?.classList.add('is-off');
      await wait(LOCK);
      await zoom(hero, chat, nav);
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
    chat.classList.remove('is-locked');
    say?.classList.remove('is-off');
    hero.style.transform = '';
    hero.style.transformOrigin = '';
    hero.closest('main')?.style.removeProperty('overflow');
    if (nav) gsap.set(nav, { clearProps: 'opacity,visibility,transform' });
  });
}
