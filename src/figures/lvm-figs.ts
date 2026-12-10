// leanVM explainer, one figure per section (round 7, redrawn in commit 3 with the shared objects). Numbers are the draft's
// (src/content/explainers/_leanvm/part1.mdx and part2.mdx), carried exactly. leanVM is a prototype.
import { box, slab, line, disc, face, tileGrid, rails, type Face, type V3 } from '../lib/iso';
import { sheetUp } from '../lib/iso-objects';
import { up, type Figure, type Part, type State } from './types';

const X = (dx: number, dz = 0): V3 => [dx, 0, dz];
const Y = (dy: number): V3 => [0, dy, 0];
const SUP = ['⁰', '¹', '²', '³', '⁴', '⁵', '⁶', '⁷'];

// ---------------------------------------------------------------------------------------------
// Section 3, "The machine": two register columns with readout windows, and the running example's eight
// memory cells as a cabinet of drawers with latches. SET writes 6 into cell g²: its drawer slides in
// and the latch drops. A second write to the same drawer bounces back a little and stops.
const CC = 3.2, CR = 1.4; // a drawer cell's width and height on the cabinet front
const CAB_W = 2 * CC, CAB_H = 4 * CR, CAB_D = 3;
// Cells g⁰ to g⁷, two to a row, from the top.
const cell = (i: number) => ({ x: (i % 2) * CC, z: CAB_H - (Math.floor(i / 2) + 1) * CR });
const CELL = 2;
const g2 = cell(CELL);
const OUT = 1.6; // how far the open drawer stands out
const cabFront = (): Face[] => {
  const y = CAB_D;
  const rows = [1, 2, 3].map((r) => line([0, y, r * CR], [CAB_W, y, r * CR])).join('') + line([CC, y, 0], [CC, y, CAB_H]);
  const latches = Array.from({ length: 8 }, (_, i) => i).filter((i) => i !== CELL).map((i) => {
    const c = cell(i);
    return line([c.x + CC / 2 - 0.35, y, c.z + CR * 0.62], [c.x + CC / 2 + 0.35, y, c.z + CR * 0.62]);
  }).join('');
  return [...box(0, 0, 0, CAB_W, CAB_D, CAB_H), { k: 'line', d: rows }, { k: 'line', d: latches }];
};
// The drawer of cell g²: a box while it stands open, and, once closed, its front panel flush with the
// cabinet's front (a closed box would paint its top over the cabinet).
const drawerFaces = box(g2.x + 0.12, CAB_D - 2.4, g2.z + 0.1, CC - 0.24, 2.4, CR - 0.2);
const frontFaces: Face[] = [
  face('line', [[g2.x + 0.12, CAB_D, g2.z + 0.1], [g2.x + CC - 0.12, CAB_D, g2.z + 0.1], [g2.x + CC - 0.12, CAB_D, g2.z + CR - 0.1], [g2.x + 0.12, CAB_D, g2.z + CR - 0.1], [g2.x + 0.12, CAB_D, g2.z + 0.1]]),
  { k: 'line', d: line([g2.x + CC / 2 - 0.35, CAB_D, g2.z + CR * 0.35], [g2.x + CC / 2 + 0.35, CAB_D, g2.z + CR * 0.35]) },
];
const latchFaces = box(g2.x + CC / 2 - 0.4, CAB_D, g2.z + CR * 0.55, 0.8, 0.2, 0.3);
const valueFaces = box(g2.x + CC / 2 - 0.55, CAB_D - 1.7, g2.z + CR - 0.1, 1.1, 1.1, 1.1); // on the open drawer
const knock = box(g2.x + CC / 2 - 0.55, CAB_D + 0.05, g2.z + 0.15, 1.1, 1.1, 1.1); // the second write, at the drawer's front
const register = (x: number): Face[] => {
  const y = 2.2, w = 2.6, h = CAB_H;
  const win = [[x + 0.45, y, h - 1.9], [x + w - 0.45, y, h - 1.9], [x + w - 0.45, y, h - 0.6], [x + 0.45, y, h - 0.6]] as V3[];
  return [...box(x, 0, 0, w, y, h), face('groove', [...win, win[0]])];
};
const OPEN: V3 = [0, OUT, 0];
const BOUNCE = 0.35; // about 4px at this size
export const lvmMachine: Figure = {
  name: 'lvm-machine',
  title: 'Registers, and memory written once',
  desc: 'Two registers, pc and fp, stand as columns with readout windows. Beside them is a cabinet of eight drawers, each with a latch: the running example’s memory cells g⁰ to g⁷. The drawer of cell g² stands open. SET writes the value 6 into it. The drawer slides in and its latch drops, so memory is written once. A second write comes at the same drawer, bounces back and stops. Once a cell is set, an instruction can only check it.',
  parts: [
    { id: 'pc', faces: register(-7), label: 'pc, the program counter: the address of the next instruction' },
    { id: 'fp', faces: register(-3.7), label: 'fp, the frame pointer: the base of the current function’s cells' },
    { id: 'cab', faces: cabFront(), label: 'Memory: eight cells, g⁰ to g⁷' },
    { id: 'm2f', faces: frontFaces, label: 'Memory cell g²' },
    { id: 'm2', faces: drawerFaces, label: 'Memory cell g²' },
    { id: 'v1', faces: valueFaces, label: 'The value 6, written by SET' },
    { id: 'lock', faces: latchFaces, label: 'Written once: fixed for the whole run' },
    { id: 'v2', faces: knock, label: 'A second write to cell g²' },
  ],
  rest: { label: 'Two registers, pc and fp, and eight memory cells, all unset', hide: ['v1', 'v2', 'lock', 'm2f'], move: { m2: OPEN, v1: [0, OUT, 4], v2: [0, 3.5, 0], lock: up(0.8) } },
  focus: 'cab',
  play: [
    { label: 'SET writes 6 into cell g²', hide: ['v2', 'lock', 'm2f'], move: { m2: OPEN, v1: OPEN, v2: [0, 3.5, 0], lock: up(0.8) }, lit: ['v1'], ms: 700 },
    { label: 'The drawer slides in and its latch drops: memory is written once', hide: ['v1', 'v2', 'm2'], move: { v2: [0, 3.5, 0] }, lit: ['lock'], ms: 650 },
    { label: 'A second write to cell g² comes at the drawer', move: {}, hide: ['v1', 'm2'], lit: ['v2'], ms: 600 },
    { label: 'It bounces back and stops: once a cell is set, an instruction can only check it', move: { v2: [0, BOUNCE, 0] }, hide: ['v1', 'm2'], lit: ['lock'], ms: 300 },
  ],
  caption: 'Memory is written once. After that, an instruction can only check it.',
  status: { brief: 'leanvm' },
};

// ---------------------------------------------------------------------------------------------
// Section 6, "The bus": a conveyor loop carries push tokens (raised blocks) and pull tokens (recessed
// slots, plates with a slot cut in) into a tray, where each push meets the pull with the same tuple and
// both cancel: the tray ends empty. Stage 2 runs again with one forged block, which nothing pulls: it
// is left behind in the tray and stays lit.
const BL = 30, BW = 7, BT = 2.6; // belt length, width, top
const TX = 31, SLOT = 3.25, NSLOT = 4;
const slotC = (k: number) => TX + SLOT * (k + 0.5);
const push = (cx: number) => box(cx - 0.9, 1.0, BT, 1.8, 1.8, 1.8);
const pull = (cx: number): Face[] => [
  ...box(cx - 1.2, 3.9, BT, 2.4, 2.4, 0.3),
  face('ring', [[cx - 0.7, 4.4, BT + 0.3], [cx + 0.7, 4.4, BT + 0.3], [cx + 0.7, 5.8, BT + 0.3], [cx - 0.7, 5.8, BT + 0.3]]),
];
const PAIRS = [{ p: 3, q: 7 }, { p: 11, q: 15 }, { p: 19, q: 23 }];
const FORGED = 27;
const tokens = (set: string): (Part & { to: V3 })[] =>
  PAIRS.flatMap(({ p, q }, k) => [
    { id: `${set}p${k}`, faces: push(p), label: 'A push: a tuple a row puts on the bus', to: X(slotC(k) - p) },
    { id: `${set}q${k}`, faces: pull(q), label: 'A pull: a tuple a row takes off the bus', to: X(slotC(k) - q) },
  ]);
const setA = tokens('a');
const setB = [...tokens('b'), { id: 'forged', faces: push(FORGED), label: 'A forged tuple: nothing pulls it', to: X(slotC(3) - FORGED) }];
const idsA = setA.map((t) => t.id), idsB = setB.map((t) => t.id);
const inTray = (set: (Part & { to: V3 })[]) => Object.fromEntries(set.map((t) => [t.id, t.to]));
const trayGrooves = Array.from({ length: NSLOT - 1 }, (_, k) => line([TX + SLOT * (k + 1), 0, BT], [TX + SLOT * (k + 1), BW, BT])).join('');
// The loop: the belt's top run, its return run underneath, and a roller at each end.
const belt: Face[] = [
  ...box(0.8, 0.4, 0.3, BL - 1.6, BW - 0.8, 0.5),
  ...disc(1.4, BW / 2, 0, 1.3, 0.5),
  ...box(0, 0, 1.8, BL, BW, 0.8),
  { k: 'groove', d: Array.from({ length: 6 }, (_, i) => line([(i + 1) * 5, 0, BT], [(i + 1) * 5, BW, BT])).join('') },
];
export const lvmBus: Figure = {
  name: 'lvm-bus',
  readout: {},
  title: 'The bus balances, or it does not',
  desc: 'A conveyor loop carries push tokens, drawn as raised blocks, and pull tokens, drawn as plates with a recessed slot, into a tray at its end. In the tray each push lands beside the pull with the same tuple, and the pair cancels. The tray ends empty, and the bus balances. Stage 2 runs the same loop with one forged block that nothing pulls. Every other pair cancels, and the forged block is left behind in the tray, lit.',
  parts: [
    { id: 'belt', faces: belt, label: 'The bus: every row’s pushes and pulls' },
    { id: 'tray', faces: [...box(TX, 0, 0, SLOT * NSLOT, BW, BT), { k: 'groove', d: trayGrooves }], label: 'The tray: matching pushes and pulls cancel' },
    ...setA.map(({ to: _to, ...p }) => p),
    ...setB.map(({ to: _to, ...p }) => p),
  ],
  rest: { label: 'Rows push tuples on; others pull them off', hide: idsB },
  focus: 'tray',
  play: [
    { label: 'Each push meets the pull with its tuple', move: inTray(setA), hide: idsB, ms: 1000 },
    { label: 'Tray empty: the bus balances', move: inTray(setA), hide: [...idsA, ...idsB], lit: ['tray'], ms: 500 },
    { label: 'Again, with one forged tuple', move: inTray(setA), hide: idsA, lit: ['forged'], ms: 400 },
    { label: 'The pairs ride to the end', move: { ...inTray(setA), ...inTray(setB) }, hide: idsA, lit: ['forged'], ms: 1000 },
    { label: 'One block left: the bus does not balance', move: { ...inTray(setA), ...inTray(setB) }, hide: [...idsA, ...idsB.filter((id) => id !== 'forged')], lit: ['forged'], ms: 500 },
  ],
  stages: [
    { label: 'Honest run: the tray ends empty', state: 1 },
    { label: 'One forged tuple: one block stays', state: 4 },
  ],
  caption: 'Every push meets its pull. One forged tuple, and the bus does not balance.',
  status: { brief: 'leanvm' },
};

// ---------------------------------------------------------------------------------------------
// Section 9, "Committing to the tables": the columns of Figure 24 (heights 8, 8, 4, 2, 2 and 1) stand
// as slabs, one row each, one cell per value. They slide end to end onto one rail, largest first,
// padded with zeros to 32; then a hash tree grows up from the vector to one root. The tree is drawn
// straight over the vector, a simplification: leanVM first encodes the vector in 64 lanes and builds
// its Merkle tree over the columns of that matrix (Figure 27).
const C = 1.2, RY = 1.8, SH = 1.6, ST = 0.6; // cell width, row pitch, slab height and thickness
const HEIGHTS = [8, 8, 4, 2, 2, 1];
const OFFS = [0, 8, 16, 20, 22, 24];
const VY = HEIGHTS.length * RY;
const N = 32, USED_CELLS = 25;
const S = 1.2; // node size
const LZ = [3.0, 5.6, 8.2, 10.8];
const standingSlab = (x: number, y: number, cells: number, h = SH): Face[] => [
  ...box(x, y, 0, cells * C, ST, h),
  { k: 'line', d: Array.from({ length: cells - 1 }, (_, i) => line([x + (i + 1) * C, y + ST, 0], [x + (i + 1) * C, y + ST, h])).join('') },
];
const node = (cx: number, z: number) => box(cx - S / 2, VY + ST / 2 - S / 2, z, S, S, S);
const level = (l: number) => Array.from({ length: 8 >> l }, (_, k) => ((4 << l) * k + (2 << l)) * C);
const rod = (cx: number, z0: number, px: number, z1: number) => line([cx, VY + ST / 2, z0], [px, VY + ST / 2, z1]);
const rodsUp = (l: number) => level(l).map((cx, k) => rod(cx, LZ[l] + S, level(l + 1)[k >> 1], LZ[l + 1])).join('');
const stems = level(0).map((cx) => rod(cx, SH, cx, LZ[0])).join('');
const treeIds = ['L0', 'L1', 'L2', 'root'];
const onRail = Object.fromEntries(OFFS.map((o, r) => [`c${r}`, [o * C, VY - r * RY, 0] as V3]));
export const lvmCommit: Figure = {
  name: 'lvm-commit',
  title: 'Columns into one vector, one root',
  desc: 'Six table columns of heights 8, 8, 4, 2, 2 and 1 stand as slabs, one cell per value, as in the draft’s Figure 24. They slide end to end onto one rail, largest first, each starting at a multiple of its own height. Low zero cells pad the vector to 32. Then a hash tree grows up from the vector, pair by pair, to a single root: the commitment. The tree is simplified: leanVM first encodes the vector in 64 lanes and builds its Merkle tree over the columns of that matrix.',
  parts: [
    { id: 'rail', faces: [rails([-0.6, VY + ST / 2, 0], [N * C + 0.6, VY + ST / 2, 0], 1.4)] },
    ...HEIGHTS.map((h, r): Part => ({ id: `c${r}`, faces: standingSlab(0, r * RY, h), label: `A column of ${h} value${h > 1 ? 's' : ''}` })),
    { id: 'zeros', faces: standingSlab(USED_CELLS * C, VY, N - USED_CELLS, 0.5), label: `Zeros, padding the vector to ${N}` },
    { id: 'r0', faces: [{ k: 'draw', d: stems + rodsUp(0) }] },
    { id: 'r1', faces: [{ k: 'draw', d: rodsUp(1) + rodsUp(2) }] },
    { id: 'L0', faces: level(0).flatMap((cx) => node(cx, LZ[0])), label: 'Hashes of the data' },
    { id: 'L1', faces: level(1).flatMap((cx) => node(cx, LZ[1])), label: 'Each node hashes its two children' },
    { id: 'L2', faces: level(2).flatMap((cx) => node(cx, LZ[2])), label: 'Each node hashes its two children' },
    { id: 'root', faces: node(level(3)[0], LZ[3]), label: 'The root: 32 bytes, the commitment' },
  ],
  rest: { label: 'Table columns of heights 8, 8, 4, 2, 2 and 1', hide: ['zeros', ...treeIds], draw: { r0: 0, r1: 0 } },
  focus: 'root',
  play: [
    { label: 'Largest first, each column slides to a multiple of its own height', move: Object.fromEntries(OFFS.map((o, r) => [`c${r}`, X(o * C)])), hide: ['zeros', ...treeIds], draw: { r0: 0, r1: 0 }, ms: 800 },
    { label: `End to end on one rail, padded with zeros: one vector of ${N}`, move: onRail, hide: treeIds, draw: { r0: 0, r1: 0 }, stagger: true, ms: 700 },
    { label: 'A hash tree grows up from the vector, pair by pair', move: onRail, hide: ['L2', 'root'], draw: { r0: 1, r1: 0 }, ms: 700 },
    { label: 'One root: the 32-byte commitment to every column', move: onRail, draw: { r0: 1, r1: 1 }, lit: ['root'], ms: 700 },
  ],
  caption: 'Every column goes into one vector, and one root commits to all of it.',
  status: { brief: 'leanvm' },
};

// ---------------------------------------------------------------------------------------------
// Section 11, "Keccak": the state as a 5 by 5 grid of lanes standing as a cube. One round plays,
// stylized: lanes shift along the rows, then along the columns (a lane leaving one side comes back
// on the other). Then the rounds count to 24 on a track in front.
const KP = 2, KW = 1.8, KH = 8, ROUNDS = 24;
type Lane = { id: string; i: number; j: number; key: number; dup: boolean };
const lanes: Lane[] = [];
for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) lanes.push({ id: `k${i}${j}`, i, j, key: i + j, dup: false });
for (let j = 0; j < 5; j++) lanes.push({ id: `kr${j}`, i: -1, j, key: j - 1, dup: true });
for (let i = 0; i < 5; i++) lanes.push({ id: `kc${i}`, i, j: -1, key: i - 1, dup: true });
lanes.sort((a, b) => a.key - b.key || Number(b.dup) - Number(a.dup));
const real = lanes.filter((l) => !l.dup);
const rowDups = lanes.filter((l) => l.id.startsWith('kr'));
const colDups = lanes.filter((l) => l.id.startsWith('kc'));
const dupIds = [...rowDups, ...colDups].map((l) => l.id);
const TRY = 5 * KP + 2.4; // the round track, in front of the cube
const TRL = 5 * KP - (KP - KW);
const roundIds = Array.from({ length: ROUNDS }, (_, k) => `r${k}`);
const notYet = (k: number) => roundIds.slice(k); // rounds after the first k are not drawn yet
const rowShift: State = {
  label: `Round 1 of ${ROUNDS}: rows shift`,
  move: { ...Object.fromEntries(real.map((l) => [l.id, X(KP)])), ...Object.fromEntries(rowDups.map((l) => [l.id, X(KP)])) },
  hide: [...real.filter((l) => l.i === 4).map((l) => l.id), ...colDups.map((l) => l.id), ...roundIds],
  ms: 800,
};
const both: V3 = [KP, KP, 0];
const colShift: State = {
  label: `Round 1 of ${ROUNDS}: columns shift`,
  move: { ...Object.fromEntries(real.map((l) => [l.id, both])), ...Object.fromEntries(rowDups.map((l) => [l.id, both])), ...Object.fromEntries(colDups.map((l) => [l.id, Y(KP)])) },
  hide: [...real.filter((l) => l.i === 4 || l.j === 4).map((l) => l.id), 'kr4', ...roundIds],
  ms: 800,
};
const roundDone = `Round 1 of ${ROUNDS}: rows mix`;
export const lvmKeccak: Figure = {
  name: 'lvm-keccak',
  readout: { prefix: 'Simplified.' },
  title: 'Keccak: 25 lanes, 24 rounds',
  desc: 'The Keccak state of 1,600 bits is drawn as a cube of 25 lanes of 64 bits in a 5 by 5 grid. One round plays, stylized. The lanes shift along the rows, then along the columns, as the linear steps θ, ρ and π move bits between lanes. Then χ mixes each row, and ι adds a round constant to lane 0. A track in front counts the rounds to 24, which make one Keccak permutation.',
  parts: [
    ...lanes.map((l): Part => ({ id: l.id, faces: box(l.i * KP, l.j * KP, 0, KW, KW, KH), label: l.id === 'k00' ? 'Lane 0: ι adds the round constant here' : 'A lane: 64 bits' })),
    { id: 'rail', faces: slab(0, TRY, 0, TRL, 1.2, 0.3), label: `Rounds: ${ROUNDS} per permutation` },
    ...Array.from({ length: ROUNDS }, (_, k): Part => ({ id: `r${k}`, faces: box((TRL * k) / ROUNDS + 0.06, TRY + 0.25, 0.3, TRL / ROUNDS - 0.12, 0.7, 0.5) })),
  ],
  rest: { label: `25 lanes of 64 bits: 1,600 bits`, hide: [...dupIds, ...roundIds] },
  focus: 'k00',
  play: [
    rowShift,
    colShift,
    { label: roundDone, hide: [...dupIds, ...roundIds], ms: 0 },
    { label: roundDone, hide: [...dupIds, ...notYet(1)], lit: ['k00'], ms: 450 },
    ...Array.from({ length: ROUNDS - 1 }, (_, n): State => {
      const k = n + 2;
      return { label: k < ROUNDS ? `Round ${k} of ${ROUNDS}` : `Round ${ROUNDS} of ${ROUNDS}: permutation done`, hide: [...dupIds, ...notYet(k)], ms: 60 };
    }),
  ],
  caption: 'Simplified. One Keccak permutation: 24 rounds over 25 lanes.',
  status: { brief: 'leanvm' },
};

// ---------------------------------------------------------------------------------------------
// Section 14, "What leanVM proves for Ethereum": three swaps. BLS (96 bytes) and ECDSA (65 bytes) are
// standard sizes; leanXMSS (1,894 bytes, EIP-8483) and leanSPHINCS (5,646 bytes,
// github.com/ethereum/lean-sphincs) are the current drafts'. The bars are
// to scale by height on one shared scale. KZG and LeanDA are drawn side by side as different shapes,
// with no ratio implied: the draft gives LeanDA's size, 128 KiB per blob, and no size for KZG.
const fmt = (n: number) => n.toLocaleString('en-US');
const SP = 11, SW = 4, FZ = 0.6, SLOT_Y = 6;
const HS = 16 / 5646;
const sx = (i: number) => i * SP;
// A signature is a thin standing sheet with a notched top edge, as on /transition/.
const sig = (i: number, bytes: number) => sheetUp(sx(i), SLOT_Y + SW / 2 - 0.15, FZ, SW, bytes * HS, 0.3);
const ASIDE = up(10); // the old part lifts out along z
const DROP_IN = up(3);
const daX = sx(2);
const daTree = [line([daX + 1, SLOT_Y + 2, FZ + 0.6], [daX + 2, SLOT_Y + 2, FZ + 3.2]), line([daX + 3, SLOT_Y + 2, FZ + 0.6], [daX + 2, SLOT_Y + 2, FZ + 3.2])].join('');
const SWAPS = [
  { old: 'bls', neu: 'xmss', aside: 'BLS (consensus) lifts out: 96 bytes', in: `BLS → leanXMSS: 96 → ${fmt(1894)} bytes` },
  { old: 'ecdsa', neu: 'sphincs', aside: 'ECDSA (transactions) lifts out: 65 bytes', in: `ECDSA → leanSPHINCS: 65 → ${fmt(5646)} bytes` },
  { old: 'kzg', neu: 'da', aside: 'KZG (blob data) lifts out', in: 'KZG → LeanDA: 128 KiB per blob, not to scale' },
];
// Cumulative: swaps before n are done; swap n has its old piece lifted out, and its new piece in (or, at
// the half step, still waiting above); swaps after n have not started.
const swapState = (n: number, half: boolean): State => {
  const move: Record<string, V3> = {};
  const hide: string[] = [];
  SWAPS.forEach((s, i) => {
    if (i <= n) { move[s.old] = ASIDE; if (i < n || !half) hide.push(s.old); }
    if (i > n || (i === n && half)) { move[s.neu] = DROP_IN; hide.push(s.neu); }
  });
  const s = SWAPS[n];
  return half ? { label: s.aside, move, hide, lit: [s.old], ms: 500 } : { label: s.in, move, hide, lit: [s.neu], ms: 800 };
};
export const lvmSwaps: Figure = {
  name: 'lvm-swaps',
  readout: {},
  title: 'Three swaps for Ethereum',
  desc: `Three pairs stand on one floor. Each old part lifts out, and its replacement drops in. BLS at 96 bytes gives way to leanXMSS at ${fmt(1894)} bytes, and ECDSA at 65 bytes to leanSPHINCS at ${fmt(5646)} bytes. These four are standing signature sheets, drawn to scale by height on one shared scale. In the third pair, KZG, drawn as a round seal, gives way to LeanDA, drawn as a grid of encoded cells under a small hash tree, 128 KiB per blob. The draft gives no size for KZG, so that pair is not to scale and implies no ratio.`,
  parts: [
    { id: 'floor', faces: slab(-1.5, -1.5, 0, 2 * SP + SW + 3, SLOT_Y + SW + 3, FZ) },
    { id: 'bls', faces: sig(0, 96), label: 'BLS (consensus): 96 bytes' },
    { id: 'xmss', faces: sig(0, 1894), label: `leanXMSS: ${fmt(1894)} bytes` },
    { id: 'ecdsa', faces: sig(1, 65), label: 'ECDSA (transactions): 65 bytes' },
    { id: 'sphincs', faces: sig(1, 5646), label: `leanSPHINCS: ${fmt(5646)} bytes` },
    { id: 'kzg', faces: disc(daX + SW / 2, SLOT_Y + SW / 2, FZ, 1.8, 0.8), label: 'KZG (blob data): no size in the draft' },
    { id: 'da', faces: [...tileGrid(daX, SLOT_Y, FZ, 4, 4, 1, 0.6), { k: 'line', d: daTree }, ...box(daX + 1.5, SLOT_Y + 1.5, FZ + 3.2, 1, 1, 1)], label: 'LeanDA: 128 KiB per blob, not to scale' },
  ],
  rest: { label: 'Today: BLS, 96 bytes; ECDSA, 65 bytes; KZG', hide: ['xmss', 'sphincs', 'da'], move: { xmss: DROP_IN, sphincs: DROP_IN, da: DROP_IN } },
  focus: 'sphincs',
  play: [swapState(0, true), swapState(0, false), swapState(1, true), swapState(1, false), swapState(2, true), swapState(2, false)],
  stages: [
    { label: 'BLS to leanXMSS', state: 1 },
    { label: 'ECDSA to leanSPHINCS', state: 3 },
    { label: 'KZG to LeanDA', state: 5 },
  ],
  caption: 'Three elliptic-curve tools and the replacements this draft describes. The signatures grow.',
  status: { brief: 'leanvm' },
};
