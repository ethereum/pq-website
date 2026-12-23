// Relock: the drawings, built from the isometric kit (src/lib/iso.ts) so they share the site's camera,
// textures and line weights. Each is a list of faces around the origin, standing on z = 0, in world
// units (a lock's cell is 1 x 1); draw.ts caches them as paths and paints them where they stand.
// A face with `cls: 'new'` is part of a replaced lock and takes the purple fills; 'acc' the accent.
//
// Each platform has its own thing to replace, so the three read apart at a glance:
//   Accounts    the homepage's padlock, small, thin and untextured  ->  the same padlock at full size and
//               weight, in purple, its keyhole (the Ethereum mark) lit: what the homepage's hero does
//   Validators  a seal (a stamp on its base)      ->  a proof block on a plinth
//   Data        a loose stack of sheets           ->  a sealed drum
// Replaced locks are taller, carry hash bits on top (drawn live by draw.ts) and change outline, so
// color is never the only signal.
import { box, disc, face, type Face, type V3 } from '../iso';
import { heroLock } from '../../figures/hero-lock';

const B = (w: number, d: number, h: number, z = 0, x = 0, y = 0) => box(x - w / 2, y - d / 2, z, w, d, h);
const tag = (f: Face[], cls: string): Face[] => f.map((x) => ({ ...x, cls }));
const seg = (k: Face['k'], pts: V3[], cls?: string): Face => ({ ...face(k, pts), cls });

type Lock = {
  old: Face[]; neu: Face[]; gone: Face[];
  /** The replaced lock's top face, for its bits (no bits where w is 0). */
  top: { w: number; d: number; h: number }; oldH: number;
  /** Drawn in other units than the board's: world units per unit of the drawing, for the new and the old. */
  k?: [number, number];
  /** The whole drawing takes the old (plain, thin) or new (purple) look: its faces carry no classes of their own. */
  whole?: boolean;
};

const rubble = (w: number, d: number): Face[] => [
  ...B(w, d, 0.07).map((f) => (f.k === 'sil' ? { ...f, k: 'dash' as const } : f)),
  seg('line', [[-w / 2, -0.04, 0.07], [-0.12, 0.07, 0.07], [0.04, -0.09, 0.07], [w / 2, 0.05, 0.07]]),
  seg('line', [[0.04, -0.09, 0.07], [0.1, d / 2, 0.07]]),
  ...B(0.13, 0.11, 0.1, 0.07, -0.16, -0.08), ...B(0.1, 0.12, 0.07, 0.07, 0.17, 0.1),
];

// The account lock is the homepage's padlock (src/figures/hero-lock.ts), the one every lock folds into
// at the ending: a body, a solid U-shaped shackle, and the Ethereum mark as its keyhole. Its body is
// 7.84 wide in its own units.
const HK = 0.086;
const padlock: Lock = {
  old: [...heroLock.coreBody, { k: 'line', d: heroLock.keyhole }, ...heroLock.coreShackle],
  neu: [...heroLock.coreBody, { k: 'solid', cls: 'bg', d: heroLock.keyhole }, { k: 'solid', cls: 'acc', d: heroLock.keyhole }, ...heroLock.coreShackle],
  gone: rubble(0.6, 0.32),
  top: { w: 0, d: 0, h: 6.3 * HK }, oldH: 6.3 * HK * heroLock.grow0,
  k: [HK, HK * heroLock.grow0], whole: true,
};

const seal: Lock = {
  old: [...disc(0, 0, 0, 0.33, 0.1), ...disc(0, 0, 0.1, 0.13, 0.26), ...disc(0, 0, 0.36, 0.22, 0.12)],
  neu: [...B(0.78, 0.78, 0.08), ...tag(B(0.56, 0.56, 0.4, 0.08), 'new'), seg('line', [[-0.28, 0.28, 0.28], [0.28, 0.28, 0.28], [0.28, -0.28, 0.28]], 'bg')],
  gone: rubble(0.6, 0.56),
  top: { w: 0.56, d: 0.56, h: 0.48 }, oldH: 0.48,
};

const sheets: Lock = {
  old: [
    ...B(0.7, 0.54, 0.05, 0, -0.03, 0.02), ...B(0.7, 0.54, 0.05, 0.08, 0.03, -0.02), ...B(0.7, 0.54, 0.05, 0.16),
    ...[-0.12, 0, 0.12].map((y) => seg('groove', [[-0.22, y, 0.21], [0.22, y, 0.21]])),
  ],
  // A drum: round where the sheets were square, so the third platform reads apart from the second.
  neu: [...disc(0, 0, 0, 0.4, 0.06), ...tag(disc(0, 0, 0.06, 0.34, 0.3), 'new'), ...disc(0, 0, 0.36, 0.09, 0.05)],
  gone: rubble(0.7, 0.54),
  top: { w: 0.5, d: 0.5, h: 0.36 }, oldH: 0.22,
};

export const LOCKS: Lock[] = [padlock, seal, sheets];

/** The diamond's plinth (the diamond itself is the Ethereum mark, drawn see-through by draw.ts). */
export const plinth: Face[] = tag(B(0.62, 0.62, 0.07), 'new');

/** One lock on its way into the padlock, at the ending. */
export const brick: Face[] = tag(B(1, 0.84, 1), 'new');

/** An AI cube, painted solid. */
export const cube: Face[] = B(0.25, 0.25, 0.25);

/** The quantum machine: a dilution refrigerator hanging from above, its plates widest at the top and
 *  the sample can at the tip. The origin is the tip. `plates` are each plate's height and radius, so
 *  the drawing can light them one by one as the clock runs. */
export const machine = (() => {
  const R = [0.42, 0.6, 0.8, 1.0, 1.2], gap = 0.92, t = 0.12, f: Face[] = [];
  const plates = R.map((r, i) => ({ z: 0.55 + i * gap, r }));
  // The sample can and the stem to the first plate.
  f.push(...disc(0, 0, 0, 0.17, 0.42), { ...seg('solid', [[-0.05, 0.17, 0.3], [0.05, 0.17, 0.3], [0.05, 0.17, 0.14], [-0.05, 0.17, 0.14]]), cls: 'acc' });
  plates.forEach(({ z, r }, i) => {
    const up = i < R.length - 1 ? gap : 40;
    f.push(...disc(0, 0, z, r, t));
    // Rods to the plate above (or out of sight), a central column, and one coil of wiring.
    for (const a of [3.3, 1.9, 0.4, 4.6]) { const x = Math.cos(a) * r * 0.78, y = Math.sin(a) * r * 0.78; f.push(seg('line', [[x, y, z + t], [x, y, z + up]])); }
    if (i < R.length - 1) {
      f.push(...disc(0, 0, z + t, 0.11, gap - t));
      f.push(seg('detail', Array.from({ length: 25 }, (_, j) => { const a = (j / 24) * Math.PI * 4 + i; return [Math.cos(a) * r * 0.42, Math.sin(a) * r * 0.42, z + t + ((gap - t) * j) / 24] as V3; })));
    }
  });
  return { faces: f, plates: plates.map((p) => ({ z: p.z + t, r: p.r })) };
})();

/** The Ethereum mark's six facets (in its 256 x 417 box) with how solid each is: the see-through diamond. */
export const GLYPH: { p: [number, number][]; a: number }[] = [
  { p: [[128, 6], [6, 212], [128, 156]], a: 0.3 },
  { p: [[128, 6], [250, 212], [128, 156]], a: 0.55 },
  { p: [[6, 212], [128, 284], [128, 156]], a: 0.55 },
  { p: [[250, 212], [128, 284], [128, 156]], a: 0.8 },
  { p: [[6, 238], [128, 310], [128, 411]], a: 0.3 },
  { p: [[250, 238], [128, 310], [128, 411]], a: 0.55 },
];
