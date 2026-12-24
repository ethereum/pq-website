// Relock: the board, the threats and the drag line, on canvas. It reads the sim and its events and
// keeps only what is for the eye: springs, flashes, rings and debris.
// The camera is the isometric kit's, with one thing the kit has not: the board turns about its
// middle (quarter turns on the wide board, half turns on the stacked one, which would not fit a phone
// on its side), so nothing stays hidden behind the diamond or a taller lock.
// Drawing rules are the kit's (src/lib/iso.ts): top faces paper, left faces a vertical hatch, right
// faces a dot grid at a 4px pitch, silhouettes 1.25px, inner edges 1px, detail 0.75px.
import type { Face } from '../iso';
import { LOCKS, GLYPH, plinth, cube, machine } from './art';
import { TUNE } from './tune';
import { awake, open, type Atom, type Cell, type Ev, type Sim, type Slab } from './sim';

export type Pt = [number, number];
const CO = Math.sqrt(3) / 2, TAU = Math.PI * 2, RX = Math.SQRT2 * CO, RY = Math.SQRT1_2;
export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const out3 = (t: number) => 1 - (1 - clamp(t)) ** 3;
export const inOut = (t: number) => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2; };
export const back = (t: number) => { t = clamp(t); return 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2; };
const rnd = (a = 1, b?: number) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));

type Item = { p: Path2D; k: Face['k']; cls?: string };
type CellView = { z: number; v: number; no: number; hit: number; shown: number; from: number; hard: boolean; morph: number; bits: number };
type Ring = { x: number; y: number; z: number; t: number; r: number; p?: boolean; big?: boolean; dash?: boolean; sq?: boolean };
type Bit = { x: number; y: number; vx: number; vy: number; g: number; t: number; life: number; s: number; kind: 'cube' | 'chip' | 'atom' };
export type PaintOpts = { sy?: number; hard?: boolean; ink?: boolean; flash?: number; thin?: boolean; /** Every face takes the purple fills. */ neu?: boolean; /** Every face is plain paper. */ plain?: boolean };
export type View = ReturnType<typeof createView>;

export function createView(cv: HTMLCanvasElement, o: { names: string[]; calm: () => boolean }) {
  const g = cv.getContext('2d') as CanvasRenderingContext2D;
  let ctx = g, W = 800, H = 600, D = 1;
  let S = 50, OX = 0, OY = 0; // camera: scale and origin
  const cam = { s: 50, x: 0, y: 0, live: false }, camTo = { s: 50, x: 0, y: 0 };
  let rot = 0, rotTo = 0, cs = 1, sn = 0, boardTop = 0;
  const piv = { x: 0, y: 0 }, pivTo = { x: 0, y: 0 };
  let sim: Sim, T = 0, shake = 0, health = 1, coreHit = 0, foot = 0, font = '600 12px monospace', spacing = '0px';
  let views = new Map<Cell, CellView>(), rings: Ring[] = [], bits: Bit[] = [], wafers: { c: Cell; t: number }[] = [];
  const phase = new WeakMap<Atom, number>();
  let head: Pt | null = null, focus: Cell | null = null, demoT = 0, demoPath: Cell[] | null = null;

  // ---- Colors and textures --------------------------------------------------------------------------
  const C = { bg: '', ink: '', sec: '', soft: '', p: '', p2: '', p3: '', tint: '', pale: '', bit: '', star: '', starK: 1 };
  // One star to about 3600 square px, between 80 and 420; one in ten is larger and brighter (as on the homepage).
  let stars: { x: number; y: number; vx: number; vy: number; r: number; a: number }[] = [];
  function sow() {
    const n = Math.max(80, Math.min(420, Math.round((W * H) / 3600)));
    stars = Array.from({ length: n }, () => { const big = Math.random() < 0.1; return { x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - 0.5) * 8, vy: (Math.random() - 0.5) * 8, r: big ? rnd(1.4, 2) : rnd(0.5, 1.1), a: big ? rnd(0.55, 0.85) : rnd(0.2, 0.55) }; });
  }
  type Tex = CanvasPattern | string;
  const tex = { hatch: '' as Tex, dots: '' as Tex, hatchP: '' as Tex, dotsP: '' as Tex };
  let texKey = '', tile = 4;
  function theme() {
    const st = getComputedStyle(cv), v = (n: string) => st.getPropertyValue(n).trim();
    const dark = document.documentElement.dataset.theme !== 'light';
    Object.assign(C, {
      bg: v('--bg'), ink: v('--text'), sec: v('--text-secondary'), soft: v('--line'), p: v('--accent'),
      p2: v(dark ? '--purple-500' : '--purple-600'), p3: v(dark ? '--purple-600' : '--purple-500'),
      tint: v(dark ? '--purple-950' : '--purple-100'), pale: v(dark ? '--purple-900' : '--purple-300'), bit: v('--purple-200'),
    });
    const max = parseFloat(v('--star-max'));
    C.star = v('--star') || C.ink; C.starK = max > 0 && max < 0.85 ? max / 0.85 : 1;
    font = `${st.fontWeight} ${st.fontSize} ${st.fontFamily}`; spacing = st.letterSpacing;
    const make = (dots: boolean, ground: string, mark: string): Tex => {
      const t = document.createElement('canvas');
      t.width = t.height = tile = Math.round(4 * D);
      const x = t.getContext('2d');
      if (!x) return ground;
      x.scale(tile / 4, tile / 4); x.fillStyle = ground; x.fillRect(0, 0, 4, 4);
      if (dots) { x.fillStyle = mark; x.beginPath(); x.arc(2, 2, 0.6, 0, TAU); x.fill(); }
      else { x.strokeStyle = mark; x.lineWidth = 0.6; x.beginPath(); x.moveTo(0.5, 0); x.lineTo(0.5, 4); x.stroke(); }
      return g.createPattern(t, 'repeat') ?? ground;
    };
    tex.hatch = make(false, C.bg, C.sec); tex.dots = make(true, C.bg, C.sec);
    tex.hatchP = make(false, C.tint, C.p2); tex.dotsP = make(true, C.tint, C.p2);
    texKey = '';
  }
  /** The textures keep their 4px pitch whatever scale the context is drawing at. */
  function texScale(sx: number, sy: number) {
    const key = sx + ' ' + sy;
    if (key === texKey) return;
    texKey = key;
    const m = new DOMMatrix([4 / tile / sx, 0, 0, 4 / tile / sy, 0, 0]);
    for (const t of Object.values(tex)) if (typeof t !== 'string') t.setTransform(m);
  }

  // ---- Painting the kit's faces ---------------------------------------------------------------------
  const cache = new WeakMap<Face[], Item[]>();
  const items = (faces: Face[]) => { let it = cache.get(faces); if (!it) { it = faces.map((f) => ({ p: new Path2D(f.d), k: f.k, cls: f.cls })); cache.set(faces, it); } return it; };
  /** Paint a drawing with its origin at (x, y), `s` px to the world unit. `sy` squashes it onto its foot. */
  function paint(faces: Face[], x: number, y: number, s: number, opt: PaintOpts = {}) {
    const sy = opt.sy ?? 1, px = 1 / s;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s * sy);
    texScale(s, s * sy);
    ctx.lineJoin = 'round'; ctx.lineCap = 'butt'; ctx.setLineDash([]);
    for (const { p, k, cls } of items(faces)) {
      const neu = cls === 'new' || !!opt.neu, tone = cls === 'acc' ? C.p : cls === 'bg' ? C.bg : C.ink;
      if (k === 'top' || k === 'left' || k === 'right') {
        ctx.fillStyle = opt.ink ? C.ink : opt.plain ? C.bg : k === 'top' ? (neu ? C.p2 : C.bg) : k === 'left' ? (neu ? tex.hatchP : tex.hatch) : neu ? tex.dotsP : tex.dots;
        ctx.fill(p);
        if (opt.flash && k === 'top') { ctx.globalAlpha *= opt.flash; ctx.fillStyle = C.bg; ctx.fill(p); ctx.globalAlpha /= opt.flash; }
        if (cls !== 'skin') { ctx.lineWidth = px * (opt.thin ? 0.75 : 1); ctx.strokeStyle = opt.ink ? C.bg : C.ink; ctx.stroke(p); }
      } else if (k === 'sil' || k === 'dash') {
        if (k === 'dash') ctx.setLineDash([3 * px, 3 * px]);
        ctx.lineWidth = px * (opt.hard ? 2.5 : opt.thin ? 1 : 1.25); ctx.strokeStyle = opt.ink ? C.bg : opt.hard ? C.p : C.ink; ctx.stroke(p);
        ctx.setLineDash([]);
      } else if (k === 'solid') { ctx.fillStyle = tone; ctx.fill(p); }
      else if (k === 'ring') { ctx.fillStyle = C.bg; ctx.fill(p, 'evenodd'); ctx.lineWidth = px; ctx.strokeStyle = C.ink; ctx.stroke(p); }
      else if (k === 'shackle') {
        ctx.lineCap = 'round';
        ctx.lineWidth = px * (neu ? 4.2 : 2); ctx.strokeStyle = C.ink; ctx.stroke(p);
        if (neu) { ctx.lineWidth = px * 2; ctx.strokeStyle = C.p3; ctx.stroke(p); }
        ctx.lineCap = 'butt';
      } else if (k === 'line') { ctx.lineWidth = px; ctx.strokeStyle = tone; ctx.stroke(p); }
      else { ctx.lineWidth = px * 0.75; ctx.strokeStyle = C.sec; ctx.stroke(p); }
    }
    ctx.restore();
  }

  // ---- Camera ---------------------------------------------------------------------------------------
  const turned = (x: number, y: number): Pt => { const dx = x - piv.x, dy = y - piv.y; return [piv.x + dx * cs - dy * sn, piv.y + dx * sn + dy * cs]; };
  const P = (x: number, y: number, z = 0): Pt => { const [a, b] = turned(x, y); return [OX + (a - b) * CO * S, OY + (a + b) * 0.5 * S - z * S]; };
  const depth = (x: number, y: number) => { const [a, b] = turned(x, y); return a + b; };
  const withCam = (x: number, y: number, s: number, fn: () => void) => { const keep = [S, OX, OY, cs, sn, piv.x, piv.y]; S = s; OX = x; OY = y; cs = 1; sn = 0; piv.x = piv.y = 0; fn(); [S, OX, OY, cs, sn, piv.x, piv.y] = keep; };
  const step = () => (sim.layout.tall ? Math.PI : Math.PI / 2);
  /** Frame the board as it will stand once the turn in hand is done. */
  function fit(snap = false) {
    // Each platform's corners (the stray block's, from where it floats to where it docks).
    const rects = sim.slabs.map((s) => (s.lone ? [s.ox, Math.min(s.lone.y0, s.lone.dock) - 0.5, s.ox + 1, Math.max(s.lone.y0, s.lone.dock) + 0.5] : [s.ox, s.oy, s.ox + s.w, s.oy + s.d]));
    const ax = Math.min(...rects.map((r) => r[0])), ay = Math.min(...rects.map((r) => r[1])), bx = Math.max(...rects.map((r) => r[2])), by = Math.max(...rects.map((r) => r[3]));
    pivTo.x = (ax + bx) / 2; pivTo.y = (ay + by) / 2;
    const c = Math.cos(rotTo), n = Math.sin(rotTo);
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const r of rects) for (const [x, y] of [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]]) for (const z of [0.7, -0.3]) {
      const dx = x - pivTo.x, dy = y - pivTo.y, a = pivTo.x + dx * c - dy * n, b = pivTo.y + dx * n + dy * c;
      const u = (a - b) * CO, w = (a + b) * 0.5 - z;
      x0 = Math.min(x0, u); x1 = Math.max(x1, u); y0 = Math.min(y0, w); y1 = Math.max(y1, w);
    }
    const tall = sim.layout.tall, mt = H * (tall ? 0.2 : 0.23), mb = Math.max(64, foot), mx = tall ? 12 : W * 0.045;
    const s = Math.min((W - 2 * mx) / (x1 - x0), (H - mt - mb) / (y1 - y0), tall ? 66 : 92);
    Object.assign(camTo, { s, x: W / 2 - ((x0 + x1) / 2) * s, y: mt + (H - mt - mb) / 2 - ((y0 + y1) / 2) * s });
    boardTop = camTo.y + y0 * s;
    if (snap || !cam.live) { Object.assign(cam, camTo); Object.assign(piv, pivTo); rot = rotTo; cam.live = true; }
  }
  function turn(dir: number) { rotTo += dir * step(); fit(); }

  // ---- Shapes ---------------------------------------------------------------------------------------
  const path = (pts: Pt[], close = false) => { ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); if (close) ctx.closePath(); };
  const oval = (x: number, y: number, z: number, r: number) => { const [a, b] = P(x, y, z); ctx.beginPath(); ctx.ellipse(a, b, r * RX * S, r * RY * S, 0, 0, TAU); };
  /** A plate standing at any turn of the board: its two sides that face the camera, then its top. */
  function prism(x: number, y: number, w: number, d: number, z0: number, z1: number) {
    const c: Pt[] = [[x, y], [x + w, y], [x + w, y + d], [x, y + d]], N: Pt[] = [[0, -1], [1, 0], [0, 1], [-1, 0]];
    texScale(1, 1);
    ctx.lineWidth = 1; ctx.strokeStyle = C.ink;
    for (let i = 0; i < 4; i++) {
      const nx = N[i][0] * cs - N[i][1] * sn, ny = N[i][0] * sn + N[i][1] * cs;
      if (nx + ny <= 1e-3) continue;
      const a = c[i], b = c[(i + 1) % 4];
      path([P(a[0], a[1], z1), P(b[0], b[1], z1), P(b[0], b[1], z0), P(a[0], a[1], z0)], true);
      ctx.fillStyle = nx - ny > 0 ? tex.dots : tex.hatch; ctx.fill(); ctx.stroke();
    }
    path(c.map(([a, b]) => P(a, b, z1)), true);
    ctx.fillStyle = C.bg; ctx.fill(); ctx.lineWidth = 1.25; ctx.stroke();
  }
  function atomGlyph(x: number, y: number, r: number, spin: number, alpha: number) {
    if (alpha <= 0) return;
    ctx.save(); ctx.globalAlpha *= alpha; ctx.translate(x, y);
    ctx.lineWidth = 1.25; ctx.strokeStyle = C.ink; ctx.fillStyle = C.ink;
    for (const tilt of [1, -1]) {
      ctx.beginPath(); ctx.ellipse(0, 0, r, r * 0.42, tilt * 0.9, 0, TAU); ctx.stroke();
      const a = spin * tilt + (tilt > 0 ? 0 : 2), ex = Math.cos(a) * r, ey = Math.sin(a) * r * 0.42, c = Math.cos(tilt * 0.9), s = Math.sin(tilt * 0.9);
      ctx.beginPath(); ctx.arc(ex * c - ey * s, ex * s + ey * c, r * 0.16, 0, TAU); ctx.fill();
    }
    ctx.beginPath(); ctx.arc(0, 0, r * 0.26, 0, TAU); ctx.fill();
    ctx.restore();
  }

  // ---- Locks ----------------------------------------------------------------------------------------
  const heightOf = (k: number, shown: number) => (shown === 1 ? LOCKS[k].top.h : shown === 2 ? 0.1 : LOCKS[k].oldH);
  const viewOf = (c: Cell): CellView => {
    let v = views.get(c);
    if (!v) { v = { z: 0, v: 0, no: 0, hit: 0, shown: c.state, from: c.state, hard: c.hard, morph: 9, bits: (Math.random() * 512) | 0 }; views.set(c, v); }
    return v;
  };
  /** How far a platform still has to slide in, in world units. */
  const slide = (s: Slab): Pt => { const q = (1 - back(s.t / 0.9)) * 5, f = sim.layout.from[s.k]; return s.t < 0 ? [f[0] * 5, f[1] * 5] : [q * f[0], q * f[1]]; };
  const at = (c: Cell, z = 0): Pt => { const [dx, dy] = slide(c.slab); return P(c.x + dx, c.y + dy, z); };
  const bob = (c: Cell) => (c.lone && !c.docked && !c.docking && !o.calm() ? Math.sin(T * 2.1) * 0.05 + 0.08 : 0);
  /** The screen point a drag line passes through on a lock. */
  const topOf = (c: Cell): Pt => { const v = viewOf(c); return at(c, c.core ? 0.2 : v.z + bob(c) + heightOf(c.k, v.shown) + 0.04); };

  /** One lock, by what it is and what it shows: used for the board and for the card's pictures. */
  function lock(k: number, x: number, y: number, s: number, v: { shown: number; from: number; hard: boolean; morph: number; bits: number; hit: number }) {
    const L = LOCKS[k], pick = (n: number) => (n === 1 ? L.neu : n === 2 ? L.gone : L.old);
    // A drawing in its own units (the padlock) is scaled to the board's, and takes its look whole.
    const size = (n: number) => s * (n === 2 || !L.k ? 1 : L.k[n === 1 ? 0 : 1]);
    const look = (n: number): PaintOpts => (L.whole && n !== 2 ? (n === 1 ? { neu: true } : { plain: true, thin: true }) : {});
    if (v.shown === 1 && v.morph < 0.1) { paint(pick(v.from), x, y, size(v.from), { ...look(v.from), sy: Math.max(0.05, 1 - v.morph / 0.1) }); return; }
    const sy = v.shown === 1 ? mix(0.1, 1, back((v.morph - 0.1) / 0.24)) : 1;
    paint(pick(v.shown), x, y, size(v.shown), { ...look(v.shown), sy, hard: v.shown === 1 && v.hard, flash: v.shown === 1 ? v.hit * 0.7 : 0 });
    if (v.shown !== 1 || !L.top.w) return;
    // Hash bits on the top face, three by three.
    const t = L.top, q = (u: number, w: number): Pt => [x + (u - w) * CO * s, y + ((u + w) * 0.5 - t.h) * s * sy], e = 0.055;
    ctx.fillStyle = C.bit; ctx.beginPath();
    for (let i = 0; i < 9; i++) if ((v.bits >> i) & 1) {
      const u = ((i % 3) - 1) * t.w * 0.28, w = (((i / 3) | 0) - 1) * t.d * 0.28;
      [q(u - e, w - e), q(u + e, w - e), q(u + e, w + e), q(u - e, w + e)].forEach((p, j) => (j ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
      ctx.closePath();
    }
    ctx.fill();
  }

  /** The diamond: the Ethereum mark, see-through, on its plinth. It fills from the foot with the board's health. */
  function drawCore(c: Cell) {
    const [x, y] = at(c);
    paint(plinth, x, y, S);
    const lift = o.calm() ? 0 : Math.sin(T * 1.7) * 0.04, k = (1.55 * S * (1 + 0.1 * coreHit)) / 417;
    const [cx, by] = at(c, 0.28 + lift), top = by - 417 * k;
    const q = ([a, b]: number[]): Pt => [cx + (a - 128) * k, top + b * k];
    ctx.save();
    ctx.beginPath(); ctx.rect(cx - 140 * k, top + 417 * k * (1 - health), 280 * k, 417 * k); ctx.clip();
    ctx.fillStyle = C.p;
    for (const f of GLYPH) { ctx.globalAlpha = 0.12 + f.a * 0.8; path(f.p.map(q), true); ctx.fill(); }
    ctx.restore();
    ctx.lineWidth = 1.5; ctx.strokeStyle = C.p; ctx.lineJoin = 'round';
    for (const f of GLYPH) { path(f.p.map(q), true); ctx.stroke(); }
    if (coreHit > 0.02) { ctx.globalAlpha = coreHit * 0.5; ctx.fillStyle = C.bit; for (const f of GLYPH) { path(f.p.map(q), true); ctx.fill(); } ctx.globalAlpha = 1; }
  }

  function drawCell(c: Cell) {
    if (c.core) { drawCore(c); return; }
    const v = viewOf(c), s = c.slab;
    if (s.t < 0) return;
    const a = clamp(s.t / 0.4), jig = v.no > 0 ? Math.sin(v.no * 22) * 3 * v.no : 0;
    const [x, y] = at(c, v.z + bob(c));
    ctx.globalAlpha = a;
    lock(c.k, x + jig, y, S, v);
    if (c.crack > 0 && c.squad) { // a squad is drilling: the ring closes as it gets through
      ctx.lineWidth = 2.5; ctx.strokeStyle = C.ink; ctx.lineCap = 'round';
      const [ox, oy] = at(c, 0.02); ctx.beginPath(); ctx.ellipse(ox, oy, 0.56 * RX * S, 0.56 * RY * S, 0, -Math.PI / 2, -Math.PI / 2 + TAU * c.crack); ctx.stroke(); ctx.lineCap = 'butt';
    }
    ctx.globalAlpha = 1;
  }

  // ---- Platforms ------------------------------------------------------------------------------------
  const tileOf = (c: Cell, dx: number, dy: number, r: number, z = 0.005): Pt[] => [[-r, -r], [r, -r], [r, r], [-r, r]].map(([a, b]) => P(c.x + dx + a, c.y + dy + b, z));
  function drawSlab(s: Slab) {
    if (s.t < 0) return;
    const [dx, dy] = slide(s), x = s.ox + dx, y = s.oy + dy, zb = s.lone ? bob(s.lone) : 0;
    ctx.globalAlpha = clamp(s.t / 0.4);
    if (s.lone && !s.lone.docked) { // the stray block's tether to its platform
      const c = s.lone, far = c.dock + (c.dock < c.y0 ? -0.5 : 0.5);
      ctx.setLineDash([3, 4]); ctx.lineWidth = 1; ctx.strokeStyle = C.sec; path([P(c.x, far, -0.1), P(c.x, c.y + (c.dock < c.y0 ? -0.5 : 0.5), -0.1)]); ctx.stroke(); ctx.setLineDash([]);
    }
    prism(x, y, s.w, s.d, -0.3 + zb, zb);
    // Tile seams, then each tile's state: purple once its lock is replaced, dashed where one is broken.
    ctx.lineWidth = 0.75; ctx.strokeStyle = C.soft; ctx.beginPath();
    for (let i = 1; i < s.w; i++) { const a = P(x + i, y, zb), b = P(x + i, y + s.d, zb); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); }
    for (let j = 1; j < s.d; j++) { const a = P(x, y + j, zb), b = P(x + s.w, y + j, zb); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); }
    ctx.stroke();
    for (const c of sim.cells) if (c.slab === s) {
      const v = viewOf(c);
      if (c.core || v.shown === 1) {
        const grow = c.core ? 1 : out3(v.morph / 0.3);
        path(tileOf(c, dx, dy, 0.46 * grow, zb + 0.005), true);
        ctx.fillStyle = C.tint; ctx.fill();
        ctx.lineWidth = v.hard ? 1.75 : 0.75; ctx.strokeStyle = v.hard ? C.p : C.p2; ctx.stroke();
      } else if (v.shown === 2) {
        path(tileOf(c, dx, dy, 0.44, zb + 0.005), true);
        ctx.setLineDash([4, 3]); ctx.lineWidth = 1; ctx.strokeStyle = C.ink; ctx.stroke(); ctx.setLineDash([]);
      }
    }
    ctx.globalAlpha = 1;
  }
  /** A platform's name, lettered on the ground along a free edge. */
  function drawName(s: Slab) {
    const fade = clamp(s.t - 0.6) * (1 - clamp(Math.abs(rot - rotTo) * 3));
    if (s.lone || fade <= 0) return;
    const L = sim.layout, free = (x: number, y: number) => !L.org.some(([ox, oy], k) => k !== s.k && x > ox - 0.2 && x < ox + L.nx + 0.2 && y > oy - 0.2 && y < oy + L.ny + 0.2)
      && !(s.k === 2 && sim.lone && Math.abs(x - sim.lone.x) < 1.4 && Math.abs(y - (sim.lone.y0 + sim.lone.dock) / 2) < 1.6);
    const c = Math.round(Math.cos(rotTo)), n = Math.round(Math.sin(rotTo));
    // Edges by how well they face the reader: lower left, lower right, then the far two.
    for (const [rx, ry] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) {
      const nx = rx * c + ry * n, ny = -rx * n + ry * c; // the edge's normal on the unturned board
      const off = rx + ry > 0 ? 0.5 : 1.5, mx = s.ox + s.w / 2 + nx * (s.w / 2 + off), my = s.oy + s.d / 2 + ny * (s.d / 2 + off);
      if (!free(mx + nx * 0.4, my + ny * 0.4)) continue;
      const [x, y] = P(mx, my, -0.3), k = clamp(S / 46, 0.85, 1.5);
      ctx.save();
      if (rx === 0) ctx.transform(CO * k, 0.5 * k, -CO * k, 0.5 * k, x, y); else ctx.transform(CO * k, -0.5 * k, CO * k, 0.5 * k, x, y);
      ctx.globalAlpha = fade; ctx.font = font; ctx.letterSpacing = spacing; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = sim.cells.every((q) => q.k !== s.k || q.state === 1) ? C.p : C.sec;
      ctx.fillText(o.names[s.k].toUpperCase(), 0, 0);
      ctx.restore();
      return;
    }
  }
  /** Where two platforms meet, a plate lies across the gap. */
  function drawBridge(k: number) {
    const b = sim.slabs.find((s) => s.k === k && !s.lone), a = sim.slabs.find((s) => s.k === (sim.layout.tall ? k - 1 : 0));
    if (!a || !b || b.t < 0.75) return;
    const e = 0.2;
    let x0 = Math.max(a.ox, b.ox) - e, x1 = Math.min(a.ox + a.w, b.ox + b.w) + e, y0 = Math.max(a.oy, b.oy) - e, y1 = Math.min(a.oy + a.d, b.oy + b.d) + e;
    if (x1 < x0) [x0, x1] = [x1 - 2 * e, x0 + 2 * e];
    if (y1 < y0) [y0, y1] = [y1 - 2 * e, y0 + 2 * e];
    if (x1 - x0 > 1.5) { const m = (x0 + x1) / 2; x0 = m - 0.8; x1 = m + 0.8; }
    if (y1 - y0 > 1.5) { const m = (y0 + y1) / 2; y0 = m - 0.8; y1 = m + 0.8; }
    const grow = out3((b.t - 0.75) / 0.4), mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
    prism(mix(mx, x0, grow), mix(my, y0, grow), (x1 - x0) * grow, (y1 - y0) * grow, 0, 0.04);
  }

  // ---- Threats, the line, and what flies about ------------------------------------------------------
  const unit = () => (sim.layout.tall ? clamp(W * 0.1, 30, 46) : clamp(H * 0.062, 26, 54));
  /** The tip of the quantum machine. It is the danger: it comes down as locks break, and lands when too
   *  many are broken at once. Repair them and it lifts again. */
  function tip(): Pt {
    const q = 1 - health, u = unit(), y0 = u * 2.4;
    let y = mix(y0, Math.max(y0 + 24, boardTop - u * 0.5), q);
    if (sim.mode === 'won') y = mix(y, -u * 2.5, inOut((sim.end - 0.3) / 1.8));
    return [W / 2, y];
  }
  function drawMachine() {
    const [x, y] = tip(), u = unit(), q = 1 - health, hot = q > 0.6 && sim.mode === 'play';
    if (y < -u * 2) return;
    const jx = hot && !o.calm() ? rnd(-1, 1) * (q - 0.6) * 7 : 0;
    paint(machine.faces, x + jx, y, u);
    // Its plates light from the top down as the broken locks mount up.
    ctx.fillStyle = C.ink;
    machine.plates.forEach((p, i) => {
      const live = clamp(q * 5 - (4 - i));
      if (live <= 0) return;
      ctx.globalAlpha = live; ctx.beginPath(); ctx.ellipse(x + jx, y - p.z * u, p.r * 0.6 * RX * u, p.r * 0.6 * RY * u, 0, 0, TAU); ctx.fill();
    });
    ctx.globalAlpha = 1;
    if (hot) atomGlyph(x, y + u * 0.2, u * 0.5, T * 3, 0.35 + 0.35 * Math.sin(T * 14));
  }
  function drawAtoms() {
    const [tx, ty] = tip();
    for (const m of sim.atoms) {
      let ph = phase.get(m); if (ph === undefined) { ph = rnd(TAU); phase.set(m, ph); }
      const q = m.t, ends: Pt[] = [];
      [m.a, m.b].forEach((c, i) => {
        if (!c) return;
        // Where it may land: a dashed ring that closes on the lock.
        ctx.lineWidth = 1.75; ctx.strokeStyle = C.ink; ctx.setLineDash([4, 3]);
        ctx.globalAlpha = q > 0.75 && Math.sin(T * 24) < 0 ? 0.4 : 1;
        const [dx, dy] = slide(c.slab); oval(c.x + dx, c.y + dy, 0.03, mix(0.85, 0.48, q)); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
        const e = topOf(c), x = mix(tx, e[0], out3(q * 1.15)), y = mix(ty, e[1] - 6, q * q);
        ends.push([x, y]);
        atomGlyph(x, y, 9.5, T * 3 + i + (ph as number), Math.sin(T * (i ? 13 : 17) + (ph as number)) > -0.4 ? 1 : 0.3);
      });
      if (ends.length === 2) { ctx.setLineDash([2, 4]); ctx.lineWidth = 1; ctx.strokeStyle = C.sec; path(ends); ctx.stroke(); ctx.setLineDash([]); }
    }
  }
  const drawCube = (x: number, y: number, z: number, s = S) => { const [a, b] = P(x, y, z); paint(cube, a, b, s, { ink: true }); };
  function drawSquads() {
    for (const s of sim.squads) {
      if (s.st === 'fly' || !s.c) {
        for (let i = 0; i < s.n; i++) {
          const p = i - (s.n - 1) / 2, x = s.x - s.uy * p * 0.3 - s.ux * Math.abs(p) * 0.32, y = s.y + s.ux * p * 0.3 - s.uy * Math.abs(p) * 0.32, z = 0.75 + Math.sin(T * 9 + i) * 0.04;
          ctx.setLineDash([3, 3]); ctx.lineWidth = 1; ctx.strokeStyle = C.ink; path([P(x - s.ux * 0.25, y - s.uy * 0.25, z + 0.1), P(x - s.ux * 0.9, y - s.uy * 0.9, z + 0.1)]); ctx.stroke(); ctx.setLineDash([]);
          drawCube(x, y, z);
        }
      } else {
        const h = heightOf(s.c.k, viewOf(s.c).shown), [dx, dy] = slide(s.c.slab);
        const list = Array.from({ length: s.n }, (_, i) => { const a = (i / s.n) * TAU + T * 1.4; return { x: s.c!.x + dx + Math.cos(a) * 0.4, y: s.c!.y + dy + Math.sin(a) * 0.4, z: h * 0.5 + Math.abs(Math.sin(T * 13 + i * 1.7)) * 0.2 }; });
        list.sort((a, b) => depth(a.x, a.y) - depth(b.x, b.y)).forEach((c) => drawCube(c.x, c.y, c.z));
      }
    }
  }
  /** The released lines, still being pressed: each from the lock before the next one due. The first
   *  carries a ring that closes as its next lock is pressed. */
  function drawWork() {
    sim.work.forEach((job, n) => {
      const i = job.path.findIndex((c) => c.pend); if (i < 0) return;
      const pts = job.path.slice(Math.max(0, i - 1)).map(topOf);
      ctx.lineJoin = ctx.lineCap = 'round';
      for (const [w, col] of [[6, C.bg], [3, C.pale]] as const) { ctx.lineWidth = w; ctx.strokeStyle = col; path(pts); ctx.stroke(); }
      ctx.lineCap = 'butt';
      for (const c of job.path) if (c.pend) { const [x, y] = topOf(c); ctx.beginPath(); ctx.arc(x, y, 3.5, 0, TAU); ctx.fillStyle = C.bg; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = job.batch ? C.p : C.p2; ctx.stroke(); }
      if (n) return;
      const [x, y] = topOf(job.path[i]), k = 1 - clamp(sim.workT / TUNE.press[sim.stage]);
      ctx.beginPath(); ctx.arc(x, y, 7.5, -Math.PI / 2, -Math.PI / 2 + TAU * k); ctx.lineWidth = 2.5; ctx.strokeStyle = C.p2; ctx.stroke();
    });
  }
  function drawLine() {
    const L = sim.line; if (!L) return;
    const pts = L.cells.map(topOf); if (head) pts.push(head);
    ctx.lineJoin = ctx.lineCap = 'round';
    for (const [w, col] of [[7.5, C.bg], [4, C.p2]] as const) { ctx.lineWidth = w; ctx.strokeStyle = col; path(pts); ctx.stroke(); }
    ctx.lineCap = 'butt';
    L.cells.forEach((c, i) => { const [x, y] = topOf(c); ctx.beginPath(); ctx.arc(x, y, i ? 4.5 : 6, 0, TAU); ctx.fillStyle = open(c) ? C.bg : C.p2; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = C.p2; ctx.stroke(); });
    // Above the finger: one pip for each lock a drag can take, filled as the line takes them. From the
    // fourth, the drag will come out hardened, and the pips say so by taking the accent and an outline.
    const end = head ?? pts[pts.length - 1], cap = sim.cap(), used = sim.lineCost(), firm = used >= TUNE.batch, y = end[1] - 40;
    for (let i = 0; i < cap; i++) {
      ctx.beginPath(); ctx.arc(end[0] + (i - (cap - 1) / 2) * 10, y, 3.25, 0, TAU);
      ctx.fillStyle = i < used ? (firm ? C.p : C.p2) : C.bg; ctx.fill();
      ctx.lineWidth = 1.25; ctx.strokeStyle = i < used ? (firm ? C.ink : C.bg) : C.p2; ctx.stroke();
    }
  }
  function drawRings() {
    for (const r of rings) {
      const e = out3(r.t), [x, y] = P(r.x, r.y, r.z);
      ctx.globalAlpha = (1 - r.t) * (r.big ? 0.8 : 1); ctx.lineWidth = r.big ? 2.5 : 1.75; ctx.strokeStyle = r.p ? C.p : C.ink;
      if (r.dash) ctx.setLineDash([3, 3]);
      ctx.beginPath();
      if (r.sq) ctx.rect(x - r.r * e * S * 0.6, y - r.r * e * S * 0.35, r.r * e * S * 1.2, r.r * e * S * 0.7); else ctx.ellipse(x, y, r.r * e * RX * S, r.r * e * RY * S, 0, 0, TAU);
      ctx.stroke(); ctx.setLineDash([]);
    }
    ctx.globalAlpha = 1;
  }
  function drawBits() {
    for (const b of bits) {
      ctx.globalAlpha = 1 - b.t * b.t;
      if (b.kind === 'atom') atomGlyph(b.x, b.y, b.s, T * 8, 1 - b.t);
      else { ctx.fillStyle = b.kind === 'chip' ? C.sec : C.ink; ctx.fillRect(b.x - b.s / 2, b.y - b.s / 2, b.s, b.s); if (b.kind === 'cube') { ctx.lineWidth = 1; ctx.strokeStyle = C.bg; ctx.strokeRect(b.x - b.s / 2, b.y - b.s / 2, b.s, b.s); } }
    }
    ctx.globalAlpha = 1;
    // A replaced lock sends its proof to the diamond.
    for (const w of wafers) {
      const a = topOf(w.c), b = at(sim.core, 1), k = inOut(w.t), x = mix(a[0], b[0], k), y = mix(a[1], b[1], k) - Math.sin(k * Math.PI) * S * 0.9, r = 4.5;
      path([[x, y - r], [x + r, y], [x, y + r], [x - r, y]], true); ctx.fillStyle = C.p; ctx.fill(); ctx.lineWidth = 1; ctx.strokeStyle = C.bg; ctx.stroke();
    }
  }
  const finger = (p: Pt, r: number, a: number) => { ctx.globalAlpha = a * 0.22; ctx.fillStyle = C.p; ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, TAU); ctx.fill(); ctx.globalAlpha = a; ctx.lineWidth = 2; ctx.strokeStyle = C.p; ctx.stroke(); ctx.globalAlpha = 1; };
  /** Until the first drag, and again if someone gets stuck: a ghost finger does the move once. */
  function drawDemo(dt: number) {
    const show = sim.mode === 'play' && !sim.line && !sim.work.length && (!sim.started ? T > 1.3 : sim.idle > 6);
    if (!show) { demoT = 0; demoPath = null; return; }
    demoT += dt; const len = 3.2, t = demoT % len;
    if (t < dt || !demoPath || demoPath.some((c, i) => i && c.state === 1)) {
      const from = sim.cells.find((c) => c.state === 1 && c.near.some((n) => open(n) && awake(n)));
      demoPath = null;
      if (from) { const p = [from]; let c = from; while (p.length < Math.min(4, 1 + sim.cap())) { const n = c.near.filter((q) => open(q) && awake(q) && !p.includes(q)).sort((a, b) => Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y))[0]; if (!n) break; p.push(n); c = n; } demoPath = p; }
    }
    const p = demoPath; if (!p || p.length < 2) return;
    const k = clamp((t - 0.5) / 1.5) * (p.length - 1), i = Math.min(p.length - 2, Math.floor(k)), f = inOut(k - i);
    const a = topOf(p[i]), b = topOf(p[i + 1]), h: Pt = [mix(a[0], b[0], f), mix(a[1], b[1], f)];
    const fade = t < 0.4 ? t / 0.4 : t > 2.5 ? clamp((3 - t) / 0.5) : 1, held = t > 0.35 && t < 2.35;
    ctx.globalAlpha = fade; ctx.lineJoin = ctx.lineCap = 'round'; ctx.lineWidth = 4; ctx.strokeStyle = C.pale; path([...p.slice(0, i + 1).map(topOf), h]); ctx.stroke(); ctx.lineCap = 'butt';
    p.forEach((c, j) => { if (j && k >= j - 0.15 && held) { const v = viewOf(c); v.v += 26 * dt * (0.24 - v.z) * 9; } });
    finger(h, held ? 17 : 23, fade);
    if (t > 2.35 && t < 2.9) { ctx.globalAlpha = 1 - (t - 2.35) / 0.55; ctx.lineWidth = 2; ctx.strokeStyle = C.p; ctx.beginPath(); ctx.arc(h[0], h[1], 20 + (t - 2.35) * 70, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
  }

  // ---- What the sim said ----------------------------------------------------------------------------
  function on(ev: Ev) {
    const ring = (c: { x: number; y: number }, z: number, r: number, more: Partial<Ring> = {}) => rings.push({ x: c.x, y: c.y, z, t: 0, r, ...more });
    switch (ev.e) {
      case 'start': case 'step': viewOf(ev.c).v += 2.2; break;
      case 'refuse': viewOf(ev.c).no = 1; break;
      case 'press': {
        const v = viewOf(ev.c);
        v.from = v.shown; v.shown = 1; v.hard = ev.c.hard; v.v -= 3.4; v.hit = 1;
        if (ev.was !== 1) { v.morph = 0; wafers.push({ c: ev.c, t: 0 }); ring(ev.c, 0.05, 0.9, { p: true }); }
        break;
      }
      case 'batch': shake = Math.max(shake, ev.big ? 5 : 2.5); ring(ev.c, 0.05, ev.big ? 4.2 : 1.9, { p: true, big: ev.big }); break;
      case 'land':
        if (ev.other) ring(ev.other, 0.4, 0.6, { dash: true });
        if (ev.bounced) {
          const v = viewOf(ev.c), [x, y] = topOf(ev.c), an = -Math.PI / 2 + rnd(-0.9, 0.9);
          v.hit = 1; v.v -= 1.2; ring(ev.c, 0.5, 1.5, { p: true });
          bits.push({ kind: 'atom', x, y, vx: Math.cos(an) * 330, vy: Math.sin(an) * 330, g: 0, t: 0, life: 0.75, s: 8 });
        }
        break;
      case 'break': {
        const v = viewOf(ev.c), [x, y] = topOf(ev.c);
        v.from = v.shown; v.shown = 2; v.hard = false; v.hit = 0; v.v = -4; v.morph = 9;
        for (let i = 0; i < 14; i++) { const a = rnd(TAU); bits.push({ kind: i % 3 ? 'chip' : 'cube', x, y, vx: Math.cos(a) * rnd(60, 260), vy: Math.sin(a) * 120 - rnd(120, 300), g: 900, t: 0, life: rnd(0.45, 0.8), s: rnd(2.5, 6) }); }
        ring(ev.c, 0.1, 1.2); shake = Math.max(shake, 7);
        break;
      }
      case 'scatter': {
        const [x, y] = P(ev.s.x, ev.s.y, 0.7);
        for (let i = 0; i < ev.s.n; i++) { const a = rnd(TAU); bits.push({ kind: 'cube', x, y, vx: Math.cos(a) * rnd(140, 300), vy: Math.sin(a) * 160 - 220, g: 900, t: 0, life: 0.7, s: 0.17 * S }); }
        ring(ev.s, 0.5, 1.2, { sq: true, p: true });
        break;
      }
      case 'layer': ring(sim.core, 0.05, 7, { p: true, big: true }); fit(); break;
      case 'dock': shake = Math.max(shake, 4); ring(ev.c, 0.05, 2.5, { p: true }); fit(); break;
      case 'lost': shake = 12; fit(); break;
      default: break;
    }
  }

  // ---- The frame ------------------------------------------------------------------------------------
  function tick(dt: number) {
    T += dt;
    const k = 1 - Math.exp(-dt * 4.5), kr = 1 - Math.exp(-dt * 9);
    cam.s = mix(cam.s, camTo.s, k); cam.x = mix(cam.x, camTo.x, k); cam.y = mix(cam.y, camTo.y, k);
    piv.x = mix(piv.x, pivTo.x, k); piv.y = mix(piv.y, pivTo.y, k);
    rot = Math.abs(rotTo - rot) < 0.002 ? rotTo : mix(rot, rotTo, kr);
    shake *= Math.exp(-dt * 9); coreHit = Math.max(0, coreHit - dt * 1.7);
    health = mix(health, sim.mode === 'lost' ? 0 : 1 - sim.brokenCount() / TUNE.broken, 1 - Math.exp(-dt * 6));
    const L = sim.line;
    for (const c of sim.cells) {
      const v = viewOf(c), tz = L && L.cells.includes(c) ? 0.36 : c.pend ? 0.12 : 0;
      v.v += (-190 * (v.z - tz) - 17 * v.v) * dt; v.z += v.v * dt;
      v.no = Math.max(0, v.no - dt * 3); v.hit = Math.max(0, v.hit - dt * 1.7); v.morph += dt;
      if (v.shown === 1 && Math.random() < dt * 0.8) v.bits ^= 1 << ((Math.random() * 9) | 0);
    }
    for (const r of rings) r.t += dt / (r.big ? 1.1 : 0.6);
    rings = rings.filter((r) => r.t < 1);
    for (const b of bits) { b.t += dt / b.life; b.vy += b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; }
    bits = bits.filter((b) => b.t < 1);
    for (const w of wafers) w.t += dt / 0.6;
    wafers = wafers.filter((w) => w.t < 1 || ((coreHit = Math.max(coreHit, 0.7)), false));
    aim();
  }
  /** Point the camera's working values at where the camera stands (render adds the shake). */
  function aim() { S = cam.s; OX = cam.x; OY = cam.y; cs = Math.cos(rot); sn = Math.sin(rot); }
  /** Draw the frame. `over` paints the ending on top of what is left of the board. */
  function render(dt: number, over?: () => void) {
    ctx = g; ctx.setTransform(D, 0, 0, D, 0, 0); ctx.lineJoin = 'round';
    aim();
    const sh = o.calm() ? 0 : shake, oy = cam.y + rnd(-sh, sh) * 0.5;
    OX += rnd(-sh, sh) * 0.5; OY = oy;
    ctx.fillStyle = C.bg; ctx.fillRect(0, 0, W, H);
    const gone = sim.mode === 'won' ? 1 - clamp((sim.end - 0.2) / 0.9) : 1;
    // The homepage's field of stars, drifting slowly behind everything. Nothing here answers the pointer.
    ctx.fillStyle = C.star;
    for (const p of stars) {
      if (!o.calm()) { p.x = (p.x + p.vx * dt + W) % W; p.y = (p.y + p.vy * dt + H) % H; }
      ctx.globalAlpha = p.a * C.starK; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
    if (gone > 0) {
      ctx.save();
      if (gone < 1) { ctx.globalAlpha = gone; OY += (1 - gone) ** 2 * H * 0.5; }
      const slabs = [...sim.slabs].sort((a, b) => depth(a.ox + a.w / 2, a.oy + a.d / 2) - depth(b.ox + b.w / 2, b.oy + b.d / 2));
      for (const s of slabs) drawSlab(s);
      if (gone === 1) { drawBridge(1); drawBridge(2); slabs.forEach(drawName); }
      if (gone === 1) for (const c of [...sim.cells].sort((a, b) => depth(a.x, a.y) - depth(b.x, b.y))) drawCell(c);
      ctx.restore(); OY = oy;
    }
    if (sim.mode !== 'won') {
      drawWork(); drawLine(); drawRings(); drawMachine(); drawAtoms(); drawSquads(); drawBits(); drawDemo(dt);
      if (focus && sim.mode === 'play') { path(tileOf(focus, 0, 0, 0.52, viewOf(focus).z + heightOf(focus.k, viewOf(focus).shown) + 0.03), true); ctx.lineWidth = 2.5; ctx.strokeStyle = C.ink; ctx.setLineDash([6, 4]); ctx.stroke(); ctx.setLineDash([]); }
    } else { drawRings(); drawMachine(); over?.(); drawBits(); }
  }

  // ---- Input's questions ----------------------------------------------------------------------------
  /** The lock under a screen point, within `reach` cells. */
  function cellAt(px: number, py: number, reach: number): Cell | null {
    let best: Cell | null = null, bd = reach;
    for (const c of sim.cells) {
      const [sx, sy] = at(c, 0.28), u = (px - sx) / (CO * cam.s), v = (py - sy) / (0.5 * cam.s), wx = (u + v) / 2, wy = (v - u) / 2;
      const d = Math.max(Math.abs(wx), Math.abs(wy)) + 0.001 * Math.hypot(wx, wy);
      if (d < bd) { bd = d; best = c; }
    }
    // The diamond itself is pressed only where no lock stands behind it: it is see-through to the finger too.
    const core = at(sim.core, 1.05);
    if (!best && Math.abs(px - core[0]) < cam.s * 0.5 && Math.abs(py - core[1]) < cam.s * 0.85) return sim.core;
    return best;
  }
  /** A direction on screen (an arrow key's), as a direction on the board. */
  const board = (dx: number, dy: number): Pt => { const c = Math.cos(rotTo), n = Math.sin(rotTo); return [dx * c + dy * n, -dx * n + dy * c]; };

  /** Draw on another canvas with the same tools (the card's pictures). */
  function onto(c: HTMLCanvasElement, fn: (w: number, h: number) => void) {
    const w = c.clientWidth, h = c.clientHeight; if (!w) return;
    if (c.width !== Math.round(w * D) || c.height !== Math.round(h * D)) { c.width = Math.round(w * D); c.height = Math.round(h * D); }
    const x = c.getContext('2d'); if (!x) return;
    ctx = x; ctx.setTransform(D, 0, 0, D, 0, 0); ctx.clearRect(0, 0, w, h); ctx.lineJoin = 'round';
    fn(w, h);
    ctx = g;
  }
  // The card's pictures, made from the game's own pieces. t runs 0 to 3.4 s and repeats; n counts the repeats.
  const toy = (shown: number, morph = 9, hard = false, hit = 0) => ({ shown, from: 0, hard, morph: Math.max(0, morph), bits: 0b101011010, hit });
  const along = (pts: Pt[], k: number): Pt[] => { const i = Math.min(pts.length - 2, Math.floor(k)), f = k - i; return [...pts.slice(0, i + 1), [mix(pts[i][0], pts[i + 1][0], f), mix(pts[i][1], pts[i + 1][1], f)]]; };
  const thread = (pts: Pt[]) => { ctx.lineCap = ctx.lineJoin = 'round'; for (const [w, col] of [[6, C.bg], [3.5, C.p2]] as const) { ctx.lineWidth = w; ctx.strokeStyle = col; path(pts); ctx.stroke(); } ctx.lineCap = 'butt'; };
  const PICS: ((t: number, n: number, w: number, h: number) => void)[] = [
    (t, _n, w, h) => withCam(w / 2, h * 0.64, h * 0.4, () => { // drag, let go, replaced
      const k = clamp((t - 0.4) / 1.3) * 2, done = t > 2, xs = [-0.72, 0, 0.72];
      xs.forEach((x, i) => { const [a, b] = P(x, -x, !done && i && k >= i - 0.1 ? 0.2 : 0); lock(0, a, b, S, toy(done || !i ? 1 : 0, i ? t - 2 - i * 0.06 : 9, false, done ? clamp(1 - (t - 2) * 2) : 0)); });
      if (!done) { const l = along(xs.map((x, i) => P(x, -x, (i ? 0.2 + 0.44 : 0.54))), k); thread(l); finger(l[l.length - 1], 9, 1); }
    }),
    (t, n, w, h) => withCam(w / 2, h * 0.72, h * 0.38, () => { // two aims, one hit
      const hit = n % 2, q = t / 1.9;
      [-0.6, 0.6].forEach((x, i) => {
        const gone = t > 1.9 && i === hit, [a, b] = P(x, -x);
        lock(0, a, b, S, toy(gone ? 2 : 0));
        if (q < 1) { ctx.lineWidth = 1.75; ctx.strokeStyle = C.ink; ctx.setLineDash([4, 3]); oval(x, -x, 0.03, mix(0.85, 0.48, q)); ctx.stroke(); ctx.setLineDash([]); }
        const e = P(x, -x, 0.6), al = q < 1 ? (Math.sin(t * (i ? 13 : 17)) > -0.4 ? 1 : 0.3) : i === hit ? 0 : clamp(1 - (t - 1.9) * 4);
        atomGlyph(mix(w / 2, e[0], Math.min(1, q)), mix(6, e[1], Math.min(1, q) ** 2), 9, t * 3 + i, al);
      });
    }),
    (t, _n, w, h) => withCam(w / 2, h * 0.7, h * 0.52, () => { // drilling, then a tap
      const tap = 1.9, [a, b] = P(0, 0);
      lock(1, a, b, S, toy(1, 9, t > tap, t > tap ? clamp(1 - (t - tap) * 2) : 0));
      if (t < tap) { ctx.lineWidth = 2.5; ctx.strokeStyle = C.ink; ctx.lineCap = 'round'; ctx.beginPath(); ctx.ellipse(a, b, 0.56 * RX * S, 0.56 * RY * S, 0, -Math.PI / 2, -Math.PI / 2 + (TAU * t) / 2.6); ctx.stroke(); ctx.lineCap = 'butt'; }
      for (let i = 0; i < 3; i++) { const an = (i / 3) * TAU + 0.5 + t * 1.4, f = Math.max(0, t - tap); if (f > 0.7) continue; ctx.globalAlpha = 1 - f / 0.7; const d = 0.4 + f * 1.6; drawCube(Math.cos(an) * d, Math.sin(an) * d, 0.3 + (f ? f * 1.6 - f * f * 3 : Math.abs(Math.sin(t * 13 + i * 1.7)) * 0.2)); ctx.globalAlpha = 1; }
      if (t > tap - 0.35 && t < tap + 0.5) { const f = t - tap; finger(P(0, 0, 0.4), f < 0 ? 20 + f * 30 : 10 + f * 40, f < 0 ? 1 + f * 2 : 1 - f * 2); }
    }),
    (t, _n, w, h) => withCam(w * 0.38, h * 0.56, h * 0.34, () => { // four in one go come out hardened
      const ord = [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]], k = clamp((t - 0.2) / 1.1) * 3, done = t > 1.5;
      const z = (i: number) => (!done && k >= i - 0.1 ? 0.2 : 0);
      ord.map((p, i) => ({ p, i })).sort((a, b) => a.p[0] + a.p[1] - b.p[0] - b.p[1]).forEach(({ p, i }) => { const [a, b] = P(p[0], p[1], z(i)); lock(2, a, b, S, toy(done ? 1 : 0, t - 1.5 - i * 0.06, done, done ? clamp(1 - (t - 1.5) * 2) : 0)); });
      if (!done) { const l = along(ord.map((p, i) => P(p[0], p[1], z(i) + 0.26)), k); thread(l); finger(l[l.length - 1], 9, 1); }
      if (t > 1.8) for (let i = 0; i < 3; i++) { const f = t - 2.4, d = f < 0 ? -f * 4 : f * 3, off = (i - 1) * 0.32; ctx.globalAlpha = f < 0 ? 1 : clamp(1 - f * 1.6); drawCube(1.15 + d + Math.abs(off), off, 0.3 + (f > 0 ? f * 0.9 : 0)); ctx.globalAlpha = 1; }
    }),
  ];
  const STILL = [1.2, 1.3, 1.1, 1.2];
  function pictures(list: HTMLCanvasElement[], t: number) {
    const len = 3.4;
    list.forEach((c, i) => onto(c, (w, h) => { const u = o.calm() ? STILL[i] : (t + i * 0.5) % len; PICS[i](u, Math.floor((t + i * 0.5) / len), w, h); }));
  }

  return {
    C, tick, render, on, fit, turn, theme, cellAt, board, topOf, pictures, paint, atomGlyph, path,
    bind(s: Sim) { sim = s; views = new Map(); rings = []; bits = []; wafers = []; shake = 0; health = 1; focus = null; head = null; demoT = 0; demoPath = null; T = 0; rotTo = rot = 0; cam.live = false; fit(true); aim(); },
    resize(w: number, h: number, d: number) { W = w; H = h; D = d; cv.width = Math.round(w * d); cv.height = Math.round(h * d); theme(); sow(); if (sim) { fit(true); aim(); } },
    size: (): Pt => [W, H],
    ctx: () => ctx,
    scale: () => cam.s,
    time: () => T,
    shakeBy(n: number) { shake = Math.max(shake, n); },
    setHead(p: Pt | null) { head = p; },
    setFocus(c: Cell | null) { focus = c; },
    focus: () => focus,
    setFoot(n: number) { foot = n; },
    turning: () => Math.abs(rot - rotTo) > 0.02,
  };
}
