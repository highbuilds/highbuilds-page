// What the hero knows about the visitor's connection, to choose its frames.
// The browser's own "wifi" says little (a laptop on a phone's hotspot is on
// wifi too), so the speed is measured on the frames themselves.

/** Data saver on, or a 2G-like connection (not reported by Safari or Firefox). */
export function lowData() {
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  return !!conn && (!!conn.saveData || /2g$/.test(conn.effectiveType ?? ''));
}

/** A 1x1 AVIF, to know if the browser reads the format. */
const AVIF_PIXEL =
  'data:image/avif;base64,AAAAIGZ0eXBhdmlmAAAAAGF2aWZtaWYxbWlhZk1BMUIAAADrbWV0YQAAAAAAAAAhaGRscgAAAAAAAAAAcGljdAAAAAAAAAAAAAAAAAAAAAAOcGl0bQAAAAAAAQAAAB5pbG9jAAAAAEQAAAEAAQAAAAEAAAETAAAAFQAAAChpaW5mAAAAAAABAAAAGmluZmUCAAAAAAEAAGF2MDFDb2xvcgAAAABqaXBycAAAAEtpcGNvAAAAFGlzcGUAAAAAAAAAAQAAAAEAAAAQcGl4aQAAAAADCAgIAAAADGF2MUOBAAwAAAAAE2NvbHJuY2x4AAEADQAGgAAAABdpcG1hAAAAAAAAAAEAAQQBAoMEAAAAHW1kYXQSAAoFGAAGBCAyCh+QP///xAAAr+4=';

/** By its load event: decode() waits for a painted frame, which a tab in the background never gets. */
export function readsAvif() {
  return new Promise<boolean>((resolve) => {
    const img = new Image();
    img.onload = () => resolve(true);
    img.onerror = () => resolve(false);
    img.src = AVIF_PIXEL;
  });
}

/** Mbps from which the connection counts as fast, and below which it stops being so. */
const FAST = 20;
const SLOW = 10;
/** Downloads the speed is measured over, and how many it takes to trust it. */
const WINDOW = 24;
const ENOUGH = 16;

/** Where the last verdict is kept for the visit: frames from the cache can't be measured again. */
const FAST_KEY = 'hb-hero-fast';

function savedVerdict() {
  try {
    const saved = sessionStorage.getItem(FAST_KEY);
    return saved === null ? undefined : saved === '1';
  } catch {
    return undefined;
  }
}

/**
 * Speed of the downloads whose URL contains `match`, over the last WINDOW of
 * them. Until enough have come over the network, `fast()` is the last verdict of
 * this visit, or undefined if there is none.
 */
export function speedMeter(match: string) {
  const last: PerformanceResourceTiming[] = [];
  let fast = savedVerdict();

  const observer = new PerformanceObserver((list) => {
    for (const e of list.getEntries() as PerformanceResourceTiming[]) {
      if (!e.name.includes(match) || !e.transferSize) continue;
      last.push(e);
      if (last.length > WINDOW) last.shift();
    }
    if (last.length < ENOUGH) return;
    // From the first one's end to the last one's: the wait before the first is not speed.
    const ends = last.map((e) => e.responseEnd);
    const ms = Math.max(1, Math.max(...ends) - Math.min(...ends));
    const bytes = last.slice(1).reduce((sum, e) => sum + e.transferSize, 0);
    const mbps = (bytes * 8) / ms / 1000;
    fast = mbps >= (fast ? SLOW : FAST);
    try {
      sessionStorage.setItem(FAST_KEY, fast ? '1' : '0');
    } catch {}
  });
  observer.observe({ type: 'resource' });

  return { fast: () => fast, stop: () => observer.disconnect() };
}
