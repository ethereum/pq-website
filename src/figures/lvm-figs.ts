// leanVM explainer, one figure per section (round 7, part E). Numbers are the draft's
// (src/content/explainers/_leanvm/part1.mdx and part2.mdx), carried exactly. leanVM is a prototype.
import { box, slab, line, lock, disc, tileGrid, corners, type Face, type V3 } from '../lib/iso';
import { up, type Figure, type Part, type State } from './types';

const X = (dx: number, dz = 0): V3 => [dx, 0, dz];
const Y = (dy: number): V3 => [0, dy, 0];
const SUP = ['⁰', '¹', '²', '³', '⁴', '⁵', '⁶', '⁷'];

// ---------------------------------------------------------------------------------------------
// Section 3, "The machine": two registers and the running example's eight memory cells as drawers.
// SET writes 6 into cell g², the drawer locks, and a second write to it is refused.
const DW = 3, DP = 3.4, DY = 6, DD = 2.8, DH = 2.6;
const dx = (i: number) => i * DP;
// A drawer: a box with its front panel inset on the face toward the viewer, and a handle.
const drawer = (i: number): Face[] => {
  const x = dx(i), y = DY + DD;
  const panel = [line([x + 0.3, y, 0.3], [x + DW - 0.3, y, 0.3]), line([x + DW - 0.3, y, 0.3], [x + DW - 0.3, y, DH - 0.3]), line([x + DW - 0.3, y, DH - 0.3], [x + 0.3, y, DH - 0.3]), line([x + 0.3, y, DH - 0.3], [x + 0.3, y, 0.3])].join('');
  return [...box(x, DY, 0, DW, DD, DH), { k: 'line', d: panel }, { k: 'line', d: line([x + 1.1, y, 1.9], [x + 1.9, y, 1.9]) }];
};
const CELL = 2;
const tokenFaces = box(dx(CELL) + 0.8, DY + 0.7, DH, 1.4, 1.4, 1.4);
const lockFaces = lock(dx(CELL) + 0.6, DY + DD + 0.05, 0.1, 1.8, 0.6, 1.3);
const HIGH = up(6), HIGHER = up(9);
export const lvmMachine: Figure = {
  name: 'lvm-machine',
  title: 'Registers, and memory written once',
  desc: 'Two registers, pc and fp, stand beside a row of eight memory cells drawn as drawers, the running example’s memory. SET writes the value 6 into cell g², and that drawer locks: memory is written once. A second write to the same cell comes down and is turned back: once a cell is set, an instruction can only check it.',
  parts: [
    { id: 'pc', faces: box(-8.2, DY, 0, 3, DD, 4), label: 'pc, the program counter: the address of the next instruction' },
    { id: 'fp', faces: box(-4.6, DY, 0, 3, DD, 4), label: 'fp, the frame pointer: the base of the current function’s cells' },
    ...Array.from({ length: 8 }, (_, i): Part => ({ id: `m${i}`, faces: drawer(i), label: `Memory cell g${SUP[i]}` })),
    { id: 'v1', faces: tokenFaces, label: 'The value 6, written by SET' },
    { id: 'v2', faces: tokenFaces, label: 'A second write to cell g²' },
    { id: 'lock', faces: lockFaces, label: 'Written once: fixed for the whole run' },
  ],
  bounds: [...corners(-8.2, DY, 0, dx(7) + DW + 8.2, DD + 0.6, 4), ...corners(dx(CELL), DY, 0, DW, DD, DH + 1.4 + 9)],
  rest: { label: 'Two registers, pc and fp, and eight memory cells, all unset', hide: ['v1', 'v2', 'lock'], move: { v1: HIGH, v2: HIGHER, lock: up(2) } },
  focus: 'm2',
  play: [
    { label: 'SET writes 6 into cell g²', hide: ['v2', 'lock'], move: { v2: HIGHER, lock: up(2) }, lit: ['v1'], ms: 750 },
    { label: 'The cell locks: memory is written once, and fixed for the whole run', hide: ['v2'], move: { v2: HIGHER }, lit: ['lock'], ms: 550 },
    { label: 'A second write to cell g² comes down', move: { v2: up(3.2) }, lit: ['v2'], ms: 700 },
    { label: 'It is refused: once a cell is set, an instruction can only check it', hide: ['v2'], move: { v2: HIGHER }, lit: ['lock'], ms: 700 },
  ],
  caption: 'Memory is written once. After that, an instruction can only check it.',
  status: { brief: 'leanvm' },
};

// ---------------------------------------------------------------------------------------------
// Section 6, "The bus": push tokens (cubes) and pull tokens (flat tiles) ride a conveyor into a tray,
// where each push meets the pull with the same tuple and both cancel: the tray ends empty. Stage 2
// runs again with one forged tile, which is left behind; the error lamp lights.
const BL = 30, BW = 7, BT = 2.6; // belt length, width, top
const TX = 31, SLOT = 3.25, NSLOT = 4;
const slotC = (k: number) => TX + SLOT * (k + 0.5);
const push = (cx: number) => box(cx - 0.9, 1.0, BT, 1.8, 1.8, 1.8);
const pull = (cx: number) => box(cx - 1.2, 3.9, BT, 2.4, 2.4, 0.5);
const PAIRS = [{ p: 3, q: 7 }, { p: 11, q: 15 }, { p: 19, q: 23 }];
const FORGED = 27;
const tokens = (set: string): (Part & { to: V3 })[] =>
  PAIRS.flatMap(({ p, q }, k) => [
    { id: `${set}p${k}`, faces: push(p), label: 'A push: a tuple a row puts on the bus', to: X(slotC(k) - p) },
    { id: `${set}q${k}`, faces: pull(q), label: 'A pull: a tuple a row takes off the bus', to: X(slotC(k) - q) },
  ]);
const setA = tokens('a');
const setB = [...tokens('b'), { id: 'forged', faces: pull(FORGED), label: 'A forged tuple: a false read that nothing seeds', to: X(slotC(3) - FORGED) }];
const idsA = setA.map((t) => t.id), idsB = setB.map((t) => t.id);
const inTray = (set: (Part & { to: V3 })[]) => Object.fromEntries(set.map((t) => [t.id, t.to]));
const trayGrooves = Array.from({ length: NSLOT - 1 }, (_, k) => line([TX + SLOT * (k + 1), 0, BT], [TX + SLOT * (k + 1), BW, BT])).join('');
export const lvmBus: Figure = {
  name: 'lvm-bus',
  title: 'The bus balances, or it does not',
  desc: 'A conveyor carries push tokens, drawn as cubes, and pull tokens, drawn as flat tiles, into a tray at its end. In the tray each push lands beside the pull with the same tuple, and the pair cancels: the tray ends empty, and the bus balances. Stage 2 runs the same conveyor with one forged tile, a false read that nothing seeds. Every other pair cancels, the forged tile is left behind in the tray, and the error lamp lights.',
  parts: [
    { id: 'belt', faces: [...box(2, BW / 2 - 0.6, 0, 1.2, 1.2, 1.8), ...box(BL - 3.2, BW / 2 - 0.6, 0, 1.2, 1.2, 1.8), ...box(0, 0, 1.8, BL, BW, 0.8), { k: 'groove', d: Array.from({ length: 6 }, (_, i) => line([(i + 1) * 5, 0, BT], [(i + 1) * 5, BW, BT])).join('') }], label: 'The bus: every row’s pushes and pulls' },
    { id: 'tray', faces: [...box(TX, 0, 0, SLOT * NSLOT, BW, BT), { k: 'groove', d: trayGrooves }], label: 'The tray: pushes and pulls with the same tuple cancel' },
    ...setA.map(({ to: _to, ...p }) => p),
    ...setB.map(({ to: _to, ...p }) => p),
    { id: 'error', faces: box(TX + SLOT * NSLOT + 1.5, 2.3, 0, 2.4, 2.4, 4.4), label: 'The error lamp: a tuple without a partner' },
  ],
  bounds: corners(0, 0, 0, TX + SLOT * NSLOT + 4, BW, 4.6),
  rest: { label: 'Rows push tuples onto the bus and pull tuples off it', hide: idsB },
  focus: 'tray',
  play: [
    { label: 'They ride to the end; each push lands beside the pull with the same tuple', move: inTray(setA), hide: idsB, ms: 1000 },
    { label: 'Every push meets its pull: the tray ends empty, and the bus balances', move: inTray(setA), hide: [...idsA, ...idsB], lit: ['tray'], ms: 500 },
    { label: 'Again, with one forged tuple: a false read that nothing seeds', move: inTray(setA), hide: idsA, lit: ['forged'], ms: 400 },
    { label: 'The pairs ride to the end', move: { ...inTray(setA), ...inTray(setB) }, hide: idsA, lit: ['forged'], ms: 1000 },
    { label: 'The forged tuple is left without a partner. The bus does not balance, and the proof fails', move: { ...inTray(setA), ...inTray(setB) }, hide: [...idsA, ...idsB.filter((id) => id !== 'forged')], lit: ['error'], ms: 500 },
  ],
  stages: [
    { label: 'Honest run: the tray ends empty', state: 1 },
    { label: 'One forged tuple: the error lights', state: 4 },
  ],
  caption: 'Every push meets its pull. One forged tuple, and the bus does not balance.',
  status: { brief: 'leanvm' },
};

// ---------------------------------------------------------------------------------------------
// Section 9, "Committing to the tables": the columns of Figure 24 (heights 8, 8, 4, 2, 2 and 1) slide
// end to end into one vector of 32, largest first, padded with zeros; then a hash tree draws up to one
// root. The tree is drawn straight over the vector, a simplification: leanVM first encodes the vector
// in 64 lanes and builds its Merkle tree over the columns of that matrix (Figure 27).
const C = 1.2, RY = 1.8;
const HEIGHTS = [8, 8, 4, 2, 2, 1];
const OFFS = [0, 8, 16, 20, 22, 24];
const VY = HEIGHTS.length * RY;
const N = 32, USED_CELLS = 25;
const S = 1.2; // node size
const LZ = [2.4, 5.0, 7.6, 10.2];
const node = (cx: number, z: number) => box(cx - S / 2, VY + C / 2 - S / 2, z, S, S, S);
const level = (l: number) => Array.from({ length: 8 >> l }, (_, k) => ((4 << l) * k + (2 << l)) * C);
const rod = (cx: number, z0: number, px: number, z1: number) => line([cx, VY + C / 2, z0], [px, VY + C / 2, z1]);
const rodsUp = (l: number) => level(l).map((cx, k) => rod(cx, LZ[l] + S, level(l + 1)[k >> 1], LZ[l + 1])).join('');
const stems = level(0).map((cx) => rod(cx, 0.8, cx, LZ[0])).join('');
const treeIds = ['L0', 'L1', 'L2', 'root'];
export const lvmCommit: Figure = {
  name: 'lvm-commit',
  title: 'Columns into one vector, one root',
  desc: 'Six table columns of heights 8, 8, 4, 2, 2 and 1 lie in rows, as in the draft’s Figure 24. They slide end to end into one vector, largest first, each starting at a multiple of its own height, and zeros pad it to 32. Then a hash tree draws up from the vector, pair by pair, to a single root: the commitment. The tree is simplified: leanVM first encodes the vector in 64 lanes and builds its Merkle tree over the columns of that matrix.',
  parts: [
    ...HEIGHTS.map((h, r): Part => ({ id: `c${r}`, faces: tileGrid(0, r * RY, 0, h, 1, C, 0.8), label: `A column of ${h} value${h > 1 ? 's' : ''}` })),
    { id: 'zeros', faces: tileGrid(USED_CELLS * C, VY, 0, N - USED_CELLS, 1, C, 0.3), label: `Zeros, padding the vector to ${N}` },
    { id: 'r0', faces: [{ k: 'draw', d: stems + rodsUp(0) }] },
    { id: 'r1', faces: [{ k: 'draw', d: rodsUp(1) + rodsUp(2) }] },
    { id: 'L0', faces: level(0).flatMap((cx) => node(cx, LZ[0])), label: 'Hashes of the data' },
    { id: 'L1', faces: level(1).flatMap((cx) => node(cx, LZ[1])), label: 'Each node hashes its two children' },
    { id: 'L2', faces: level(2).flatMap((cx) => node(cx, LZ[2])), label: 'Each node hashes its two children' },
    { id: 'root', faces: node(level(3)[0], LZ[3]), label: 'The root: 32 bytes, the commitment' },
  ],
  bounds: [...corners(0, 0, 0, N * C, VY + C, 0.8), ...corners(0, VY, 0, N * C, C, LZ[3] + S)],
  rest: { label: 'Table columns of heights 8, 8, 4, 2, 2 and 1', hide: ['zeros', ...treeIds], draw: { r0: 0, r1: 0 } },
  focus: 'root',
  play: [
    { label: 'Each slides to its place, largest first: each starts at a multiple of its own height', move: Object.fromEntries(OFFS.map((o, r) => [`c${r}`, X(o * C)])), hide: ['zeros', ...treeIds], draw: { r0: 0, r1: 0 }, ms: 800 },
    { label: `End to end, padded with zeros: one vector of ${N}`, move: Object.fromEntries(OFFS.map((o, r) => [`c${r}`, [o * C, VY - r * RY, 0] as V3])), hide: treeIds, draw: { r0: 0, r1: 0 }, ms: 800 },
    { label: 'A hash tree draws up from the vector, pair by pair', move: Object.fromEntries(OFFS.map((o, r) => [`c${r}`, [o * C, VY - r * RY, 0] as V3])), hide: ['L2', 'root'], draw: { r0: 1, r1: 0 }, ms: 700 },
    { label: 'One root: the 32-byte commitment to every column', move: Object.fromEntries(OFFS.map((o, r) => [`c${r}`, [o * C, VY - r * RY, 0] as V3])), draw: { r0: 1, r1: 1 }, lit: ['root'], ms: 700 },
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
  label: `Round 1 of ${ROUNDS}: θ, ρ and π move bits between lanes, along the rows…`,
  move: { ...Object.fromEntries(real.map((l) => [l.id, X(KP)])), ...Object.fromEntries(rowDups.map((l) => [l.id, X(KP)])) },
  hide: [...real.filter((l) => l.i === 4).map((l) => l.id), ...colDups.map((l) => l.id), ...roundIds],
  ms: 800,
};
const both: V3 = [KP, KP, 0];
const colShift: State = {
  label: `Round 1 of ${ROUNDS}: …and along the columns`,
  move: { ...Object.fromEntries(real.map((l) => [l.id, both])), ...Object.fromEntries(rowDups.map((l) => [l.id, both])), ...Object.fromEntries(colDups.map((l) => [l.id, Y(KP)])) },
  hide: [...real.filter((l) => l.i === 4 || l.j === 4).map((l) => l.id), 'kr4', ...roundIds],
  ms: 800,
};
const roundDone = `Round 1 of ${ROUNDS}: χ mixes each row of bits, and ι adds a constant to lane 0`;
export const lvmKeccak: Figure = {
  name: 'lvm-keccak',
  title: 'Keccak: 25 lanes, 24 rounds',
  desc: 'The Keccak state, 1,600 bits, drawn as a cube of 25 lanes of 64 bits in a 5 by 5 grid. One round plays, stylized: the lanes shift along the rows, then along the columns, as the linear steps θ, ρ and π move bits between lanes; then χ mixes each row and ι adds a round constant to lane 0. A track in front counts the rounds to 24, one Keccak permutation.',
  parts: [
    ...lanes.map((l): Part => ({ id: l.id, faces: box(l.i * KP, l.j * KP, 0, KW, KW, KH), label: l.id === 'k00' ? 'Lane 0: ι adds the round constant here' : 'A lane: 64 bits' })),
    { id: 'rail', faces: slab(0, TRY, 0, TRL, 1.2, 0.3), label: `Rounds: ${ROUNDS} per permutation` },
    ...Array.from({ length: ROUNDS }, (_, k): Part => ({ id: `r${k}`, faces: box((TRL * k) / ROUNDS + 0.06, TRY + 0.25, 0.3, TRL / ROUNDS - 0.12, 0.7, 0.5) })),
  ],
  bounds: [...corners(-KP, -KP, 0, 7 * KP, 7 * KP, KH), ...corners(0, TRY, 0, TRL, 1.2, 0.3)],
  rest: { label: `The Keccak state: 25 lanes of 64 bits, 1,600 bits in all`, hide: [...dupIds, ...roundIds] },
  focus: 'k00',
  play: [
    rowShift,
    colShift,
    { label: roundDone, hide: [...dupIds, ...roundIds], ms: 0 },
    { label: roundDone, hide: [...dupIds, ...notYet(1)], lit: ['k00'], ms: 450 },
    ...Array.from({ length: ROUNDS - 1 }, (_, n): State => {
      const k = n + 2;
      return { label: k < ROUNDS ? `Round ${k} of ${ROUNDS}` : `Round ${ROUNDS} of ${ROUNDS}: one Keccak permutation, done`, hide: [...dupIds, ...notYet(k)], ms: 60 };
    }),
  ],
  caption: 'Simplified. One Keccak permutation: 24 rounds over 25 lanes.',
  status: { brief: 'leanvm' },
};

// ---------------------------------------------------------------------------------------------
// Section 14, "What leanVM proves for Ethereum": three swaps. BLS (96 bytes) and ECDSA (65 bytes) are
// standard sizes; leanXMSS (2,404 bytes) and leanSPHINCS (7,740 bytes) are the draft's. The bars are
// to scale by height on one shared scale. KZG and LeanDA are drawn side by side as different shapes,
// with no ratio implied: the draft gives LeanDA's size, 128 KiB per blob, and no size for KZG.
const fmt = (n: number) => n.toLocaleString('en-US');
const SP = 11, SW = 4, FZ = 0.6, SLOT_Y = 6;
const HS = 16 / 7740;
const sx = (i: number) => i * SP;
const sig = (i: number, bytes: number) => box(sx(i), SLOT_Y, FZ, SW, SW, bytes * HS);
const ASIDE = Y(-SLOT_Y);
const DROP_IN = up(3);
const daX = sx(2);
const daTree = [line([daX + 1, SLOT_Y + 2, FZ + 0.6], [daX + 2, SLOT_Y + 2, FZ + 3.2]), line([daX + 3, SLOT_Y + 2, FZ + 0.6], [daX + 2, SLOT_Y + 2, FZ + 3.2])].join('');
const SWAPS = [
  { old: 'bls', neu: 'xmss', aside: 'BLS (consensus) steps aside: 96 bytes', in: `BLS → leanXMSS: 96 bytes become ${fmt(2404)}, to scale` },
  { old: 'ecdsa', neu: 'sphincs', aside: 'ECDSA (transactions) steps aside: 65 bytes', in: `ECDSA → leanSPHINCS: 65 bytes become ${fmt(7740)}, to scale` },
  { old: 'kzg', neu: 'da', aside: 'KZG (blob data) steps aside', in: 'KZG → LeanDA: 128 KiB per blob. Not to scale: the draft gives no size for KZG' },
];
// Cumulative: swaps before n are done; swap n has its old piece aside, and its new piece in (or, at
// the half step, still waiting above); swaps after n have not started.
const swapState = (n: number, half: boolean): State => {
  const move: Record<string, V3> = {};
  const hide: string[] = [];
  SWAPS.forEach((s, i) => {
    if (i <= n) move[s.old] = ASIDE;
    if (i > n || (i === n && half)) { move[s.neu] = DROP_IN; hide.push(s.neu); }
  });
  const s = SWAPS[n];
  return half ? { label: s.aside, move, hide, lit: [s.old], ms: 500 } : { label: s.in, move, hide, lit: [s.neu], ms: 800 };
};
export const lvmSwaps: Figure = {
  name: 'lvm-swaps',
  title: 'Three swaps for Ethereum',
  desc: `Three pairs on one floor. BLS, 96 bytes, steps aside for leanXMSS, ${fmt(2404)} bytes; ECDSA, 65 bytes, steps aside for leanSPHINCS, ${fmt(7740)} bytes. These four are bars to scale by height on one shared scale. Third, KZG, drawn as a round seal, steps aside for LeanDA, drawn as a grid of encoded cells under a small hash tree, 128 KiB per blob. The draft gives no size for KZG, so that pair is not to scale and implies no ratio.`,
  parts: [
    { id: 'floor', faces: slab(-1.5, -1.5, 0, 2 * SP + SW + 3, SLOT_Y + SW + 3, FZ) },
    { id: 'bls', faces: sig(0, 96), label: 'BLS (consensus): 96 bytes' },
    { id: 'xmss', faces: sig(0, 2404), label: `leanXMSS: ${fmt(2404)} bytes` },
    { id: 'ecdsa', faces: sig(1, 65), label: 'ECDSA (transactions): 65 bytes' },
    { id: 'sphincs', faces: sig(1, 7740), label: `leanSPHINCS: ${fmt(7740)} bytes` },
    { id: 'kzg', faces: disc(daX + SW / 2, SLOT_Y + SW / 2, FZ, 1.8, 0.8), label: 'KZG (blob data): no size in the draft' },
    { id: 'da', faces: [...tileGrid(daX, SLOT_Y, FZ, 4, 4, 1, 0.6), { k: 'line', d: daTree }, ...box(daX + 1.5, SLOT_Y + 1.5, FZ + 3.2, 1, 1, 1)], label: 'LeanDA: 128 KiB per blob, encoded and committed by Merkle roots. Not to scale' },
  ],
  bounds: [...corners(-1.5, -1.5, 0, 2 * SP + SW + 3, SLOT_Y + SW + 3, FZ), ...corners(sx(1), SLOT_Y, 0, SW, SW, FZ + 7740 * HS + 1)],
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
