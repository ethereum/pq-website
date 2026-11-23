// /transition/ header: three plates (accounts, consensus, data) on a base plate (code), each with its
// lock on a ledge. Playing it separates the layers and lifts each lock in turn as it is swapped.
import { box, lock, corners, type V3 } from '../lib/iso';
import { up, type Figure, type Part, type State } from './types';

const layers = [
  { id: 'code', s: 40, h: 3, name: 'Code', lock: 'Code: hardened and formally verified' },
  { id: 'data', s: 33, h: 2.2, name: 'Data: KZG', lock: 'Data: the KZG lock is swapped' },
  { id: 'consensus', s: 26, h: 2.2, name: 'Consensus: BLS', lock: 'Consensus: the BLS lock is swapped' },
  { id: 'accounts', s: 19, h: 2.2, name: 'Accounts: ECDSA', lock: 'Accounts: the ECDSA lock is swapped' },
];
const plates: Part[] = [];
const locks: Part[] = [];
let z = 0;
layers.forEach((l, i) => {
  plates.push({ id: l.id, faces: box(0, 0, z, l.s, l.s, l.h), label: l.name });
  const lz = z + l.h;
  const next = layers[i + 1]?.s ?? 0;
  const lx = next + (l.s - next) / 2 - 2.2; // on the front ledge, beside the plate above
  locks.push({ id: `${l.id}-lock`, faces: lock(lx, l.s * 0.42, lz), label: l.name });
  z = lz + 1.2;
});
const apart: Record<string, V3> = { data: up(6), 'data-lock': up(6), consensus: up(12), 'consensus-lock': up(12), accounts: up(18), 'accounts-lock': up(18) };
const swap = (id: string, label: string): State => ({ label, move: { ...apart, [`${id}-lock`]: up((apart[`${id}-lock`]?.[2] ?? 0) + 4) }, lit: [`${id}-lock`], ms: 600 });

export const protocol: Figure = {
  name: 'protocol',
  size: 'L',
  focus: 'accounts-lock',
  caption: 'Three locks to change, and the code to harden.',
  status: { brief: 'priorities', label: 'Published target: December 2029' },
  title: 'The protocol and its locks',
  desc: 'Ethereum drawn as three stacked plates, accounts, consensus and data, on a base plate for code, each carrying a lock. Playing it separates the plates layer by layer, then lifts each lock out in turn as it is swapped.',
  parts: [...plates, ...locks],
  bounds: corners(0, 0, 0, 40, 40, z + 4 + 16),
  rest: { label: 'The protocol: three layers on a base of code, each with its lock', lit: ['accounts-lock'] },
  preview: { label: 'Apart, layer by layer', move: Object.fromEntries(Object.entries(apart).map(([k, v]) => [k, up(v[2] / 3)])) },
  play: [
    { label: 'Apart, layer by layer', move: apart, ms: 700 },
    ...[...layers].reverse().map((l) => swap(l.id, l.lock)),
  ],
};
