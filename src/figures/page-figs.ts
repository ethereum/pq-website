// Figures for /faq/, /for-you/, /updates/ and /library/ (round 7, part F). Registered in index.ts.
// The library's shelves are built from page data in src/figures/pg-shelves.ts.
import { type V3 } from '../lib/iso';
import { BLOCK, block, link, trainXs, trainRails, cabinet, sheetUp, gantry } from '../lib/iso-objects';
import { type Figure, type Part, type State } from './types';

// "Is my account exposed?" (round 7 redraw; the visible text, readouts, switch and link are unchanged):
// an account cabinet with its public key as a sheet standing in its slot, and the chain beside it, a
// train of blocks on rails. Sending a transaction copies the key sheet onto the newest block, at the
// front of the train, where anyone can read it; the account keeps its own.
const ECW = 3, ECD = 2.2, ECH = 2.4; // the cabinet
const KW = 1.2, KH = 0.9; // the key sheet
const KIN: V3 = [0.9, ECD / 2 - 0.06, ECH]; // in the slot
const BX = trainXs(3, 5, 0.6);
const BY = 0.5;
const NEW = BX[BX.length - 1]; // the newest block, at the front
const KOUT: V3 = [NEW + 0.2, BY + BLOCK[1] / 2 - 0.06, BLOCK[2]]; // on the newest block's top
const back: V3 = [KIN[0] - KOUT[0], KIN[1] - KOUT[1], KIN[2] - KOUT[2]];
const plus = (v: V3, dz: number): V3 => [v[0], v[1], v[2] + dz];

const exposureOff: State = {
  label: 'Public key: not on the chain',
  move: { 'key-out': back },
  lit: ['key-in'],
  hide: ['key-out'],
};
const exposureOn: State = {
  label: 'Public key: on the chain',
  lit: ['key-out'],
};

export const exposure: Figure = {
  name: 'exposure',
  unit: 1,
  readout: {},
  title: 'Is my account exposed?',
  desc: "An account is drawn as a cabinet, with its public key standing as a sheet in the slot on top. Beside it, the chain is drawn as a train of blocks on rails. Playing it sends a transaction. A copy of the key sheet rises out of the slot, crosses to the newest block at the front of the train and settles on it, where anyone can read it. The account keeps its own copy. A switch labeled Has sent a transaction flips between the two cases. Off, the key stays only in the account. On, a copy sits on the chain. Once a large quantum computer exists, an attacker could use a revealed public key to forge this account's signatures. Past transactions stay valid either way. No such computer is known today.",
  parts: [
    { id: 'rails', faces: [trainRails(BX[0] - 1, NEW + 2.6, BY)] },
    { id: 'account', label: 'The account', faces: cabinet(0, 0, 0, ECW, ECD, ECH, 3, true) },
    { id: 'key-in', faces: sheetUp(KIN[0], KIN[1], KIN[2], KW, KH), label: 'The public key' },
    ...BX.map((x, i): Part => ({ id: `block-${i}`, faces: [...block(x, BY), ...(i < BX.length - 1 ? [link(x, BY, 0.6)] : [])], label: i === BX.length - 1 ? 'The newest block: every transaction is public' : 'The chain: every transaction is public' })),
    { id: 'key-out', faces: sheetUp(KOUT[0], KOUT[1], KOUT[2], KW, KH), label: 'The public key, now on the chain' },
  ],
  rest: exposureOff,
  play: [
    { label: 'Sending a transaction signs it', move: { 'key-out': plus(back, 1.4) }, lit: ['key-in', 'key-out'], ms: 700 },
    { label: 'The signature reveals the public key', move: { 'key-out': [0, 0, 1.4] }, lit: ['key-out'], ms: 1000 },
    { ...exposureOn, ms: 600 },
  ],
  named: { off: exposureOff, on: exposureOn },
  toggle: { label: 'Has sent a transaction', off: 'off', on: 'on' },
  caption: 'An account that has signed has shown its public key.',
  status: { claim: 'reference', label: 'Background' },
  focus: 'account',
};

// /updates/, "Trade-offs being worked through" (round 7 redraw): two trains of different lengths, a
// slim fork and a fuller one, on two tracks entering one inspection gantry. Neither carries a name.
// Both run at the same speed: each car passes under the gantry, and the longer train takes longer.
// They stand for the two ends of the range of scope options presented at ACDE #249; none was chosen.
const GAP = 0.6, STEP = BLOCK[0] + GAP;
const TY = [0, 3.4]; // the two tracks
const SLIM = 2, FULL = 5;
const FRONT = 3.8; // both fronts start level
const startOf = (n: number) => FRONT - (n - 1) * STEP - BLOCK[0];
const GX = 9; // the gantry
const through = (n: number) => GX + 1.8 - startOf(n); // until the last car's tail is clear of the gantry
const cars = (key: string, n: number, y: number): Part[] => trainXs(n, startOf(n), GAP).map((x, i) => ({
  id: `${key}${i}`, faces: [...block(x, y), ...(i < n - 1 ? [link(x, y, GAP)] : [])], steady: true, label: key === 's' ? 'A slim fork' : 'A fuller fork',
}));
const run = (key: string, n: number, dx: number) => Object.fromEntries(Array.from({ length: n }, (_, i) => [`${key}${i}`, [dx, 0, 0] as V3]));
const slimDone = through(SLIM), fullDone = through(FULL);
const SPEED = 110; // ms per world unit, the same for both trains

export const tradeoffs: Figure = {
  name: 'tradeoffs',
  unit: 1,
  title: 'A slim fork and a fuller one',
  desc: 'Two trains of different lengths run on two tracks into one inspection gantry: a slim fork of two cars and a fuller fork of five. Neither carries a name. Playing it runs both at the same speed. Each car passes under the gantry. The slim fork gets through first, and the fuller one takes longer. The trains stand for the two ends of the range of execution-layer scope options for Hegotá presented at ACDE #249. None was chosen, and ACDE #249 asked client teams for written positions.',
  parts: [
    { id: 'rails', faces: TY.map((y) => trainRails(startOf(FULL) - 0.8, FRONT + fullDone + 0.8, y)) },
    ...cars('s', SLIM, TY[0]),
    ...cars('f', FULL, TY[1]),
    { id: 'gantry', faces: gantry(GX, (TY[0] + TY[1] + BLOCK[1]) / 2, TY[1] - TY[0] + BLOCK[1] + 0.6, 2.4), label: 'The inspection gantry: what each option has to carry' },
  ],
  rest: { label: 'Two ways to scope Hegotá' },
  play: [
    { label: 'The slim fork passes first', move: { ...run('s', SLIM, slimDone), ...run('f', FULL, slimDone) }, lit: ['gantry'], ms: Math.round(slimDone * SPEED) },
    { label: 'The fuller fork takes longer', move: { ...run('s', SLIM, slimDone), ...run('f', FULL, fullDone) }, lit: ['gantry'], ms: Math.round((fullDone - slimDone) * SPEED) },
    { label: 'None was chosen. ACDE asked client teams for written positions', move: { ...run('s', SLIM, slimDone), ...run('f', FULL, fullDone) }, ms: 300 },
  ],
  caption: 'A slimmer or a fuller Hegotá. None has been chosen.',
  status: { brief: 'acde249' },
  focus: 'gantry',
};

export const PAGE_FIGURES: Record<string, Figure> = { exposure, tradeoffs };
