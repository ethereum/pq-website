// Home, "We've done this before": change the locks in flight (round 7 redraw). The chain is a train
// of blocks on two floor rails, joined by links, running the whole time at one steady speed. The front
// block carries the old lock: it lifts straight out along z while the new lock comes down and settles
// on the same block. The only IsoFigure with a lock (the hero
// draws a padlock of its own, src/figures/hero-lock.ts).
import { lock } from '../lib/iso';
import { block, link, trainXs, trainRails } from '../lib/iso-objects';
import { type Figure, type Part } from './types';

const GAP = 1;
const xs = trainXs(5, 0, GAP);
const front = xs[xs.length - 1];
const L: [number, number, number] = [front + 0.35, 0.45, 1.4]; // the lock seat on the front block
const RIDE = 1; // every block advances 1 unit per state: one steady speed
const ride = (k: number) => Object.fromEntries(xs.map((_, i) => [`b${i}`, [k * RIDE, 0, 0] as [number, number, number]]));
const at = (k: number, z = 0): [number, number, number] => [k * RIDE, 0, z];

const blocks: Part[] = xs.map((x, i) => ({
  id: `b${i}`,
  faces: [...block(x, 0), ...(i < xs.length - 1 ? [link(x, 0, GAP)] : [])],
  steady: true,
  label: i === xs.length - 1 ? 'The front block, still moving' : 'A block of the chain',
}));

export const inflight: Figure = {
  name: 'inflight',
  unit: 1,
  readout: {},
  focus: 'old',
  title: 'Change the locks in flight',
  desc: 'A train of five linked blocks runs along two rails on the floor. The front block carries an old lock. Playing it lifts the old lock straight up and out, while a new lock comes down onto the same block and settles into place. The train keeps moving at one steady speed the whole time, and no block stops.',
  parts: [
    { id: 'rails', faces: [trainRails(-1.5, front + 5.5, 0)] },
    ...blocks,
    { id: 'old', faces: lock(L[0], L[1], L[2], 0.9, 0.5, 0.75), steady: true, label: 'The old lock' },
    { id: 'new', faces: lock(L[0], L[1], L[2], 0.9, 0.5, 0.75), steady: true, label: 'The new lock' },
  ],
  rest: { label: 'The front block carries the old lock', lit: ['old'], hide: ['new'], move: { new: at(0, 2.4) } },
  play: [
    { label: 'The old lock lifts out', move: { ...ride(1), old: at(1, 1.6), new: at(1, 2.4) }, lit: ['old'], hide: ['new'], ms: 700 },
    { label: 'The new lock comes down', move: { ...ride(2), old: at(2, 3.2), new: at(2, 1.2) }, lit: ['new'], hide: ['old'], ms: 700 },
    { label: 'No blocks stopped', move: { ...ride(3), old: at(3, 3.2), new: at(3, 0) }, lit: ['new'], hide: ['old'], ms: 700 },
  ],
  stages: [
    { label: 'The old lock lifts out', state: 0 },
    { label: 'The new lock comes down', state: 1 },
    { label: 'No blocks stopped', state: 2 },
  ],
};
