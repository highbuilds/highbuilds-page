// Pure layout math for the hero -> card transition. No DOM access here.
// All coordinates are in CSS px relative to the hero stage (top-left = 0,0).
//
// The transition plays an image sequence (public/images/hero/frames): frame 0 is
// the hand holding the phone, the last frame is the character holding it. The
// lavender panel itself shrinks into the stepped card while the ink frame around
// it grows. The sequence is drawn in one box that moves from the hero position
// (introBox) to the final one (Layout.character).

/**
 * The sequences are cached for a year (public/_headers): bump this whenever a
 * file in public/images/hero/{frames,swipe}[-m|-l] changes.
 */
const FRAMES_VERSION = 1;

/** URL of a sequence frame, e.g. frameUrl('frames', 'kaleina-000'). */
export const frameUrl = (folder: string, name: string, ext = 'webp') =>
  `/images/hero/${folder}/${name}.${ext}?v=${FRAMES_VERSION}`;

/** Image sequence, measured on the 1920x1080 sources. */
export const FRAME = {
  w: 1920,
  h: 1080,
  count: 106,
  /** Dark half-transparent fringe on every edge: never drawn. */
  inset: 4,
  /** Last row drawn: the bottom edge, where hand and body are cut. */
  bottom: 1076,
  /** Last column drawn: the right edge, where the character is cut (RIGHT_CUT). */
  right: 1916,
} as const;

/** Frame 0: the phone, measured with alpha > 50 %. */
export const INTRO = {
  /** Horizontal center of the phone. */
  phoneCx: 935,
  /** Top of the phone. */
  phoneTop: 230,
  /** Phone width. */
  phoneW: 320,
  /** Width of Kaleina's chat on the phone's screen (.hchat in Hero.astro). */
  chatW: 283,
} as const;

/** Last frame: the character. */
export const CHAR = {
  /** Tip of the tallest ear. */
  earTip: 179,
  /** Top of the hair between the ears: the card's top edge sits here. */
  hairTop: 250,
  /** Rightmost opaque column (shoulder). */
  right: 1794,
  /** Column through the hand and forearm that hold the phone: the step sits here. */
  armX: 1080,
  /** Left edge of the forearm below the phone. */
  armLeft: 985,
  /** Left edge of the phone. */
  phoneLeft: 939,
} as const;

/**
 * Bottom of the pill nav, in viewport px (pill top 16 + height 56). On phones it
 * is 8 px less (height 48): there those 8 px are part of the card's top gap.
 */
export const NAV_BOTTOM = 72;
/**
 * Stacked card layout (text on top, character below): phones and portrait tablets.
 * Keep in sync with the media queries in Hero.astro. The nav keeps its own 720px cut.
 */
export const STACKED_QUERY = '(max-width: 720px), (max-width: 1023px) and (orientation: portrait)';

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** A rounded card whose bottom edge steps down at `stepX` by `depth` px. */
export interface Shape {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  r: number;
  stepX: number;
  /** How much higher the left part ends than the right part. 0 = plain rounded rect. */
  depth: number;
  stepR: number;
}

export interface Layout {
  shape: Shape;
  /** Box for the card text (left part on desktop, top part on mobile). */
  content: Box;
  clients: Box;
  /** Box of the whole last frame (FRAME.w x FRAME.h), so the character lands in the card. */
  character: Box;
  showCharacter: boolean;
  /** clip-path for the character in the final state: cut by the card's bottom edge. */
  characterClip: string;
}

export const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smoothstep = (e0: number, e1: number, x: number) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};

const n = (v: number) => (Math.round(v * 100) / 100).toString();

/** Corner smoothing: 0 is a circular arc, 0.6 is close to Apple's continuous corners. */
export const SMOOTHING = 0.6;

const rad = (deg: number) => (deg * Math.PI) / 180;

interface Corner {
  /** Where the curve starts, on the incoming edge. */
  start: [number, number];
  /** Where it ends, on the outgoing edge. */
  end: [number, number];
  /** "C A C" from `start` to `end`. */
  d: string;
}

/**
 * One smooth corner at vertex (vx, vy). The path arrives along the unit vector
 * (ux, uy) and leaves along (wx, wy); `sweep` 1 turns right (convex in a
 * clockwise path), 0 turns left. Figma's corner smoothing (as in figma-squircle):
 * bezier, circular arc, bezier, so the curvature grows instead of jumping.
 * `limit` caps how far from the vertex the curve may start: the smoothing gives
 * way first, then the radius. The commands are always the same, so any two
 * corners interpolate.
 */
function smoothCorner(
  vx: number,
  vy: number,
  ux: number,
  uy: number,
  wx: number,
  wy: number,
  radius: number,
  limit: number,
  sweep: 0 | 1,
): Corner {
  const r = clamp(radius, 0, Math.max(0, limit));
  let xi = SMOOTHING;
  let p = (1 + xi) * r;
  if (p > limit) {
    xi = r > 0 ? Math.max(0, limit / r - 1) : 0;
    p = (1 + xi) * r;
  }
  const arc = 90 * (1 - xi);
  const L = Math.sin(rad(arc / 2)) * r * Math.SQRT2;
  const alpha = (90 - arc) / 2;
  const p34 = r * Math.tan(rad(alpha / 2));
  const beta = 45 * xi;
  const c = p34 * Math.cos(rad(beta));
  const dd = c * Math.tan(rad(beta));
  const b = Math.max(0, (p - L - c - dd) / 3);
  const a = 2 * b;

  // Point at `along` on the incoming direction and `across` on the outgoing one, from S.
  const sx = vx - ux * p;
  const sy = vy - uy * p;
  const at = (along: number, across: number) => `${n(sx + ux * along + wx * across)} ${n(sy + uy * along + wy * across)}`;
  const e = a + b + c;
  return {
    start: [sx, sy],
    end: [vx + wx * p, vy + wy * p],
    d: [
      `C ${at(a, 0)} ${at(a + b, 0)} ${at(e, dd)}`,
      `A ${n(r)} ${n(r)} 0 0 ${sweep} ${at(e + L, dd + L)}`,
      `C ${at(e + L + dd, dd + L + c)} ${at(e + L + dd, dd + L + b + c)} ${at(p, p)}`,
    ].join(' '),
  };
}

const lineTo = (c: Corner) => `L ${n(c.start[0])} ${n(c.start[1])}`;

/**
 * SVG path for the stepped card, with smooth corners. The command structure is
 * identical for every input (radius 0 corners are straight), so any two shapes
 * interpolate.
 */
export function shapePath(s: Shape): string {
  const { x0, y0, x1, y1 } = s;
  const w = Math.max(0, x1 - x0);
  const h = Math.max(0, y1 - y0);
  const depth = clamp(s.depth, 0, h);
  const yL = y1 - depth;
  const limit = Math.max(0, Math.min(w / 2, h / 2, (yL - y0) / 2));
  const stepLimit = Math.max(0, Math.min(depth / 2, w / 4));
  const r = clamp(s.r, 0, limit);
  const rs = clamp(s.stepR, 0, stepLimit);
  const pr = Math.min((1 + SMOOTHING) * r, limit);
  const ps = Math.min((1 + SMOOTHING) * rs, stepLimit);
  const sx = clamp(s.stepX, x0 + pr + ps, Math.max(x0 + pr + ps, x1 - pr - ps));

  const tl = smoothCorner(x0, y0, 0, -1, 1, 0, r, limit, 1);
  const tr = smoothCorner(x1, y0, 1, 0, 0, 1, r, limit, 1);
  const br = smoothCorner(x1, y1, 0, 1, -1, 0, r, limit, 1);
  const so = smoothCorner(sx, y1, -1, 0, 0, -1, rs, stepLimit, 1);
  const si = smoothCorner(sx, yL, 0, -1, -1, 0, rs, stepLimit, 0);
  const bl = smoothCorner(x0, yL, -1, 0, 0, -1, r, limit, 1);

  return [
    `M ${n(tl.end[0])} ${n(tl.end[1])}`,
    lineTo(tr),
    tr.d,
    lineTo(br),
    br.d,
    lineTo(so),
    so.d,
    lineTo(si),
    si.d,
    lineTo(bl),
    bl.d,
    lineTo(tl),
    tl.d,
    'Z',
  ].join(' ');
}

/** The whole lavender panel: where the transition starts. */
export function panelShape(pw: number, ph: number, r: number): Shape {
  return { x0: 0, y0: 0, x1: pw, y1: ph, r, stepX: pw / 2, depth: 0, stepR: 0 };
}

/**
 * Interpolates panel -> card. The step grows in the second half so the panel
 * reads as one shrinking object. Its corners take the card's radius from the
 * first pixel of the step (shapePath caps it at half the depth), so the bottom
 * edge stays rounded while it rises instead of turning square halfway.
 */
export function morphShape(from: Shape, to: Shape, m: number): Shape {
  const d = smoothstep(0.35, 1, m);
  return {
    x0: lerp(from.x0, to.x0, m),
    y0: lerp(from.y0, to.y0, m),
    x1: lerp(from.x1, to.x1, m),
    y1: lerp(from.y1, to.y1, m),
    r: lerp(from.r, to.r, m),
    stepX: lerp(from.stepX, to.stepX, m),
    depth: lerp(from.depth, to.depth, d),
    stepR: d > 0 ? to.stepR : from.stepR,
  };
}

export function lerpBox(a: Box, b: Box, t: number): Box {
  return { x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), w: lerp(a.w, b.w, t), h: lerp(a.h, b.h, t) };
}

/** Frames whose content touches the source's right edge (measured, alpha > 50 %). */
export const RIGHT_CUT = { first: 4, last: 81 } as const;
/** Frames whose content touches the source's top edge. */
export const TOP_CUT = { first: 20, last: 57 } as const;

/** Frame ranges where the cover scale eases in and back out (continuous frame index). */
const GROW = { from: 0, to: RIGHT_CUT.first + 8 } as const;
const SHRINK = { from: TOP_CUT.last - 6, to: FRAME.count - 4 } as const;

/**
 * Desktop: Kaleina is not cut by the card, she runs over the ink frame up to
 * the screen's top and right edges. While the frames have content cut by the
 * source's right or top edge, the box grows (about the phone, its bottom on the
 * card's bottom) so that edge stays off screen. Growing and shrinking are both
 * spread over many frames (GROW, SHRINK) so her size changes gently; while she
 * is smaller than the cover scale, the source edges are faded in the draw
 * instead of showing a hard cut. `frame` is the continuous frame index; `edge`
 * px of ink frame sit around the stage.
 */
export function coverBox(box: Box, frame: number, pw: number, edge: number): Box {
  const k = box.w / FRAME.w;
  const ax = box.x + INTRO.phoneCx * k;
  const ay = box.y + FRAME.bottom * k;
  // Both weights fall together over SHRINK, so she settles into the card in one long ease.
  const out = 1 - smoothstep(SHRINK.from, SHRINK.to, frame);
  const wR = smoothstep(GROW.from, GROW.to, frame) * out;
  const wT = smoothstep(TOP_CUT.first - 10, TOP_CUT.first, frame) * out;
  const sR = (pw + edge + 2 - ax) / ((FRAME.right - INTRO.phoneCx) * k);
  const sT = (ay + edge + 2) / ((FRAME.bottom - FRAME.inset) * k);
  const s = Math.max(1, 1 + wR * (sR - 1), 1 + wT * (sT - 1));
  if (s === 1) return box;
  return { x: ax - INTRO.phoneCx * k * s, y: ay - FRAME.bottom * k * s, w: box.w * s, h: box.h * s };
}

/** Leftmost column cut by the source's top edge at TOP_CUT.last (it is further right before). */
const TOP_CUT_X = 1465;

/**
 * Stacked layout: she comes in from behind the card's right edge, whole. The
 * camera stays on the phone (its column at the card's centre) while the frames
 * have her head cut by the source's top edge, with a scale that leaves those
 * columns past the card's edge, and only then pans to her. The scale also keeps
 * the source's right edge past the card's until she no longer touches it.
 * `t` is the panel -> card progress, `frame` the continuous frame index and
 * `half` half the card's width.
 */
export function stackedBox(from: Box, to: Box, t: number, frame: number, half: number): Box {
  const kFrom = from.w / FRAME.w;
  const kTo = to.w / FRAME.w;
  const cx = from.x + INTRO.phoneCx * kFrom;
  const end = FRAME.count - 3;
  const pan = smoothstep(TOP_CUT.last - 2, end, frame);
  const column = lerp(INTRO.phoneCx, (cx - to.x) / kTo, pan);
  const base = lerp(kFrom, kTo, t);
  // Eased in too: on short screens the phone starts smaller than these scales.
  const grown = smoothstep(0, TOP_CUT.first, frame);
  const floor = (min: number, until: number) =>
    lerp(base, Math.max(base, min), grown * (1 - smoothstep(until, end, frame)));
  const k = Math.max(
    floor((half + 2) / (TOP_CUT_X - INTRO.phoneCx), TOP_CUT.last),
    floor((half + 2) / (FRAME.right - column), RIGHT_CUT.last + 1),
  );
  const bottom = lerp(from.y + FRAME.bottom * kFrom, to.y + FRAME.bottom * kTo, t);
  return { x: cx - column * k, y: bottom - FRAME.bottom * k, w: FRAME.w * k, h: FRAME.h * k };
}

/**
 * Box of frame 0 in the hero: phone centered, cut edge resting on the panel
 * bottom. `k` is the frame's scale (CSS px per source px): --k in Hero.astro,
 * which sizes the phone and keeps it out of the title's room.
 */
export function introBox(pw: number, ph: number, k: number): Box {
  return { x: pw / 2 - INTRO.phoneCx * k, y: ph - FRAME.bottom * k, w: FRAME.w * k, h: FRAME.h * k };
}

/**
 * clip-path for the sequence on desktop: cut by the card's right and bottom
 * edges (same smooth corners as the card), and by `top`. Open to the left, so the hand that
 * holds the phone can fall over the step.
 */
export function sequenceClip(x1: number, top: number, y1: number, r: number): string {
  const limit = Math.max(0, (y1 - top) / 2);
  const tr = smoothCorner(x1, top, 1, 0, 0, 1, r, limit, 1);
  const br = smoothCorner(x1, y1, 0, 1, -1, 0, r, limit, 1);
  return (
    `path('M -4000 ${n(top)} ${lineTo(tr)} ${tr.d} ${lineTo(br)} ${br.d} ` +
    `L -4000 ${n(y1)} Z')`
  );
}

/**
 * Clip for the sequence while it may reach over the ink frame (desktop motion):
 * everything above the card's bottom edge y1, except the card's bottom-right
 * corner, which keeps the card's rounded shape so Kaleina never pokes out of it.
 */
export function bottomCutClip(s: Shape): string {
  // same corner as shapePath() draws
  const { x0, y0, x1, y1 } = s;
  const h = Math.max(0, y1 - y0);
  const yL = y1 - clamp(s.depth, 0, h);
  const limit = Math.max(0, Math.min(Math.max(0, x1 - x0) / 2, h / 2, (yL - y0) / 2));
  const br = smoothCorner(x1, y1, 0, 1, -1, 0, clamp(s.r, 0, limit), limit, 1);
  return (
    `path('M -4000 -4000 L 8000 -4000 L 8000 ${n(br.start[1])} ${lineTo(br)} ${br.d} ` +
    `L -4000 ${n(y1)} Z')`
  );
}

/**
 * Final layout of the card, its text, the client slots and the character.
 * `measure(width)` returns the natural height of the card text at that width.
 * `navBottom` is the bottom of the pill nav in stage coordinates; `textPad` is the
 * card text's left padding, so the client slots line up with the text.
 */
export function computeLayout(
  pw: number,
  ph: number,
  navBottom: number,
  mobile: boolean,
  textPad: number,
  measure: (width: number) => number,
): Layout {
  return mobile
    ? mobileLayout(pw, ph, navBottom, measure)
    : desktopLayout(pw, ph, navBottom, textPad, measure);
}

function desktopLayout(pw: number, ph: number, nb: number, pad: number, measure: (w: number) => number): Layout {
  const side = clamp(pw * 0.045, 20, 72);
  const cardW = Math.min(pw - 2 * side, 1280);
  const x0 = (pw - cardW) / 2;
  const x1 = x0 + cardW;
  const r = 32;
  const yBottom = ph - clamp(ph * 0.06, 20, 56);

  // Ears fully above the top edge: the card top sits at the hair line (hairTop),
  // and the ear tips (earTip) must stay clear of the nav. Solved for y0.
  const k = (CHAR.hairTop - CHAR.earTip) / (FRAME.bottom - CHAR.hairTop);
  const yTop = Math.max(nb + Math.max(ph * 0.05, 40), (nb + 20 + k * yBottom) / (1 + k));

  // Scale that puts the hair line on the top edge and the cut bottom on the bottom edge.
  const sEars = (yBottom - yTop) / (FRAME.bottom - CHAR.hairTop);
  // Left part ~50-60 % of the card, so the character fits in the right part.
  const stepX = clamp(x1 - 6 - (CHAR.right - CHAR.armX) * sEars, x0 + cardW * 0.5, x0 + cardW * 0.6);
  const sRight = (x1 - 6 - stepX) / (CHAR.right - CHAR.armX);
  const s = Math.min(sEars, sRight);
  const imgLeft = stepX - CHAR.armX * s;

  // Text box: from the card's left edge to just before the character's phone.
  const contentRight = imgLeft + CHAR.phoneLeft * s - 12;
  const contentW = contentRight - x0;
  const contentH = measure(contentW);

  // On wide, tall screens the right part limits her size (s < sEars): the card
  // keeps its top under the nav and gets shorter from the bottom, so its top
  // edge still meets her hair line (ears out) and the next section, rising from
  // below, covers less of it. Never shorter than the text plus the client slots.
  // Smaller ears need less room under the nav, so the card can also go up.
  const y0 = s < sEars ? Math.max(nb + Math.max(ph * 0.05, 40), nb + 20 + (CHAR.hairTop - CHAR.earTip) * s) : yTop;
  const y1 = Math.min(yBottom, y0 + Math.max((FRAME.bottom - CHAR.hairTop) * s, contentH + 100));
  const cardH = y1 - y0;

  // The cut bottom of the frame always rests on the card's bottom edge.
  const imgTop = y1 - FRAME.bottom * s;
  const character: Box = { x: imgLeft, y: imgTop, w: FRAME.w * s, h: FRAME.h * s };

  // Space under the left part for the three client slots.
  let gap = clamp(cardH * 0.26, 100, 160);
  if (cardH - gap < contentH) gap = Math.max(88, cardH - contentH);
  const yL = y1 - gap;

  const clientsRight = imgLeft + CHAR.armLeft * s - 16;

  return {
    shape: { x0, y0, x1, y1, r, stepX, depth: gap, stepR: Math.min(r, gap / 2) },
    content: { x: x0, y: y0, w: contentW, h: yL - y0 },
    clients: { x: x0 + pad, y: yL, w: Math.max(0, clientsRight - (x0 + pad)), h: gap },
    character,
    showCharacter: true,
    characterClip: sequenceClip(x1, -4000, y1, r),
  };
}

function mobileLayout(pw: number, ph: number, nb: number, measure: (w: number) => number): Layout {
  const x0 = 12;
  const x1 = pw - 12;
  const cardW = x1 - x0;
  const r = 24;
  const y0 = nb + 14;
  const clientsH = 76;
  const y1 = ph - clientsH - 8;

  const contentH = measure(cardW);
  const textBottom = y0 + contentH;
  const room = y1 - textBottom;

  // Character under the text, its cut bottom on the card's bottom edge, centered.
  const s = Math.max(0.05, Math.min((room - 4) / (FRAME.bottom - CHAR.earTip), cardW / (CHAR.right - CHAR.phoneLeft)));
  const imgTop = y1 - FRAME.bottom * s;
  const imgLeft = (x0 + x1) / 2 - ((CHAR.phoneLeft + CHAR.right) / 2) * s;
  const character: Box = { x: imgLeft, y: imgTop, w: FRAME.w * s, h: FRAME.h * s };
  const shape: Shape = { x0, y0, x1, y1, r, stepX: x1 - r, depth: 0, stepR: 0 };

  return {
    shape,
    content: { x: x0, y: y0, w: cardW, h: contentH },
    clients: { x: x0, y: y1 + 4, w: cardW, h: clientsH },
    character,
    showCharacter: room >= 110,
    characterClip: `path('${shapePath(shape)}')`,
  };
}
