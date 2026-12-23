// Quantum Defender's drawings (src/lib/defender-game.ts), built from the isometric kit
// (src/lib/iso.ts) by the calendar's rules (src/lib/cal-art.ts): one 30-degree camera, light from the
// top left; top faces the background, left faces a vertical hatch, right faces a dot grid; silhouettes
// 1.25px, inner edges 1px, detail 0.75px in the secondary color, solid parts in the ink. A face with
// the class `qd-accent` is drawn in the accent.
// Each drawing stands with the middle of its foot at the world's origin, so the game can set it down
// on a point of the floor. The game paints the faces to a canvas; they are path data, as the
// calendar's are.
import { box, disc, face, hull, iso, shackle, type Face, type FaceKind, type Pt, type V3 } from './iso';

const TAU = Math.PI * 2;
/** Points of a circle (or an arc of one) lying flat at height z. */
const flat = (cx: number, cy: number, z: number, r: number, from = 0, to = TAU, n = 24): V3[] =>
  Array.from({ length: n + 1 }, (_, i) => { const a = from + ((to - from) * i) / n; return [cx + r * Math.cos(a), cy + r * Math.sin(a), z] as V3; });
const seg = (k: FaceKind, ...pts: V3[]): Face => ({ k, d: face('line', pts).d });
/** A padlock: its body, a keyhole on the face to the left, and its shackle standing on the top of it
 *  (painted after the body, so that both of its legs show). */
const padlock = (w: number, d: number, z: number, h: number): Face[] => [
  ...box(-w / 2, -d / 2, z, w, d, h),
  face('groove', [[0, d / 2, z + h * 0.62], [0, d / 2, z + h * 0.32]]),
  shackle(0, 0, z + h, w * 0.3, w * 0.2),
];
const accent = (f: Face): Face => ({ ...f, cls: 'qd-accent' });
/** A circle on the screen round a world point: a ball's outline. */
const ball = (c: V3, r: number, k: FaceKind): Face => {
  const [x, y] = iso(...c);
  return { k, d: hull(Array.from({ length: 32 }, (_, i) => [x + r * Math.cos((TAU * i) / 32), y + r * Math.sin((TAU * i) / 32)] as Pt)) };
};

/** The quantum computer: a dilution refrigerator, hung from a gantry. Five plates, each smaller than
 *  the one above, on rods; between them the lines that carry the signals down (straight, then coiled),
 *  and cans on the plates. Under the last plate the mixing chamber, and under that the chip in its
 *  mount. Painted from the foot up: each plate covers what hangs under it. */
export function fridge(): Face[] {
  const H = 16.6, px = 4.3, post = 0.7, t = 0.24;
  const plates = [{ z: 3.1, r: 1 }, { z: 5.7, r: 1.35 }, { z: 8.4, r: 1.7 }, { z: 11.2, r: 2.05 }, { z: 14.1, r: 2.4 }];
  const f: Face[] = [
    // The far post on its foot.
    ...box(-px - 0.7, -0.7, 0, 1.4, 1.4, 0.35), ...box(-px - post / 2, -post / 2, 0.35, post, post, H - 0.35),
    // The chip in its mount, and the mixing chamber over it.
    ...box(-0.42, -0.42, 0.9, 0.84, 0.84, 0.22),
    accent(face('solid', [[-0.24, -0.24, 1.13], [0.24, -0.24, 1.13], [0.24, 0.24, 1.13], [-0.24, 0.24, 1.13]])),
    seg('line', [-0.3, 0.3, 1.12], [-0.3, 0.3, 1.9]), seg('line', [0.3, -0.3, 1.12], [0.3, -0.3, 1.9]), seg('line', [0.3, 0.3, 1.12], [0.3, 0.3, 1.9]),
    ...disc(0, 0, 1.9, 0.52, 0.8),
    seg('line', [0, 0, 2.7], [0, 0, 3.1]),
  ];
  plates.forEach(({ z, r }, i) => {
    f.push(...disc(0, 0, z, r, t));
    const up = plates[i + 1];
    if (!up) return;
    const z0 = z + t, z1 = up.z;
    // The middle column, and a can on the plate.
    f.push(...disc(0, 0, z0, 0.2, z1 - z0));
    f.push(...disc(-r * 0.5, r * 0.35, z0, 0.22, 0.7), ...disc(r * 0.15, r * 0.6, z0, 0.16, 0.45));
    // The lines down: straight between the upper plates, coiled between the lower.
    for (const [a, coil] of [[2.2, i < 2], [0.35, i < 3]] as const) {
      const cx = r * 0.62 * Math.cos(a), cy = r * 0.62 * Math.sin(a);
      if (coil) f.push(seg('detail', ...Array.from({ length: 41 }, (_, j) => [cx + 0.2 * Math.cos(j * 1.1), cy + 0.2 * Math.sin(j * 1.1), z0 + ((z1 - z0) * j) / 40] as V3)));
      else for (const o of [-0.1, 0, 0.1]) f.push(seg('detail', [cx + o, cy - o, z0], [cx + o, cy - o, z1]));
    }
    // The rods the next plate hangs on, at the front.
    for (const a of [-0.5, 0.78, 2.07]) f.push(seg('line', [r * 0.86 * Math.cos(a), r * 0.86 * Math.sin(a), z0], [r * 0.86 * Math.cos(a), r * 0.86 * Math.sin(a), z1]));
  });
  const top = plates[plates.length - 1].z + t;
  f.push(
    ...disc(0, 0, top, 0.5, 0.5), ...disc(0, 0, top + 0.5, 0.24, H - top - 0.5),
    // The near post, and the beam across the two.
    ...box(px - 0.7, -0.7, 0, 1.4, 1.4, 0.35), ...box(px - post / 2, -post / 2, 0.35, post, post, H - 0.35),
    ...box(-px - post / 2, -post / 2, H, 2 * px + post, post, post),
  );
  return f;
}

/** A lock as it is today, the same at all four places: a small padlock on a low foot. */
export function lockOld(): Face[] {
  return [...disc(0, 0, 0, 1.6, 0.3), ...padlock(2.2, 1.2, 0.3, 1.6)];
}

/** Signatures, upgraded: a tall padlock on two steps, a band round its body. */
function upSign(): Face[] {
  return [
    ...box(-2, -2, 0, 4, 4, 0.45), ...box(-1.55, -1.55, 0.45, 3.1, 3.1, 0.45),
    ...padlock(3, 1.7, 0.9, 3.1),
    seg('detail', [-1.5, 0.85, 3.4], [1.5, 0.85, 3.4], [1.5, -0.85, 3.4]),
    seg('detail', [-1.5, 0.85, 1.5], [1.5, 0.85, 1.5], [1.5, -0.85, 1.5]),
  ];
}
/** Validators, upgraded: many into one. Three short columns at the foot of a tall one with a collar. */
function upMerge(): Face[] {
  const f: Face[] = [...disc(0, 0, 0, 2.2, 0.45), ...disc(0, 0, 0.45, 1.15, 3), ...disc(0, 0, 3.45, 1.45, 0.4), ...disc(0, 0, 3.85, 0.7, 1)];
  for (const a of [-0.25, 0.78, 1.82]) f.push(...disc(1.7 * Math.cos(a), 1.7 * Math.sin(a), 0.45, 0.36, 1.3));
  f.push(seg('detail', ...flat(0, 0, 2, 1.15, -Math.PI / 4, (3 * Math.PI) / 4, 14)));
  return f;
}
/** Data, upgraded: a block ruled into cells on every face, a smaller one on it. */
function upGrid(): Face[] {
  const a = 1.4, z0 = 0.45, h = 2.7, z1 = z0 + h;
  const f: Face[] = [...box(-2, -2, 0, 4, 4, z0), ...box(-a, -a, z0, 2 * a, 2 * a, h)];
  for (const u of [-a / 3, a / 3]) {
    f.push(seg('detail', [u, a, z0], [u, a, z1]), seg('detail', [a, u, z0], [a, u, z1]), seg('detail', [u, -a, z1], [u, a, z1]), seg('detail', [-a, u, z1], [a, u, z1]));
    const z = z0 + h / 2 + (u * h) / (2 * a);
    f.push(seg('detail', [-a, a, z], [a, a, z]), seg('detail', [a, -a, z], [a, a, z]));
  }
  f.push(...box(-a / 3, -a / 3, z1, (2 * a) / 3, (2 * a) / 3, 0.9));
  return f;
}
/** Code, upgraded: a tall sheet on a foot, ruled, with a tick on it. */
function upProof(): Face[] {
  const w = 1.5, d = 0.5, z0 = 0.45, h = 3.9;
  const f: Face[] = [...box(-2, -1.4, 0, 4, 2.8, z0), ...box(-w, -d, z0, 2 * w, 2 * d, h)];
  for (const z of [3.75, 3.4, 3.05]) f.push(seg('detail', [-w + 0.35, d, z], [w - (z === 3.05 ? 1.2 : 0.35), d, z]));
  f.push(seg('shackle', [-0.75, d, 1.75], [-0.2, d, 1.1], [0.85, d, 2.45]));
  return f;
}
/** The four places' upgrades, in the order they come. */
export const UPGRADES = [upSign, upMerge, upGrid, upProof];

/** An agent: a box on four legs, a head with two eyes on it, an aerial. */
export function agent(): Face[] {
  const f: Face[] = [];
  for (const [x, y] of [[-0.85, -0.6], [0.55, -0.6], [-0.85, 0.3], [0.55, 0.3]]) f.push(...box(x, y, 0, 0.3, 0.3, 0.6));
  f.push(...box(-1, -0.75, 0.6, 2, 1.5, 1.15));
  f.push(seg('detail', [-0.7, 0.75, 1], [0.7, 0.75, 1]));
  f.push(...box(-0.7, -0.6, 1.75, 1.4, 1.2, 0.95));
  for (const x of [-0.4, 0.15]) f.push(face('solid', [[x, 0.6, 2.1], [x + 0.25, 0.6, 2.1], [x + 0.25, 0.6, 2.45], [x, 0.6, 2.45]]));
  f.push(seg('line', [0, 0, 2.7], [0, 0, 3.4]), ball([0, 0, 3.45], 0.14, 'solid'));
  return f;
}
