// Q-Day: the rules, with no DOM. The sim owns the board, the new locks (called towers in the
// code) and the threats; what it has to say to the drawing and the sound goes out as events
// (`sim.events`, drained by the caller each frame). Randomness is passed in, so a seeded run repeats.
import { TUNE, spot as spotOn, apart as apartOn, type Kind, type Tool, type Layout } from './tune.ts';

export type Slab = { k: number; ox: number; oy: number; w: number; d: number; t: number; lone: Tower | null; core: boolean };
export type Tower = {
  k: number; x: number; y: number; n: number; slab: Slab;
  /** 0 old, 1 new, 2 broken. */
  state: 0 | 1 | 2;
  type: Kind | null; hard: boolean;
  cd: number; riders: Foe[]; crack: number; born: number;
  /** One of the two that float apart, and their way to the dock. */
  lone: boolean; docked: boolean; dockAt: number;
  /** Per lane: the distance left at the lane's nearest point, and how far that point is. */
  at: { d: number; far: number }[];
};
export type Foe = {
  kind: 'atom' | 'cube'; hp: number; max: number;
  /** Distance left to the glyph, and the lane (an atom is on both until pinned). */
  d: number; lane: number; pin: boolean;
  v: number; slow: number; slowNow: number;
  bites: number; drop: number; t: number; ph: number; hurt: number;
  /** A cube: the soft lock it is heading for, the one it is drilling, its place in the squad. */
  prey: Tower | null; ride: Tower | null; side: number; i: number;
  dead: boolean;
};
export type Shot = { t: number; from: [number, number, number]; e: Foe; L: number; dmg: number; old: boolean };
export type Mode = 'play' | 'storm' | 'won' | 'lost';
export type Refusal = 'first' | 'newOnly' | 'isNew' | 'isHard' | 'poor';
export type Ev =
  | { e: 'place'; t: Tower; kind: Kind }
  | { e: 'harden' | 'scatter' | 'shot' | 'bite' | 'break' | 'doomed' | 'dock'; t: Tower }
  | { e: 'stamp' | 'pulse'; t: Tower; r: number }
  | { e: 'refuse'; t: Tower | null; tool: Tool; why: Refusal; need: number }
  | { e: 'miss' | 'pin' | 'stopped' | 'ray'; x: number; y: number }
  | { e: 'pop'; x: number; y: number; z: number; quiet: boolean }
  | { e: 'hurt'; kind: Foe['kind'] }
  | { e: 'layer'; k: number }
  | { e: 'atom' | 'squad' | 'block' | 'qday' | 'won' | 'lost' };

const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const inOut = (t: number) => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2; };

/** A lock can be used once its platform has slid in. */
export const awake = (t: Tower) => t.slab.t > 0.8;
/** A lock's reach, pace and damage as it stands. */
export const statOf = (t: Tower) => {
  const b = TUNE[t.state === 1 && t.type ? t.type : 'old'], h = t.hard;
  return { range: b.range + (h ? TUNE.hard.range : 0), every: b.every * (h ? TUNE.hard.speed : 1), dmg: b.dmg * (h ? TUNE.hard.dmg : 1), slow: h ? TUNE.hard.slow : b.slow };
};
/** What a tool costs on a lock: a broken one costs more to replace. */
export const priceOf = (tool: Tool) => TUNE.cost[tool];

export type Sim = ReturnType<typeof createSim>;

export function createSim({ layout: LAY, random }: { layout: Layout; random: () => number }) {
  const rnd = (a = 1, b?: number) => (b === undefined ? random() * a : a + random() * (b - a));
  const pickOf = <T>(a: T[]): T => a[Math.floor(random() * a.length)];
  const spot = (L: number, d: number) => spotOn(LAY, L, d);
  const apart = (d: number) => apartOn(LAY, d);
  const jobs: { t: number; fn: () => void }[] = [];
  const G = {
    layout: LAY,
    mode: 'play' as Mode, how: '' as '' | 'won' | 'old' | 'core',
    T: 0, clock: 0, started: false, stage: -1, idle: 0, end: 0, storm: 0,
    /** Old or broken locks left when the quantum computer landed. */
    left: 0,
    slabs: [] as Slab[], towers: [] as Tower[], foes: [] as Foe[], shots: [] as Shot[],
    blocks: TUNE.start, hp: TUNE.health, beatT: TUNE.beat, waveT: 2.2, n: 0,
    tool: 'sig' as Tool,
    events: [] as Ev[],
    step, use, setTool, canUpgrade, sealed, oldLeft, both, spot, apart,
  };
  const emit = (ev: Ev) => { G.events.push(ev); };
  const later = (t: number, fn: () => void) => { jobs.push({ t: G.T + t, fn }); };
  const live = () => G.mode === 'play' || G.mode === 'storm';

  // ---- The board ------------------------------------------------------------------------------------
  function mk(k: number, x: number, y: number, n: number, slab: Slab): Tower {
    const t: Tower = { k, x, y, n, slab, type: null, state: 0, hard: false, cd: rnd(0.6), riders: [], crack: 0, born: -9, lone: false, docked: false, dockAt: 0, at: [] };
    t.at = [0, 1].map((L) => {
      let best = { d: 0, far: 1e9 };
      for (let d = 0; d < LAY.lanes[L].len; d += 0.1) { const p = spot(L, d), f = Math.hypot(p[0] - x, p[1] - y); if (f < best.far - 0.001) best = { d, far: f }; }
      return best;
    });
    G.towers.push(t);
    return t;
  }
  function addSlab(k: number) {
    const [ox, oy] = LAY.org[k], s: Slab = { k, ox, oy, w: LAY.nx, d: LAY.ny, t: 0, lone: null, core: false };
    G.stage = k; G.slabs.unshift(s);
    LAY.spots.forEach((q, i) => mk(k, ox + q[0], oy + q[1], i, s));
    if (k === 2) { // the two that would be left behind, on a layer of their own
      const [x, y] = LAY.stray.at, z: Slab = { k, ox: x - 1, oy: y - 0.5, w: 2, d: 1, t: -0.4, lone: null, core: false };
      for (const i of [0, 1]) { const c = mk(k, x - 0.5 + i, y, 5 + i, z); c.lone = true; z.lone ??= c; }
      G.slabs.push(z);
    }
    G.towers.sort((a, b) => a.x + a.y - b.x - b.y);
  }
  addSlab(0);
  G.slabs.push({ k: 0, core: true, lone: null, ox: LAY.core[0] - 0.5, oy: LAY.core[1] - 0.5, w: 1, d: 1, t: 0 });

  // ---- The player's one action ----------------------------------------------------------------------
  function oldLeft() { return G.towers.filter((t) => t.state !== 1).length; }
  function canUpgrade() { return G.towers.some((t) => t.state === 1); }
  const running = (t: Tower) => t.state !== 2 && awake(t) && !t.riders.length;
  /** Pick a tool. Harden waits for the first new lock. */
  function setTool(k: Tool): boolean {
    if (k === 'hard' && !canUpgrade()) { emit({ e: 'refuse', t: null, tool: k, why: 'first', need: 0 }); return false; }
    G.tool = k;
    return true;
  }
  /** Use the tool in hand on a lock. Cubes come off first, whatever the tool. */
  function use(t: Tower | null): boolean {
    if (!t || !awake(t) || !live() || (G.mode === 'storm' && G.left)) return false;
    G.idle = 0;
    if (t.riders.length) { shoo(t); return true; }
    const tool = G.tool, price = priceOf(tool);
    const no = (why: Refusal, need = 0) => { emit({ e: 'refuse', t, tool, why, need }); return false; };
    if (tool === 'hard') {
      if (t.state !== 1) return no('newOnly');
      if (t.hard) return no('isHard');
    } else if (t.state === 1) return no(t.hard ? 'isHard' : 'isNew');
    if (G.blocks < price) return no('poor', Math.ceil(price - G.blocks));
    G.blocks -= price;
    if (tool === 'hard') { t.hard = true; emit({ e: 'harden', t }); }
    else {
      t.type = tool; t.state = 1; t.hard = false; t.crack = 0; t.cd = 0.35; t.born = G.T;
      G.started = true;
      if (t.lone) { const pair = G.towers.filter((q) => q.slab === t.slab); if (pair.every((q) => q.state === 1 && !q.docked && !q.dockAt)) for (const q of pair) q.dockAt = G.T + 0.3; }
      emit({ e: 'place', t, kind: tool });
    }
    return true;
  }
  function shoo(t: Tower) {
    const n = t.riders.length;
    for (const e of t.riders) { e.hp = 0; kill(e, true); }
    t.riders = []; t.crack = 0;
    emit({ e: 'scatter', t });
    return n;
  }
  function breakTower(t: Tower) {
    t.state = 2; t.type = null; t.hard = false; t.crack = 0;
    for (const e of t.riders) { e.ride = null; e.d = t.at[e.lane].d; }
    t.riders = [];
    emit({ e: 'break', t });
  }

  // ---- Threats ----------------------------------------------------------------------------------------
  // An atom walks both lanes at once, so half the shots at it find nothing, until a hash tree pins it to
  // one. The next ring sets it free again. Cubes take the lane that is less defended.
  function both(e: Foe) { return e.kind === 'atom' && !e.pin && apart(e.d); }
  function add(kind: Foe['kind'], o: Partial<Foe> & { back?: number }): Foe {
    const big = G.mode === 'storm', p = big ? 1 : clamp(G.clock / TUNE.qday);
    const hp = mix(TUNE.hp[kind][0], TUNE.hp[kind][1], p) * (big ? TUNE.storm.hp : 1) * (1 - TUNE.mercy.hp * (1 - G.hp / TUNE.health));
    const { back = 0, ...rest } = o;
    const e: Foe = { kind, hp, max: hp, d: LAY.enter[G.stage] + back, lane: (random() * 2) | 0, pin: false, v: 1, slow: 1, slowNow: 1, bites: 1, drop: 1, t: 0, ph: rnd(Math.PI * 2), hurt: 0, prey: null, ride: null, side: 1, i: 0, dead: false, ...rest };
    G.foes.push(e);
    return e;
  }
  function spawnAtom() { add('atom', { v: TUNE.speed.atom * rnd(0.94, 1.06) }); emit({ e: 'atom' }); }
  const guard = (L: number) => G.towers.reduce((n, t) => n + (running(t) && t.at[L].far < statOf(t).range ? statOf(t).dmg / statOf(t).every : 0), 0);
  function spawnSquad(n: number) {
    const a = guard(0), b = guard(1), weak = a === b ? (random() * 2) | 0 : +(b < a), lane = random() < 0.75 ? weak : 1 - weak;
    const soft = G.towers.filter((t) => t.state === 1 && !t.hard && !t.lone && t.at[lane].far < 1.6 && awake(t) && !G.foes.some((e) => e.prey === t));
    const prey = soft.length && random() < 0.62 ? pickOf(soft) : null, side = random() < 0.5 ? -1 : 1;
    for (let i = 0; i < n; i++) add('cube', { lane, prey, v: TUNE.speed.cube, back: i * 0.34, side, i });
    emit({ e: 'squad' });
  }
  /** Every layer is in and every lock on them is hardened: nothing reaches the glyph now. */
  function sealed() { return G.stage === 2 && G.towers.every((t) => t.state === 1 && t.hard); }
  function hit(e: Foe, L: number, dmg: number, sure = false) {
    if (e.hp <= 0) return;
    if (both(e)) { if (!sure && random() < 0.5) { const p = spot(L, e.d); emit({ e: 'miss', x: p[0], y: p[1] }); return; } }
    else if (e.kind === 'atom' && apart(e.d) && e.lane !== L) return;
    e.hp -= dmg; e.hurt = 1;
    if (e.hp <= 0) kill(e);
  }
  function kill(e: Foe, quiet = false) {
    const p = e.ride ? [e.ride.x, e.ride.y] : spot(e.lane, e.d);
    e.dead = true;
    G.blocks += TUNE.pay[e.kind];
    if (e.kind === 'atom') emit({ e: 'stopped', x: p[0], y: p[1] });
    else emit({ e: 'pop', x: p[0], y: p[1], z: e.ride ? 0.9 : 0.3, quiet });
  }

  /** What can lock t see? Riders sit on the lock they are drilling. */
  function seen(t: Tower, r: number, cubesOnly = false): [Foe, number][] {
    const out: [Foe, number][] = [];
    for (const e of G.foes) {
      if (e.dead || e.drop > 0 || (cubesOnly && e.kind !== 'cube')) continue;
      if (e.ride) { if (Math.hypot(e.ride.x - t.x, e.ride.y - t.y) < r) out.push([e, e.lane]); continue; }
      for (const L of both(e) ? [0, 1] : [e.lane]) { const p = spot(L, e.d); if (Math.hypot(p[0] - t.x, p[1] - t.y) < r) out.push([e, L]); }
    }
    return out.sort((a, b) => a[0].d - b[0].d);
  }
  function stepTower(t: Tower, dt: number) {
    if (t.riders.length) {
      t.crack += dt / Math.max(2.2, TUNE.drill - (t.riders.length - 1) * 0.6);
      if (t.crack >= 1) breakTower(t);
      return;
    }
    if (!running(t)) return;
    const s = statOf(t);
    t.cd -= dt;
    if (t.type === 'tree') for (const [e, L] of seen(t, s.range)) {
      e.slowNow = Math.min(e.slowNow, s.slow);
      if (e.kind === 'atom' && !e.pin && apart(e.d)) { e.pin = true; e.lane = L; const p = spot(L, e.d); emit({ e: 'pin', x: p[0], y: p[1] }); }
    }
    if (t.cd > 0) return;
    const see = seen(t, s.range, t.state === 0);
    if (!see.length) return;
    t.cd = s.every;
    if (t.type === 'press') {
      emit({ e: 'shot', t });
      later(0.13, () => { if (!running(t)) return; for (const [e, L] of seen(t, s.range)) hit(e, L, s.dmg, true); emit({ e: 'stamp', t, r: s.range }); });
    } else if (t.type === 'tree') { for (const [e, L] of see) hit(e, L, s.dmg, true); emit({ e: 'pulse', t, r: s.range }); }
    else { const [e, L] = see[0]; G.shots.push({ t: 0, from: [t.x, t.y, t.state ? 1 : 0.55], e, L, dmg: s.dmg, old: !t.state }); emit({ e: 'shot', t }); }
  }
  function stepFoe(e: Foe, dt: number) {
    e.t += dt; e.hurt = Math.max(0, e.hurt - dt * 4);
    if (e.drop > 0) { e.drop -= dt / 0.75; return; }
    if (e.ride) return;
    const was = e.d;
    e.slow = mix(e.slow, e.slowNow, 1 - Math.exp(-dt * 10));
    e.d -= e.v * e.slow * (G.mode === 'storm' ? TUNE.rush : 1) * dt;
    if (e.kind === 'atom') {
      for (const s of LAY.split) if (was > s && e.d <= s) e.pin = false;
      if (e.bites) for (const t of G.towers) if (t.state === 0 && awake(t)) for (const L of e.pin ? [e.lane] : [0, 1]) {
        const a = t.at[L];
        if (a.far > 1.3 || !(was > a.d && e.d <= a.d) || !e.bites) continue;
        if (!e.pin && random() < 0.5) continue;
        e.bites--; breakTower(t);
      }
    } else if (e.prey && e.d <= e.prey.at[e.lane].d) {
      const t = e.prey;
      e.prey = null;
      if (t.state === 1 && !t.hard) { e.ride = t; if (!t.riders.length) emit({ e: 'bite', t }); t.riders.push(e); t.riders = t.riders.filter((q) => !q.dead); }
    }
    if (e.d <= TUNE.ray && sealed()) { const p = spot(e.lane, e.d); emit({ e: 'ray', x: p[0], y: p[1] }); kill(e, true); return; }
    if (e.d <= 0.3) {
      e.dead = true;
      G.hp = Math.max(0, G.hp - TUNE.hurt[e.kind]);
      emit({ e: 'hurt', kind: e.kind });
      if (G.hp <= 0) lose('core');
    }
  }
  function wave() {
    const p = clamp(G.clock / TUNE.qday), n = G.n++;
    const atom = n < 7 ? [0, 0, 1, 0, 1, 0, 1][n] : random() < 0.5; // the opening is the lesson
    if (atom) spawnAtom(); else spawnSquad(n < 1 ? 2 : Math.round(mix(TUNE.squad[0], TUNE.squad[1], p) + rnd(-0.5, 0.7)));
    G.waveT = mix(TUNE.every[0], TUNE.every[1], p) * rnd(0.88, 1.12) * (1 + TUNE.mercy.gap * (1 - G.hp / TUNE.health));
  }
  function qday() {
    G.left = oldLeft(); G.mode = 'storm'; G.storm = 0;
    emit({ e: 'qday' });
    if (G.left) { // what was not replaced breaks, lock by lock, and the run is lost
      let i = 0;
      for (const t of G.towers) if (t.state !== 1) later(0.2 + 0.12 * i++, () => { emit({ e: 'doomed', t }); if (t.state === 0) breakTower(t); });
      later(0.7 + 0.12 * i, () => lose('old'));
      return;
    }
    for (let i = 0; i < TUNE.storm.atoms; i++) later(0.3 + i * TUNE.storm.gap.atom, () => { if (G.mode === 'storm') spawnAtom(); });
    for (let i = 0; i < TUNE.storm.squads; i++) later(0.6 + i * TUNE.storm.gap.squad, () => { if (G.mode === 'storm') spawnSquad(5); });
  }
  function win() {
    G.mode = 'won'; G.how = 'won'; G.end = 0;
    for (const t of G.towers) t.riders = [];
    G.foes = []; G.shots = [];
    emit({ e: 'won' });
  }
  function lose(how: 'old' | 'core') {
    if (G.mode === 'lost') return;
    G.mode = 'lost'; G.how = how; G.end = 0; G.left = oldLeft();
    G.foes = []; G.shots = [];
    for (const t of G.towers) { t.riders = []; t.crack = 0; }
    emit({ e: 'lost' });
  }

  function step(dt: number) {
    G.T += dt;
    const T = G.T;
    for (const s of G.slabs) s.t += dt;
    for (let i = jobs.length; i--;) if (jobs[i] && jobs[i].t <= T) jobs.splice(i, 1)[0].fn();
    if (live() && G.started) {
      if ((G.beatT -= dt) <= 0) { G.beatT += TUNE.beat; G.blocks++; emit({ e: 'block' }); }
      if (G.mode === 'play') {
        G.clock += dt;
        if (G.stage < 2 && G.clock >= TUNE.stageAt[G.stage + 1]) { addSlab(G.stage + 1); emit({ e: 'layer', k: G.stage }); G.waveT = Math.max(G.waveT, 2.4); }
        if ((G.waveT -= dt) <= 0) wave();
        if (G.clock >= TUNE.qday) qday();
      } else if (!G.left) { G.storm += dt; if ((G.storm > 5 && !G.foes.length) || G.storm > TUNE.storm.max) win(); }
    }
    if (live()) {
      if (!G.started) G.idle += dt;
      for (const e of G.foes) e.slowNow = 1;
      for (const t of G.towers) stepTower(t, dt);
      for (const e of G.foes) if (!e.dead && live()) stepFoe(e, dt);
      for (const s of G.shots) { s.t += dt / 0.16; if (s.t >= 1) hit(s.e, s.L, s.dmg); }
      G.shots = G.shots.filter((s) => s.t < 1 && !s.e.dead);
      G.foes = G.foes.filter((e) => !e.dead);
      for (const t of G.towers) t.riders = t.riders.filter((e) => !e.dead);
    }
    for (const t of G.towers) {
      if (t.riders.length === 0 && t.crack > 0) t.crack = Math.max(0, t.crack - dt * 0.5);
    }
    for (const s of G.slabs) if (s.lone && s.lone.dockAt && T > s.lone.dockAt) { // the floating layer slides over and docks
      const q = inOut((T - s.lone.dockAt) / 0.9), a = LAY.stray.at, b = LAY.stray.dock;
      const mx = mix(a[0], b[0], q) - s.w / 2 - s.ox, my = mix(a[1], b[1], q) - s.d / 2 - s.oy, pair = G.towers.filter((t) => t.slab === s);
      s.ox += mx; s.oy += my;
      for (const t of pair) { t.x += mx; t.y += my; if (q >= 1) { t.dockAt = 0; t.docked = true; } }
      if (q >= 1) emit({ e: 'dock', t: s.lone });
    }
    if (!live()) G.end += dt;
  }
  return G;
}
