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
// BLS aggregates natively: a block's BLS signatures become one 96-byte aggregate.
const blsAgg: Part = { id: 'bls-agg', faces: box(1 * PITCH, 0, 0.6, W, W, 0.12), label: 'One BLS aggregate: 96 bytes' };
const perSig = SIGS.map((s) => s.id);
const perBlock = SIGS.map((s) => `${s.id}-n`);

export const sizes: Figure = {
  name: 'sizes',
  focus: 'sphincs',
  caption: 'Post-quantum signatures are far bigger; aggregation brings some back down.',
  status: { brief: 'leanvm', label: 'Aggregation in prototype' },
  note: 'Account signatures: not aggregated today; in-mempool aggregation (EIP-8288) is a draft.',
  title: 'Signature sizes to scale',
  desc: `Four bars drawn to scale: ECDSA ${fmt(65)} bytes, BLS ${fmt(96)} bytes, leanXMSS ${fmt(2404)} bytes and leanSPHINCS ${fmt(7740)} bytes per signature. Then per block of ${fmt(PER_BLOCK)} signatures, drawn at its own scale. Then after aggregation: BLS collapses into one 96-byte aggregate, as it does natively today; leanXMSS collapses into one ${fmt(PROOF)}-byte leanVM proof; ECDSA and leanSPHINCS, the account signatures, stay as they are.`,
  parts: [{ id: 'floor', faces: slab(-1.5, -1.5, 0, 4 * PITCH, W + 3, 0.6) }, ...one, ...all, blsAgg, proof],
  bounds: corners(-1.5, -1.5, 0, 4 * PITCH, W + 3, 26),
  rest: { label: `Per signature, to scale: ECDSA 65, BLS 96, leanXMSS 2,404, leanSPHINCS 7,740 bytes`, hide: [...perBlock, 'proof', 'bls-agg'], lit: ['sphincs'] },
  play: [
    { label: `Per signature, to scale: ECDSA 65, BLS 96, leanXMSS 2,404, leanSPHINCS 7,740 bytes`, hide: [...perBlock, 'proof', 'bls-agg'], lit: ['sphincs'], ms: 500 },
    { label: `Per block of ${fmt(PER_BLOCK)}: ECDSA ${fmt(65 * PER_BLOCK)} bytes, BLS ${fmt(96 * PER_BLOCK)}, leanXMSS ${fmt(2404 * PER_BLOCK)}, leanSPHINCS ${fmt(7740 * PER_BLOCK)}`, hide: [...perSig, 'proof', 'bls-agg'], lit: ['sphincs-n'], ms: 1300 },
    { label: `After aggregation: BLS aggregates natively today (one 96-byte aggregate); leanXMSS becomes one 209 KiB proof (${fmt(PROOF)} bytes); ECDSA and leanSPHINCS stay`, hide: [...perSig, 'bls-n', 'xmss-n'], lit: ['proof'], ms: 1300 },
  ],
  stages: [
    { label: 'Per signature', state: 0 },
    { label: `Per block of ${fmt(PER_BLOCK)}`, state: 1 },
    { label: 'After aggregation', state: 2 },
  ],
};
