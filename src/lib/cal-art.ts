// The calendar's illustrations: one drawing per call series, shown on a block that has its day to
// itself (src/pages/calendar.astro). Each is built from the isometric kit (src/lib/iso.ts) and drawn
// by its rules, as the reader group icons are (src/lib/group-icons.ts): one 30-degree camera, light
// from the top left; top faces --bg, left faces a vertical hatch and right faces a dot grid at a 4px
// pitch in --text-secondary; silhouettes 1.25px and inner edges 1px in --text; detail 0.75px in
// --text-secondary; solid parts in the ink.
// Each drawing is scaled to fit a 160 x 90 frame (the block's width, nine sixteenths as tall) with
// its geometry, not its viewBox, so the pattern pitch and the line weights are the same on all.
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

/** Series, by its short name (src/lib/calendar.ts), to its drawing. */
const ART: Record<string, () => Face[]> = {
  ACDE: engine, ACDC: metronome, ACDT: dummy, PQTS: seal, PQI: rope, 'PQ-CL': pad, 'PQ-EL': lockCore, PQAI: telephone,
};
export const CAL_ART_CODES = Object.keys(ART);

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

const cache = new Map<string, string>();
/** The drawing for a series as inline SVG, or undefined when the series has none. Needs calArtDefs()
 *  once in the page. */
export function calArt(code?: string): string | undefined {
  if (!code || !ART[code]) return undefined;
  if (cache.has(code)) return cache.get(code);
  const faces = ART[code]();
  const all = faces.flatMap((f) => pathPts(f.d));
  const x0 = Math.min(...all.map((p) => p[0])), x1 = Math.max(...all.map((p) => p[0]));
  const y0 = Math.min(...all.map((p) => p[1])), y1 = Math.max(...all.map((p) => p[1]));
  // The metronome is tall and narrow: it takes less margin, so that it is drawn larger.
  const pad = code === 'ACDC' ? 1.5 : PAD;
  const s = Math.min((W - 2 * pad) / (x1 - x0), (H - 2 * pad) / (y1 - y0));
  // Centered in the frame.
  const ox = (W - (x1 - x0) * s) / 2, oy = (H - (y1 - y0) * s) / 2;
  const paths = faces.map((f) => {
    const d = f.d.split('M').filter(Boolean).map((part) => 'M' + pathPts('M' + part).map(([a, b]) => `${q((a - x0) * s + ox)} ${q((b - y0) * s + oy)}`).join('L') + (/z\s*$/.test(part) ? 'Z' : '')).join('');
    return `<path d="${d}" style="${STYLE[f.k] ?? STYLE.line};stroke-linejoin:round;stroke-linecap:round"/>`;
  }).join('');
  const svg = `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true" focusable="false">${paths}</svg>`;
  cache.set(code, svg);
  return svg;
}

/** The two face patterns the drawings fill with, once per page. */
export const calArtDefs = () =>
  `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>` +
  `<pattern id="ca-hv" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="4" style="fill:var(--bg)"/><path d="M.5 0V4" style="stroke:var(--text-secondary);stroke-width:.6"/></pattern>` +
  `<pattern id="ca-dt" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="4" style="fill:var(--bg)"/><circle cx="2" cy="2" r=".6" style="fill:var(--text-secondary)"/></pattern>` +
  `</defs></svg>`;
