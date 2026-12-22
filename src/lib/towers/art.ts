// Q-Day: the drawings, built from the isometric kit (src/lib/iso.ts, src/lib/iso-objects.ts)
// so they share the site's camera, textures and line weights. A drawing is a list of parts, painted in
// order; each part is a list of faces around the origin, standing on z = 0. A part can be drawn in
// other units than the board's (`k`: world units per unit of the drawing, so a kit object keeps its
// own proportions and the lines keep their weight), stand at a height (`z`), and move when its lock
// fires (`move`, in world units at full swing, or `squash` onto its foot).
// Face classes: 'new' takes the patterned purple fills, 'deep' the solid ones, 'tint' the pale one,
// 'cube' the AI's own greys, 'acc' the accent, 'pale' the color of hash bits.
//
// The board reads as the Transition page does:
//   Old lock    the homepage's padlock, small, on a foot
//   Signature   an account (a cabinet with drawers) with its signature standing in the slot
//   Press       many signatures pressed into one proof: a bed, two posts, a beam and the head
//   Hash tree   four leaves under one root, with hash bits on the root
// Each new lock is a different shape, broken ones are dashed and cracked, hardened ones stand on an
// outlined, studded base: color is never the only signal.
import { box, face, type Face, type V3 } from '../iso.ts';
import { cabinet, press as kitPress } from '../iso-objects.ts';
import { heroLock } from '../../figures/hero-lock.ts';
import type { Kind } from './tune.ts';

export type Part = { f: Face[]; k?: number; z?: number; move?: number; squash?: number };
export type Drawing = Part[];

const B = (w: number, d: number, h: number, z = 0, x = 0, y = 0) => box(x - w / 2, y - d / 2, z, w, d, h);
const tag = (f: Face[], cls: string): Face[] => f.map((x) => ({ ...x, cls }));
const seg = (k: Face['k'], pts: V3[], cls?: string): Face => ({ ...face(k, pts), cls });
const flat = (r: number, z: number, x = 0, y = 0): V3[] => [[x - r, y - r, z], [x + r, y - r, z], [x + r, y + r, z], [x - r, y + r, z]];

// ---- The old lock -------------------------------------------------------------------------------
// The homepage's padlock (src/figures/hero-lock.ts): a body, a solid U-shaped shackle, and the Ethereum
// mark as its keyhole. Its body is 7.84 wide in its own units.
const HK = 0.07;
export const oldLock: Drawing = [
  { f: [...B(0.8, 0.8, 0.08), seg('detail', [...flat(0.31, 0.08), [-0.31, -0.31, 0.08]])] },
  { f: [...heroLock.coreBody, { k: 'solid', cls: 'bg', d: heroLock.keyhole }, { k: 'line', d: heroLock.keyhole }, ...heroLock.coreShackle], k: HK, z: 0.08 },
];

// ---- The new locks ------------------------------------------------------------------------------
// Signature: the kit's cabinet (an account) at 0.28 of its size, and its signature, a thick sheet with
// a notched top edge, standing in the slot. The sheet dips into the slot as it fires.
const SK = 0.28, SIG_TOP = 1.6 * SK;
const sig: Drawing = [
  { f: B(0.84, 0.84, 0.04) },
  { f: cabinet(-1.3, -1.3, 0, 2.6, 2.6, 1.6, 3, true), k: SK, z: 0.04 },
  { f: [seg('solid', flat(1.02, 0), 'tint'), seg('line', [...flat(1.02, 0), [-1.02, -1.02, 0]])], k: SK, z: 0.04 + SIG_TOP },
  {
    f: [
      ...tag(box(-0.95, -0.24, 0, 1.9, 0.48, 2.05), 'deep'),
      seg('line', [[-0.42, 0.24, 2.05], [0, 0.24, 1.3], [0.42, 0.24, 2.05]], 'pale'),
      seg('line', [[-0.55, 0.24, 0.8], [0.55, 0.24, 0.8]], 'pale'), seg('line', [[-0.55, 0.24, 0.5], [0.2, 0.24, 0.5]], 'pale'),
    ],
    k: SK, z: 0.04 + SIG_TOP, squash: 0.2,
  },
];

// Press: the kit's press at 0.34 of its size. The bed carries a pale die, the head is the proof coming
// down, and a rod from the beam shows above the head as it drops.
const PK = 0.34;
const pressFrame = kitPress(-1.2, -1).frame; // bed, far post, near post, beam: four faces each
const press: Drawing = [
  { f: [...pressFrame.slice(0, 4), seg('solid', flat(0.72, 0.3), 'tint'), seg('line', [...flat(0.72, 0.3), [-0.72, -0.72, 0.3]])], k: PK },
  { f: pressFrame.slice(4, 8), k: PK },
  { f: [seg('line', [[0, 0, 1.16], [0, 0, 2.9]])], k: PK },
  { f: tag(box(-0.8, -0.7, 0, 1.6, 1.4, 0.6), 'new'), k: PK, z: 1.9 * PK, move: -1.5 * PK },
  { f: pressFrame.slice(8, 12), k: PK },
  { f: tag(pressFrame.slice(12, 16), 'deep'), k: PK },
];

// Hash tree: four leaves on a plate, a rod from each up to one root. The root lifts as it pulses, and
// carries the hash bits (painted live by draw.ts).
const LEAF: [number, number][] = [[-0.23, -0.23], [0.23, -0.23], [-0.23, 0.23], [0.23, 0.23]];
const ROOT_Z = 0.5, ROOT = 0.46, ROOT_H = 0.4;
const tree: Drawing = [
  { f: B(0.84, 0.84, 0.04) },
  { f: LEAF.flatMap(([x, y]) => tag(B(0.22, 0.22, 0.2, 0.04, x, y), 'new')) },
  { f: LEAF.map(([x, y]) => seg('line', [[x, y, 0.24], [x * 0.55, y * 0.55, ROOT_Z + 0.02]])) },
  { f: tag(B(ROOT, ROOT, ROOT_H), 'new'), z: ROOT_Z, move: 0.06 },
];

export const TOWER: Record<Kind, { parts: Drawing; /** Where cubes sit and marks float, from the foot. */ top: number; /** The face that carries hash bits: its height and half its width. */ bits?: { z: number; r: number } }> = {
  sig: { parts: sig, top: 0.52 },
  press: { parts: press, top: 1.1 },
  tree: { parts: tree, top: ROOT_Z + ROOT_H, bits: { z: ROOT_Z + ROOT_H, r: 0.17 } },
};
export const OLD_TOP = 0.08 + 6.3 * HK;

/** A hardened lock stands on this: a tall base with a stud at each corner, outlined in the accent. */
export const HARD_H = 0.14;
export const hardBase: Drawing = [
  { f: tag(B(0.98, 0.98, HARD_H), 'hard') },
  { f: [[-0.4, -0.4], [0.4, -0.4], [-0.4, 0.4], [0.4, 0.4]].flatMap(([x, y]) => tag(B(0.1, 0.1, 0.05, HARD_H, x, y), 'deep')) },
];

/** A broken lock: its foot, dashed and cracked, and what is left of it. */
export const rubble: Drawing = [{
  f: [
    ...B(0.8, 0.8, 0.08).map((f) => (f.k === 'sil' ? { ...f, k: 'dash' as const } : f)),
    seg('line', [[-0.32, -0.16, 0.08], [-0.08, -0.1, 0.08], [-0.04, 0.1, 0.08], [0.14, 0.06, 0.08], [0.32, 0.22, 0.08]]),
    seg('line', [[-0.04, 0.1, 0.08], [-0.2, 0.32, 0.08]]), seg('line', [[0.14, 0.06, 0.08], [0.26, -0.26, 0.08]]),
    ...B(0.16, 0.12, 0.11, 0.08, -0.18, -0.2), ...B(0.11, 0.14, 0.07, 0.08, 0.2, 0.16),
  ],
}];

/** An AI cube, in its own greys, with two eyes on the face to the left. */
export const cube: Face[] = [
  ...tag(B(1, 1, 1), 'cube'),
  ...[-0.3, 0.08].map((x) => seg('solid', [[x, 0.5, 0.5], [x + 0.2, 0.5, 0.5], [x + 0.2, 0.5, 0.72], [x, 0.5, 0.72]], 'ki')),
];

/** A block from the live chain, on its way to the tray. */
export const coin: Face[] = tag(B(1, 1, 0.8), 'new');

/** The glyph's plate: two steps, with a pale seat marked on the upper one (the glyph is the Ethereum mark, drawn see-through by draw.ts). */
export const PLATE_H = 0.24;
export const plate: Drawing = [{
  f: [...B(0.9, 0.9, 0.12), ...B(0.66, 0.66, 0.12, 0.12), seg('solid', flat(0.22, PLATE_H), 'tint'), seg('line', [...flat(0.22, PLATE_H), [-0.22, -0.22, PLATE_H]])],
}];

export { machine, brick } from '../relock/art.ts';
