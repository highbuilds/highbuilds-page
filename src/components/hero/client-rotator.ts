// Client rotator: three visible slots; one slot at a time swaps its client for
// the next one waiting, so the changes are staggered in a calm, continuous loop.
import { gsap } from 'gsap';
import { motionQuery } from './motion-query';

/** Seconds between two slot changes (each slot changes every 3 x this). */
const INTERVAL = 1.6;
const SWAP_DURATION = 0.8;

function start(root: HTMLElement) {
  const slots = Array.from(root.querySelectorAll<HTMLElement>('[data-slot]'));
  const total = slots[0]?.querySelectorAll('[data-client]').length ?? 0;
  if (slots.length === 0 || total <= slots.length) return;

  const item = (slot: number, client: number) =>
    slots[slot].querySelector<HTMLElement>(`[data-client="${client}"]`)!;

  // Slot i starts with client i; the rest wait in a queue.
  const shown = slots.map((_, i) => i);
  const queue = Array.from({ length: total - slots.length }, (_, i) => i + slots.length);

  slots.forEach((_, s) => {
    for (let c = 0; c < total; c++) {
      gsap.set(item(s, c), c === shown[s] ? { autoAlpha: 1, yPercent: 0 } : { autoAlpha: 0, yPercent: 100 });
    }
  });

  let visible = true;
  let next = 0;

  const swap = () => {
    const slot = next;
    const leaving = shown[slot];
    const entering = queue.shift()!;
    queue.push(leaving);
    shown[slot] = entering;
    next = (slot + 1) % slots.length;

    gsap.to(item(slot, leaving), { autoAlpha: 0, yPercent: -100, duration: SWAP_DURATION, ease: 'power2.inOut' });
    gsap.fromTo(
      item(slot, entering),
      { autoAlpha: 0, yPercent: 100 },
      { autoAlpha: 1, yPercent: 0, duration: SWAP_DURATION, ease: 'power2.inOut' },
    );
  };

  const tick = () => {
    if (visible && !document.hidden) swap();
    gsap.delayedCall(INTERVAL, tick);
  };
  gsap.delayedCall(INTERVAL, tick);

  // Pause while the slots are off screen.
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
  });
  observer.observe(root);

  return () => {
    observer.disconnect();
    gsap.killTweensOf(tick);
    const items = root.querySelectorAll<HTMLElement>('[data-client]');
    gsap.killTweensOf(items);
    gsap.set(items, { clearProps: 'all' });
  };
}

export function initClientRotator(root: HTMLElement) {
  const mm = gsap.matchMedia();
  // With reduced motion the server-rendered state stays: three fixed clients.
  mm.add(motionQuery('(prefers-reduced-motion: no-preference)'), () => start(root));
}
