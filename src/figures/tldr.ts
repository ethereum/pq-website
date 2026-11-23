// Home, TL;DR: one small vignette beside each of the four lines.
import { box, slab, lock, line, disc, ethMark, corners, type V3 } from '../lib/iso';
import { up, type Figure, type Part, type State } from './types';

// What is changing: three locks on three plates (accounts, consensus, data), swapped one by one.
const names = ['Accounts: ECDSA', 'Consensus: BLS', 'Data: KZG'];
const plates: Part[] = names.map((n, i) => ({ id: `p${i}`, faces: slab(i * 11, 0, 0, 9, 9, 1.2), label: n }));
const olds: Part[] = names.map((n, i) => ({ id: `o${i}`, faces: lock(i * 11 + 2.3, 3.4, 1.2), label: `${n}, the lock to replace` }));
const news: Part[] = names.map((n, i) => ({ id: `n${i}`, faces: lock(i * 11 + 2.3, 3.4, 1.2), label: `${n}, the new lock` }));
const swapped = (k: number): State => {
  const move: Record<string, V3> = {};
  const hide: string[] = [];
  names.forEach((_, i) => {
    if (i < k) { move[`o${i}`] = up(9); hide.push(`o${i}`); }
    else { move[`n${i}`] = up(9); hide.push(`n${i}`); }
  });
  return { label: k ? `${names[k - 1]}: swapped` : 'Three locks on three plates', move, hide, lit: k ? [`n${k - 1}`] : ['o0'], ms: 900 };
};
export const tldrChanging: Figure = {
  name: 'tldr-changing',
  focus: 'o0',
  caption: 'Three locks change, one at a time.',
  status: { brief: 'priorities', label: 'Published target: December 2029' },
  title: 'Three locks being changed',
  desc: 'Three plates, for accounts, consensus and data, each carrying a lock. Playing it swaps the locks one by one: each old lock lifts away and a new one drops into its place.',
  parts: [...plates, ...olds, ...news],
  bounds: corners(0, 0, 0, 31, 9, 15),
  rest: swapped(0),
  preview: { ...swapped(0), label: 'Accounts first: ECDSA', move: { ...swapped(0).move, o0: up(1.6) } },
  play: [1, 2, 3].map((k) => (k === 3 ? { ...swapped(3), label: 'Three locks swapped, one by one' } : swapped(k))),
};

// Where it stands: a half-built structure with scaffolding; playing it sets a beam on the columns.
const scaffold = [
  line([14, 2, 1], [14, 2, 12.5]), line([25, 2, 1], [25, 2, 12.5]), line([14, 8, 1], [14, 8, 12.5]), line([25, 8, 1], [25, 8, 12.5]),
  line([14, 8, 6], [25, 8, 6]), line([14, 8, 1], [25, 8, 12.5]), line([25, 2, 6], [25, 8, 6]),
].join('');
const beamAt = [-12.5, 0, -2.5] as V3;
export const tldrStands: Figure = {
  name: 'tldr-stands',
  focus: 'beam',
  caption: 'Some pieces are scheduled; the rest is still being built.',
  status: { brief: 'eip8141', label: 'Frame transactions scheduled for Hegotá' },
  title: 'A structure half built',
  desc: 'Two finished columns, a third half built inside scaffolding, and a beam waiting on the scaffold platform. Playing it lifts the beam, carries it over and sets it on the two finished columns.',
  parts: [
    { id: 'ground', faces: slab(0, 0, 0, 26, 10, 1) },
    { id: 'c1', faces: box(1, 3, 1, 3, 3, 9), label: 'Scheduled: Frame transactions' },
    { id: 'c2', faces: box(8.5, 3, 1, 3, 3, 9), label: 'Proposed: PQ key registration' },
    { id: 'c3', faces: box(18, 3, 1, 3, 3, 4), label: 'Still open: the consensus design' },
    { id: 'scaffold', faces: [{ k: 'line', d: scaffold }, ...slab(13.5, 2, 12.5, 12, 6, 0.4)] },
    { id: 'beam', faces: box(13.5, 3, 12.9, 11, 3, 1.2), label: 'The next piece' },
  ],
  bounds: corners(0, 0, 0, 26, 10, 19),
  rest: { label: 'Some pieces stand; the rest is in scaffolding', lit: ['beam'] },
  preview: { label: 'The next piece', lit: ['beam'], move: { beam: up(1.6) } },
  play: [
    { label: 'The next piece is lifted', move: { beam: up(3) }, lit: ['beam'], ms: 700 },
    { label: 'Carried over', move: { beam: [beamAt[0], 0, 3] }, lit: ['beam'], ms: 1000 },
    { label: 'Set in place: built in public, one piece at a time', move: { beam: beamAt }, lit: ['beam'], ms: 800 },
  ],
};

// The target: a plinth carrying the Ethereum line mark; playing it draws the mark in.
export const tldrTarget: Figure = {
  name: 'tldr-target',
  focus: 'cap',
  caption: 'One published target, and one review before it.',
  status: { brief: 'priorities', label: 'Published target: December 2029' },
  title: 'The target',
  desc: 'A plinth with the Ethereum line mark standing on it. Playing it clears the mark and draws it in again, stroke by stroke: the published target, December 2029.',
  parts: [
    { id: 'plinth', faces: box(0, 0, 0, 10, 10, 8) },
    { id: 'cap', faces: box(0, 0, 8, 10, 10, 0.8), label: 'December 2029' },
    // Engraved on the plinth's front face.
    { id: 'mark', faces: [ethMark(5, 10, 1, 6, 'draw')], label: "EF Protocol's published target" },
  ],
  bounds: corners(0, 0, 0, 10, 10, 11),
  rest: { label: 'December 2029, published by EF Protocol', lit: ['cap'] },
  preview: { label: 'December 2029', lit: ['cap'], move: { cap: up(1.2) } },
  play: [
    { label: 'December 2029', lit: ['cap'], draw: { mark: 0 }, ms: 0 },
    { label: 'December 2029: EF Protocol’s published target', lit: ['cap'], draw: { mark: 1 }, ms: 2400 },
  ],
};

// What comes next: a path through arches; playing it walks a token to the first arch, where it stops.
const gate = (y: number): V3[] => [[1.2, y, 0.4]];
const archAcross = (y: number) => [...box(1.4, y, 0.4, 1.2, 1.4, 6), ...box(7.4, y, 0.4, 1.2, 1.4, 6), ...box(1.4, y, 6.4, 7.2, 1.4, 1.2)];
export const tldrNext: Figure = {
  name: 'tldr-next',
  focus: 'token',
  caption: 'After today, the path runs through gates, not dates.',
  status: { brief: 'pqcl2', label: 'The consensus path is still open' },
  title: 'A path through gates',
  desc: 'A path runs through three arches. A token stands at the start. Playing it walks the token up the path to the first arch, where it stops: what has to be proven first.',
  parts: [
    { id: 'path', faces: slab(3, 0, 0, 4, 40, 0.4) },
    { id: 'token', faces: disc(5, 2.5, 0.4, 1.4, 0.6), label: 'Where the work stands' },
    { id: 'a1', faces: archAcross(12), label: 'G1: choose the consensus path' },
    { id: 'a2', faces: archAcross(23), label: 'Then the gates that depend on it' },
    { id: 'a3', faces: archAcross(34), label: 'Then the rest' },
  ],
  bounds: [...corners(0, 0, 0, 10, 40, 8), ...gate(0)],
  rest: { label: 'Nine things have to be proven, in order', lit: ['token'] },
  preview: { label: 'Where the work stands', lit: ['token'], move: { token: up(1.4) } },
  play: [
    { label: 'Walking to the first gate', move: { token: [0, 4.5, 0] }, lit: ['token'], ms: 1000 },
    { label: 'Stopped at the first gate: choose the consensus path', move: { token: [0, 8, 0] }, lit: ['token'], ms: 1000 },
  ],
};
