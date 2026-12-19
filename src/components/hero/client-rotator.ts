// Client strip: the CSS animation moves the track one list width per loop. This
// keeps the speed constant whatever the list measures, and pauses the strip
// while it is off screen.

/** Strip speed, in CSS px per second. */
const SPEED = 42;

export function initClientStrip(root: HTMLElement) {
  const track = root.querySelector<HTMLElement>('[data-clients-track]');
  const list = root.querySelector<HTMLElement>('[data-clients-list]');
  if (!track || !list) return;

  const setDuration = () => {
    const width = list.getBoundingClientRect().width;
    if (width > 0) root.style.setProperty('--clients-duration', `${(width / SPEED).toFixed(2)}s`);
  };

  new ResizeObserver(setDuration).observe(list);
  setDuration();

  new IntersectionObserver(([entry]) => {
    track.classList.toggle('is-paused', !entry.isIntersecting);
  }).observe(root);
}
