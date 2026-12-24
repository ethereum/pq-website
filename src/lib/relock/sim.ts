// Relock: the rules, with no DOM. The sim owns the board, the drag line, and the threats;
// what it has to say to the drawing and the sound goes out as events (`sim.events`, drained by the
// caller each frame). Randomness is passed in, so a seeded run repeats.
import { TUNE, type Layout } from './tune.ts';

export type Slab = { k: number; ox: number; oy: number; w: number; d: number; t: number; lone?: Cell };
export type Cell = {
  k: number; x: number; y: number; n: number;
  /** 0 old, 1 safe, 2 broken. */
  state: 0 | 1 | 2;
  hard: boolean; core: boolean; lone: boolean;
  /** In a released line, waiting its turn to be pressed. Still what it was until then. */
  pend: boolean;
  near: Cell[]; slab: Slab;
  squad: Squad | null; crack: number; fixed: boolean; firm: boolean;
  dock: number; y0: number; docking: number; docked: boolean;
};
export type Atom = { a: Cell; b: Cell | null; t: number; dur: number };
export type Squad = { n: number; x: number; y: number; c: Cell | null; st: 'fly' | 'drill'; t: number; ux: number; uy: number; dead: boolean };
export type Line = { cells: Cell[] };
/** A released line being pressed: its whole path, the locks to replace in order, and how far it has got. */
export type Job = { path: Cell[]; cells: Cell[]; i: number; batch: boolean };
export type Mode = 'play' | 'won' | 'lost';
export type Ev =
  | { e: 'start' | 'undo' | 'step' | 'refuse' | 'break' | 'dock'; c: Cell; n?: number }
  | { e: 'press'; c: Cell; i: number; was: number }
  | { e: 'batch'; c: Cell; n: number; big: boolean }
  | { e: 'land'; c: Cell; other: Cell | null; bounced: boolean }
  | { e: 'atom'; a: Atom }
  | { e: 'squad' | 'bite' | 'scatter'; s: Squad }
  | { e: 'layer'; k: number }
  | { e: 'snap' | 'won' | 'lost' };

const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const inOut = (t: number) => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2; };
/** The gap between threats at pressure q: it shortens by the same share for each step of pressure, so the
 *  storm at full pressure is far from the trickle at none. */
const gap = (g: number[], q: number) => g[0] * (g[1] / g[0]) ** q;
const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);

export const unsafe = (c: Cell) => c.state !== 1;
/** Still to be dealt with: not safe, and not already in a released line. */
export const open = (c: Cell) => c.state !== 1 && !c.pend;
/** Safe, or about to be: a line can start here and pass over it freely. */
const held = (c: Cell) => c.state === 1 || c.pend;
/** A lock can be used once its platform has slid in. */
export const awake = (c: Cell) => c.slab.t > 0.7 + c.n * 0.02;

export type Sim = ReturnType<typeof createSim>;

export function createSim({ layout: LAY, random }: { layout: Layout; random: () => number }) {
  const rnd = (a = 1, b?: number) => (b === undefined ? random() * a : a + random() * (b - a));
  const pickOf = <T>(a: T[]): T => a[Math.floor(random() * a.length)];
  const jobs: { t: number; fn: () => void }[] = [];
  const G = {
    layout: LAY,
    mode: 'play' as Mode, how: '' as '' | 'won' | 'broken',
    T: 0, clock: 0, started: false, stage: -1,
    slabs: [] as Slab[], cells: [] as Cell[], core: null as unknown as Cell, lone: null as Cell | null,
    line: null as Line | null, work: [] as Job[], workT: 0, atoms: [] as Atom[], squads: [] as Squad[],
    atomT: TUNE.first, squadT: 1e9, heat: 0.5, idle: 0, end: 0,
    events: [] as Ev[],
  };
  const emit = (e: Ev) => { G.events.push(e); };
  const later = (t: number, fn: () => void) => { jobs.push({ t: G.T + t, fn }); };

  function mk(k: number, x: number, y: number, n: number, slab: Slab): Cell {
    const c: Cell = { k, x, y, n, state: 0, hard: false, core: false, lone: false, pend: false, near: [], slab, squad: null, crack: 0, fixed: false, firm: false, dock: 0, y0: y, docking: 0, docked: false };
    G.cells.push(c);
    return c;
  }
  function linked(a: Cell, b: Cell) {
    const dx = Math.abs(a.x - b.x), dy = Math.abs(a.y - b.y);
    if (a.lone || b.lone) return a.k === b.k && Math.hypot(dx, dy) < 2.25;
    return a.k === b.k ? Math.max(dx, dy) < 1.1 : Math.hypot(dx, dy) < 2.05;
  }
  function addSlab(k: number) {
    const [ox, oy] = LAY.org[k];
    G.stage = k;
    const slab: Slab = { k, ox, oy, w: LAY.nx, d: LAY.ny, t: 0 };
    G.slabs.push(slab);
    let n = 0;
    for (let gy = 0; gy < LAY.ny; gy++) for (let gx = 0; gx < LAY.nx; gx++) {
      const c = mk(k, ox + gx + 0.5, oy + gy + 0.5, n++, slab);
      if (k === 0 && gx === LAY.core[0] && gy === LAY.core[1]) { c.core = true; c.state = 1; c.hard = true; G.core = c; }
    }
    if (k === 2) { // the one that would be left behind
      const x = ox + (LAY.nx % 2 ? LAY.nx / 2 : LAY.nx / 2 - 0.5), y = LAY.tall ? oy - 1.45 : oy + LAY.ny + 1.45;
      const own: Slab = { k, ox: x - 0.5, oy: y - 0.5, w: 1, d: 1, t: -0.4 };
      const c = mk(k, x, y, n + 6, own);
      c.lone = true; c.dock = LAY.tall ? oy - 0.55 : oy + LAY.ny + 0.55;
      own.lone = c; G.lone = c; G.slabs.push(own);
    }
    for (const a of G.cells) a.near = G.cells.filter((b) => b !== a && linked(a, b));
  }

  /** Threats scale with how far you have got and how well it is going (heat), not with the clock,
   *  so a slow first run is not punished twice and a quick player still gets a fight. */
  const pressure = () => (G.heat * clamp(TUNE.lead + (1 - TUNE.lead) * (G.stage + G.cells.filter((c) => c.k === G.stage && c.state === 1).length / (LAY.nx * LAY.ny)) / 3));
  const brokenCount = () => G.cells.reduce((n, c) => n + (c.state === 2 ? 1 : 0), 0);
  const lineCost = () => (G.line ? G.line.cells.reduce((n, c) => n + (open(c) ? 1 : 0), 0) : 0);
  /** How many more locks the drag in hand can take. */
  const spare = () => TUNE.cap[G.stage] - lineCost();

  function shoo(c: Cell) { c.fixed = true; scatter(c.squad); c.squad = null; c.crack = 0; }
  function startLine(c: Cell | null): boolean {
    if (G.mode !== 'play' || !c || !awake(c)) return false;
    G.idle = 0;
    if (held(c)) { G.line = { cells: [c] }; if (c.squad) shoo(c); emit({ e: 'start', c }); return true; }
    const from = c.near.filter((n) => held(n) && awake(n)).sort((a, b) => dist(a, c) - dist(b, c))[0];
    if (!from) { emit({ e: 'refuse', c }); return false; }
    G.line = { cells: [from] };
    emit({ e: 'start', c: from });
    extend(c);
    return true;
  }
  function add(c: Cell): boolean {
    if (!G.line) return false;
    if (open(c) && spare() < 1) { emit({ e: 'refuse', c }); return false; }
    G.line.cells.push(c);
    if (c.squad) shoo(c);
    emit({ e: 'step', c, n: lineCost() });
    return true;
  }
  function extend(c: Cell | null) {
    const L = G.line; if (!L || !c || !awake(c)) return;
    const a = L.cells, last = a[a.length - 1];
    if (c === last) return;
    if (c === a[a.length - 2]) { emit({ e: 'undo', c: a.pop() as Cell }); return; }
    if (a.includes(c)) return;
    if (!last.near.includes(c)) { // a fast drag skipped one lock: fill it in
      const via = last.near.filter((m) => m.near.includes(c) && !a.includes(m) && awake(m))
        .sort((p, q) => dist(p, last) + dist(p, c) - (dist(q, last) + dist(q, c)))[0];
      if (!via || !add(via)) return;
    }
    add(c);
  }
  /** Letting go hands the line over to be pressed, lock by lock (`TUNE.press` each). Nothing waits on
   *  that: another line can be drawn at once, from these locks too. But a lock is only safe once pressed. */
  function endLine() {
    const L = G.line; G.line = null; if (!L) return;
    const all = L.cells, conv = all.filter(open), fix = all.filter((c) => c.fixed);
    if (!conv.length && !fix.length) return;
    G.started = true;
    G.heat = clamp(G.heat + conv.length * TUNE.heatUp);
    // A lock a squad was knocked off is hardened on the spot.
    for (const c of fix) { c.fixed = false; c.crack = 0; if (c.state === 1) { c.hard = true; emit({ e: 'press', c, i: 0, was: 1 }); } else c.firm = true; }
    if (!conv.length) return;
    for (const c of conv) c.pend = true;
    if (!G.work.length) G.workT = 0;
    G.work.push({ path: all, cells: conv, i: 0, batch: conv.length >= TUNE.batch });
  }
  /** Press the next lock of the line at the head of the queue. Returns what that lock was (2: broken). */
  function pressNext(): number {
    const job = G.work[0]; let was = 0;
    while (job.i < job.cells.length && !job.cells[job.i].pend) job.i++; // one that broke while it waited is passed over
    const c = job.cells[job.i];
    if (c) {
      was = c.state;
      c.state = 1; c.pend = false; c.crack = 0;
      if (job.batch || c.firm) c.hard = true;
      c.firm = false;
      if (c.hard && c.squad) { scatter(c.squad); c.squad = null; }
      emit({ e: 'press', c, i: job.i, was });
      if (c.lone) later(0.35, () => { c.docking = G.T; });
      job.i++;
    }
    if (job.i < job.cells.length) return was;
    G.work.shift();
    const done = job.cells.filter((q) => q.state === 1), last = done[done.length - 1] ?? job.path[job.path.length - 1];
    emit({ e: 'batch', c: last, n: job.cells.length, big: job.batch });
    if (job.batch) for (const s of [...G.squads]) if (s.c && job.cells.some((q) => Math.hypot(q.x - s.x, q.y - s.y) < 1.7)) {
      if (s.c.squad === s) { s.c.squad = null; s.c.crack = 0; }
      scatter(s);
    }
    if (G.cells.every((q) => q.state === 1)) later(0.65, advance);
    return was;
  }
  function snapLine() {
    const L = G.line; if (!L) return; G.line = null;
    for (const c of L.cells) c.fixed = false;
    emit({ e: 'snap' });
  }
  function advance() {
    if (G.mode !== 'play' || !G.cells.every((c) => c.state === 1)) return;
    if (G.stage < 2) {
      addSlab(G.stage + 1);
      emit({ e: 'layer', k: G.stage });
      G.atomT = Math.max(G.atomT, 2.8);
      G.squadT = G.stage === 1 ? 3 : Math.min(G.squadT, 2.5);
    } else win();
  }

  function breakCell(c: Cell) {
    if (c.state === 2 || c.core) return;
    if (G.line && G.line.cells.includes(c)) snapLine();
    // A released line snaps where a lock in it breaks: what was already pressed stays, the rest is let go.
    const job = c.pend ? G.work.find((j) => j.cells.includes(c)) : undefined;
    if (job) { for (const q of job.cells) q.pend = false; G.work.splice(G.work.indexOf(job), 1); emit({ e: 'snap' }); }
    c.state = 2; c.hard = false; c.pend = false; c.firm = false; c.crack = 0; c.squad = null;
    G.heat = clamp(G.heat - TUNE.heatDown);
    emit({ e: 'break', c });
    if (G.mode === 'play' && brokenCount() >= TUNE.broken) lose();
  }

  /** Quantum: one atom, two places at once. It only settles on landing. */
  function spawnAtom() {
    const live = G.cells.filter((c) => awake(c) && !c.core);
    const old = live.filter((c) => c.state === 0);
    const pool = old.length ? old : live;
    if (!pool.length) return;
    // As the heat rises, atoms go for the locks in a released line: the ones about to be made safe.
    const due = old.filter((c) => c.pend);
    const a = due.length && random() < TUNE.hunt * G.heat ? pickOf(due) : pickOf(pool);
    const near = pool.filter((c) => c !== a && dist(c, a) < 3.3 && dist(c, a) > 1.2);
    const b = near.length ? pickOf(near) : pool.length > 1 ? pickOf(pool.filter((c) => c !== a)) : null;
    const atom: Atom = { a, b, t: 0, dur: mix(TUNE.atomFall[0], TUNE.atomFall[1], pressure()) };
    G.atoms.push(atom);
    emit({ e: 'atom', a: atom });
  }
  function landAtom(m: Atom) {
    const c = m.b && random() < 0.5 ? m.b : m.a, other = c === m.a ? m.b : m.a;
    const bounced = c.state === 1;
    emit({ e: 'land', c, other, bounced });
    if (c.state === 0) breakCell(c);
  }

  /** AI: squads probe the surface. They do not care how new the maths is, only whether the work was checked. */
  function squadTarget(from?: Cell): Cell | null {
    const ok = G.cells.filter((c) => awake(c) && !c.core && c.state !== 2 && !c.squad && !G.squads.some((s) => s.c === c));
    const soft = ok.filter((c) => !c.hard);
    if (from) { const n = from.near.filter((c) => soft.includes(c)); return n.length ? pickOf(n) : null; }
    const done = soft.filter((c) => c.state === 1);
    if (done.length && random() < 0.7) return pickOf(done);
    return soft.length ? pickOf(soft) : ok.length ? pickOf(ok) : null;
  }
  function spawnSquad(n: number) {
    const c = squadTarget();
    if (!c) return;
    const dir = pickOf([[1, 0], [0, 1], [-1, 0], [0, -1]]), far = 13;
    const s: Squad = { n, x: c.x + dir[0] * far, y: c.y + dir[1] * far, c, st: 'fly', t: 0, ux: -dir[0], uy: -dir[1], dead: false };
    G.squads.push(s);
    emit({ e: 'squad', s });
  }
  function scatter(s: Squad | null) {
    if (!s || s.dead) return;
    s.dead = true;
    emit({ e: 'scatter', s });
  }
  function stepSquad(s: Squad, dt: number) {
    s.t += dt;
    if (s.dead) return;
    if (s.st === 'fly') {
      if (!s.c || s.c.state === 2 || (s.c.squad && s.c.squad !== s)) { s.c = squadTarget(); if (!s.c) { s.dead = true; return; } }
      const dx = s.c.x - s.x, dy = s.c.y - s.y, d = Math.hypot(dx, dy), v = 5.2 * dt;
      if (d > 0.01) { s.ux = dx / d; s.uy = dy / d; }
      if (d <= v) {
        s.x = s.c.x; s.y = s.c.y;
        if (s.c.hard || (G.line && G.line.cells.includes(s.c))) { scatter(s); return; }
        s.st = 'drill'; s.t = 0; s.c.squad = s;
        emit({ e: 'bite', s });
      } else { s.x += s.ux * v; s.y += s.uy * v; }
    } else if (s.c) {
      s.c.crack += dt / (TUNE.drill - (s.n - 3) * 0.45);
      if (s.c.crack >= 1) {
        const c = s.c; breakCell(c);
        const n = squadTarget(c);
        if (!n) { s.dead = true; return; }
        s.c = n; s.st = 'fly'; s.n = Math.min(6, s.n + 1); // it learns
      }
    }
  }

  function win() {
    G.mode = 'won'; G.how = 'won'; G.end = 0; G.atoms = []; G.line = null; G.work = [];
    for (const s of [...G.squads]) scatter(s);
    G.squads = [];
    emit({ e: 'won' });
  }
  /** The one way to lose: too many locks broken at once. There is no clock. */
  function lose() {
    G.mode = 'lost'; G.how = 'broken'; G.end = 0;
    snapLine(); G.atoms = []; G.squads = []; G.work = [];
    for (const c of G.cells) { c.squad = null; c.crack = 0; c.pend = false; }
    emit({ e: 'lost' });
  }

  function step(dt: number) {
    G.T += dt; const T = G.T;
    for (const s of G.slabs) s.t += dt;
    for (let i = jobs.length; i--;) if (jobs[i].t <= T) jobs.splice(i, 1)[0].fn();
    if (G.mode === 'play') {
      const q = pressure(), down = brokenCount(), ease = 1 + TUNE.mercy * down + (down >= TUNE.broken - 2 ? 1.5 : 0);
      if (G.started) { G.clock += dt; G.heat = Math.max(Math.min(G.heat, TUNE.calm), G.heat - TUNE.cool * dt); }
      if (!G.line) G.idle += dt;
      if (G.work.length && (G.workT -= dt) <= 0) G.workT += TUNE.press[G.stage] * (pressNext() === 2 ? TUNE.mend : 1);
      if (G.started) {
        if ((G.atomT -= dt) <= 0) { spawnAtom(); G.atomT = gap(TUNE.atomEvery, q) * rnd(0.85, 1.15) * ease; }
        if (G.stage > 0 && (G.squadT -= dt) <= 0) { spawnSquad(3 + Math.floor(q * 3.2)); G.squadT = gap(TUNE.squadEvery, q) * rnd(0.85, 1.15) * ease; }
      }
    }
    if (G.mode === 'play') {
      for (const m of G.atoms) { m.t += dt / m.dur; if (m.t >= 1) landAtom(m); }
      G.atoms = G.atoms.filter((m) => m.t < 1);
      for (const s of G.squads) stepSquad(s, dt);
      G.squads = G.squads.filter((s) => !s.dead);
    }
    for (const c of G.cells) if (c.docking) {
      const t = (T - c.docking) / 0.9;
      c.y = mix(c.y0, c.dock, inOut(t)); c.slab.oy = c.y - 0.5;
      if (t >= 1) { c.docking = 0; c.docked = true; emit({ e: 'dock', c }); }
    }
    if (G.mode === 'won' || G.mode === 'lost') G.end += dt;
  }

  addSlab(0);
  return Object.assign(G, { step, startLine, extend, endLine, snapLine, pressure, brokenCount, lineCost, spare, cap: () => TUNE.cap[G.stage] });
}

/** A seeded random function (mulberry32), for runs that repeat. */
export function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
