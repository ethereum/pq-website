// /transition/: one figure in each of the four layer blocks. Hover lifts the part being replaced.
import { box, slab, lock, frame, sheet, disc, tileGrid, line, corners, type V3 } from '../lib/iso';
import { up, type Figure, type Part, type State } from './types';

// Accounts: an account box stays in place. A rectangular frame slides over it, lifts the old lock out
// and seats a new one, then slides away.
const AW = 10, AD = 10, AH = 6;
const lockAt: [number, number, number] = [2.8, 3.9, AH];
const ring = frame(-1.2, -1.2, AH - 1.4, AW + 2.4, AD + 2.4);
const FR: V3 = [18, 0, 0]; // where the frame waits, beside the account
const withFrame = (v: V3) => ({ 'frame-back': v, 'frame-front': v });
export const layerAccounts: Figure = {
  name: 'layer-accounts',
  focus: 'old',
  caption: 'The account stays. Its key changes.',
  status: { brief: 'eip8141', label: 'Scheduled for Hegotá' },
  note: 'Signature scheme still being compared.',
  title: 'Accounts: same account, new lock',
  desc: 'An account drawn as a box with a lock on top, the ECDSA key. A rectangular frame, the frame transaction, slides over the box, lifts the old lock out and seats a new one, then slides away. The account itself never moves.',
  parts: [
    { id: 'frame-back', faces: ring.back },
    { id: 'account', faces: box(0, 0, 0, AW, AD, AH), label: 'The account: it stays' },
    { id: 'old', faces: lock(...lockAt), label: 'The old lock: ECDSA' },
    { id: 'new', faces: lock(...lockAt), label: 'The new lock: a post-quantum scheme' },
    { id: 'frame-front', faces: ring.front, label: 'A frame transaction' },
  ],
  bounds: corners(-1.2, -1.2, 0, AW + 2.4 + FR[0], AD + 2.4, AH + 11),
  rest: { label: 'One account, one lock', lit: ['old'], hide: ['new'], move: { ...withFrame(FR), new: up(7) } },
  play: [
    { label: 'A frame slides over the account', move: { ...withFrame([0, 0, 0]), new: up(7) }, hide: ['new'], lit: ['old'], ms: 900 },
    { label: 'It lifts the old lock out', move: { ...withFrame(up(5)), old: up(5), new: up(7) }, hide: ['new'], lit: ['old'], ms: 700 },
    { label: 'A new lock is seated', move: { ...withFrame([0, 0, 0]), old: up(9) }, hide: ['old'], lit: ['new'], ms: 900 },
    { label: 'Same account, new lock', move: { ...withFrame(FR), old: up(9) }, hide: ['old'], lit: ['new'], ms: 800 },
  ],
};

// Consensus (staged): votes as tiles, BLS-sized; the tiles grow to post-quantum size; then they merge
// into one proof block. Tile sides scale with the cube root of the signature size (96 and 2,404 bytes).
const COLS = 4, ROWS = 3, PITCH = 5;
const SMALL = 1.2, BIG = SMALL * Math.cbrt(2404 / 96);
const center: V3 = [((COLS - 1) * PITCH) / 2, ((ROWS - 1) * PITCH) / 2, 0];
const cells: { id: string; at: V3 }[] = [];
for (let s2 = 0; s2 <= COLS + ROWS; s2++) for (let i2 = 0; i2 < COLS; i2++) { const j2 = s2 - i2; if (j2 >= 0 && j2 < ROWS) cells.push({ id: `${i2}-${j2}`, at: [i2 * PITCH, j2 * PITCH, 0] }); }
const tile = (at: V3, sz: number) => box(at[0] - sz / 2, at[1] - sz / 2, 0, sz, sz, sz * 0.5);
const gather = Object.fromEntries(cells.map((c) => [`b${c.id}`, [(center[0] - c.at[0]) * 0.85, (center[1] - c.at[1]) * 0.85, 0] as V3]));
const smallIds = cells.map((c) => `s${c.id}`);
const bigIds = cells.map((c) => `b${c.id}`);
export const layerConsensus: Figure = {
  name: 'layer-consensus',
  focus: `b${cells[0].id}`,
  caption: 'Bigger signatures, merged into one proof.',
  status: { brief: 'leanvm', label: 'In prototype' },
  title: 'Consensus: votes grow, then merge into one proof',
  desc: 'Twelve tiles, one per validator vote, drawn at the size of a BLS signature, 96 bytes each. They grow to the size of a post-quantum leanXMSS signature, 2,404 bytes each, then slide together and merge into one proof block.',
  parts: [
    ...cells.map((c) => ({ id: `s${c.id}`, faces: tile(c.at, SMALL), label: 'A vote: a BLS signature, 96 bytes' })),
    ...cells.map((c) => ({ id: `b${c.id}`, faces: tile(c.at, BIG), label: 'A vote: a leanXMSS signature, 2,404 bytes' })),
    { id: 'proof', faces: box(center[0] - 2, center[1] - 2, 0, 4, 4, 4), label: 'One proof for all the votes' },
  ],
  bounds: corners(-BIG / 2, -BIG / 2, 0, (COLS - 1) * PITCH + BIG, (ROWS - 1) * PITCH + BIG, 5),
  rest: { label: '96 bytes each: BLS votes today', hide: [...bigIds, 'proof'], lit: [smallIds[0]] },
  play: [
    { label: '96 bytes each: BLS votes today', hide: [...bigIds, 'proof'], lit: [smallIds[0]], ms: 500 },
    { label: '2,404 bytes each: the same votes with post-quantum signatures', hide: [...smallIds, 'proof'], lit: [bigIds[0]], ms: 900 },
    { label: 'They slide together', move: gather, hide: [...smallIds, 'proof'], lit: [bigIds[0]], ms: 1000 },
    { label: 'One proof stands for all of them', move: gather, hide: [...smallIds, ...bigIds], lit: ['proof'], ms: 700 },
  ],
  stages: [
    { label: '96 bytes each', state: 0 },
    { label: '2,404 bytes each', state: 1 },
    { label: 'One proof', state: 3 },
  ],
};

// Data: a grid of blob cells under a round seal. The seal is replaced by a small hash tree drawing up from the cells.
const leaves: V3[] = [[3, 3, 0.6], [3, 9, 0.6], [9, 3, 0.6], [9, 9, 0.6]];
const mids: V3[] = [[3, 6, 5], [9, 6, 5]];
const root: V3 = [6, 6, 9];
const treeLines = [line(leaves[0], mids[0]), line(leaves[1], mids[0]), line(leaves[2], mids[1]), line(leaves[3], mids[1]), line(mids[0], root), line(mids[1], root)].join('');
export const layerData: Figure = {
  name: 'layer-data',
  focus: 'seal',
  caption: 'The data stays. Its seal becomes a hash.',
  status: { brief: 'eip8479', label: 'Draft proposal (EIP-8479)' },
  title: 'Data: the seal replaced by a hash tree',
  desc: 'A grid of blob cells with a round seal on top, the KZG commitment. Playing it lifts the seal away and draws a small hash tree up from the cells to a single root in its place.',
  parts: [
    { id: 'cells', faces: tileGrid(0, 0, 0, 6, 6, 2, 0.6), label: 'Blob data' },
    { id: 'seal', faces: disc(6, 6, 0.6, 3.2, 0.8), label: 'The seal to replace: KZG' },
    { id: 'tree', faces: [{ k: 'draw', d: treeLines }] },
    { id: 'root', faces: box(root[0] - 0.8, root[1] - 0.8, root[2], 1.6, 1.6, 1.6), label: 'The new commitment: a hash root' },
  ],
  bounds: corners(0, 0, 0, 12, 12, 12),
  rest: { label: 'Blob data under a round seal', lit: ['seal'], hide: ['root'], draw: { tree: 0 } },
  preview: { label: 'The seal to replace: KZG', lit: ['seal'], hide: ['root'], draw: { tree: 0 }, move: { seal: up(1.4) } },
  play: [
    { label: 'The seal lifts away', move: { seal: up(7) }, hide: ['seal', 'root'], draw: { tree: 0 }, ms: 800 },
    { label: 'A hash tree draws up from the cells', move: { seal: up(7) }, hide: ['seal', 'root'], draw: { tree: 1 }, ms: 1500 },
    { label: 'One hash root seals the data', move: { seal: up(7) }, hide: ['seal'], draw: { tree: 1 }, lit: ['root'], ms: 500 },
  ],
};

// Code: one specification sheet in the middle (EthLib) sends test tiles to four client boxes; a
// scanner sweeps the boxes, finds a crack in one, and the crack closes. No client is shown as proven.
const CX = [0, 7, 21, 28]; // client boxes left and right of the sheet
const SX = 13.5; // the sheet
const crackAt = 2; // the client where a flaw is found
const cx0 = CX[crackAt];
const crack = [line([cx0 + 1.2, 6, 4.3], [cx0 + 2.2, 6, 3.2]), line([cx0 + 2.2, 6, 3.2], [cx0 + 1.6, 6, 2.4]), line([cx0 + 1.6, 6, 2.4], [cx0 + 2.8, 6, 1.2])].join('');
const tileTo = (k: number): V3 => [CX[k] + 2 - (SX + 1.5), 0, 4.6 - 0.9];
const tilesAt = (f: number) => Object.fromEntries(CX.map((_, k) => [`t${k}`, tileTo(k).map((v) => v * f) as V3]));
const scan = (k: number): V3 => [CX[k] - CX[0], 0, 0];
// The scanner is a gantry over the boxes: a leg behind them, a leg in front, a bar across the top.
const G0 = CX[0] + 1.6;
export const layerCode: Figure = {
  name: 'layer-code',
  focus: 'spec',
  caption: 'One specification, many clients, flaws found and fixed.',
  status: { brief: 'ethlib' },
  title: 'Code: one specification, many clients',
  desc: 'A specification sheet, EthLib, stands between four client boxes and sends each a test tile. A scanner sweeps the boxes, finds a crack in one, and the crack closes. The other clients are not shown as proven.',
  parts: [
    { id: 'base', faces: slab(-1, 1, 0, 35, 6, 0.6) },
    { id: 'scan-back', faces: box(G0, 0, 0.6, 0.8, 0.8, 6.2) },
    ...CX.slice(0, 2).map((x, k): Part => ({ id: `c${k}`, faces: box(x, 2, 0.6, 4, 4, 4), label: `Client ${k + 1}` })),
    { id: 'spec', faces: [...box(SX, 2.5, 0.6, 3, 3, 0.4), ...sheet(SX - 0.2, 2.3, 1, 3.4, 3.4)], label: 'One specification: EthLib' },
    ...CX.map((_, k): Part => ({ id: `t${k}`, faces: box(SX + 1, 3.5, 1.4, 1, 1, 0.6) })),
    ...CX.slice(2).map((x, k): Part => ({ id: `c${k + 2}`, faces: box(x, 2, 0.6, 4, 4, 4), label: `Client ${k + 3}` })),
    { id: 'crack', faces: [{ k: 'draw', d: crack }], label: 'A flaw found' },
    { id: 'scanner', faces: [...box(G0, 7.2, 0.6, 0.8, 0.8, 6.2), ...box(G0, 0, 6.8, 0.8, 8, 0.6)], label: 'Testing and AI-assisted review' },
  ],
  bounds: corners(-1, 0, 0, 35, 8, 8.5),
  rest: { label: 'One specification, four clients', lit: ['spec'], hide: CX.map((_, k) => `t${k}`), draw: { crack: 0 } },
  play: [
    { label: 'The specification sends the same tests to every client', move: tilesAt(1), lit: ['spec'], draw: { crack: 0 }, ms: 900 },
    { label: 'A scanner sweeps the clients', move: { ...tilesAt(1), scanner: scan(1), 'scan-back': scan(1) }, hide: CX.map((_, k) => `t${k}`), lit: ['spec'], draw: { crack: 0 }, ms: 700 },
    { label: 'A flaw found in one client', move: { ...tilesAt(1), scanner: scan(crackAt), 'scan-back': scan(crackAt) }, hide: CX.map((_, k) => `t${k}`), lit: [`c${crackAt}`], draw: { crack: 1 }, ms: 800 },
    { label: 'Fixed. The sweep goes on: no client is proven by this alone', move: { ...tilesAt(1), scanner: scan(3), 'scan-back': scan(3) }, hide: CX.map((_, k) => `t${k}`), lit: ['spec'], draw: { crack: 0 }, ms: 900 },
  ],
};
