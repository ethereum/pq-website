// Frame transactions explainer, one figure per section (round 7, redrawn in commit 3 with the shared
// objects: rails, gantries, cabinets, slabs). Numbers are the draft's
// (src/content/explainers/frame-transactions.mdx), carried exactly.
import { box, slab, line, disc, coin, type Face, type V3 } from '../lib/iso';
import { block, trainRails, gantry, cabinet, BLOCK } from '../lib/iso-objects';
import { up, type Figure, type Part, type State } from './types';

const fmt = (n: number) => n.toLocaleString('en-US');
const X = (dx: number, dz = 0): V3 => [dx, 0, dz];
const Y = (dy: number): V3 => [0, dy, 0];

// ---------------------------------------------------------------------------------------------
// Section 2, "What the three rules forbid": one rail through three gantries, each closed by a bar,
// one per rule. Each stage lifts one bar, and the transaction car waiting in front of it passes through.
const GP = 6.5; // gantry pitch along x
const GX = (i: number) => 3 + i * GP;
const YC = BLOCK[1] / 2; // the rail's centre line
const SPAN = 2.4, GH = 2.6;
const RULES = [
  { rule: 'Rule 1: only ECDSA signatures', open: 'Gate 1 opens: any signature method can pass' },
  { rule: 'Rule 2: the sender pays the fee', open: 'Gate 2 opens: someone else can pay' },
  { rule: 'Rule 3: one action per transaction', open: 'Gate 3 opens: several actions, all or nothing' },
];
const CAR0 = -1.8;
const ruleParts: Part[] = [
  { id: 'rails', faces: [trainRails(-3.5, GX(2) + 4.5, 0)] },
  ...RULES.flatMap((r, i): Part[] => [
    { id: `gate${i}`, faces: gantry(GX(i), YC, SPAN, GH, 0.3), label: r.rule },
    { id: `bar${i}`, faces: box(GX(i), YC - SPAN / 2, 0.55, 0.3, SPAN, 0.35), label: r.rule },
  ]),
  { id: 'car', faces: block(CAR0, 0, 0), label: 'A transaction: what the rules forbid waits in front of each gate' },
];
const opened = (n: number): State => {
  const move: Record<string, V3> = { car: [GX(n - 1) + 1.3 - CAR0, 0, 0] };
  for (let i = 0; i < n; i++) move[`bar${i}`] = up(1.6);
  return { label: RULES[n - 1].open + (n === 3 ? '. EIP-8141 removes all three rules' : ''), move, lit: [`bar${n - 1}`, 'car'], ms: 850 };
};
export const ftRules: Figure = {
  name: 'ft-rules',
  title: 'Three fixed rules as three closed gates',
  desc: 'One rail runs through three gantries, each closed by a bar: rule 1, only ECDSA signatures; rule 2, the sender pays the fee; rule 3, one action per transaction. A transaction car waits on the rail. Each stage lifts one bar, and the car passes through that gate to wait at the next. EIP-8141 removes all three rules.',
  parts: ruleParts,
  rest: { label: 'Three fixed rules, three closed gates', lit: ['bar0'] },
  focus: 'bar0',
  play: [opened(1), opened(2), opened(3)],
  stages: [
    { label: 'Rule 1: only ECDSA', state: 0 },
    { label: 'Rule 2: the sender pays', state: 1 },
    { label: 'Rule 3: one action', state: 2 },
  ],
  caption: 'Each fixed rule blocks something people want. EIP-8141 lifts all three.',
  status: { brief: 'eip8141' },
};

// ---------------------------------------------------------------------------------------------
// Section 4, "How a check says yes": a check frame above an act frame, two lamps on top. APPROVE
// turns on the first lamp, then the second; the third stage is the failure case. The lamps are small
// discs on the check frame's top face; a lamp that is on rises a little and is drawn solid.
const FW = 24, FD = 16, FT = 2.2;
const CZ = FT + 2.6; // the check frame sits above the act frame
const windowGroove = (z: number) => [line([4, 4, z], [FW - 4, 4, z]), line([FW - 4, 4, z], [FW - 4, FD - 4, z]), line([FW - 4, FD - 4, z], [4, FD - 4, z]), line([4, FD - 4, z], [4, 4, z])].join('');
const LAMP_UP = up(0.6);
const RUN: V3 = [0, 7, 0]; // the act frame slides out from under the check frame: it has run
export const ftApprove: Figure = {
  name: 'ft-approve',
  title: 'APPROVE turns on two lamps',
  desc: 'A check frame, drawn as a slab with a window, sits above an act frame. Two lamps, small discs on its top face, are both off. Stage 1: the account runs APPROVE and the first lamp, “may act as the sender”, turns on. Stage 2: the second lamp, “fee payer”, turns on. The act frame slides out and runs, and the transaction is valid. Stage 3, the failure case: the act frame has run, but the second lamp is still off when the last frame ends. Nobody pays, so the transaction is invalid.',
  parts: [
    { id: 'act', faces: [...box(0, 0, 0, FW, FD, FT), { k: 'groove', d: line([3, FD / 2, FT], [FW - 3, FD / 2, FT]) }], label: 'Act frame: runs as the sender, only once the first lamp is on' },
    { id: 'check', faces: [...box(0, 0, CZ, FW, FD, FT), { k: 'groove', d: windowGroove(CZ + FT) }], label: 'Check frame: the account’s code runs APPROVE' },
    { id: 'lamp1', faces: disc(8.5, 7.5, CZ + FT, 1.9, 0.7), label: 'Lamp 1: may act as the sender (APPROVE with scope 2, or 3 for both)' },
    { id: 'lamp2', faces: disc(15.5, 7.5, CZ + FT, 1.9, 0.7), label: 'Lamp 2: fee payer (APPROVE with scope 1, or 3 for both)' },
  ],
  rest: { label: 'A check frame with two lamps, both off' },
  focus: 'lamp1',
  play: [
    { label: 'APPROVE turns on the first lamp: later frames may act as the sender', move: { lamp1: LAMP_UP }, lit: ['lamp1'], ms: 800 },
    { label: 'Then the second: an account agrees to pay. The act frame runs, and the transaction is valid', move: { lamp1: LAMP_UP, lamp2: LAMP_UP, act: RUN }, lit: ['lamp1', 'lamp2'], ms: 900 },
    { label: 'Failure case: the act frame ran, but the fee payer lamp is still off at the end. Nobody pays, so the transaction is invalid', move: { lamp1: LAMP_UP, act: RUN }, lit: ['lamp1'], ms: 900 },
  ],
  stages: [
    { label: 'First lamp', state: 0 },
    { label: 'Second lamp: valid', state: 1 },
    { label: 'One lamp dark: invalid', state: 2 },
  ],
  caption: 'An account says yes with APPROVE. Without a fee payer, the transaction is invalid.',
  status: { brief: 'eip8141' },
};

// ---------------------------------------------------------------------------------------------
// Section 5, "Gas: a budget for each frame": Alice's gas to scale, as columns standing on the floor
// (1,000 gas = 0.32 units of height). The fixed cost is one column; each frame's budget is a dashed
// column of 5,000. As each frame runs, its used gas drops in; the minimum charge per byte keeps 420 of
// what is left; the rest slides forward out of the columns and settles on the floor as the refund.
const FIXED = 22790, BUDGET = 5000, USED0 = 100, USED1 = 2600, MINIMUM = 25910, RESERVED = 32790;
const USED = FIXED + USED0 + USED1; // 25,490
const EXTRA = MINIMUM - USED; // 420, what the minimum adds
const REFUND = RESERVED - MINIMUM; // 6,880
const U = 0.32 / 1000; // height per gas
const CW = 2.4, PAD = 0.2; // column width and depth; the plinth under each frame
// The columns stand side by side across the view (each a step along x and back along y).
const XF = 0, X0 = 3.8, X1 = 7.6, YF = 0, Y0 = -2.6, Y1 = -5.2; // fixed cost, frame 0, frame 1
const XR = X1 + 1.6, YR = CW + 1.4; // the refund, on the floor in front
const col = (x: number, y: number, z: number, gas: number) => box(x, y, PAD + z, CW, CW, gas * U);
const dashed = (fs: Face[]): Face[] => fs.filter((f) => f.k !== 'sil').map((f) => ({ ...f, k: 'dash' as const }));
const plinth = (x: number, y: number) => slab(x - 0.3, y - 0.3, 0, CW + 0.6, CW + 0.6, PAD);
const f0z = PAD + USED0 * U, f1z = PAD + (USED1 + EXTRA) * U;
const DROP = up(3);
const fwd = (y: number): V3 => [0, YR - y, 0];
export const ftGas: Figure = {
  name: 'ft-gas',
  readout: { prefix: 'Simplified.' },
  title: 'Alice’s gas, to scale',
  desc: `Alice’s gas is drawn to scale as columns. The fixed cost of ${fmt(FIXED)} gas is one column, and each frame’s budget of ${fmt(BUDGET)} is a dashed column beside it, ${fmt(RESERVED)} reserved in all. Frame 0 runs, and its used gas, ${fmt(USED0)}, drops into its column. Frame 1 uses ${fmt(USED1)}, for ${fmt(USED)} used in all. The minimum charge per byte raises the charge to ${fmt(MINIMUM)}, which keeps ${fmt(EXTRA)} more. The unused gas slides forward out of the columns and settles on the floor as the refund to Alice: ${fmt(REFUND)} gas.`,
  parts: [
    { id: 'fixed', faces: [...plinth(XF, YF), ...col(XF, YF, 0, FIXED)], label: `Fixed cost: ${fmt(FIXED)} gas` },
    { id: 't0', faces: plinth(X0, Y0), label: `Frame 0’s budget: ${fmt(BUDGET)} gas reserved` },
    { id: 'f0res', faces: dashed(col(X0, Y0, 0, BUDGET)), label: `Frame 0’s budget: ${fmt(BUDGET)} gas reserved` },
    { id: 'f0used', faces: col(X0, Y0, 0, USED0), label: `Frame 0 used ${fmt(USED0)} gas` },
    { id: 'f0back', faces: col(X0, Y0, USED0 * U, BUDGET - USED0), label: 'Frame 0’s unused gas' },
    { id: 't1', faces: plinth(X1, Y1), label: `Frame 1’s budget: ${fmt(BUDGET)} gas reserved` },
    { id: 'f1res', faces: dashed(col(X1, Y1, 0, BUDGET)), label: `Frame 1’s budget: ${fmt(BUDGET)} gas reserved` },
    { id: 'f1used', faces: col(X1, Y1, 0, USED1), label: `Frame 1 used ${fmt(USED1)} gas` },
    { id: 'f1left', faces: col(X1, Y1, USED1 * U, BUDGET - USED1), label: 'Frame 1’s unused gas' },
    { id: 'f1min', faces: col(X1, Y1, USED1 * U, EXTRA), label: `Minimum charge adds ${fmt(EXTRA)} gas` },
    { id: 'f1back', faces: col(X1, Y1, (USED1 + EXTRA) * U, BUDGET - USED1 - EXTRA), label: 'Frame 1’s unused gas, less the minimum' },
    { id: 'refund', faces: box(XR, YR, 0, CW, CW, REFUND * U), label: `The refund: ${fmt(REFUND)} gas back to Alice` },
  ],
  rest: {
    label: `Reserved: ${fmt(RESERVED)} gas`,
    hide: ['f0used', 'f0back', 'f1used', 'f1left', 'f1min', 'f1back', 'refund'],
    move: { f0used: DROP, f1used: DROP },
  },
  focus: 'fixed',
  play: [
    { label: `Frame 0 uses ${fmt(USED0)} of ${fmt(BUDGET)}`, hide: ['f1used', 'f1left', 'f1min', 'f1back', 'refund'], move: { f1used: DROP }, lit: ['f0used'], ms: 650 },
    { label: `Frame 1 uses ${fmt(USED1)}: ${fmt(USED)} in all`, hide: ['f1min', 'f1back', 'refund'], lit: ['f1used'], ms: 700 },
    { label: `Minimum charge: ${fmt(MINIMUM)} (${fmt(EXTRA)} more)`, hide: ['f1left', 'refund'], lit: ['f1min'], ms: 700 },
    { label: 'The rest slides back', hide: ['f1left', 'refund'], move: { f0back: fwd(Y0), f1back: fwd(Y1) }, lit: ['f0back', 'f1back'], ms: 800 },
    { label: `Refund ${fmt(REFUND)}; charged ${fmt(MINIMUM)}`, hide: ['f1left', 'f0back', 'f1back'], move: { f0back: [XR - X0, YR - Y0, -f0z], f1back: [XR - X1, YR - Y1, -f1z] }, lit: ['refund'], ms: 700 },
  ],
  caption: 'Simplified. Each frame has its own budget. What it does not use goes back.',
  status: { brief: 'eip8141' },
};

// ---------------------------------------------------------------------------------------------
// Section 6, "The three wishes, granted": Alice and a sponsor as two account cabinets, a coin rail
// between them, and the frame transaction on the rail. The sponsor's ETH coin rolls to the transaction
// and pays the fee; then Alice's USDC token rolls along the rail to the sponsor, in the same transaction.
const CAB_W = 3.4, CAB_D = 2.6, CAB_H = 3;
const SX = 17; // the sponsor's cabinet
const RY = CAB_D / 2; // the rail's centre line
const TXX = 8.4; // the transaction on the rail
const ETH0 = SX - 2.4, USDC0 = CAB_W + 0.6;
export const ftSponsor: Figure = {
  name: 'ft-sponsor',
  title: 'A sponsor pays the fee',
  desc: 'Two account cabinets stand with a coin rail between them, and the frame transaction sits on the rail. Alice is on the left, with a USDC token at her foot and no ETH. A sponsor is on the right, with an ETH coin at its foot. The sponsor’s coin rolls along the rail into the transaction and pays the fee. Then Alice’s token rolls the whole way to the sponsor. She repays the sponsor in USDC inside the same transaction and never needs ETH.',
  parts: [
    { id: 'rail', faces: [trainRails(CAB_W + 0.2, SX - 0.2, RY - BLOCK[1] / 2)] },
    { id: 'alice', faces: cabinet(0, 0, 0, CAB_W, CAB_D, CAB_H, 3, false), label: 'Alice: USDC, no ETH' },
    { id: 'tx', faces: [...box(TXX, RY - 1.2, 0, 2.6, 2.4, 0.5), ...box(TXX, RY - 1.2, 0.8, 2.6, 2.4, 0.5)], label: 'The frame transaction: its fee is paid in ETH' },
    { id: 'usdc', faces: box(USDC0, RY - 0.6, 0, 1.2, 1.2, 0.5), label: 'Alice’s USDC: 5 USDC in the draft’s example' },
    { id: 'eth', faces: coin(ETH0, RY, 0, 0.7), label: 'The sponsor’s ETH: pays the fee' },
    { id: 'sponsor', faces: cabinet(SX, 0, 0, CAB_W, CAB_D, CAB_H, 3, false), label: 'The sponsor: an account that offers to pay fees in ETH' },
  ],
  rest: { label: 'Alice holds USDC but no ETH. The sponsor holds ETH', lit: ['usdc'] },
  focus: 'eth',
  play: [
    { label: 'The sponsor checks the next frame, approves as payer, and its ETH pays the fee', move: { eth: [TXX + 1.3 - ETH0, 0, 0] }, lit: ['eth', 'tx'], ms: 1000 },
    { label: 'Then Alice pays the sponsor back in USDC, in the same transaction. She never needs ETH', move: { eth: [TXX + 1.3 - ETH0, 0, 0], usdc: [SX - 3.4 - USDC0, 0, 0] }, hide: ['eth'], lit: ['usdc'], ms: 1300 },
  ],
  caption: 'A sponsor pays the fee in ETH and is paid back in USDC, in one transaction.',
  status: { brief: 'eip8141' },
};

// ---------------------------------------------------------------------------------------------
// Section 7, "Before a block": 20 upright tiles stand for the attacker's 1,000 waiting transactions.
// Stage 1: floor rails tie every tile to one shared post, the value X; one push at the post topples
// the whole field. Stage 2: each tile is anchored to its own post, just in front of it, and the same
// push topples one. Each tile is its own part, painted back to front with its post.
const MC = 5, MR = 4, MPX = 4.4, MPY = 3.2;
const tiles: { i: number; j: number; x: number; y: number }[] = [];
for (let s = 0; s <= MC + MR; s++) for (let i = 0; i < MC; i++) { const j = s - i; if (j >= 0 && j < MR) tiles.push({ i, j, x: i * MPX, y: j * MPY }); }
const kIndex = tiles.findIndex((t) => t.i === 0 && t.j === MR - 1); // the tile the push reaches
const K = tiles[kIndex];
const standing = (x: number, y: number) => box(x, y, 0, 0.5, 2.2, 3.2);
const fallen = (x: number, y: number) => box(x, y, 0, 3.2, 2.2, 0.5); // fallen away from the push
const OWN_Y = 2.45, OWN_D = 0.6;
const own = (x: number, y: number) => box(x - 0.2, y + OWN_Y, 0, 0.9, OWN_D, 1.5); // a tile's own post
const POST: V3 = [-4.2, K.y + OWN_Y - 0.15, 0]; // the shared post, in line with the pushed tile's own post
const POST_W = 1.2, POST_D = 0.9;
const ties = tiles.map((t) => line([POST[0] + POST_W, POST[1] + POST_D / 2, 0], [t.x, t.y + 1.1, 0])).join('');
const PUSH_X = -8.5, PUSH_W = 2;
const pushTo = (edge: number): V3 => [edge - (PUSH_X + PUSH_W), 0, 0];
const JOLT = 0.8;
const J: V3 = [JOLT, 0, 0];
// Painted row by row, back to front: a row's standing tiles, then its posts (in front of the row and
// behind the next). The fallen tiles lie flat and show and hide together, so they are one part, painted
// first. The pushed tile has its own parts.
const rows = Array.from({ length: MR }, (_, j) => tiles.filter((t, n) => t.j === j && n !== kIndex));
const sIds = [...rows.map((_, j) => `st${j}`), `s${kIndex}`], oIds = [...rows.map((_, j) => `po${j}`), `o${kIndex}`];
const sK = `s${kIndex}`, fK = `f${kIndex}`, oK = `o${kIndex}`;
const fIds = ['fallen', fK];
const ownPush = K.x - 0.2;
export const ftMempool: Figure = {
  name: 'ft-mempool',
  readout: {},
  title: 'Mass invalidation, and the rule that stops it',
  desc: 'Twenty upright tiles stand for the attacker’s 1,000 waiting transactions (the draft’s number; drawn as 20). Stage 1: floor rails tie every tile to one shared post, the value X that all their checks read. A single push at the post, one transaction setting X to 1, topples the whole field. All 1,000 become invalid at once. Nodes checked 1,001 transactions, and only one pays a fee. Stage 2: each tile is anchored to its own post, its sender’s own data. The same push now topples only one tile, its own. Nodes keep about one waiting transaction per sender.',
  parts: [
    { id: 'ties', faces: [{ k: 'detail', d: ties }], label: 'Every check reads X' },
    { id: 'pusher', faces: box(PUSH_X, POST[1], 0, PUSH_W, POST_D, 1.6), label: 'One transaction writes the shared value' },
    { id: 'plate', faces: box(POST[0], POST[1], 0, POST_W, POST_D, 4.2), label: 'X: one shared value every check reads' },
    { id: 'fallen', faces: tiles.filter((_, n) => n !== kIndex).flatMap((t) => fallen(t.x, t.y)), label: 'Invalid: dropped from the mempool' },
    ...rows.flatMap((row, j): Part[] => [
      ...(j === K.j ? [{ id: sK, faces: standing(K.x, K.y), label: 'A waiting transaction' }, { id: fK, faces: fallen(K.x, K.y), label: 'Invalid: dropped from the mempool' }] : []),
      { id: `st${j}`, faces: row.flatMap((t) => standing(t.x, t.y)), label: '20 drawn for the draft’s 1,000' },
      ...(j === K.j ? [{ id: oK, faces: own(K.x, K.y), label: 'This sender’s own data' }] : []),
      { id: `po${j}`, faces: row.flatMap((t) => own(t.x, t.y)), label: 'Each sender’s own data' },
    ]),
  ],
  rest: { label: '1,000 waiting transactions share one value', hide: [...oIds, ...fIds] },
  focus: 'plate',
  play: [
    { label: 'One transaction sets X to 1', move: { pusher: pushTo(POST[0]) }, hide: [...oIds, ...fIds], lit: ['pusher'], ms: 600 },
    { label: 'All 1,000 invalid at once; one pays a fee', move: { pusher: [pushTo(POST[0])[0] + JOLT, 0, 0], plate: J }, hide: [...oIds, ...sIds], lit: ['pusher', 'plate'], ms: 700 },
    { label: 'Rule: a check reads only its sender’s data', hide: ['plate', 'ties', ...fIds], lit: [oK], ms: 600 },
    { label: 'The same push now reaches one sender', move: { pusher: pushTo(ownPush) }, hide: ['plate', 'ties', ...fIds], lit: ['pusher'], ms: 500 },
    { label: 'The same push invalidates one: its own', move: { pusher: [pushTo(ownPush)[0] + JOLT, 0, 0], [oK]: J, [fK]: J }, hide: ['plate', 'ties', ...fIds.filter((id) => id !== fK), sK], lit: [fK], ms: 700 },
  ],
  stages: [
    { label: 'One shared value', state: 1 },
    { label: 'Each sender’s own data', state: 4 },
  ],
  caption: 'Checks that share a value fall together. Checks on the sender’s own data fall alone.',
  status: { brief: 'eip8141' },
};
