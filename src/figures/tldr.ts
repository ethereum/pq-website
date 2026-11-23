// Home, TL;DR: one small vignette (size S) beside each of the four lines (round 7 redraw). No locks here:
// the protocol is a building section of four slabs, the chain is a train on rails, a target or a gate
// is a gantry over the rails.
import { box, line, rails, ethMark, type Face, type V3 } from '../lib/iso';
import { block, link, trainXs, trainRails, gantry, ruler, token } from '../lib/iso-objects';
import { type Figure, type Part, type State } from './types';

// The building section: four slabs, code at the bottom, then data, consensus and accounts on top.
const SW = 3, SD = 3, ST = 0.6, SG = 0.1;
const LEVELS = ['Code', 'Data', 'Consensus', 'Accounts'];
const zAt = (i: number) => i * (ST + SG);
const slabFaces = (i: number) => box(0, 0, zAt(i), SW, SD, ST);
const OUT = 3.6; // a slab slides this far along x to leave, or to arrive

// What is changing: three slabs (data, consensus, accounts) slide out along x one at a time while new
// ones slide in from the other side. The building never loses height.
const swapped = [3, 2, 1]; // accounts first, then consensus, then data
const changing = (k: number): State => {
  const move: Record<string, V3> = {};
  const hide: string[] = [];
  swapped.forEach((lv, j) => {
    if (j < k) { move[`o${lv}`] = [OUT, 0, 0]; hide.push(`o${lv}`); }
    else { move[`n${lv}`] = [-OUT, 0, 0]; hide.push(`n${lv}`); }
  });
  const last = swapped[k - 1];
  return { label: k ? `${LEVELS[last]}: replaced` : 'Four layers, three to replace', move, hide, lit: k ? [`n${last}`] : [], ms: 750 };
};
export const tldrChanging: Figure = {
  name: 'tldr-changing',
  size: 'S',
  unit: 1,
  focus: 'o3',
  title: 'Three layers being replaced',
  desc: 'A building section of four slabs: code at the bottom, then data, consensus and accounts. Playing it replaces three of them one at a time, accounts, then consensus, then data: each old slab slides out along one side while its new slab slides in from the other, so the building never loses height. The code slab stays.',
  parts: [
    { id: 'o0', faces: slabFaces(0), label: 'Code: it stays, and is hardened' },
    ...[1, 2, 3].flatMap((lv): Part[] => [
      { id: `n${lv}`, faces: slabFaces(lv), label: `${LEVELS[lv]}: the new layer` },
      { id: `o${lv}`, faces: slabFaces(lv), label: `${LEVELS[lv]}: the layer to replace` },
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
    readout: {},
    focus: `s${order.length - 1}`,
    title: 'Where each layer stands',
    desc: `A building section of four slabs, each drawn at the status of the work that changes it: a dashed outline for research or a draft, an outline with scaffolding for work in progress, a solid textured slab for work that is specified. ${layers.map((l) => `${l.name}: ${l.status}, drawn ${standing(l) === 'solid' ? 'solid' : standing(l) === 'scaffold' ? 'with scaffolding' : 'dashed'}.`).join(' ')} Hovering a slab gives its status.`,
    parts,
    rest: { label: 'Where each layer stands', hide: solids, draw: none, move: Object.fromEntries(solids.map((id) => [id, [0, 0, 0.6] as V3])) },
    play: [
      { label: 'Scaffolding: work in progress', hide: solids, draw: Object.fromEntries(scaffolds.map((id) => [id, 1])), move: Object.fromEntries(solids.map((id) => [id, [0, 0, 0.6] as V3])), ms: 1000 },
      { label: 'Dashed, scaffolded or solid', lit: [], stagger: true, ms: 900 },
    ],
  };
}

// The target: the chain runs on its rails toward one gantry carrying the Ethereum mark. A floor ruler
// under the rails marks only published dates. Playing it advances the train to today.
const MONTH = 0.2; // world units per month on the ruler
const RULER0 = 4; // x of September 2026, when the target was published
const monthsFrom = (y: number, m: number) => (y - 2026) * 12 + (m - 9);
export const TARGET_DATES = [
  { label: 'September 2026: the target is published', y: 2026, m: 9 },
  { label: 'January 2027: the target is reassessed', y: 2027, m: 1 },
  { label: 'December 2029: the published target', y: 2029, m: 12 },
];
const xOf = (y: number, m: number) => RULER0 + monthsFrom(y, m) * MONTH;
const today = new Date();
const TODAY_X = RULER0 + (monthsFrom(today.getUTCFullYear(), today.getUTCMonth() + 1) + (today.getUTCDate() - 1) / 30) * MONTH;
const TX = trainXs(3, 0, 0.5);
const trainLen = TX[2] + 1.6;
const T0 = TODAY_X - trainLen; // the train's tail when its front is at today
const GX = xOf(2029, 12);
const BACK = 3; // how far behind today the train starts
export const tldrTarget: Figure = {
  name: 'tldr-target',
  size: 'S',
  unit: 1,
  focus: 'gantry',
  title: 'The chain runs toward the target',
  desc: `The chain, a train of three blocks on two rails, runs toward one gantry that carries the Ethereum mark: the published target, December 2029. A ruler on the floor under the rails marks only published dates: September 2026, when the target was published; January 2027, when it is reassessed; and December 2029. Playing it advances the train to today.`,
  parts: [
    { id: 'ruler', faces: [ruler(RULER0 - 0.5, GX + 0.5, 2.1, TARGET_DATES.map((d) => xOf(d.y, d.m)))], label: 'Only published dates are marked' },
    { id: 'rails', faces: [trainRails(T0 - BACK - 1, GX + 1.6, 0)] },
    ...TX.map((x, i): Part => ({ id: `t${i}`, faces: [...block(T0 + x, 0), ...(i < 2 ? [link(T0 + x, 0, 0.5)] : [])], steady: true, label: i === 2 ? 'Today: where the work stands' : 'The chain' })),
    { id: 'gantry', faces: [...gantry(GX, 0.7, 2.2, 2.6), ethMark(GX + 0.15, 0.7, 3.05, 1.5)], label: 'December 2029: the published target' },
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
  desc: 'Rails leave a start, split into two tracks and rejoin before a gantry. Small gantries across each track are the gates, what has to be proven. A token stands at the start. Playing it moves the token along the first track until it stops at the first gate.',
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
