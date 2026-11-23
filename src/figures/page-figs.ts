// Figures for /faq/, /for-you/, /updates/ and /library/ (round 7, part F). Registered in index.ts.
// The library's shelves are built from page data in src/figures/pg-shelves.ts.
import { box, key, chainLink, corners, type Face, type V3 } from '../lib/iso';
import { up, type Figure, type Part, type State } from './types';

// "Is my account exposed?": an open account box holding its public key, and the chain beside it.
// Sending a transaction carries the key out onto the chain. The figure's own switch flips between
// the two cases. Two key parts, one painted inside the box and one painted over the chain, swap in
// mid-air so each is drawn in the right order.
const KX = 2, KY = 3.2, KL = 5; // the key, lying on the box's inner floor
const BASE = 1.5, WALL = 1.4, BW = 9, BD = 8, WT = 0.4;
const CH = [13, 20, 27]; // chain blocks along x
const CB = 5, CY = 1.5, CZ = 3;
const OUT: V3 = [CH[1] - KX, 0, CZ - BASE]; // from the box floor to the top of the middle block
const RISE = 6;
const keyOutAt = (v: V3): V3 => [v[0] - OUT[0], v[1] - OUT[1], v[2] - OUT[2]];

const exposureOff: State = {
  label: 'The public key stays inside the account until it signs.',
  lit: ['key-in'],
  hide: ['key-out'],
};
const exposureOn: State = {
  label: "Once a large quantum computer exists, a revealed public key could be used to forge this account's signatures. Past transactions stay valid either way. No such computer is known today.",
  move: { 'key-in': OUT },
  lit: ['key-out'],
  hide: ['key-in'],
};

export const exposure: Figure = {
  name: 'exposure',
  title: 'Is my account exposed?',
  desc: "An account drawn as an open box with its public key lying inside, and the chain beside it as a row of linked blocks. Playing it sends a transaction: the key rises out of the box, crosses to the chain and settles on a block, where anyone can read it. A switch, Has sent a transaction, flips between the two cases: off, the key stays inside the account; on, the key sits on the chain. A revealed public key matters only once a large quantum computer exists; none is known today, and past transactions stay valid either way.",
  parts: [
    {
      id: 'account',
      label: 'The account',
      faces: [
        ...box(0, 0, 0, BW, BD, BASE),
        ...box(0, 0, BASE, BW, WT, WALL),
        ...box(0, WT, BASE, WT, BD - WT, WALL),
      ],
    },
    { id: 'key-in', faces: key(KX, KY, BASE, KL), label: 'The public key' },
    {
      id: 'account-front',
      label: 'The account',
      faces: [...box(BW - WT, WT, BASE, WT, BD - WT, WALL), ...box(WT, BD - WT, BASE, BW - 2 * WT, WT, WALL)],
    },
    ...CH.map((x, i): Part => ({ id: `block-${i}`, faces: box(x, CY, 0, CB, CB, CZ), label: 'The chain: every transaction on it is public' })),
    // Links lie across the gaps on the blocks' tops, so they paint after every block.
    { id: 'links', faces: CH.slice(1).map((x) => chainLink(x - 1, CY + CB / 2, CZ, 4.6, 1.8, 0.45)) },
    { id: 'key-out', faces: key(KX + OUT[0], KY + OUT[1], BASE + OUT[2], KL), label: 'The public key, now on the chain' },
  ],
  bounds: [...corners(0, 0, 0, BW, BD, BASE + WALL), ...corners(CH[0], CY, 0, CH[2] + CB - CH[0], CB, CZ), ...corners(KX, KY, BASE + RISE, OUT[0] + KL, 2, 0.6)],
  rest: { ...exposureOff, move: { 'key-out': keyOutAt([0, 0, 0]) } },
  play: [
    { label: 'Sending a transaction signs it', move: { 'key-in': up(RISE), 'key-out': keyOutAt(up(RISE)) }, lit: ['key-in'], hide: ['key-out'], ms: 800 },
    { label: 'The signature reveals the public key', move: { 'key-in': [OUT[0], 0, RISE], 'key-out': [0, 0, RISE - OUT[2]] }, lit: ['key-out'], hide: ['key-in'], ms: 1100 },
    { ...exposureOn, ms: 800 },
  ],
  named: { off: exposureOff, on: exposureOn },
  toggle: { label: 'Has sent a transaction', off: 'off', on: 'on' },
  caption: 'An account that has signed has shown its public key.',
  status: { claim: 'reference', label: 'Background' },
  focus: 'account',
};

// /updates/, "Trade-offs being worked through": five crates in a row, from full to nearly empty, for
// the five Hegotá scope options presented at ACDE #249. No option is marked; none was chosen.
const CW = 6, CD = 6, CHT = 2.2, T = 0.35, ITEM = 1.45, PITCH = 8.5;
const SLOTS: [number, number][] = [[0, 0], [1, 0], [0, 1], [1, 1], [2, 0], [0, 2], [2, 1], [1, 2], [2, 2]];
const FILL = [9, 7, 5, 3, 1]; // illustrative: full to nearly empty, not a measure of each option
const OPTIONS = ['Option 1 of 5: a normal scope', 'Option 2 of 5', 'Option 3 of 5', 'Option 4 of 5', 'Option 5 of 5: a minimal post-quantum fork'];

function crate(x: number, n: number): Face[] {
  const cell = (CW - 2 * T) / 3;
  const off = T + (cell - ITEM) / 2;
  const items = SLOTS.slice(0, n)
    .sort((a, b) => a[0] + a[1] - (b[0] + b[1]))
    .flatMap(([i, j]) => box(x + off + i * cell, off + j * cell, T, ITEM, ITEM, ITEM));
  return [
    ...box(x, 0, 0, CW, T, CHT), // back wall
    ...box(x, T, 0, T, CD - T, CHT), // left wall
    ...box(x + T, T, 0, CW - 2 * T, CD - 2 * T, T), // floor
    ...items,
    ...box(x + CW - T, T, 0, T, CD - T, CHT), // right wall
    ...box(x + T, CD - T, 0, CW - 2 * T, T, CHT), // front wall
  ];
}
const crateIds = FILL.map((_, i) => `c${i}`);
const liftOne = (k: number): State => ({ label: OPTIONS[k], move: { [crateIds[k]]: up(1.8) }, ms: 420 });

export const tradeoffs: Figure = {
  name: 'tradeoffs',
  title: 'Five scope options for Hegotá',
  desc: 'Five open crates in a row, from a full crate to a nearly empty one, standing for the five execution-layer scope options for Hegotá presented at ACDE #249, from a normal scope to a minimal post-quantum fork. How full each crate is only shows the order from broad to minimal; it is not a measure. Playing it lifts each crate in turn and sets it back. No option is marked: none was chosen, and client teams were asked for written positions.',
  parts: FILL.map((n, i) => ({ id: crateIds[i], faces: crate(i * PITCH, n), label: OPTIONS[i] })),
  bounds: corners(0, 0, 0, (FILL.length - 1) * PITCH + CW, CD, CHT + 1.8),
  rest: { label: 'Five scope options for Hegotá, presented at ACDE #249' },
  play: [...FILL.map((_, i) => liftOne(i)), { label: 'None was chosen. Client teams were asked for written positions', ms: 500 }],
  caption: 'Five ways to scope Hegotá. None has been chosen.',
  status: { brief: 'acde249' },
  focus: 'c0',
};

export const PAGE_FIGURES: Record<string, Figure> = { exposure, tradeoffs };
