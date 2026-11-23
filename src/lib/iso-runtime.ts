// The interaction model shared by every isometric figure (Web Animations API, no framework).
//   The figure is the control. It plays once, the first time 60% of it is in view, and holds its
//   final state; it never loops. Click, tap, Enter or Space replays it from the start. Hover or focus
//   lifts the relevant part. After it has played, a small replay icon shows in its top right corner.
//   Staged figures show stage dots; a dot, or an arrow key, jumps to that stage.
//   Reduced motion: no autoplay and no movement; the final state shows, and dots switch instantly.
//   A playing figure pauses while off screen. Other parts of the page can select a named state:
//   el.dispatchEvent(new CustomEvent('iso-state', { detail: name })).
type XY = [number, number];
type S = { label: string; move: Record<string, XY>; lit: string[]; hide: string[]; draw: Record<string, number>; ms: number };
type Data = { rest: S; play: S[]; named: Record<string, S>; steady: string[]; labels: Record<string, string>; stages: number[]; focus?: string };
type Part = { g: SVGGElement; lift: SVGGElement; draws: SVGPathElement[]; xy: XY; op: number; dr: number };

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const EASE = 'cubic-bezier(0.45, 0, 0.2, 1)';
const LIFT = 'translate(0, -1.6px)';

function setup(el: HTMLElement) {
  const data: Data = JSON.parse(el.dataset.fig!);
  const svg = el.querySelector('svg')!;
  const readout = el.querySelector<HTMLElement>('.iso-readout');
  const dots = [...el.querySelectorAll<HTMLButtonElement>('[data-stage]')];
  const toggle = el.querySelector<HTMLButtonElement>('[data-toggle]');
  // 1px in user units, for the draw-in strokes (see .f-draw).
  const unit = () => { const m = svg.getScreenCTM(); if (m?.a) svg.style.setProperty('--px', String(1.25 / m.a)); };
  unit();
  new ResizeObserver(unit).observe(svg);

  const parts = new Map<string, Part>();
  el.querySelectorAll<SVGGElement>('.iso-part').forEach((g) => {
    const id = g.dataset.part!;
    const m = data.rest.move[id] ?? [0, 0];
    parts.set(id, { g, lift: g.querySelector('.iso-lift') as SVGGElement, draws: [...g.querySelectorAll<SVGPathElement>('.f-draw')], xy: [m[0], m[1]], op: data.rest.hide.includes(id) ? 0 : 1, dr: data.rest.draw[id] ?? 1 });
  });

  let state = data.rest;
  let run = 0; // bumps to cancel a playing sequence
  let running: Animation[] = [];
  let visible = false;
  let played = false;
  let hoverLabel: string | null = null;
  const final = data.play[data.play.length - 1] ?? data.rest;

  const say = (s: string) => { if (readout && readout.textContent !== s) readout.textContent = s; };
  const tr = ([x, y]: XY) => `translate(${x}px, ${y}px)`;
  const markStage = (playIndex: number) => {
    let k = -1;
    data.stages.forEach((at, i) => { if (playIndex >= at) k = i; });
    dots.forEach((d, i) => d.setAttribute('aria-current', String(i === k)));
  };

  /** Move every part to state s over ms (instantly under reduced motion). Resolves when done. */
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
      if (t && (xy[0] !== p.xy[0] || xy[1] !== p.xy[1] || op !== p.op)) {
        running.push(p.g.animate([{ transform: tr(p.xy), opacity: p.op }, { transform: tr(xy), opacity: op }], { duration: t, easing: data.steady.includes(id) ? 'linear' : EASE, fill: 'forwards' }));
      }
      if (t && dr !== p.dr) p.draws.forEach((d) => running.push(d.animate([{ strokeDashoffset: 1 - p.dr }, { strokeDashoffset: 1 - dr }], { duration: t, easing: EASE, fill: 'forwards' })));
      p.g.style.transform = tr(xy);
      p.g.style.opacity = op ? '' : '0';
      p.g.style.pointerEvents = op ? '' : 'none'; // a hidden part never answers hover
      p.draws.forEach((d) => (d.style.strokeDashoffset = String(1 - dr)));
      p.xy = xy;
      p.op = op;
      p.dr = dr;
    });
    // A stage that only changes what is lit still takes its time: a silent timer animation, which
    // pauses off screen like the rest.
    if (t) running.push(el.animate([{ opacity: 1 }, { opacity: 1 }], { duration: t }));
    if (!visible) running.forEach((a) => a.pause());
    const mine = running;
    return Promise.all(mine.map((a) => a.finished.catch(() => undefined))).then(() => {
      if (running === mine) { mine.forEach((a) => a.cancel()); running = []; }
    });
  }

  // The switch shows the state the drawing ends on: a full play ends on the toggle's 'on' state.
  const syncToggle = (on: boolean) => toggle?.setAttribute('aria-checked', String(on));
  function done(full = false) {
    played = true;
    el.classList.add('played');
    if (full) syncToggle(true);
  }
  /** Play from the start: jump to rest, then run every state in order, ending on the last. */
  async function play() {
    const me = ++run;
    if (reduced.matches) { to(final, 0); markStage(data.play.length - 1); return done(true); }
    syncToggle(false);
    await to(data.rest, 0);
    for (let i = 0; i < data.play.length; i++) {
      markStage(i);
      await to(data.play[i], data.play[i].ms);
      if (me !== run) return;
    }
    done(true);
  }
  function stage(k: number) {
    run++;
    const i = Math.max(0, Math.min(data.stages.length - 1, k));
    to(data.play[data.stages[i]], 500);
    markStage(data.stages[i]);
    done();
  }
  const currentStage = () => dots.findIndex((d) => d.getAttribute('aria-current') === 'true');

  // Hover or focus lifts the relevant part: the labeled part under the pointer, else the focus part.
  let hovered: string | undefined;
  let held = 0;
  let pending = 0;
  const lift = (id: string | undefined) => {
    if (id === hovered) return;
    hovered = id;
    held = performance.now();
    parts.forEach((p, k) => (p.lift.style.transform = k === id ? LIFT : ''));
    hoverLabel = (id && data.labels[id]) || null;
    say(hoverLabel ?? state.label);
  };
  svg.addEventListener('pointermove', (e) => {
    const over = (e.target as Element).closest<SVGGElement>('.iso-part')?.dataset.part;
    const id = over && data.labels[over] ? over : data.focus;
    clearTimeout(pending);
    // A lifted part moves out from under the pointer: wait a moment before following it elsewhere.
    pending = window.setTimeout(() => lift(id), id === hovered ? 0 : Math.max(0, 300 - (performance.now() - held)) + 60);
  });
  el.addEventListener('pointerleave', () => { clearTimeout(pending); lift(undefined); });
  el.addEventListener('focus', () => lift(data.focus));
  el.addEventListener('blur', () => lift(undefined));

  // Click, tap, Enter or Space replays. Dots and the switch handle their own clicks.
  svg.addEventListener('click', () => play());
  el.querySelector('.iso-replay')?.addEventListener('click', () => play());
  el.addEventListener('keydown', (e) => {
    if ((e.target as Element).closest('button')) return;
    const k = e.key;
    if (k === 'Enter' || k === ' ') { play(); e.preventDefault(); }
    else if (dots.length && (k === 'ArrowRight' || k === 'ArrowDown')) { stage(currentStage() + 1); e.preventDefault(); }
    else if (dots.length && (k === 'ArrowLeft' || k === 'ArrowUp')) { stage(Math.max(0, currentStage() - 1)); e.preventDefault(); }
  });
  dots.forEach((d, i) => d.addEventListener('click', (e) => { e.stopPropagation(); stage(i); }));
  // The one figure with a switch of its own.
  toggle?.addEventListener('click', (e) => {
    e.stopPropagation();
    const on = toggle.getAttribute('aria-checked') !== 'true';
    toggle.setAttribute('aria-checked', String(on));
    run++;
    const name = on ? toggle.dataset.on! : toggle.dataset.off!;
    if (data.named[name]) to(data.named[name], 700);
    done();
  });
  // Other parts of the page select named states.
  el.addEventListener('iso-state', (e) => {
    const name = (e as CustomEvent<string | null>).detail;
    run++;
    if (name && data.named[name]) { to(data.named[name], 450); if (toggle) syncToggle(name === toggle.dataset.on); }
    else to(played ? final : data.rest, 450);
  });

  // Reduced motion: the final state, no autoplay.
  if (reduced.matches) { to(final, 0); markStage(data.play.length - 1); done(true); }
  // Autoplay once at 60% in view; pause whenever off screen.
  // A figure taller than the screen counts as in view once it fills 60% of the viewport.
  new IntersectionObserver(([en]) => {
    const enough = en.intersectionRatio >= 0.6 || en.intersectionRect.height >= innerHeight * 0.6;
    if (enough && !played && !reduced.matches) { visible = true; play(); }
  }, { threshold: [0.2, 0.4, 0.6, 0.8] }).observe(el);
  new IntersectionObserver(([en]) => {
    visible = en.isIntersecting;
    running.forEach((a) => (visible ? a.play() : a.pause()));
  }).observe(el);
}

export function initFigures() {
  const figs = [...document.querySelectorAll<HTMLElement>('.iso-fig[data-fig]')];
  figs.forEach((el) => {
    if (el.dataset.ready) return;
    el.dataset.ready = '1';
    setup(el);
  });
  // One hint per page, under the first figure only.
  const first = figs[0];
  if (first && !document.querySelector('.iso-page-hint')) {
    const p = document.createElement('p');
    p.className = 'iso-page-hint';
    p.textContent = 'Figures play as you scroll. Click any figure to replay.';
    first.append(p);
  }
}
