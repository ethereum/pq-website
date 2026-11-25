// Home, TL;DR: one small vignette (size S) beside each of the four lines (round 7 redraw). No locks here:
// the protocol is a building section of four slabs, the chain is a train on rails, a target or a gate
// is a gantry over the rails.
import { box, line, rails, ethMark, type Face, type V3 } from '../lib/iso';
import { block, link, trainXs, trainRails, gantry, ruler, token, rackUnit, sheetUp } from '../lib/iso-objects';
import { type Figure, type Part, type State } from './types';
import research from '../content/pqai/research.json';

// The building section: four slabs, code at the bottom, then data, consensus and accounts on top.
const SW = 3, SD = 3, ST = 0.6, SG = 0.1;
const LEVELS = ['Code', 'Data', 'Consensus', 'Accounts'];
const zAt = (i: number) => i * (ST + SG);

// What is changing (drawn unlike "Where it stands", which is the building section): three signature
// sheets stand in a row, one per layer whose cryptography is replaced, accounts, consensus and data,
// with the code layer's rack unit at the end. One at a time, the old sheet lifts out along z and a
// taller new one drops into its place. The rack unit stays. Heights are not to scale.
const SX = [0, 1.9, 3.8], SH_OLD = 1.1, SH_NEW = 2.1, SHW = 1.1;
const swapped = [3, 2, 1]; // accounts first, then consensus, then data
const LIFT: V3 = [0, 0, 2.6];
const changing = (k: number): State => {
  const move: Record<string, V3> = {};
  const hide: string[] = [];
  swapped.forEach((lv, j) => {
    if (j < k) { move[`o${lv}`] = LIFT; hide.push(`o${lv}`); }
    else { move[`n${lv}`] = LIFT; hide.push(`n${lv}`); }
  });
  const last = swapped[k - 1];
  return { label: k ? `${LEVELS[last]}: replaced` : 'Three layers to replace, code stays', move, hide, lit: k ? [`n${last}`] : [], ms: 650 };
};
export const tldrChanging: Figure = {
  name: 'tldr-changing',
  size: 'S',
  unit: 1,
  focus: 'o3',
  title: 'Three layers being replaced',
  desc: 'Three signature sheets stand in a row, one for each layer whose cryptography is replaced: accounts, consensus and data. A rack unit at the end stands for the code layer. Playing it replaces the sheets one at a time: accounts, then consensus, then data. Each old sheet lifts out, and a taller new sheet drops into its place. The rack unit stays. The heights are not to scale.',
  parts: [
    { id: 'o0', faces: rackUnit(5.6, -0.2, 0, 1.6, 1.3, 0.6), label: 'Code: it stays, and is hardened' },
    ...[3, 2, 1].flatMap((lv, j): Part[] => [
      { id: `o${lv}`, faces: sheetUp(SX[j], 0, 0, SHW, SH_OLD), label: `${LEVELS[lv]}: the cryptography to replace` },
      { id: `n${lv}`, faces: sheetUp(SX[j], 0, 0, SHW, SH_NEW), label: `${LEVELS[lv]}: the new cryptography` },
    ]),
  ],
  rest: changing(0),
  play: [1, 2, 3].map(changing),
};

// Where it stands: the same section, each slab drawn at the status of the work that changes it:
// dashed (research or a draft), scaffolded (in progress: proposed for a fork) or solid with texture
// (specified: scheduled, or formally specified). Built from page data; hover gives the status.
// `claimLabel` is the short name of the claim, used when the status is too long for the readout line.
export type LayerStatus = { id: string; name: string; claim: string; status: string; claimLabel?: string };
export const standing = (l: LayerStatus): 'solid' | 'scaffold' | 'dashed' =>
  l.claim === 'live' || l.claim === 'specified' || /scheduled/i.test(l.status) ? 'solid' : l.claim === 'decision' || /proposed/i.test(l.status) ? 'scaffold' : 'dashed';
export function standsFigure(layers: LayerStatus[]): Figure {
  // layers come top first (accounts ... code); the section stacks them bottom up.
  const order = [...layers].reverse();
  const parts: Part[] = [];
  const scaffolds: string[] = [];
  const solids: string[] = [];
  order.forEach((l, i) => {
    const z = zAt(i);
    const kind = standing(l);
    // The readout line is about 34 characters wide at size S.
    const label = `${l.name}: ${l.status}`.length > 34 && l.claimLabel ? `${l.name}: ${l.claimLabel}` : `${l.name}: ${l.status}`;
    if (kind === 'dashed') {
      parts.push({ id: `s${i}`, faces: box(0, 0, z, SW, SD, ST).filter((f) => f.k !== 'sil').map((f): Face => ({ ...f, k: 'dash' })), label });
    } else {
      // In progress: an outline with scaffold braces across its two visible sides, drawn in.
      const brace = [
        line([0, SD, z], [SW / 2, SD, z + ST]), line([SW / 2, SD, z + ST], [SW, SD, z]),
        line([SW, 0, z], [SW, SD / 2, z + ST]), line([SW, SD / 2, z + ST], [SW, SD, z]),
      ].join('');
      if (kind === 'scaffold') {
        parts.push({ id: `s${i}`, faces: [...box(0, 0, z, SW, SD, ST).map((f): Face => (f.k === 'sil' ? f : { ...f, k: 'line' })), { k: 'draw', d: brace }], label });
        scaffolds.push(`s${i}`);
      } else {
        parts.push({ id: `s${i}`, faces: box(0, 0, z, SW, SD, ST), label });
        solids.push(`s${i}`);
      }
    }
  });
  const none = Object.fromEntries(scaffolds.map((id) => [id, 0]));
  return {
    name: 'tldr-stands',
    size: 'S',
    unit: 1,
    focus: `s${order.length - 1}`,
    title: 'Where each layer stands',
    desc: `A building is drawn in section as four slabs. Each slab shows the status of the work that changes it: a dashed outline for research or a draft, an outline with scaffolding for work in progress, and a solid, textured slab for work that is specified. ${layers.map((l) => `${l.name}: ${l.status}, drawn ${standing(l) === 'solid' ? 'solid' : standing(l) === 'scaffold' ? 'with scaffolding' : 'dashed'}.`).join(' ')}`,
    parts,
    rest: { label: 'Where each layer stands', hide: solids, draw: none, move: Object.fromEntries(solids.map((id) => [id, [0, 0, 0.6] as V3])) },
    play: [
      { label: 'Scaffolding: work in progress', hide: solids, draw: Object.fromEntries(scaffolds.map((id) => [id, 1])), move: Object.fromEntries(solids.map((id) => [id, [0, 0, 0.6] as V3])), ms: 1000 },
      { label: 'Dashed, scaffolded or solid', lit: [], stagger: true, ms: 900 },
    ],
  };
}

// The target: the chain runs on its rails toward a gantry carrying the Ethereum mark, the Dec 2028 target
// put forward at Devcon, and past it to a smaller gantry, the EF's 2029 internal deadline (PQAI #0). A
// floor ruler under the rails marks only published dates. Playing it advances the train to the last
// research check.
const MONTH = 0.2; // world units per month on the ruler
const RULER0 = 4; // x of September 2026, when the target was published
const monthsFrom = (y: number, m: number) => (y - 2026) * 12 + (m - 9);
export const TARGET_DATES = [
  { label: 'September 2026: the EF Protocol priorities are published', y: 2026, m: 9 },
  { label: 'January 2027: the timeline review', y: 2027, m: 1 },
  { label: 'December 2028: the target put forward at Devcon', y: 2028, m: 12 },
  { label: "December 2029: the EF's internal deadline", y: 2029, m: 12 },
];
const xOf = (y: number, m: number) => RULER0 + monthsFrom(y, m) * MONTH;
// "Today" is the date the research was last checked (research.json), not the build date, so the train
// stands where the content says the work stands.
const [CHECKED] = research as { checked: string }[];
const [cy, cm, cd] = CHECKED.checked.split('-').map(Number);
const TODAY_X = RULER0 + (monthsFrom(cy, cm) + (cd - 1) / 30) * MONTH;
const TX = trainXs(3, 0, 0.5);
const trainLen = TX[2] + 1.6;
const T0 = TODAY_X - trainLen; // the train's tail when its front is at today
const GX = xOf(2028, 12); // the target
const DX = xOf(2029, 12); // the internal deadline
const BACK = 3; // how far behind today the train starts
export const tldrTarget: Figure = {
  name: 'tldr-target',
  size: 'S',
  unit: 1,
  focus: 'gantry',
  title: 'The chain runs toward the target',
  desc: `The chain, a train of three blocks on two rails, runs toward a gantry that carries the Ethereum mark. The gantry is December 2028, the target Justin Drake put forward at Devcon. Past it, a smaller gantry is 2029, the EF's internal deadline. A ruler on the floor under the rails marks only published dates. They are September 2026, when the EF Protocol priorities were published; January 2027, the timeline review; December 2028; and December 2029. Playing it advances the train to where the work stood at the last research check.`,
  parts: [
    { id: 'ruler', faces: [ruler(RULER0 - 0.5, DX + 0.5, 2.1, TARGET_DATES.map((d) => xOf(d.y, d.m)))], label: 'Only published dates are marked' },
    { id: 'rails', faces: [trainRails(T0 - BACK - 1, DX + 1.2, 0)] },
    ...TX.map((x, i): Part => ({ id: `t${i}`, faces: [...block(T0 + x, 0), ...(i < 2 ? [link(T0 + x, 0, 0.5)] : [])], steady: true, label: i === 2 ? 'Today: where the work stands' : 'The chain' })),
    { id: 'gantry', faces: [...gantry(GX, 0.7, 2.2, 2.6), ethMark(GX + 0.15, 0.7, 3.05, 1.5)], label: 'December 2028: the target put forward at Devcon' },
    { id: 'deadline', faces: gantry(DX, 0.7, 2.2, 1.6, 0.2), label: "2029: the EF's internal deadline" },
  ],
  rest: { label: 'The chain runs toward the target', lit: ['gantry'], move: Object.fromEntries(TX.map((_, i) => [`t${i}`, [-BACK, 0, 0] as V3])) },
  play: [
    { label: 'Today: where the work stands', lit: ['gantry'], ms: 1800 },
  ],
};

// What comes next: rails split into two tracks and rejoin before a gantry; small gantries are the
// gates on each track. A token travels the first track and stops at its next gate.
const R = 0.8; // rail gauge
const SPLIT = 2.5, JOIN = 9.5, LANE = 2.6;
const nextRails: Face[] = [
  rails([-0.5, 0, 0], [SPLIT, 0, 0], R),
  rails([SPLIT, 0, 0], [JOIN, 0, 0], R),
  rails([SPLIT, 0, 0], [SPLIT, LANE, 0], R),
  rails([SPLIT, LANE, 0], [JOIN, LANE, 0], R),
  rails([JOIN, LANE, 0], [JOIN, 0, 0], R),
  rails([JOIN, 0, 0], [JOIN + 3, 0, 0], R),
];
const smallGate = (x: number, y: number) => gantry(x, y, 1.3, 1.3, 0.2);
export const tldrNext: Figure = {
  name: 'tldr-next',
  size: 'S',
  unit: 1,
  focus: 'token',
  title: 'Two tracks through gates',
  desc: 'Rails leave a start, split into two tracks and rejoin before a gantry. Small gantries across each track are the gates: what has to be proven. A token stands at the start. Playing it moves the token along the first track until it stops at the first gate.',
  parts: [
    { id: 'rails', faces: nextRails },
    { id: 'g-b1', faces: smallGate(6, LANE), label: 'A gate on the second track', ctx: true },
    { id: 'g-a2', faces: smallGate(7.5, 0), label: 'A later gate', ctx: true },
    { id: 'token', faces: token(0, -0.4), label: 'Where the work stands' },
    { id: 'g-a1', faces: smallGate(4.6, 0), label: 'The next gate: choose the consensus path' },
    { id: 'end', faces: gantry(JOIN + 2, 0, 2, 2.4), label: 'Readiness and full capacity' },
  ],
  rest: { label: 'Two tracks, gates on each', lit: ['token'] },
  play: [
    { label: 'Moving along the first track', move: { token: [2.6, 0, 0] }, lit: ['token'], ms: 1000 },
    { label: 'Stopped at the next gate', move: { token: [3.6, 0, 0] }, lit: ['token'], ms: 900 },
  ],
};
