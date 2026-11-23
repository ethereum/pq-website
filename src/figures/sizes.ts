// /transition/, "What it will cost": signature sizes to scale as bars. ECDSA 65 and BLS 96 bytes are
// standard sizes; leanXMSS 2,404 and leanSPHINCS 7,740 bytes come from the leanVM draft. Playing it
// multiplies by one block's worth of signatures (1,400, the leanVM draft's figure), then aggregation by
// leanVM collapses the leanXMSS signatures into one proof (209 KiB, also the draft's figure).
import { box, slab, corners } from '../lib/iso';
import { type Figure, type Part } from './types';

const SIGS = [
  { id: 'ecdsa', name: 'ECDSA', bytes: 65 },
  { id: 'bls', name: 'BLS', bytes: 96 },
  { id: 'xmss', name: 'leanXMSS', bytes: 2404 },
  { id: 'sphincs', name: 'leanSPHINCS', bytes: 7740 },
];
const PER_BLOCK = 1400;
const PROOF = 209 * 1024;
const fmt = (n: number) => n.toLocaleString('en-US');
const W = 4, PITCH = 7;
const H1 = 18 / 7740; // per-signature view: leanSPHINCS is 18 units tall
const HN = 24 / (7740 * PER_BLOCK); // per-block view: its total is 24 units tall
const one: Part[] = SIGS.map((s, i) => ({ id: s.id, faces: box(i * PITCH, 0, 0.6, W, W, Math.max(0.12, s.bytes * H1)), label: `${s.name}: ${fmt(s.bytes)} bytes per signature` }));
const all: Part[] = SIGS.map((s, i) => ({ id: `${s.id}-n`, faces: box(i * PITCH, 0, 0.6, W, W, Math.max(0.12, s.bytes * PER_BLOCK * HN)), label: `${s.name}: ${fmt(s.bytes * PER_BLOCK)} bytes for ${fmt(PER_BLOCK)} signatures` }));
const proof: Part = { id: 'proof', faces: box(2 * PITCH, 0, 0.6, W, W, PROOF * HN), label: `One leanVM proof: 209 KiB (${fmt(PROOF)} bytes)` };
const perSig = SIGS.map((s) => s.id);
const perBlock = SIGS.map((s) => `${s.id}-n`);

export const sizes: Figure = {
  name: 'sizes',
  focus: 'sphincs',
  caption: 'Post-quantum signatures are far bigger; aggregation brings them back down.',
  status: { brief: 'leanvm', label: 'Aggregation in prototype' },
  title: 'Signature sizes to scale',
  desc: `Four bars drawn to scale: ECDSA ${fmt(65)} bytes, BLS ${fmt(96)} bytes, leanXMSS ${fmt(2404)} bytes and leanSPHINCS ${fmt(7740)} bytes per signature. Playing it multiplies each by one block's worth of ${fmt(PER_BLOCK)} signatures, then shows aggregation by leanVM collapsing the leanXMSS signatures into a single ${fmt(PROOF)}-byte proof.`,
  parts: [{ id: 'floor', faces: slab(-1.5, -1.5, 0, 4 * PITCH, W + 3, 0.6) }, ...one, ...all, proof],
  bounds: corners(-1.5, -1.5, 0, 4 * PITCH, W + 3, 26),
  rest: { label: `Bytes per signature, to scale: ECDSA 65, BLS 96, leanXMSS 2,404, leanSPHINCS 7,740`, hide: [...perBlock, 'proof'], lit: ['sphincs'] },
  preview: { label: 'Hover a bar for its size', hide: [...perBlock, 'proof'], lit: ['sphincs'] },
  play: [
    { label: `× ${fmt(PER_BLOCK)} signatures, one block’s worth: ECDSA ${fmt(65 * PER_BLOCK)} bytes, BLS ${fmt(96 * PER_BLOCK)}, leanXMSS ${fmt(2404 * PER_BLOCK)}, leanSPHINCS ${fmt(7740 * PER_BLOCK)}`, hide: [...perSig, 'proof'], lit: ['sphincs-n'], ms: 1400 },
    { label: `Aggregated by leanVM: ${fmt(PER_BLOCK)} leanXMSS signatures (${fmt(2404 * PER_BLOCK)} bytes) become one 209 KiB proof (${fmt(PROOF)} bytes)`, hide: [...perSig, 'xmss-n'], lit: ['proof'], ms: 1400 },
  ],
};
