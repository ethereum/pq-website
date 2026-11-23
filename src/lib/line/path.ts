// Orthogonal polylines: a point a fraction of the way along, and the first part as a path.
export type P = [number, number];
const lens = (pts: P[]) => pts.slice(1).map((p, i) => Math.abs(p[0] - pts[i][0]) + Math.abs(p[1] - pts[i][1]));

export function pointOn(pts: P[], t: number): P {
  const segs = lens(pts);
  let left = segs.reduce((a, b) => a + b, 0) * Math.max(0, Math.min(1, t));
  for (let i = 0; i < segs.length; i++) {
    if (left <= segs[i]) {
      const f = segs[i] ? left / segs[i] : 0;
      return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f];
    }
    left -= segs[i];
  }
  return pts[pts.length - 1];
}

export function partial(pts: P[], t: number) {
  const segs = lens(pts);
  let left = segs.reduce((a, b) => a + b, 0) * Math.max(0, Math.min(1, t));
  let d = `M${pts[0][0]} ${pts[0][1]}`;
  for (let i = 0; i < segs.length && left > 0; i++) {
    const f = Math.min(1, left / (segs[i] || 1));
    d += `L${pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f} ${pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f}`;
    left -= segs[i];
  }
  return d;
}
