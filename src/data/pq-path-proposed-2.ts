// The proposed drawing of "The path to a post-quantum L1" on /plan/, the one shown first. It is the
// previous proposal (src/data/pq-path-proposed.ts, no longer drawn) with these differences:
// - The time axis is the same on both consensus paths. A period keeps its place when the path is
//   switched, so what moves is the forks: Izar sits under April on PQ Orbit and under August on PQ
//   Gasper, and a period a path does not use stays empty.
// - A milestone is a container: it has no column or box of its own, and is a frame around the boxes
//   that deliver it, in their column, with its name at the head. So no north star has a column.
// - PQ Orbit has a second north star, "Full PQAI ready", at J*, where PQ Gasper has its own at Izar.
// - A column's head carries its period before its fork.
// A review draft, as the previous proposal is.

import type { PathScenario } from './pq-path';
import type { P2ColumnId, P2Node } from './pq-path-proposed';
import { P2_COLUMNS, P2_NODES } from './pq-path-proposed';
export * from './pq-path-proposed';

/** The columns: the previous proposal's, without the north star's. */
export type P3ColumnId = Exclude<P2ColumnId, 'out'>;
export const P3_COLUMNS = P2_COLUMNS.filter((c): c is (typeof P2_COLUMNS)[number] & { id: P3ColumnId } => c.id !== 'out');

export type P3Node = Omit<P2Node, 'col' | 'until' | 'down'> & {
  col: P3ColumnId;
  until?: P3ColumnId;
  /** For a milestone, drawn as a container: the boxes inside it, in its column. */
  holds?: string[];
};
/** Where each milestone sits and what it holds. It takes the first row of what it holds. */
const HOLDERS: Record<string, Pick<P3Node, 'col' | 'row' | 'holds'>> = {
  'users-ready': { col: 'h', row: 'el', holds: ['sphincs-frame', 'users-frames'] },
  'pqai-l1': { col: 'i', row: 'cl', holds: ['xmss-att', 'leanda', 'sphincs-agg'] },
  'pqai-l1-orbit': { col: 'i', row: 'cl', holds: ['orbit-att'] },
  'pqai-full-orbit': { col: 'j', row: 'cl', holds: ['orbit-agg', 'leanda-orbit', 'sphincs-agg-orbit'] },
};
/** PQ Orbit's full north star, which the previous proposal does not have. */
const FULL_ORBIT: P2Node = { id: 'pqai-full-orbit', only: 'orbit', col: 'j', row: 'cl', kind: 'north-star', title: 'Full PQAI ready', sub: 'L1 & L2, hash-based', when: 'After leanVM', text: 'Consensus, data and execution all secured by hash-based cryptography. On this path it comes after the L1 is PQAI ready, once leanVM is ready and full attestation, leanDA sampling and leanSPHINCS aggregation are in.', from: ['orbit-agg', 'leanda-orbit', 'sphincs-agg-orbit'] };
// No box is in the feature colors: inside a milestone's frame, every box is drawn as its kind.
const place = ({ down, feature, ...n }: P2Node): P3Node => ({ ...n, ...HOLDERS[n.id] }) as P3Node;
/** The boxes: the milestones first, so each heads the cell it shares with what it holds. */
const all = [...P2_NODES, FULL_ORBIT];
export const P3_NODES: P3Node[] = [...all.filter((n) => HOLDERS[n.id]), ...all.filter((n) => !HOLDERS[n.id])].map(place);

/** The axis: its periods, left to right, one track of the grid to each. */
export const P3_SLOTS: { label: string }[] = [
  { label: 'Dec 2026' },
  { label: 'Jan 2027' },
  { label: 'Q1 2027' },
  { label: 'Apr 2027' },
  { label: 'Jul 2027' },
  { label: 'Aug 2027' },
];

/** The column in each track of the grid, by consensus path. A column named in several tracks in a
    row spans them: PQ Gasper's wait on leanVM runs from April to the end of July. null: nothing in
    that track on that path. */
export const P3_TRACKS: Record<PathScenario, (P3ColumnId | null)[]> = {
  gasper: ['now', 'pre', 'h', 'vm', 'vm', 'i'],
  orbit: ['now', 'pre', 'h', 'i', null, 'j'],
};
