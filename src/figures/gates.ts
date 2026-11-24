// /roadmap/, "What has to be proven" (round 7 redraw): a plan on the floor. Rails leave one station,
// split into tracks, and rejoin at two platforms, Readiness and Full capacity. Each gate is a gantry over
// the rails; dependencies are rail branches on the floor, never lines in the air. Built from gates.json
// and ends.json at build time. Selecting a gate (here or in the graph below) lights its gantry and draws
// its dependency rails back to the start, one segment at a time. Named states are the gate ids.
// The gate data has no kinds (specification, implementation, proof, decision), so every gantry has one
// shape; the PR asks whether to add kinds.
import { box, line, type Face, type V3 } from '../lib/iso';
import { gantry } from '../lib/iso-objects';
import { type Figure, type Part, type State } from './types';

export type GateIn = { id: string; n: number; title: string; track: string; deps: string[] };
export type EndIn = { id: string; title: string; deps: string[] };

const COL = 4; // x between dependency columns
const GAUGE = 0.6;
const LANE: Record<string, number> = { consensus: 0, data: 4, shared: 7, accounts: 7 };

export function gatesFigure(gates: GateIn[], ends: EndIn[]): Figure {
  const byId = Object.fromEntries(gates.map((g) => [g.id, g]));
  const depth: Record<string, number> = {};
  const d = (id: string): number => (depth[id] ??= byId[id].deps.length ? 1 + Math.max(...byId[id].deps.map(d)) : 0);
  gates.forEach((g) => d(g.id));
  // Where each gate stands on the plan: x by depth, y by track; two gates in one slot sit either side.
  const pos: Record<string, [number, number]> = {};
  const slots: Record<string, string[]> = {};
  gates.forEach((g) => (slots[`${depth[g.id]}:${LANE[g.track]}`] ??= []).push(g.id));
  Object.values(slots).forEach((ids) => ids.forEach((id, k) => {
    pos[id] = [COL * (depth[id] + 1), LANE[byId[id].track] + (k - (ids.length - 1) / 2) * 3];
  }));
  ends.forEach((e) => {
    const deps = e.deps.map((p) => pos[p]);
    pos[e.id] = [COL * (Math.max(...e.deps.map((p) => depth[p])) + 2), deps.reduce((a, p) => a + p[1], 0) / deps.length];
  });
  const START: [number, number] = [0, (LANE.consensus + LANE.accounts) / 2];
  const P = (id: string) => (id === 'start' ? START : pos[id]);
  const isEnd = (id: string) => ends.some((e) => e.id === id);
  const edges: [string, string][] = [
    ...gates.filter((g) => !g.deps.length).map((g) => ['start', g.id] as [string, string]),
    ...gates.flatMap((g) => g.deps.map((p) => [p, g.id] as [string, string])),
    ...ends.flatMap((e) => e.deps.map((p) => [p, e.id] as [string, string])),
  ];
  // Each edge runs along x, turns along y, and runs along x into its gate: the turn sits just after
  // the gate it leaves, or just before a platform, so branches stay apart.
  const route = ([a, b]: [string, string]): V3[] => {
    const [ax, ay] = P(a), [bx, by] = P(b);
    const xm = isEnd(b) ? bx - 1.6 : ax + 1.6;
    return ([[ax, ay], [xm, ay], [xm, by], [bx, by]] as [number, number][]).map(([x, y]) => [x, y, 0] as V3);
  };
  // Two rails, GAUGE apart, along a route.
  const railsOn = (pts: V3[]) => [-1, 1].map((s) => {
    let d = '';
    for (let i = 0; i + 1 < pts.length; i++) {
      const [p, q] = [pts[i], pts[i + 1]];
      if (p[0] === q[0] && p[1] === q[1]) continue;
      const alongX = p[1] === q[1];
      const o: V3 = alongX ? [0, (s * GAUGE) / 2, 0] : [(s * GAUGE) / 2, 0, 0];
      d += line([p[0] + o[0], p[1] + o[1], 0], [q[0] + o[0], q[1] + o[1], 0]);
    }
    return d;
  }).join('');
  const eid = ([a, b]: [string, string]) => `e-${a}-${b}`;
  // Everything a gate depends on, back to the start, as edges in the order they draw: nearest first.
  const back = (id: string): string[] => {
    const out: string[] = [];
    const queue = [id];
    const seen = new Set<string>();
    while (queue.length) {
      const k = queue.shift()!;
      if (seen.has(k)) continue;
      seen.add(k);
      const deps = byId[k]?.deps ?? [];
      (deps.length ? deps : ['start']).forEach((p) => { out.push(eid([p, k])); if (p !== 'start') queue.push(p); });
    }
    return out;
  };
  const none = Object.fromEntries(edges.map((e) => [eid(e), 0]));
  const sel = (id: string): State => {
    const seq = back(id);
    return { label: `G${byId[id].n}: ${byId[id].title}`, lit: [`arch-${id}`], draw: { ...none, ...Object.fromEntries(seq.map((e) => [e, 1])) }, drawSeq: seq, ms: 300 };
  };
  const solids: (Part & { at: [number, number] })[] = [
    ...gates.map((g) => ({ id: `arch-${g.id}`, faces: gantry(pos[g.id][0] - 0.12, pos[g.id][1], 1.4, 1.6, 0.24), label: `G${g.n}: ${g.title}`, at: pos[g.id] })),
    ...ends.map((e) => ({ id: `end-${e.id}`, faces: box(pos[e.id][0], pos[e.id][1] - 1.2, 0, 2, 2.4, 0.5), label: e.title, at: pos[e.id] })),
    { id: 'start', faces: box(-1.8, START[1] - 1, 0, 1.6, 2, 0.5), label: 'Today: the station', at: START },
  ].sort((a, b) => a.at[0] + a.at[1] - (b.at[0] + b.at[1]));
  const order = [...gates].sort((a, b) => a.n - b.n);
  return {
    name: 'gates',
    size: 'L',
    unit: 1,
    readout: {},
    focus: 'arch-g1',
    title: 'What has to be proven: nine gates on two tracks',
    desc: `A plan is drawn on the floor. Rails leave one station and split into tracks that pass through nine gantries, one per gate. They rejoin at two platforms: ${ends.map((e) => e.title).join(' and ')}. Each dependency is a rail branch on the floor. Selecting a gate lights its gantry. It then draws the rails back to the station through every gate it depends on, one segment at a time. Playing it walks through the gates in order.`,
    parts: [
      { id: 'rails', faces: [{ k: 'detail', cls: 'rail', d: edges.map((e) => railsOn(route(e))).join('') } as Face] },
      ...edges.map((e): Part => ({ id: eid(e), faces: [{ k: 'draw', d: railsOn(route(e)) }] })),
      ...solids.map(({ at: _at, ...p }) => p),
    ],
    rest: { label: 'Nine gates to readiness and full capacity', draw: none },
    play: order.map((g) => sel(g.id)),
    named: Object.fromEntries(gates.map((g) => [g.id, sel(g.id)])),
  };
}
