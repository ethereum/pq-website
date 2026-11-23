// Home, TL;DR: one small vignette beside each of the four lines.
import { box, slab, lock, line, disc, face, corners, type V3 } from '../lib/iso';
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
  size: 'S',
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

// Where it stands: the three protocol plates, each lock drawn at its status from the data. A solid lock
// is live, a lock in a frame is scheduled, a lock outline is proposed or a draft. Built from page data.
export type LayerStatus = { id: string; name: string; claim: string; status: string };
export function standsFigure(layers: LayerStatus[]): Figure {
  const parts: Part[] = [];
  // Live work is solid; scheduled work is framed; anything proposed or still a draft is an outline.
  const look = (l: LayerStatus) => (l.claim === 'live' ? 'solid' : /scheduled/i.test(l.status) ? 'framed' : 'outline');
  layers.forEach((l, i) => parts.push({ id: `p${i}`, faces: slab(i * 11, 0, 0, 9, 9, 1.2), label: `${l.name}: ${l.status}` }));
  layers.forEach((l, i) => {
    const x = i * 11 + 2.3, y = 3.4, z = 1.2;
    const kind = look(l);
    // An outline lock: its edges only, dashed. A framed lock: a wire frame stands around it.
    const body = kind === 'outline' ? lock(x, y, z).map((f) => ({ ...f, k: f.k === 'shackle' ? f.k : ('groove' as const) })) : lock(x, y, z);
    const cage = kind === 'framed' ? [line([x - 0.8, y + 3, z], [x - 0.8, y + 3, z + 6]), line([x + 5.2, y + 3, z], [x + 5.2, y + 3, z + 6]), line([x - 0.8, y + 3, z + 6], [x + 5.2, y + 3, z + 6])].join('') : '';
    parts.push({ id: `l${i}`, faces: cage ? [...body, { k: 'line', d: cage }] : body, label: `${l.name}: ${l.status}` });
  });
  const lift = (k: number): State => ({ label: `${layers[k].name}: ${layers[k].status}`, move: { [`l${k}`]: up(2.5) }, lit: layers.map((l, i) => (look(l) === 'solid' || i === k ? `l${i}` : '')).filter(Boolean), ms: 700 });
  const solid = layers.map((l, i) => (look(l) === 'solid' ? `l${i}` : '')).filter(Boolean);
  return {
    name: 'tldr-stands',
    size: 'S',
    focus: 'l0',
    caption: 'Scheduled, proposed or still a draft: no lock is changed yet.',
    status: { brief: 'eip8141', label: 'Frame transactions scheduled for Hegotá' },
    title: 'Where each layer stands',
    desc: `Three plates, for ${layers.map((l) => l.name.toLowerCase()).join(', ')}, each carrying a lock drawn at its status: a solid lock is live, a lock in a frame is scheduled, a lock outline is proposed or a draft. ${layers.map((l) => `${l.name}: ${l.status}.`).join(' ')} Playing it lifts each lock in turn.`,
    parts,
    bounds: corners(0, 0, 0, 31, 9, 12),
    rest: { label: 'Where each layer stands', lit: solid },
    play: [...layers.map((_, k) => lift(k)), { label: 'Solid: live. Framed: scheduled. Outline: proposed or draft', lit: solid, ms: 600 }],
  };
}

// The target: a short path. A marker for today, a flag for the January 2027 reassessment, then a
// plinth for December 2029. A token moves from today to the flag and stops.
const flagPole = (x: number) => [line([x, 3, 0.4], [x, 3, 8])].join('');
export const tldrTarget: Figure = {
  name: 'tldr-target',
  size: 'S',
  focus: 'token',
  caption: 'One published target, and one review before it.',
  status: { brief: 'priorities', label: 'Published target: December 2029' },
  title: 'The road to the target',
  desc: 'A short path: a marker for today, a small flag for the January 2027 reassessment, then a plinth for December 2029. Playing it moves a token from today to the flag, where it stops.',
  parts: [
    { id: 'path', faces: slab(0, 1.5, 0, 29, 3, 0.4) },
    { id: 'today', faces: box(1, 2.6, 0.4, 0.8, 0.8, 4), label: 'Today' },
    { id: 'token', faces: disc(4, 3, 0.4, 1.2, 0.6), label: 'Where the work stands' },
    { id: 'flag', faces: [{ k: 'line', d: flagPole(15) }, face('left', [[15, 3, 8], [19, 3, 7], [15, 3, 6]])], label: 'January 2027: the target is reassessed' },
    { id: 'plinth', faces: [...box(27, 0, 0.4, 6, 6, 5)], label: 'December 2029: the published target' },
    { id: 'cap', faces: box(27, 0, 5.4, 6, 6, 0.7), label: 'December 2029: the published target' },
  ],
  bounds: corners(0, 0, 0, 34, 6, 9),
  rest: { label: 'Today, then a review, then the target', lit: ['cap'] },
  play: [
    { label: 'Moving toward the January 2027 reassessment', move: { token: [5, 0, 0] }, lit: ['token'], ms: 1000 },
    { label: 'Stopped at the flag: the target is reviewed in January 2027', move: { token: [9.5, 0, 0] }, lit: ['token'], ms: 1100 },
  ],
};

// What comes next: a path through arches; playing it walks a token to the first arch, where it stops.
const gate = (y: number): V3[] => [[1.2, y, 0.4]];
const archAcross = (y: number) => [...box(1.4, y, 0.4, 1.2, 1.4, 6), ...box(7.4, y, 0.4, 1.2, 1.4, 6), ...box(1.4, y, 6.4, 7.2, 1.4, 1.2)];
export const tldrNext: Figure = {
  name: 'tldr-next',
  size: 'S',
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
