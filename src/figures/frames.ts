// Frame transactions (explainer header): a transaction as a stack of slabs, one per frame. The check
// frame on top carries the two lamps; they light when it approves.
import { box, line, corners } from '../lib/iso';
import { up, type Figure, type Part } from './types';

const W = 26, D = 18, T = 2.2, G = 0.8;
const frameWindow = (z: number) =>
  [line([4, 4, z], [W - 4, 4, z]), line([W - 4, 4, z], [W - 4, D - 4, z]), line([W - 4, D - 4, z], [4, D - 4, z]), line([4, D - 4, z], [4, 4, z])].join('');
const slab = (id: string, z: number, check: boolean, label: string): Part => ({
  id,
  label,
  // A check frame has a window: it may read anything and change nothing. An act frame has a ridge.
  faces: [...box(0, 0, z, W, D, T), { k: 'groove', d: check ? frameWindow(z + T) : line([3, D / 2, z + T], [W - 3, D / 2, z + T]) }],
});
const top = 2 * (T + G);

export const frames: Figure = {
  name: 'frames',
  focus: 'check',
  caption: 'A transaction becomes a list of frames; a check approves the rest.',
  status: { brief: 'eip8141' },
  title: 'A frame transaction',
  desc: 'A frame transaction drawn as a stack of three thin slabs, one per frame, with two small lamps on top. It separates into a check frame above two act frames, the lamps light when the check approves, and then the act frames run.',
  parts: [
    slab('act2', 0, false, 'Act frame: acts as the sender'),
    slab('act1', T + G, false, 'Act frame: acts as the sender'),
    slab('check', top, true, 'Check frame: reads, changes nothing'),
    { id: 'lamp1', faces: box(8, 6, top + T, 3, 3, 2.6), label: 'Lamp: may act as the sender' },
    { id: 'lamp2', faces: box(15, 6, top + T, 3, 3, 2.6), label: 'Lamp: fee payer' },
  ],
  bounds: corners(0, 0, 0, W, D, top + T + 2.6 + 12),
  rest: { label: 'A frame transaction: one slab per frame, two lamps on top' },
  preview: { label: 'Apart: one check frame above, two act frames below', move: { check: up(6), lamp1: up(6), lamp2: up(6), act1: up(2.5) } },
  play: [
    { label: 'Apart: one check frame above, two act frames below', move: { check: up(12), lamp1: up(12), lamp2: up(12), act1: up(5) }, ms: 800 },
    { label: 'The check frame approves: both lamps light', move: { check: up(12), lamp1: up(12), lamp2: up(12), act1: up(5) }, lit: ['lamp1', 'lamp2'], ms: 700 },
    { label: 'With the lamps on, the act frames run as the sender', move: { check: up(16), lamp1: up(16), lamp2: up(16), act1: up(8) }, lit: ['lamp1', 'lamp2'], ms: 900 },
  ],
};
