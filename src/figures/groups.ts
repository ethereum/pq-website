// /for-you/ header: one board holding six small objects, one per group of readers: a wallet, an app
// window, a node box, a vault, a magnifier, an open book. The picker selects a group by name
// (g-use ... g-follow): its object lifts and is drawn solid.
import { box, slab, chainLink, sheet, circleXZ, line, corners, type Face, type V3 } from '../lib/iso';
import { up, type Figure, type Part, type State } from './types';

const groups = [
  { id: 'use', name: 'If you use Ethereum' },
  { id: 'build', name: 'If you build on Ethereum' },
  { id: 'run', name: 'If you run Ethereum' },
  { id: 'keys', name: 'If you hold keys for others' },
  { id: 'study', name: 'If you study or secure it' },
  { id: 'follow', name: 'If you follow it' },
];
// Three columns by two rows on the board; each object sits in a 9 x 9 cell.
const cell = (i: number): V3 => [2 + (i % 3) * 10, 2 + Math.floor(i / 3) * 10, 1];
const objects: ((o: V3) => Face[])[] = [
  // A wallet: a flat body with a flap and a clasp.
  ([x, y, z]) => [...box(x, y + 1, z, 6, 4.5, 1.6), ...box(x + 4.4, y + 2.2, z + 1.6, 1.6, 2, 0.5), { k: 'line', d: line([x, y + 1, z + 1.6], [x + 6, y + 1, z + 1.6]) }],
  // An app window: a panel standing up, with a title bar ruled across it.
  ([x, y, z]) => [...box(x, y + 2, z, 6, 0.8, 5), { k: 'line', d: line([x, y + 2.8, z + 4], [x + 6, y + 2.8, z + 4]) }, { k: 'line', d: line([x + 1, y + 2.8, z + 1], [x + 5, y + 2.8, z + 1]) }],
  // A node box with a status light.
  ([x, y, z]) => [...box(x + 0.5, y + 0.5, z, 5, 5, 3.5), ...box(x + 4, y + 5.5, z + 2.2, 0.6, 0.2, 0.6)],
  // A vault: a cube with a wheel on its door.
  ([x, y, z]) => [...box(x + 0.5, y + 0.5, z, 5, 5, 5), circleXZ(x + 3, y + 5.5, z + 2.5, 1.5), { k: 'line', d: line([x + 3, y + 5.5, z + 1], [x + 3, y + 5.5, z + 4]) }],
  // A magnifier lying flat: a ring and a handle.
  ([x, y, z]) => [chainLink(x + 2.5, y + 2.5, z, 4.6, 4.6, 0.7), ...box(x + 4.2, y + 4, z, 3, 1, 0.5)],
  // An open book: two sheets either side of a spine.
  ([x, y, z]) => [...sheet(x, y + 1, z, 3, 5), ...sheet(x + 3.2, y + 1, z, 3, 5), { k: 'line', d: line([x + 3.1, y + 1, z + 0.3], [x + 3.1, y + 6, z + 0.3]) }],
];
const parts: Part[] = [
  { id: 'board', faces: slab(0, 0, 0, 31, 21, 1) },
  ...groups.map((g, i) => ({ id: `g-${g.id}`, faces: objects[i](cell(i)), label: g.name })),
];
const lift = (i: number, ms = 450): State => ({ label: groups[i].name, move: { [`g-${groups[i].id}`]: up(3) }, lit: [`g-${groups[i].id}`], ms });

export const groupsFigure: Figure = {
  name: 'groups',
  focus: 'g-use',
  caption: 'Find your group, then your role.',
  status: { claim: 'reference', label: 'Guidance, not research' },
  title: 'Six groups of readers',
  desc: 'A board holding six small objects, one for each group of readers on this page: a wallet, an app window, a node box, a vault, a magnifier and an open book. Playing it lifts each in turn; choosing a group in the picker lifts its object.',
  parts,
  bounds: corners(0, 0, 0, 31, 21, 10),
  rest: { label: 'Six groups of readers' },
  play: [...groups.map((_, i) => lift(i)), { label: 'Six groups of readers', ms: 450 }],
  named: Object.fromEntries(groups.map((g, i) => [`g-${g.id}`, lift(i)])),
};
