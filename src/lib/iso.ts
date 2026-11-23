// Isometric figure kit: projection and primitives.
// One camera: 30 degrees, no perspective. World x runs down-right, y down-left, z up. A primitive
// returns faces (SVG path data plus a kind); figures are data built from them, painted back to front.
// Drawing rules, version 2 (round 7): light from the top left. Top faces take the background, left
// faces (facing +y) a vertical hatch, right faces (facing +x) a dot grid. Each solid's outer silhouette
// is 1.5px ('sil', added by box and disc), visible inner edges 1px, and detail, rails and floor marks
// 0.75px in the secondary colour ('detail', 'grid', 'groove').
// Other kinds: line is a 1px stroke, ring an outline filled even-odd, solid is always ink, draw a
// stroke the runtime can draw in (with `cls: 'rail'` it is a 0.75px floor rail), shackle a heavy stroke.
// A face may carry the world points of its solid (`w`): the renderer uses them for the auto-cropped
// frame, the floor, contact shadows and depth order.

export type V3 = [number, number, number];
export type Pt = [number, number];
export type FaceKind = 'top' | 'left' | 'right' | 'line' | 'groove' | 'grid' | 'shackle' | 'ring' | 'solid' | 'draw' | 'sil' | 'detail' | 'dash';
export type Face = { d: string; k: FaceKind; w?: V3[]; cls?: string };

const C = Math.cos(Math.PI / 6);
const S = 0.5;

export const iso = (x: number, y: number, z: number): Pt => [(x - y) * C, (x + y) * S - z];
/** A move along the isometric axes, as a screen offset. */
export const shift = ([x, y, z]: V3): Pt => [(x - y) * C, (x + y) * S - z];

// Compact path data: an absolute move, then relative lines, numbers to 2 decimals without leading zeros.
const f = (n: number) => (Math.round(n * 100) / 100).toString().replace(/^(-?)0\./, '$1.');
const pair = (a: number, b: number) => `${f(a)}${b < 0 ? '' : ' '}${f(b)}`;
const poly = (pts: Pt[], close = true) => {
  const r = pts.map(([a, b]) => [Math.round(a * 100) / 100, Math.round(b * 100) / 100] as Pt);
  return `M${pair(...r[0])}${r.length > 1 ? 'l' + r.slice(1).map(([a, b], i) => pair(a - r[i][0], b - r[i][1])).join(' ').replace(/ -/g, '-') : ''}${close ? 'z' : ''}`;
};
const P = (pts: V3[], close = true) => poly(pts.map((p) => iso(...p)), close);

/** The convex hull of screen points, as a closed path (a solid's outer silhouette). */
export function hull(pts: Pt[]): string {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o: Pt, a: Pt, b: Pt) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list: Pt[]) => {
    const h: Pt[] = [];
    for (const q of list) { while (h.length >= 2 && cross(h[h.length - 2], h[h.length - 1], q) <= 1e-9) h.pop(); h.push(q); }
    return h.slice(0, -1);
  };
  return poly([...half(p), ...half([...p].reverse())]);
}
/** The silhouette face of a convex solid given by its world points. */
export const sil = (w: V3[]): Face => ({ k: 'sil', d: hull(w.map((q) => iso(...q))), w });

/** Box at (x, y, z), size w (x) by d (y) by h (z): its three visible faces and its silhouette. */
export function box(x: number, y: number, z: number, w: number, d: number, h: number): Face[] {
  const c = corners(x, y, z, w, d, h);
  return [
    { k: 'left', d: P([[x, y + d, z], [x + w, y + d, z], [x + w, y + d, z + h], [x, y + d, z + h]]) },
    { k: 'right', d: P([[x + w, y, z], [x + w, y + d, z], [x + w, y + d, z + h], [x + w, y, z + h]]) },
    { k: 'top', d: P([[x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h]]) },
    sil(c),
  ];
}

/** Two parallel rails on the floor from a to b (along x or y), `gauge` apart: 0.75px detail lines,
 *  or `draw` strokes the runtime can draw in. */
export function rails(a: V3, b: V3, gauge = 1, kind: 'detail' | 'draw' = 'detail'): Face {
  const alongX = Math.abs(b[0] - a[0]) >= Math.abs(b[1] - a[1]);
  const o: V3 = alongX ? [0, gauge / 2, 0] : [gauge / 2, 0, 0];
  const add = (p: V3, s: number): V3 => [p[0] + o[0] * s, p[1] + o[1] * s, p[2]];
  return { k: kind, cls: 'rail', d: P([add(a, -1), add(b, -1)], false) + P([add(a, 1), add(b, 1)], false) };
}

/** A thin plate. */
export const slab = (x: number, y: number, z: number, w: number, d: number, t = 1) => box(x, y, z, w, d, t);

/** A straight line between two world points. */
export const line = (a: V3, b: V3) => P([a, b], false);

/** A tile grid: a plate whose top is ruled into cols by rows cells. */
export function tileGrid(x: number, y: number, z: number, cols: number, rows: number, cell = 1, t = 0.6): Face[] {
  const top = z + t;
  const w = cols * cell, d = rows * cell;
  const rules =
    Array.from({ length: cols + 1 }, (_, i) => line([x + i * cell, y, top], [x + i * cell, y + d, top])).join('') +
    Array.from({ length: rows + 1 }, (_, j) => line([x, y + j * cell, top], [x + w, y + j * cell, top])).join('');
  return [...box(x, y, z, w, d, t), { k: 'grid', d: rules }];
}

const ring = (cx: number, cy: number, z: number, r: number, from = 0, to = 2 * Math.PI, n = 28): V3[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = from + ((to - from) * i) / n;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a), z] as V3;
  });

/** A disc (a short cylinder standing on z): the visible side band, then the top. */
export function disc(cx: number, cy: number, z: number, r: number, h = 1): Face[] {
  // The side shows where the rim faces the camera, from -45 to 135 degrees.
  const front = ring(cx, cy, z + h, r, -Math.PI / 4, (3 * Math.PI) / 4, 18);
  const back = ring(cx, cy, z, r, (3 * Math.PI) / 4, -Math.PI / 4, 18);
  const w = [...ring(cx, cy, z, r, 0, 2 * Math.PI, 16), ...ring(cx, cy, z + h, r, 0, 2 * Math.PI, 16)];
  return [{ k: 'right', d: P([...front, ...back]) }, { k: 'top', d: P(ring(cx, cy, z + h, r)) }, sil(w)];
}

/** A coin: a thin disc. */
export const coin = (cx: number, cy: number, z: number, r = 2) => disc(cx, cy, z, r, 0.5);

/** A padlock shackle: an arch in the x–z plane at depth y, as a stroke. */
export function shackle(cx: number, y: number, z: number, r: number, legs: number): Face {
  const pts: V3[] = [[cx - r, y, z], [cx - r, y, z + legs]];
  for (let i = 0; i <= 12; i++) {
    const a = Math.PI - (Math.PI * i) / 12;
    pts.push([cx + r * Math.cos(a), y, z + legs + r * Math.sin(a)]);
  }
  pts.push([cx + r, y, z]);
  return { k: 'shackle', d: P(pts, false) };
}

/** A lock: a body with its shackle, standing at (x, y, z). The keyhole is a groove on the front face. */
export function lock(x: number, y: number, z: number, w = 4.4, d = 2.2, h = 3.6, keyhole = false): Face[] {
  const r = w * 0.34;
  const faces: Face[] = [shackle(x + w / 2, y + d / 2, z + h * 0.85, r, w * 0.3), ...box(x, y, z, w, d, h)];
  if (keyhole) faces.push({ k: 'groove', d: line([x + w / 2, y + d, z + h * 0.62], [x + w / 2, y + d, z + h * 0.3]) });
  return faces;
}

/** A gate: two posts and a lintel across x, with the arch of its opening drawn on the front face. */
export function arch(x: number, y: number, z: number, w = 6, d = 1.6, h = 7, post = 1.2): Face[] {
  const top = z + h - post;
  const r = (w - 2 * post) / 2;
  const cx = x + w / 2;
  // The opening's arch: a half ellipse under the lintel, on the front face.
  const curve: V3[] = Array.from({ length: 13 }, (_, i) => {
    const t = Math.PI - (Math.PI * i) / 12;
    return [cx + r * Math.cos(t), y + d, top - r * 0.9 + r * 0.9 * Math.sin(t)];
  });
  return [
    ...box(x, y, z, post, d, top - z),
    ...box(x + w - post, y, z, post, d, top - z),
    ...box(x, y, top, w, d, post),
    { k: 'line', d: P(curve, false) },
  ];
}

/** A key lying flat along x: a round bow, a shaft and two teeth. */
export function key(x: number, y: number, z: number, len = 8): Face[] {
  const r = len * 0.17;
  const t = 0.45;
  const sw = len * 0.1;
  const sx = x + 2 * r - 0.2;
  const sl = len - 2 * r;
  return [
    ...disc(x + r, y + r, z, r, t),
    { k: 'ring', d: P(ring(x + r, y + r, z + t, r * 0.4)) },
    ...box(sx, y + r - sw / 2, z, sl, sw, t),
    ...box(sx + sl * 0.62, y + r + sw / 2, z, sl * 0.12, sw * 1.4, t),
    ...box(sx + sl * 0.84, y + r + sw / 2, z, sl * 0.12, sw * 1.1, t),
  ];
}

/** A chain link lying flat: a stadium outline, filled even-odd so the middle stays open. */
export function chainLink(cx: number, cy: number, z: number, len = 6, wid = 3, bar = 0.7): Face {
  const stadium = (l: number, w: number) => {
    const r = w / 2, a = l / 2 - r;
    return [...ring(cx + a, cy, z, r, -Math.PI / 2, Math.PI / 2, 10), ...ring(cx - a, cy, z, r, Math.PI / 2, (3 * Math.PI) / 2, 10)];
  };
  return { k: 'ring', d: P(stadium(len, wid)) + P(stadium(len - 2 * bar, wid - 2 * bar)) };
}

/** A tree: small blocks for nodes and rods between them. Returns faces per node id and the rods. */
export function tree(nodes: { id: string; at: V3 }[], edges: [string, string][], s = 2.4) {
  const at = Object.fromEntries(nodes.map((n) => [n.id, n.at]));
  const rods = edges.map(([a, b]) => {
    const [ax, ay, az] = at[a], [bx, by, bz] = at[b];
    return line([ax + s / 2, ay + s / 2, az + s], [bx + s / 2, by + s / 2, bz]);
  });
  return {
    rods: { k: 'line', d: rods.join('') } as Face,
    nodes: Object.fromEntries(nodes.map((n) => [n.id, box(...n.at, s, s, s)])),
  };
}

/** A conveyor: a belt with cross-ruled slats on two legs, running along x. */
export function conveyor(x: number, y: number, z: number, len = 40, wid = 6, slat = 4): Face[] {
  const top = z + 2.6;
  const slats = Array.from({ length: Math.floor(len / slat) - 1 }, (_, i) => line([x + (i + 1) * slat, y, top], [x + (i + 1) * slat, y + wid, top])).join('');
  return [
    ...box(x + 2, y + wid / 2 - 0.6, z, 1.2, 1.2, 1.8),
    ...box(x + len - 3.2, y + wid / 2 - 0.6, z, 1.2, 1.2, 1.8),
    ...box(x, y, z + 1.8, len, wid, 0.8),
    { k: 'groove', d: slats },
  ];
}

/** A document sheet lying flat, with three ruled lines. */
export function sheet(x: number, y: number, z: number, w = 6, d = 8): Face[] {
  const top = z + 0.3;
  const rules = [0.3, 0.5, 0.7].map((t) => line([x + w * 0.18, y + d * t, top], [x + w * 0.82, y + d * t, top])).join('');
  return [...box(x, y, z, w, d, 0.3), { k: 'groove', d: rules }];
}

/** The Ethereum line mark, standing in the x–z plane at depth y, `size` tall, as strokes (or `draw`). */
export function ethMark(cx: number, y: number, z: number, size = 8, kind: FaceKind = 'line'): Face {
  // Outline of the site's ETH_LINE mark (256 x 417): two diamonds and their centre lines.
  const shapes: Pt[][] = [
    [[128, 6], [6, 212], [128, 284], [250, 212], [128, 6]],
    [[128, 6], [128, 284]],
    [[6, 212], [128, 156], [250, 212]],
    [[6, 238], [128, 310], [250, 238], [128, 411], [6, 238]],
    [[128, 310], [128, 411]],
  ];
  const k = size / 417; // world units per mark unit
  const d = shapes.map((s) => P(s.map(([u, v]) => [cx + (u - 128) * k, y, z + (417 - v) * k] as V3), false)).join('');
  return { k: kind, d };
}

/** viewBox that fits a set of world points, with a margin. */
export function fit(points: V3[], pad = 4) {
  const ps = points.map((p) => iso(...p));
  const xs = ps.map((p) => p[0]);
  const ys = ps.map((p) => p[1]);
  const x0 = Math.min(...xs) - pad;
  const y0 = Math.min(...ys) - pad;
  return `${x0.toFixed(1)} ${y0.toFixed(1)} ${(Math.max(...xs) - x0 + pad).toFixed(1)} ${(Math.max(...ys) - y0 + pad).toFixed(1)}`;
}

/** The eight corners of a box, for fitting the viewBox around a figure. */
export const corners = (x: number, y: number, z: number, w: number, d: number, h: number): V3[] => {
  const out: V3[] = [];
  for (const X of [x, x + w]) for (const Y of [y, y + d]) for (const Z of [z, z + h]) out.push([X, Y, Z]);
  return out;
};

/** A free face from world points (a flag, a crack, a window): any kind, closed unless a stroke. */
export const face = (k: FaceKind, pts: V3[]): Face => ({ k, d: P(pts, !['line', 'groove', 'draw', 'shackle'].includes(k)) });

/** A circle standing in the x–z plane at depth y (a vault door's wheel), as a stroke of kind k. */
export const circleXZ = (cx: number, y: number, cz: number, r: number, k: FaceKind = 'line'): Face =>
  face(k, Array.from({ length: 29 }, (_, i) => [cx + r * Math.cos((i / 28) * 2 * Math.PI), y, cz + r * Math.sin((i / 28) * 2 * Math.PI)] as V3));

/** A rectangular frame lying flat around (x, y): four bars, split into the back two and the front two
 *  so a part inside it can be painted between them. */
export function frame(x: number, y: number, z: number, w: number, d: number, bar = 0.8, h = 1.2) {
  return {
    back: [...box(x, y, z, w, bar, h), ...box(x, y + bar, z, bar, d - 2 * bar, h)],
    front: [...box(x + w - bar, y + bar, z, bar, d - 2 * bar, h), ...box(x, y + d - bar, z, w, bar, h)],
  };
}
