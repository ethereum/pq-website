// Shared helpers for the header, the side rail and the section bar (round 14).
//
// watchLine(): which targets cross one horizontal line of the viewport, with an IntersectionObserver
// whose root is shrunk to a 1px strip at that line. No scroll listeners: the observer is rebuilt
// only when the viewport is resized (the strip is set in px). `now()` answers the same question
// synchronously, for first paint, hash jumps and back/forward navigation.

export type Line = { y: () => number; targets: Element[]; onChange: (hits: Element[]) => void };

export function watchLine({ y, targets, onChange }: Line) {
  const hits = new Set<Element>();
  let io: IntersectionObserver | null = null;
  const emit = () => onChange(targets.filter((t) => hits.has(t)));
  const build = () => {
    io?.disconnect();
    hits.clear();
    const top = Math.round(y());
    const bottom = Math.max(0, window.innerHeight - top - 1);
    io = new IntersectionObserver((entries) => {
      entries.forEach((e) => (e.isIntersecting ? hits.add(e.target) : hits.delete(e.target)));
      emit();
    }, { rootMargin: `-${top}px 0px -${bottom}px 0px`, threshold: 0 });
    targets.forEach((t) => io!.observe(t));
  };
  const now = () => {
    const line = y();
    hits.clear();
    targets.forEach((t) => {
      const r = t.getBoundingClientRect();
      if (r.top <= line && r.bottom > line && r.height > 0) hits.add(t);
    });
    emit();
  };
  build();
  let rt = 0;
  addEventListener('resize', () => { clearTimeout(rt); rt = window.setTimeout(build, 100); });
  return { now };
}

/** Run `fn` with color transitions switched off for this frame, so a state set on load, on a hash
 *  jump or on back/forward navigation shows at once, never as a fade. */
export function instantly(fn: () => void) {
  const html = document.documentElement;
  html.classList.add('surface-instant');
  fn();
  requestAnimationFrame(() => requestAnimationFrame(() => html.classList.remove('surface-instant')));
}

/** Call `fn` (instantly) now and whenever the page lands somewhere without scrolling through. */
export function onLand(fn: () => void) {
  instantly(fn);
  addEventListener('hashchange', () => instantly(fn));
  addEventListener('pageshow', () => instantly(fn));
  addEventListener('load', () => instantly(fn));
}

/** The page's inverted bands: they swap --bg and --text. */
export const inverseBands = () => [...document.querySelectorAll('[data-surface="inverse"]')];
