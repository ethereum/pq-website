// /roadmap/, "What has to be proven": nine arches along a path that splits into two tracks and rejoins
// at two plinths, Readiness and Full capacity. Built from gates.json and ends.json at build time.
// Selecting a gate (here or in the graph below) lights its arch and draws its dependency path back to
// the start. Named states are the gate ids (g1 ... g9).
import { box, line, disc, corners, type V3 } from '../lib/iso';
import { type Figure, type Part, type State } from './types';

export type GateIn = { id: string; n: number; title: string; track: string; deps: string[] };
export type EndIn = { id: string; title: string; deps: string[] };

export function gatesFigure(gates: GateIn[], ends: EndIn[]): Figure {
  const byId = Object.fromEntries(gates.map((g) => [g.id, g]));
  const depth: Record<string, number> = {};
  const d = (id: string): number => (depth[id] ??= byId[id].deps.length ? 1 + Math.max(...byId[id].deps.map(d)) : 0);
  gates.forEach((g) => d(g.id));
  // Tracks run along x: consensus at the back, accounts at the front, shared and data between.
  const lane: Record<string, number> = { consensus: 0, shared: 9, data: 9, accounts: 18 };
  const pos: Record<string, V3> = {};
  const slots: Record<string, string[]> = {};
  gates.forEach((g) => (slots[`${depth[g.id]}:${lane[g.track]}`] ??= []).push(g.id));
  Object.values(slots).forEach((ids) => ids.forEach((id, k) => {
    const g = byId[id];
    pos[id] = [8 + depth[id] * 11, lane[g.track] + (k - (ids.length - 1) / 2) * 6, 0];
  }));
  const maxD = Math.max(...Object.values(depth));
  ends.forEach((e, k) => (pos[e.id] = [8 + (maxD + 1) * 11 + k * 3, 4 + k * 10, 0]));
  const START: V3 = [-3, 9, 0];
  const edges: [string, string][] = [
    ...gates.filter((g) => !g.deps.length).map((g) => ['start', g.id] as [string, string]),
    ...gates.flatMap((g) => g.deps.map((p) => [p, g.id] as [string, string])),
    ...ends.flatMap((e) => e.deps.map((p) => [p, e.id] as [string, string])),
  ];
  const P = (id: string): V3 => (id === 'start' ? START : pos[id]);
  const seg = ([a, b]: [string, string]) => line([P(a)[0] + 0.6, P(a)[1], 0.05], [P(b)[0] + 0.6, P(b)[1], 0.05]);
  const eid = ([a, b]: [string, string]) => `e-${a}-${b}`;
  // An arch across the path: posts either side of the track, a lintel on top.
  const arch = ([x, y]: V3) => [...box(x, y - 2.6, 0, 1.2, 1.2, 4.6), ...box(x, y + 1.4, 0, 1.2, 1.2, 4.6), ...box(x, y - 2.6, 4.6, 1.2, 5.2, 1.1)];
  // Everything a gate depends on, back to the start.
  const upstream = (id: string): Set<string> => {
    const out = new Set<string>([id]);
    const walk = (k: string) => (byId[k]?.deps ?? []).forEach((p) => { out.add(p); walk(p); });
    walk(id);
    return out;
  };
  const traced = (ids: Set<string>) => Object.fromEntries(edges.map((e) => [eid(e), (e[0] === 'start' ? ids.has(e[1]) : ids.has(e[0]) && ids.has(e[1])) ? 1 : 0]));
  const none = Object.fromEntries(edges.map((e) => [eid(e), 0]));
  const sel = (id: string): State => ({ label: `G${byId[id].n}: ${byId[id].title}`, lit: [`arch-${id}`], draw: traced(upstream(id)), ms: 450 });
  const solids: (Part & { at: V3 })[] = [
    ...gates.map((g) => ({ id: `arch-${g.id}`, faces: arch(pos[g.id]), label: `G${g.n}: ${g.title}`, at: pos[g.id] })),
    ...ends.map((e) => ({ id: `end-${e.id}`, faces: box(pos[e.id][0], pos[e.id][1] - 2, 0, 4, 4, 3), label: e.title, at: pos[e.id] })),
    { id: 'start', faces: disc(START[0], START[1], 0, 1.6, 0.6), label: 'Today', at: START },
  ].sort((a, b) => a.at[0] + a.at[1] - (b.at[0] + b.at[1]));
  const order = [...gates].sort((a, b) => a.n - b.n);
  return {
    name: 'gates',
    size: 'L',
    readout: {},
  focus: 'arch-g1',
    caption: 'After today nothing has a date: each gate waits on the ones before it.',
    status: { claim: 'reference', label: 'Editorial synthesis, not an official sequence' },
    title: 'What has to be proven: nine gates on two tracks',
    desc: `A path leaves the start and splits into two tracks through nine arches, one per gate, rejoining at two plinths, ${ends.map((e) => e.title).join(' and ')}. Selecting a gate lights its arch and draws the path of gates it depends on back to the start. Playing it walks through the gates in order.`,
    parts: [
      { id: 'paths', faces: [{ k: 'line', d: edges.map(seg).join('') }] },
      ...edges.map((e) => ({ id: eid(e), faces: [{ k: 'draw' as const, d: seg(e) }] })),
      ...solids.map(({ at: _at, ...p }) => p),
    ],
    bounds: [...Object.values(pos).flatMap((p) => corners(p[0], p[1] - 3, 0, 4, 6, 7)), ...corners(START[0] - 2, START[1] - 2, 0, 4, 4, 1)],
    rest: { label: 'Nine gates to readiness and full capacity', draw: none },
    preview: { label: 'Hover an arch for its gate', draw: none },
    play: order.map((g) => ({ ...sel(g.id), ms: 340 })),
    named: Object.fromEntries(gates.map((g) => [g.id, sel(g.id)])),
  };
}
