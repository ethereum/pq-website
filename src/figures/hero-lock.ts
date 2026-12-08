// Home hero: a padlock that grows into a ring of particles, inside an Ethereum-shaped
// force field. Drawn with the isometric kit's camera, textures and line weights, but not an
// IsoFigure: its motion (particles that fly in and settle around it, threats that bounce off) is its
// own, in src/components/pqai/HeroLock.astro.
//   - The padlock: a traditional one (a body, a U-shaped shackle), its keyhole the Ethereum mark.
//     One drawing, shown first small (GROW0 of its size), thin and untextured. The particles settle
//     on the outline of the padlock at its full size (`targets`): a clean ring around the small one.
//     It then grows to fill that ring and takes the kit's full weight and textures.
//   - The field: the Ethereum mark in its condensed form (no gap between its two pieces), large,
//     around the padlock. The mark is an octahedron seen from this same camera, and the padlock sits
//     at its centre. Its far edges are painted behind the padlock and its near edges in front.
// There is no floor here: the drawing floats in the hero's field of particles (drawn by the component).
// Everything is built at build time, in screen units (the kit's world unit, projected).
import { iso, box, type Face, type Pt, type V3 } from '../lib/iso';

const r2 = (n: number) => Math.round(n * 100) / 100;
const path = (pts: Pt[], close = false) => 'M' + pts.map(([x, y]) => `${r2(x)} ${r2(y)}`).join('L') + (close ? 'Z' : '');
const P = (pts: V3[], close = false) => path(pts.map((p) => iso(...p)), close);
const scr = (pts: V3[]) => pts.map((p) => iso(...p));

/** The convex hull of screen points, in order. */
function hullPts(pts: Pt[]): Pt[] {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o: Pt, a: Pt, b: Pt) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list: Pt[]) => {
    const h: Pt[] = [];
    for (const q of list) { while (h.length >= 2 && cross(h[h.length - 2], h[h.length - 1], q) <= 1e-9) h.pop(); h.push(q); }
    return h.slice(0, -1);
  };
  return [...half(p), ...half([...p].reverse())];
}

// ---- The padlock ---------------------------------------------------------------------------------
type Lock = { w: number; d: number; h: number; r0: number; r1: number; t: number; legs: number };
// Body w (x) by d (y) by h (z), centred on the origin, standing on the floor. The shackle is an arch
// in the x-z plane: inner radius r0, outer r1, t deep (y), its legs `legs` tall above the body.
/** The padlock's size inside the field: 1 is its first drawing. */
const SCALE = 0.65;
const CORE: Lock = Object.fromEntries(Object.entries({ w: 7.84, d: 3.8, h: 6.3, r0: 1.85, r1: 2.86, t: 1, legs: 1.8 }).map(([k, v]) => [k, v * SCALE])) as Lock;
/** The keyhole's height. */
const KEY = 3.5 * SCALE;
/** The padlock's size at the start, against its full size. */
const GROW0 = 0.84;

const body = (l: Lock) => box(-l.w / 2, -l.d / 2, 0, l.w, l.d, l.h);
const bodyHull = (l: Lock) => {
  const out: V3[] = [];
  for (const x of [-l.w / 2, l.w / 2]) for (const y of [-l.d / 2, l.d / 2]) for (const z of [0, l.h]) out.push([x, y, z]);
  return hullPts(scr(out));
};

const arc = (r: number, y: number, cz: number, from: number, to: number, n = 24): V3[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = ((from + ((to - from) * i) / n) * Math.PI) / 180;
    return [r * Math.cos(a), y, cz + r * Math.sin(a)] as V3;
  });

/** The shackle as a solid seen from the kit's camera: the surfaces that face it, back to front.
 *  `lines` are its outline strokes as screen polylines (for the particles' targets). */
function shackle(l: Lock) {
  const y0 = -l.t / 2, y1 = l.t / 2, zb = l.h, cz = l.h + l.legs;
  const { r0, r1 } = l;
  // Inside the arch, the surface that faces the camera: the left leg's inner side and the arc from 180 to 135 degrees.
  const innerFront: V3[] = [[-r0, y1, zb], ...arc(r0, y1, cz, 180, 135, 8)];
  const innerBack: V3[] = [[-r0, y0, zb], ...arc(r0, y0, cz, 180, 135, 8)];
  // Outside, from the right leg's outer side round to 135 degrees: dotted where it faces right, plain on top.
  const sideFront: V3[] = [[r1, y1, zb], ...arc(r1, y1, cz, 0, 45, 8)];
  const sideBack: V3[] = [[r1, y0, zb], ...arc(r1, y0, cz, 0, 45, 8)];
  const topFront = arc(r1, y1, cz, 45, 135, 14);
  const topBack = arc(r1, y0, cz, 45, 135, 14);
  // The front face: the whole arch, as a band.
  const band: V3[] = [[-r1, y1, zb], ...arc(r1, y1, cz, 180, 0), [r1, y1, zb], [r0, y1, zb], ...arc(r0, y1, cz, 0, 180), [-r0, y1, zb]];
  const outerEdge: V3[] = [...sideBack, ...topBack.slice(1), topFront[topFront.length - 1]];
  const innerEdge: V3[] = [...innerBack, innerFront[innerFront.length - 1]];
  const faces: Face[] = [
    { k: 'right', cls: 'skin', d: P([...innerFront, ...[...innerBack].reverse()], true) },
    { k: 'right', cls: 'skin', d: P([...sideFront, ...[...sideBack].reverse()], true) },
    { k: 'top', cls: 'skin', d: P([...topFront, ...[...topBack].reverse()], true) },
    // Each surface's outline: its far edge, and where it meets the body's top.
    { k: 'line', d: P([innerFront[0], ...innerEdge]) },
    { k: 'sil', d: P([sideFront[0], ...outerEdge]) },
    { k: 'left', d: P(band, true) },
    { k: 'sil', d: P(band, true) },
  ];
  return { faces, lines: [scr(outerEdge), [...scr(band), iso(...band[0])]] };
}

// The Ethereum mark's outline (256 x 417): the upper piece, its fold lines, and the lower piece.
const ETH = {
  upper: [[128, 6], [6, 212], [128, 284], [250, 212]] as Pt[],
  ridge: [[128, 6], [128, 284]] as Pt[],
  crease: [[6, 212], [128, 156], [250, 212]] as Pt[],
  lower: [[6, 238], [128, 310], [250, 238], [128, 411]] as Pt[],
  keel: [[128, 310], [128, 411]] as Pt[],
};

/** The keyhole: the Ethereum mark on the body's front face, `size` tall, as two closed shapes. */
function keyhole(l: Lock, size = KEY): string {
  const y = l.d / 2, u = size / 417, z0 = (l.h - size) / 2;
  const on = (pts: Pt[]) => P(pts.map(([a, b]) => [(a - 128) * u, y, z0 + (417 - b) * u] as V3), true);
  return on(ETH.upper) + on(ETH.lower);
}

const coreShackle = shackle(CORE);

/** The padlock as a solid, for the runtime that turns it to face the pointer (HeroLock.astro):
 *  its sizes, and the keyhole's two pieces as world points on the body's front face. */
const solid = (() => {
  const size = KEY, y = CORE.d / 2, uu = size / 417, z0 = (CORE.h - size) / 2;
  const on = (pts: Pt[]) => pts.map(([a, b]) => [r2((a - 128) * uu), r2(y), r2(z0 + (417 - b) * uu)] as V3);
  return { ...CORE, key: [on(ETH.upper), on(ETH.lower)] };
})();

// ---- The field ------------------------------------------------------------------------------------
// The Ethereum mark in its condensed form: the lower piece closed up against the upper one, with no
// gap. That is an octahedron seen from this same camera, whose middle square has its corners at
// (+-FA, +-FA, Z0). `u` scales the mark so its width is that square's on screen, and its near corner
// (128, 284) lands on the square's near corner. Z0 is chosen so the padlock's middle sits at the
// middle of the whole shape: the padlock is inside both halves, clear of every face.
const FA = 5.5, Z0 = 2.62 - (1 - SCALE) * (6.3 + 1.8 + 2.86) / 2; // with the padlock smaller, its middle is lower: the field follows it
const u = (2 * Math.sqrt(3) * FA) / 244;
const GAP = 26; // the gap between the two pieces in the full mark, closed here
const mark = (pts: Pt[]): Pt[] => pts.map(([a, b]) => [(a - 128) * u, FA - Z0 + (b - 284) * u]);
const [TOP, LEFT, NEAR, RIGHT] = ETH.upper;
const BOTTOM: Pt = [128, 411 - GAP], FAR: Pt = ETH.crease[1];
const outline = mark([TOP, LEFT, BOTTOM, RIGHT]);
const field = {
  /** The outer outline: top, left, bottom, right. */
  outline: path(outline, true),
  /** The near edges that cross the padlock: the ridge down the front, and the middle square's two near sides. */
  folds: path(mark([TOP, NEAR, BOTTOM])) + path(mark([LEFT, NEAR, RIGHT])),
  /** The middle square's two far sides, behind the padlock. */
  crease: path(mark([LEFT, FAR, RIGHT])),
  /** What a threat bounces off. */
  hull: hullPts(outline).flat().map(r2),
  /** The centre the pulse grows from. */
  cy: r2((outline[0][1] + outline[2][1]) / 2),
};

// ---- The curves ------------------------------------------------------------------------------------
// The cryptography in use today, shown before the upgrade inside the mark: secp256k1, the elliptic
// curve behind Ethereum's account signatures, y^2 = x^3 + 7 over the reals, drawn large,
// CURVES times across the mark (once, as it stands). Each is drawn flat on the screen (not in the kit's
// camera), in its true proportions: its nose to the left and its two arms opening to the right,
// mirrored about the mark's centre line and running as far up and down as the mark does. One unit
// of the curve is CURVE_UNIT of the drawing's. Each curve's nose is CURVE_GAP to the right of the
// one before, the first at CURVE_FIRST; the drawing clips them all to the mark's outline.
const CURVES = 1, CURVE_UNIT = 2.6, CURVE_GAP = 4.4, CURVE_FIRST = -8;
const curves = (() => {
  const nose = -Math.cbrt(7); // where the curve meets its axis
  const reach = (field.cy - outline[0][1]) / CURVE_UNIT; // the arms' height, in the curve's units
  // Round the nose the points are stepped in y (x changes slowly there); along the arms, in x.
  const TURN = 1.5, xTurn = Math.cbrt(TURN * TURN - 7), xEnd = Math.cbrt(reach * reach - 7);
  const one = (x0: number) => {
    const at = (x: number, y: number): Pt => [x0 + (x - nose) * CURVE_UNIT, field.cy + y * CURVE_UNIT];
    const arm = (side: number): Pt[] => Array.from({ length: 60 }, (_, i) => { const x = xTurn + ((i + 1) / 60) * (xEnd - xTurn); return at(x, side * Math.sqrt(x ** 3 + 7)); });
    const round: Pt[] = Array.from({ length: 25 }, (_, i) => { const y = -TURN + (i / 24) * 2 * TURN; return at(Math.cbrt(y * y - 7), y); });
    return path([...arm(-1).reverse(), ...round, ...arm(1)]);
  };
  return Array.from({ length: CURVES }, (_, i) => one(CURVE_FIRST + i * CURVE_GAP)).join('');
})();

// ---- The frame -------------------------------------------------------------------------------------
const all = outline;
const PAD = 2.2;
const x1 = Math.max(...all.map((p) => p[0])), y0 = Math.min(...all.map((p) => p[1])), y1 = Math.max(...all.map((p) => p[1]));
const vb = [-(x1 + PAD), y0 - PAD, 2 * (x1 + PAD), y1 - y0 + 2 * PAD];
/** The drawing's nominal width in CSS px: textures are sized for it. */
const WIDTH = 400;
const k = vb[2] / WIDTH; // screen units per CSS px

/** Points `n` apart by arc length along screen polylines: where the particles land. */
function sample(lines: Pt[][], n: number): number[] {
  const segs = lines.flatMap((l) => l.slice(1).map((b, i) => [l[i], b] as [Pt, Pt]));
  const len = (s: [Pt, Pt]) => Math.hypot(s[1][0] - s[0][0], s[1][1] - s[0][1]);
  const total = segs.reduce((a, s) => a + len(s), 0);
  const out: number[] = [];
  let acc = 0, i = 0;
  for (let j = 0; j < n; j++) {
    const at = ((j + 0.5) * total) / n;
    while (i < segs.length - 1 && acc + len(segs[i]) < at) acc += len(segs[i++]);
    const s = segs[i], t = (at - acc) / (len(s) || 1);
    out.push(r2(s[0][0] + (s[1][0] - s[0][0]) * t), r2(s[0][1] + (s[1][1] - s[0][1]) * t));
  }
  return out;
}
/** The padlock's two outlines, the body's and the shackle's (each convex). A threat bounces off
 *  these before the field is up: two shapes, so it is not turned back by the empty corner between them. */
const hulls = [bodyHull(CORE), hullPts(coreShackle.lines.flat())];
const lockHulls = hulls.map((h) => h.flat().map(r2));
/** Inside a convex outline? */
const inside = (poly: Pt[], [x, y]: Pt) => {
  let sign = 0;
  for (let i = 0; i < poly.length; i++) {
    const [x0, y0] = poly[i], [x1, y1] = poly[(i + 1) % poly.length];
    const side = Math.sign((x - x0) * (y1 - y0) - (y - y0) * (x1 - x0));
    if (side !== 0) { if (sign === 0) sign = side; else if (side !== sign) return false; }
  }
  return true;
};
// Where the particles land: evenly along the padlock's outer outline at full size. That is each of
// the two outlines, less whatever of it lies inside the other.
const ring = (h: Pt[], other: Pt[], n: number) => {
  const flat = sample([[...h, h[0]]], n);
  const out: number[] = [];
  for (let i = 0; i < flat.length; i += 2) if (!inside(other, [flat[i], flat[i + 1]])) out.push(flat[i], flat[i + 1]);
  return out;
};
const targets = [...ring(hulls[0], hulls[1], 104), ...ring(hulls[1], hulls[0], 70)];

// The field's shape against the frame's height, for laying text out along its edges (the homepage's
// hero): its half width, the height of its upper and lower halves (above and below its
// left and right corners), and how far those corners sit below the frame's middle.
const shape = {
  halfWidth: outline[3][0] / vb[3],
  upper: (outline[1][1] - outline[0][1]) / vb[3],
  lower: (outline[2][1] - outline[1][1]) / vb[3],
  corners: (outline[1][1] - (vb[1] + vb[3] / 2)) / vb[3],
};

export const heroLock = {
  title: 'A padlock inside an Ethereum-shaped force field',
  desc: 'A small traditional padlock, drawn in thin lines, with the Ethereum mark as its keyhole. Two kinds of threat come in from every side, strike it and glance off. Particles then drift in and settle in a ring around it, and the padlock grows to fill the ring, taking on full weight and texture. Around the small padlock is a faint outline of the Ethereum mark, crossed by one large elliptic curve, the kind Ethereum signatures use today; the curve breaks into dots and fades as the upgrade arrives. A force field in the shape of the Ethereum mark then rises around it, with the padlock at its centre, and pulses slowly, sending out ripples. Threats keep arriving, and now glance off the field before they reach the padlock. The threats are of two kinds: quantum ones are small atoms, a dot with two crossed orbits, and AI ones come in small squads of squares.',
  viewBox: vb.map(r2).join(' '),
  vb, k, width: WIDTH, ratio: Math.round((vb[2] / vb[3]) * 10000) / 10000,
  coreBody: body(CORE), keyhole: keyhole(CORE), coreShackle: coreShackle.faces,
  field, curves, shape, targets, lockHulls, grow0: GROW0, solid,
};
