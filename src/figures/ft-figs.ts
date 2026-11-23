// Frame transactions explainer, one figure per section (round 7, part E). Numbers are the draft's
// (src/content/explainers/frame-transactions.mdx), carried exactly.
import { box, slab, line, arch, key, coin, corners, type Face, type V3 } from '../lib/iso';
import { up, type Figure, type Part, type State } from './types';

const fmt = (n: number) => n.toLocaleString('en-US');
const X = (dx: number, dz = 0): V3 => [dx, 0, dz];
const Y = (dy: number): V3 => [0, dy, 0];

// ---------------------------------------------------------------------------------------------
// Section 2, "What the three rules forbid": three closed gates, one per rule. Each stage lifts one
// gate's bar, and the wish waiting in front of it passes through.
const GP = 10; // gate pitch along x
const GW = 7, GD = 2.6, GH = 7.5; // gate width, depth, height
const gx = (i: number) => i * GP;
const RULES = [
  { rule: 'Rule 1: only ECDSA signatures', wish: 'Wish: another signature method, safe against quantum computers', open: 'Gate 1 opens: any signature method can pass' },
  { rule: 'Rule 2: the sender pays the fee', wish: 'Wish: someone else pays the fee', open: 'Gate 2 opens: someone else can pay' },
  { rule: 'Rule 3: one action per transaction', wish: 'Wish: two actions, all or nothing', open: 'Gate 3 opens: several actions, all or nothing' },
];
const FLOOR = 0.6;
const WY = 6.4; // where the wishes wait, in front of the gates
const wishFaces = (i: number): Face[] => {
  const x = gx(i);
  if (i === 0) return key(x + 1.4, WY + 0.3, FLOOR, 4.2);
  if (i === 1) return coin(x + GW / 2, WY + 1.3, FLOOR, 1.1);
  return [...box(x + 1.8, WY + 0.6, FLOOR, 1.5, 1.5, 1.5), ...box(x + 3.7, WY + 0.6, FLOOR, 1.5, 1.5, 1.5)];
};
const THROUGH = -WY + 0.1; // a wish moves into the open gate
const ruleParts: Part[] = [
  { id: 'floor', faces: slab(-1.5, -1.5, 0, 2 * GP + GW + 3, WY + 4.5, FLOOR) },
  ...RULES.flatMap((r, i): Part[] => [
    { id: `wish${i}`, faces: wishFaces(i), label: r.wish },
    { id: `gate${i}`, faces: arch(gx(i), 0, FLOOR, GW, GD, GH, 1.2), label: r.rule },
    { id: `bar${i}`, faces: box(gx(i) + 0.3, GD + 0.1, FLOOR + 2.2, GW - 0.6, 0.6, 1), label: r.rule },
  ]),
];
const opened = (n: number): State => {
  const move: Record<string, V3> = {};
  const hide: string[] = [];
  for (let i = 0; i < n; i++) { move[`bar${i}`] = up(5); move[`wish${i}`] = Y(THROUGH); hide.push(`bar${i}`); }
  return { label: RULES[n - 1].open + (n === 3 ? '. EIP-8141 removes all three rules' : ''), move, hide, lit: [`wish${n - 1}`], ms: 950 };
};
export const ftRules: Figure = {
  name: 'ft-rules',
  title: 'Three fixed rules as three closed gates',
  desc: 'Three gates stand in a row, each closed by a bar: rule 1, only ECDSA signatures; rule 2, the sender pays the fee; rule 3, one action per transaction. In front of each waits what the rule forbids: a different key, someone else’s coin, two actions together. Each stage lifts one bar out of its gate and lets the wish through. EIP-8141 removes all three rules.',
  parts: ruleParts,
  bounds: [...corners(-1.5, -1.5, 0, 2 * GP + GW + 3, WY + 4.5, FLOOR + GH), ...corners(0, GD, 0, 2 * GP + GW, 0.7, FLOOR + 3.2 + 5)],
  rest: { label: 'Three fixed rules, three closed gates', lit: ['bar0'] },
  focus: 'gate0',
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
// turns on the first lamp, then the second; the third stage is the failure case. A lamp that is on
// stands raised and solid.
const FW = 24, FD = 16, FT = 2.2;
const CZ = FT + 2.6; // the check frame sits above the act frame
const windowGroove = (z: number) => [line([4, 4, z], [FW - 4, 4, z]), line([FW - 4, 4, z], [FW - 4, FD - 4, z]), line([FW - 4, FD - 4, z], [4, FD - 4, z]), line([4, FD - 4, z], [4, 4, z])].join('');
const LAMP_UP = up(1.2);
const RUN: V3 = [0, 7, 0]; // the act frame slides out from under the check frame: it has run
export const ftApprove: Figure = {
  name: 'ft-approve',
  title: 'APPROVE turns on two lamps',
  desc: 'A check frame drawn as a slab with a window, above an act frame, with two lamps on top, both off. Stage 1: the account runs APPROVE and the first lamp, “may act as the sender”, turns on. Stage 2: the second lamp, “fee payer”, turns on, the act frame slides out and runs, and the transaction is valid. Stage 3, the failure case: the act frame has run, but the second lamp is still off when the last frame ends; nobody pays, and the transaction is invalid.',
  parts: [
    { id: 'act', faces: [...box(0, 0, 0, FW, FD, FT), { k: 'groove', d: line([3, FD / 2, FT], [FW - 3, FD / 2, FT]) }], label: 'Act frame: runs as the sender, only once the first lamp is on' },
    { id: 'check', faces: [...box(0, 0, CZ, FW, FD, FT), { k: 'groove', d: windowGroove(CZ + FT) }], label: 'Check frame: the account’s code runs APPROVE' },
    { id: 'lamp1', faces: box(7, 6, CZ + FT, 3.4, 3.4, 2.4), label: 'Lamp 1: may act as the sender (APPROVE with scope 2, or 3 for both)' },
    { id: 'lamp2', faces: box(14, 6, CZ + FT, 3.4, 3.4, 2.4), label: 'Lamp 2: fee payer (APPROVE with scope 1, or 3 for both)' },
  ],
  bounds: [...corners(0, 0, 0, FW, FD + 7, CZ + FT), ...corners(7, 6, CZ + FT, 10.4, 3.4, 2.4 + 1.2)],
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
  caption: 'An account says yes with APPROVE. No fee payer, no valid transaction.',
  status: { brief: 'eip8141' },
};

// ---------------------------------------------------------------------------------------------
// Section 5, "Gas: a budget for each frame": Alice's gas to scale, 1 unit = 1,000 gas. The fixed
// cost and each frame's budget lie as bars in their own row. As each frame runs, its used gas drops
// in; the minimum charge per byte keeps 420 of what is left; the rest slides out as the refund.
const FIXED = 22790, BUDGET = 5000, USED0 = 100, USED1 = 2600, MINIMUM = 25910, RESERVED = 32790;
const USED = FIXED + USED0 + USED1; // 25,490
const EXTRA = MINIMUM - USED; // 420, what the minimum adds
const REFUND = RESERVED - MINIMUM; // 6,880
const G = (gas: number) => gas / 1000;
const BD = 3, BH = 1.6, TT = 0.3; // bar depth, bar height, tray thickness
const R0 = 0, R1 = 4.6, R2 = 9.2; // rows: fixed cost, frame 0, frame 1
const bar = (x: number, y: number, gas: number) => box(x, y, TT, G(gas), BD, BH);
const tray = (y: number, gas: number) => slab(-0.3, y - 0.3, 0, G(gas) + 0.6, BD + 0.6, TT);
// Where the refund lands, in the front row: frame 1's leftover slides along its row; frame 0's slides
// along its own, then forward to meet it.
const RX = 8;
const f0back0 = G(USED0), f1back0 = G(USED1 + EXTRA);
const f0move = X(RX - f0back0);
const f1move = X(RX + G(BUDGET - USED0) - f1back0);
const DROP = up(3);
export const ftGas: Figure = {
  name: 'ft-gas',
  title: 'Alice’s gas, to scale',
  desc: `Alice’s gas drawn to scale as bars, one row each: the fixed cost of ${fmt(FIXED)} gas, and the two frames’ budgets of ${fmt(BUDGET)} each, ${fmt(RESERVED)} reserved in all. Frame 0 runs and uses ${fmt(USED0)} gas; frame 1 uses ${fmt(USED1)}, for ${fmt(USED)} used. The minimum charge per byte raises the charge to ${fmt(MINIMUM)}, keeping ${fmt(EXTRA)} more of the reserve. The other ${fmt(REFUND)} gas slides out as the refund to Alice.`,
  parts: [
    { id: 'fixed', faces: bar(0, R0, FIXED), label: `Fixed cost: ${fmt(FIXED)} gas (base, frames, signature bytes, signature check, ETH sent)` },
    { id: 't0', faces: tray(R1, BUDGET), label: `Frame 0’s budget: ${fmt(BUDGET)} gas reserved` },
    { id: 'f0res', faces: bar(0, R1, BUDGET), label: `Frame 0’s budget: ${fmt(BUDGET)} gas reserved` },
    { id: 'f0used', faces: bar(0, R1, USED0), label: `Frame 0 used ${fmt(USED0)} gas` },
    { id: 'f0back', faces: bar(f0back0, R1, BUDGET - USED0), label: 'Frame 0’s unused gas' },
    { id: 't1', faces: tray(R2, BUDGET), label: `Frame 1’s budget: ${fmt(BUDGET)} gas reserved` },
    { id: 'f1res', faces: bar(0, R2, BUDGET), label: `Frame 1’s budget: ${fmt(BUDGET)} gas reserved` },
    { id: 'f1used', faces: bar(0, R2, USED1), label: `Frame 1 used ${fmt(USED1)} gas, the first access to Bob’s account` },
    { id: 'f1left', faces: bar(G(USED1), R2, BUDGET - USED1), label: 'Frame 1’s unused gas' },
    { id: 'f1min', faces: bar(G(USED1), R2, EXTRA), label: `The minimum charge per byte adds ${fmt(EXTRA)} gas: ${fmt(MINIMUM)} charged` },
    { id: 'f1back', faces: bar(f1back0, R2, BUDGET - USED1 - EXTRA), label: 'Frame 1’s unused gas, less the minimum charge' },
    { id: 'refund', faces: bar(RX, R2, REFUND), label: `The refund: ${fmt(REFUND)} gas back to Alice` },
  ],
  bounds: [...corners(-0.3, R0, 0, G(FIXED) + 0.3, BD, BH + TT), ...corners(-0.3, R1 - 0.3, 0, RX + G(REFUND) + 0.3, R2 + BD + 0.6 - R1, BH + TT), ...corners(0, R1, 0, G(BUDGET), R2 + BD - R1, BH + TT + 3)],
  rest: {
    label: `Alice reserves ${fmt(RESERVED)} gas: the fixed cost, ${fmt(FIXED)}, and two budgets of ${fmt(BUDGET)}`,
    hide: ['f0used', 'f0back', 'f1used', 'f1left', 'f1min', 'f1back', 'refund'],
    move: { f0used: DROP, f1used: DROP },
  },
  focus: 'fixed',
  play: [
    { label: `Frame 0 runs: it uses ${fmt(USED0)} of its ${fmt(BUDGET)}`, hide: ['f0res', 'f1used', 'f1left', 'f1min', 'f1back', 'refund'], move: { f1used: DROP }, lit: ['f0used'], ms: 650 },
    { label: `Frame 1 runs: it uses ${fmt(USED1)}, the first access to Bob’s account. ${fmt(USED)} used in all`, hide: ['f0res', 'f1res', 'f1min', 'f1back', 'refund'], lit: ['f1used'], ms: 700 },
    { label: `The minimum charge per byte is higher: ${fmt(MINIMUM)}, so ${fmt(EXTRA)} more is kept`, hide: ['f0res', 'f1res', 'f1left', 'refund'], lit: ['f1min'], ms: 700 },
    { label: `What is left slides back as the refund`, hide: ['f0res', 'f1res', 'f1left', 'refund'], move: { f0back: f0move, f1back: f1move }, lit: ['f0back'], ms: 800 },
    { label: `Refund: ${fmt(REFUND)} gas goes back to Alice. She is charged ${fmt(MINIMUM)}`, hide: ['f0res', 'f1res', 'f1left', 'f0back', 'f1back'], move: { f0back: [f0move[0], R2 - R1, 0], f1back: f1move }, lit: ['refund'], ms: 700 },
  ],
  caption: 'Simplified. Each frame has its own budget. What it does not use goes back.',
  status: { brief: 'eip8141' },
};

// ---------------------------------------------------------------------------------------------
// Section 6, "The three wishes, granted": Alice and a sponsor, with the transaction between them. The
// sponsor's ETH pays the fee; then Alice's USDC goes to the sponsor, inside the same transaction.
const AH = 3, AD = 7;
export const ftSponsor: Figure = {
  name: 'ft-sponsor',
  title: 'A sponsor pays the fee',
  desc: 'Two accounts with a frame transaction between them: Alice on the left, holding a USDC token and no ETH, and a sponsor on the right, holding an ETH coin. The sponsor’s coin moves into the transaction and pays the fee. Then Alice’s token moves across to the sponsor: she repays it in USDC inside the same transaction, and never needs ETH.',
  parts: [
    { id: 'alice', faces: box(0, 0, 0, 6, AD, AH), label: 'Alice: USDC, no ETH' },
    { id: 'tx', faces: [...box(10, 0, 0, 8, AD, 1.3), ...box(10, 0, 1.7, 8, AD, 1.3)], label: 'The frame transaction: its fee is paid in ETH' },
    { id: 'sponsor', faces: box(22, 0, 0, 6, AD, AH), label: 'The sponsor: an account that offers to pay fees in ETH' },
    { id: 'eth', faces: coin(25, 2.2, AH, 1.4), label: 'The sponsor’s ETH: pays the fee' },
    { id: 'usdc', faces: box(1.6, 3.8, AH, 2.8, 2.8, 0.6), label: 'Alice’s USDC: 5 USDC in the draft’s example' },
  ],
  bounds: corners(0, 0, 0, 28, AD, AH + 1),
  rest: { label: 'Alice holds USDC but no ETH. The sponsor holds ETH', lit: ['usdc'] },
  focus: 'eth',
  play: [
    { label: 'The sponsor checks the next frame, approves as payer, and its ETH pays the fee', move: { eth: X(-11) }, lit: ['eth'], ms: 1100 },
    { label: 'Then Alice pays the sponsor back in USDC, in the same transaction. She never needs ETH', move: { eth: X(-11), usdc: X(22) }, lit: ['usdc'], ms: 1300 },
  ],
  caption: 'A sponsor pays the fee in ETH and is paid back in USDC, in one transaction.',
  status: { brief: 'eip8141' },
};

// ---------------------------------------------------------------------------------------------
// Section 7, "Before a block": 20 tiles stand for the attacker's 1,000 waiting transactions. Stage 1:
// they all stand on one plate, the shared value X; one push on it knocks them all over. Stage 2: each
// stands on its own sender's base, and the same push knocks over one.
const MC = 5, MR = 4, MPX = 4.4, MPY = 3.2, TZ = 0.8;
const tiles: { i: number; j: number; x: number; y: number }[] = [];
for (let s = 0; s <= MC + MR; s++) for (let i = 0; i < MC; i++) { const j = s - i; if (j >= 0 && j < MR) tiles.push({ i, j, x: i * MPX, y: j * MPY }); }
const isK = (t: { i: number; j: number }) => t.i === 0 && t.j === MR - 1; // the tile the push reaches
const standing = (x: number, y: number) => box(x, y, TZ, 0.5, 2.2, 3.2);
const fallen = (x: number, y: number) => box(x, y, TZ, 3.2, 2.2, 0.5); // fallen away from the push
const base = (x: number, y: number) => box(x - 0.6, y - 0.3, 0, 3.9, 2.8, TZ);
const K = tiles.find(isK)!;
// Painted back to front: the tiles behind the pushed one, the pushed one, then the tiles in front.
const kDepth = K.i + K.j;
const before = tiles.filter((t) => !isK(t) && t.i + t.j <= kDepth);
const after = tiles.filter((t) => t.i + t.j > kDepth);
const PLATE_X = -1;
const plateW = (MC - 1) * MPX + 3.3 + 0.3 - PLATE_X;
const PUSH_X = -6.5, PUSH_W = 2;
const pushTo = (edge: number) => X(edge - (PUSH_X + PUSH_W));
const JOLT = 0.8;
const mempoolHidden = ['bases', 'base-k', 'bases-b', 'fallen', 'fallen-k', 'fallen-b'];
export const ftMempool: Figure = {
  name: 'ft-mempool',
  title: 'Mass invalidation, and the rule that stops it',
  desc: 'Twenty standing tiles stand for the attacker’s 1,000 waiting transactions (the draft’s number; drawn as 20). Stage 1: every tile stands on one shared plate, the value X that all their checks read. A single push on the plate, one transaction setting X to 1, knocks every tile over: all 1,000 become invalid at once, and only one transaction pays a fee. Stage 2: each tile stands on its own base, its sender’s own data. The same push now knocks over only one tile.',
  parts: [
    { id: 'pusher', faces: box(PUSH_X, K.y, 0, PUSH_W, 2.2, 1.6), label: 'One transaction that writes the value the checks read' },
    { id: 'plate', faces: slab(PLATE_X, -0.8, 0, plateW, (MR - 1) * MPY + 2.2 + 1.4, TZ), label: 'X: one shared value every check reads' },
    { id: 'bases', faces: before.flatMap((t) => base(t.x, t.y)), label: 'Each sender’s own data' },
    { id: 'base-k', faces: base(K.x, K.y), label: 'This sender’s own data' },
    { id: 'bases-b', faces: after.flatMap((t) => base(t.x, t.y)), label: 'Each sender’s own data' },
    { id: 'standing', faces: before.flatMap((t) => standing(t.x, t.y)), label: 'Waiting transactions: 20 drawn for the draft’s 1,000' },
    { id: 'fallen', faces: before.flatMap((t) => fallen(t.x, t.y)), label: 'Invalid: dropped from the mempool' },
    { id: 'standing-k', faces: standing(K.x, K.y), label: 'A waiting transaction' },
    { id: 'fallen-k', faces: fallen(K.x, K.y), label: 'Invalid: dropped from the mempool' },
    { id: 'standing-b', faces: after.flatMap((t) => standing(t.x, t.y)), label: 'Waiting transactions: 20 drawn for the draft’s 1,000' },
    { id: 'fallen-b', faces: after.flatMap((t) => fallen(t.x, t.y)), label: 'Invalid: dropped from the mempool' },
  ],
  bounds: [...corners(PUSH_X, -0.8, 0, PLATE_X + plateW + JOLT - PUSH_X, (MR - 1) * MPY + 3.6, TZ + 3.2)],
  rest: { label: 'An attacker’s 1,000 waiting transactions, all checking one shared value X', hide: mempoolHidden },
  focus: 'plate',
  play: [
    { label: 'One transaction sets X to 1', move: { pusher: pushTo(PLATE_X) }, hide: mempoolHidden, lit: ['pusher'], ms: 600 },
    {
      label: 'All 1,000 become invalid at once. Nodes checked 1,001 transactions; one pays a fee',
      move: { pusher: [pushTo(PLATE_X)[0] + JOLT, 0, 0], ...Object.fromEntries(['plate', 'standing', 'standing-k', 'standing-b', 'fallen', 'fallen-k', 'fallen-b'].map((id) => [id, X(JOLT)])) },
      hide: ['bases', 'base-k', 'bases-b', 'standing', 'standing-k', 'standing-b'],
      lit: ['pusher'],
      ms: 700,
    },
    { label: 'The rule: a check reads only data its own sender can change', hide: ['plate', 'fallen', 'fallen-k', 'fallen-b'], lit: ['base-k'], ms: 600 },
    { label: 'The same push now reaches one sender', move: { pusher: pushTo(K.x - 0.6) }, hide: ['plate', 'fallen', 'fallen-k', 'fallen-b'], lit: ['pusher'], ms: 500 },
    {
      label: 'It invalidates one transaction, its own. Nodes keep about one waiting transaction per sender',
      move: { pusher: [pushTo(K.x - 0.6)[0] + JOLT, 0, 0], 'base-k': X(JOLT), 'standing-k': X(JOLT), 'fallen-k': X(JOLT) },
      hide: ['plate', 'fallen', 'fallen-b', 'standing-k'],
      lit: ['fallen-k'],
      ms: 700,
    },
  ],
  stages: [
    { label: 'One shared value', state: 1 },
    { label: 'Each sender’s own data', state: 4 },
  ],
  caption: 'Checks that share a value fall together. Checks on the sender’s own data fall alone.',
  status: { brief: 'eip8141' },
};
