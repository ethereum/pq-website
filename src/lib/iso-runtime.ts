// The interaction model shared by every isometric figure (Web Animations API, no framework).
//   The figure is the control. It plays the first time 60% of it is in view. A figure with no stage
//   dots plays once and holds its final state; click, tap, Enter or Space replays it from the start.
//   Hover or focus lifts the relevant part. After it has played, a small replay icon shows in its top
//   right corner.
//   Staged figures show stage dots; a dot, or an arrow key, jumps to that stage. They also show a
//   play/pause toggle before the dots, and they loop: once a play reaches the end, it holds there a
//   moment and starts again from the top, until the toggle pauses it (in place, dots and readout line
//   held still too) or a dot is clicked.
//   Reduced motion: no autoplay and no movement; the final state shows, dots switch instantly, and
//   hover keeps its highlight without the lift. A playing figure pauses while off screen. Other parts
//   of the page can select a named state: el.dispatchEvent(new CustomEvent('iso-state', { detail: name })).
// Motion, version 2 (round 7): moves run along the isometric axes only, with one easing curve. A part
// that drops into place settles 2px over 120ms (the only overshoot). Staggers run back to front.
// Lines draw in. Hover lifts a part 6px along z while its contact shadow stays on the floor. On fine
// pointers the subject and context shift 3px and 1px toward the pointer; the floor stays.
type XY = [number, number];
type S = { label: string; move: Record<string, XY>; sm: Record<string, XY>; z: Record<string, number>; lit: string[]; hide: string[]; draw: Record<string, number>; ms: number; st: number; dq: string[] };
type Data = { rest: S; play: S[]; named: Record<string, S>; steady: string[]; labels: Record<string, string>; stages: number[]; focus?: string; depth: Record<string, number> };
type Part = { g: SVGGElement; lift: SVGGElement; sh?: SVGElement; draws: SVGPathElement[]; xy: XY; sxy: XY; z: number; op: number; dr: number };

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const fine = matchMedia('(pointer: fine)');
const EASE = 'cubic-bezier(0.2, 0.7, 0.2, 1)';
const SETTLE = 120;

function setup(el: HTMLElement) {
  const data: Data = JSON.parse(el.dataset.fig!);
  const svg = el.querySelector('svg')!;
  const readout = el.querySelector<HTMLElement>('.iso-readout');
  const dots = [...el.querySelectorAll<HTMLButtonElement>('[data-stage]')];
  const toggle = el.querySelector<HTMLButtonElement>('[data-toggle]');
  const playToggle = el.querySelector<HTMLButtonElement>('.iso-toggle');
  const pats = [...svg.querySelectorAll<SVGPatternElement>('.iso-pat')];
  // k: user units per CSS px at the drawn size. It sets the draw-in stroke width, the lift, the
  // parallax and the texture scale, so all of them stay true at any width.
  let k = 1;
  const unit = () => {
    const m = svg.getScreenCTM();
    if (!m?.a) return;
    k = 1 / m.a;
    svg.style.setProperty('--px', String(1.25 * k));
    el.style.setProperty('--k', String(k));
    pats.forEach((p) => p.setAttribute('patternTransform', `scale(${k})${p.dataset.rot ? ` rotate(${p.dataset.rot})` : ''}`));
  };
  unit();
  new ResizeObserver(unit).observe(svg);

  const parts = new Map<string, Part>();
  el.querySelectorAll<SVGGElement>('.iso-part').forEach((g) => {
    const id = g.dataset.part!;
    const r = data.rest;
    const m = r.move[id] ?? [0, 0];
    const sm = r.sm[id] ?? [0, 0];
    parts.set(id, { g, lift: g.querySelector('.iso-lift') as SVGGElement, sh: svg.querySelector<SVGElement>(`[data-shadow="${id}"]`) ?? undefined, draws: [...g.querySelectorAll<SVGPathElement>('.f-draw')], xy: [m[0], m[1]], sxy: [sm[0], sm[1]], z: r.z[id] ?? 0, op: r.hide.includes(id) ? 0 : 1, dr: r.draw[id] ?? 1 });
  });

  let state = data.rest;
  let run = 0; // bumps to cancel a playing sequence
  let running: Animation[] = [];
  let visible = false;
  let played = false;
  let started = false;
  let userPaused = false;
  let hoverLabel: string | null = null;
  const final = data.play[data.play.length - 1] ?? data.rest;
  // A named state chosen by another part of the page and kept (data-keep on the figure): the gate
  // picked in the graph. Plays end on it, and reduced motion shows it.
  let chosen: string | null = el.dataset.keep || null;
  const end = () => (chosen && data.named[chosen]) || final;

  const say = (s: string) => { if (readout && readout.textContent !== s) readout.textContent = s; };
  const tr = ([x, y]: XY) => `translate(${x}px, ${y}px)`;
  const same = (a: XY, b: XY) => a[0] === b[0] && a[1] === b[1];
  const markStage = (playIndex: number) => {
    let k2 = -1;
    data.stages.forEach((at, i) => { if (playIndex >= at) k2 = i; });
    dots.forEach((d, i) => d.setAttribute('aria-current', String(i === k2)));
  };

  /** Move every part to state s over ms (instantly under reduced motion). Resolves when done. */
  function to(s: S, ms: number) {
    state = s;
    say(hoverLabel ?? s.label);
    const t = reduced.matches ? 0 : ms;
    running.forEach((a) => a.cancel());
    running = [];
    // Back to front: parts that change start 70ms apart in depth order when the state asks for it.
    const changing = [...parts].filter(([id, p]) => !same(s.move[id] ?? [0, 0], p.xy) || (s.hide.includes(id) ? 0 : 1) !== p.op).map(([id]) => id);
    const order = s.st ? changing.sort((a, b) => (data.depth[a] ?? 0) - (data.depth[b] ?? 0)) : [];
    parts.forEach((p, id) => {
      const xy: XY = s.move[id] ?? [0, 0];
      const sxy: XY = s.sm[id] ?? [0, 0];
      const z = s.z[id] ?? 0;
      const op = s.hide.includes(id) ? 0 : 1;
      const dr = s.draw[id] ?? 1;
      const delay = Math.max(0, order.indexOf(id)) * 70;
      p.g.classList.toggle('lit', s.lit.includes(id));
      if (t && (!same(xy, p.xy) || op !== p.op)) {
        const linear = data.steady.includes(id);
        // Dropping into place (z falls and the part stays shown): a 2px settle after contact.
        const drop = z < p.z && op === 1 && p.op === 1;
        const frames: Keyframe[] = drop
          ? [{ transform: tr(p.xy), opacity: p.op, easing: linear ? 'linear' : EASE }, { transform: tr([xy[0], xy[1] + 2 * k]), opacity: op, offset: t / (t + SETTLE), easing: 'ease-out' }, { transform: tr(xy), opacity: op }]
          : [{ transform: tr(p.xy), opacity: p.op }, { transform: tr(xy), opacity: op }];
        running.push(p.g.animate(frames, { duration: drop ? t + SETTLE : t, delay, easing: drop || linear ? 'linear' : EASE, fill: 'both' }));
      }
      if (p.sh && t && (!same(sxy, p.sxy) || op !== p.op)) running.push(p.sh.animate([{ transform: tr(p.sxy), opacity: p.op }, { transform: tr(sxy), opacity: op }], { duration: t, delay, easing: EASE, fill: 'both' }));
      // Draw-in: all at once, or one segment after another, 60ms each, in the state's order.
      const q = s.dq.indexOf(id);
      if (t && dr !== p.dr) p.draws.forEach((d) => running.push(d.animate([{ strokeDashoffset: 1 - p.dr }, { strokeDashoffset: 1 - dr }], q < 0 ? { duration: t, delay, easing: EASE, fill: 'both' } : { duration: 60, delay: q * 60, fill: 'both' })));
      p.g.style.transform = tr(xy);
      p.g.style.opacity = op ? '' : '0';
      p.g.style.pointerEvents = op ? '' : 'none'; // a hidden part never answers hover
      if (p.sh) { p.sh.style.transform = tr(sxy); p.sh.style.opacity = op ? '' : '0'; }
      p.draws.forEach((d) => (d.style.strokeDashoffset = String(1 - dr)));
      Object.assign(p, { xy, sxy, z, op, dr });
    });
    // A stage that only changes what is lit still takes its time: a silent timer animation, which
    // pauses off screen like the rest.
    if (t) running.push(el.animate([{ opacity: 1 }, { opacity: 1 }], { duration: t }));
    if (!visible || userPaused) running.forEach((a) => a.pause());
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
    playToggle?.setAttribute('aria-pressed', 'true'); // nothing is running now; the icon offers to (re)play
    if (full) syncToggle(true);
  }
  // Reading time for a readout line: 300ms a word, 1.4s at least. The wait is a silent animation, so it
  // pauses off screen and ends when another state is chosen.
  const paced = el.dataset.paced !== undefined;
  const readMs = (label: string) => Math.max(1400, label.trim().split(/\s+/).length * 300);
  function hold(ms: number) {
    const a = el.animate([{ opacity: 1 }, { opacity: 1 }], { duration: ms });
    running = [a];
    if (!visible || userPaused) a.pause();
    return a.finished.then(() => { if (running[0] === a) running = []; }, () => undefined);
  }
  /** Play from the start: jump to rest, then run every state in order, ending on the last. */
  // A staged figure with its own play/pause toggle loops: once it reaches the end, it holds there
  // (as long as a paced reading would, or 1.4s) and plays again from the top, until paused or a dot
  // is clicked. Any other figure (no toggle, or ending on a state chosen elsewhere) still plays once.
  async function play() {
    const me = ++run;
    el.dataset.plays = String(+(el.dataset.plays ?? 0) + 1); // counted by the tests: autoplay runs once
    if (reduced.matches) { to(end(), 0); markStage(data.play.length - 1); return done(true); }
    syncToggle(false);
    playToggle?.setAttribute('aria-pressed', 'false'); // now running; the icon offers to pause
    const loop = !!playToggle && !chosen;
    do {
      await to(data.rest, 0);
      if (me !== run) return;
      for (let i = 0; i < data.play.length; i++) {
        markStage(i);
        await to(data.play[i], data.play[i].ms);
        if (me !== run) return;
        // Paced: a readout line stays long enough to read before the next one replaces it.
        if (paced && readout && i < data.play.length - 1 && data.play[i + 1].label !== data.play[i].label) { await hold(readMs(data.play[i].label)); if (me !== run) return; }
      }
      if (loop) { await hold(readMs(data.play[data.play.length - 1].label)); if (me !== run) return; }
    } while (loop);
    // A state chosen elsewhere on the page (a gate picked in the graph) is where the play ends.
    if (chosen) await to(end(), 450);
    done(true);
  }
  // Choosing a stage stops any loop in its tracks: it plays the short jump to that stage, then holds
  // there (as a manual pause would) until the toggle is pressed, which plays from the top again.
  async function stage(i0: number) {
    run++;
    const i = Math.max(0, Math.min(data.stages.length - 1, i0));
    markStage(data.stages[i]);
    await to(data.play[data.stages[i]], 500);
    userPaused = true;
    playToggle?.setAttribute('aria-pressed', 'true');
    done();
  }
  const currentStage = () => dots.findIndex((d) => d.getAttribute('aria-current') === 'true');

  // Hover or focus lifts the relevant part 6px along z (its shadow stays on the floor): the labeled
  // part under the pointer, else the focus part. Under reduced motion it is highlighted, not moved.
  let hovered: string | undefined;
  let held = 0;
  let pending = 0;
  const noHover = el.dataset.noHover !== undefined; // no lift, parallax or part labels
  const lift = (id: string | undefined) => {
    if (noHover || id === hovered) return;
    hovered = id;
    held = performance.now();
    parts.forEach((p, key) => {
      p.g.classList.toggle('hov', key === id);
      p.lift.style.transform = key === id && !reduced.matches ? `translate(0, ${-6 * k}px)` : '';
    });
    hoverLabel = (id && data.labels[id]) || null;
    say(hoverLabel ?? state.label);
    // The page can follow the lifted part (the homepage's latest list highlights its entry).
    el.dispatchEvent(new CustomEvent('iso-hover', { detail: id ?? null }));
  };
  // ...and lift one from outside: the list item under the pointer lifts its block.
  el.addEventListener('iso-lift', (e) => lift((e as CustomEvent<string | null>).detail ?? undefined));
  svg.addEventListener('pointermove', (e) => {
    if (noHover) return;
    const over = (e.target as Element).closest<SVGGElement>('.iso-part')?.dataset.part;
    const id = over && data.labels[over] ? over : data.focus;
    clearTimeout(pending);
    // A lifted part moves out from under the pointer: wait a moment before following it elsewhere.
    pending = window.setTimeout(() => lift(id), id === hovered ? 0 : Math.max(0, 300 - (performance.now() - held)) + 60);
    // Depth parallax, fine pointers only.
    if (fine.matches && !reduced.matches && e.pointerType === 'mouse') {
      const r = svg.getBoundingClientRect();
      el.style.setProperty('--mx', (((e.clientX - r.left) / r.width) * 2 - 1).toFixed(3));
      el.style.setProperty('--my', (((e.clientY - r.top) / r.height) * 2 - 1).toFixed(3));
    }
  });
  el.addEventListener('pointerleave', () => { clearTimeout(pending); lift(undefined); el.style.removeProperty('--mx'); el.style.removeProperty('--my'); });
  el.addEventListener('focus', () => lift(data.focus));
  el.addEventListener('blur', () => lift(undefined));

  // Click, tap, Enter or Space replays. Dots and the switch handle their own clicks.
  svg.addEventListener('click', () => play());
  el.querySelector('.iso-replay')?.addEventListener('click', (e) => { e.stopPropagation(); play(); });
  el.querySelector('.iso-play')?.addEventListener('click', (e) => { e.stopPropagation(); play(); });
  el.addEventListener('keydown', (e) => {
    if ((e.target as Element).closest('button')) return;
    const key = e.key;
    if (key === 'Enter' || key === ' ') { play(); e.preventDefault(); }
    else if (dots.length && (key === 'ArrowRight' || key === 'ArrowDown')) { stage(currentStage() + 1); e.preventDefault(); }
    else if (dots.length && (key === 'ArrowLeft' || key === 'ArrowUp')) { stage(Math.max(0, currentStage() - 1)); e.preventDefault(); }
  });
  dots.forEach((d, i) => d.addEventListener('click', (e) => { e.stopPropagation(); stage(i); }));
  // The play/pause toggle: pause or resume in place while a play is running. Once a play has
  // finished, or a stage was chosen and so is holding (there is nothing mid-flight to resume either
  // way), it plays from the top instead.
  playToggle?.addEventListener('click', (e) => {
    e.stopPropagation();
    if (userPaused) {
      if (running.length) { userPaused = false; playToggle.setAttribute('aria-pressed', 'false'); if (visible) running.forEach((a) => a.play()); }
      else play();
    } else if (running.length) { userPaused = true; playToggle.setAttribute('aria-pressed', 'true'); running.forEach((a) => a.pause()); }
    else play();
  });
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
    if (el.dataset.keep !== undefined) chosen = name;
    if (name && data.named[name]) { to(data.named[name], 450); if (toggle) syncToggle(name === toggle.dataset.on); }
    else to(played ? final : data.rest, 450);
  });

  // Reduced motion: the final state, no autoplay.
  if (reduced.matches) { to(final, 0); markStage(data.play.length - 1); done(true); }
  // data-start-end: the last state shows until the figure is played.
  else if (el.dataset.startEnd !== undefined) to(final, 0);
  // Autoplay once at 60% in view; pause whenever off screen.
  // A figure taller than the screen counts as in view once it fills 60% of the viewport.
  new IntersectionObserver(([en]) => {
    const enough = en.intersectionRatio >= 0.6 || en.intersectionRect.height >= innerHeight * 0.6;
    // Once only: a sticky figure stays in view, and a figure scrolled away mid-play resumes, not restarts.
    // data-no-autoplay (the compact page headers): static until hovered, clicked or played.
    if (enough && !played && !started && !reduced.matches && el.dataset.noAutoplay === undefined) { started = true; visible = true; play(); }
  }, { threshold: [0.2, 0.4, 0.6, 0.8] }).observe(el);
  new IntersectionObserver(([en]) => {
    visible = en.isIntersecting;
    running.forEach((a) => (visible && !userPaused ? a.play() : a.pause()));
  }).observe(el);
}

export function initFigures() {
  document.querySelectorAll<HTMLElement>('.iso-fig[data-fig]').forEach((el) => {
    if (el.dataset.ready) return;
    el.dataset.ready = '1';
    setup(el);
  });
}
