// The calendar's illustrations: one drawing per call series, shown on a block that has its day to
// itself (src/pages/calendar.astro). Each is built from the isometric kit (src/lib/iso.ts) and drawn
// by its rules, as the reader group icons are (src/lib/group-icons.ts): one 30-degree camera, light
// from the top left; top faces --bg, left faces a vertical hatch and right faces a dot grid at a 4px
// pitch in --text-secondary; silhouettes 1.25px and inner edges 1px in --text; detail 0.75px in
// --text-secondary; solid parts in the ink.
// Each drawing is scaled to fit a 160 x 90 frame (the block's width, nine sixteenths as tall) with
// its geometry, not its viewBox, so the pattern pitch and the line weights are the same on all.
// The days the calendar marks (Christmas Day, New Year's Eve) have a drawing of their own, taller, and
// those have parts that move.
// They are decorative: the item's name is the text beside them.
import { box, disc, face, hull, iso, line, sil, type Face, type FaceKind, type Pt, type V3 } from './iso';

const TAU = Math.PI * 2;
/** Points of a circle (or an arc of one) standing in the x-z plane at depth y. */
const circ = (cx: number, y: number, cz: number, r: number, from = 0, to = TAU, n = 28): V3[] =>
  Array.from({ length: n + 1 }, (_, i) => { const a = from + ((to - from) * i) / n; return [cx + r * Math.cos(a), y, cz + r * Math.sin(a)] as V3; });
/** A cylinder lying along y, from y0 (far) to y1 (near): its side, its outline, then its near end. */
function cylY(cx: number, cz: number, r: number, y0: number, y1: number, cap: FaceKind = 'top'): Face[] {
  const w = [...circ(cx, y0, cz, r), ...circ(cx, y1, cz, r)];
  return [{ k: 'right', d: hull(w.map((p) => iso(...p))) }, face(cap, circ(cx, y1, cz, r)), sil(w)];
}
const lerp = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const seg = (k: FaceKind, ...pts: V3[]): Face => ({ k, d: pts.slice(1).map((p, i) => line(pts[i], p)).join('') });

/** Points of a circle (or an arc of one) lying flat at height z. */
const flat = (cx: number, cy: number, z: number, r: number, from = 0, to = TAU, n = 24): V3[] =>
  Array.from({ length: n + 1 }, (_, i) => { const a = from + ((to - from) * i) / n; return [cx + r * Math.cos(a), cy + r * Math.sin(a), z] as V3; });

/** ACDE: an engine block with its pistons drawn up out of it. A crankcase and the block above it,
 *  four bores through the deck in a line, and over each bore its piston (a short can with its ring
 *  grooves) on its rod: the outer pair high and the inner pair low, as an inline four runs. A pulley
 *  on the end of the crankshaft. */
function engine(): Face[] {
  const r = 0.56, pitch = 1.38, m = 0.3, w = 2 * m + 3 * pitch + 2 * r, d = 1.75, ch = 0.75, bh = 1.7, top = ch + bh, cy = d / 2, ph = 0.62;
  const f: Face[] = [
    ...box(-0.14, -0.14, 0, w + 0.28, d + 0.28, ch),
    ...box(0, 0, ch, w, d, bh),
    seg('detail', [0.3, d, ch + bh * 0.5], [w - 0.3, d, ch + bh * 0.5]),
    face('top', circX(w + 0.14, cy, ch * 0.5, 0.27)), face('solid', circX(w + 0.14, cy, ch * 0.5, 0.08, 0, TAU, 8)),
  ];
  [1.15, 0.4, 0.4, 1.15].forEach((lift, i) => {
    const cx = m + r + i * pitch, zb = top + lift;
    f.push(face('left', flat(cx, cy, top, r)));
    f.push(seg('line', [cx - 0.12, cy, top], [cx - 0.12, cy, zb]), seg('line', [cx + 0.12, cy, top], [cx + 0.12, cy, zb]));
    f.push(...disc(cx, cy, zb, r - 0.05, ph));
    for (const g of [0.14, 0.26]) f.push(seg('detail', ...flat(cx, cy, zb + ph - g, r - 0.05, -Math.PI / 4, (3 * Math.PI) / 4, 14)));
  });
  return f;
}

/** ACDC: a metronome. A tapered case on a foot; on its face the scale, the rod swung to one side
 *  with its weight, and the rod's other position dashed. */
function metronome(): Face[] {
  const w = 2.9, d = 1.6, b = 0.3, T = 4.1, i = 1, iy = 0.5;
  const lo: V3[] = [[0, 0, b], [w, 0, b], [w, d, b], [0, d, b]], hi: V3[] = [[i, iy, T], [w - i, iy, T], [w - i, d - iy, T], [i, d - iy, T]];
  /** A point on the case's left face: u across it, v up it. */
  const L = (u: number, v: number) => lerp([u * w, d, b], [i + u * (w - 2 * i), d - iy, T], v);
  const pivot = L(0.5, 0.14), tip = lerp(pivot, L(0.82, 0.92), 1.25), ghost = lerp(pivot, L(0.18, 0.92), 1.25);
  const at = (t: number, du: number): V3 => { const p = lerp(pivot, tip, t); return [p[0] + du, p[1], p[2]]; };
  return [
    ...box(-0.25, -0.25, 0, w + 0.5, d + 0.5, b),
    face('left', [lo[3], lo[2], hi[2], hi[3]]), face('right', [lo[1], lo[2], hi[2], hi[1]]), face('top', hi), sil([...lo, ...hi]),
    face('top', [L(0.16, 0.07), L(0.84, 0.07), L(0.84, 0.93), L(0.16, 0.93)]),
    ...[0.28, 0.4, 0.52, 0.64, 0.76].map((v) => seg('detail', L(0.4, v), L(0.6, v))),
    seg('dash', pivot, ghost),
    seg('shackle', pivot, tip),
    face('solid', [at(0.46, -0.3), at(0.46, 0.3), at(0.68, 0.3), at(0.68, -0.3)]),
    face('solid', circ(pivot[0], pivot[1], pivot[2], 0.14, 0, TAU, 10)),
  ];
}

/** The crash-test mark: a circle in quarters, two of them filled. */
const quartered = (cx: number, y: number, cz: number, r: number): Face[] => [
  face('ring', circ(cx, y, cz, r)),
  face('solid', [[cx, y, cz], ...circ(cx, y, cz, r, 0, Math.PI / 2, 8)]),
  face('solid', [[cx, y, cz], ...circ(cx, y, cz, r, Math.PI, Math.PI * 1.5, 8)]),
];

/** Points of a circle (or an arc of one) standing in the y-z plane at x: the side the dummy shows. */
const circX = (x: number, cy: number, cz: number, r: number, from = 0, to = TAU, n = 20): V3[] =>
  Array.from({ length: n + 1 }, (_, i) => { const a = from + ((to - from) * i) / n; return [x, cy + r * Math.cos(a), cz + r * Math.sin(a)] as V3; });
/** The same mark on a side face. */
const quarteredX = (x: number, cy: number, cz: number, r: number): Face[] => [
  face('ring', circX(x, cy, cz, r)),
  face('solid', [[x, cy, cz], ...circX(x, cy, cz, r, 0, Math.PI / 2, 6)]),
  face('solid', [[x, cy, cz], ...circX(x, cy, cz, r, Math.PI, Math.PI * 1.5, 6)]),
];

/** ACDT: a crash-test dummy on its own, sat on the floor with its legs out and its arms forward.
 *  It is jointed at the neck, the waist, the elbows, the knees and the ankles, and carries the
 *  quartered mark on its chest, its head and its knee. */
function dummy(): Face[] {
  const arm = (x: number): Face[] => [
    ...box(x, 0.2, 1.3, 0.36, 0.46, 0.84),
    ...box(x + 0.03, 0.7, 1.3, 0.3, 1.0, 0.3),
    ...box(x + 0.01, 1.74, 1.24, 0.34, 0.36, 0.4),
  ];
  const leg = (x: number): Face[] => [
    ...box(x, 0.95, 0, 0.54, 1.5, 0.54),
    ...box(x + 0.05, 2.53, 0.03, 0.44, 1.4, 0.44),
    ...box(x + 0.03, 4, 0, 0.48, 0.32, 0.86),
  ];
  return [
    ...arm(-0.4),
    ...box(0, 0, 0, 1.4, 0.9, 0.56),
    ...box(0.16, 0.1, 0.56, 1.08, 0.68, 0.34),
    ...box(0, 0, 0.9, 1.4, 0.88, 1.24),
    ...quartered(0.7, 0.88, 1.52, 0.38),
    seg('detail', [0.2, 0.88, 1.02], [1.2, 0.88, 1.02]),
    ...leg(0.08), ...leg(0.78),
    ...quarteredX(1.32, 2.49, 0.27, 0.2),
    ...arm(1.44),
    face('ring', circX(1.8, 0.43, 1.92, 0.13)),
    ...box(0.5, 0.26, 2.14, 0.4, 0.36, 0.2),
    ...box(0.26, 0, 2.34, 0.88, 0.92, 0.9),
    ...quarteredX(1.14, 0.46, 2.8, 0.27),
    seg('detail', [0.42, 0.92, 2.62], [0.98, 0.92, 2.62]),
  ];
}

/** PQTS: a wax seal with the Ethereum mark pressed into it, and beside it the die that made it. */
function seal(): Face[] {
  const h = 0.26, k = 2.1 / 417, q2 = Math.SQRT1_2, dx = 2.3, dy = -2.3;
  // The mark lies flat on the wax, upright to the viewer (the outline of ethMark in src/lib/iso.ts).
  const shapes: Pt[][] = [
    [[128, 6], [6, 212], [128, 284], [250, 212], [128, 6]],
    [[128, 6], [128, 284]],
    [[6, 212], [128, 156], [250, 212]],
    [[6, 238], [128, 310], [250, 238], [128, 411], [6, 238]],
    [[128, 310], [128, 411]],
  ];
  const lay = ([u, v]: Pt): V3 => { const a = (u - 128) * k * q2, b = (208 - v) * k * q2; return [a - b, -a - b, h]; };
  return [
    ...disc(0, 0, 0, 1.6, h),
    face('ring', flat(0, 0, h, 1.28)),
    ...shapes.map((sh) => seg('line', ...sh.map(lay))),
    ...disc(dx, dy, 0, 1.12, 0.5), ...disc(dx, dy, 0.5, 0.44, 1.25), ...disc(dx, dy, 1.75, 0.66, 0.42),
  ];
}

/** PQ Interop: a rope laid on the floor in a horseshoe. Three strands, each its own texture, twisted
 *  round one another along it; both ends are unlaid. */
function rope(): Face[] {
  const R = 2.2, L = 1.5, r = 0.34, step = 0.3, lean = 0.5, len = 2 * L + Math.PI * R, q2 = Math.SQRT1_2;
  const kinds: FaceKind[] = ['left', 'right', 'top'];
  /** The floor, as the viewer sees it: p to the right, q away. */
  const lay = (p: number, q: number): V3 => [(p - q) * q2, (-p - q) * q2, 0];
  /** The rope's centre line: down the left leg, round the bend, up the right leg. */
  const mid = (s: number): [number, number] => {
    if (s < L) return [-R, L - s];
    if (s > L + Math.PI * R) return [R, s - L - Math.PI * R];
    const a = Math.PI + (s - L) / R;
    return [R * Math.cos(a), R * Math.sin(a)];
  };
  // A point on the rope's edge: `side` is 1 for the outer edge, -1 for the inner.
  const edge = (s: number, side: number): V3 => {
    const c = Math.min(len - 0.01, Math.max(0, s));
    const [p, q] = mid(c), [p2, q2b] = mid(c + 0.01);
    const l = Math.hypot(p2 - p, q2b - q);
    return lay(p + (side * r * (q2b - q)) / l, q - (side * r * (p2 - p)) / l);
  };
  const f: Face[] = [];
  // Unlaid ends first, under the rope.
  for (const p of [-R, R]) for (const dp of [-0.4, 0, 0.4]) f.push(seg('line', lay(p + dp * 0.6, L), lay(p + dp * 1.5, L + 0.95)));
  // The lay: slanted strands, one after the other, in the three textures.
  let i = 0;
  for (let s = -lean; s < len; s += step, i++) {
    const pts = [edge(s, -1), edge(s + step, -1), edge(s + step + lean, 1), edge(s + lean, 1)];
    f.push(face(kinds[i % 3], pts), sil(pts));
  }
  return f;
}

/** PQ-CL: a tear-off pad. A thick stack of pages under an inked binding strip, a perforation below
 *  it, the top page's near corner curling up, and beside the pad the page just torn off, its top
 *  edge ragged. */
function pad(): Face[] {
  const w = 3, d = 3.8, h = 0.9, bind = 0.6, c = 1.15;
  const f: Face[] = [...box(0, 0, 0, w, d, h)];
  for (let z = 0.18; z < h - 0.05; z += 0.18) f.push(seg('detail', [0, d, z], [w, d, z]), seg('detail', [w, 0, z], [w, d, z]));
  f.push(seg('dash', [0, bind + 0.25, h], [w, bind + 0.25, h]));
  f.push(seg('detail', [0.4, 1.5, h], [2.6, 1.5, h]), seg('detail', [0.4, 2.05, h], [2.1, 2.05, h]), seg('detail', [0.4, 2.6, h], [1.5, 2.6, h]));
  f.push(...box(0, 0, h, w, bind, 0.14), face('solid', [[0, 0, h + 0.14], [w, 0, h + 0.14], [w, bind, h + 0.14], [0, bind, h + 0.14]]));
  // The near corner of the top page, curling up off the one beneath it.
  f.push(face('left', [[w - c, d, h], [w, d - c, h], [w - c * 0.8, d - c * 0.8, h + 0.4]]));
  // The page just torn off, lying beside the pad at a slight turn.
  const pw = 2.8, pd = 3, cx = 5.3, cy = -0.4, t = 0.22, cos = Math.cos(t), sin = Math.sin(t);
  const at = (u: number, v: number): V3 => { const a = u - pw / 2, b2 = v - pd / 2; return [cx + a * cos - b2 * sin, cy + a * sin + b2 * cos, 0]; };
  const teeth = 9, torn = Array.from({ length: teeth * 2 + 1 }, (_, i) => at((pw * i) / (teeth * 2), i % 2 ? 0.14 : 0));
  f.push(face('top', [...torn, at(pw, pd), at(0, pd)]), sil([...torn, at(pw, pd), at(0, pd)]));
  f.push(seg('detail', at(0.4, 0.9), at(2.4, 0.9)), seg('detail', at(0.4, 1.45), at(1.9, 1.45)), seg('detail', at(0.4, 2), at(1.3, 2)));
  return f;
}

/** PQ-EL: a padlock with a removable core. The body and its shackle keep their place; the core is
 *  drawn out of the front. */
function lockCore(): Face[] {
  const w = 3.4, d = 1.9, h = 2.5, cx = w / 2, cz = 1.2, sr = 1, legs = 0.95;
  const arch: V3[] = [[cx - sr, d / 2, h], ...circ(cx, d / 2, h + legs, sr, Math.PI, 0, 16), [cx + sr, d / 2, h]];
  return [
    ...box(0, 0, 0, w, d, h),
    face('solid', flat(cx - sr, d / 2, h, 0.2, 0, TAU, 10)), face('solid', flat(cx + sr, d / 2, h, 0.2, 0, TAU, 10)),
    seg('shackle', ...arch),
    face('solid', circ(cx, d, cz, 0.6)),
    seg('dash', [cx, d, cz], [cx, d + 1.1, cz]),
    ...cylY(cx, cz, 0.52, d + 1.1, d + 2.7),
    face('solid', circ(cx, d + 2.7, cz + 0.13, 0.13, 0, TAU, 10)),
    seg('line', [cx, d + 2.7, cz + 0.05], [cx, d + 2.7, cz - 0.28]),
  ];
}

/** PQAI community call: a tin-can telephone. Two ribbed cans lying on the floor and the string
 *  slack between them: the far can shows its base and the knot, the near can its open mouth. */
function telephone(): Face[] {
  const r = 0.8, x2 = 1.9, y0 = -2.6, y1 = 2.6, canLen = 1.5;
  const ribs = (cx: number, from: number): Face[] => [0.3, 0.75, 1.2].map((o) => seg('detail', ...circ(cx, from + o, r, r, -Math.PI * 0.3, Math.PI * 0.55, 12)));
  const string: V3[] = Array.from({ length: 41 }, (_, i) => {
    const t = i / 40;
    return [x2 * t + 1.1 * Math.sin(TAU * t), y0 + (y1 - y0) * t, r * Math.cos(Math.PI * t) ** 2] as V3;
  });
  return [
    ...cylY(0, r, r, y0 - canLen, y0), ...ribs(0, y0 - canLen),
    face('solid', circ(0, y0, r, 0.1, 0, TAU, 8)),
    seg('line', ...string),
    ...cylY(x2, r, r, y1, y1 + canLen, 'left'), ...ribs(x2, y1),
    face('ring', circ(x2, y1 + canLen, r, r * 0.82)),
  ];
}

const K30 = 1 / (2 * Math.cos(Math.PI / 6));
/** A point `sx` to the right of c and `sy` above it as the viewer sees it: for a shape that faces the viewer. */
const scr = (c: V3, sx: number, sy: number): V3 => [c[0] + sx * K30, c[1] - sx * K30, c[2] + sy];
/** A circle facing the viewer. */
const round = (c: V3, r: number, n = 14): V3[] => Array.from({ length: n + 1 }, (_, i) => scr(c, r * Math.cos((TAU * i) / n), r * Math.sin((TAU * i) / n)));
/** Several strokes or shapes as one face, so that they move as one. */
const many = (k: FaceKind, cls: string | undefined, parts: Face[]): Face => ({ k, cls, d: parts.map((x) => x.d).join('') });

/** A face with the point it grows from (a firework's centre), as the viewer sees it. */
type Part = Face & { o?: Pt; /** When in its loop it starts, and how long the loop is, in seconds. */ at?: number; loop?: number };

/** Christmas Day: a fir in a pot. Four tiers of branches, each a steep cone with a ragged skirt, a
 *  garland of tinsel down each, baubles hung on them, a star on top with its rays, three wrapped
 *  gifts at its foot and snow coming down round it. The classes are what moves
 *  (CAL_ART_CSS): the baubles light in turn, the star's rays pulse, the snow falls. */
function tree(): Face[] {
  const tiers = [{ z: 1.9, r: 2.05, h: 2.7 }, { z: 3.55, r: 1.7, h: 2.5 }, { z: 5.05, r: 1.32, h: 2.3 }, { z: 6.4, r: 0.95, h: 2.15 }];
  /** A point on a tier: `a` round it (45 degrees is its front), `t` of the way up it. */
  const on = (i: number, a: number, t: number): V3 => { const { z, r, h } = tiers[i]; return [r * (1 - t) * Math.cos(a), r * (1 - t) * Math.sin(a), z + h * t]; };
  const f: Face[] = [...disc(0, 0, 0, 0.8, 0.9), seg('detail', ...flat(0, 0, 0.62, 0.8, -Math.PI / 4, (3 * Math.PI) / 4, 14)), ...disc(0, 0, 0.9, 0.26, 1.2)];
  const hang: [number, number, number][][] = [
    [[0.1, 0.2, 0], [0.95, 0.16, 1], [1.7, 0.22, 2], [0.5, 0.5, 1]],
    [[-0.1, 0.18, 1], [0.85, 0.16, 2], [1.75, 0.2, 0]],
    [[0.2, 0.18, 2], [1.4, 0.18, 0], [0.8, 0.48, 1]],
    [[0.3, 0.2, 0], [1.3, 0.2, 1]],
  ];
  tiers.forEach((tr, i) => {
    // The skirt: the half of the rim the viewer sees, its branch tips out and down, the gaps in and up.
    const tips = 5 + (tiers.length - i), n = tips * 2;
    const rim = (from: number, to: number): V3[] => Array.from({ length: to - from + 1 }, (_, k) => {
      const j = from + k, a = (3 * Math.PI) / 4 - (Math.PI * j) / n, tip = j % 2 === 0;
      return [tr.r * (tip ? 1 : 0.8) * Math.cos(a), tr.r * (tip ? 1 : 0.8) * Math.sin(a), tr.z + (tip ? -0.16 : 0.1)] as V3;
    });
    const apex: V3 = [0, 0, tr.z + tr.h];
    f.push(face('left', [apex, ...rim(0, n / 2)]), face('right', [apex, ...rim(n / 2, n)]), face('sil', [apex, ...rim(0, n)]));
    // The tinsel: down and round the tier's front, its fringe a zigzag.
    const m = 22;
    f.push({ ...face('line', Array.from({ length: m + 1 }, (_, j) => on(i, -0.5 + (2.6 * j) / m, 0.56 - (0.26 * j) / m + (j % 2 ? 0.03 : -0.03)))) });
    for (const [a, t, lit] of hang[i]) {
      const p = on(i, a, t), c: V3 = [p[0], p[1], p[2] - 0.28];
      f.push(seg('detail', p, c), { ...face('ring', round(c, 0.18)), cls: `ca-bauble ca-b${lit}` });
    }
  });
  const top: V3 = [0, 0, 9.15];
  f.push(many('detail', 'ca-rays', [0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const a = (TAU * i) / 8 + TAU / 16, c = Math.cos(a), s = Math.sin(a); return seg('detail', scr(top, 0.8 * c, 0.8 * s), scr(top, 1.08 * c, 1.08 * s)); })));
  f.push({ ...face('ring', Array.from({ length: 11 }, (_, i) => { const a = Math.PI / 2 + (Math.PI * i) / 5, r = i % 2 ? 0.26 : 0.64; return scr(top, r * Math.cos(a), r * Math.sin(a)); })), cls: 'ca-star' });
  // The gifts, in front of the pot: each tied with a ribbon both ways and a bow.
  const gift = (x: number, y: number, w: number, d: number, h: number): Face[] => {
    const mx = x + w / 2, my = y + d / 2, t = h, c: V3 = [mx, my, t];
    return [
      ...box(x, y, 0, w, d, h),
      seg('line', [mx, y, t], [mx, y + d, t], [mx, y + d, 0]), seg('line', [x, my, t], [x + w, my, t], [x + w, my, 0]),
      face('ring', round(scr(c, -0.3, 0.22), 0.26, 12)), face('ring', round(scr(c, 0.3, 0.22), 0.26, 12)), face('solid', round(c, 0.1, 8)),
    ];
  };
  f.push(...gift(-2.7, 0.7, 1.5, 1.5, 1.25), ...gift(1.1, -2.5, 1.3, 1.6, 0.95), ...gift(-0.5, 1.4, 1.7, 1.3, 0.75));
  // The snow: flakes (six arms) and specks in the air either side of the tree, each on one of four falls.
  const air: [number, number][] = [[-2.5, 9.6], [2.3, 9.9], [-3.3, 7.9], [3.1, 8.2], [-2.2, 6.6], [2.7, 6.3], [-3.6, 5.2], [3.6, 4.6], [-1.6, 8.4], [1.7, 7.6], [-3.9, 3.4], [3.9, 2.9]];
  air.forEach(([sx, sy], i) => {
    const c = scr([0, 0, 0], sx, sy);
    f.push(i % 3 === 2
      ? { ...face('solid', round(c, 0.06, 6)), cls: `ca-snow ca-sn${i % 4}` }
      : many('detail', `ca-snow ca-sn${i % 4}`, [0, 1, 2].map((k) => { const a = (Math.PI * k) / 3 + Math.PI / 6, r = 0.2; return seg('detail', scr(c, -r * Math.cos(a), -r * Math.sin(a)), scr(c, r * Math.cos(a), r * Math.sin(a))); })));
  });
  return f;
}

/** New Year's Eve: fireworks. Eight shells, of five kinds of burst: long rays with a spark at each
 *  tip, a willow whose arms droop, a ring of sparks, a small crackle, and two rings of dashes. Each
 *  has the trail it rose on. The classes are what moves: a trail runs up from the foot of the
 *  drawing and is used up as its burst opens, then the burst fades. */
function fireworks(): Part[] {
  const f: Part[] = [];
  const at = (sx: number, sy: number) => scr([0, 0, 0], sx, sy);
  const pt = (c: V3, r: number, a: number, drop = 0) => scr(c, r * Math.cos(a), r * Math.sin(a) - drop);
  const ray = (c: V3, a: number, r0: number, r1: number, k: FaceKind) => seg(k, pt(c, r0, a), pt(c, r1, a));
  const dots = (c: V3, r: number, n: number, size: number, k: FaceKind, off = 0) => Array.from({ length: n }, (_, j) => face(k, round(pt(c, r, (TAU * (j + off)) / n), size, 6)));
  const kinds: ((c: V3, r: number) => Face[])[] = [
    // Long rays, short ones between them, a spark at each tip.
    (c, r) => [
      many('detail', '', Array.from({ length: 16 }, (_, j) => ray(c, (TAU * (j + 0.5)) / 16, r * 0.46, r * 0.72, 'detail'))),
      many('line', '', Array.from({ length: 16 }, (_, j) => ray(c, (TAU * j) / 16, r * 0.3, r * 0.9, 'line'))),
      many('solid', '', dots(c, r, 16, 0.075, 'solid')),
    ],
    // A willow: arms thrown up and out that droop as they go, a spark where each ends.
    (c, r) => {
      const arm = (a: number, t: number) => pt(c, r * t, a, r * 0.75 * t * t);
      const as = Array.from({ length: 11 }, (_, j) => Math.PI * (-0.12 + (1.24 * j) / 10));
      return [
        many('line', '', as.map((a) => seg('line', ...Array.from({ length: 9 }, (_, k) => arm(a, 0.2 + (0.8 * k) / 8))))),
        many('solid', '', as.map((a) => face('solid', round(arm(a, 1.06), 0.07, 6)))),
      ];
    },
    // A ring of sparks round a ring of smaller, open ones.
    (c, r) => [many('solid', '', dots(c, r, 14, 0.09, 'solid')), many('ring', '', dots(c, r * 0.58, 8, 0.09, 'ring', 0.5)), many('detail', '', [0, 1].map((k) => ray(c, (Math.PI * k) / 2, -r * 0.16, r * 0.16, 'detail')))],
    // A crackle: a few rays, long and short, and small crosses thrown past them.
    (c, r) => [
      many('line', '', Array.from({ length: 8 }, (_, j) => ray(c, (TAU * j) / 8, r * 0.25, r * (j % 2 ? 0.6 : 0.95), 'line'))),
      many('detail', '', Array.from({ length: 4 }, (_, j) => { const p = pt(c, r * 1.25, (TAU * j) / 4 + TAU / 8); return [seg('detail', scr(p, -0.13, 0), scr(p, 0.13, 0)), seg('detail', scr(p, 0, -0.13), scr(p, 0, 0.13))]; }).flat()),
    ],
    // Two rings of dashes, the outer one between the inner one's.
    (c, r) => [
      many('line', '', Array.from({ length: 12 }, (_, j) => ray(c, (TAU * j) / 12, r * 0.5, r * 0.72, 'line'))),
      many('detail', '', Array.from({ length: 12 }, (_, j) => ray(c, (TAU * (j + 0.5)) / 12, r * 0.86, r * 1.08, 'detail'))),
    ],
  ];
  // Each shell: its burst, where it bursts, how big, where along the foot its trail starts, when it
  // goes up and how long before it goes again. They go in ones and twos, not in step, and no two
  // loops are the same length, so the order drifts and the show does not repeat.
  const shells: { kind: number; c: V3; r: number; from: number; at: number; loop: number }[] = [
    { kind: 0, c: at(-1.6, 7.2), r: 2.2, from: -0.5, at: 0, loop: 5.2 },
    { kind: 3, c: at(0.6, 5.5), r: 0.5, from: 0.5, at: 0.3, loop: 4.4 },
    { kind: 1, c: at(2.2, 8.7), r: 1.75, from: 1.0, at: 0.9, loop: 5.6 },
    { kind: 2, c: at(-3.1, 10.3), r: 0.7, from: -2.3, at: 1.5, loop: 4.8 },
    { kind: 2, c: at(2.1, 4.5), r: 1.15, from: 1.9, at: 1.8, loop: 5 },
    { kind: 0, c: at(-0.3, 2.7), r: 0.9, from: -0.9, at: 2.7, loop: 4.6 },
    { kind: 3, c: at(-2.7, 3.7), r: 0.8, from: -1.7, at: 3.1, loop: 5.4 },
    { kind: 4, c: at(-0.7, 10.5), r: 0.95, from: 0.2, at: 3.9, loop: 5 },
  ];
  for (const { kind, c, r, from, at: start, loop } of shells) {
    const o = iso(...c), foot = at(from, 0), bow = scr(lerp(foot, c, 0.55), from < scr(c, 0, 0)[0] ? 0.5 : -0.5, 0);
    // One unbroken line, so that a stretch of it can run its length.
    f.push({ ...face('line', Array.from({ length: 17 }, (_, j) => { const t = j / 16; return lerp(lerp(foot, bow, t), lerp(bow, c, t), t); })), k: 'detail', cls: 'ca-trail', at: start, loop });
    for (const part of kinds[kind](c, r)) f.push({ ...part, cls: 'ca-burst', o, at: start, loop });
  }
  return f;
}

/** Series, by its short name (src/lib/calendar.ts), to its drawing. */
const ART: Record<string, () => Face[]> = {
  ACDE: engine, ACDC: metronome, ACDT: dummy, PQTS: seal, PQI: rope, 'PQ-CL': pad, 'PQ-EL': lockCore, PQAI: telephone,
};
export const CAL_ART_CODES = Object.keys(ART);
/** The drawings for the days the calendar marks: taller than a series' (160 x 200), as the day is theirs. */
const DAY_ART: Record<string, () => (Face | Part)[]> = { tree, fireworks };
export const CAL_DAY_ART = Object.keys(DAY_ART);

const W = 160, H = 90, PAD = 5;
/** Absolute points of the kit's compact path data (M, then relative l, z). */
function pathPts(d: string): Pt[] {
  const out: Pt[] = [];
  for (const s of d.split('M').filter(Boolean)) {
    const nums = (s.replace(/[lz]/g, ' ').match(/-?\d*\.?\d+/g) ?? []).map(Number);
    let px = nums[0], py = nums[1];
    out.push([px, py]);
    for (let i = 2; i + 1 < nums.length; i += 2) { px += nums[i]; py += nums[i + 1]; out.push([px, py]); }
  }
  return out;
}
const q = (n: number) => String(Math.round(n * 4) / 4); // quarter-pixel grid

const STYLE: Partial<Record<FaceKind, string>> = {
  top: 'fill:var(--bg);stroke:var(--text);stroke-width:1',
  ring: 'fill:var(--bg);stroke:var(--text);stroke-width:1',
  left: 'fill:url(#ca-hv);stroke:var(--text);stroke-width:1',
  right: 'fill:url(#ca-dt);stroke:var(--text);stroke-width:1',
  sil: 'fill:none;stroke:var(--text);stroke-width:1.25',
  line: 'fill:none;stroke:var(--text);stroke-width:1',
  groove: 'fill:none;stroke:var(--text);stroke-width:1',
  shackle: 'fill:none;stroke:var(--text);stroke-width:3.5',
  detail: 'fill:none;stroke:var(--text-secondary);stroke-width:.75',
  dash: 'fill:none;stroke:var(--text-secondary);stroke-width:.75;stroke-dasharray:2 2',
  solid: 'fill:var(--text);stroke:var(--text);stroke-width:.5',
};

/** Faces as inline SVG, scaled with their geometry to fit a w x h frame and centered in it. A face's
 *  `cls` is its path's class. */
function draw(faces: (Face | Part)[], w: number, h: number, pad: number): string {
  const all = faces.flatMap((f) => pathPts(f.d));
  const x0 = Math.min(...all.map((p) => p[0])), x1 = Math.max(...all.map((p) => p[0]));
  const y0 = Math.min(...all.map((p) => p[1])), y1 = Math.max(...all.map((p) => p[1]));
  const s = Math.min((w - 2 * pad) / (x1 - x0), (h - 2 * pad) / (y1 - y0));
  const ox = (w - (x1 - x0) * s) / 2, oy = (h - (y1 - y0) * s) / 2;
  const paths = faces.map((f) => {
    const d = f.d.split('M').filter(Boolean).map((part) => 'M' + pathPts('M' + part).map(([a, b]) => `${q((a - x0) * s + ox)} ${q((b - y0) * s + oy)}`).join('L') + (/z\s*$/.test(part) ? 'Z' : '')).join('');
    // A part that grows from a point says where it is; a trail's length is 1, so that it can be run along.
    const { o, at, loop } = f as Part, origin = o ? `;transform-origin:${q((o[0] - x0) * s + ox)}px ${q((o[1] - y0) * s + oy)}px` : '';
    // A part with a loop of its own starts part-way through it, so the page opens mid-show.
    const timing = loop ? `;animation-duration:${loop}s;animation-delay:${(at ?? 0) - loop}s` : '';
    return `<path${f.cls ? ` class="${f.cls}"` : ''}${f.cls?.includes('ca-trail') ? ' pathLength="1"' : ''} d="${d}" style="${STYLE[f.k] ?? STYLE.line};stroke-linejoin:round;stroke-linecap:round${origin}${timing}"/>`;
  }).join('');
  return `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true" focusable="false">${paths}</svg>`;
}

const cache = new Map<string, string>();
/** The drawing for a series as inline SVG, or undefined when the series has none. Needs calArtDefs()
 *  once in the page. */
export function calArt(code?: string): string | undefined {
  if (!code || !ART[code]) return undefined;
  // The metronome is tall and narrow: it takes less margin, so that it is drawn larger.
  if (!cache.has(code)) cache.set(code, draw(ART[code](), W, H, code === 'ACDC' ? 1.5 : PAD));
  return cache.get(code);
}
/** The drawing for a marked day ("tree", "fireworks"), in its 160 x 200 frame. */
export function calDayArt(id?: string): string | undefined {
  if (!id || !DAY_ART[id]) return undefined;
  const key = `day:${id}`;
  if (!cache.has(key)) cache.set(key, draw(DAY_ART[id](), 160, 200, PAD));
  return cache.get(key);
}

/** What moves in the marked days' drawings, once per page (still for a reader who asks for less
 *  motion: each drawing is whole without it). On the tree the baubles light in turn, the star's rays
 *  pulse and the snow falls (the tinsel is still). Each firework's trail runs up from the foot (a short
 *  stretch of its line, which is used up at the top), then its burst opens from its centre and fades. */
export const CAL_ART_CSS = `
@media (prefers-reduced-motion: no-preference) {
  .ca-bauble { animation: ca-lit 2.4s steps(1, end) infinite; }
  .ca-b1 { animation-delay: -0.8s; }
  .ca-b2 { animation-delay: -1.6s; }
  .ca-rays { transform-box: fill-box; transform-origin: center; animation: ca-pulse 2.4s ease-in-out infinite; }
  .ca-snow { animation: ca-fall 4.2s linear infinite; }
  .ca-sn1 { animation-duration: 5.4s; animation-delay: -1.3s; }
  .ca-sn2 { animation-duration: 3.6s; animation-delay: -2.2s; }
  .ca-sn3 { animation-duration: 4.8s; animation-delay: -3.5s; }
  .ca-burst { animation: ca-open 5s cubic-bezier(0.2, 0.7, 0.2, 1) infinite; }
  .ca-trail { stroke-dasharray: 0.34 2; animation: ca-trail 5s cubic-bezier(0.3, 0.6, 0.4, 1) infinite; }
}
@keyframes ca-lit { 0% { fill: var(--text); } 33.3%, 100% { fill: var(--bg); } }
@keyframes ca-pulse { 0%, 100% { transform: scale(0.72); opacity: 0.35; } 50% { transform: scale(1); opacity: 1; } }
@keyframes ca-fall { 0% { transform: translate(2px, -16px); opacity: 0; } 15%, 80% { opacity: 1; } 100% { transform: translate(-2px, 18px); opacity: 0; } }
@keyframes ca-trail { 0% { stroke-dashoffset: 0.34; opacity: 1; } 22% { stroke-dashoffset: -1; opacity: 1; } 22.1%, 100% { stroke-dashoffset: -1; opacity: 0; } }
@keyframes ca-open { 0%, 19% { transform: scale(0.05); opacity: 0; } 22% { opacity: 1; } 52% { transform: scale(1); opacity: 1; } 78%, 100% { transform: scale(1.05); opacity: 0; } }
`;

/** The two face patterns the drawings fill with, once per page. */
export const calArtDefs = () =>
  `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>` +
  `<pattern id="ca-hv" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="4" style="fill:var(--bg)"/><path d="M.5 0V4" style="stroke:var(--text-secondary);stroke-width:.6"/></pattern>` +
  `<pattern id="ca-dt" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="4" style="fill:var(--bg)"/><circle cx="2" cy="2" r=".6" style="fill:var(--text-secondary)"/></pattern>` +
  `</defs></svg>`;
