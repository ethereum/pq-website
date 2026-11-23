// /transition/: one figure in each of the four layer blocks. Hover lifts the part being replaced.
import { box, slab, key, chainLink, disc, tileGrid, line, corners, type Face, type V3 } from '../lib/iso';
import { up, type Figure, type Part, type State } from './types';

// Accounts: a key ring. The old key leaves through a frame-shaped slot; a new key comes in the same way.
const FX = 24; // the frame stands across the key's way out
const post = (y: number) => box(FX, y, 0, 1.2, 1.2, 6);
export const layerAccounts: Figure = {
  name: 'layer-accounts',
  focus: 'old',
  caption: 'The account stays. Its key changes.',
  status: { brief: 'eip8141', label: 'Scheduled for Hegotá' },
  title: 'Accounts: a key swapped through a frame',
  desc: 'A key ring holding an old key, and a frame-shaped slot further along. Playing it slides the old key out through the slot, then brings a new key in through the same slot and onto the ring: the account stays, its key changes.',
  parts: [
    { id: 'ring', faces: [chainLink(3.4, 4.4, 0, 6.4, 6.4, 0.7)] },
    { id: 'post-back', faces: post(0.4) },
    { id: 'old', faces: key(6.2, 2.7, 0, 10), label: 'The old key: ECDSA' },
    { id: 'new', faces: key(6.2, 2.7, 0, 10), label: 'The new key' },
    { id: 'frame', faces: [...post(7.6), ...box(FX, 0.4, 6, 1.2, 8.4, 1.2)], label: 'The slot: a frame transaction' },
  ],
  bounds: corners(0, 0, 0, 48, 9, 8),
  rest: { label: 'One account, one key on the ring', lit: ['old'], hide: ['new'], move: { new: [30, 0, 0] } },
  preview: { label: 'The old key: ECDSA', lit: ['old'], hide: ['new'], move: { old: up(1.2), new: [30, 0, 0] } },
  play: [
    { label: 'The old key leaves through the frame-shaped slot', move: { old: [16, 0, 0], new: [30, 0, 0] }, hide: ['new'], lit: ['old'], ms: 1000 },
    { label: 'Out', move: { old: [30, 0, 0], new: [30, 0, 0] }, hide: ['old'], lit: ['new'], ms: 700 },
    { label: 'A new key comes in the same way. Same account, new key', move: { old: [30, 0, 0] }, hide: ['old'], lit: ['new'], ms: 1200 },
  ],
};

// Consensus: many small vote tiles slide together and merge into one small proof block.
const COLS = 6, ROWS = 4, PITCH = 3, T = 2;
const center: V3 = [((COLS - 1) * PITCH + T) / 2, ((ROWS - 1) * PITCH + T) / 2, 0];
const tiles: { id: string; at: V3 }[] = [];
for (let s = 0; s <= COLS + ROWS; s++) for (let i = 0; i < COLS; i++) { const j = s - i; if (j >= 0 && j < ROWS) tiles.push({ id: `t${i}-${j}`, at: [i * PITCH, j * PITCH, 0] }); }
const gather = (f: number) => Object.fromEntries(tiles.map((t) => [t.id, [(center[0] - t.at[0] - T / 2) * f, (center[1] - t.at[1] - T / 2) * f, 0] as V3]));
export const layerConsensus: Figure = {
  name: 'layer-consensus',
  focus: 't0-0',
  caption: 'Bigger signatures, merged into one proof.',
  status: { brief: 'leanvm', label: 'In prototype' },
  title: 'Consensus: votes merged into one proof',
  desc: 'Twenty-four small tiles, one per validator vote, each with its own signature. Playing it slides the tiles together into the middle, where they merge into one small proof block that stands for all of them.',
  parts: [
    ...tiles.map((t) => ({ id: t.id, faces: box(...t.at, T, T, 0.8), label: 'One vote, one signature' })),
    { id: 'proof', faces: box(center[0] - 1.6, center[1] - 1.6, 0, 3.2, 3.2, 3.2), label: 'One proof for all the votes' },
  ],
  bounds: corners(0, 0, 0, COLS * PITCH, ROWS * PITCH, 6),
  rest: { label: 'Many votes, each with its own signature', hide: ['proof'], lit: ['t0-0'] },
  preview: { label: 'Each vote carries a signature to check', hide: ['proof'], lit: ['t0-0'], move: Object.fromEntries(tiles.map((t) => [t.id, up(0.8)])) },
  play: [
    { label: 'The votes slide together', move: gather(0.85), hide: ['proof'], lit: ['t0-0'], ms: 1300 },
    { label: 'Aggregated: one small proof stands for all of them', move: gather(1), hide: tiles.map((t) => t.id), lit: ['proof'], ms: 800 },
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

// Code: a row of client boxes; a proof stamp presses each in turn.
const N = 4, PITCH_C = 7;
const stamp: Face[] = [...box(3.8, 3.2, 10.4, 1.4, 1.4, 3), ...box(2, 1.6, 9, 5, 4.8, 1.4)];
const press = (i: number): State[] => [
  { label: `Proof checked: client ${i + 1} of ${N}`, move: { stamp: [i * PITCH_C, 0, -4.4] }, lit: [`c${i}`], ms: 380 },
  { label: i < N - 1 ? `Proof checked: client ${i + 1} of ${N}` : 'Every client checked against the same proof', move: { stamp: [Math.min(i + 1, N - 1) * PITCH_C, 0, i < N - 1 ? 0 : 0] }, lit: [`c${i}`], ms: 380 },
];
export const layerCode: Figure = {
  name: 'layer-code',
  focus: 'stamp',
  caption: 'One specification, many clients, flaws found and fixed.',
  status: { brief: 'ethlib' },
  title: 'Code: each client checked by proof',
  desc: 'Four boxes stand in a row, one per client implementation, with a stamp above the first. Playing it presses the stamp onto each box in turn: every client is checked against the same proof.',
  parts: [
    { id: 'base', faces: slab(0, 0, 0, N * PITCH_C + 2, 8, 0.6) },
    ...Array.from({ length: N }, (_, i): Part => ({ id: `c${i}`, faces: box(2 + i * PITCH_C, 2, 0.6, 5, 4, 4), label: `Client ${i + 1}` })),
    { id: 'stamp', faces: stamp, label: 'A proof: formal verification' },
  ],
  bounds: corners(0, 0, 0, N * PITCH_C + 2, 8, 15),
  rest: { label: 'Many clients, one protocol', lit: ['stamp'] },
  preview: { label: 'A proof: formal verification', lit: ['stamp'], move: { stamp: up(1.4) } },
  play: Array.from({ length: N }, (_, i) => press(i)).flat(),
};
