// The site's recurring objects for isometric figures (round 7): one scale for the whole site, in world
// units of the floor lattice (1 unit = 22px at size L). Each returns faces from src/lib/iso.ts.
//   The chain: a train of blocks (1.6 x 1.4 x 1.4) on two floor rails, joined by short 1.5px links.
//   A signature: a thin standing sheet with a notched top edge.
//   Aggregation or a proof: a press; many parts go in, one small dense slab comes out.
//   A layer of the protocol: a floor slab of a building section.
//   A gate or milestone: a gantry over the rails.
//   Memory written once / an account: a cabinet with drawers (and a slot on top).
//   A client or an implementation: a rack unit.
import { box, line, rails, face, type Face, type V3 } from './iso';

export const BLOCK: V3 = [1.6, 1.4, 1.4];

/** One block of the chain, standing at (x, y, z). */
export const block = (x: number, y: number, z = 0) => box(x, y, z, ...BLOCK);

/** The 1.5px link from a block at x to the next one `gap` further along x. */
export const link = (x: number, y: number, gap: number, z = 0): Face => ({ k: 'line', cls: 'link', d: line([x + BLOCK[0], y + BLOCK[1] / 2, z + BLOCK[2] / 2], [x + BLOCK[0] + gap, y + BLOCK[1] / 2, z + BLOCK[2] / 2]) });

/** The block positions of a train of n blocks from x along x, `gap` apart. */
export const trainXs = (n: number, x: number, gap = 0.6) => Array.from({ length: n }, (_, i) => x + i * (BLOCK[0] + gap));

/** Floor rails under a train running along x at depth y (the block's centre line), from x0 to x1. */
export const trainRails = (x0: number, x1: number, y: number, kind: 'detail' | 'draw' = 'detail') => rails([x0, y + BLOCK[1] / 2, 0], [x1, y + BLOCK[1] / 2, 0], 1, kind);

/** A gantry over rails that run along x: two posts either side at x, a beam across along y. */
export function gantry(x: number, yc: number, span = 2.2, h = 2.4, t = 0.3): Face[] {
  const y0 = yc - span / 2;
  return [
    ...box(x, y0 - t, 0, t, t, h),
    ...box(x, y0 + span, 0, t, t, h),
    ...box(x, y0 - t, h, t, span + 2 * t, t),
  ];
}

/** A gantry over rails that run along y: posts either side at y, a beam across along x. */
export function gantryY(xc: number, y: number, span = 2.2, h = 2.4, t = 0.3): Face[] {
  const x0 = xc - span / 2;
  return [
    ...box(x0 - t, y, 0, t, t, h),
    ...box(x0 + span, y, 0, t, t, h),
    ...box(x0 - t, y, h, span + 2 * t, t, t),
  ];
}

/** A rack unit (a client): a low box with vent lines on its front face. */
export function rackUnit(x: number, y: number, z: number, w = 2.4, d = 1.6, h = 0.6): Face[] {
  const vents = [0.3, 0.55].map((f) => line([x + 0.25, y + d, z + h * f + 0.08], [x + w * 0.6, y + d, z + h * f + 0.08])).join('');
  return [...box(x, y, z, w, d, h), { k: 'detail', d: vents }, { k: 'line', d: line([x + w - 0.35, y + d, z + h * 0.4], [x + w - 0.2, y + d, z + h * 0.4]) }];
}

/** A cabinet (an account, or memory written once): drawers on its front face, an optional slot on top. */
export function cabinet(x: number, y: number, z: number, w = 2.6, d = 2, h = 2.4, drawers = 3, slot = true): Face[] {
  const rows = Array.from({ length: drawers - 1 }, (_, i) => line([x, y + d, z + (h * (i + 1)) / drawers], [x + w, y + d, z + (h * (i + 1)) / drawers])).join('');
  const latches = Array.from({ length: drawers }, (_, i) => line([x + w / 2 - 0.2, y + d, z + (h * (i + 0.5)) / drawers], [x + w / 2 + 0.2, y + d, z + (h * (i + 0.5)) / drawers])).join('');
  const out: Face[] = [...box(x, y, z, w, d, h), { k: 'line', d: rows }, { k: 'line', d: latches }];
  if (slot) out.push(face('ring', [[x + w * 0.2, y + d / 2 - 0.08, z + h], [x + w * 0.8, y + d / 2 - 0.08, z + h], [x + w * 0.8, y + d / 2 + 0.08, z + h], [x + w * 0.2, y + d / 2 + 0.08, z + h]]));
  return out;
}

/** A signature: a thin sheet standing in the x-z plane, w wide and h tall, with a notch in its top
 *  edge. `cap` draws a break mark instead of the full height (two short diagonal lines across a gap). */
export function sheetUp(x: number, y: number, z: number, w: number, h: number, t = 0.12, cap?: number): Face[] {
  const nd = Math.min(0.22, h * 0.3);
  const notch = (top: number) => ({ k: 'line' as const, d: line([x + w * 0.4, y + t, z + top], [x + w * 0.5, y + t, z + top - nd]) + line([x + w * 0.5, y + t, z + top - nd], [x + w * 0.6, y + t, z + top]) });
  if (!cap || h <= cap) return [...box(x, y, z, w, t, h), notch(h)];
  // A clear gap with two parallel slashes running past both edges, so the break reads even when the
  // sheet is lit (drawn solid).
  const low = cap - 0.75, gap = 0.45;
  const slash = (dz: number) => line([x - 0.45, y + t, z + low + dz - 0.2], [x + w + 0.45, y + t, z + low + dz + 0.45]);
  return [
    ...box(x, y, z, w, t, low),
    ...box(x, y, z + low + gap, w, t, cap - low - gap),
    notch(cap),
    { k: 'line', cls: 'brk', d: slash(-0.05) + slash(gap - 0.2) },
  ];
}

/** A press: a bed, two posts and a beam across x at depth y; the head is returned apart so it can move. */
export function press(x: number, y: number, w = 2.4, d = 2, h = 2.6, z = 0) {
  return {
    // Two thin posts at the middle of the depth, so the bed stays open from the front.
    frame: [...box(x, y, z, w, d, 0.3), ...box(x, y + d / 2 - 0.15, z + 0.3, 0.3, 0.3, h), ...box(x + w - 0.3, y + d / 2 - 0.15, z + 0.3, 0.3, 0.3, h), ...box(x, y + d / 2 - 0.25, z + h + 0.3, w, 0.5, 0.3)],
    head: box(x + 0.4, y + 0.3, z + h - 0.6, w - 0.8, d - 0.6, 0.6),
  };
}

/** A floor ruler along x at depth y, from x0 to x1, with ticks at the given x positions. */
export function ruler(x0: number, x1: number, y: number, ticks: number[], tick = 0.35): Face {
  return { k: 'detail', d: line([x0, y, 0], [x1, y, 0]) + ticks.map((t) => line([t, y - tick, 0], [t, y + tick, 0])).join('') };
}

/** A small token: a low block that rides the rails. */
export const token = (x: number, y: number, z = 0) => box(x, y, z, 0.8, 0.8, 0.5);
