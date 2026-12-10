// /transition/, "What it will cost" (round 7 redraw): signature sizes as sheets, drawn to scale, standing
// side by side. ECDSA 65 and BLS 96 bytes are standard sizes; leanXMSS 1,894 bytes comes from the EIP-8483 draft
// (its proof-of-possession signature) and leanSPHINCS 5,646 bytes from github.com/ethereum/lean-sphincs. All four are
// per-signature sizes; the per-batch proof size stays out of this comparison (source line on /transition/). The tallest sheet is capped with a break mark. Playing it raises the
// sheets out of the floor to their sizes, smallest first.
import { sheetUp } from '../lib/iso-objects';
import { type Figure, type Part, type State } from './types';

export const SIGS = [
  { id: 'ecdsa', name: 'ECDSA', bytes: 65 },
  { id: 'bls', name: 'BLS', bytes: 96 },
  { id: 'xmss', name: 'leanXMSS', bytes: 1894 },
  { id: 'sphincs', name: 'leanSPHINCS', bytes: 5646 },
];
export const BYTES_PER_UNIT = 400; // the drawing's scale: one unit of height per 400 bytes
export const CAP = 7.5; // sheets taller than this are drawn with a break mark
const fmt = (n: number) => n.toLocaleString('en-US');
const SW = 2, PITCH = 3.2;
const h = (b: number) => b / BYTES_PER_UNIT;
const drawn = (b: number) => Math.min(h(b), CAP);
const sheets: Part[] = SIGS.map((s, i) => ({
  id: s.id,
  faces: sheetUp(i * PITCH, 0, 0, SW, h(s.bytes), 0.14, CAP),
  label: `${s.name}: ${fmt(s.bytes)} bytes`,
  clip: 'floor',
}));
// Each sheet waits below the floor until it rises.
const below = (from: number) => Object.fromEntries(SIGS.slice(from).map((s) => [s.id, [0, 0, -drawn(s.bytes) - 0.2] as [number, number, number]]));
const rise = (k: number): State => ({ label: `${SIGS[k].name}: ${fmt(SIGS[k].bytes)} bytes`, move: below(k + 1), lit: [SIGS[k].id], ms: 550 });

export const sizes: Figure = {
  name: 'sizes',
  size: 'L',
  unit: 1,
  readout: {},
  focus: 'sphincs',
  title: 'Per-signature sizes to scale',
  desc: `Four signatures are drawn to scale as thin sheets standing side by side. ECDSA at ${fmt(65)} bytes and BLS at ${fmt(96)} bytes barely rise above the floor. leanXMSS is ${fmt(1894)} bytes. leanSPHINCS is ${fmt(5646)} bytes, so tall that it is drawn with a break mark. Playing it raises the sheets out of the floor, smallest first. These are per-signature sizes. Aggregation is a per-batch matter and is not drawn here: BLS signatures already aggregate into one 96-byte signature, and leanVM is planned to prove a batch of leanXMSS signatures in one proof, about 209 KiB per batch of 1,400. Account signatures are not aggregated today, and in-mempool aggregation (EIP-8288) is a draft.`,
  parts: sheets,
  rest: { label: 'Signature sizes: 65, 96, 1,894 and 5,646 bytes', move: below(0) },
  play: [...SIGS.map((_, k) => rise(k)).slice(0, -1), { ...rise(SIGS.length - 1), label: 'Signature sizes: 65, 96, 1,894 and 5,646 bytes' }],
  stages: SIGS.map((s, k) => ({ label: `${s.name}: ${fmt(s.bytes)} bytes`, state: k })),
};
