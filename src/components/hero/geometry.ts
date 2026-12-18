// Pure layout math for the hero -> card transition. No DOM access here.
// All coordinates are in CSS px relative to the lavender panel (top-left = 0,0).

/** hero-hand-phone.webp, measured on the 2000x1125 source (alpha < 50 %). */
export const HAND = {
  w: 2000,
  h: 1125,
  /** Transparent screen hole: x 823..1125, y 257..886 inclusive. */
  screen: { x: 823, y: 257, w: 303, h: 630, r: 36 },
  /** First opaque row (top of the phone). */
  top: 241,
} as const;

/** character.webp, measured on the 1944x2000 source. */
export const CHAR = {
  w: 1944,
  h: 2000,
  /** Tip of the tallest ear. */
  earTip: 24,
  /** Top of the hair between the ears: the card's top edge sits here. */
  hairTop: 200,
  /** Rightmost opaque column (bottom of the jacket). */
  right: 1915,
  /** Column through the hand and forearm that holds the phone (opaque from y 1128 down). */
  armX: 330,
  /** Left edge of the forearm below the phone. */
  armLeft: 124,
  /** Left edge of the phone. */
  phoneLeft: 40,
} as const;

/** Bottom of the pill nav, in viewport px (pill top 16 + height 56). */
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
  mobile: boolean;
  shape: Shape;
  /** Box for the card text (left part on desktop, top part on mobile). */
  content: Box;
  clients: Box;
  /** Character image box. */
  character: Box;
  showCharacter: boolean;
  /** clip-path for the character layer: cut by the card's bottom edge. */
  characterClip: string;
  /** Distance the character must drop to be fully hidden below the card bottom. */
  characterHide: number;
}

export const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smoothstep = (e0: number, e1: number, x: number) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};

const n = (v: number) => (Math.round(v * 100) / 100).toString();

/**
 * SVG path for the stepped card. The command structure is identical for every
 * input (radius 0 arcs are straight lines), so any two shapes interpolate.
 */
export function shapePath(s: Shape): string {
  const { x0, y0, x1, y1 } = s;
  const w = Math.max(0, x1 - x0);
  const h = Math.max(0, y1 - y0);
  const depth = clamp(s.depth, 0, h);
  const yL = y1 - depth;
  const r = clamp(s.r, 0, Math.min(w / 2, h / 2, (yL - y0) / 2));
  const rs = clamp(s.stepR, 0, Math.min(depth / 2, w / 4));
  const sx = clamp(s.stepX, x0 + r + rs, Math.max(x0 + r + rs, x1 - r - rs));

  return [
    `M ${n(x0 + r)} ${n(y0)}`,
    `H ${n(x1 - r)}`,
    `A ${n(r)} ${n(r)} 0 0 1 ${n(x1)} ${n(y0 + r)}`,
    `V ${n(y1 - r)}`,
    `A ${n(r)} ${n(r)} 0 0 1 ${n(x1 - r)} ${n(y1)}`,
    `H ${n(sx + rs)}`,
    `A ${n(rs)} ${n(rs)} 0 0 1 ${n(sx)} ${n(y1 - rs)}`,
    `V ${n(yL + rs)}`,
    `A ${n(rs)} ${n(rs)} 0 0 0 ${n(sx - rs)} ${n(yL)}`,
    `H ${n(x0 + r)}`,
    `A ${n(r)} ${n(r)} 0 0 1 ${n(x0)} ${n(yL - r)}`,
    `V ${n(y0 + r)}`,
    `A ${n(r)} ${n(r)} 0 0 1 ${n(x0 + r)} ${n(y0)}`,
    'Z',
  ].join(' ');
}

/** Shape of the phone screen: a plain rounded rect. */
export function screenShape(b: Box, r: number): Shape {
  return {
    x0: b.x,
    y0: b.y,
    x1: b.x + b.w,
    y1: b.y + b.h,
    r,
    stepX: b.x + b.w / 2,
    depth: 0,
    stepR: 0,
  };
}

/** Interpolates screen -> card. The step grows in the second half so the card reads as one stretching object. */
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
    stepR: lerp(from.stepR, to.stepR, d),
  };
}

/**
 * Final layout of the card, its text, the client slots and the character.
 * `measure(width)` returns the natural height of the card text at that width.
 * `navBottom` is the bottom of the pill nav in panel coordinates; `textPad` is the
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

/**
 * Box of the hand image in panel coordinates, untransformed. Mirrors the CSS in
 * Hero.astro (.hero__intro --img-w/--img-h and .hand): desktop sizes it by height
 * (81.4 % of the panel), mobile by width (210 %); centered, resting on the bottom.
 * Computed instead of measured so it never depends on the current scroll transform.
 */
export function handBox(pw: number, ph: number, mobile: boolean): Box {
  const w = mobile ? pw * 2.1 : ((ph * 0.814) * HAND.w) / HAND.h;
  const h = (w * HAND.h) / HAND.w;
  return { x: pw / 2 - w / 2, y: ph - h, w, h };
}

/** Phone screen shape for a hand box. */
export function screenOf(hand: Box): Shape {
  const k = hand.w / HAND.w;
  return screenShape(
    {
      x: hand.x + HAND.screen.x * k,
      y: hand.y + HAND.screen.y * k,
      w: HAND.screen.w * k,
      h: HAND.screen.h * k,
    },
    HAND.screen.r * k,
  );
}

function desktopLayout(pw: number, ph: number, nb: number, pad: number, measure: (w: number) => number): Layout {
  const side = clamp(pw * 0.045, 20, 72);
  const cardW = Math.min(pw - 2 * side, 1280);
  const x0 = (pw - cardW) / 2;
  const x1 = x0 + cardW;
  const r = 32;
  const y1 = ph - clamp(ph * 0.06, 20, 56);

  // Ears fully above the top edge: the card top sits at the hair line (hairTop),
  // and the ear tips (earTip) must stay clear of the nav. Solved for y0.
  const k = (CHAR.hairTop - CHAR.earTip) / (CHAR.h - CHAR.hairTop);
  const y0 = Math.max(nb + Math.max(ph * 0.05, 40), (nb + 20 + k * y1) / (1 + k));
  const cardH = y1 - y0;

  // Scale that puts the hair line on the top edge and the image bottom on the bottom edge.
  const sEars = cardH / (CHAR.h - CHAR.hairTop);
  // Left part ~50-60 % of the card, so the character fits in the right part.
  const stepX = clamp(x1 - 6 - (CHAR.right - CHAR.armX) * sEars, x0 + cardW * 0.5, x0 + cardW * 0.6);
  const sRight = (x1 - 6 - stepX) / (CHAR.right - CHAR.armX);
  const s = Math.min(sEars, sRight);
  const imgTop = s === sEars ? y0 - CHAR.hairTop * s : y1 - CHAR.h * s;
  const imgLeft = stepX - CHAR.armX * s;
  const character: Box = { x: imgLeft, y: imgTop, w: CHAR.w * s, h: CHAR.h * s };

  // Text box: from the card's left edge to just before the character's phone.
  const contentRight = imgLeft + CHAR.phoneLeft * s - 12;
  const contentW = contentRight - x0;
  const contentH = measure(contentW);

  // Space under the left part for the three client slots.
  let gap = clamp(cardH * 0.26, 100, 160);
  if (cardH - gap < contentH) gap = Math.max(88, cardH - contentH);
  const yL = y1 - gap;

  const clientsRight = imgLeft + CHAR.armLeft * s - 16;

  return {
    mobile: false,
    shape: { x0, y0, x1, y1, r, stepX, depth: gap, stepR: Math.min(r, gap / 2) },
    content: { x: x0, y: y0, w: contentW, h: yL - y0 },
    clients: { x: x0 + pad, y: yL, w: Math.max(0, clientsRight - (x0 + pad)), h: gap },
    character,
    showCharacter: true,
    characterClip: `path('M -4000 -4000 H ${n(x1)} V ${n(y1 - r)} A ${r} ${r} 0 0 1 ${n(x1 - r)} ${n(y1)} H -4000 Z')`,
    characterHide: y1 - (imgTop + CHAR.earTip * s) + 8,
  };
}

function mobileLayout(pw: number, ph: number, nb: number, measure: (w: number) => number): Layout {
  const x0 = 12;
  const x1 = pw - 12;
  const cardW = x1 - x0;
  const r = 24;
  const y0 = nb + 14;
  const clientsH = 64;
  const y1 = ph - clientsH - 8;

  const contentH = measure(cardW);
  const textBottom = y0 + contentH;
  const room = y1 - textBottom;

  // Character under the text, cut by the card's bottom edge.
  const s = Math.max(0.08, Math.min(room / 1150, (cardW * 1.02) / CHAR.w));
  const imgTop = textBottom - CHAR.earTip * s - 4;
  const imgLeft = x1 - CHAR.right * s;
  const character: Box = { x: imgLeft, y: imgTop, w: CHAR.w * s, h: CHAR.h * s };

  return {
    mobile: true,
    shape: { x0, y0, x1, y1, r, stepX: x1 - r, depth: 0, stepR: 0 },
    content: { x: x0, y: y0, w: cardW, h: contentH },
    clients: { x: x0, y: y1 + 4, w: cardW, h: clientsH },
    character,
    showCharacter: room >= 110,
    characterClip:
      `path('M ${n(x0)} -4000 H ${n(x1)} V ${n(y1 - r)} A ${r} ${r} 0 0 1 ${n(x1 - r)} ${n(y1)} ` +
      `H ${n(x0 + r)} A ${r} ${r} 0 0 1 ${n(x0)} ${n(y1 - r)} Z')`,
    characterHide: y1 - (imgTop + CHAR.earTip * s) + 8,
  };
}
