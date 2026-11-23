// The interaction model shared by every isometric figure (Web Animations API, no framework).
//   At rest: a still, complete drawing; nothing loops.
//   Hover or focus: a preview (a slight explosion along one axis); a part with a label lifts and its
//     label shows in the margin.
//   Click, tap, Enter or Space: plays the mechanism (2 to 4 s), the readout following each stage.
//     Click again, Escape or Reset: back to rest. On touch, the first tap previews, the second plays.
//   Arrow keys or Step: one stage at a time.
//   Off screen: a playing figure pauses. Reduced motion: states are reached without movement.
//   Other parts of the page can select a named state: el.dispatchEvent(new CustomEvent('iso-state', { detail: name })).
type XY = [number, number];
type S = { label: string; move: Record<string, XY>; lit: string[]; hide: string[]; draw: Record<string, number>; ms: number };
type Data = { rest: S; preview?: S; play: S[]; named: Record<string, S>; steady: string[]; labels: Record<string, string> };
type Part = { g: SVGGElement; lift: SVGGElement; draws: SVGPathElement[]; xy: XY; op: number; dr: number };

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const EASE = 'cubic-bezier(0.45, 0, 0.2, 1)';
const LIFT = 'translate(0, -1.6px)';

function setup(el: HTMLElement) {
  const data: Data = JSON.parse(el.dataset.fig!);
  // 1px in user units, for the draw-in strokes (see .f-draw).
  const svgEl = el.querySelector('svg')!;
  const unit = () => { const m = svgEl.getScreenCTM(); if (m?.a) svgEl.style.setProperty('--px', String(1.25 / m.a)); };
  unit();
  new ResizeObserver(unit).observe(svgEl);
  const readout = el.querySelector<HTMLElement>('.iso-readout');
  const playBtn = el.querySelector<HTMLButtonElement>('[data-act="play"]');
  const parts = new Map<string, Part>();
  el.querySelectorAll<SVGGElement>('.iso-part').forEach((g) => {
    const m = data.rest.move[g.dataset.part!] ?? [0, 0];
    parts.set(g.dataset.part!, {
      g,
      lift: g.querySelector('.iso-lift') as SVGGElement,
      draws: [...g.querySelectorAll<SVGPathElement>('.f-draw')],
      xy: [m[0], m[1]],
      op: data.rest.hide.includes(g.dataset.part!) ? 0 : 1,
      dr: data.rest.draw[g.dataset.part!] ?? 1,
    });
  });

  let mode: 'rest' | 'preview' | 'playing' | 'played' | 'stepped' | 'named' = 'rest';
  let index = -1; // the play state shown; -1 is rest
  let state = data.rest;
  let run = 0; // bumps to cancel a playing sequence
  let running: Animation[] = [];
  let visible = true;
  let hoverLabel: string | null = null;

  const say = (s: string) => { if (readout && readout.textContent !== s) readout.textContent = s; };
  const tr = ([x, y]: XY) => `translate(${x}px, ${y}px)`;

  /** Move every part to state s over ms. Resolves when done (or at once under reduced motion). */
  function to(s: S, ms: number) {
    state = s;
    say(hoverLabel ?? s.label);
    const t = reduced.matches ? 0 : ms;
    running.forEach((a) => a.cancel());
    running = [];
    parts.forEach((p, id) => {
      const xy: XY = s.move[id] ?? [0, 0];
      const op = s.hide.includes(id) ? 0 : 1;
      const dr = s.draw[id] ?? 1;
      p.g.classList.toggle('lit', s.lit.includes(id));
      const moved = xy[0] !== p.xy[0] || xy[1] !== p.xy[1] || op !== p.op;
      if (moved && t) {
        const a = p.g.animate(
          [{ transform: tr(p.xy), opacity: p.op }, { transform: tr(xy), opacity: op }],
          { duration: t, easing: data.steady.includes(id) ? 'linear' : EASE, fill: 'forwards' },
        );
        running.push(a);
      }
      if (dr !== p.dr && t) p.draws.forEach((d) => running.push(d.animate([{ strokeDashoffset: 1 - p.dr }, { strokeDashoffset: 1 - dr }], { duration: t, easing: EASE, fill: 'forwards' })));
      p.g.style.transform = tr(xy);
      p.g.style.opacity = op ? '' : '0';
      p.g.style.pointerEvents = op ? '' : 'none'; // a hidden part never answers hover
      p.draws.forEach((d) => (d.style.strokeDashoffset = String(1 - dr)));
      p.xy = xy;
      p.op = op;
      p.dr = dr;
    });
    if (!visible) running.forEach((a) => a.pause());
    const mine = running;
    return Promise.all(mine.map((a) => a.finished.catch(() => undefined))).then(() => {
      // The inline styles already hold the end state; drop the finished animations.
      if (running === mine) { mine.forEach((a) => a.cancel()); running = []; }
    });
  }

  async function play() {
    const me = ++run;
    mode = 'playing';
    playBtn?.setAttribute('aria-pressed', 'true');
    for (let i = 0; i < data.play.length; i++) {
      index = i;
      await to(data.play[i], data.play[i].ms);
      if (me !== run) return;
    }
    mode = 'played';
    playBtn?.setAttribute('aria-pressed', 'false');
  }
  function stop() { run++; playBtn?.setAttribute('aria-pressed', 'false'); }
  function reset() { stop(); index = -1; mode = 'rest'; to(data.rest, 450); }
  function step(d = 1) {
    stop();
    index = Math.max(-1, Math.min(data.play.length - 1, index + d));
    if (index === -1) return reset();
    mode = 'stepped';
    to(data.play[index], data.play[index].ms);
  }
  function preview(on: boolean) {
    if (on && mode === 'rest' && data.preview) { mode = 'preview'; to(data.preview, 350); }
    else if (!on && mode === 'preview') { mode = 'rest'; to(data.rest, 350); }
  }
  const activate = () => (mode === 'rest' || mode === 'preview' ? play() : reset());

  // Pointer: hover previews; a part with a label lifts and names itself in the margin.
  let touch = false;
  el.addEventListener('pointerdown', (e) => { touch = e.pointerType === 'touch'; });
  el.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') preview(true); });
  el.addEventListener('pointerleave', () => { clearTimeout(pending); hover(undefined); preview(false); });
  // A lifted part moves out from under the pointer; wait a moment before following the pointer to
  // another part, so two parts never trade places back and forth.
  let hovered: string | undefined;
  let held = 0;
  let pending = 0;
  const hover = (id: string | undefined) => {
    if (id === hovered) return;
    hovered = id;
    held = performance.now();
    parts.forEach((p, k) => (p.lift.style.transform = k === id && data.labels[k] ? LIFT : ''));
    hoverLabel = (id && data.labels[id]) || null;
    say(hoverLabel ?? state.label);
  };
  el.querySelector('svg')!.addEventListener('pointermove', (e) => {
    const id = (e.target as Element).closest<SVGGElement>('.iso-part')?.dataset.part;
    clearTimeout(pending);
    const wait = Math.max(0, 300 - (performance.now() - held));
    pending = window.setTimeout(() => hover(id), id === hovered ? 0 : wait + 60);
  });
  el.querySelector('svg')!.addEventListener('click', () => {
    // On touch the first tap previews and the second plays.
    if (touch && mode === 'rest' && data.preview) return preview(true);
    activate();
  });
  // Keyboard
  el.addEventListener('focus', () => preview(true));
  el.addEventListener('blur', (e) => { if (!el.contains(e.relatedTarget as Node)) preview(false); });
  el.addEventListener('keydown', (e) => {
    if ((e.target as Element).closest('button')) return;
    const k = e.key;
    if (k === 'Enter' || k === ' ') { activate(); e.preventDefault(); }
    else if (k === 'ArrowRight' || k === 'ArrowDown') { step(1); e.preventDefault(); }
    else if (k === 'ArrowLeft' || k === 'ArrowUp') { step(-1); e.preventDefault(); }
    else if (k === 'Escape') reset();
  });
  // Margin controls
  el.querySelectorAll<HTMLButtonElement>('[data-act]').forEach((b) =>
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      const a = b.dataset.act;
      if (a === 'play') (mode === 'playing' ? reset() : play());
      else if (a === 'step') step(1);
      else reset();
    }),
  );
  // Other parts of the page select named states.
  el.addEventListener('iso-state', (e) => {
    const name = (e as CustomEvent<string | null>).detail;
    stop();
    if (name && data.named[name]) { mode = 'named'; to(data.named[name], 450); }
    else reset();
  });
  // Pause while off screen.
  new IntersectionObserver(([en]) => {
    visible = en.isIntersecting;
    running.forEach((a) => (visible ? a.play() : a.pause()));
  }).observe(el);
}

export function initFigures() {
  document.querySelectorAll<HTMLElement>('.iso-fig[data-fig]').forEach((el) => {
    if (el.dataset.ready) return;
    el.dataset.ready = '1';
    setup(el);
  });
}
