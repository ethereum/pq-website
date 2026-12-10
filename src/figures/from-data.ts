// Figures built from page data, in one place so their pages and /dev/figures/ build them the same way.
import { gatesFigure } from './gates';
import { forksFigure } from './forks';
import { shelvesFigure } from './pg-shelves';
import { standsFigure } from './tldr';
import { ordered, pqai } from '../lib/pqai';

export async function buildGates() {
  const { gates, ends } = await pqai();
  return gatesFigure(gates.map((g) => ({ id: g.id, ...g.data })), ends.map((e) => ({ id: e.id, ...e.data })));
}
export async function buildForks() {
  return forksFigure((await ordered('forks')).map((f) => f.data));
}
/** The library's shelves: one per kind of claim in use, in the index filter's order. */
export async function buildShelves() {
  const { resources: briefs, claims } = await pqai();
  return shelvesFigure(
    claims
      .map((c) => ({ id: c.id, label: c.data.label, count: briefs.filter((b) => b.data.claim === c.id).length }))
      .filter((c) => c.count > 0),
  );
}
/** The TL;DR's "Where it stands": each layer at the status of the work that changes it. */
export async function buildStands() {
  const { R, claims } = await pqai();
  const claimLabel = (id: string) => claims.find((c) => c.id === id)?.data.label;
  return standsFigure([
    { id: 'eip8141', name: 'Execution' },
    { id: 'eip8483', name: 'Consensus' },
    { id: 'eip8479', name: 'Data' },
    // EthLib's core primitives are formally specified, but the work is still expanding: in progress.
    { id: 'ethlib', name: 'All layers', status: 'In progress', kind: 'scaffold' as const },
  ].map((l) => ({ ...l, claim: R[l.id].claim, status: l.status ?? R[l.id].status, claimLabel: claimLabel(R[l.id].claim) })));
}
