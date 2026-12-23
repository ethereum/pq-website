// Relock: the ending. Every lock flies in and packs into one padlock, the homepage's
// (src/figures/hero-lock.ts, the same drawing, not a lookalike); its shackle drops and clicks; the
// Ethereum-shaped field rises around it, filled with hash bits; and, once the result is up, an atom or
// a squad comes in now and then and bounces off. A tap sends out a pulse that throws them back.
// Seconds after the last lock: 0.3 to 2.4 the locks fly in, 2.35 the body turns solid, 2.75 to 3.35
// the shackle drops, 3.35 the click and the field, 4.4 the result, and from 6.5 a threat now and then.
import { iso } from '../iso';
import { heroLock as L } from '../../figures/hero-lock';
import { brick } from './art';
import type { Face } from '../iso';
import { back, clamp, inOut, mix, out3, type Pt } from './draw';

const TAU = Math.PI * 2;
const rnd = (a = 1, b?: number) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
type Storm = { q: boolean; x: number; y: number; vx: number; vy: number; s: number; hit: number };
const BIT = 68; // the field's bits are redrawn a tile at a time

/** What the ending needs of a game's drawing: Relock's, and Q-Day's (src/lib/towers/draw.ts). */
export type FinaleView<L> = {
  C: { bg: string; ink: string; sec: string; p: string };
  size(): Pt; scale(): number; time(): number; ctx(): CanvasRenderingContext2D;
  /** The screen point at the top of a lock, where it leaves the board. */
  topOf(lock: L): Pt;
  shakeBy(n: number): void;
  paint(faces: Face[], x: number, y: number, s: number, opt?: { thin?: boolean }): void;
  atomGlyph(x: number, y: number, r: number, spin: number, alpha: number): void;
};

/** `locks` fly in, one brick each; `sim.end` is the seconds since the last of them was replaced. */
export function createFinale<L>(view: FinaleView<L>, sim: { end: number }, locks: L[], calm: () => boolean) {
  const C = view.C;
  let W = 0, H = 0, ls = 1, lx = 0, ly = 0;
  let storm: Storm[] = [], hits: { x: number; y: number; t: number; q: boolean }[] = [], echo: { t: number; g: number }[] = [];
  let nextA = 6.5, clicked = false, flash = 0, foot = 0, lift = 0;
  let bits: { c: HTMLCanvasElement; x: CanvasRenderingContext2D; x0: number; y0: number; w: number; h: number; nx: number; ny: number } | null = null;
  const outline = (() => { const h = L.field.hull, out: Pt[] = []; for (let i = 0; i < h.length; i += 2) out.push([h[i], h[i + 1]]); return out; })();
  const fieldPath = new Path2D(L.field.outline), foldPath = new Path2D(L.field.folds), creasePath = new Path2D(L.field.crease), keyPath = new Path2D(L.keyhole);
  /** The field's outline on screen, grown by g about its centre. */
  const field = (g = 1): Pt[] => outline.map(([x, y]) => [lx + x * ls * g, ly + (L.field.cy + (y - L.field.cy) * g) * ls]);
  // Where each lock goes: a 5 by 3 by 4 stack inside the padlock's body. The stack is always whole:
  // when the locks do not fill it, some send a second brick.
  const FULL = 60, all = locks.length ? Array.from({ length: Math.ceil(locks.length / FULL) * FULL }, (_, i) => locks[i % locks.length]) : [];
  const cubes = all.map((c, i) => {
    const [sx, sy] = view.topOf(c), q = i % FULL;
    return { sx, sy, d: 0.25 + rnd(0.55) + i * 0.006, x: ((q % 5) - 2) * 1.5, y: (((q / 5) | 0) % 3 - 1) * 1.2, z: ((q / 15) | 0) * 1.5 };
  }).sort((a, b) => a.x + a.y + a.z - b.x - b.y - b.z);
  const from = view.scale();

  function tile(i: number, j: number) {
    if (!bits) return;
    const X = i * BIT, Y = j * BIT;
    bits.x.clearRect(X, Y, BIT, BIT); bits.x.fillStyle = C.ink;
    for (let k = 0; k < 256; k++) if (Math.random() < 0.5) bits.x.fillRect(X + (k % 16) * 4, Y + (k >> 4) * 4, 2.4, 2.4);
  }
  /** Lay the ending out for the canvas as it is now (again after a resize or a change of theme). The mark
   *  and the result under it (`footPx` tall, its own padding included) are centred as one group, with as
   *  much room above the mark as below the result. Returns how far the result is to be lifted off the foot. */
  function layout(footPx = foot) {
    foot = footPx; [W, H] = view.size();
    const [, , vw] = L.vb, ys = outline.map((q) => q[1]), top = Math.min(...ys), fh = Math.max(...ys) - top;
    const PAD = 20, GAP = 16; // the result's own bottom padding, and the room added between it and the mark
    ls = Math.min((W - 24) / vw, (0.82 * (H - foot)) / fh);
    const m = Math.max(12, (H - fh * ls - GAP - foot + PAD) / 2);
    lift = Math.max(0, m - PAD);
    lx = W / 2; ly = m - top * ls;
    const p = field(), x0 = Math.min(...p.map((q) => q[0])), y0 = Math.min(...p.map((q) => q[1])), w = Math.max(...p.map((q) => q[0])) - x0, h = Math.max(...p.map((q) => q[1])) - y0;
    const d = Math.min(devicePixelRatio || 1, 2), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w * d)); c.height = Math.max(1, Math.round(h * d));
    const x = c.getContext('2d');
    if (!x) { bits = null; return lift; }
    x.scale(d, d); x.beginPath(); p.forEach((q, i) => (i ? x.lineTo(q[0] - x0, q[1] - y0) : x.moveTo(q[0] - x0, q[1] - y0))); x.clip();
    bits = { c, x, x0, y0, w, h, nx: Math.ceil(w / BIT), ny: Math.ceil(h / BIT) };
    for (let i = 0; i < bits.nx; i++) for (let j = 0; j < bits.ny; j++) tile(i, j);
    return lift;
  }
  layout(0);

  function step(dt: number) {
    const t = sim.end;
    if (t > 3.35 && !clicked) { clicked = true; flash = 1; view.shakeBy(11); for (let i = 0; i < 3; i++) echo.push({ t: -i * 0.13, g: 1.35 + i * 0.2 }); }
    flash = Math.max(0, flash - dt * 1.5);
    const cx = lx, cy = ly + L.field.cy * ls;
    if (t > nextA && document.visibilityState === 'visible') {
      const quant = Math.random() < 0.5, a = rnd(TAU), R = Math.hypot(W, H) * 0.56, v = rnd(240, 360);
      const x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R, tx = cx + rnd(-50, 50), ty = cy + rnd(-90, 90), d = Math.hypot(tx - x, ty - y), ux = (tx - x) / d, uy = (ty - y) / d;
      if (quant) storm.push({ q: true, x, y, vx: ux * v * 0.85, vy: uy * v * 0.85, s: rnd(40), hit: 0 });
      else { const n = 3 + ((rnd(4)) | 0); for (let i = 0; i < n; i++) { const p = i - (n - 1) / 2; storm.push({ q: false, x: x - uy * p * 13 - ux * Math.abs(p) * 15, y: y + ux * p * 13 - uy * Math.abs(p) * 15, vx: ux * v, vy: uy * v, s: 0, hit: 0 }); } }
      nextA = t + rnd(1.1, 2.6);
    }
    // The storm bounces off the field: a convex outline, so a point is inside when it is inside every edge.
    const p = field(), n = p.length;
    let area = 0; for (let i = 0; i < n; i++) { const a = p[i], b = p[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; }
    const sg = Math.sign(area) || 1;
    for (const o of storm) {
      o.x += o.vx * dt; o.y += o.vy * dt; o.s += dt;
      if (o.hit) { o.hit += dt; continue; }
      let inside = true, best = 1e9, nx = 0, ny = 0;
      for (let i = 0; i < n; i++) {
        const a = p[i], b = p[(i + 1) % n], ex = b[0] - a[0], ey = b[1] - a[1], l = Math.hypot(ex, ey) || 1;
        const k = ((ex * (o.y - a[1]) - ey * (o.x - a[0])) / l) * sg; // how far inside this edge
        if (k < (o.q ? -9 : -3)) { inside = false; break; }
        if (k < best) { best = k; nx = (ey / l) * sg; ny = (-ex / l) * sg; }
      }
      if (!inside) continue;
      const d = o.vx * nx + o.vy * ny;
      o.vx = (o.vx - 2 * d * nx) * 0.8 + rnd(-40, 40); o.vy = (o.vy - 2 * d * ny) * 0.8 + rnd(-40, 40); o.hit = 0.001;
      hits.push({ x: o.x, y: o.y, t: 0, q: o.q });
      if (bits && storm.length < 60) tile((rnd(bits.nx)) | 0, (rnd(bits.ny)) | 0);
      if (Math.random() < 0.25) echo.push({ t: 0, g: 1.16 });
    }
    storm = storm.filter((o) => o.hit < 0.8);
    for (const h of hits) h.t += dt / 0.5;
    hits = hits.filter((h) => h.t < 1);
    for (const e of echo) e.t += dt / 0.9;
    echo = echo.filter((e) => e.t < 1);
  }
  /** A tap: a pulse that throws the whole storm back. */
  function tap() {
    if (sim.end < 3.6) return;
    flash = 0.8; view.shakeBy(4);
    for (let i = 0; i < 4; i++) echo.push({ t: -i * 0.09, g: 1.5 + i * 0.4 });
    const cx = lx, cy = ly + L.field.cy * ls;
    for (const o of storm) { const d = Math.hypot(o.x - cx, o.y - cy) || 1; o.vx = ((o.x - cx) / d) * 620; o.vy = ((o.y - cy) / d) * 620; if (!o.hit) o.hit = 0.001; hits.push({ x: o.x, y: o.y, t: 0, q: o.q }); }
    if (bits) for (let i = 0; i < bits.nx; i++) for (let j = 0; j < bits.ny; j++) tile(i, j);
  }

  function draw() {
    const ctx = view.ctx(), t = sim.end, T = view.time(), fk = out3((t - 3.35) / 0.9);
    const stroke = (p: Path2D, w: number, col: string, g = 1, a = 1) => {
      ctx.save(); ctx.globalAlpha = a; ctx.translate(lx, ly + L.field.cy * ls * (1 - g)); ctx.scale(ls * g, ls * g);
      ctx.lineWidth = w / (ls * g); ctx.strokeStyle = col; ctx.lineJoin = 'round'; ctx.stroke(p); ctx.restore();
    };
    if (fk > 0) { // the field's far side, behind the padlock
      if (bits) { ctx.save(); ctx.globalAlpha = fk * (0.27 + (calm() ? 0 : 0.1 * Math.sin(T * 1.3)) + 0.3 * flash); ctx.drawImage(bits.c, bits.x0, bits.y0, bits.w, bits.h); ctx.restore(); }
      // Every line inside the mark (its folds too) is behind the padlock: only the outline comes in front.
      const g = mix(0.6, 1, back(fk));
      stroke(creasePath, 1, C.sec, g, fk * 0.7); stroke(foldPath, 1, C.sec, g, fk * 0.7);
    }
    const solid = clamp((t - 2.35) / 0.4);
    if (solid < 1) for (const c of cubes) {
      const k = inOut((t - c.d) / 1.3), [ex, ey] = iso(c.x, c.y, c.z);
      const x = mix(c.sx, lx + ex * ls, k), y = mix(c.sy, ly + ey * ls, k) - Math.sin(k * Math.PI) * H * 0.07;
      view.paint(brick, x, y, mix(from * 0.6, ls * 1.42, k), { thin: true });
    }
    if (solid > 0) {
      const s = ls * (1 + 0.035 * flash), y = ly + (1 - back(solid)) * 8;
      ctx.save(); ctx.globalAlpha = solid;
      view.paint(L.coreBody, lx, y, s);
      ctx.save(); ctx.translate(lx, y); ctx.scale(s, s); ctx.fillStyle = C.bg; ctx.fill(keyPath); ctx.globalAlpha = solid * (0.75 + 0.25 * flash); ctx.fillStyle = C.p; ctx.fill(keyPath); ctx.restore();
      const k = clamp((t - 2.75) / 0.6);
      if (k > 0) { ctx.globalAlpha = solid * Math.min(1, k * 3); view.paint(L.coreShackle, lx, y - (1 - k * k) * 2.6 * s, s); }
      ctx.restore();
    }
    if (fk > 0) { // the field's near side, in front
      const g = mix(0.6, 1, back(fk));
      stroke(fieldPath, 1.5, C.sec, g, fk);
      for (const e of echo) if (e.t > 0) stroke(fieldPath, 1.5, C.p, mix(1, e.g, out3(e.t)), (1 - e.t) * 0.75);
    }
    for (const o of storm) {
      const a = o.hit ? 1 - o.hit / 0.8 : Math.min(1, o.s * 4), v = Math.hypot(o.vx, o.vy) || 1, ux = o.vx / v, uy = o.vy / v;
      if (o.q) {
        if (!o.hit) { const w = 11 + 6 * Math.sin(o.s * 7); for (const f of [1, -1]) view.atomGlyph(o.x - uy * w * f, o.y + ux * w * f, 9.5, o.s * 6, a * (Math.sin(o.s * (f > 0 ? 24 : 31)) > -0.2 ? 1 : 0.25)); }
        else view.atomGlyph(o.x, o.y, 9.5, o.s * 6, a);
      } else {
        ctx.globalAlpha = Math.max(0, a); ctx.setLineDash([3, 3]); ctx.lineWidth = 1.2; ctx.strokeStyle = C.ink;
        ctx.beginPath(); ctx.moveTo(o.x - ux * 5, o.y - uy * 5); ctx.lineTo(o.x - ux * 26, o.y - uy * 26); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = C.ink; ctx.fillRect(o.x - 3, o.y - 3, 6, 6); ctx.globalAlpha = 1;
      }
    }
    for (const h of hits) {
      const r = 3 + 15 * out3(h.t);
      ctx.globalAlpha = 0.9 * (1 - h.t); ctx.lineWidth = 1.5; ctx.strokeStyle = C.p; ctx.beginPath();
      if (h.q) ctx.arc(h.x, h.y, r, 0, TAU); else ctx.rect(h.x - r * 0.8, h.y - r * 0.8, r * 1.6, r * 1.6);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  return { step, draw, tap, layout };
}
export type Finale = ReturnType<typeof createFinale>;
