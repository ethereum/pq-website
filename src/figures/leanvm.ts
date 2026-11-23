// leanVM (explainer header): a tray of 1,400 tiles feeding a press that puts out one block, to scale
// by size. The block holds 209 x 1024 / 2,404 = about 89 tiles' worth of volume.
import { box, tileGrid, corners } from '../lib/iso';
import { up, type Figure } from './types';

const COLS = 40, ROWS = 35, TH = 0.6;
const side = Math.cbrt(((209 * 1024) / 2404) * TH);
const px = 47, py = 11, pw = 12, pd = 12;

export const leanvm: Figure = {
  name: 'leanvm',
  focus: 'block',
  caption: 'Thousands of signatures in, one small proof out.',
  status: { brief: 'leanvm' },
  title: 'leanVM: 1,400 signatures in, one proof out',
  desc: 'A long tray of 1,400 small tiles, one per signature, beside a press and the single small block it outputs. Drawn to scale: the block is the 209 KiB proof, about a sixteenth of the signatures it replaces. Playing it opens the press and moves the block out.',
  parts: [
    { id: 'tray', faces: tileGrid(0, 0, 0, COLS, ROWS, 1, TH), label: '1,400 signatures, 2,404 bytes each' },
    { id: 'base', faces: box(px, py, 0, pw, pd, 1.4) },
    { id: 'post1', faces: box(px, py, 1.4, 1.6, 1.6, 14) },
    { id: 'post2', faces: box(px, py + pd - 1.6, 1.4, 1.6, 1.6, 14) },
    { id: 'ram', faces: box(px + 3.5, py + 3.5, 3.4, 5, 5, 10), label: 'The press: leanVM' },
    { id: 'beam', faces: box(px, py, 13.4, pw, pd, 2) },
    { id: 'block', faces: box(px + pw + 5, py + (pd - side) / 2, 0, side, side, side), label: 'One proof: 209 KiB' },
  ],
  bounds: [...corners(0, 0, 0, COLS, ROWS, TH + 6), ...corners(px, py, 0, pw + 5 + side, pd, 15.4 + 9)],
  rest: { label: '1,400 signatures in, one proof out, drawn to scale by size', lit: ['block'] },
  preview: { label: 'The tray: 1,400 signatures, 2,404 bytes each', move: { tray: up(2.5) }, lit: ['block'] },
  play: [
    { label: 'The tray: 1,400 signatures, 2,404 bytes each', move: { tray: up(5) }, lit: ['block'], ms: 800 },
    { label: 'The press: leanVM proves them all in 0.89 s', move: { ram: up(7), beam: up(9), post1: up(4), post2: up(4) }, lit: ['block'], ms: 900 },
    { label: 'The block: one 209 KiB proof, checked in 4.5 ms', move: { block: up(6) }, lit: ['block'], ms: 900 },
  ],
};
