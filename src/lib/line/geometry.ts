// Shared geometry for the flat line figures (server markup and client code). Every corner and anchor
// sits on an 8px grid with a 4px sub-grid, in SVG user units.

/** Figure 1, the line never breaks. */
export const CHAIN = {
  w: 560, h: 112,
  y: 88, // the chain line
  block: 16, pitch: 40, units: 16, // one block plus its link every 40; 16 units cover the width and one more
  handleY: 24, markerBottom: 72, // the marker: an 8px square handle over a line that stops 8px above the blocks
  m0: 336, min: 24, max: 536, // the switch point at rest, and its range
  speed: 16, // units per second, leftward
};

/** Figure 2, signature sizes. Four trays on one baseline; dots at a 4px pitch, filled in columns. */
export const SIZES = {
  w: 560, h: 160,
  tray: 128, gap: 16, base: 152, top: 8, // tray walls from y=top to the baseline
  cols: 30, rows: 33, pitch: 4, // 990 dots per tray
  sigs: [
    { id: 'ecdsa', name: 'ECDSA', bytes: 65 },
    { id: 'bls', name: 'BLS', bytes: 96 },
    { id: 'xmss', name: 'leanXMSS', bytes: 2404 },
    { id: 'sphincs', name: 'leanSPHINCS', bytes: 7740 },
  ],
  proof: 214016, // one leanVM proof, 209 KiB
  max: 1400,
};
export const trayX = (i: number) => i * (SIZES.tray + SIZES.gap);
/** The centre of dot n in a tray: columns left to right, each column filled bottom to top. */
export const dotAt = (i: number, n: number): [number, number] => [trayX(i) + 4 + Math.floor(n / SIZES.rows) * SIZES.pitch, SIZES.base - 4 - (n % SIZES.rows) * SIZES.pitch];
/** The centre of dot n in a compact block of `cols` columns, filled in rows from the bottom left. */
export const blockDotAt = (i: number, n: number, cols: number): [number, number] => [trayX(i) + 4 + (n % cols) * SIZES.pitch, SIZES.base - 4 - Math.floor(n / cols) * SIZES.pitch];

/** Bytes and dots per tray for a block of n signatures, aggregated or not. */
export function sizesState(n: number, agg: boolean) {
  const kib = n > 1 || agg; // above one signature the scale is one dot = 1 KiB, else one dot = 8 bytes
  return SIZES.sigs.map((s) => {
    const bytes = agg && s.id === 'bls' ? 96 : agg && s.id === 'xmss' ? SIZES.proof : s.bytes * n;
    const exact = kib ? bytes / 1024 : bytes / 8;
    const dots = Math.max(1, Math.round(exact));
    return { ...s, bytes, kib, dots, shown: Math.min(dots, SIZES.cols * SIZES.rows), full: dots > SIZES.cols * SIZES.rows, block: agg && s.id === 'xmss' };
  });
}

/** Figure 3, one-time keys: an account box over a binary tree with 8 leaves. */
export const KEYS = {
  w: 400, h: 232,
  account: { x: 168, y: 8, w: 64, h: 32 },
  root: [200, 56] as [number, number],
  levels: [56, 112, 160, 208], // node y per level (root, 2 nodes, 4 nodes, 8 leaves)
  bars: [84, 136, 184], // y of the horizontal bar under each level
  xs: [[200], [104, 296], [56, 152, 248, 344], [32, 80, 128, 176, 224, 272, 320, 368]],
  leafR: 4,
};
/** The path from leaf i (0..7) up to the account, as orthogonal points. */
export function leafPath(i: number): [number, number][] {
  const pts: [number, number][] = [];
  let idx = i;
  for (let lv = 3; lv >= 1; lv--) {
    const x = KEYS.xs[lv][idx];
    const px = KEYS.xs[lv - 1][idx >> 1];
    pts.push([x, KEYS.levels[lv]], [x, KEYS.bars[lv - 1]], [px, KEYS.bars[lv - 1]]);
    idx >>= 1;
  }
  pts.push([KEYS.root[0], KEYS.account.y + KEYS.account.h]);
  return pts;
}

/** Figure 4, is my account exposed: an account box with a 12-dot key, a chain of blocks. */
export const EXPO = {
  w: 480, h: 128,
  account: { x: 16, y: 40, w: 160, h: 72 },
  key: { x: 40, y: 76, n: 12, pitch: 8 },
  chainY: 76, blocks: [216, 280, 344, 408], block: 32, chainFrom: 192, chainTo: 464,
  wire: [[96, 40], [96, 16], [424, 16], [424, 60]] as [number, number][], // account top to the newest block's top
  copy: { x: 412, y: 68, cols: 4, pitch: 8 },
};
