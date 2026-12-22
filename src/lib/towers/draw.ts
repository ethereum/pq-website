// Q-Day: the board, the locks and the threats, on canvas. It reads the sim and its events and
// keeps only what is for the eye: springs, flashes, rings and debris.
// Drawing rules are the kit's (src/lib/iso.ts): top faces paper, left faces a vertical hatch, right
// faces a dot grid at a 4px pitch, silhouettes 1.25px, inner edges 1px, detail 0.75px.
// Lines and fills are separate colors, which is what keeps the dark theme working: outlines are the
// text color on everything, the AI's cubes are filled with greys just above the background, and
// nothing large is ever filled with the text color.
import { box, type Face } from '../iso';
import { TOWER, OLD_TOP, HARD_H, PLATE_H, oldLock, hardBase, rubble, cube, coin, plate, machine, type Drawing } from './art';
import { TUNE, type Kind, type Tool } from './tune';
import { awake, statOf, type Ev, type Foe, type Sim, type Slab, type Tower } from './sim';

export type Pt = [number, number];
const CO = Math.sqrt(3) / 2, TAU = Math.PI * 2, RX = Math.SQRT2 * CO, RY = Math.SQRT1_2;
export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const out3 = (t: number) => 1 - (1 - clamp(t)) ** 3;
export const inOut = (t: number) => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2; };
export const back = (t: number) => { t = clamp(t); return 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2; };
const rnd = (a = 1, b?: number) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
/** How far a press head is down, from how long ago it fired (1 just now, 0 at rest): down fast, up slowly. */
const slam = (act: number) => clamp(act > 0.75 ? (1 - act) * 4 : act / 0.75);

type Item = { p: Path2D; k: Face['k']; cls?: string };
type TowerView = { z: number; v: number; no: number; hit: number; act: number; bits: number };
type Ring = { x: number; y: number; z: number; t: number; r: number; p?: boolean; thin?: boolean; dash?: boolean; wave?: number };
type Bit = { x: number; y: number; vx: number; vy: number; g: number; t: number; life: number; s: number; kind: 'cube' | 'chip' | 'spark' };
export type PaintOpts = { sy?: number; thin?: boolean; /** Every face takes the purple fills. */ neu?: boolean; flash?: number; /** A background edge round the whole shape, so it reads on anything. */ halo?: boolean; alarm?: boolean };
export type View = ReturnType<typeof createView>;

export function createView(cv: HTMLCanvasElement, o: { names: string[]; calm: () => boolean }) {
  const g = cv.getContext('2d') as CanvasRenderingContext2D;
  let ctx = g, W = 800, H = 600, D = 1;
  let S = 50, OX = 0, OY = 0; // camera: scale and origin
  const cam = { s: 50, x: 0, y: 0, live: false }, camTo = { s: 50, x: 0, y: 0 };
  let sim: Sim, T = 0, shake = 0, health = 1, coreHit = 0, pulse = 0, sawAI = false, foot = 0, tray = 0, family = 'sans-serif';
  let views = new Map<Tower, TowerView>(), rings: Ring[] = [], rays: { x: number; y: number; t: number }[] = [], bits: Bit[] = [], coins: { x: number; y: number; t: number }[] = [];
  let focus: Tower | null = null, hover: Tower | null = null, fade = 1;

  // ---- Colors and textures --------------------------------------------------------------------------
  const C = { bg: '', ink: '', sec: '', soft: '', p: '', p2: '', p3: '', tint: '', bit: '', f1: '', f2: '', f3: '', hl: '', kl: '', kr: '', kt: '', ki: '', lane: '', live: '', ok: '', no: '', no2: '', no3: '', shade: '', shadeA: 0.22, star: '', starK: 1 };
  let stars: { x: number; y: number; vx: number; vy: number; r: number; a: number }[] = [];
  function sow() {
    const n = Math.max(80, Math.min(420, Math.round((W * H) / 3600)));
    stars = Array.from({ length: n }, () => { const big = Math.random() < 0.1; return { x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - 0.5) * 8, vy: (Math.random() - 0.5) * 8, r: big ? rnd(1.4, 2) : rnd(0.5, 1.1), a: big ? rnd(0.55, 0.85) : rnd(0.2, 0.55) }; });
  }
  type Tex = CanvasPattern | string;
  const tex = { hatch: '' as Tex, dots: '' as Tex, hatchP: '' as Tex, dotsP: '' as Tex };
  let texKey = '', tile = 4;
  /** A layer's name: in capitals in war mode, where the headings are stencilled. */
  const nameOf = (k: number) => (document.documentElement.dataset.war === 'on' ? o.names[k].toLocaleUpperCase() : o.names[k]);
  function theme() {
    const st = getComputedStyle(cv), v = (n: string) => st.getPropertyValue(n).trim();
    const dark = document.documentElement.dataset.theme !== 'light';
    const bg = v('--bg'), ink = v('--text');
    /** The text color mixed into the background, where the browser can paint with a mix (else `or`). */
    const blend = (pct: number, or: string) => { const s = `color-mix(in srgb, ${ink} ${pct}%, ${bg})`; g.fillStyle = '#010203'; g.fillStyle = s; return g.fillStyle === '#010203' ? or : s; };
    const shadeOf = (c: string, pct: number) => { const s = `color-mix(in srgb, ${c} ${pct}%, #000)`; g.fillStyle = '#010203'; g.fillStyle = s; return g.fillStyle === '#010203' ? c : s; };
    Object.assign(C, {
      bg, ink, sec: v('--text-secondary'), soft: v('--line'), p: v('--accent'),
      p2: v(dark ? '--purple-500' : '--purple-600'), p3: v(dark ? '--purple-600' : '--purple-500'),
      tint: v(dark ? '--purple-950' : '--purple-100'), bit: v('--purple-200'),
      f1: v(dark ? '--purple-800' : '--purple-500'), f2: v('--purple-600'), f3: v('--purple-700'), hl: v(dark ? '--purple-600' : '--purple-700'),
      kl: dark ? blend(15, v('--line')) : ink, kr: dark ? blend(8, v('--line')) : ink, kt: dark ? blend(25, v('--line')) : ink, ki: dark ? ink : bg,
      lane: blend(dark ? 6 : 5, v('--dot')), live: dark ? blend(33, v('--text-secondary')) : ink,
      ok: v('--live'), no: v('--urg-act'),
      no2: shadeOf(v('--urg-act'), 82), no3: shadeOf(v('--urg-act'), 66),
      shade: dark ? '#000' : ink, shadeA: dark ? 0.55 : 0.22,
    });
    const max = parseFloat(v('--star-max'));
    C.star = v('--star') || C.ink; C.starK = max > 0 && max < 0.85 ? max / 0.85 : 1;
    family = st.fontFamily;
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
    tex.hatchP = make(false, C.tint, C.hl); tex.dotsP = make(true, C.tint, C.hl);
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
  /** Paint faces with their origin at (x, y), `s` px to the world unit. `sy` squashes them onto their foot. */
  function paint(faces: Face[], x: number, y: number, s: number, opt: PaintOpts = {}) {
    const sy = opt.sy ?? 1, px = 1 / s, list = items(faces);
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s * sy);
    texScale(s, s * sy);
    ctx.lineJoin = 'round'; ctx.lineCap = 'butt'; ctx.setLineDash([]);
    if (opt.halo) { ctx.lineWidth = px * 4; ctx.strokeStyle = C.bg; for (const { p, k } of list) if (k === 'sil') ctx.stroke(p); }
    for (const { p, k, cls } of list) {
      const red = !!opt.alarm, acc = red ? C.no : C.p;
      const tone = cls === 'acc' ? acc : cls === 'bg' ? C.bg : cls === 'pale' ? C.bit : cls === 'tint' ? C.tint : cls === 'ki' ? C.ki : C.ink;
      if (k === 'top' || k === 'left' || k === 'right') {
        const neu = cls === 'new' || !!opt.neu;
        ctx.fillStyle = cls === 'cube' ? (k === 'top' ? C.kt : k === 'left' ? C.kl : C.kr)
          : cls === 'deep' || (red && neu) ? (red ? (k === 'top' ? C.no : k === 'left' ? C.no3 : C.no2) : k === 'top' ? C.f2 : k === 'left' ? C.f3 : C.f1)
          : cls === 'hard' ? C.tint
          : k === 'top' ? (neu ? C.f2 : C.bg) : k === 'left' ? (neu ? tex.hatchP : tex.hatch) : neu ? tex.dotsP : tex.dots;
        ctx.fill(p);
        if (opt.flash && k === 'top') { ctx.globalAlpha *= opt.flash; ctx.fillStyle = C.bg; ctx.fill(p); ctx.globalAlpha /= opt.flash; }
        if (cls !== 'skin') { ctx.lineWidth = px * (opt.thin ? 0.75 : 1); ctx.strokeStyle = cls === 'cube' ? C.ki : C.ink; ctx.stroke(p); }
      } else if (k === 'sil' || k === 'dash') {
        if (k === 'dash') ctx.setLineDash([3 * px, 3 * px]);
        ctx.lineWidth = px * (cls === 'hard' ? 2.5 : opt.thin || cls === 'cube' ? 1 : 1.25); ctx.strokeStyle = cls === 'hard' ? acc : red ? C.no : C.ink; ctx.stroke(p);
        ctx.setLineDash([]);
      } else if (k === 'solid') { ctx.fillStyle = tone; ctx.fill(p); }
      else if (k === 'ring') { ctx.fillStyle = C.bg; ctx.fill(p, 'evenodd'); ctx.lineWidth = px; ctx.strokeStyle = C.ink; ctx.stroke(p); }
      else if (k === 'line') { ctx.lineWidth = px * (cls === 'pale' ? 1.25 : 1); ctx.strokeStyle = tone; ctx.stroke(p); }
      else { ctx.lineWidth = px * 0.75; ctx.strokeStyle = C.sec; ctx.stroke(p); }
    }
    ctx.restore();
  }

  // ---- Camera ---------------------------------------------------------------------------------------
  const P = (x: number, y: number, z = 0): Pt => [OX + (x - y) * CO * S, OY + (x + y) * 0.5 * S - z * S];
  const withCam = (x: number, y: number, s: number, fn: () => void) => { const keep = [S, OX, OY]; S = s; OX = x; OY = y; fn(); [S, OX, OY] = keep; };
  /** Frame the platforms that are in play. On a wide screen the tray has the empty corner under the diagonal. */
  function fit(snap = false) {
    const tall = sim.layout.tall;
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    const pt = (x: number, y: number, z: number) => { const a = (x - y) * CO, b = (x + y) * 0.5 - z; x0 = Math.min(x0, a); x1 = Math.max(x1, a); y0 = Math.min(y0, b); y1 = Math.max(y1, b); };
    for (const s of sim.slabs) { pt(s.ox, s.oy, 0.9); pt(s.ox + s.w, s.oy, 0.6); pt(s.ox, s.oy + s.d, -0.5); pt(s.ox + s.w, s.oy + s.d, -0.4); pt(s.ox + s.w, s.oy, -0.2); }
    const lost = sim.mode === 'lost';
    const mt = H * (tall ? 0.165 : 0.13) + 44, mb = lost ? foot + 24 : tall ? tray + 22 : H * 0.045, mx = tall ? 14 : W * 0.035;
    const s = Math.min((W - 2 * mx) / (x1 - x0), (H - mt - mb) / (y1 - y0), tall ? 60 : 78);
    const cx = tall || lost ? 0.5 : (H < 480 ? [0.66, 0.62, 0.56] : [0.57, 0.54, 0.5])[sim.stage];
    Object.assign(camTo, { s, x: W * cx - ((x0 + x1) / 2) * s, y: mt + (H - mt - mb) * 0.5 - ((y0 + y1) / 2) * s });
    if (snap || !cam.live) { Object.assign(cam, camTo); cam.live = true; }
  }

  // ---- Shapes ---------------------------------------------------------------------------------------
  const path = (pts: Pt[], close = false) => { ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); if (close) ctx.closePath(); };
  const line = (a: Pt, b: Pt) => { ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); };
  const oval = (x: number, y: number, z: number, r: number) => { const [a, b] = P(x, y, z); ctx.beginPath(); ctx.ellipse(a, b, Math.max(0.1, r * RX * S), Math.max(0.1, r * RY * S), 0, 0, TAU); };
  const square = (x: number, y: number, z: number, r: number) => path([P(x - r, y - r, z), P(x + r, y - r, z), P(x + r, y + r, z), P(x - r, y + r, z)], true);
  /** A plain plate of any size, w by d by h with its top at the origin's height: cached by size. */
  const plates = new Map<string, Face[]>();
  const slabFaces = (w: number, d: number, h: number) => { const key = `${w} ${d} ${h}`; let f = plates.get(key); if (!f) { f = box(-w / 2, -d / 2, -h, w, d, h); plates.set(key, f); } return f; };
  /** A drawing, part by part, standing at a world point. `act` is 1 when its lock has just fired. */
  function draw(parts: Drawing, wx: number, wy: number, wz: number, act = 0, opt: PaintOpts = {}) {
    for (const part of parts) {
      const move = part.move ?? 0, [x, y] = P(wx, wy, wz + (part.z ?? 0) + move * (move < 0 ? slam(act) : act));
      paint(part.f, x, y, S * (part.k ?? 1), part.squash ? { ...opt, sy: 1 - part.squash * slam(act) } : opt);
    }
  }
  /** A quantum threat: two orbits, an electron on each, and the nucleus. */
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
  /** Hash bits on a top face, three by three. */
  function bitsOn(n: number, x: number, y: number, z: number, r: number) {
    const u = (2 * r) / 3, m = u * 0.3;
    ctx.beginPath();
    for (let i = 0; i < 9; i++) if ((n >> i) & 1) {
      const px = x + ((i % 3) - 1) * u, py = y + (((i / 3) | 0) - 1) * u;
      [P(px - m, py - m, z), P(px + m, py - m, z), P(px + m, py + m, z), P(px - m, py + m, z)].forEach((p, j) => (j ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
      ctx.closePath();
    }
    ctx.fillStyle = C.bit; ctx.fill();
  }
  /** Two chevrons: the mark of an upgrade, in the tray and over every lock that can take one. */
  function chevrons(x: number, y: number, w: number, a = 1) {
    ctx.save(); ctx.globalAlpha *= a; ctx.lineJoin = 'miter';
    for (const [lw, c] of [[w * 0.75, C.bg], [w * 0.4, C.p]] as const) for (const i of [0, 1]) { ctx.lineWidth = lw; ctx.strokeStyle = c; path([[x - w, y + i * w * 0.95], [x, y - w * 0.7 + i * w * 0.95], [x + w, y + i * w * 0.95]]); ctx.stroke(); }
    ctx.restore();
  }
  const drawCube = (x: number, y: number, z: number, q = 0.22) => { const [a, b] = P(x, y, z); paint(cube, a, b, S * q, { halo: true }); };
  const finger = (p: Pt, r: number, a: number) => { ctx.globalAlpha = a * 0.22; ctx.fillStyle = C.p; ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, TAU); ctx.fill(); ctx.globalAlpha = a; ctx.lineWidth = 2; ctx.strokeStyle = C.p; ctx.stroke(); ctx.globalAlpha = 1; };

  // ---- Locks ----------------------------------------------------------------------------------------
  const viewOf = (t: Tower): TowerView => {
    let v = views.get(t);
    if (!v) { v = { z: 0, v: 0, no: 0, hit: 0, act: 0, bits: (Math.random() * 512) | 0 }; views.set(t, v); }
    return v;
  };
  /** How far a platform still has to slide in, in world units. */
  const slide = (s: Slab): Pt => { const q = (1 - back(s.t / 0.9)) * 5, f = sim.layout.from; return s.k && !s.core ? [q * f[0], q * f[1]] : [0, 0]; };
  const floats = (t: Tower) => t.lone && !t.docked && !t.dockAt && !o.calm();
  /** The ground lifts under each block the live chain makes, and under a press as it lands. */
  function swell(x: number, y: number) {
    if (sim.mode === 'lost') return -0.05;
    let z = 0;
    if (sim.started && !o.calm()) { const b = TUNE.beat - sim.beatT - Math.hypot(x - sim.layout.core[0], y - sim.layout.core[1]) * 0.05; if (b > 0 && b < 0.4) z += 0.06 * Math.sin((b / 0.4) * Math.PI); }
    for (const r of rings) if (r.wave) { const q = Math.abs(Math.hypot(x - r.x, y - r.y) - r.r * out3(r.t)); if (q < 0.8) z += r.wave * (1 - r.t) * Math.cos(((q / 0.8) * Math.PI) / 2); }
    return z;
  }
  /** Where cubes sit and marks float on a lock, from the ground. */
  const tallOf = (t: Tower) => (t.state === 2 ? 0.2 : t.state === 0 || !t.type ? OLD_TOP : TOWER[t.type].top + (t.hard ? HARD_H : 0));
  /** The screen point at the top of a lock (where the ending picks it up). */
  const topOf = (t: Tower): Pt => { const [dx, dy] = slide(t.slab); return P(t.x + dx, t.y + dy, viewOf(t).z + tallOf(t)); };
  /** One new lock, standing at a world point: the board's, the tray's and the card's. */
  function tower(kind: Kind, x: number, y: number, z: number, act: number, bitsN: number, hard = false, opt: PaintOpts = {}) {
    if (hard) draw(hardBase, x, y, z, 0, opt);
    const zz = z + (hard ? HARD_H : 0), K = TOWER[kind];
    draw(K.parts, x, y, zz, act, opt);
    if (K.bits) bitsOn(bitsN, x, y, zz + K.bits.z + 0.06 * act, K.bits.r);
  }
  /** Agents are drilling a lock: a red ring round its foot runs out as they get through, and beats faster near the end. */
  function drillRing(x: number, y: number, z: number, crack: number) {
    const [a, b] = P(x, y, z), rx = 0.78 * RX * S, ry = 0.78 * RY * S, beat = o.calm() ? 1 : 0.7 + 0.3 * Math.sin(T * (7 + crack * 16)), keep = ctx.globalAlpha;
    ctx.strokeStyle = ctx.fillStyle = C.no; ctx.lineCap = 'butt';
    ctx.beginPath(); ctx.ellipse(a, b, rx, ry, 0, 0, TAU); ctx.globalAlpha = keep * 0.16; ctx.fill(); ctx.globalAlpha = keep * 0.3; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(a, b, rx, ry, 0, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - clamp(crack))); ctx.globalAlpha = keep * beat; ctx.lineWidth = clamp(S * 0.09, 4, 7); ctx.stroke();
    ctx.globalAlpha = keep;
  }
  function drawTower(t: Tower) {
    const v = viewOf(t), [dx, dy] = slide(t.slab), into = clamp((t.slab.t - 0.2 - t.n * 0.06) / 0.45);
    if (into <= 0) return;
    let x = t.x + dx, y = t.y + dy;
    const ground = swell(t.x, t.y) + (1 - out3(into)) * 1.5 + (floats(t) ? Math.sin(T * 1.3) * 0.06 : 0), z = ground + v.z;
    if (v.no) x += Math.sin(v.no * 26) * 0.05 * v.no;
    if (t.riders.length && !o.calm()) { x += rnd(-0.015, 0.015); y += rnd(-0.015, 0.015); }
    ctx.globalAlpha = into;
    const drilled = t.riders.length > 0 || t.crack > 0;
    if (drilled && t.state === 1) drillRing(x, y, ground + 0.03, t.crack);
    if (t.state === 2) draw(rubble, x, y, ground);
    else if (t.state === 0 || !t.type) draw(oldLock, x, y, z);
    else tower(t.type, x, y, z + (1 - back((sim.T - t.born) / 0.35)) * 0.9, v.act, v.bits, t.hard, drilled ? { alarm: true } : {});
    if (v.hit > 0) { square(x, y, ground + 0.05, 0.46 + (1 - v.hit) * 0.3); ctx.globalAlpha = v.hit * into; ctx.lineWidth = 2; ctx.strokeStyle = C.p; ctx.stroke(); ctx.globalAlpha = into; }
    if (t.riders.length) {
      const n = t.riders.length, h = z + tallOf(t);
      Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU + T * 0.9; return [x + Math.cos(a) * 0.3, y + Math.sin(a) * 0.3, h + Math.abs(Math.sin(T * 13 + i * 1.7)) * 0.2]; })
        .sort((a, b) => a[0] + a[1] - b[0] - b[1]).forEach((c) => drawCube(c[0], c[1], c[2], 0.2));
      // Until someone has tapped a squad off a lock, a ring says where to tap.
      if (!sawAI) { const q = (T * 1.1) % 1; ctx.globalAlpha = 1 - q; ctx.lineWidth = 2.6; ctx.strokeStyle = C.p; oval(x, y, 0.5, 0.3 + q * 0.9); ctx.stroke(); }
    }
    ctx.globalAlpha = 1;
  }
  /** Whether the tool in hand can be used on a lock right now: green where it can, red where it cannot. */
  const canUse = (t: Tower) => sim.blocks >= TUNE.cost[sim.tool] && (sim.tool === 'hard' ? t.state === 1 && !t.hard : t.state !== 1);
  /** Which locks does the tool in hand go on? Green ones breathe; red ones cost more than is in hand. */
  function drawHints() {
    if ((sim.mode !== 'play' && sim.mode !== 'storm') || sim.tool === 'hard') return;
    const can = sim.blocks >= TUNE.cost[sim.tool], k = o.calm() ? 0.5 : 0.5 + 0.5 * Math.sin(T * 4);
    for (const t of sim.towers) {
      if (!awake(t) || t.riders.length || t.state === 1) continue;
      square(t.x, t.y, 0.02, 0.47 + (can ? 0.03 * k : 0)); ctx.fillStyle = ctx.strokeStyle = can ? C.ok : C.no;
      ctx.globalAlpha = 0.14; ctx.fill(); ctx.globalAlpha = can ? 0.45 + 0.4 * k : 0.55; ctx.lineWidth = can ? 2 : 1.4; ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  function drawUpgrades() {
    if (sim.tool !== 'hard' || (sim.mode !== 'play' && sim.mode !== 'storm')) return;
    const can = sim.blocks >= TUNE.cost.hard;
    for (const t of sim.towers) if (t.state === 1 && !t.hard && awake(t) && !t.riders.length) {
      const [x, y] = P(t.x, t.y, tallOf(t) + (t.type === 'sig' ? 0.95 : 0.4));
      chevrons(x, y + (can && !o.calm() ? Math.sin(T * 5 + t.x) * 2.5 : 0), clamp(S * 0.13, 5, 9), can ? 1 : 0.35);
    }
  }
  function drawRange() {
    const t = focus || hover;
    if (!t || !awake(t) || (sim.mode !== 'play' && sim.mode !== 'storm')) return;
    const r = t.state === 1 ? statOf(t).range + (sim.tool === 'hard' && !t.hard ? TUNE.hard.range : 0) : sim.tool === 'hard' ? TUNE.old.range : TUNE[sim.tool].range;
    oval(t.x, t.y, 0.03, r);
    ctx.fillStyle = ctx.strokeStyle = t.riders.length ? C.p : canUse(t) ? C.ok : C.no;
    ctx.globalAlpha = 0.13; ctx.fill();
    ctx.globalAlpha = 0.8; ctx.lineWidth = 1.6; ctx.setLineDash([5, 4]); ctx.lineDashOffset = o.calm() ? 0 : -T * 14; ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
    if (focus) { square(t.x, t.y, 0.04, 0.55); ctx.lineWidth = 2.5; ctx.strokeStyle = C.ink; ctx.stroke(); }
  }

  /** The Ethereum mark as a solid in its 256 x 417 box, turned by `ang` about its axis and seen a little
   *  from above: a pyramid, and one upside down under it, each cut flat where they face. Faces come back to front. */
  type Facet = { p: Pt[]; front: boolean; a: number };
  const TILT = 0.3;
  function glyphFacets(ang: number): Facet[] {
    const R = 120, belt = (y: number) => [0, 1, 2, 3].map((i) => [Math.cos(ang + (i * Math.PI) / 2) * R, y, Math.sin(ang + (i * Math.PI) / 2) * R]);
    const flat = (v: number[]): Pt => [v[0], v[1] + TILT * v[2]];
    const cone = (ring: number[][], tipY: number) => ring.map((v, i) => {
      const w = ring[(i + 1) % 4], t = [0, tipY, 0], e = [w[0] - v[0], w[1] - v[1], w[2] - v[2]], f = [t[0] - v[0], t[1] - v[1], t[2] - v[2]];
      let n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
      if (n[0] * (v[0] + w[0]) + n[2] * (v[2] + w[2]) < 0) n = n.map((q) => -q); // outwards
      const len = Math.hypot(n[0], n[1], n[2]) || 1, z = v[2] + w[2];
      return { p: [flat(v), flat(w), flat(t)], front: n[2] - TILT * n[1] > 0, a: clamp(((-0.62 * n[0] - 0.5 * n[1] + 0.6 * n[2]) / len) * 0.5 + 0.5), z };
    }).sort((x, y) => x.z - y.z);
    const low = belt(238), high = belt(212);
    // The upper piece's flat foot faces away; the lower piece's flat top is seen from above, under the upper piece.
    const back = [...cone(low, 411), ...cone(high, 6)].filter((f) => !f.front), front = (r: number[][], tip: number) => cone(r, tip).filter((f) => f.front);
    return [{ p: high.map(flat), front: false, a: 0 }, ...back, ...front(low, 411), { p: low.map(flat), front: true, a: 0.9 }, ...front(high, 6)];
  }
  /** Paint it with its top at (cx, top), k px to its unit: see-through, and full to `full` from the foot. */
  function glyph3(cx: number, top: number, k: number, ang: number, full: number, alpha: number, hit = 0) {
    const F = glyphFacets(ang), q = ([a, b]: Pt): Pt => [cx + a * k, top + b * k], each = (fn: (f: Facet) => void) => { for (const f of F) { path(f.p.map(q), true); fn(f); } };
    ctx.lineJoin = 'round'; ctx.globalAlpha = alpha; ctx.fillStyle = C.bg; each(() => ctx.fill());
    ctx.save();
    ctx.beginPath(); ctx.rect(cx - 170 * k, top + 417 * k * (1 - clamp(full)), 340 * k, 470 * k); ctx.clip();
    ctx.fillStyle = C.p; each((f) => { ctx.globalAlpha = alpha * (0.85 * (f.front ? 0.14 + f.a * 0.72 : 0.08)); ctx.fill(); });
    ctx.restore();
    ctx.strokeStyle = C.p; each((f) => { ctx.globalAlpha = alpha * (f.front ? 1 : 0.3); ctx.lineWidth = f.front ? 1.5 : 1; ctx.stroke(); });
    if (hit > 0.02) { ctx.fillStyle = C.ink; ctx.globalAlpha = hit * 0.6 * alpha; each((f) => { if (f.front) ctx.fill(); }); }
    ctx.globalAlpha = 1;
  }
  /** The glyph: the Ethereum mark, turning and see-through, over its plate. It drains from the top as threats get through. */
  function drawCore() {
    const [x, y] = sim.layout.core, s0 = sim.slabs[sim.slabs.length - 1];
    const into = clamp((s0.core ? s0.t : 9) / 0.6), z = swell(x, y) + (1 - out3(into)) * 1.5;
    ctx.globalAlpha = into;
    draw(plate, x, y, z);
    if (sim.sealed() && (sim.mode === 'play' || sim.mode === 'storm')) { // every lock is hardened: the ray's reach
      oval(x, y, 0.03, TUNE.ray); ctx.globalAlpha = 0.1; ctx.fillStyle = C.p; ctx.fill(); ctx.globalAlpha = 0.7; ctx.lineWidth = 1.5; ctx.strokeStyle = C.p; ctx.stroke(); ctx.globalAlpha = into;
    }
    const calm = o.calm(), bob = calm ? 0 : 0.06 + Math.sin(T * 2.1) * 0.1, sag = sim.mode === 'lost' ? 0.25 * out3(sim.end * 1.5) : 0, jig = coreHit && !calm ? rnd(-0.05, 0.05) * coreHit : 0;
    const k = (1.5 * S * (1 + 0.1 * pulse)) / 417, [cx, by] = P(x + jig, y, z + PLATE_H + 0.36 + bob - sag);
    glyph3(cx, by - 417 * k, k, calm ? 0.5 : T * 0.9, health, into, coreHit);
  }

  // ---- Platforms ------------------------------------------------------------------------------------
  /** A platform: a plate, then the ring of two lanes around its locks. */
  function drawSlab(s: Slab) {
    const [dx, dy] = slide(s), a = clamp(s.t / 0.35);
    if (a <= 0) return;
    const small = s.lone || s.core, w = small ? s.w - 0.02 : s.w + 0.12, d = small ? s.d - 0.02 : s.d + 0.12;
    const zb = s.lone && floats(s.lone) ? Math.sin(T * 1.3) * 0.06 : 0, [x, y] = P(s.ox + dx + s.w / 2, s.oy + dy + s.d / 2, zb);
    ctx.globalAlpha = a * fade;
    paint(slabFaces(w, d, 0.2), x, y, S);
    if (!small) {
      const X = s.ox + dx, Y = s.oy + dy;
      const rect = (m: number, fill: string) => { path([P(X + m, Y + m), P(X + s.w - m, Y + m), P(X + s.w - m, Y + s.d - m), P(X + m, Y + s.d - m)], true); ctx.fillStyle = fill; ctx.fill(); ctx.lineWidth = 1; ctx.strokeStyle = C.sec; ctx.stroke(); };
      rect(0.16, C.lane); rect(0.84, C.bg);
      ctx.fillStyle = C.sec; ctx.globalAlpha = a * fade * 0.45;
      for (let i = 1; i < s.w; i++) for (let j = 1; j < s.d; j++) { const p = P(X + i, Y + j); ctx.fillRect(p[0] - 0.8, p[1] - 0.8, 1.6, 1.6); }
    }
    ctx.globalAlpha = 1;
  }
  const stageSlab = (k: number) => sim.slabs.find((s) => s.k === k && !s.lone && !s.core);
  /** The lanes: dashes that run towards the glyph, from where threats enter. */
  function drawLanes() {
    const top = sim.layout.enter[sim.stage], s = stageSlab(sim.stage);
    if (!s || s.t <= 0.8) return;
    ctx.lineWidth = 1.5; ctx.strokeStyle = C.sec; ctx.setLineDash([2, 9]); ctx.lineDashOffset = o.calm() ? 0 : -T * (sim.started ? 16 : 7); ctx.lineCap = 'round';
    sim.layout.lanes.forEach((l, L) => {
      const from = l.len - top, p: Pt[] = [P(...sim.spot(L, top))];
      l.p.forEach((q, i) => { if (l.s[i] > from) p.push(P(...q)); });
      path(p); ctx.stroke();
    });
    ctx.setLineDash([]); ctx.lineCap = 'butt';
  }
  function plank(A: Pt, e: Pt, nx: number, ny: number) {
    path([P(A[0] - nx, A[1] - ny, 0.01), P(A[0] + nx, A[1] + ny, 0.01), P(e[0] + nx, e[1] + ny, 0.01), P(e[0] - nx, e[1] - ny, 0.01)], true);
    ctx.fillStyle = C.lane; ctx.fill(); ctx.lineWidth = 1.2; ctx.strokeStyle = C.ink; ctx.stroke();
  }
  /** The short way from one platform to the next, and in from outside. */
  function drawBridge(k: number) {
    const s = stageSlab(k);
    if (!s) return;
    const a = clamp((s.t - 0.8) / 0.4), tall = sim.layout.tall;
    if (a <= 0) return;
    const A = sim.spot(0, sim.layout.split[k] + 0.28), B = sim.spot(0, sim.layout.split[k] + (tall ? 1.72 : 1.18)), l = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1;
    const nx = (-(B[1] - A[1]) / l) * 0.24, ny = ((B[0] - A[0]) / l) * 0.24;
    plank(A, [mix(A[0], B[0], a), mix(A[1], B[1], a)], nx, ny);
    if (!k) plank(sim.spot(0, tall ? 1.35 : 1.25), sim.spot(0, 0), nx, ny);
  }
  /** A platform's name, lettered on the ground along its near edge. */
  function drawName(s: Slab) {
    const a = clamp((s.t - 0.6) / 0.4);
    if (s.lone || s.core || a <= 0) return;
    const [dx, dy] = slide(s), px = clamp(S * 0.46, 16, 32), u = px / S;
    ctx.save(); ctx.globalAlpha = a;
    ctx.translate(...P(s.ox + dx + 0.4, s.oy + dy + s.d + 0.22 + u * 0.75, -0.2)); ctx.transform(CO, 0.5, -CO, 0.5, 0, 0);
    ctx.font = `900 ${px}px ${family}`; ctx.lineJoin = 'round'; ctx.lineWidth = 6; ctx.strokeStyle = C.bg; ctx.strokeText(nameOf(s.k), 0, 0);
    ctx.fillStyle = C.ink; ctx.fillText(nameOf(s.k), 0, 0);
    ctx.restore();
  }

  // ---- Threats, shots, and what flies about ---------------------------------------------------------
  const lifeBar = (e: Foe, x: number, y: number, w: number) => {
    if (e.hp >= e.max) return;
    ctx.fillStyle = C.bg; ctx.fillRect(x - w / 2 - 1.5, y - 1.5, w + 3, 6); ctx.fillStyle = C.soft; ctx.fillRect(x - w / 2, y, w, 3); ctx.fillStyle = C.ink; ctx.fillRect(x - w / 2, y, w * clamp(e.hp / e.max), 3);
  };
  const atomSize = () => clamp(S * 0.27, 10, 18);
  function drawAtomAt(e: Foe, L: number, a: number) {
    const [wx, wy] = sim.spot(L, e.d), z = 0.5 + (o.calm() ? 0 : Math.sin(T * 4 + e.ph) * 0.05), [x, y] = P(wx, wy, z), r = atomSize() * (1 + 0.15 * e.hurt);
    ctx.globalAlpha = a * C.shadeA; oval(wx, wy, 0.01, 0.22); ctx.fillStyle = C.shade; ctx.fill(); ctx.globalAlpha = 1;
    if (e.pin) { oval(wx, wy, 0.02, 0.34); ctx.lineWidth = 2; ctx.strokeStyle = C.p; ctx.stroke(); }
    ctx.fillStyle = C.bg; ctx.globalAlpha = a * 0.7; ctx.beginPath(); ctx.arc(x, y, r * 0.8, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
    atomGlyph(x, y, r, T * 2.4 + L * 2, a); lifeBar(e, x, y - r - 8, 22);
  }
  /** Threats on the board, each with its depth, to be painted among the locks. A hurt cube is a smaller cube. */
  function foeItems(): [number, () => void][] {
    const out: [number, () => void][] = [];
    for (const e of sim.foes) {
      if (e.drop > 0 || e.ride) continue;
      if (e.kind === 'cube') {
        const [x, y] = sim.spot(e.lane, e.d), h = Math.abs(Math.sin(e.t * 9 + e.i)) * 0.16, off = e.i % 2 ? 0.13 : -0.13;
        out.push([x + y, () => drawCube(x + off * 0.7, y - off * 0.7, h, mix(0.15, 0.26, clamp(e.hp / e.max)))]);
      } else if (sim.both(e)) for (const L of [0, 1]) { const p = sim.spot(L, e.d); out.push([p[0] + p[1], () => drawAtomAt(e, L, Math.sin(T * (L ? 8.3 : 10.1) + e.ph) > -0.3 ? 0.95 : 0.3)]); }
      else { const p = sim.spot(e.lane, e.d); out.push([p[0] + p[1], () => drawAtomAt(e, e.lane, 1)]); }
    }
    return out;
  }
  /** One atom, two places: a dotted line joins them. */
  function drawLinks() {
    ctx.setLineDash([1.5, 6]); ctx.lineWidth = 1.2; ctx.strokeStyle = C.ink; ctx.globalAlpha = 0.45;
    for (const e of sim.foes) if (e.drop <= 0 && sim.both(e)) line(P(...sim.spot(0, e.d), 0.5), P(...sim.spot(1, e.d), 0.5));
    ctx.setLineDash([]); ctx.globalAlpha = 1;
  }
  /** Atoms fall from the machine, cubes fly in from the side. */
  function drawDrops() {
    for (const e of sim.foes) if (e.drop > 0) {
      const [ex, ey] = P(...sim.spot(e.lane, e.d), 0.4), k = 1 - e.drop, q = k * k * (3 - 2 * k);
      const from: Pt = e.kind === 'atom' ? tip() : [e.side < 0 ? -30 : W + 30, ey - S * 2.4 - e.i * 9];
      const x = mix(from[0], ex, q), y = mix(from[1], ey, q) - Math.sin(k * Math.PI) * (e.kind === 'atom' ? 10 : S * 0.8);
      if (e.kind === 'atom') atomGlyph(x, y, atomSize(), T * 4, 1);
      else { ctx.setLineDash([3, 3]); ctx.lineWidth = 1.2; ctx.strokeStyle = C.ink; line([x, y], [x + e.side * 26, y - 8]); ctx.setLineDash([]); paint(cube, x, y, S * 0.24, { halo: true }); }
    }
  }
  /** The glyph's ray: a beam from its middle to the threat it took, gone in a third of a second. */
  function drawRays() {
    const [cx, cy] = sim.layout.core, a = P(cx, cy, PLATE_H + 1.2);
    for (const r of rays) {
      const b = P(r.x, r.y, 0.4), k = 1 - r.t;
      ctx.lineCap = 'round'; ctx.globalAlpha = 0.35 * k; ctx.strokeStyle = C.p; ctx.lineWidth = 9 * k + 2; line(a, b);
      ctx.globalAlpha = k; ctx.lineWidth = 3 * k + 1; line(a, b); ctx.strokeStyle = C.bg; ctx.lineWidth = 1.2; line(a, b);
      ctx.beginPath(); ctx.arc(b[0], b[1], 5 + r.t * 16, 0, TAU); ctx.strokeStyle = C.p; ctx.lineWidth = 2; ctx.stroke();
    }
    ctx.globalAlpha = 1; ctx.lineCap = 'butt';
  }
  function drawShots() {
    for (const s of sim.shots) {
      const a = P(...s.from), q = s.e.ride ? [s.e.ride.x, s.e.ride.y] : sim.spot(s.L, s.e.d), b = P(q[0], q[1], 0.45);
      const x = mix(a[0], b[0], s.t), y = mix(a[1], b[1], s.t), k = Math.max(0, s.t - 0.28), c = s.old ? C.ink : C.p2, z = s.old ? 4 : 6.5;
      ctx.lineWidth = s.old ? 1.2 : 2; ctx.strokeStyle = c; ctx.globalAlpha = 0.5; line([x, y], [mix(a[0], b[0], k), mix(a[1], b[1], k)]); ctx.globalAlpha = 1;
      ctx.fillStyle = c; ctx.fillRect(x - z / 2, y - z / 2, z, z);
    }
  }
  function drawRings() {
    for (const r of rings) {
      ctx.globalAlpha = (1 - r.t) * (r.thin ? 0.45 : 0.9); ctx.lineWidth = r.thin ? 1.2 : 2; ctx.strokeStyle = r.p ? C.p : C.ink;
      if (r.dash) ctx.setLineDash([2, 4]);
      oval(r.x, r.y, r.z, r.r * out3(r.t)); ctx.stroke(); ctx.setLineDash([]);
    }
    ctx.globalAlpha = 1;
  }
  function spray(wx: number, wy: number, z: number, n: number, purple = false) {
    const [x, y] = P(wx, wy, z);
    for (let i = 0; i < n; i++) { const a = rnd(TAU); bits.push({ kind: purple ? 'spark' : 'chip', x, y, vx: Math.cos(a) * rnd(60, 210), vy: Math.sin(a) * 110 - rnd(70, 200), g: 700, t: 0, life: rnd(0.45, 0.85), s: rnd(2.5, 5.5) }); }
  }
  function drawBits() {
    for (const b of bits) {
      ctx.globalAlpha = 1 - b.t;
      if (b.kind === 'cube') paint(cube, b.x, b.y, b.s);
      else { ctx.fillStyle = b.kind === 'spark' ? C.p : C.ink; ctx.fillRect(b.x - b.s / 2, b.y - b.s / 2, b.s, b.s); }
    }
    // A block earned: it rises from where it was earned.
    for (const c of coins) { ctx.globalAlpha = 1 - c.t ** 3; const [x, y] = P(c.x, c.y, 1.5 + out3(c.t) * 1.1); paint(coin, x, y, S * 0.26); }
    ctx.globalAlpha = 1;
  }

  // ---- The quantum machine: it is the clock, and only ever comes closer -----------------------------
  const unit = () => (sim.layout.tall ? clamp(W * 0.1, 30, 46) : clamp(H * 0.062, 26, 54));
  function tip(): Pt {
    const q = sim.mode === 'play' || sim.mode === 'lost' ? clamp(sim.clock / TUNE.qday) : 1, u = unit(), y0 = u * 2.2, s = sim.slabs[0];
    const top = sim.layout.tall ? P(s.ox, s.oy, 0.5)[1] - 4 : Math.min(P(s.ox + s.w * 0.5, s.oy, 1.5)[1], H * 0.22);
    let y = mix(y0, Math.max(y0 + 26, top), q);
    if (sim.mode === 'won') y = mix(y, -u * 2.5, inOut((sim.end - 0.3) / 1.8));
    return [W / 2, y];
  }
  function drawMachine() {
    const [x, y] = tip(), u = unit(), q = clamp(sim.clock / TUNE.qday), hot = q > 0.78 && (sim.mode === 'play' || sim.mode === 'storm');
    if (y < -u * 2) return;
    const jx = hot && !o.calm() ? rnd(-1, 1) * (q - 0.78) * 7 : 0;
    paint(machine.faces, x + jx, y, u);
    // Its plates light from the top down as the clock runs.
    ctx.fillStyle = C.live;
    machine.plates.forEach((p, i) => {
      const live = clamp(q * 5 - (4 - i));
      if (live <= 0) return;
      ctx.globalAlpha = live; ctx.beginPath(); ctx.ellipse(x + jx, y - p.z * u, p.r * 0.6 * RX * u, p.r * 0.6 * RY * u, 0, 0, TAU); ctx.fill();
    });
    ctx.globalAlpha = 1;
    if (hot) atomGlyph(x, y + u * 0.2, u * 0.5, T * 3, o.calm() ? 0.5 : 0.35 + 0.35 * Math.sin(T * 14));
  }
  /** The ground: a lattice of dots on the board's own grid, fading out from the middle. */
  function drawLattice() {
    const cx = W / 2, cy = H * 0.55, R = Math.max(W, H) * 0.62;
    ctx.fillStyle = C.sec;
    const u0 = Math.floor(-OX / (CO * S)) - 1, u1 = Math.ceil((W - OX) / (CO * S)) + 1, v0 = Math.floor(-OY / (0.5 * S)) - 1, v1 = Math.ceil((H - OY) / (0.5 * S)) + 3;
    for (let u = u0; u <= u1; u++) for (let v = v0; v <= v1; v++) if ((u + v) % 2 === 0) {
      const x = OX + u * CO * S, y = OY + v * 0.5 * S + S * 1.1, a = 1 - Math.hypot(x - cx, y - cy) / R;
      if (a <= 0.05) continue;
      ctx.globalAlpha = a * 0.25; ctx.fillRect(x - 0.9, y - 0.9, 1.8, 1.8);
    }
    ctx.globalAlpha = 1;
  }
  /** Until the first new lock: a finger taps the first old one. */
  function drawDemo() {
    if (sim.mode !== 'play' || sim.started || T < 1.2) return;
    const t = sim.towers.find((q) => q.state === 0 && awake(q));
    if (!t) return;
    const k = o.calm() ? 1 : T % 2.2, p = P(t.x, t.y, 0.45), down = k > 0.9 && k < 1.15, away = k < 0.9 ? 1 - inOut(k / 0.9) : 0;
    finger([p[0] + away * 34, p[1] + away * 40], down ? 13 : 19, k > 1.8 ? (2.2 - k) / 0.4 : Math.min(1, k * 4));
    if (k > 1.05 && k < 1.8) { ctx.globalAlpha = 1 - (k - 1.05) / 0.75; ctx.lineWidth = 2; ctx.strokeStyle = C.p; ctx.beginPath(); ctx.arc(p[0], p[1], 16 + (k - 1.05) * 50, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
  }

  // ---- What the sim said ----------------------------------------------------------------------------
  function on(ev: Ev) {
    const ring = (c: { x: number; y: number }, z: number, r: number, more: Partial<Ring> = {}) => rings.push({ x: c.x, y: c.y, z, t: 0, r, ...more });
    const core = { x: sim.layout.core[0], y: sim.layout.core[1] };
    switch (ev.e) {
      case 'place': { const v = viewOf(ev.t); v.v -= 3; v.hit = 1; ring(ev.t, 0.1, TUNE[ev.kind].range, { p: true }); shake = Math.max(shake, 2.5); break; }
      case 'harden': viewOf(ev.t).hit = 1; ring(ev.t, 0.1, 1.5, { p: true }); break;
      case 'refuse': if (ev.t) viewOf(ev.t).no = 1; break;
      case 'scatter': { const v = viewOf(ev.t); v.hit = 1; v.v += 1.6; sawAI = true; break; }
      case 'shot': viewOf(ev.t).act = 1; break;
      case 'ray': rays.push({ x: ev.x, y: ev.y, t: 0 }); pulse = Math.max(pulse, 0.6); break;
      case 'stamp': ring(ev.t, 0.1, ev.r, { p: true, wave: 0.12 }); shake = Math.max(shake, 1.2); break;
      case 'pulse': viewOf(ev.t).act = 1; ring(ev.t, 0.1, ev.r, { p: true, thin: true }); break;
      case 'miss': ring(ev, 0.3, 0.55, { dash: true }); break;
      case 'pin': ring(ev, 0.2, 0.9, { p: true }); break;
      case 'stopped': ring(ev, 0.3, 1, { p: true }); spray(ev.x, ev.y, 0.4, 9, true); coins.push({ x: ev.x, y: ev.y, t: 0 }); break;
      case 'pop': { const [x, y] = P(ev.x, ev.y, ev.z), a = rnd(TAU); bits.push({ kind: 'cube', x, y, vx: Math.cos(a) * 190, vy: Math.sin(a) * 110 - 230, g: 900, t: 0, life: 0.7, s: 0.17 * S }); break; }
      case 'break': viewOf(ev.t).v = -3; spray(ev.t.x, ev.t.y, 0.5, 14); shake = Math.max(shake, 6); break;
      case 'doomed': ring(ev.t, 0.1, 1.1); break;
      case 'hurt': coreHit = 1; shake = Math.max(shake, 8); ring(core, 0.3, 1.6); spray(core.x, core.y, 0.8, 10, true); break;
      case 'block': pulse = 1; coins.push({ ...core, t: 0 }); break;
      case 'layer': fit(); break;
      case 'dock': shake = Math.max(shake, 4); break;
      case 'qday': shake = 12; break;
      case 'lost': shake = 13; break;
      default: break;
    }
  }

  // ---- The frame ------------------------------------------------------------------------------------
  function tick(dt: number) {
    T += dt;
    const k = 1 - Math.exp(-dt * 4.5);
    cam.s = mix(cam.s, camTo.s, k); cam.x = mix(cam.x, camTo.x, k); cam.y = mix(cam.y, camTo.y, k);
    shake *= Math.exp(-dt * 9); coreHit = Math.max(0, coreHit - dt * 1.6); pulse = Math.max(0, pulse - dt * 2);
    health = mix(health, sim.hp / TUNE.health, 1 - Math.exp(-dt * 6));
    for (const t of sim.towers) {
      const v = viewOf(t);
      v.v += (-190 * v.z - 17 * v.v) * dt; v.z += v.v * dt;
      v.no = Math.max(0, v.no - dt * 3); v.hit = Math.max(0, v.hit - dt * 1.7); v.act = Math.max(0, v.act - dt * 3.2);
      if (t.state === 1 && Math.random() < dt * 0.8) v.bits ^= 1 << ((Math.random() * 9) | 0);
    }
    for (const r of rings) r.t += dt / 0.6;
    rings = rings.filter((r) => r.t < 1);
    for (const r of rays) r.t += dt / 0.33;
    rays = rays.filter((r) => r.t < 1);
    for (const c of coins) c.t += dt / 0.7;
    coins = coins.filter((c) => c.t < 1);
    for (const b of bits) { b.t += dt / b.life; b.vy += b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; }
    bits = bits.filter((b) => b.t < 1);
    aim();
  }
  /** Point the camera's working values at where the camera stands (render adds the shake). */
  function aim() { S = cam.s; OX = cam.x; OY = cam.y; }
  /** Draw the frame. `over` paints the ending on top of what is left of the board. */
  function render(dt: number, over?: () => void) {
    ctx = g; ctx.setTransform(D, 0, 0, D, 0, 0); ctx.lineJoin = 'round';
    aim();
    ctx.fillStyle = C.bg; ctx.fillRect(0, 0, W, H);
    // The homepage's field of stars, drifting slowly behind everything.
    ctx.fillStyle = C.star;
    for (const p of stars) {
      if (!o.calm()) { p.x = (p.x + p.vx * dt + W) % W; p.y = (p.y + p.vy * dt + H) % H; }
      ctx.globalAlpha = p.a * C.starK; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
    const sh = o.calm() ? 0 : shake;
    OX += rnd(-sh, sh) * 0.5; OY += rnd(-sh, sh) * 0.5;
    const oy = OY;
    drawLattice();
    if (sim.mode === 'won') {
      const gone = 1 - clamp((sim.end - 0.2) / 0.9);
      if (gone > 0) { fade = gone; OY += (1 - gone) ** 2 * H * 0.5; sim.slabs.forEach(drawSlab); fade = 1; OY = oy; }
      drawRings(); drawMachine(); over?.(); drawBits();
      return;
    }
    sim.slabs.forEach(drawSlab); sim.slabs.forEach(drawName);
    for (const k of [2, 1, 0]) drawBridge(k);
    drawLanes(); drawHints(); drawRange(); drawLinks();
    const list: [number, () => void][] = [...sim.towers.map((t): [number, () => void] => [t.x + t.y, () => drawTower(t)]), [sim.layout.core[0] + sim.layout.core[1], drawCore], ...foeItems()];
    list.sort((a, b) => a[0] - b[0]);
    for (const i of list) i[1]();
    drawUpgrades(); drawShots(); drawRays(); drawRings(); drawMachine(); drawDrops(); drawBits(); drawDemo();
  }

  // ---- Input's question -----------------------------------------------------------------------------
  /** The lock under a screen point. */
  function towerAt(px: number, py: number): Tower | null {
    let best: Tower | null = null, bd = 1;
    for (const t of sim.towers) { const [x, y] = [cam.x + (t.x - t.y) * CO * cam.s, cam.y + (t.x + t.y) * 0.5 * cam.s - 0.4 * cam.s], d = Math.hypot((px - x) / (cam.s * 0.95), (py - y) / (cam.s * 0.85)); if (d < bd) { bd = d; best = t; } }
    return best;
  }
  /** The lock next to `f` in a direction on screen (an arrow key's). */
  function next(f: Tower, dx: number, dy: number): Tower | null {
    const q = sim.towers.filter((t) => t !== f && awake(t)).map((t) => { const a = P(f.x, f.y), b = P(t.x, t.y), x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1; return [t, (x * dx + y * dy) / l, l] as const; })
      .filter((a) => a[1] > 0.45).sort((a, b) => a[2] / a[1] - b[2] / b[1])[0];
    return q ? q[0] : null;
  }

  // ---- The tray's pictures and the card's, made from the game's own pieces --------------------------
  /** Draw on another canvas with the same tools. */
  function onto(c: HTMLCanvasElement, fn: (w: number, h: number) => void) {
    const w = c.clientWidth, h = c.clientHeight;
    if (!w) return;
    if (c.width !== Math.round(w * D) || c.height !== Math.round(h * D)) { c.width = Math.round(w * D); c.height = Math.round(h * D); }
    const x = c.getContext('2d');
    if (!x) return;
    ctx = x; ctx.setTransform(D, 0, 0, D, 0, 0); ctx.clearRect(0, 0, w, h); ctx.lineJoin = 'round';
    fn(w, h);
    ctx = g;
  }
  const BITS = 0b101011010;
  const TOOLPICS: Record<Tool, (w: number, h: number) => void> = {
    sig: (w, h) => withCam(w / 2, h * 0.74, h * 0.5, () => tower('sig', 0, 0, 0, 0, BITS)),
    press: (w, h) => withCam(w / 2, h * 0.77, h * 0.47, () => tower('press', 0, 0, 0, 0, BITS)),
    tree: (w, h) => withCam(w / 2, h * 0.73, h * 0.54, () => tower('tree', 0, 0, 0, 0, BITS)),
    hard: (w, h) => withCam(w / 2, h * 0.68, h * 0.5, () => { draw(hardBase, 0, 0, 0); const [x, y] = P(0, 0, 0.42); chevrons(x, y, S * 0.2); }),
  };
  function icons(list: { c: HTMLCanvasElement; tool: Tool }[]) { for (const { c, tool } of list) onto(c, TOOLPICS[tool]); }
  // The card's four steps. t runs 0 to 3.4 s and repeats.
  const STEPS: ((t: number, w: number, h: number) => void)[] = [
    (t, w, h) => withCam(w / 2, h * 0.76, h * 0.46, () => { // tap an old lock, and it is a new one
      if (t > 1.5) tower('sig', 0, 0, (1 - back((t - 1.5) / 0.35)) * 0.6, 0, BITS); else draw(oldLock, 0, 0, 0);
      if (t > 0.7 && t < 2) finger(P(0, 0, 0.5), t < 1.4 ? 18 - (t - 0.7) * 8 : 12 + (t - 1.4) * 40, t < 1.5 ? 1 : 1 - (t - 1.5) * 2);
    }),
    (t, w, h) => withCam(w / 2, h * 0.52, h * 0.24, () => { // an atom on both lanes, until a hash tree pins it
      const R = 1.55, rect = (m: number, f: string) => { square(0, 0, 0, m); ctx.fillStyle = f; ctx.fill(); ctx.lineWidth = 1; ctx.strokeStyle = C.sec; ctx.stroke(); };
      rect(R + 0.33, C.lane); rect(R - 0.33, C.bg);
      const at = (L: number, k: number): Pt => { const a = k < 0.5 ? [-R, -R] : L ? [R, -R] : [-R, R], b = k < 0.5 ? (L ? [R, -R] : [-R, R]) : [R, R], f = k < 0.5 ? k * 2 : k * 2 - 1; return P(mix(a[0], b[0], f), mix(a[1], b[1], f), 0.3); };
      const k = clamp(t / 3), one = t > 1.65;
      tower('tree', 0, 0, 0, clamp(1 - Math.abs(t - 1.7) * 3), BITS);
      if (one && t < 2.4) { const p = at(1, k); ctx.globalAlpha = 1 - (t - 1.65) / 0.75; ctx.lineWidth = 2; ctx.strokeStyle = C.p; ctx.beginPath(); ctx.ellipse(p[0], p[1], 8 + (t - 1.65) * 26, 5 + (t - 1.65) * 15, 0, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
      for (const L of [0, 1]) if (!one || L) { const p = at(L, k); atomGlyph(p[0], p[1], 8, t * 4 + L, one ? 1 : Math.sin(t * (L ? 15 : 19)) > -0.4 ? 1 : 0.35); }
      if (!one) { ctx.setLineDash([1.5, 4]); ctx.lineWidth = 1; ctx.strokeStyle = C.ink; line(at(0, k), at(1, k)); ctx.setLineDash([]); }
    }),
    (t, w, h) => withCam(w / 2, h * 0.8, h * 0.36, () => { // cubes drilling, a tap, then hardened
      const tap = 1.9;
      tower('press', 0, 0, 0, 0, BITS, t > 2.3);
      if (t < tap) for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + t * 0.9; drawCube(Math.cos(a) * 0.3, Math.sin(a) * 0.3, 1.1 + Math.abs(Math.sin(t * 13 + i * 1.7)) * 0.2, 0.2); }
      if (t > tap - 0.35 && t < tap + 0.5) { const f = t - tap; finger(P(0, 0, 0.7), f < 0 ? 20 + f * 30 : 10 + f * 40, f < 0 ? 1 + f * 2 : 1 - f * 2); }
      if (t > tap && t < tap + 0.7) for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + 0.5, f = t - tap, d = 0.3 + f * 1.8; ctx.globalAlpha = 1 - f / 0.7; drawCube(Math.cos(a) * d, Math.sin(a) * d, 1.1 + f * 1.2 - f * f * 4, 0.2); ctx.globalAlpha = 1; }
    }),
    (t, w, h) => { // the machine comes down on the glyph
      const u = h * 0.115, k = (h * 0.4) / 417, cx = w / 2;
      glyph3(cx, h * 0.56, k, (t / 3.4) * (Math.PI / 2) + 0.5, 1, 1);
      paint(machine.faces, cx, mix(h * 0.1, h * 0.5, clamp(t / 2.9)), u);
    },
  ];
  const STILL = [0.9, 1, 1.1, 1.4];
  const fired = (t: number, every: number) => { const k = t % every; return k < 0.32 ? 1 - k / 0.32 : 0; };
  const GUIDE: Record<string, (t: number, w: number, h: number) => void> = {
    sig: (t, w, h) => withCam(w / 2, h * 0.76, h * 0.5, () => tower('sig', 0, 0, 0, fired(t, 0.9), BITS)),
    press: (t, w, h) => withCam(w / 2, h * 0.78, h * 0.47, () => tower('press', 0, 0, 0, fired(t, 1.6), BITS)),
    tree: (t, w, h) => withCam(w / 2, h * 0.74, h * 0.54, () => tower('tree', 0, 0, 0, fired(t, 1.3), BITS)),
    hard: (t, w, h) => withCam(w / 2, h * 0.78, h * 0.44, () => { const done = t % 2.6 > 1; tower('sig', 0, 0, 0, 0, BITS, done); if (!done) { const [x, y] = P(0, 0, 1.5); chevrons(x, y - (t % 2.6) * 4, S * 0.15); } }),
    atom: (t, w, h) => { const a: Pt = [w * 0.28, h * 0.62], b: Pt = [w * 0.72, h * 0.4]; ctx.setLineDash([1.5, 4]); ctx.lineWidth = 1; ctx.strokeStyle = C.ink; line(a, b); ctx.setLineDash([]); atomGlyph(a[0], a[1], 11, t * 3, Math.sin(t * 9) > -0.3 ? 1 : 0.3); atomGlyph(b[0], b[1], 11, t * 3 + 1, Math.sin(t * 7 + 2) > -0.3 ? 1 : 0.3); },
    cubes: (t, w, h) => withCam(w / 2, h * 0.6, h * 0.74, () => [[-0.32, -0.2], [0.3, -0.16], [0, 0.32]].forEach((q, i) => drawCube(q[0], q[1], Math.abs(Math.sin(t * 6 + i)) * 0.14, 0.27))),
  };
  function pictures(steps: HTMLCanvasElement[], guides: HTMLCanvasElement[], t: number) {
    const len = 3.4, calm = o.calm();
    steps.forEach((c, i) => onto(c, (w, h) => STEPS[i]?.(calm ? STILL[i] : (t + i * 0.5) % len, w, h)));
    guides.forEach((c) => onto(c, (w, h) => GUIDE[c.dataset.pic ?? '']?.(calm ? 0.5 : t, w, h)));
  }

  return {
    C, tick, render, on, fit, theme, towerAt, next, topOf, pictures, icons, paint, atomGlyph,
    bind(s: Sim) { sim = s; views = new Map(); rings = []; rays = []; bits = []; coins = []; shake = 0; health = 1; coreHit = 0; pulse = 0; sawAI = false; focus = hover = null; T = 0; cam.live = false; fit(true); aim(); },
    resize(w: number, h: number, d: number) { W = w; H = h; D = d; cv.width = Math.round(w * d); cv.height = Math.round(h * d); theme(); sow(); if (sim) { fit(true); aim(); } },
    size: (): Pt => [W, H],
    ctx: () => ctx,
    scale: () => cam.s,
    time: () => T,
    shakeBy(n: number) { shake = Math.max(shake, n); },
    setFocus(t: Tower | null) { focus = t; },
    focus: () => focus,
    setHover(t: Tower | null) { hover = t; },
    /** Room the tray and the result take at the foot, for framing the board. */
    setFoot(trayPx: number, resultPx: number) { tray = trayPx; foot = resultPx; },
  };
}
