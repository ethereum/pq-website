// /roadmap/, fork sequence: five plates stacked in order (I*, J*, L*, M*, longer term), each carrying
// the parts it adds. Built from forks.json. Named states f0 ... f4 lift one plate (the fork table rows
// select them); playing it assembles the stack from the bottom up.
import { box, slab, key, sheet, tileGrid, lock, coin, corners, type Face, type V3 } from '../lib/iso';
import { up, type Figure, type Part, type State } from './types';

export type ForkIn = { fork: string; milestone: string; layer: string };

export function forksFigure(forks: ForkIn[]): Figure {
  const S0 = 30, STEP = 5, T = 1, GAP = 4.2;
  // What each plate carries, placed on its front ledge (the strip the plate above does not cover).
  const items: ((x: number, y: number, z: number) => Face[])[] = [
    (x, y, z) => key(x, y, z, 6), // I*: PQ key registry
    (x, y, z) => [...sheet(x, y - 1, z, 3, 3.6), ...box(x + 3.4, y, z, 1.4, 1.4, 0.8)], // J*: signature precompiles
    (x, y, z) => [...tileGrid(x, y - 1, z, 2, 2, 1, 0.4), ...box(x + 2.6, y - 0.4, z, 1.6, 1.6, 1.6)], // L*: attestations and proofs
    (x, y, z) => [...coin(x + 1, y + 0.4, z, 1.1), ...tileGrid(x + 2.6, y - 1, z, 2, 2, 1, 0.4)], // M*: aggregation and blobs
    (x, y, z) => lock(x, y - 0.6, z, 3, 1.6, 2.4), // longer term: full PQ consensus
  ];
  const plates: Part[] = [];
  const things: Part[] = [];
  forks.forEach((f, i) => {
    const s = S0 - i * STEP;
    const z = i * (T + GAP);
    const label = `${f.fork}: ${f.milestone} (${f.layer})`;
    plates.push({ id: `f${i}`, faces: slab(0, 0, z, s, s, T), label });
    const next = S0 - (i + 1) * STEP;
    things.push({ id: `f${i}-x`, faces: (items[i] ?? items[items.length - 1])(next + 0.4, s * 0.45, z + T), label });
  });
  const all = forks.map((_, i) => [`f${i}`, `f${i}-x`]).flat();
  const lift = (i: number): State => ({ label: `${forks[i].fork}: ${forks[i].milestone}`, move: { [`f${i}`]: up(3), [`f${i}-x`]: up(3) }, lit: [`f${i}-x`], ms: 400 });
  const hidden = (from: number) => {
    const move: Record<string, V3> = {};
    const hide: string[] = [];
    forks.forEach((_, i) => { if (i >= from) { move[`f${i}`] = up(14); move[`f${i}-x`] = up(14); hide.push(`f${i}`, `f${i}-x`); } });
    return { move, hide };
  };
  return {
    name: 'forks',
  focus: 'f4-x',
    caption: 'Each fork adds its piece on top of the last.',
    status: { brief: 'strawmap', label: 'Rough consensus, subject to change' },
    title: 'The fork sequence as a stack',
    desc: `Five plates stacked in order, ${forks.map((f) => f.fork).join(', ')}, each carrying what that fork adds. Playing it assembles the stack from the bottom up. Hovering a row of the fork table lifts its plate.`,
    parts: forks.map((_, i) => [plates[i], things[i]]).flat(),
    bounds: corners(0, 0, 0, S0, S0, forks.length * (T + GAP) + 16),
    rest: { label: `${forks[0].fork} at the bottom, ${forks[forks.length - 1].fork.toLowerCase()} on top`, lit: [`f${forks.length - 1}-x`] },
    preview: { label: 'Hover a plate for its fork', lit: [`f${forks.length - 1}-x`], move: Object.fromEntries(all.map((id) => [id, up(Number(id.slice(1, 2)) * 0.8)])) },
    play: [
      { label: 'Starting from the bottom', ...hidden(0), ms: 0 },
      ...forks.map((f, i) => ({ label: `${f.fork}: ${f.milestone}`, ...hidden(i + 1), lit: [`f${i}-x`], ms: 520 })),
    ],
    named: Object.fromEntries(forks.map((_, i) => [`f${i}`, lift(i)])),
  };
}
