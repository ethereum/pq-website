// Isometric drawing helpers for the explainer and page-header figures.
// One camera: 30 degrees, no perspective. World x runs down-right, y down-left, z up.
// Boxes are painted as three faces (top, left-front, right-front); callers order parts back to front.

const C = Math.cos(Math.PI / 6);
const S = 0.5;

export type Pt = [number, number];
export const iso = (x: number, y: number, z: number): Pt => [(x - y) * C, (x + y) * S - z];
const path = (pts: Pt[]) => `M${pts.map(([a, b]) => `${a.toFixed(2)} ${b.toFixed(2)}`).join('L')}Z`;

/** The three visible faces of an axis-aligned box at (x, y, z) with size w (x), d (y), h (z). */
export function box(x: number, y: number, z: number, w: number, d: number, h: number) {
  const top = path([iso(x, y, z + h), iso(x + w, y, z + h), iso(x + w, y + d, z + h), iso(x, y + d, z + h)]);
  const left = path([iso(x, y + d, z), iso(x + w, y + d, z), iso(x + w, y + d, z + h), iso(x, y + d, z + h)]);
  const right = path([iso(x + w, y, z), iso(x + w, y + d, z), iso(x + w, y + d, z + h), iso(x + w, y, z + h)]);
  return { top, left, right };
}

/** A polyline on the top plane z (for grid lines, engraving). */
export const line = (a: [number, number, number], b: [number, number, number]) => {
  const [p, q] = [iso(...a), iso(...b)];
  return `M${p[0].toFixed(2)} ${p[1].toFixed(2)}L${q[0].toFixed(2)} ${q[1].toFixed(2)}`;
};

/** A vertical arch in the x–z plane at depth y (a padlock shackle), as a path. */
export function arch(cx: number, y: number, z: number, r: number, legs: number, steps = 12) {
  const pts: Pt[] = [iso(cx - r, y, z), iso(cx - r, y, z + legs)];
  for (let i = 0; i <= steps; i++) {
    const a = Math.PI - (Math.PI * i) / steps;
    pts.push(iso(cx + r * Math.cos(a), y, z + legs + r * Math.sin(a)));
  }
  pts.push(iso(cx + r, y, z));
  return `M${pts.map(([a, b]) => `${a.toFixed(2)} ${b.toFixed(2)}`).join('L')}`;
}

/** viewBox that fits a set of world points, with a margin. */
export function fit(points: [number, number, number][], pad = 4) {
  const ps = points.map((p) => iso(...p));
  const xs = ps.map((p) => p[0]);
  const ys = ps.map((p) => p[1]);
  const x0 = Math.min(...xs) - pad;
  const y0 = Math.min(...ys) - pad;
  return `${x0.toFixed(1)} ${y0.toFixed(1)} ${(Math.max(...xs) - x0 + pad).toFixed(1)} ${(Math.max(...ys) - y0 + pad).toFixed(1)}`;
}
