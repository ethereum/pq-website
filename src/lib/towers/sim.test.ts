// node --test src/lib/towers/sim.test.ts (npm run test:game)
// The rules, and three simulated players. The difficulty was tuned with these players: if their win
// rates hold, a change to the sim has not changed how the game plays.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSim, awake, priceOf, type Tower } from './sim.ts';
import { TUNE, layoutFor, type Kind } from './tune.ts';
import { seeded } from '../relock/sim.ts';

const DT = 1 / 60;
const fresh = (tall = true, seed = 1) => { const sim = createSim({ layout: layoutFor(tall), random: seeded(seed) }); for (let i = 0; i < 60; i++) sim.step(DT); return sim; };
const run = (sim: ReturnType<typeof fresh>, s: number) => { for (let i = 0; i < s * 60; i++) sim.step(DT); };

test('the board: four locks on the first layer, fourteen in all', () => {
  for (const tall of [true, false]) {
    const sim = fresh(tall);
    assert.equal(sim.towers.length, 4);
    sim.use(sim.towers[0]);
    sim.hp = 1e6; // the run lasts long enough for all three platforms
    run(sim, TUNE.stageAt[2] + 2);
    assert.equal(sim.towers.length, 14);
    assert.equal(sim.towers.filter((t) => t.lone).length, 2);
  }
});

test('nothing starts until the first new lock', () => {
  const sim = fresh();
  run(sim, 10);
  assert.deepEqual([sim.clock, sim.foes.length, sim.blocks], [0, 0, TUNE.start]);
  assert.equal(sim.use(sim.towers[0]), true);
  assert.deepEqual([sim.started, sim.towers[0].state, sim.towers[0].type, sim.blocks], [true, 1, 'sig', TUNE.start - TUNE.cost.sig]);
});

test('harden waits for a new lock, and goes on new locks only', () => {
  const sim = fresh();
  assert.equal(sim.setTool('hard'), false);
  assert.equal(sim.tool, 'sig');
  sim.use(sim.towers[0]);
  assert.equal(sim.setTool('hard'), true);
  assert.equal(sim.use(sim.towers[1]), false, 'not on an old lock');
  assert.equal(sim.use(sim.towers[0]), true);
  assert.equal(sim.towers[0].hard, true);
  sim.blocks = 20;
  assert.equal(sim.use(sim.towers[0]), false, 'not twice');
  sim.setTool('press');
  assert.equal(sim.use(sim.towers[0]), false, 'a new lock is not swapped for another kind');
  assert.deepEqual(sim.events.filter((e) => e.e === 'refuse').map((e) => e.e === 'refuse' && e.why), ['first', 'newOnly', 'isHard', 'isHard']);
});

test('a lock is refused when it costs more than is in hand, and a broken one costs the same', () => {
  const sim = fresh();
  sim.blocks = 2.5;
  assert.equal(sim.use(sim.towers[0]), false);
  const ev = sim.events.find((e) => e.e === 'refuse');
  assert.ok(ev && ev.e === 'refuse' && ev.why === 'poor' && ev.need === 1);
  assert.equal(priceOf('sig'), TUNE.cost.sig);
  assert.equal(priceOf('hard'), TUNE.cost.hard);
});

test('with an old lock left when the quantum computer lands, the run is lost', () => {
  const sim = fresh();
  sim.use(sim.towers[0]);
  sim.hp = 1e6; // the glyph is not what ends this run
  while (sim.mode === 'play' || sim.mode === 'storm') sim.step(DT);
  assert.deepEqual([sim.mode, sim.how], ['lost', 'old']);
  assert.ok(sim.left > 0);
  assert.ok(sim.clock >= TUNE.qday && sim.clock < TUNE.qday + 0.1);
});

test('the glyph running out ends the run at once', () => {
  const sim = fresh();
  sim.use(sim.towers[0]);
  sim.blocks = -1e6; // nothing more is placed
  while (sim.mode === 'play') sim.step(DT);
  assert.equal(sim.mode === 'lost' && sim.how === 'core' ? sim.hp : -1, 0);
});

test('with every lock hardened, nothing reaches the glyph', () => {
  const sim = fresh();
  sim.use(sim.towers[0]);
  sim.hp = 1e6;
  run(sim, TUNE.stageAt[2] + 2);
  assert.equal(sim.sealed(), false);
  for (const t of sim.towers) { t.state = 1; t.type = 'sig'; t.hard = true; }
  sim.hp = TUNE.health;
  assert.equal(sim.sealed(), true);
  run(sim, TUNE.qday + TUNE.storm.max + 2);
  assert.equal(sim.mode, 'won');
  assert.equal(sim.hp, TUNE.health);
});

test('tapping a lock knocks the cubes off it, whatever the tool', () => {
  const sim = createSim({ layout: layoutFor(true), random: seeded(3) });
  let bitten: Tower | null = null;
  for (let i = 0; i < 90 * 60 && !bitten; i++) {
    sim.step(DT);
    if (sim.mode !== 'play') break;
    for (const t of sim.towers) if (awake(t) && t.state === 0 && sim.blocks >= priceOf('sig')) { sim.setTool('sig'); sim.use(t); }
    bitten = sim.towers.find((t) => t.riders.length > 0) ?? null;
  }
  assert.ok(bitten, 'a squad lands on a soft lock within a run');
  sim.setTool('hard');
  const blocks = sim.blocks;
  assert.equal(sim.use(bitten), true);
  assert.deepEqual([bitten.riders.length, bitten.hard, bitten.crack], [0, false, 0]);
  assert.ok(sim.blocks >= blocks, 'it is free');
});

// ---- The simulated players ------------------------------------------------------------------------
// think: the pause between actions (s). ai: how long before it notices cubes on a lock (s).
// plan: how often it picks a sensible mix and place, not a random one. hard: how keen it is to upgrade.
type Player = { think: [number, number]; ai: [number, number]; plan: number; hard: number };
const PLAYERS: Record<'clumsy' | 'typical' | 'practised', Player> = {
  clumsy: { think: [2.2, 4], ai: [2.5, 5], plan: 0.15, hard: 0.25 },
  typical: { think: [1.1, 2.2], ai: [1.2, 2.8], plan: 0.6, hard: 0.6 },
  practised: { think: [0.5, 1], ai: [0.5, 1.3], plan: 1, hard: 1 },
};

function play(K: Player, tall: boolean, seed: number) {
  const G = createSim({ layout: layoutFor(tall), random: seeded(seed) }), random = seeded(seed * 7919 + 13);
  const rnd = (a: number, b: number) => a + random() * (b - a);
  let wait = rnd(1, 2.5);
  const notice = new Map<Tower, number>();
  const act = (dt: number) => {
    const drilled = G.towers.filter((t) => t.riders.length); // cubes first, once noticed
    for (const t of drilled) if (!notice.has(t)) notice.set(t, G.T + rnd(...K.ai));
    for (const t of [...notice.keys()]) if (!t.riders.length) notice.delete(t);
    const hot = drilled.find((t) => (notice.get(t) ?? 1e9) <= G.T);
    if (hot) { G.use(hot); notice.delete(hot); wait = Math.max(wait, 0.3); return; }
    if ((wait -= dt) > 0) return;
    const old = G.towers.filter((t) => t.state !== 1 && awake(t)), soft = G.towers.filter((t) => t.state === 1 && !t.hard && awake(t));
    const count = (k: Kind) => G.towers.filter((t) => t.type === k).length;
    const kind: Kind = random() < K.plan
      ? count('tree') < count('sig') / 2.5 ? 'tree' : count('press') < count('sig') * 0.75 ? 'press' : 'sig'
      : (['sig', 'press', 'tree'] as const)[(random() * 3) | 0];
    if (old.length && !(soft.length > 4 && random() < 0.25 * K.hard && old.length < 3)) {
      if (random() < K.plan) old.sort((a, b) => a.k - b.k || (a.lone ? 1 : 0) - (b.lone ? 1 : 0)); else old.sort(() => random() - 0.5);
      if (G.blocks < priceOf(kind)) return; // saves up for it
      G.setTool(kind); G.use(old[0]); wait = rnd(...K.think);
      return;
    }
    if (soft.length && random() < K.hard && G.blocks >= TUNE.cost.hard + (G.stage < 2 ? 4 * K.plan : 0)) {
      G.setTool('hard'); soft.sort((a, b) => a.k - b.k); G.use(soft[0]);
    }
    wait = rnd(...K.think);
  };
  for (let i = 0; i < 200 * 60 && (G.mode === 'play' || G.mode === 'storm'); i++) { G.step(DT); act(DT); G.events.length = 0; }
  return { won: G.mode === 'won', how: G.how, hp: G.hp, clock: G.clock + G.storm, hard: G.towers.filter((t) => t.hard).length };
}

const RUNS = 100;
// What the prototype's players did over 100 runs: clumsy 55% to 65%, typical 90% to 98%, practised 93%
// to 100%. No run is longer than the clock and its longest storm from the first new lock to the result.
const WANT = { clumsy: [0.45, 0.75], typical: [0.87, 1], practised: [0.9, 1] } as const;
for (const [screen, tall] of [['phone', true], ['desktop', false]] as const) for (const name of ['clumsy', 'typical', 'practised'] as const) {
  test(`the ${name} player on a ${screen}`, () => {
    const r = Array.from({ length: RUNS }, (_, i) => play(PLAYERS[name], tall, i + 1));
    const won = r.filter((x) => x.won), wins = won.length / RUNS, longest = Math.max(...r.map((x) => x.clock));
    const mean = (a: typeof r, k: 'hp' | 'hard') => (a.length ? a.reduce((n, x) => n + x[k], 0) / a.length : 0);
    const say = `${name} on ${screen}: wins ${Math.round(wins * 100)}%, lost to an old lock ${r.filter((x) => x.how === 'old').length}, to the glyph ${r.filter((x) => x.how === 'core').length}, health left after a win ${mean(won, 'hp').toFixed(1)}, upgrades ${mean(r, 'hard').toFixed(1)}, longest run ${longest.toFixed(0)} s`;
    assert.ok(wins >= WANT[name][0] && wins <= WANT[name][1], say);
    assert.ok(longest <= TUNE.qday + TUNE.storm.max + 0.5, say);
    console.log(say);
  });
}
