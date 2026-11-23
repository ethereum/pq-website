// /for-you/ header: six thin plates, one per group of readers, each with a small lock. The picker on
// the page selects a group by name (g-use ... g-follow): its plate lifts and its lock is drawn solid.
import { box, lock, corners } from '../lib/iso';
import { up, type Figure, type Part, type State } from './types';

const groups = [
  { id: 'use', name: 'If you use Ethereum' },
  { id: 'build', name: 'If you build on Ethereum' },
  { id: 'run', name: 'If you run Ethereum' },
  { id: 'keys', name: 'If you hold keys for others' },
  { id: 'study', name: 'If you study or secure it' },
  { id: 'follow', name: 'If you follow it' },
];
const T = 1.4, GAP = 1.6, S0 = 36, STEP = 4.4;
const plates: Part[] = [];
const locks: Part[] = [];
groups.forEach((g, i) => {
  const s = S0 - i * STEP;
  const z = i * (T + GAP);
  plates.push({ id: `g-${g.id}`, faces: box(0, 0, z, s, s, T), label: g.name });
  const next = S0 - (i + 1) * STEP;
  locks.push({ id: `g-${g.id}-lock`, faces: lock(next + (s - next) / 2 - 1.5, s * 0.42, z + T, 3, 1.6, 2.4), label: g.name });
});
// A group's plate lifts out of the stack: it and every plate above it rise, opening a gap below it.
const lift = (i: number, ms = 500): State => ({
  label: groups[i].name,
  move: Object.fromEntries(groups.slice(i).flatMap((h) => [[`g-${h.id}`, up(5)], [`g-${h.id}-lock`, up(5)]])),
  lit: [`g-${groups[i].id}-lock`],
  ms,
});

export const groupsFigure: Figure = {
  name: 'groups',
  focus: 'g-use',
  caption: 'Find your group, then your role.',
  status: { claim: 'reference', label: 'Guidance, not research' },
  title: 'Six groups of readers',
  desc: 'Six thin plates stacked, one for each group of readers on this page, each with a small lock. Playing it lifts each plate in turn and draws its lock solid; choosing a group in the picker does the same for that group.',
  parts: [...plates, ...locks],
  bounds: corners(0, 0, 0, S0, S0, groups.length * (T + GAP) + 11),
  rest: { label: 'Six groups of readers, one plate each' },
  // Hover: the stack spreads slightly, each plate a little higher than the one below.
  preview: { label: 'Six groups of readers, one plate each', move: Object.fromEntries(groups.flatMap((g, i) => [[`g-${g.id}`, up(i * 0.8)], [`g-${g.id}-lock`, up(i * 0.8)]])) },
  play: groups.map((_, i) => lift(i)),
  named: Object.fromEntries(groups.map((g, i) => [`g-${g.id}`, lift(i)])),
};
