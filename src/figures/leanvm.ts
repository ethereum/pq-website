// leanVM (explainer header): a tray of 1,300 tiles feeding the press (the site's press object, as in
// the consensus layer on /transition/) that puts out one block, to scale by size. The numbers are the
// leanVM repository's benchmark (README, checked 10 Dec 2026): 1,300 leanXMSS signatures of 1,556 bytes,
// the repository's current parameter set, which it says is not the definitive one (EIP-8483 specifies
// 1,894 bytes). The block holds
// 204.4 x 1024 / 1,556 = about 135 tiles' worth of volume. The scene is drawn at Q world units per tile,
// so the press keeps the proportions it has elsewhere on the site.
import { box, tileGrid } from '../lib/iso';
import { press } from '../lib/iso-objects';
import { up, type Figure } from './types';

const COLS = 50, ROWS = 26, TH = 0.6, Q = 0.3;
const side = Math.cbrt(((204.4 * 1024) / 1556) * TH) * Q;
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
  title: 'leanVM: 1,300 signatures in, one proof out',
  desc: 'A tray of 1,300 small tiles, one per signature, sits beside a press and the single small block it puts out. The drawing is to scale: the block is the 204 KiB proof for the batch of 1,300, about a tenth of the size of the signatures it replaces. Playing it lifts the tray, brings the head of the press down and slides the block out of the press.',
  parts: [
    { id: 'tray', faces: tileGrid(0, 0, 0, COLS, ROWS, Q, TH * Q), label: '1,300 signatures, 1,556 bytes each' },
    { id: 'press', faces: P.frame, label: 'The press: leanVM' },
    { id: 'ram', faces: P.head, label: 'The press: leanVM' },
    { id: 'block', faces: box(BX, py + (pd - side) / 2, 0, side, side, side), label: 'One proof per batch of 1,300: 204 KiB' },
  ],
  rest: { label: '1,300 signatures in, one proof out, drawn to scale by size', lit: ['block'] },
  preview: { label: 'The tray: 1,300 signatures, 1,556 bytes each', move: { tray: up(0.8) }, lit: ['block'] },
  play: [
    { label: 'The tray: 1,300 signatures, 1,556 bytes each', move: { tray: up(1.4) }, lit: ['block'], ms: 700 },
    { label: 'The press: leanVM proves them all in 0.38 s', move: { ram: DOWN, block: [px + (pw - side) / 2 - BX, 0, 0.3] }, hide: ['block'], lit: ['ram'], ms: 800 },
    { label: 'The block: one 204 KiB proof for the batch, checked in 5.2 ms', move: {}, lit: ['block'], ms: 800 },
  ],
};
