// The interaction model for the flat line figures (the IBM-style test), the same as the isometric
// figures: play once when 60% is in view and hold the final state; click, tap, Enter or Space on the
// figure replays; a "Replay" button shows after it has played; pause while off screen. Before it
// enters view, and under reduced motion, a figure shows its still (with up to three afterimages of the
// moving part). Under reduced motion nothing moves: replay jumps to the final state, and direct
// manipulation applies at once. Direct manipulation works at any time and stops a running autoplay.

export const reduced = matchMedia('(prefers-reduced-motion: reduce)');
export const NS = 'http://www.w3.org/2000/svg';
export const fmt = (n: number) => n.toLocaleString('en-US');

export type Ctl = {
  /** Waits for ms of on-screen time; false if the run was cancelled. Instant under reduced motion. */
  wait(ms: number): Promise<boolean>;
  /** Calls fn with 0..1 (eased) on each frame for ms of on-screen time; false if cancelled. */
  tween(ms: number, fn: (t: number) => void, ease?: (t: number) => number): Promise<boolean>;
  /** A loop that runs while the figure is on screen and motion is allowed (dt in ms). */
  loop(fn: (dt: number) => void): void;
  /** The readout's current text. */
  say(text: string): void;
  /** A hover or focus preview in the readout; null restores the current text. */
  peek(text: string | null): void;
  /** Direct manipulation: cancels any autoplay in progress and marks the figure played. */
  interrupt(): void;
  readonly reduced: boolean;
};

export type Impl = {
  /** The state shown before the figure enters view and under reduced motion. */
  still(c: Ctl): void;
  /** The autoplay, from its own start; it ends on the final state. */
  play(c: Ctl): Promise<unknown>;
  /** The final state, at once (replay under reduced motion). */
  final(c: Ctl): void;
};

export const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
export const linear = (t: number) => t;

const mounted = new WeakMap<HTMLElement, Ctl>();

export function mount(el: HTMLElement, impl: Impl): Ctl {
  const had = mounted.get(el);
  if (had) return had;
  const readout = el.querySelector<HTMLElement>('.lf-readout');
  const svg = el.querySelector<SVGSVGElement>('svg.lf-svg')!;
  let run = 0;
  let visible = false;
  let current = readout?.textContent ?? '';
  let peeking = false;
  const loops: ((dt: number) => void)[] = [];

  // One frame clock for the figure: it only advances while the figure is on screen.
  const waiters = new Set<(dt: number) => void>();
  let last = 0;
  const frame = (now: number) => {
    const dt = last ? Math.min(64, now - last) : 16;
    last = now;
    if (visible) {
      waiters.forEach((w) => w(dt));
      if (!reduced.matches) loops.forEach((f) => f(dt));
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);

  const show = (t: string) => { if (readout && readout.textContent !== t) readout.textContent = t; };
  const ctl: Ctl = {
    get reduced() { return reduced.matches; },
    wait(ms) {
      const mine = run;
      if (reduced.matches) return Promise.resolve(mine === run);
      return new Promise((res) => {
        let t = 0;
        const w = (dt: number) => {
          if (mine !== run) { waiters.delete(w); res(false); return; }
          t += dt;
          if (t >= ms) { waiters.delete(w); res(true); }
        };
        waiters.add(w);
      });
    },
    tween(ms, fn, ease = easeInOut) {
      const mine = run;
      if (reduced.matches || ms <= 0) { fn(1); return Promise.resolve(mine === run); }
      return new Promise((res) => {
        let t = 0;
        fn(0);
        const w = (dt: number) => {
          if (mine !== run) { waiters.delete(w); res(false); return; }
          t = Math.min(ms, t + dt);
          fn(ease(t / ms));
          if (t >= ms) { waiters.delete(w); res(true); }
        };
        waiters.add(w);
      });
    },
    loop(fn) { loops.push(fn); },
    say(t) { current = t; if (!peeking) show(t); },
    peek(t) { peeking = t !== null; show(t ?? current); },
    interrupt() { run++; done(); },
    // filled below
  } as Ctl;

  let played = false;
  const done = () => { played = true; el.classList.add('played'); };
  const play = async () => {
    run++;
    if (reduced.matches) { impl.final(ctl); done(); return; }
    const mine = run;
    el.classList.add('played'); // the replay button shows once a figure has started
    await impl.play(ctl);
    if (mine === run) done();
  };

  mounted.set(el, ctl);
  impl.still(ctl);
  if (reduced.matches) done();

  // Click on the drawing, the replay button, or Enter/Space on the figure itself replays.
  svg.addEventListener('click', () => play());
  el.querySelector('.lf-replay')?.addEventListener('click', (e) => { e.stopPropagation(); play(); });
  el.addEventListener('keydown', (e) => {
    if (e.target !== el) return;
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); play(); }
  });

  // Autoplay once at 60% in view (or when the figure fills 60% of the viewport); pause off screen.
  new IntersectionObserver(([en]) => {
    const enough = en.intersectionRatio >= 0.6 || en.intersectionRect.height >= innerHeight * 0.6;
    if (enough && !played && !reduced.matches) { visible = true; play(); }
  }, { threshold: [0.2, 0.4, 0.6, 0.8] }).observe(el);
  new IntersectionObserver(([en]) => { visible = en.isIntersecting; last = 0; }).observe(el);
  return ctl;
}

/** Maps a pointer to the SVG's user units. */
export function svgPoint(svg: SVGSVGElement, clientX: number, clientY: number): [number, number] {
  const m = svg.getScreenCTM();
  if (!m) return [NaN, NaN];
  const p = new DOMPoint(clientX, clientY).matrixTransform(m.inverse());
  return [p.x, p.y];
}

/** Maps a pointer's x to the SVG's user units. */
export function svgX(svg: SVGSVGElement, clientX: number) {
  const r = svg.getBoundingClientRect();
  const vb = svg.viewBox.baseVal;
  return vb.x + ((clientX - r.left) / r.width) * vb.width;
}
