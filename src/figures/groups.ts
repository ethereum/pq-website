// /for-you/ header (round 7 redraw): the chain, a short train of blocks on rails, runs past six
// stations, one per group of readers. Each station is its group's icon object (src/lib/group-icons.ts)
// at station scale: the cabinet with a key sheet, the stacked blocks, the rack units, the vault, the
// block under a gantry, the brief sheets. The picker selects a group by name (g-use ... g-follow): its
// station lights. Playing it runs the train past each station in turn.
import { block, link, trainXs, trainRails } from '../lib/iso-objects';
import { groupObject, type GroupId } from '../lib/group-icons';
import { type Figure, type Part, type State } from './types';

const groups = [
  { id: 'use', name: 'If you use Ethereum' },
  { id: 'build', name: 'If you build on Ethereum' },
  { id: 'run', name: 'If you run Ethereum' },
  { id: 'keys', name: 'If you hold keys for others' },
  { id: 'study', name: 'If you study or secure it' },
  { id: 'follow', name: 'If you follow it' },
];
const PITCH = 3.6; // between stations along the rails
const SX = (i: number) => 2.4 + i * PITCH;
const SY = 2.3; // stations stand on the near side of the rails
// A station: the group's icon object, all of it one part (the figure lights the whole station).
const station = (id: GroupId, x: number) => { const o = groupObject(id, x, SY); return [...o.base, ...o.lit]; };
const TX = trainXs(2, 0, 0.5);
const TRAIN_LEN = TX[1] + 1.6;
const at = (i: number) => SX(i) + 1.2 - TRAIN_LEN / 2; // the train centred on station i
const train = (dx: number) => ({ t0: [dx, 0, 0] as [number, number, number], t1: [dx, 0, 0] as [number, number, number] });
const lit = (i: number): State => ({ label: groups[i].name, move: train(at(i)), lit: [`g-${groups[i].id}`], ms: 420 });
const END = SX(groups.length - 1) + 3.2;

const parts: Part[] = [
  { id: 'rails', faces: [trainRails(-1, END, 0)] },
  ...groups.map((g, i): Part => ({ id: `g-${g.id}`, faces: station(g.id as GroupId, SX(i)), label: g.name })),
  ...TX.map((x, i): Part => ({ id: `t${i}`, faces: [...block(x, 0), ...(i === 0 ? [link(x, 0, 0.5)] : [])], steady: true, label: 'The chain' })),
];

export const groupsFigure: Figure = {
  name: 'groups',
  size: 'M',
  unit: 1,
  focus: 'g-use',
  caption: 'Find your group, then your role.',
  status: { claim: 'reference', label: 'Guidance, not research' },
  title: 'Six stations along the chain',
  desc: 'The chain, a short train of blocks on rails, runs past six small stations. Each station stands for one group of readers on this page: people who use Ethereum, build on it, run it, hold keys for others, study or secure it, or follow it. Playing it runs the train past each station in turn. Choosing a group in the picker lights its station.',
  parts,
  rest: { label: 'Six groups of readers', move: train(at(0) - 2) },
  play: [...groups.map((_, i) => lit(i)), { label: 'Six groups of readers', move: train(at(groups.length - 1)), ms: 420 }],
  // Hovering a group lights its station; the train stays where the play leaves it.
  named: Object.fromEntries(groups.map((g) => [`g-${g.id}`, { label: g.name, move: train(at(groups.length - 1)), lit: [`g-${g.id}`], ms: 250 } as State])),
};
