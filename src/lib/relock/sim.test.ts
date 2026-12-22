// node --test src/lib/relock/sim.test.ts (npm run test:game)
// The rules, and three simulated players. The difficulty was tuned with these players: if their win
// rates and times hold, a change to the sim has not changed how the game plays.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSim, seeded, awake, open, unsafe, type Cell } from './sim.ts';
import { TUNE, layoutFor } from './tune.ts';

const DT = 1 / 60;
const fresh = (tall = true, seed = 1) => { const sim = createSim({ layout: layoutFor(tall), random: seeded(seed) }); for (let i = 0; i < 120; i++) sim.step(DT); return sim; };

test('the boards: 75 locks on a phone, 90 on a wider screen, plus the stray block', () => {
  for (const [tall, n] of [[true, 75], [false, 90]] as const) {
    const sim = fresh(tall);
    assert.equal(sim.cells.length, n / 3);
    for (const c of sim.cells) if (!c.core) c.state = 1;
    sim.startLine(sim.core); sim.endLine(); // nothing to replace: no advance from an empty drag
    assert.equal(sim.stage, 0);
  }
});

test('a drag replaces locks once released', () => {
  const sim = fresh();
  const a = sim.core.near[0], b = a.near.find((c) => unsafe(c) && c !== sim.core) as Cell;
  assert.equal(sim.startLine(sim.core), true);
  sim.extend(a); sim.extend(b);
  assert.equal(a.state, 0, 'nothing changes until release');
  assert.equal(sim.spare(), TUNE.cap[0] - 2);
  sim.extend(a); // sliding back undoes the last step
  assert.equal(sim.line?.cells.length, 2);
  sim.extend(b); sim.endLine();
  assert.equal(sim.started, true);
  assert.deepEqual([a.pend, b.pend, b.state], [true, true, 0], 'a released line is pressed lock by lock, and a lock is old until pressed');
  assert.equal(sim.startLine(b), true, 'the next line can start from one still waiting');
  sim.snapLine();
  for (let i = 0; i < 90; i++) sim.step(DT);
  assert.deepEqual([a.state, b.state, a.hard, b.pend], [1, 1, false, false]);
  assert.equal(sim.spare(), TUNE.cap[0], 'the next drag is as long as the last: nothing to wait for');
});

test('pressing an old lock beside a safe one starts from the safe one; one far from any is refused', () => {
  const sim = fresh();
  const beside = sim.core.near[0];
  assert.equal(sim.startLine(beside), true);
  assert.deepEqual(sim.line?.cells, [sim.core, beside]);
  sim.snapLine();
  const far = sim.cells.find((c) => !c.near.includes(sim.core) && !c.core) as Cell;
  assert.equal(sim.startLine(far), false);
  assert.ok(sim.events.some((e) => e.e === 'refuse'));
});

test('a drag has a longest length, and four or more in one drag come out hardened', () => {
  const sim = fresh();
  sim.startLine(sim.core);
  const path: Cell[] = [sim.core];
  for (let i = 0; i < 12; i++) { const c = path[path.length - 1].near.find((n) => unsafe(n) && !path.includes(n)); if (!c) break; sim.extend(c); if (sim.line?.cells.includes(c)) path.push(c); else break; }
  assert.equal(path.length - 1, TUNE.cap[0], 'no more locks than one drag can take');
  sim.endLine();
  for (let i = 0; i < 240; i++) sim.step(DT);
  assert.ok(path.slice(1).every((c) => c.state === 1 && c.hard));
});

// The three players of the prototype's tools/bot.mjs. think: pause between drags (s). cell: time per
// lock while dragging (s). len: longest drag it plans. ai: how long before it notices a squad (s).
// care: how often it goes for locks an atom is aiming at.
const PLAYERS = {
  clumsy: { think: [1.1, 2.2], cell: 0.3, len: 3, ai: [2.2, 4.5], care: 0.25 },
  typical: { think: [0.6, 1.3], cell: 0.2, len: 5, ai: [1.2, 3], care: 0.55 },
  practised: { think: [0.3, 0.6], cell: 0.12, len: 8, ai: [0.6, 1.4], care: 0.9 },
};
type Player = (typeof PLAYERS)[keyof typeof PLAYERS];

function play(K: Player, tall: boolean, seed: number) {
  const random = seeded(seed), rnd = (a: number, b: number) => a + random() * (b - a);
  const G = createSim({ layout: layoutFor(tall), random: seeded(seed * 7919 + 1) });
  let wait = rnd(1.5, 3), path: Cell[] | null = null, pt = 0;
  const notice = new Map<Cell, number>();
  let breaks = 0, worst = 0;
  while (G.mode === 'play' && G.T < 300) { // (a run that never ends counts as lost)
    G.step(DT);
    for (const e of G.events) if (e.e === 'break') breaks++;
    G.events.length = 0; worst = Math.max(worst, G.brokenCount());
    if (G.mode !== 'play') continue;
    if (path) { // mid-drag
      if (!G.line) { path = null; wait = rnd(K.think[0], K.think[1]); continue; }
      if ((pt -= DT) <= 0) { pt = K.cell; const c = path.shift(); if (c) G.extend(c); else { G.endLine(); path = null; wait = rnd(K.think[0], K.think[1]); } }
      continue;
    }
    if ((wait -= DT) > 0) continue;
    const hit = G.cells.filter((c) => c.squad); // squads first, once noticed
    for (const c of hit) if (!notice.has(c)) notice.set(c, G.T + rnd(K.ai[0], K.ai[1]));
    for (const c of [...notice.keys()]) if (!c.squad) notice.delete(c);
    const hot = hit.find((c) => (notice.get(c) as number) <= G.T);
    if (hot && G.startLine(hot)) { G.endLine(); wait = rnd(K.think[0], K.think[1]) * 0.6; continue; }
    const from = G.cells.filter((c) => (c.state === 1 || c.pend) && awake(c) && c.near.some((q) => open(q) && awake(q)));
    const aimed = new Set<Cell>();
    if (random() < K.care) for (const m of G.atoms) for (const c of [m.a, m.b]) if (c && c.state !== 1) aimed.add(c);
    const L = Math.min(K.len, TUNE.cap[G.stage]);
    if (!from.length) continue;
    let best: { q: Cell[]; score: number } | null = null; // the best of 30 random drags
    for (let t = 0; t < 30; t++) {
      let c = from[(random() * from.length) | 0];
      const q = [c];
      while (q.length <= L) {
        const next = c.near.filter((z) => open(z) && awake(z) && !q.includes(z));
        if (!next.length) break;
        const keyed = next.map((z) => ({ z, k: (aimed.has(z) ? 1 : 0) + random() * 0.5 })).sort((a, b) => b.k - a.k);
        c = keyed[0].z; q.push(c);
      }
      const score = q.length + 3 * q.filter((z) => aimed.has(z)).length;
      if (!best || score > best.score) best = { q, score };
    }
    if (best && best.q.length > 1 && G.startLine(best.q[0])) { path = best.q.slice(1); pt = K.cell; }
  }
  return { won: G.mode === 'won', clock: G.clock, breaks, worst };
}

const RUNS = 100;
export const batchOf = (name: keyof typeof PLAYERS, tall: boolean) => batch(PLAYERS[name], tall);
function batch(K: Player, tall: boolean) {
  const r = Array.from({ length: RUNS }, (_, i) => play(K, tall, i + 1));
  const won = r.filter((x) => x.won).map((x) => x.clock).sort((a, b) => a - b);
  return { wins: won.length / RUNS, median: won[Math.floor(won.length / 2)] ?? 0, longest: Math.max(...r.map((x) => x.clock)), breaks: r.reduce((n, x) => n + x.breaks, 0) / RUNS, worst: r.reduce((n, x) => n + x.worst, 0) / RUNS };
}

// What the players did when this was tuned, over 100 runs, and the bands around it. There is no clock:
// a run is lost when eight locks are broken at once, and the typical player gets to seven or eight.
const WANT = {
  phone: { clumsy: { wins: [0.1, 0.4], median: 112 }, typical: { wins: [0.27, 0.57], median: 56 }, practised: { wins: [0.68, 0.94], median: 33 } },
  desktop: { clumsy: { wins: [0, 0.15], median: 145 }, typical: { wins: [0.17, 0.46], median: 66 }, practised: { wins: [0.54, 0.82], median: 37 } },
};
for (const [screen, tall] of [['phone', true], ['desktop', false]] as const) for (const name of ['clumsy', 'typical', 'practised'] as const) {
  test(`the ${name} player on a ${screen}`, () => {
    const got = batch(PLAYERS[name], tall), want = WANT[screen][name];
    const say = `${name} on ${screen}: wins ${Math.round(got.wins * 100)}%, median ${got.median.toFixed(0)} s, ${got.breaks.toFixed(0)} locks broken a run, ${got.worst.toFixed(1)} at once at the worst`;
    assert.ok(got.wins >= want.wins[0] && got.wins <= want.wins[1], say);
    assert.ok(Math.abs(got.median - want.median) <= (got.wins < 0.1 ? 40 : 8), say); // (a median of a handful of wins moves a lot)
    console.log(say);
  });
}
