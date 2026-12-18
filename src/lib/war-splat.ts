// War mode's blood: one stain, painted from a photograph. No DOM here, so it can be drawn anywhere.
//
// The shapes are real. public/war/stain-*.webp are cut from a photograph of spatter on a wall
// ("Blood Spatter Texture" by Jimmy Brown, CC BY 2.0,
// https://commons.wikimedia.org/wiki/File:Blood_Spatter_Texture_-_FREE.jpg): each file is a group
// of whole stains, its red channel where the stain is and its green channel how dense it was there.
// No drawn shape has the spines, satellites and ragged edges a thrown liquid leaves.
//
// The photograph gives the shape; this gives it the page's light. A stain is a thin film, not a
// bead: it is redder and clearer where it is thin, darker where the liquid stood deeper (from the
// photograph's density, and towards the middle of a large stain), with the darker line a drying
// stain leaves along its edge. It is only slightly raised, enough to catch a soft wet highlight on
// the side facing the light.

export interface Raster { w: number; h: number; data: Uint8ClampedArray }
/** A stain's shape at the size it will be painted: where it is (0 to 1) and how dense (0 to 1). */
export interface Mask { w: number; h: number; alpha: Float32Array; dense: Float32Array }

const mulberry = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const hash = (x: number, y: number, s: number) => {
  let h = Math.imul(x * 374761393 + y * 668265263 + s * 1274126177, 1103515245);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
/** Smooth value noise, 0 to 1. */
const noise = (x: number, y: number, s: number) => {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};

/** For each pixel inside the stain, how far it is from the edge, in px (a Euclidean distance transform). */
function depthIn(a: Float32Array, w: number, h: number) {
  const INF = 1e12, n = Math.max(w, h), d = new Float32Array(w * h);
  const f = new Float64Array(n), out = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1);
  const pass = (len: number) => {
    let k = 0; v[0] = 0; z[0] = -INF; z[1] = INF;
    for (let q = 1; q < len; q++) {
      let s = 0;
      for (;;) { const p = v[k]; s = (f[q] + q * q - (f[p] + p * p)) / (2 * q - 2 * p); if (s <= z[k] && k > 0) k--; else break; }
      k++; v[k] = q; z[k] = s; z[k + 1] = INF;
    }
    k = 0;
    for (let q = 0; q < len; q++) { while (z[k + 1] < q) k++; const p = v[k]; out[q] = (q - p) * (q - p) + f[p]; }
  };
  for (let i = 0; i < d.length; i++) d[i] = a[i] >= 0.5 ? INF : 0;
  for (let x = 0; x < w; x++) { for (let y = 0; y < h; y++) f[y] = d[y * w + x]; pass(h); for (let y = 0; y < h; y++) d[y * w + x] = out[y]; }
  for (let y = 0; y < h; y++) { for (let x = 0; x < w; x++) f[x] = d[y * w + x]; pass(w); for (let x = 0; x < w; x++) d[y * w + x] = Math.sqrt(out[x]); }
  return d;
}

/** A box blur, twice over (close to a Gaussian), in place. */
function blur(a: Float32Array, w: number, h: number, r: number) {
  if (r < 1) return a;
  const t = new Float32Array(Math.max(w, h)), k = 1 / (2 * r + 1);
  for (let n = 0; n < 2; n++) {
    for (let y = 0; y < h; y++) {
      const o = y * w; let s = 0;
      for (let x = -r; x <= r; x++) s += a[o + Math.min(w - 1, Math.max(0, x))];
      for (let x = 0; x < w; x++) { t[x] = s * k; s += a[o + Math.min(w - 1, x + r + 1)] - a[o + Math.max(0, x - r)]; }
      for (let x = 0; x < w; x++) a[o + x] = t[x];
    }
    for (let x = 0; x < w; x++) {
      let s = 0;
      for (let y = -r; y <= r; y++) s += a[Math.min(h - 1, Math.max(0, y)) * w + x];
      for (let y = 0; y < h; y++) { t[y] = s * k; s += a[Math.min(h - 1, y + r + 1) * w + x] - a[Math.max(0, y - r) * w + x]; }
      for (let y = 0; y < h; y++) a[y * w + x] = t[y];
    }
  }
  return a;
}

const unit = (x: number, y: number, z: number) => { const n = Math.hypot(x, y, z); return [x / n, y / n, z / n]; };
const step = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// The light the wet surface mirrors: a broad lamp to the upper left and a wide soft window overhead.
const KEY = unit(-0.5, -0.64, 1), TOP = unit(-0.1, -0.16, 1);
// Blood, thin to deep, on a light page and on a dark one.
const INK = {
  light: { thin: [178, 14, 18], deep: [84, 2, 6], rim: [70, 2, 6] },
  dark: { thin: [140, 8, 13], deep: [72, 1, 5], rim: [62, 1, 5] },
};

/** Paints a stain from its shape. `scale` is px per CSS px. */
export function paintStain(m: Mask, scale: number, dark: boolean): Raster {
  const { w, h } = m, P = dark ? INK.dark : INK.light;
  // The shape's edge, as surface tension leaves it: the photograph's is ragged with the wall's grain,
  // so the shape is blurred and cut again at its half-way line, which rounds every notch and point
  // and keeps the stain's size. The cut is one px wide, from the blurred shape's slope.
  const soft = blur(Float32Array.from(m.alpha), w, h, Math.max(1, Math.round(scale * 1.7))), a = new Float32Array(w * h);
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x, v = 0.5 + (soft[i] - 0.46) / (Math.hypot(soft[i + 1] - soft[i - 1], soft[i + w] - soft[i - w]) * 0.65 + 1e-4);
    a[i] = v < 0 ? 0 : v > 1 ? 1 : v;
  }
  const d = depthIn(a, w, h), dense = blur(Float32Array.from(m.dense), w, h, Math.max(2, Math.round(scale * 5)));
  // How much blood stands at each point (0 to 1): more away from the edge, and where the photograph is denser.
  const amt = new Float32Array(w * h), hs = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    if (a[i] <= 0) continue;
    const dist = (d[i] - 0.5 + a[i]) / scale;
    amt[i] = Math.min(1, (1 - Math.exp(-dist / 10)) * (0.62 + 0.38 * dense[i]));
    // Its height: a smooth film that rises over a few px and then lies flat, as a fresh liquid does.
    hs[i] = scale * 1.7 * (1 - Math.exp(-dist / 3));
  }
  blur(hs, w, h, Math.max(1, Math.round(scale * 1.4)));
  blur(amt, w, h, Math.max(1, Math.round(scale * 2)));

  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x, al = a[i];
    if (al <= 0.004) continue;
    const dist = (d[i] - 0.5 + al) / scale, k = amt[i];
    // The line a drying stain leaves just inside its edge.
    const rim = Math.exp(-dist / 1.3) * 0.4;
    const gx = (hs[i + 1] - hs[i - 1]) * 0.5, gy = (hs[i + w] - hs[i - w]) * 0.5, gn = 1 / Math.hypot(gx, gy, 1);
    const nx = -gx * gn, ny = -gy * gn, nz = gn, rx = 2 * nz * nx, ry = 2 * nz * ny, rz = 2 * nz * nz - 1;
    const wet = Math.min(0.75, 0.05 * (9 * step(0.93, 0.985, rx * KEY[0] + ry * KEY[1] + rz * KEY[2]) + 2.2 * step(0.965, 0.9995, rx * TOP[0] + ry * TOP[1] + rz * TOP[2])) * step(0.5, 3, dist));
    const lit = 0.9 + 0.22 * (nx * KEY[0] + ny * KEY[1]);
    const o = i * 4;
    for (let c = 0; c < 3; c++) {
      let v = (P.thin[c] + (P.deep[c] - P.thin[c]) * k) * lit;
      v += (P.rim[c] - v) * rim;
      data[o + c] = v + ((c ? 236 : 255) - v) * wet;
    }
    // Thin blood lets a little of the page through.
    data[o + 3] = al * (0.8 + 0.2 * Math.min(1, k * 1.6 + rim)) * 255;
  }
  return { w, h, data };
}

/** A streak, made here (the photograph has none): blood cast off a moving edge, on a curve. It
 *  lands heavy, draws out into a ribbon of uneven width, and breaks into dashes and then drops, with
 *  droplets flung off the outside of the curve; sometimes a thinner second line runs beside it.
 *  Only the shape: paintStain rounds it and paints it as it does the photographed ones. */
export function streakMask(seed: number, px: number, scale: number): Mask {
  const r = mulberry(seed), alpha = new Float32Array(px * px);
  const rand = (lo: number, hi: number) => lo + (hi - lo) * r();
  const disc = (x: number, y: number, rad: number) => {
    for (let yy = Math.max(0, Math.floor(y - rad - 1)); yy <= Math.min(px - 1, Math.ceil(y + rad + 1)); yy++) for (let xx = Math.max(0, Math.floor(x - rad - 1)); xx <= Math.min(px - 1, Math.ceil(x + rad + 1)); xx++) {
      const v = Math.min(1, rad - Math.hypot(xx - x, yy - y) + 0.5);
      if (v > alpha[yy * px + xx]) alpha[yy * px + xx] = v;
    }
  };
  /** A drop stretched along `ang`: fat at its head, drawn to a point behind. */
  const drop = (x: number, y: number, rad: number, ang: number, long: number) => {
    const len = rad * long;
    for (let t = -1; t <= 1; t += 0.5 / long) disc(x + Math.cos(ang) * len * t * 0.8, y + Math.sin(ang) * len * t * 0.8, Math.max(0.6 * scale, rad * Math.sqrt(1 - t * t * 0.9) * (0.62 + 0.38 * t)));
  };
  // The curve: an arc of one radius, as long as most of the square, centred in it.
  const len = px * 0.8, turn = (r() < 0.5 ? 1 : -1) / (px * rand(0.5, 1.4)), pts: number[][] = [];
  let x = 0, y = 0, th = rand(0, Math.PI * 2), x0 = 0, x1 = 0, y0 = 0, y1 = 0;
  for (let i = 0; i < len; i++) { pts.push([x, y, th]); x += Math.cos(th); y += Math.sin(th); th += turn; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const ox = px / 2 - (x0 + x1) / 2, oy = px / 2 - (y0 + y1) / 2, side = Math.sign(turn);
  /** A point of the curve, moved `out` px to the outside of the bend. */
  const at = (t: number, out = 0) => { const p = pts[Math.min(pts.length - 1, Math.max(0, Math.round(t * (pts.length - 1))))]; return [p[0] + ox + Math.sin(p[2]) * side * out, p[1] + oy - Math.cos(p[2]) * side * out, p[2]]; };
  const line = (t0: number, t1: number, out: number, spread: number, wide: number, head: number, s: number) => {
    const brk = t0 + (t1 - t0) * rand(0.62, 0.86);
    for (let i = 0; i < len; i += 0.7) {
      const t = i / len;
      if (t < t0 || t > t1) continue;
      const u = (t - t0) / (t1 - t0), p = at(t, out * (1 + spread * u));
      // Past where it breaks, only stretches of it are left, fewer towards the end.
      if (t > brk && noise(t * 26, s, seed) < 0.42 + (t - brk) / (t1 - brk) * 0.34) continue;
      const wd = scale * (wide + head * Math.exp(-(((u - 0.09) / 0.1) ** 2))) * (1 - 0.6 * u * u) * (0.7 + 0.6 * noise(t * 9, s + 3, seed));
      disc(p[0], p[1], Math.max(0.7 * scale, wd));
    }
  };
  line(0, 1, 0, 0, rand(5, 8), rand(7, 13), 1);
  if (r() < 0.6) line(rand(0.1, 0.3), rand(0.6, 0.95), scale * rand(16, 30), rand(0.3, 0.9), rand(2.2, 3.8), rand(0, 4), 40);
  // Droplets thrown off it: most to the outside of the bend, leaning outwards, a few inside.
  for (let i = Math.round(rand(26, 48)); i > 0; i--) {
    const t = rand(0.05, 1), out = (r() < 0.8 ? 1 : -0.5) * scale * (10 + 60 * r() * r()), p = at(t, out), rad = scale * (1.3 + 5.5 * r() * r() * r());
    drop(p[0], p[1], rad, p[2] - side * Math.sign(out) * rand(0.1, 0.45), rand(1.2, 2.6));
  }
  // And on past its end, the way it was going.
  const end = at(1);
  for (let i = Math.round(rand(3, 8)), d = scale * 6; i > 0; i--) { d += scale * rand(5, 16); const a = end[2] + turn * d + rand(-0.12, 0.12); drop(end[0] + Math.cos(a) * d, end[1] + Math.sin(a) * d, scale * rand(1.4, 4), a, rand(1.4, 2.8)); }
  const dense = new Float32Array(px * px);
  for (let i = 0; i < dense.length; i++) dense[i] = alpha[i] * 0.6;
  return { w: px, h: px, alpha, dense };
}

/** A scar: a few cuts across the page, one of them sometimes stitched. Not liquid: a dark groove
 *  with a thin lit lip on the side away from the light. `size` px square. */
export function paintScar(seed: number, size: number, dark: boolean, scale: number): Raster {
  const r = mulberry(seed), w = size, h = size, R = size / 2, a = new Float32Array(w * h);
  const rand = (lo: number, hi: number) => lo + (hi - lo) * r();
  const dir = (r() < 0.5 ? 1 : -1) * rand(0.6, 1.15) + (r() < 0.5 ? 0 : Math.PI), px = -Math.sin(dir), py = Math.cos(dir);
  /** One cut: widest in its middle, drawn out to a point at each end, wavering a little. */
  const cut = (mx: number, my: number, len: number, wd: number, ang: number, s: number) => {
    const ux = Math.cos(ang), uy = Math.sin(ang), x0 = Math.max(1, Math.floor(mx - len / 2 - 4)), x1 = Math.min(w - 2, Math.ceil(mx + len / 2 + 4)), y0 = Math.max(1, Math.floor(my - len / 2 - 4)), y1 = Math.min(h - 2, Math.ceil(my + len / 2 + 4));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const dx = x - mx, dy = y - my, t = (dx * ux + dy * uy) / len + 0.5;
      if (t <= 0 || t >= 1) continue;
      const half = wd * Math.pow(Math.sin(Math.PI * t), 0.55) * (0.75 + 0.5 * noise(t * len / (6 * scale), s, seed)), off = Math.abs(dy * ux - dx * uy + (noise(t * len / (22 * scale), s + 9, seed) - 0.5) * 5 * scale);
      const v = Math.min(1, Math.max(0, half - off + 0.5));
      if (v > a[y * w + x]) a[y * w + x] = v;
    }
  };
  const n = 1 + Math.floor(r() * 3), stitched = r() < 0.4 ? Math.floor(r() * n) : -1;
  for (let i = 0; i < n; i++) {
    const off = (i - (n - 1) / 2) * R * rand(0.1, 0.17), len = R * rand(0.75, 1.5) * (i === 0 ? 1 : rand(0.5, 1)), wd = rand(1.3, 2.3) * scale, ang = dir + rand(-0.08, 0.08);
    const mx = R + px * off + Math.cos(dir) * R * rand(-0.12, 0.12), my = R + py * off + Math.sin(dir) * R * rand(-0.12, 0.12);
    cut(mx, my, Math.min(len, size * 0.9), wd, ang, i * 31);
    // Stitches: short cuts across it, evenly along its middle.
    if (i === stitched) { const k = 3 + Math.floor(r() * 3), gap = len * 0.5 / k; for (let j = 0; j < k; j++) { const dd = (j - (k - 1) / 2) * gap; cut(mx + Math.cos(ang) * dd, my + Math.sin(ang) * dd, R * rand(0.07, 0.1), wd * 0.6, ang + Math.PI / 2 + rand(-0.25, 0.25), 200 + j); } }
  }
  const data = new Uint8ClampedArray(w * h * 4), o = Math.max(1, Math.round(scale));
  const groove = dark ? [0, 0, 0, 0.8] : [58, 44, 38, 0.82], lip = dark ? [255, 255, 255, 0.24] : [255, 255, 255, 0.7];
  for (let y = 2; y < h - 2; y++) for (let x = 2; x < w - 2; x++) {
    const i = y * w + x, l = a[i - o - o * w] * (1 - a[i]);
    if (a[i] <= 0 && l <= 0) continue;
    const ga = a[i] * groove[3], la = l * lip[3], out = ga + la;
    for (let c = 0; c < 3; c++) data[i * 4 + c] = (groove[c] * ga + lip[c] * la) / out;
    data[i * 4 + 3] = out * 255;
  }
  return { w, h, data };
}
