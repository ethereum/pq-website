// /roadmap/, fork sequence (round 7 redraw): one plate per fork in forks.json, stacked in order (H*, I*,
// J* per strawmap.org, 27 Nov 2026), each carrying miniatures of what it adds, on the front ledge the
// plate above leaves open: key registrations as a small cabinet, leanVM proofs and aggregation as a
// press, frames and transactions as a rack unit, attestations as tiles, sampling as cells. A "Longer term" plate, if one is
// added, is drawn dashed. Named states f0, f1 ... lift one plate (the fork table's rows select them);
// playing it assembles the stack bottom up.
import { box, tileGrid, type Face, type V3 } from '../lib/iso';
import { cabinet, rackUnit, press } from '../lib/iso-objects';
import { type Figure, type Part, type State } from './types';

export type ForkIn = { fork: string; milestone: string; layer: string };

const S0 = 6, SHRINK = 0.9, T = 0.3, STEP = 1.5;
const WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven'];
// The miniatures for what a fork adds, picked from the words of its milestone.
const minis: [RegExp, (x: number, y: number, z: number) => Face[]][] = [
  [/regist/i, (x, y, z) => cabinet(x, y, z, 0.8, 0.6, 0.7, 2, false)],
  [/proofs|aggregation/i, (x, y, z) => { const p = press(x, y, 0.7, 0.7, 0.5, z); return [...p.frame, ...p.head]; }],
  [/transactions|precompile|frame/i, (x, y, z) => rackUnit(x, y, z, 0.7, 0.6, 0.3)],
  [/attestation/i, (x, y, z) => tileGrid(x, y, z, 2, 2, 0.35, 0.12)],
  [/sampling|blob/i, (x, y, z) => tileGrid(x, y, z, 2, 2, 0.3, 0.1)],
];
const dashed = (fs: Face[]): Face[] => fs.filter((f) => f.k !== 'sil').map((f) => ({ ...f, k: f.k === 'detail' || f.k === 'grid' || f.k === 'groove' ? f.k : 'dash' }));

export function forksFigure(forks: ForkIn[]): Figure {
  const parts: Part[] = [];
  forks.forEach((f, i) => {
    const s = S0 - i * SHRINK;
    const next = S0 - (i + 1) * SHRINK;
    const z = i * STEP;
    const label = `${f.fork}: ${f.milestone} (${f.layer})`;
    const later = /longer/i.test(f.fork);
    const plate = box(0, 0, z, s, s, T);
    parts.push({ id: `f${i}`, faces: later ? dashed(plate) : plate, label });
    // Miniatures along the plate's front ledge, the strip the plate above leaves open.
    const picked = minis.filter(([re]) => re.test(f.milestone));
    let faces: Face[] = [];
    const lx = Math.max(next, 0) + 0.15;
    picked.forEach(([, make], k) => { faces = faces.concat(make(lx, 0.4 + k * 1.3, z + T)); });
    if (!faces.length) faces = box(lx, 0.6, z + T, 0.7, 0.7, 0.6);
    parts.push({ id: `f${i}-x`, faces: later ? dashed(faces) : faces, label });
  });
  // A dashed part is never lit: lit means solid ink, and the dashes would disappear.
  const litItem = (i: number) => (/longer/i.test(forks[i].fork) ? [] : [`f${i}-x`]);
  const lift = (i: number): State => ({ label: `${forks[i].fork}: ${forks[i].milestone}`, move: { [`f${i}`]: [0, 0, 0.6], [`f${i}-x`]: [0, 0, 0.6] }, lit: litItem(i), ms: 400 });
  const hidden = (from: number) => {
    const move: Record<string, V3> = {};
    const hide: string[] = [];
    forks.forEach((_, i) => { if (i >= from) { move[`f${i}`] = [0, 0, 3]; move[`f${i}-x`] = [0, 0, 3]; hide.push(`f${i}`, `f${i}-x`); } });
    return { move, hide };
  };
  return {
    name: 'forks',
    unit: 1,
    focus: `f${forks.length - 1}`,
    title: 'The fork sequence as a stack',
    desc: `${WORDS[forks.length] ?? forks.length} plates are stacked in order: ${forks.map((f) => f.fork).join(', ')}. Each plate carries small objects for what that fork adds. A cabinet stands for key registrations, a press for leanVM proofs and aggregation, a rack unit for frames, tiles for attestations and cells for sampling.${forks.some((f) => /longer/i.test(f.fork)) ? ' The longer-term plate is drawn dashed.' : ''} Playing it assembles the stack from the bottom up. Hovering over a row of the fork table lifts its plate.`,
    parts,
    rest: { label: `${forks[0].fork} at the bottom, ${forks[forks.length - 1].fork.toLowerCase()} on top`, lit: [] },
    play: [
      { label: 'Starting from the bottom', ...hidden(0), ms: 0 },
      ...forks.map((f, i) => ({ label: `${f.fork}: ${f.milestone}`, ...hidden(i + 1), lit: litItem(i), ms: 480 })),
    ],
    named: Object.fromEntries(forks.map((_, i) => [`f${i}`, lift(i)])),
  };
}
