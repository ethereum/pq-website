// /transition/, protocol layers (round 7 redraw): one figure per layer, size M, each drawing the real
// mechanism as a small machine on the floor.
import { box, line, disc, tileGrid, frame, type V3 } from '../lib/iso';
import { cabinet, sheetUp, press, rackUnit } from '../lib/iso-objects';
import { type Figure, type Part, type State } from './types';

// Accounts: an account cabinet with an ECDSA sheet standing in its slot. A frame-shaped carrier brings
// a post-quantum sheet, which drops into the slot beside the old one; only then does the old sheet lift
// out (adopt first, retire second, as the plan says), and the carrier returns empty.
const CW = 3, CD = 2.2, CH = 2.4;
const SLOT_Y = CD / 2 - 0.06;
const SW = 0.8; // both sheets, narrow enough to stand side by side in the slot (0.6 to 2.4 along x)
const OLD_X = 0.65, NEW_X = 1.55, NEW_X0 = 6.4; // the new sheet starts on the carrier, 6.4 along x
const CAR = frame(5.8, 0.5, 0, 2, 1.2, 0.2, 0.25);
const IN = -2; // the carrier's approach along x
const UP = CH + 0.5 - 0.25; // from the carrier's deck to just above the cabinet
const OVER = NEW_X - NEW_X0 - IN; // from above the carrier to above its place in the slot
const car = (dx: number) => ({ carrier: [dx, 0, 0] as V3 });
// Tightened (round 14): the carrier waits close by, and the old sheet lifts only clear of the slot.
const HOME = 0.4, GONE: V3 = [0, 0, 1.4];
export const layerAccounts: Figure = {
  name: 'layer-accounts',
  unit: 1,
  focus: 'old',
  title: 'Execution: same account, new signature',
  desc: 'An account is drawn as a cabinet with drawers and a slot on top, where its Elliptic Curve Digital Signature Algorithm (ECDSA) signature sheet stands. A frame-shaped carrier on the floor brings a larger post-quantum sheet. Playing it brings the carrier up. The new sheet rises over the cabinet and drops into the slot beside the old one. Then the old sheet lifts out, and the carrier returns empty. The account stays the same throughout.',
  parts: [
    { id: 'account', faces: cabinet(0, 0, 0, CW, CD, CH, 3, true), label: 'The account: it stays' },
    { id: 'old', faces: sheetUp(OLD_X, SLOT_Y, CH, SW, 0.8), label: 'Its ECDSA signature' },
    { id: 'carrier', faces: [...CAR.back, ...CAR.front], label: 'A frame transaction carries the new scheme' },
    { id: 'new', faces: sheetUp(NEW_X0, SLOT_Y, 0.25, SW, 1.5), label: 'A post-quantum signature' },
  ],
  rest: { label: 'Today: the account signs with ECDSA', lit: ['old'], move: { ...car(HOME), new: [HOME, 0, 0] } },
  play: [
    { label: 'A frame transaction brings a post-quantum signature', move: { ...car(IN), new: [IN, 0, 0] }, lit: ['new'], ms: 500 },
    { label: 'A frame transaction brings a post-quantum signature', move: { ...car(IN), new: [IN, 0, UP + 0.4] }, lit: ['new'], ms: 400 },
    { label: 'A frame transaction brings a post-quantum signature', move: { ...car(IN), new: [IN + OVER, 0, UP + 0.4] }, lit: ['new'], ms: 450 },
    { label: 'The account adopts it alongside ECDSA', move: { ...car(IN), new: [IN + OVER, 0, UP] }, lit: ['new'], ms: 300 },
    { label: 'Then ECDSA is retired', move: { old: GONE, ...car(IN), new: [IN + OVER, 0, UP] }, hide: ['old'], lit: ['old'], ms: 450 },
    { label: 'Same account, post-quantum signature', move: { old: GONE, ...car(HOME), new: [IN + OVER, 0, UP] }, hide: ['old'], lit: ['new'], ms: 500 },
  ],
  stages: [
    { label: 'Post-quantum signature arrives', state: 2 },
    { label: 'Adopted alongside ECDSA', state: 3 },
    { label: 'ECDSA retired', state: 4 },
    { label: 'Done', state: 5 },
  ],
};

// Accounts, an alternate take: no carrier flying a sheet in. The cabinet has two slots from the
// start; the new, taller sheet rises straight out of the floor into its own slot (the rise-from-the-
// floor idiom used elsewhere on the page, for Data and the signature sizes), stands beside ECDSA for
// a moment — both lit, since the account now accepts either — then ECDSA sinks back into the floor,
// retired. The cabinet itself never moves.
const ALT_NEW_H = 1.5, ALT_OLD_H = 0.8;
const ALT_BELOW: V3 = [0, 0, -(ALT_NEW_H + 0.2)];
const ALT_GONE: V3 = [0, 0, -(ALT_OLD_H + 0.2)];
export const layerAccountsAlt: Figure = {
  name: 'layer-accounts-alt',
  unit: 1,
  focus: 'new',
  title: 'Execution (alternate): same account, new signature',
  desc: 'An account is drawn as a plain cabinet with a slot on top. Its Elliptic Curve Digital Signature Algorithm (ECDSA) signature sheet stands there. Playing it raises a taller post-quantum signature straight out of the floor into a second slot. The two stand together for a moment: the account now accepts either. Then the ECDSA sheet sinks back into the floor, retired. The cabinet itself never moves.',
  parts: [
    { id: 'account', faces: cabinet(0, 0, 0, CW, CD, CH, 1, true), label: 'The account: it stays' },
    { id: 'old', faces: sheetUp(OLD_X, SLOT_Y, CH, SW, ALT_OLD_H), label: 'Its ECDSA signature' },
    { id: 'new', faces: sheetUp(NEW_X, SLOT_Y, CH, SW, ALT_NEW_H), label: 'A post-quantum signature' },
  ],
  rest: { label: 'Today: the account signs with ECDSA', lit: ['old'], move: { new: ALT_BELOW } },
  play: [
    { label: 'A post-quantum signature rises into its own slot', lit: ['new'], ms: 600 },
    { label: 'The account adopts it alongside ECDSA', lit: ['new', 'old'], ms: 350 },
    { label: 'Then ECDSA is retired', move: { old: ALT_GONE }, hide: ['old'], lit: ['old'], ms: 500 },
    { label: 'Same account, post-quantum signature', move: { old: ALT_GONE }, hide: ['old'], lit: ['new'], ms: 400 },
  ],
  stages: [
    { label: 'Post-quantum signature rises', state: 0 },
    { label: 'Adopted alongside ECDSA', state: 1 },
    { label: 'ECDSA retired', state: 2 },
    { label: 'Done', state: 3 },
  ],
};

// Consensus: vote tiles on the floor, and a press that turns many votes into one slab. The tiles grow
// from BLS (96 bytes) to post-quantum signatures (illustrated with the leanXMSS registration proof size
// from EIP-8483), then flow into the press row by row,
// and one small dense slab, the proof, comes out the other side.
const COLS = 3, ROWS = 4, PITCH = 1.1;
const cells = Array.from({ length: COLS * ROWS }, (_, i) => ({ id: i, x: (i % COLS) * PITCH, y: Math.floor(i / COLS) * PITCH }));
const PX = 4.6, PY = 0.6, PW = 2.4, PD = 3;
const P = press(PX, PY, PW, PD, 2);
const INTO = (x: number, y: number): V3 => [PX + PW / 2 - 0.45 - x, PY + PD / 2 - 0.45 - y, 0.3];
const smallIds = cells.map((c) => `s${c.id}`), bigIds = cells.map((c) => `b${c.id}`);
const gather = Object.fromEntries(cells.map((c) => [`b${c.id}`, INTO(c.x, c.y)]));
const OUTX = PX + PW + 1.8; // the proof's far edge once it has come out
export const layerConsensus: Figure = {
  name: 'layer-consensus',
  unit: 1,
  readout: {},
  focus: 'b0',
  title: 'Consensus: votes grow, then go through the press',
  desc: 'Twelve vote tiles lie on the floor, each a validator signature, with a press beside them. At first each tile is a Boneh–Lynn–Shacham (BLS) signature of 96 bytes. Then each grows to illustrate a post-quantum leanXMSS signature. The first joint Hegotá devnet uses a 1,894-byte leanXMSS proof of possession. leanVM bindings v0.24.0 uses a 2,264-byte leanXMSS signature that includes the index of its one-time leaf. Final attestation parameters are open. The tiles flow into the press row by row, and one small, dense slab comes out. It is one leanVM proof that stands for all of them; this aggregation is still under development.',
  parts: [
    ...cells.map((c): Part => ({ id: `s${c.id}`, faces: box(c.x, c.y, 0, 0.9, 0.9, 0.12), label: 'A vote: a BLS signature, 96 bytes' })),
    ...cells.map((c): Part => ({ id: `b${c.id}`, faces: box(c.x, c.y, 0, 0.9, 0.9, 0.7), label: 'A post-quantum vote: a leanXMSS signature, 1,894 bytes' })),
    { id: 'press', faces: P.frame, label: 'Aggregation: a leanVM proof' },
    { id: 'head', faces: P.head },
    { id: 'proof', faces: box(OUTX - 1.2, PY + PD / 2 - 0.6, 0, 1.2, 1.2, 0.5), label: 'One proof for all the votes' },
  ],
  rest: { label: '96 bytes each: BLS votes today', hide: [...bigIds, 'proof'], lit: [smallIds[0]] },
  play: [
    { label: '96 bytes each: BLS votes today', hide: [...bigIds, 'proof'], lit: [smallIds[0]], ms: 450 },
    { label: '1,894 bytes each: earlier leanXMSS parameters', hide: [...smallIds, 'proof'], lit: [bigIds[0]], ms: 600 },
    { label: 'leanVM aggregates the votes', move: gather, hide: [...smallIds, ...bigIds, 'proof'], stagger: true, ms: 600 },
    { label: 'One proof stands for all of them', move: { ...gather, head: [0, 0, -0.5], proof: [0, 0, 0] }, hide: [...smallIds, ...bigIds], lit: ['proof'], ms: 500 },
  ],
  stages: [
    { label: '96 bytes each', state: 0 },
    { label: 'leanXMSS size example', state: 1 },
    { label: 'One proof', state: 3 },
  ],
};
// The proof starts inside the press and slides out along x.
layerConsensus.rest.move = { proof: [-(OUTX - PX - PW / 2), 0, 0] };
layerConsensus.play[0].move = { proof: [-(OUTX - PX - PW / 2), 0, 0] };
layerConsensus.play[1].move = { proof: [-(OUTX - PX - PW / 2), 0, 0] };
(layerConsensus.play[2].move as Record<string, V3>).proof = [-(OUTX - PX - PW / 2), 0, 0];

// Data: a grid of blob cells on the floor with a round seal (KZG) above it. The seal lifts away and a
// hash tree grows up from the cells to one root.
const G = 4, CELL = 1;
const TY = 2.5; // the tree stands in the x-z plane over the cells' middle
const leaves = [0.5, 1.5, 2.5, 3.5];
const treePath = [
  ...leaves.map((x) => line([x, TY, 0.3], [x, TY, 1.3])),
  line([0.5, TY, 1.3], [1.5, TY, 1.3]), line([2.5, TY, 1.3], [3.5, TY, 1.3]),
  line([1, TY, 1.3], [1, TY, 2.3]), line([3, TY, 1.3], [3, TY, 2.3]),
  line([1, TY, 2.3], [3, TY, 2.3]), line([2, TY, 2.3], [2, TY, 3]),
].join('');
export const layerData: Figure = {
  name: 'layer-data',
  unit: 1,
  focus: 'seal',
  title: 'Data: a hash tree replaces the seal',
  desc: 'A grid of blob cells lies on the floor, with a round seal above it: the Kate–Zaverucha–Goldberg (KZG) commitment. Playing it lifts the seal away. Then a hash tree grows up from the cells to one root, the hash-based commitment that replaces the seal.',
  parts: [
    { id: 'cells', faces: tileGrid(0, 0, 0, G, G, CELL, 0.3), label: 'Blob data' },
    { id: 'tree', faces: [{ k: 'draw', d: treePath }] },
    { id: 'seal', faces: disc(G / 2, G / 2, 1.2, 1.4, 0.3), label: 'The seal to replace: KZG' },
    { id: 'root', faces: box(1.65, TY - 0.35, 3, 0.7, 0.7, 0.7), label: 'The new commitment: one hash root' },
  ],
  rest: { label: 'Today: KZG commits to blob data', lit: ['seal'], hide: ['root'], draw: { tree: 0 }, move: { root: [0, 0, 0.8] } },
  play: [
    { label: 'KZG is removed', move: { seal: [0, 0, 3], root: [0, 0, 0.8] }, hide: ['seal', 'root'], draw: { tree: 0 }, ms: 700 },
    { label: 'A hash tree is built over the blob data', move: { seal: [0, 0, 3], root: [0, 0, 0.8] }, hide: ['seal', 'root'], draw: { tree: 1 }, ms: 1100 },
    { label: 'A hash root commits to the data; STARK proofs cover availability', move: { seal: [0, 0, 3] }, hide: ['seal'], draw: { tree: 1 }, lit: ['root'], ms: 500 },
  ],
  stages: [
    { label: 'KZG removed', state: 0 },
    { label: 'Hash tree built', state: 1 },
    { label: 'Hash root commits', state: 2 },
  ],
};

// Code: four rack units (clients) in a row. A proof stamp moves along and presses each one; the pressed
// top lights for a moment, then settles back to texture.
const RX = [0, 2.8, 5.6, 8.4], RW = 2.2, RD = 1.6, RH = 0.6;
const STAMP = { x: 0.6, y: 0.3, z: RH + 0.9 };
const tops = RX.map((x, i): Part => ({ id: `top${i}`, faces: [{ k: 'top', d: box(x, 0, 0, RW, RD, RH)[2].d }] }));
const over = (i: number): V3 => [RX[i], 0, 0];
const CHECK = 'Each client is checked against the formal specification';
const codeStates: State[] = RX.flatMap((_, i) => [
  { label: CHECK, move: { stamp: over(i) }, ms: 180 },
  { label: CHECK, move: { stamp: [RX[i], 0, -0.7] }, lit: [`top${i}`], ms: 200 },
  { label: CHECK, move: { stamp: over(i) }, lit: [`top${i}`], ms: 200 },
]);
codeStates[codeStates.length - 1] = { label: 'Ongoing work, with reproduced findings and client diversity', move: { stamp: over(3) }, ms: 300 };
export const layerCode: Figure = {
  name: 'layer-code',
  unit: 1,
  focus: 'stamp',
  title: 'Code: a proof stamp presses each client',
  desc: 'Four rack units stand in a row, one per client implementation. A proof stamp moves along the row and presses each one in turn. The pressed top lights for a moment, then settles back. The stamp stands for checking each client against the formal specification and its proofs. The figure shows no client as fully proven.',
  parts: [
    ...RX.flatMap((x, i): Part[] => [
      { id: `c${i}`, faces: rackUnit(x, 0, 0, RW, RD, RH), label: `Client ${i + 1}` },
      tops[i],
    ]),
    { id: 'stamp', faces: [...box(STAMP.x, STAMP.y, STAMP.z, 1, 1, 0.5), ...box(STAMP.x + 0.35, STAMP.y + 0.35, STAMP.z + 0.5, 0.3, 0.3, 0.6)], label: 'A proof stamp' },
  ],
  rest: { label: 'Independent clients implement the same rules', move: { stamp: [-1.4, 0, 0] } },
  play: codeStates,
  stages: RX.map((_, i) => ({ label: `Client ${i + 1} checked`, state: i * 3 + 1 })),
};
