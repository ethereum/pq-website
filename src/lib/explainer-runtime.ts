// @ts-nocheck
// Figure runtime for the explainers, ported from the authors' drafts (figure runtime + the small
// Manim-style Scene engine) and adapted to the site: one ink, square corners, 1px lines, no glow,
// math as text inside canvases, fonts from the site. Figures pause off screen; under reduced motion
// Play jumps to the end of each step. Import what a figure needs:
//   import { Scene, Rect, Text, to, fadeIn, setInk } from '../../lib/explainer/runtime';

/* ================= figure runtime (keep; extend per page) ================= */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
// ---- Site ink ---------------------------------------------------------------------------------
// The drafts colour-coded meaning with hues. This site has one ink, so every hue name resolves to the
// text colour, and meaning moves to the line treatment set per page with setInk(): solid, dashed,
// dotted, inverted (solid fill in the text colour) or dots (the dot-grid fill).
const css = name => getComputedStyle(document.documentElement).getPropertyValue('--' + name).trim();
const TOKENS = {
  fg: 'text', 'fg-2': 'text-secondary', muted: 'text-secondary', bg: 'bg', 'bg-2': 'bg', 'bg-3': 'bg',
  rule: 'line', grid: 'line', focus: 'text', dot: 'dot', line: 'line', text: 'text', 'text-secondary': 'text-secondary',
};
const FONTS = { sans: "'Cutive Mono', 'Courier New', monospace", mono: "'Cutive Mono', 'Courier New', monospace", serif: "'Figtree', system-ui, sans-serif" };
const tok = name => FONTS[name] ?? css(TOKENS[name] ?? 'text');

/** Treatment per meaning, e.g. { orange: { dash: [6, 4], fill: 'dots' }, green: { fill: 'inverted' } }. */
export const INK = {};
export function setInk(map) { Object.assign(INK, map); redrawAll?.(); }
export const DASH = { solid: [], dashed: [6, 4], dotted: [1.5, 3.5] };
/** Fill for a meaning: 'inverted' paints the text colour, 'dots' the dot-grid, anything else the background. */
export function fillStyle(ctx, name) {
  const t = INK[name]?.fill;
  if (t === 'inverted') return css('text');
  if (t === 'dots') return dotPattern(ctx);
  if (/^(#|rgb|hsl)/.test(name)) return name;
  if (TOKENS[name] && name !== 'fg' && name !== 'focus' && name !== 'text') return tok(name);
  return css('bg');
}
/** Text colour that reads on a fill of this meaning. */
export const onFill = name => (INK[name]?.fill === 'inverted' ? css('bg') : css('text'));
const patterns = new WeakMap();
function dotPattern(ctx) {
  const key = css('text-secondary') + css('bg');
  const hit = patterns.get(ctx);
  if (hit && hit.key === key) return hit.p;
  const c = document.createElement('canvas'); const r = devicePixelRatio || 1;
  c.width = c.height = Math.round(6 * r);
  const g = c.getContext('2d'); g.fillStyle = css('bg'); g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = css('text-secondary'); g.beginPath(); g.arc(3 * r, 3 * r, 0.9 * r, 0, 2 * Math.PI); g.fill();
  const p = ctx.createPattern(c, 'repeat'); p.setTransform?.(new DOMMatrix().scale(1 / r));
  patterns.set(ctx, { key, p }); return p;
}
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

// Every figure registers a redraw so a theme switch repaints canvases with the new tokens.
const redrawers = new Set();
const redrawAll = () => redrawers.forEach(f => f());
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', redrawAll);
new MutationObserver(redrawAll).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

// Hi-DPI canvas that tracks its CSS width; height = width * data-aspect
// (data-aspect-narrow below 560px, so a figure stays large on a phone).
function canvasFig(canvas, draw) {
  const ctx = canvas.getContext('2d');
  const state = { ctx, w: 0, h: 0 };
  const paint = () => { ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0); ctx.clearRect(0, 0, state.w, state.h); draw(state); };
  const resize = () => {
    const w = canvas.clientWidth; if (!w) return;
    const aspect = parseFloat((w < 560 && canvas.dataset.aspectNarrow) || canvas.dataset.aspect || '0.6');
    const h = Math.round(w * aspect);
    canvas.style.height = h + 'px';
    canvas.width = Math.round(w * devicePixelRatio); canvas.height = Math.round(h * devicePixelRatio);
    state.w = w; state.h = h; paint();
  };
  new ResizeObserver(resize).observe(canvas);
  redrawers.add(paint);
  resize();
  return paint;
}

// rAF loop that runs only while its figure is on screen and playing.
function loop(el, tick) {
  let on = false, visible = false, last = 0, id = 0;
  const frame = t => { const dt = Math.min(0.05, (t - last) / 1000 || 0); last = t; if (tick(dt) === false) api.stop(); else id = requestAnimationFrame(frame); };
  const sync = () => { cancelAnimationFrame(id); if (on && visible) { last = performance.now(); id = requestAnimationFrame(frame); } };
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; sync(); }).observe(el);
  const api = { start() { on = true; sync(); }, stop() { on = false; sync(); el.dispatchEvent(new Event('loopstop')); }, get running() { return on; } };
  return api;
}

// Step-through controller: Reset / ← / Play / → buttons, plus keyboard ←/→ when the figure has focus.
function stepper(fig, { count, render, interval = 900 }) {
  let i = 0, timer = 0;
  const btn = a => $(`[data-act="${a}"]`, fig);
  const play = btn('play');
  const show = () => {
    const n = count();
    i = Math.max(0, Math.min(i, n));
    render(i, n);
    btn('prev').disabled = i === 0; btn('next').disabled = i === n;
  };
  const stop = () => { clearInterval(timer); timer = 0; play.setAttribute('aria-pressed', 'false'); play.textContent = 'Play'; };
  const go = d => { i += d; show(); };
  btn('prev').onclick = () => { stop(); go(-1); };
  btn('next').onclick = () => { stop(); go(1); };
  btn('reset').onclick = () => { stop(); i = 0; show(); };
  play.onclick = () => {
    if (timer) return stop();
    if (i >= count()) i = 0;
    play.setAttribute('aria-pressed', 'true'); play.textContent = 'Pause';
    if (reducedMotion.matches) { i = count(); show(); return stop(); }
    show();
    timer = setInterval(() => { if (i >= count()) return stop(); go(1); }, interval);
  };
  fig.addEventListener('keydown', e => {
    if (e.target.matches('input')) return;
    if (e.key === 'ArrowRight') { stop(); go(1); e.preventDefault(); }
    if (e.key === 'ArrowLeft') { stop(); go(-1); e.preventDefault(); }
  });
  return { show, reset() { stop(); i = 0; show(); }, get i() { return i; } };
}

// Range input bound to its <output>.
function range(input, onInput, fmt = v => v) {
  const out = input.parentElement.querySelector('output');
  const upd = () => { if (out) out.textContent = fmt(+input.value); onInput(+input.value); };
  input.addEventListener('input', upd);
  upd();
}

// Draggable SVG element in viewBox coordinates; also arrow-key movable.
function draggable(svg, el, onMove, step = 10) {
  const toSvg = e => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
  el.addEventListener('pointerdown', e => { el.setPointerCapture(e.pointerId); el.style.cursor = 'grabbing'; e.preventDefault(); });
  el.addEventListener('pointermove', e => { if (el.hasPointerCapture(e.pointerId)) { const p = toSvg(e); onMove(p.x, p.y); } });
  el.addEventListener('pointerup', () => { el.style.cursor = 'grab'; });
  el.addEventListener('keydown', e => {
    const d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
    if (d) { e.preventDefault(); onMove(+el.getAttribute('cx') + d[0], +el.getAttribute('cy') + d[1]); }
  });
}

const typeset = () => Promise.resolve(); // math is rendered at build time

/* ================= Scene: a small Manim-style animation engine =================
   A scene is a list of objects plus a timeline of property tweens grouped into "beats".
   The frame at time t is a pure function of t, so the timeline can be scrubbed, replayed,
   stepped beat by beat and rebuilt when a parameter changes.

     const sc = new Scene('#fig-x', { x: [-1, 10], y: [-1, 6], equal: true }, (sc, P) => {
       const a = sc.add(Dot({ x: 1, y: 1, color: 'blue', opacity: 0, tag: 'a' }));
       const l = sc.add(Line({ x1: 1, y1: 1, x2: 5, y2: 3, color: 'yellow', draw: 0 }));
       sc.play('Place the point a.', [fadeIn(a)]);
       sc.play('Draw the segment from a.', [create(l)], 1.2);
       sc.play('Slide a along it.', [to(a, { x: 5, y: 3 })]);
     });

   World coordinates have y pointing up. Sizes r and width are in CSS pixels; R (circle) is in
   world units. Colours are token names ('blue', 'muted', 'fg') or literal CSS colours.

   Phones: options may be a function of `narrow` (canvas under 560px), and build() can read
   sc.narrow to stack the layout vertically. Crossing the breakpoint rebuilds the scene. */

const ease = {
  smooth: t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2,
  linear: t => t,
  out: t => 1 - (1 - t) ** 3,
  there: t => Math.sin(Math.PI * t),           // 0 → 1 → 0, for indicate()
};
const clamp01 = x => Math.max(0, Math.min(1, x));

const colorCache = new Map();
function rgb(c) {
  const css = /^(#|rgb|hsl)/.test(c) ? c : tok(c);
  if (colorCache.has(css)) return colorCache.get(css);
  const cv = document.createElement('canvas').getContext('2d');
  cv.fillStyle = '#000'; cv.fillStyle = css;
  const s = cv.fillStyle;   // normalised to #rrggbb or rgba(...)
  const v = s[0] === '#' ? [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)) : s.match(/[\d.]+/g).slice(0, 3).map(Number);
  colorCache.set(css, v); return v;
}
redrawers.add(() => colorCache.clear());
const isColor = v => typeof v === 'string' && v !== '' && !/^\d/.test(v);
function mix(a, b, p) {
  if (typeof a === 'number' && typeof b === 'number') return a + (b - a) * p;
  if (Array.isArray(a) && Array.isArray(b) && a.length === b.length) return a.map((x, i) => mix(x, b[i], p));
  if (isColor(a) && isColor(b) && a !== b) {
    if (p <= 0) return a; if (p >= 1) return b;
    const [x, y] = [rgb(a), rgb(b)];
    return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * p)).join(',')})`;
  }
  return p < 1 ? a : b;   // strings, booleans: switch at the end
}
const paintColor = c => (/^(#|rgb|hsl)/.test(c) ? c : tok(c));
/** Fill that honours the page's ink: a meaning name gets its treatment, a token its colour. */
const paintFill = (ctx, c) => (INK[c] ? fillStyle(ctx, c) : paintColor(c));

class Scene {
  static all = new Map();
  constructor(fig, opts, build) {
    this.fig = typeof fig === 'string' ? $(fig) : fig;
    this.canvas = $('canvas', this.fig);
    this.optsIn = opts; this.narrow = this.canvas.clientWidth < 560; this.#layout();
    this.build = build; this.params = {};
    this.t = 0; this.playing = false; this.focus = null;
    this.ctx = this.canvas.getContext('2d');
    Scene.all.set(this.fig.id, this);
    if (this.optsIn.controls === false || (typeof opts === 'function' && opts(false).controls === false)) this.#bareControls(); else this.#controls();
    this.#measure();
    this.rebuild();
    new ResizeObserver(() => this.#resize()).observe(this.canvas);
    new IntersectionObserver(([e]) => { this.visible = e.isIntersecting; if (!this.visible) this.pause(); }).observe(this.fig);
    redrawers.add(() => this.render());
    this.#resize();
  }

  #layout() { this.opts = { x: [0, 10], y: [0, 6], equal: false, pad: 24, rest: 'end', ...(typeof this.optsIn === 'function' ? this.optsIn(this.narrow) : this.optsIn) }; }

  /* ---- building ---- */
  // New params restart at the resting frame; a plain rebuild (resize, fonts ready) keeps the current time.
  rebuild(params) {
    const keep = !params && this.objs;
    Object.assign(this.params, params);
    this.objs = []; this.tracks = []; this.beats = []; this.T = 0;
    this.build(this, this.params);
    this.objs.forEach(o => { const { init, ...own } = o; o.init = own; });
    if (!this.beats.length) this.beats.push({ label: '', t0: 0, t1: 0 });
    this.scrub.max = Math.max(1, Math.round(this.T * 100));
    this.seek(keep ? this.t : this.opts.rest === 'end' ? this.T : this.opts.rest);
  }
  // Rebuild with new params and play the whole (short) timeline: lets an instrument animate a change.
  animateTo(params) { this.rebuild(params); this.stopAt = this.T; this.playFrom(0); }
  add(o) { o.opacity ??= 1; o.init = { ...o }; this.objs.push(o); return o; }
  addAll(list) { return list.map(o => this.add(o)); }
  play(label, anims, dur = 1, e = ease.smooth) {
    const t0 = this.T;
    anims.flat(Infinity).forEach(a => a(this, t0, dur, e));
    this.beats.push({ label, t0, t1: t0 + dur });
    this.T += dur;
  }
  wait(dur = .6) { this.T += dur; if (this.beats.length) this.beats.at(-1).t1 = this.T; }
  valueAt(o, prop, t) {
    let v = o.init[prop];
    for (const k of this.tracks) if (k.o === o && k.prop === prop && t >= k.t0) v = k.value(clamp01((t - k.t0) / (k.t1 - k.t0 || 1)));
    return v;
  }
  track(o, prop, t0, t1, value) { this.tracks.push({ o, prop, t0, t1, value }); }

  /* ---- coordinates ---- */
  #resize() {
    const w = this.canvas.clientWidth; if (!w || w === this.w) return;
    this.#measure();
    this.rebuild();      // layouts may depend on sc.narrow and on pixel sizes (texRow), so rebuild at the new size
  }
  #measure() {
    const c = this.canvas, w = c.clientWidth || c.parentElement.clientWidth || 640;
    if ((w < 560) !== this.narrow) { this.narrow = w < 560; this.#layout(); }
    const h = Math.round(w * parseFloat((w < 560 && c.dataset.aspectNarrow) || c.dataset.aspect || '0.6'));
    c.style.height = h + 'px'; c.width = Math.round(w * devicePixelRatio); c.height = Math.round(h * devicePixelRatio);
    this.w = w; this.h = h;
    const { x: [x0, x1], y: [y0, y1], pad } = this.opts;
    let sx = (w - 2 * pad) / (x1 - x0), sy = (h - 2 * pad) / (y1 - y0);
    if (this.opts.equal) sx = sy = Math.min(sx, sy);
    this.sx = sx; this.sy = sy;
    this.ox = (w - sx * (x1 - x0)) / 2 - sx * x0;
    this.oy = (h + sy * (y1 - y0)) / 2 + sy * y0;
  }
  X(x) { return this.ox + this.sx * x; }
  Y(y) { return this.oy - this.sy * y; }

  /* ---- time ---- */
  stateAt(t) {
    const s = new Map(this.objs.map(o => [o, { ...o.init }]));
    for (const k of this.tracks) if (t >= k.t0) s.get(k.o)[k.prop] = k.value(clamp01((t - k.t0) / (k.t1 - k.t0 || 1)));
    return s;
  }
  // The beat whose interval (t0, t1] holds t. At a boundary the beat that just finished wins, so a scene resting
  // after beat k shows beat k's label, never the next one's.
  beatAt(t) { let i = 0; this.beats.forEach((b, k) => { if (t > b.t0 + 1e-6) i = k; }); return i; }
  seek(t) {
    this.t = Math.max(0, Math.min(this.T, t));
    this.scrub.value = Math.round(this.t * 100);
    this.#showBeat(this.beatAt(this.t));
    this.render();
  }
  // The step log lists every beat already played, numbered, with the current one highlighted,
  // so the reader keeps the whole story so far in view. Future beats stay hidden.
  #showBeat(i) {
    if (this.label.textContent !== this.beats[i].label) this.label.textContent = this.beats[i].label;
    if (!this.log) return;
    if (this.logFor !== this.beats) {
      this.logFor = this.beats;
      this.log.replaceChildren(...this.beats.map(b => {
        const li = document.createElement('li'); li.textContent = b.label; li.tabIndex = 0;
        li.onclick = () => { this.pause(); this.seek(b.t1); };
        li.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); li.click(); } };
        return li;
      }));
    }
    [...this.log.children].forEach((li, k) => {
      li.hidden = k > i || !this.beats[k].label;
      li.classList.toggle('now', k === i);
      if (k === i) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
    });
  }
  render() {
    if (!this.w) return;
    const { ctx } = this;
    ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
    ctx.clearRect(0, 0, this.w, this.h);
    const s = this.cur = this.stateAt(this.t);    // S.cur.get(obj) lets one object's paint read another's state
    for (const o of this.objs) {
      const p = s.get(o);
      let alpha = p.opacity;
      if (this.focus && !(p.tag && p.tag.split(' ').includes(this.focus))) alpha *= .22;
      if (alpha <= 0.002 || p.draw === 0) continue;
      ctx.save(); ctx.globalAlpha = alpha;
      // No glow: the site has no shadows. indicate() thickens lines through stroke() instead.
      o.paint(ctx, p, this);
      ctx.restore();
    }
    this.onFrame?.(s, this.t);
  }
  playFrom(t) {
    if (reducedMotion.matches) { this.next(); return; }
    this.seek(t); this.playing = true; this.playBtn.setAttribute('aria-pressed', 'true'); this.playBtn.textContent = 'Pause';
    let last = performance.now();
    const frame = now => {
      if (!this.playing) return;
      const t = this.t + (now - last) / 1000; last = now;
      if (t >= this.stopAt) { this.seek(this.stopAt); return this.pause(); }
      this.seek(t); requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }
  pause() { this.playing = false; this.playBtn.setAttribute('aria-pressed', 'false'); this.playBtn.textContent = 'Play'; }
  next() { const i = this.beatAt(this.t), b = this.beats[i]; const target = this.t < b.t1 - 1e-6 ? b.t1 : (this.beats[i + 1]?.t1 ?? this.T);
           if (reducedMotion.matches) return this.seek(target); this.stopAt = target; this.playFrom(this.t < b.t1 - 1e-6 ? this.t : (this.beats[i + 1]?.t0 ?? this.T)); }
  prev() { this.pause(); const i = this.beatAt(this.t), b = this.beats[i]; this.seek(this.t > b.t0 + .05 || i === 0 ? b.t0 : this.beats[i - 1].t0); }
  setFocus(tag) { this.focus = tag; this.render(); }

  // Instruments without a timeline: no buttons, the scene simply rests on its (single) frame.
  #bareControls() {
    this.playBtn = document.createElement('button'); this.scrub = document.createElement('input'); this.label = document.createElement('div');
  }
  // CSS-pixel offset inside the canvas → world coordinates.
  toWorld(px, py) { return [(px - this.ox) / this.sx, (this.oy - py) / this.sy]; }
  // Pointer helper for instruments: cb(x, y, type) in world coordinates, type 'down' | 'move' | 'up'.
  onPointer(cb) {
    const c = this.canvas; let down = false;
    const at = e => { const r = c.getBoundingClientRect(); return this.toWorld(e.clientX - r.left, e.clientY - r.top); };
    c.addEventListener('pointerdown', e => { down = true; c.setPointerCapture(e.pointerId); cb(...at(e), 'down'); });
    c.addEventListener('pointermove', e => cb(...at(e), down ? 'drag' : 'move'));
    c.addEventListener('pointerup', e => { down = false; cb(...at(e), 'up'); });
  }

  #controls() {
    const bar = $('.controls', this.fig) || this.fig.insertBefore(Object.assign(document.createElement('div'), { className: 'controls' }), $('figcaption', this.fig));
    bar.insertAdjacentHTML('afterbegin',
      `<button class="btn" type="button" data-sc="replay" aria-label="Replay from the start">↺</button>
       <button class="btn" type="button" data-sc="prev" aria-label="Previous beat">←</button>
       <button class="btn" type="button" data-sc="play" aria-pressed="false">Play</button>
       <button class="btn" type="button" data-sc="next" aria-label="Next beat">→</button>
       <input class="scrub" type="range" min="0" max="100" value="0" aria-label="Timeline">`);
    bar.insertAdjacentHTML('beforeend', '<ol class="step-log" aria-label="Steps so far"></ol><div class="sr-only" aria-live="polite"></div>');
    const b = a => $(`[data-sc="${a}"]`, bar);
    this.playBtn = b('play'); this.scrub = $('.scrub', bar); this.label = $('.sr-only', bar); this.log = $('.step-log', bar);
    b('replay').onclick = () => { this.stopAt = this.T; this.playFrom(0); };
    this.playBtn.onclick = () => { if (this.playing) return this.pause(); this.stopAt = this.T; this.playFrom(this.t >= this.T - 1e-6 ? 0 : this.t); };
    b('next').onclick = () => { this.pause(); this.next(); };
    b('prev').onclick = () => this.prev();
    this.scrub.oninput = () => { this.pause(); this.seek(this.scrub.value / 100); };
    this.fig.tabIndex = -1;
    this.fig.addEventListener('keydown', e => {
      if (e.target.matches('input, textarea, select')) return;
      if (e.key === 'ArrowRight') { this.pause(); this.next(); e.preventDefault(); }
      if (e.key === 'ArrowLeft') { this.prev(); e.preventDefault(); }
    });
  }
}

/* ---- animations: each returns (scene, t0, dur, ease) => void ---- */
const many = (o, f) => (Array.isArray(o) ? o : [o]).map(f);
function to(o, props, from = {}) {
  return many(o, oo => (sc, t0, dur, e) => {
    for (const [k, v] of Object.entries(props)) {
      const a = k in from ? from[k] : sc.valueAt(oo, k, t0);
      const b = typeof v === 'function' ? v(a) : v;
      sc.track(oo, k, t0, t0 + dur, p => mix(a, b, e(p)));
    }
  });
}
const fadeIn = o => to(o, { opacity: 1 });
const fadeOut = o => to(o, { opacity: 0 });
const create = o => many(o, oo => [to(oo, { opacity: 1 }, { opacity: 1 }), to(oo, { draw: 1 }, { draw: 0 })]);
const uncreate = o => to(o, { draw: 0 });
const indicate = o => many(o, oo => (sc, t0, dur) => sc.track(oo, 'glow', t0, t0 + dur, p => ease.there(p)));
const set = (o, props) => many(o, oo => (sc, t0) => { for (const [k, v] of Object.entries(props)) sc.track(oo, k, t0, t0, () => v); });
// Stagger: run anims one after another inside the beat, with overlap lag (0 = sequential, 1 = together).
const lagged = (anims, lag = .25) => (sc, t0, dur, e) => {
  const n = anims.length, d = dur / (1 + (n - 1) * lag);
  anims.forEach((a, i) => [a].flat(Infinity).forEach(f => f(sc, t0 + i * lag * d, d, e)));
};

/* ---- objects: plain props + paint(ctx, state, scene) ---- */
function partialPath(ctx, pts, frac) {
  if (pts.length < 2) return;
  const segs = []; let L = 0;
  for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); segs.push(l); L += l; }
  let left = L * clamp01(frac);
  ctx.moveTo(...pts[0]);
  for (let i = 1; i < pts.length && left > 0; i++) {
    const f = Math.min(1, left / (segs[i - 1] || 1));
    ctx.lineTo(pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f);
    left -= segs[i - 1];
  }
}
function arrowHead(ctx, x1, y1, x2, y2, size) {
  const a = Math.atan2(y2 - y1, x2 - x1);
  ctx.beginPath(); ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - size * Math.cos(a - .42), y2 - size * Math.sin(a - .42));
  ctx.lineTo(x2 - size * Math.cos(a + .42), y2 - size * Math.sin(a + .42));
  ctx.closePath(); ctx.fill();
}
const stroke = (ctx, p) => { ctx.strokeStyle = paintColor(p.color); ctx.lineWidth = Math.min(p.width, 1.5) + 1.5 * (p.glow || 0); /* indicate() thickens the line instead of a glow */ ctx.lineCap = 'butt'; ctx.lineJoin = 'miter'; const d = p.dash ?? INK[p.color]?.dash; if (d) ctx.setLineDash(d); };

const Dot = p => ({ r: 6, color: 'fg', ...p, paint(ctx, s, S) {
  ctx.fillStyle = INK[s.color]?.fill && INK[s.color].fill !== 'inverted' ? paintFill(ctx, s.color) : paintColor(s.color); ctx.beginPath(); ctx.arc(S.X(s.x), S.Y(s.y), s.r * (1 + .35 * (s.glow || 0)), 0, 2 * Math.PI); ctx.fill();
  if (INK[s.color]?.fill === 'dots' || INK[s.color]?.fill === 'bg') { stroke(ctx, { ...s, width: 1 }); ctx.stroke(); }
} });
const Line = p => ({ color: 'fg', width: 2.5, draw: 1, arrow: false, ...p, paint(ctx, s, S) {
  const [x1, y1, x2, y2] = [S.X(s.x1), S.Y(s.y1), S.X(s.x2), S.Y(s.y2)];
  const ex = x1 + (x2 - x1) * s.draw, ey = y1 + (y2 - y1) * s.draw;
  stroke(ctx, s); ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(ex, ey); ctx.stroke();
  if (s.arrow && s.draw > .05) { ctx.setLineDash([]); ctx.fillStyle = paintColor(s.color); arrowHead(ctx, x1, y1, ex, ey, 8 + s.width * 2); }
} });
const Arrow = p => Line({ arrow: true, ...p });
const Circle = p => ({ color: 'fg', width: 2, R: 1, draw: 1, start: Math.PI / 2, ccw: true, fill: null, ...p, paint(ctx, s, S) {
  // start is a maths angle (counter-clockwise from +x); create() sweeps counter-clockwise unless ccw: false
  const turn = 2 * Math.PI * s.draw * (s.ccw ? 1 : -1);
  ctx.beginPath(); ctx.ellipse(S.X(s.x), S.Y(s.y), s.R * S.sx, s.R * S.sy, 0, -s.start, -s.start - turn, s.ccw);
  if (s.fill) { ctx.fillStyle = paintFill(ctx, s.fill); ctx.fill(); }
  stroke(ctx, s); ctx.stroke();
} });
const Arc = p => ({ color: 'fg', width: 3, R: 1, a0: 0, a1: Math.PI, draw: 1, ...p, paint(ctx, s, S) {
  const a1 = s.a0 + (s.a1 - s.a0) * s.draw;
  ctx.beginPath(); ctx.ellipse(S.X(s.x), S.Y(s.y), s.R * S.sx, s.R * S.sy, 0, -s.a0, -a1, a1 > s.a0);
  stroke(ctx, s); ctx.stroke();
} });
const Path = p => ({ color: 'fg', width: 2.5, draw: 1, closed: false, fill: null, ...p, paint(ctx, s, S) {
  const pts = s.pts.map(([x, y]) => [S.X(x), S.Y(y)]);
  if (s.closed) pts.push(pts[0]);
  ctx.beginPath(); partialPath(ctx, pts, s.draw);
  if (s.fill && s.draw >= 1) { ctx.fillStyle = paintFill(ctx, s.fill); ctx.fill(); }
  stroke(ctx, s); ctx.stroke();
} });
// A function graph. To morph into another function, give fn2 and tween m: to(g, { m: 1 }).
const Graph = p => ({ color: 'blue', width: 3, draw: 1, x0: 0, x1: 1, n: 240, m: 0, fn2: null, ...p, paint(ctx, s, S) {
  const f = s.fn2 && s.m > 0 ? x => s.fn(x) * (1 - s.m) + s.fn2(x) * s.m : s.fn;
  const pts = []; for (let i = 0; i <= s.n; i++) { const x = s.x0 + (s.x1 - s.x0) * i / s.n; pts.push([S.X(x), S.Y(f(x))]); }
  ctx.beginPath(); partialPath(ctx, pts, s.draw); stroke(ctx, s); ctx.stroke();
} });
const Rect = p => ({ color: 'fg', width: 1.5, fill: null, radius: 0, ...p, paint(ctx, s, S) {
  const x = S.X(s.x), y = S.Y(s.y + s.h), w = s.w * S.sx, h = s.h * S.sy;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, s.radius);
  if (s.fill) { ctx.fillStyle = paintFill(ctx, s.fill); ctx.fill(); }
  if (s.width) { stroke(ctx, s); ctx.stroke(); }
} });
// Text: either a fixed string, or fmt(value) so a number can count up with to(t, { value }).
const Text = p => ({ color: 'fg', size: 15, font: 'sans', weight: 500, align: 'center', base: 'middle', dx: 0, dy: 0, ...p, paint(ctx, s, S) {
  ctx.fillStyle = paintColor(s.color); ctx.textAlign = s.align; ctx.textBaseline = s.base;
  ctx.font = `${s.weight} ${s.size}px ${tok(s.font)}`;
  ctx.fillText(s.fmt ? s.fmt(s.value) : s.text, S.X(s.x) + s.dx, S.Y(s.y) + s.dy);
} });
// TeX inside a canvas: the site renders math at build time with KaTeX, and loads no math engine in the
// browser, so canvas labels are drawn as plain text with the common TeX commands turned into symbols.
const SYM = { alpha:'α', beta:'β', gamma:'γ', delta:'δ', epsilon:'ε', varepsilon:'ε', lambda:'λ', mu:'μ', pi:'π', rho:'ρ', sigma:'σ', tau:'τ', phi:'φ', chi:'χ', psi:'ψ', omega:'ω', Delta:'Δ', Sigma:'Σ', Pi:'Π', Omega:'Ω',
  cdot:'·', times:'×', oplus:'⊕', otimes:'⊗', sum:'∑', prod:'∏', in:'∈', notin:'∉', ell:'ℓ', to:'→', rightarrow:'→', leftarrow:'←', mapsto:'↦', le:'≤', leq:'≤', ge:'≥', geq:'≥', ne:'≠', neq:'≠', approx:'≈', equiv:'≡',
  ldots:'…', dots:'…', cdots:'⋯', infty:'∞', subset:'⊂', subseteq:'⊆', cup:'∪', cap:'∩', mid:'|', pm:'±', sqrt:'√', partial:'∂', forall:'∀', exists:'∃', land:'∧', wedge:'∧', lor:'∨', neg:'¬', quad:'  ', qquad:'    ', ',':' ', ';':' ', '!':'', langle:'⟨', rangle:'⟩', lvert:'|', rvert:'|', vert:'|' };
const SUP = { '0':'⁰','1':'¹','2':'²','3':'³','4':'⁴','5':'⁵','6':'⁶','7':'⁷','8':'⁸','9':'⁹','+':'⁺','-':'⁻','=':'⁼','(':'⁽',')':'⁾','n':'ⁿ','i':'ⁱ','k':'ᵏ','m':'ᵐ','x':'ˣ','j':'ʲ','ℓ':'ˡ','l':'ˡ','a':'ᵃ','b':'ᵇ','c':'ᶜ','d':'ᵈ','e':'ᵉ','t':'ᵗ','r':'ʳ','s':'ˢ','T':'ᵀ','*':'*' };
const SUB = { '0':'₀','1':'₁','2':'₂','3':'₃','4':'₄','5':'₅','6':'₆','7':'₇','8':'₈','9':'₉','+':'₊','-':'₋','=':'₌','(':'₍',')':'₎','i':'ᵢ','j':'ⱼ','k':'ₖ','n':'ₙ','m':'ₘ','x':'ₓ','a':'ₐ','e':'ₑ','o':'ₒ','r':'ᵣ','t':'ₜ','l':'ₗ','s':'ₛ','p':'ₚ','h':'ₕ' };
const BB = { F:'𝔽', R:'ℝ', N:'ℕ', Z:'ℤ', Q:'ℚ', C:'ℂ' };
const script = (s, map, mark) => [...s].every((ch) => map[ch]) ? [...s].map((ch) => map[ch]).join('') : `${mark}(${s})`;
/** A small TeX-to-text converter for canvas labels. Covers what the figures use; prose math is KaTeX. */
export function tex2text(t) {
  let s = String(t);
  s = s.replace(/\\(?:text|textrm|textsf|textbf|mathrm|mathsf|mathit|operatorname|mathbf|boldsymbol)\s*\{([^{}]*)\}/g, '$1');
  s = s.replace(/\\mathbb\s*\{?([A-Z])\}?/g, (_, c) => BB[c] ?? c);
  s = s.replace(/\\(?:mathcal|mathscr)\s*\{?([A-Z])\}?/g, '$1');
  s = s.replace(/\\frac\s*\{([^{}]*)\}\s*\{([^{}]*)\}/g, '$1⁄$2');
  s = s.replace(/\\(?:left|right|big|Big|bigg|Bigg)\s*/g, '');
  s = s.replace(/\\([A-Za-z]+|[,;!])/g, (m, c) => SYM[c] ?? c);
  for (let k = 0; k < 3; k++) {
    s = s.replace(/\^\{([^{}]*)\}/g, (_, x) => script(x, SUP, '^'));
    s = s.replace(/_\{([^{}]*)\}/g, (_, x) => script(x, SUB, '_'));
  }
  s = s.replace(/\^(\S)/g, (_, x) => SUP[x] ?? '^' + x).replace(/_(\S)/g, (_, x) => SUB[x] ?? '_' + x);
  return s.replace(/[{}]/g, '').replace(/\\/g, '').replace(/~/g, ' ').replace(/\s+/g, ' ').trim();
}
const texFont = size => `italic 400 ${size}px ${FONTS.serif}`;
const Tex = p => ({ color: 'fg', size: 18, align: 'center', ...p, paint(ctx, s, S) {
  ctx.fillStyle = paintColor(s.color); ctx.textAlign = s.align; ctx.textBaseline = 'middle';
  ctx.font = texFont(s.size);
  ctx.fillText(tex2text(s.tex), S.X(s.x), S.Y(s.y));
} });
const measure = document.createElement('canvas').getContext('2d');
/** Width in CSS px of a TeX string drawn by Tex at a size. */
function texWidth(tex, size = 18) { measure.font = texFont(size); return measure.measureText(tex2text(tex)).width; }
// Lay TeX pieces out left to right as separate objects, so each can move, fade or recolour on its own.
// Returns the objects (not yet added). align: 'center' | 'left'; gap in px.
function texRow(sc, pieces, { x = 0, y = 0, size = 22, gap = 7, align = 'center', ...rest } = {}) {
  const ws = pieces.map(p => texWidth(typeof p === 'string' ? p : p.tex, size));
  const total = ws.reduce((a, b) => a + b, 0) + gap * (pieces.length - 1);
  let px = sc.X(x) - (align === 'center' ? total / 2 : 0);
  return pieces.map((p, i) => {
    const o = Tex({ size, ...rest, ...(typeof p === 'string' ? { tex: p } : p), x: (px - sc.ox) / sc.sx, y, align: 'left' });
    px += ws[i] + gap; return o;
  });
}

// Axes with ticks; returns its parts so they can be created together: sc.addAll(Axes({...})).
function Axes({ x = [0, 10], y = [0, 6], step = [1, 1], color = 'muted', labels = true, opacity = 1 } = {}) {
  const parts = [Arrow({ x1: x[0], y1: 0, x2: x[1], y2: 0, color, width: 1.5, opacity }), Arrow({ x1: 0, y1: y[0], x2: 0, y2: y[1], color, width: 1.5, opacity })];
  if (labels) {
    for (let v = Math.ceil(x[0] / step[0]) * step[0]; v < x[1]; v += step[0]) if (v) parts.push(Text({ x: v, y: 0, dy: 14, text: String(+v.toFixed(6)), size: 12, color, opacity }));
    for (let v = Math.ceil(y[0] / step[1]) * step[1]; v < y[1]; v += step[1]) if (v) parts.push(Text({ x: 0, y: v, dx: -10, align: 'right', text: String(+v.toFixed(6)), size: 12, color, opacity }));
  }
  return parts;
}
// Any custom object: Shape({ ...props, paint(ctx, s, S) { … } }) — all numeric props tween.
const Shape = p => p;

// Fonts load after the first paint: rebuild once they are ready so measured text widths are right.
document.fonts?.ready.then(() => Scene.all.forEach(s => s.rebuild()));
// Prose ↔ figure link: <span data-focus="fig-id:tag"> dims everything in that figure except objects tagged `tag`.
document.addEventListener('pointerover', e => { const el = e.target.closest?.('[data-focus]'); if (el) { const [id, tag] = el.dataset.focus.split(':'); Scene.all.get(id)?.setFocus(tag); } });
document.addEventListener('pointerout', e => { const el = e.target.closest?.('[data-focus]'); if (el) Scene.all.get(el.dataset.focus.split(':')[0])?.setFocus(null); });
document.addEventListener('focusin', e => { const el = e.target.closest?.('[data-focus]'); if (el) { const [id, tag] = el.dataset.focus.split(':'); Scene.all.get(id)?.setFocus(tag); } });
document.addEventListener('focusout', e => { const el = e.target.closest?.('[data-focus]'); if (el) Scene.all.get(el.dataset.focus.split(':')[0])?.setFocus(null); });


// Text on a small background plate, for labels that sit over lines (call after setting ctx.font and fillStyle).
function plateText(ctx, text, x, y, align = 'left', pad = 3) {
  const w = ctx.measureText(text).width, h = parseInt(ctx.font.match(/(\d+)px/)[1]) + 2;
  const x0 = align === 'left' ? x : align === 'right' ? x - w : x - w / 2;
  const fill = ctx.fillStyle; ctx.fillStyle = css('bg'); ctx.fillRect(x0 - pad, y - h / 2 - 1, w + 2 * pad, h + 2); ctx.fillStyle = fill;
  ctx.textAlign = align; ctx.fillText(text, x, y);
}


export { $, $$, tok, css, reducedMotion, redrawers, redrawAll, canvasFig, loop, stepper, range, draggable, typeset, ease, clamp01, rgb, mix, paintColor, paintFill, Scene, many, to, fadeIn, fadeOut, create, uncreate, indicate, set, lagged, partialPath, arrowHead, stroke, Dot, Line, Arrow, Circle, Arc, Path, Graph, Rect, Text, Tex, texWidth, texRow, Axes, Shape, plateText };
