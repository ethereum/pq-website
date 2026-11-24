// Hash-based signatures ("Coming" row): a tree of one-time keys, one leaf lit, its path to the root raised.
import { tree as treeKit, corners, type V3 } from '../lib/iso';
import { up, type Figure } from './types';

const N = 8, L = 3, B = 2.4, STEP = 5.2, LEVEL = 6, LEAF = 5;
const nodes: { id: string; at: V3; lvl: number; i: number }[] = [];
for (let lvl = 0; lvl <= L; lvl++) {
  const span = STEP * (1 << lvl);
  for (let i = 0; i < N >> lvl; i++) {
    const onPath = i === LEAF >> lvl;
    nodes.push({ id: onPath ? `path-${lvl}` : `n${lvl}-${i}`, at: [i * span + (span - STEP) / 2, 0, lvl * LEVEL], lvl, i });
  }
}
const edges = nodes.filter((n) => n.lvl > 0).flatMap((n) => [0, 1].map((c) => [nodes.find((m) => m.lvl === n.lvl - 1 && m.i === n.i * 2 + c)!.id, n.id] as [string, string]));
const t = treeKit(nodes, edges, B);
const raise = (k: number) => Object.fromEntries(Array.from({ length: k }, (_, l) => [`path-${l}`, up(2)]));

export const tree: Figure = {
  name: 'tree',
  focus: 'path-0',
  caption: 'One leaf signs; its path to the root is the proof.',
  status: { claim: 'reference', label: 'Explainer coming' },
  title: 'A tree of one-time keys',
  desc: 'A binary tree of one-time keys is drawn as small blocks, with eight leaves on the bottom row and their parents above. One leaf is lit. Playing it raises the blocks on its path to the root, level by level.',
  parts: [{ id: 'rods', faces: [t.rods] }, ...nodes.map((n) => ({ id: n.id, faces: t.nodes[n.id] }))],
  bounds: [...corners(0, 0, 0, N * STEP, B, L * LEVEL + B + 2), [0, 6, 0], [N * STEP, -4, 0]],
  rest: { label: 'A tree of one-time keys: each leaf signs once', lit: ['path-0'] },
  preview: { label: 'One leaf signs', move: raise(1), lit: ['path-0'] },
  play: [1, 2, 3, 4].map((k) => ({ label: k < 4 ? 'The path to the root lifts out as the proof' : 'The path is the proof: one leaf, one route to the root', move: raise(k), lit: ['path-0'], ms: 650 })),
};
