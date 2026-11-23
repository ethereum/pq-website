// Home, "We have done this before": change the locks in flight. Blocks ride a running conveyor; the
// front block carries the old lock. Playing it lifts the old lock out and seats a new one, while every
// block keeps moving at the same speed the whole time.
import { box, conveyor, lock, line, corners, type V3 } from '../lib/iso';
import { type Figure, type Part } from './types';

const LEN = 44, WID = 7, TOP = 2.6, BW = 5, BH = 4;
const xs = [3, 12, 21, 30];
const lz = TOP + BH; // the lock seat on the front block
const front = xs[xs.length - 1];
const lx = front + 0.3, ly = 1 + 1.4;
const blocks: Part[] = xs.map((x, i) => ({ id: `b${i}`, faces: box(x, 1, TOP, BW, BW, BH), steady: true, label: i === xs.length - 1 ? 'The front block, still moving' : undefined }));
const at = (dx: number, dz = 0): V3 => [dx, 0, dz];
const ride = (dx: number) => Object.fromEntries(xs.map((_, i) => [`b${i}`, at(dx)]));

export const inflight: Figure = {
  name: 'inflight',
  focus: 'old',
  caption: 'The chain keeps running while the locks change.',
  status: { brief: 'priorities', label: 'Published target: December 2029' },
  title: 'Change the locks in flight',
  desc: 'A row of blocks rides a running conveyor; the front block carries an old lock. Playing it lifts the old lock out and lowers a new lock onto the same block until it clicks shut, while all the blocks keep moving at the same speed. No block stops.',
  parts: [
    { id: 'track', faces: conveyor(0, 0, 0, LEN, WID) },
    ...blocks,
    { id: 'old', faces: lock(lx, ly, lz), steady: true, label: 'The old lock' },
    { id: 'hole', faces: [{ k: 'solid', d: line([lx + 2.2, ly + 2.2, lz + 2.4], [lx + 2.2, ly + 2.2, lz + 1.2]) }, { k: 'line', d: line([lx + 2.2, ly + 2.2, lz + 2.4], [lx + 2.2, ly + 2.2, lz + 1.2]) }], steady: true },
    { id: 'new', faces: lock(lx, ly, lz), steady: true, label: 'The new lock' },
  ],
  bounds: [...corners(0, 0, 0, LEN, WID, lz + 10)],
  rest: { label: 'The chain keeps running. The front block carries the old lock', lit: ['old'], hide: ['hole', 'new'], move: { new: at(0, 14) } },
  preview: { label: 'The old lock lifts: its keyhole is the weak point', lit: ['old'], hide: ['new'], move: { old: at(0, 1.6), hole: at(0, 1.6), new: at(0, 14) } },
  // Every block advances 2 units per 800 ms in every state: one steady speed.
  play: [
    { label: 'The old lock rises out. The blocks keep moving', move: { ...ride(2), old: at(2, 5), hole: at(2, 5), new: at(2, 14) }, lit: ['old'], hide: ['hole', 'new'], ms: 800 },
    { label: 'A new lock comes down onto the moving block', move: { ...ride(4), old: at(4, 11), hole: at(4, 11), new: at(4, 7) }, lit: ['new'], hide: ['old', 'hole'], ms: 800 },
    { label: 'It drops into place', move: { ...ride(6), old: at(6, 11), hole: at(6, 11), new: at(6, 1.2) }, lit: ['new'], hide: ['old', 'hole'], ms: 800 },
    { label: 'Locked shut. No blocks stopped', move: { ...ride(8), old: at(8, 11), hole: at(8, 11), new: at(8, 0) }, lit: ['new'], hide: ['old', 'hole'], ms: 800 },
  ],
};
