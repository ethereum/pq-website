// leanVM (explainer header): a tray of 1,400 tiles feeding the press (the site's press object, as in
// the consensus layer on /transition/) that puts out one block, to scale by size. The block holds
// TODO(verify): this benchmark used 2,404-byte leanXMSS signatures (an earlier parameter set);
// EIP-8483 now specifies 1,894 bytes. Re-run before the explainers are turned on.
// 209 x 1024 / 2,404 = about 89 tiles' worth of volume. The scene is drawn at Q world units per tile,
// so the press keeps the proportions it has elsewhere on the site.
import { box, tileGrid } from '../lib/iso';
import { press } from '../lib/iso-objects';
import { up, type Figure } from './types';

const COLS = 40, ROWS = 35, TH = 0.6, Q = 0.3;
const side = Math.cbrt(((209 * 1024) / 2404) * TH) * Q;
const pw = 3.2, pd = 3.2, ph = 3.4;
const px = COLS * Q + 1.4, py = (ROWS * Q - pd) / 2;
const P = press(px, py, pw, pd, ph);
const BX = px + pw + 1.2; // where the block stands, out of the press
const DOWN = up(-(ph - 0.6 - side - 0.05));

export const leanvm: Figure = {
  name: 'leanvm',
  focus: 'block',
  caption: 'Thousands of signatures in, one small proof out.',
  status: { brief: 'leanvm' },
  title: 'leanVM: 1,400 signatures in, one proof out',
  desc: 'A tray of 1,400 small tiles, one per signature, sits beside a press and the single small block it puts out. The drawing is to scale: the block is the 209 KiB proof for the batch of 1,400, about a sixteenth of the size of the signatures it replaces. Playing it lifts the tray, brings the head of the press down and slides the block out of the press.',
  parts: [
    { id: 'tray', faces: tileGrid(0, 0, 0, COLS, ROWS, Q, TH * Q), label: '1,400 signatures, 2,404 bytes each' },
    { id: 'press', faces: P.frame, label: 'The press: leanVM' },
    { id: 'ram', faces: P.head, label: 'The press: leanVM' },
    { id: 'block', faces: box(BX, py + (pd - side) / 2, 0, side, side, side), label: 'One proof per batch of 1,400: 209 KiB' },
  ],
  rest: { label: '1,400 signatures in, one proof out, drawn to scale by size', lit: ['block'] },
  preview: { label: 'The tray: 1,400 signatures, 2,404 bytes each', move: { tray: up(0.8) }, lit: ['block'] },
  play: [
    { label: 'The tray: 1,400 signatures, 2,404 bytes each', move: { tray: up(1.4) }, lit: ['block'], ms: 700 },
    { label: 'The press: leanVM proves them all in 0.89 s', move: { ram: DOWN, block: [px + (pw - side) / 2 - BX, 0, 0.3] }, hide: ['block'], lit: ['ram'], ms: 800 },
    { label: 'The block: one 209 KiB proof for the batch, checked in 4.5 ms', move: {}, lit: ['block'], ms: 800 },
  ],
};
