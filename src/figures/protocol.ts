// /transition/ header (round 7 redraw): the protocol as a building section of four floors, code at the
// bottom, then data, consensus and accounts. Each floor holds its object: a rack unit (code), cells
// (data), vote tiles (consensus), a cabinet (accounts). Playing it gives each floor its new part in
// turn, top first: the old one slides out along x, the new one slides in from the other side. The chain
// runs past the building's foot the whole time.
import { box, tileGrid, type Face, type V3 } from '../lib/iso';
import { block, link, trainXs, trainRails, rackUnit, cabinet } from '../lib/iso-objects';
import { type Figure, type Part, type State } from './types';

const W = 6, D = 5, T = 0.4, STOREY = 2.8;
const floors = [
  { id: 'code', name: 'Code', obj: (x: number, z: number) => rackUnit(x, D - 2, z, 2.2, 1.6, 0.6), what: 'hardened and formally verified' },
  { id: 'data', name: 'Data', obj: (x: number, z: number) => tileGrid(x, D - 1.8, z, 3, 2, 0.7, 0.25), what: 'KZG replaced by hash-based commitments' },
  { id: 'consensus', name: 'Consensus', obj: (x: number, z: number) => [...tileGrid(x, D - 2, z, 2, 2, 0.8, 0.15), ...box(x + 0.15, D - 1.85, z + 0.15, 0.5, 0.5, 0.35)], what: 'BLS replaced by hash-based signatures' },
  { id: 'accounts', name: 'Execution', obj: (x: number, z: number) => cabinet(x, D - 1.8, z, 1.8, 1.4, 1.2, 2, true), what: 'ECDSA replaced by a post-quantum scheme' },
];
const OX = W - 2.8; // each object stands near its floor's open front corner, so it shows below the floor above
const AWAY = 5; // how far an object slides to leave, or to arrive
const zf = (i: number) => i * STOREY;
const TX = trainXs(5, -4, 0.9);
const TY = D + 1.2;
const ride = (k: number) => Object.fromEntries(TX.map((_, i) => [`t${i}`, [k * 0.8, 0, 0] as V3]));

const parts: Part[] = [
  { id: 'rails', faces: [trainRails(-5.5, W + 5, TY)], ctx: true },
  // Posts at the three back corners: the section is cut open at the front.
  { id: 'posts', faces: [box(0, 0, 0, 0.2, 0.2, zf(3) + T), box(W - 0.2, 0, 0, 0.2, 0.2, zf(3) + T), box(0, D - 0.2, 0, 0.2, 0.2, zf(3) + T)].flat(), ctx: true },
];
floors.forEach((f, i) => {
  parts.push({ id: f.id, faces: box(0, 0, zf(i), W, D, T), label: f.name });
  parts.push({ id: `${f.id}-new`, faces: f.obj(OX, zf(i) + T), label: `${f.name}: ${f.what}` });
  parts.push({ id: `${f.id}-old`, faces: f.obj(OX, zf(i) + T), label: `${f.name}: today` });
});
TX.forEach((x, i) => parts.push({ id: `t${i}`, faces: [...block(x, TY), ...(i < TX.length - 1 ? [link(x, TY, 0.9)] : [])] as Face[], steady: true, ctx: true, label: 'The chain keeps running' }));

const order = ['accounts', 'consensus', 'data', 'code'];
const at = (k: number): State => {
  const move: Record<string, V3> = { ...ride(k) };
  const hide: string[] = [];
  order.forEach((id, j) => {
    if (j < k) { move[`${id}-old`] = [AWAY, 0, 0]; hide.push(`${id}-old`); }
    else { move[`${id}-new`] = [-AWAY, 0, 0]; hide.push(`${id}-new`); }
  });
  const f = floors.find((x) => x.id === order[k - 1]);
  return { label: f ? `${f.name}: ${f.what}` : 'Four layers, one building', move, hide, lit: k ? [`${order[k - 1]}-new`] : [], ms: 650 };
};

export const protocol: Figure = {
  name: 'protocol',
  size: 'L',
  unit: 1,
  focus: 'accounts-old',
  title: 'Four layers, each getting a new part',
  desc: 'A building is drawn in section with four floors: code at the bottom, then data, consensus and accounts on top. Each floor holds its own object: a rack unit for code, a grid of cells for data, vote tiles for consensus and a cabinet for accounts. A train of blocks, the chain, runs past the foot of the building. Playing it gives each floor its new part in turn, starting with accounts. The old object slides out on one side while the new one slides in from the other. The chain keeps running the whole time.',
  parts,
  rest: at(0),
  play: [1, 2, 3, 4].map(at),
};
