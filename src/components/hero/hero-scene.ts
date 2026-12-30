// Hero -> "Software a tu medida" transition.
// The lavender panel ([data-shape]) is the card: its clip-path shrinks from the
// whole panel to the stepped card while the ink frame around it grows. Over it,
// an image sequence (hand with phone -> character with phone) is drawn on a
// canvas, scrubbed by the scroll. The timeline only animates one normalized value
// (0..1); `render()` turns it into px with the current geometry, so a resize or
// ScrollTrigger refresh can re-measure at any time without rebuilding the timeline.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  FRAME,
  INTRO,
  NAV_BOTTOM,
  STACKED_QUERY,
  clamp,
  computeLayout,
  coverBox,
  frameUrl,
  introBox,
  lerpBox,
  morphShape,
  panelShape,
  shapePath,
  stackedBox,
  bottomCutClip,
  type Box,
  type Layout,
  type Shape,
} from './geometry';
import { lowData, readsAvif, speedMeter } from './connection';

gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });

/** Pinned scroll length, in viewport heights. */
const PIN_LENGTH = 2.4;
/**
 * Scroll at the very start, in viewports, where nothing moves yet: the phone
 * screen turns off there, like an iPhone being locked (Hero.astro), and only
 * then the panel starts closing in.
 */
export const OFF_LEAD = 0.35;
/** OFF_LEAD in timeline units (1 = PIN_LENGTH viewports). */
const OFF = OFF_LEAD / PIN_LENGTH;
/** Extra pinned viewports after the transition: the next section slides up over the finished card. */
const HOLD = 1;
/**
 * Scroll it takes the next section to cover the card, in viewports: longer
 * than HOLD, so it rises slower than the page (its pace is set by coverAt)
 * and the swipe stays in view. It is pulled up by HOLD, so during the hold it
 * is moved by the difference, which shrinks to 0 as it lands.
 */
const HOLD_SCROLL = 2.6;
/**
 * Second sequence, on the finished card: Kaleina swipes up on the phone and
 * drops it (public/images/hero/swipe, re-framed to the first sequence's frame
 * by scripts/hero-swipe-frames.py). It runs from frame 0 to SWIPE_AT over SWIPE_LEAD
 * viewports, then the rest plays during the hold, while the next section
 * rises: SWIPE_AT is the frame right after her finger touches the screen and
 * starts sliding up.
 */
const SWIPE_COUNT = 130;
const SWIPE_AT = 50;
const SWIPE_LEAD = 1.8;
/**
 * How the next section covers the card over the hold (t = hold progress, 0 to
 * 1, returns the covered share of the viewport): it starts slow, so the phone
 * drop (frames ~60 to ~92) stays in view while the section is already coming
 * in, and speeds up once she is only reacting.
 */
const coverAt = (t: number) => t * t;
/**
 * Swipe frame from which the dropped phone reaches the card's bottom edge
 * (its lowest pixel left of the body passes row 1017 of 1076 at frame 80 and
 * touches the edge at 84). From here the next section is always over that edge.
 */
const PHONE_NEAR = 78;
/** Frames over which that guard eases in before PHONE_NEAR. */
const PHONE_EASE = 6;
/** Distance kept between the next section's top and the card's bottom edge, px. */
const PHONE_MARGIN = 28;
/** Timeline progress at which the sequence reaches its last frame. */
const FRAMES_END = 0.86;
/** Timeline progress up to which the first screen counts as up. */
const INTRO_UNTIL = 0.05;
/** Where a click on Kaleina, on the card, takes you. */
const KALEINA_URL = 'https://kaleina.highbuilds.com';
/** Timeline progress at which the panel has become the card. */
const MORPH_END = 0.72;

/** A set of files for both sequences. */
interface FrameSet {
  /** Folder suffix. */
  suffix: string;
  ext: 'webp' | 'avif';
  /** Every step-th frame exists, plus the last one of each sequence. */
  step: number;
  /** First source column each file holds: they run from it to the right edge, full height. */
  cropX: number;
  /** Better files of the same frames (same step and cropX), that can replace these later. */
  upgrade?: FrameSet;
}
const FULL_SET: FrameSet = { suffix: '', ext: 'webp', step: 1, cropX: 0 };
/** The same frames at about 40 % of the weight, until the connection proves fast. */
const LIGHT_SET: FrameSet = { ...FULL_SET, suffix: '-l', ext: 'avif', upgrade: FULL_SET };
/** Phones: cropped, smaller and half the frames (scripts/hero-light-frames.py). */
const PHONE_SET: FrameSet = { suffix: '-m', ext: 'webp', step: 2, cropX: 690 };
const phoneQuery = window.matchMedia('(max-width: 720px)');

const framePath = (folder: string, name: string) => (set: FrameSet, i: number) =>
  frameUrl(folder + set.suffix, `${name}-${String(i).padStart(3, '0')}`, set.ext);

/** Frames downloading at once: enough to fill the connection, few enough to keep the order. */
const PARALLEL = 24;

interface Refs {
  hero: HTMLElement;
  stage: HTMLElement;
  software: HTMLElement;
  title: HTMLElement;
  introFrame: HTMLImageElement;
  chat: HTMLElement;
  shape: HTMLElement;
  frames: HTMLElement;
  canvas: HTMLCanvasElement;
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
    introFrame: q<HTMLImageElement>('[data-intro-frame]'),
    chat: q('[data-hero-chat]'),
    shape: q('[data-shape]'),
    frames: q('[data-frames]'),
    canvas: q<HTMLCanvasElement>('[data-frames-canvas]'),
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

function place(el: HTMLElement, b: Box) {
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

/** Stage size at sub-pixel precision (client* values are rounded). */
function panelSize(el: HTMLElement) {
  const rect = el.getBoundingClientRect();
  return { pw: rect.width, ph: rect.height };
}

function textPad(r: Refs) {
  return parseFloat(getComputedStyle(r.inner).paddingLeft) || 0;
}

function frameSize(r: Refs) {
  return parseFloat(getComputedStyle(r.hero).paddingLeft) || 0;
}

/** Top of the pinned stage: the ink frame, plus the nav's strip on phones (--hero-top). */
function stageTop(r: Refs) {
  return parseFloat(getComputedStyle(r.hero).paddingTop) || 0;
}

/**
 * Scale of frame 0 (CSS px per source px): --k in Hero.astro, read off the
 * chat on the phone's screen, which the CSS sizes with it.
 */
function introScale(r: Refs) {
  return parseFloat(getComputedStyle(r.chat).width) / INTRO.chatW || 0;
}

/** Corner radius of the lavender panel in the hero (the --radius-xl token). */
function panelRadius(r: Refs) {
  return parseFloat(getComputedStyle(r.hero).getPropertyValue('--radius-xl')) || 32;
}

/** Positions text and client slots for a final layout. */
function applyLayout(r: Refs, L: Layout) {
  place(r.content, L.content);
  place(r.clients, L.clients);
}

function clearInline(r: Refs) {
  for (const el of [r.content, r.clients, r.characterImg, r.characterLayer, r.card, r.inner, r.shape, r.frames]) {
    el.removeAttribute('style');
  }
  gsap.set([r.title, ...r.reveal, r.clients], { clearProps: 'all' });
  r.hero.classList.remove('is-laid-out', 'is-motion');
}

/**
 * One sequence. Its frames load in passes of decreasing stride (every 8th file,
 * then every 4th...), so a fast scroll always has a nearby frame to show.
 * `first` is frame 0 when the page already has it: the hero's own <img>.
 */
function frameLoader(
  count: number,
  step: number,
  path: (set: FrameSet, i: number) => string,
  first: HTMLImageElement | null,
  onLoad: (i: number) => void,
) {
  const images: (HTMLImageElement | null)[] = Array.from({ length: count }, () => null);

  if (first) {
    if (first.complete && first.naturalWidth > 0) images[0] = first;
    else first.addEventListener('load', () => ((images[0] = first), onLoad(0)), { once: true });
  }

  // Both ends first: the last frame is held until the next sequence is in.
  const order = new Set([0, count - 1]);
  for (const stride of [8, 4, 2, 1]) {
    for (let i = 0; i < count; i += stride * step) order.add(i);
  }
  if (first) order.delete(0);
  const queue = [...order];

  /** Frames that are in and have a better file still to load. */
  const upgrades: { i: number; set: FrameSet }[] = [];

  const load = (i: number, set: FrameSet) =>
    new Promise<void>((resolve) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        images[i] = img;
        if (set.upgrade) upgrades.push({ i, set: set.upgrade });
        onLoad(i);
        resolve();
      };
      // A lost frame is covered by its neighbours.
      img.onerror = () => resolve();
      img.src = path(set, i);
    });

  /** Starts the next download, or returns null when all have been asked for. */
  const loadNext = (set: FrameSet) => {
    const i = queue.shift();
    return i === undefined ? null : load(i, set);
  };
  /** The same, for the better files of the frames already in. */
  const upgradeNext = () => {
    const next = upgrades.shift();
    return next ? load(next.i, next.set) : null;
  };

  /** Loaded frame closest to `i`, or null if none is in yet. */
  const nearest = (i: number) => {
    for (let d = 0; d < count; d++) {
      const a = images[i - d];
      if (a) return { img: a, index: i - d };
      const b = images[i + d];
      if (b) return { img: b, index: i + d };
    }
    return null;
  };

  return { loadNext, upgradeNext, nearest };
}

/** Pinned, scroll-driven transition. */
function setupMotion(r: Refs) {
  r.hero.classList.add('is-laid-out', 'is-motion');

  const ctx = r.canvas.getContext('2d');
  if (!ctx) return () => clearInline(r);

  const measure = measurer(r);
  // p: the hero -> card transition; q: frame of the swipe sequence (0 = not started).
  const state = { p: 0, q: 0 };
  let layout: Layout | null = null;
  let panel: Shape | null = null;
  let intro: Box | null = null;
  let mobile = false;
  let dpr = 1;
  // Width of the ink frame around the stage: the canvas covers it too.
  let edge = 0;
  /** The card's bottom edge, in the frames' own coordinates: Kaleina is cut there. */
  let cutY = Infinity;
  // What is on the canvas, to skip redundant draws.
  let drawn = { index: -1, key: '' };
  let lastP = NaN;
  let lastQ = NaN;
  // Index space for `drawn`: 0..FRAME.count-1 is the first sequence, then the swipe.
  const swipeBase = FRAME.count;
  const wanted = () => (state.q > 0 ? swipeBase + Math.round(state.q) : frameIndex(state.p));

  // A frame closer to the one wanted than the one on screen, or that one in
  // better quality: draw it.
  let stopped = false;
  const onFrame = (i: number) => {
    if (stopped) return;
    const want = wanted();
    if (i === drawn.index || Math.abs(i - want) < Math.abs(drawn.index - want)) render(true);
  };
  const set = phoneQuery.matches ? PHONE_SET : FULL_SET;
  const loader = frameLoader(FRAME.count, set.step, framePath('frames', 'kaleina'), r.introFrame, onFrame);
  const swipeLoader = frameLoader(SWIPE_COUNT, set.step, framePath('swipe', 'swipe'), null, (i) =>
    onFrame(swipeBase + i),
  );

  const frameIndex = (p: number) => Math.round(clamp(p / FRAMES_END, 0, 1) * (FRAME.count - 1));

  const draw = (box: Box, index: number) => {
    let found = null;
    if (index >= swipeBase) {
      const s = swipeLoader.nearest(index - swipeBase);
      // Until the swipe frames are in, the card keeps the first sequence's last frame.
      found = s ? { img: s.img, index: swipeBase + s.index } : loader.nearest(FRAME.count - 1);
    } else found = loader.nearest(index);
    if (!found) return;
    const key = `${box.x}|${box.y}|${box.w}`;
    if (found.index === drawn.index && key === drawn.key) return;
    drawn = { index: found.index, key };

    const { inset, right, bottom } = FRAME;
    const k = box.w / FRAME.w;
    // The canvas starts `edge` px up and left of the stage (it covers the ink frame).
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, r.canvas.width, r.canvas.height);
    ctx.setTransform(dpr, 0, 0, dpr, edge * dpr, edge * dpr);
    ctx.imageSmoothingQuality = 'high';
    // The hero's own <img> (frame 0) is the full source in every set.
    const { cropX } = found.img === r.introFrame ? FULL_SET : set;
    const left = Math.max(inset, cropX);
    const scale = found.img.naturalWidth / (FRAME.w - cropX);
    ctx.drawImage(
      found.img,
      (left - cropX) * scale,
      inset * scale,
      (right - left) * scale,
      (bottom - inset) * scale,
      box.x + left * k,
      box.y + inset * k,
      (right - left) * k,
      (bottom - inset) * k,
    );

    // Stacked, stackedBox() keeps the source edges that cut the character out
    // of the card. On desktop coverBox() keeps them off screen, and these fades
    // only soften them while she eases back to her size in the card.
    if (mobile) return;
    ctx.globalCompositeOperation = 'destination-out';
    const fadeR = ctx.createLinearGradient(box.x + box.w * 0.955, 0, box.x + right * k, 0);
    fadeR.addColorStop(0, 'rgba(0,0,0,0)');
    fadeR.addColorStop(1, 'rgba(0,0,0,1)');
    ctx.fillStyle = fadeR;
    ctx.fillRect(box.x + box.w * 0.955, box.y, box.w * 0.05, box.h);
    const topFade = 0.08;
    const fadeT = ctx.createLinearGradient(0, box.y + inset * k, 0, box.y + box.h * topFade);
    fadeT.addColorStop(0, 'rgba(0,0,0,1)');
    fadeT.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = fadeT;
    ctx.fillRect(box.x, box.y, box.w, box.h * topFade);
    ctx.globalCompositeOperation = 'source-over';
  };

  /** Writes everything derived from `state.p`; `force` after a relayout. */
  const render = (force = false) => {
    if (!layout || !panel || !intro) return;
    if (!force && state.p === lastP && state.q === lastQ) return;
    lastP = state.p;
    lastQ = state.q;
    if (force) drawn = { index: -1, key: '' };

    const p = state.p;
    const index = frameIndex(p);
    const f = clamp(p / FRAMES_END, 0, 1) * (FRAME.count - 1);
    const t = clamp(p / MORPH_END, 0, 1);
    // The panel shrinks fast at first: the sequence box must cover the panel's
    // top and right edges before the frames where those edges cut the character.
    const m = 1 - (1 - t) * (1 - t);

    const shape = morphShape(panel, layout.shape, m);
    cutY = shape.y1;
    const clip = `path('${shapePath(shape)}')`;
    r.shape.style.clipPath = clip;

    let box: Box;
    if (mobile) {
      box = stackedBox(intro, layout.character, m, f, (shape.x1 - shape.x0) / 2);
      r.frames.style.clipPath = clip;
    } else {
      // Over the ink frame from the start, up to the screen's top and right
      // edges: only the card's bottom edge and its bottom-right corner cut her.
      box = coverBox(lerpBox(intro, layout.character, m), f, panel.x1 - panel.x0, edge);
      // the bottom-right corner follows the card's round corner
      r.frames.style.clipPath = bottomCutClip(shape);
    }
    draw(box, state.q > 0 ? swipeBase + Math.round(state.q) : index);
    // "intro" while the first screen is up (the "Mantén presionado" ring lives
    // there, see site-cursor.js), "card" once it starts turning into the card.
    const stage = p < INTRO_UNTIL ? 'intro' : 'card';
    if (r.hero.dataset.stage !== stage) r.hero.dataset.stage = stage;
  };

  const relayout = () => {
    const { pw, ph } = panelSize(r.stage);
    if (!pw || !ph) return;
    mobile = mobileQuery.matches;
    layout = computeLayout(pw, ph, NAV_BOTTOM - stageTop(r), mobile, textPad(r), measure);
    applyLayout(r, layout);
    panel = panelShape(pw, ph, panelRadius(r));
    intro = introBox(pw, ph, introScale(r));

    dpr = Math.min(window.devicePixelRatio || 1, 2);
    edge = frameSize(r);
    const cw = Math.round((pw + 2 * edge) * dpr);
    const ch = Math.round((ph + 2 * edge) * dpr);
    if (r.canvas.width !== cw || r.canvas.height !== ch) {
      r.canvas.width = cw;
      r.canvas.height = ch;
    }
    render(true);
  };

  relayout();

  // The section after the hero pulls itself up by --hero-hold (its own CSS), so it
  // covers the pinned card during the hold, the way Contacto covers the FAQ on
  // highbuilds.com.
  const root = document.documentElement;
  // The section that covers the card (Pains): the one carrying [data-cover].
  const next = document.querySelector<HTMLElement>('[data-cover]');
  const setHold = () => root.style.setProperty('--hero-hold', `${Math.round(window.innerHeight * HOLD)}px`);
  setHold();
  root.classList.add('has-hero-hold');

  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: r.hero,
      start: 'top top',
      end: () => `+=${Math.round(window.innerHeight * (OFF_LEAD + PIN_LENGTH + SWIPE_LEAD + HOLD_SCROLL))}`,
      pin: true,
      scrub: 0.6,
      anticipatePin: 1,
      invalidateOnRefresh: true,
      // Re-sync the DOM with `state` after every refresh, whatever progress it lands on.
      onRefresh: () => {
        setHold();
        render(true);
      },
    },
  });

  // Only opacity and y: the card text and buttons must stay focusable and in the
  // accessibility tree at every scroll position (no visibility: hidden).
  tl.to(state, { p: 1, duration: 1, onUpdate: render }, OFF)
    .to(r.title, { opacity: 0, y: -48, ease: 'power1.in', duration: 0.14 }, OFF)
    .fromTo(
      r.reveal,
      { opacity: 0, y: 28 },
      { opacity: 1, y: 0, ease: 'power2.out', duration: 0.12, stagger: 0.035 },
      OFF + 0.68,
    )
    .fromTo(r.clients, { opacity: 0, y: 20 }, { opacity: 1, y: 0, ease: 'power2.out', duration: 0.12 }, OFF + 0.76)
    // On the finished card Kaleina swipes up on the phone...
    .to(state, { q: SWIPE_AT, duration: SWIPE_LEAD / PIN_LENGTH, onUpdate: render }, OFF + 1)
    // ...and the hold starts right after her finger starts sliding: the next
    // section rises over the card (slowly at first, see coverAt) while she
    // lets the phone go.
    .to(state, { q: SWIPE_COUNT - 1, duration: HOLD_SCROLL / PIN_LENGTH, onUpdate: render }, OFF + 1 + SWIPE_LEAD / PIN_LENGTH);

  // The slow rise of the next section, straight from the scroll position
  // (no scrub smoothing: a lag would leave it short of its place when the pin
  // ends). Everything after it moves with it, so nothing opens a gap below.
  const followers: HTMLElement[] = [];
  for (let el = next; el; el = el.nextElementSibling as HTMLElement | null) {
    if (!/^(SCRIPT|STYLE|LINK)$/.test(el.tagName)) followers.push(el);
  }
  // Offset that puts the section's top at (1 - coverAt(t)) of the viewport at
  // hold progress t: the page has scrolled t * HOLD_SCROLL of it, the CSS
  // pull-up is HOLD.
  // It starts `barRoom` lower: phones grow the viewport when their toolbar
  // folds, and the section would peek in under the pinned hero.
  const liftAt = (t: number, vh: number) =>
    vh * (t * HOLD_SCROLL - coverAt(t) - HOLD_SCROLL + HOLD) + barRoom * (1 - t);
  let barRoom = 0;
  const holdRange = () => {
    const st = tl.scrollTrigger;
    if (!st) return null;
    const vh = window.innerHeight;
    return { vh, start: st.start + vh * (OFF_LEAD + PIN_LENGTH + SWIPE_LEAD) };
  };

  // While the section is slow, the offset cancels most of the scroll. Set from
  // a scroll listener it lands a frame after the browser has scrolled the page,
  // so the section jitters up and down. Where the browser supports scroll-driven
  // animations, the offset is a scroll-timeline animation instead, which the
  // browser applies in the same frame as the scroll.
  const ScrollTimelineCtor = (window as unknown as { ScrollTimeline?: new (o: object) => AnimationTimeline })
    .ScrollTimeline;
  let liftAnims: Animation[] = [];
  const buildLift = () => {
    const h = holdRange();
    const scroller = document.scrollingElement || document.documentElement;
    const max = scroller.scrollHeight - window.innerHeight;
    if (!h || !ScrollTimelineCtor || max <= 0) return false;
    const steps = 24;
    const frames: Keyframe[] = [{ offset: 0, transform: `translate3d(0, ${liftAt(0, h.vh)}px, 0)` }];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const offset = clamp((h.start + t * HOLD_SCROLL * h.vh) / max, 0, 1);
      frames.push({ offset, transform: `translate3d(0, ${liftAt(t, h.vh)}px, 0)` });
    }
    frames.push({ offset: 1, transform: 'translate3d(0, 0px, 0)' });
    for (let i = 1; i < frames.length; i++) {
      frames[i].offset = Math.max(frames[i].offset as number, frames[i - 1].offset as number);
    }
    liftAnims.forEach((a) => a.cancel());
    const timeline = new ScrollTimelineCtor({ source: scroller, axis: 'block' });
    liftAnims = followers.map((el) => el.animate(frames, { timeline, fill: 'both', easing: 'linear' }));
    return true;
  };
  const scrollTimelines = !!ScrollTimelineCtor && followers.length > 0;
  const lift = () => {
    if (scrollTimelines) return;
    const h = holdRange();
    if (!h || !followers.length) return;
    const t = clamp((window.scrollY - h.start) / (h.vh * HOLD_SCROLL), 0, 1);
    gsap.set(followers, { y: Math.round(liftAt(t, h.vh)) });
  };
  const refreshLift = () => {
    barRoom = parseFloat(getComputedStyle(r.hero, '::after').height) || 0;
    if (scrollTimelines) buildLift();
    else lift();
  };
  window.addEventListener('scroll', lift, { passive: true });
  ScrollTrigger.addEventListener('refresh', refreshLift);
  refreshLift();
  // The keyframes are placed as fractions of the page's scroll length, so they
  // are placed again whenever the page grows or shrinks.
  let lastHeight = 0;
  const heightWatch =
    scrollTimelines && 'ResizeObserver' in window
      ? new ResizeObserver(() => {
          const height = document.documentElement.scrollHeight;
          if (height !== lastHeight) {
            lastHeight = height;
            buildLift();
          }
        })
      : null;
  heightWatch?.observe(document.body);

  // The phone never shows cut by the card's bottom edge: from the frame where
  // it nears that edge on (PHONE_NEAR) the next section's top is kept at least
  // PHONE_MARGIN above the edge, rising there over PHONE_EASE frames. It goes by
  // the frame on screen (state.q), not the scroll: the frames follow the scroll
  // with scrub smoothing, so scrolling back up the drop can still be on screen
  // after the section has already gone lower. The extra pull is a `translate`,
  // which adds to the lift's transform.
  let pull = 0;
  const guardPhone = () => {
    const pains = followers[0];
    const st = tl.scrollTrigger;
    // Well past the hero the guard has nothing left to hide: skip the reads.
    if (!pains || (st && pull === 0 && window.scrollY > st.end + window.innerHeight)) return;
    const k = clamp((state.q - (PHONE_NEAR - PHONE_EASE)) / PHONE_EASE, 0, 1);
    let next = 0;
    if (k > 0 && Number.isFinite(cutY)) {
      const vh = window.innerHeight;
      const edge = r.frames.getBoundingClientRect().top + cutY - PHONE_MARGIN;
      const top = pains.getBoundingClientRect().top - pull;
      // k = 0: no pull (top may stay at the bottom of the screen); k = 1: top on the guard line.
      const limit = vh + (edge - vh) * k;
      next = Math.min(0, Math.round(limit - top));
    }
    if (next !== pull) {
      pull = next;
      for (const el of followers) el.style.translate = pull ? `0 ${pull}px` : '';
    }
  };
  gsap.ticker.add(guardPhone);

  ScrollTrigger.addEventListener('refresh', relayout);

  // On the card, Kaleina herself is a link to her page: a white outline while
  // the pointer is on her (her own pixels, read from the canvas, not her box)
  // and a click opens it. Not on the card's text and buttons.
  const onKaleina = (x: number, y: number, target: EventTarget | null) => {
    if (r.hero.dataset.stage !== 'card' || !ctx) return false;
    if (target instanceof Element && target.closest('a, button, input, select, textarea, label')) return false;
    const rect = r.canvas.getBoundingClientRect();
    if (x < rect.left || y < rect.top || x >= rect.right || y >= rect.bottom) return false;
    // the frames are clipped at the card's bottom edge (r.frames' clip-path)
    if (y - r.frames.getBoundingClientRect().top > cutY) return false;
    const px = Math.floor(((x - rect.left) * r.canvas.width) / rect.width);
    const py = Math.floor(((y - rect.top) * r.canvas.height) / rect.height);
    try {
      return ctx.getImageData(px, py, 1, 1).data[3] > 60;
    } catch {
      return false;
    }
  };
  let hoverQueued = false;
  let hx = 0;
  let hy = 0;
  let hTarget: EventTarget | null = null;
  const setHover = (on: boolean) => r.hero.classList.toggle('is-kaleina-hover', on);
  const hoverTick = () => {
    hoverQueued = false;
    setHover(onKaleina(hx, hy, hTarget));
  };
  const onMove = (e: PointerEvent) => {
    if (e.pointerType === 'touch') return;
    hx = e.clientX;
    hy = e.clientY;
    hTarget = e.target;
    if (!hoverQueued) {
      hoverQueued = true;
      requestAnimationFrame(hoverTick);
    }
  };
  const onScrollHover = () => {
    if (!hTarget || hoverQueued) return;
    hoverQueued = true;
    requestAnimationFrame(() => {
      hoverQueued = false;
      setHover(onKaleina(hx, hy, document.elementFromPoint(hx, hy)));
    });
  };
  const onClick = (e: MouseEvent) => {
    if (e.button !== 0 || !onKaleina(e.clientX, e.clientY, e.target)) return;
    window.open(KALEINA_URL, '_blank', 'noopener');
  };
  window.addEventListener('pointermove', onMove, { passive: true });
  window.addEventListener('scroll', onScrollHover, { passive: true });
  r.hero.addEventListener('click', onClick);

  // Rest of the frames once the page is in, so they never compete with the first
  // paint. The swipe waits for the first sequence, unless it is already on screen.
  // On a computer they start light; while the connection measures fast they come
  // in full quality, and the light ones are replaced at the end.
  const pump = async (light: FrameSet, speed: ReturnType<typeof speedMeter> | null) => {
    while (!stopped) {
      const fast = speed?.fast();
      const [now, later] = state.q > 0 ? [swipeLoader, loader] : [loader, swipeLoader];
      const pick = fast ? set : light;
      let load = now.loadNext(pick) ?? later.loadNext(pick);
      // Not measured (all of it came from the cache): the first upgrades will tell.
      if (!load && fast !== false) load = now.upgradeNext() ?? later.upgradeNext();
      if (!load) return;
      await load;
    }
  };
  const startLoading = async () => {
    const light = set === FULL_SET && (await readsAvif()) ? LIGHT_SET : set;
    const speed = light === set ? null : speedMeter('/images/hero/');
    await Promise.all(Array.from({ length: PARALLEL }, () => pump(light, speed)));
    speed?.stop();
  };
  if (document.readyState === 'complete') startLoading();
  else window.addEventListener('load', startLoading, { once: true });

  // Keyboard focus inside the card before it has formed: jump to the end of the
  // pin so the focused element is visible.
  const onFocusIn = () => {
    const st = tl.scrollTrigger;
    if (!st) return;
    const formed = st.start + window.innerHeight * (OFF_LEAD + PIN_LENGTH);
    if (window.scrollY < formed) window.scrollTo({ top: formed, behavior: 'instant' });
  };
  r.card.addEventListener('focusin', onFocusIn);

  return () => {
    ScrollTrigger.removeEventListener('refresh', relayout);
    stopped = true;
    window.removeEventListener('load', startLoading);
    r.card.removeEventListener('focusin', onFocusIn);
    root.classList.remove('has-hero-hold');
    window.removeEventListener('scroll', lift);
    ScrollTrigger.removeEventListener('refresh', refreshLift);
    heightWatch?.disconnect();
    gsap.ticker.remove(guardPhone);
    for (const el of followers) el.style.translate = '';
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('scroll', onScrollHover);
    r.hero.removeEventListener('click', onClick);
    r.hero.classList.remove('is-kaleina-hover');
    delete r.hero.dataset.stage;
    liftAnims.forEach((a) => a.cancel());
    gsap.set(followers, { clearProps: 'transform' });
    root.style.removeProperty('--hero-hold');
    ctx.clearRect(0, 0, r.canvas.width, r.canvas.height);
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
    r.shape.style.clipPath = `path('${shapePath(L.shape)}')`;
    place(r.characterImg, L.character);
    r.characterLayer.style.clipPath = L.characterClip;
    r.characterLayer.style.display = L.showCharacter ? '' : 'none';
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

  if (lowData()) {
    // No frames to download: hero and card in their final state.
    setupStatic(refs);
  } else {
    const mm = gsap.matchMedia();
    // Pinned transition needs motion allowed and enough height for the card.
    mm.add('(prefers-reduced-motion: no-preference) and (min-height: 540px)', () => setupMotion(refs));
    mm.add('(prefers-reduced-motion: reduce), (max-height: 539px)', () => setupStatic(refs));
  }

  // Web fonts change the text height: re-measure once they are in.
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
}
