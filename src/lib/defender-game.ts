// Quantum Defender, the game (opened from the arcade, src/pages/arcade.astro). A shooter in a
// <dialog> that covers the page, one run of a minute or two, with lives and no score.
//
// The floor is half a circle that runs off into the distance, drawn as the calendar's illustrations
// are (src/lib/defender-art.ts). Its middle is far away, under the quantum computer (a dilution
// refrigerator); its rim is near, across the foot of the screen, and on it stand four locks (ECDSA,
// BLS, KZG, Code), each at the foot of a lane to the middle. The Ethereum mark goes round the floor
// inside the locks, moved with the left and right arrow keys, and fires at the middle with space.
//   qubits   come out along the lanes, each in two lanes at once: plain in one and faint in the other,
//            changing over on its own beat. Only the plain one can be shot. One that reaches a lock
//            costs a life. They are the atom of the other two games, with its orbits round a ball.
//   agents   come part of the way, cross from lane to lane, and shoot at the mark.
//   locks    do nothing as they are. A lock is upgraded by the mark standing in its lane: a ring
//            closes round its foot for as long as the mark is there, and keeps what it has when the
//            mark leaves. Upgraded, it grows into a new drawing, takes the name of what replaced it,
//            and sends a beam up its lane that clears it.
// So stopping what comes down a lane is also what upgrades its lock, and the mark has to go from lane
// to lane. More comes, and faster, as the run goes on. With the fourth lock upgraded every beam is on
// at once and the floor is cleared.

import { UPGRADES, agent, fridge, lockOld } from './defender-art';
import { createSound } from './relock/sound';
import { gameTop } from './game-top';
import type { Face, FaceKind } from './iso';

interface Ring { x: number; y: number; t: number; round: boolean }
// Where there are five numbers, there is one for each stretch of the run (`wave` seconds each; the last goes on).
const V = {
  lanes: [-1.15, -0.39, 0.39, 1.15], lives: 5, // the lanes' angles (rad, 0 towards the reader)
  markR: 0.86, reach: 1.45, speed: 2, cooldown: 0.4, bullet: 1.5, // the mark: how far out it is, how far round it goes, its speed (rad/s), the wait between shots, their speed
  hitTh: 0.15, hitR: 0.05, // how near in angle (rad) and in distance a shot must be
  laneHalf: 0.22, upTime: 8, // how near a lane's angle the mark must be to be in it, and how long in it upgrades its lock (s)
  wave: 18, calm: 2.5, finale: 1.5, // a stretch's length (s), the wait before the first qubit, and how long the last beams are on
  qEvery: [1.8, 1.2, 0.85, 0.6, 0.45], qSpeed: [0.12, 0.13, 0.14, 0.15, 0.18], flip: 1.3, // qubits: the wait between two, their speed, how long one stays in a lane
  aEvery: [4, 3.2, 2.6, 2.2, 1.8], aMax: [2, 3, 4, 5, 6], aSpeed: 0.2, aTurn: 0.9, aStay: [0.8, 2.2], aFire: 2.6, shot: 0.55, // agents: the wait, how many at once, their speed out and across (rad/s), how long one stays in a lane, the wait between shots, a shot's speed
  beamEvery: 2.4, beam: 0.45, // an upgraded lock: the wait between beams and how long one is on
  press: { q: 0.15, a: 1, lanes: 0.8 }, // each upgrade: how much shorter the wait between qubits gets, how many more agents there may be, and how likely a new threat is to pick lanes still to be upgraded
};
const RING_MS = 520;
const TAU = Math.PI * 2;

let dialog: HTMLDialogElement | null = null;

/** Opens the game. True when its dialog opened: not when it is open already, or there is no canvas to draw on. */
export function openDefender(): boolean {
  if (dialog) return false;
  const el = document.createElement('dialog');
  dialog = el;
  el.className = 'qd';
  el.tabIndex = -1;
  el.setAttribute('aria-label', pqUi('defTitle'));
  // Sound: the other games' synth and their remembered on or off.
  const snd = createSound();
  // The row across the top, as every game has it: How to play, the theme, the sound and Close. The
  // lives are under it. A press on the row leaves the keys with the game.
  const { top, how: howBtn, close: closeBtn } = gameTop(snd);
  top.addEventListener('click', () => el.focus({ preventScroll: true }));
  const livesEl = document.createElement('p');
  livesEl.className = 'qd-lives font-mono text-mono-label';
  // "How to play": the keys, on a card of its own. The game waits while it is open.
  const help = document.createElement('dialog');
  help.className = 'rl-help qd-help';
  help.setAttribute('aria-labelledby', 'qd-help-title');
  const helpTitle = document.createElement('h2'), helpKeys = document.createElement('p'), goBtn = document.createElement('button');
  helpTitle.id = 'qd-help-title'; helpTitle.className = 'font-serif text-h3'; helpTitle.tabIndex = -1; helpTitle.textContent = pqUi('rlHow');
  helpKeys.className = 'text-small';
  goBtn.type = 'button'; goBtn.className = 'pq-btn accent';
  help.append(helpTitle, helpKeys, goBtn);
  const canvas = document.createElement('canvas');
  canvas.className = 'qd-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  const msg = document.createElement('div');
  msg.className = 'qd-msg';
  msg.setAttribute('aria-live', 'polite');
  const msgTitle = document.createElement('p'), msgSub = document.createElement('p');
  msgTitle.className = 'qd-msg-title font-serif text-h2';
  msgSub.className = 'qd-msg-sub font-mono text-mono-data';
  // For a reader who wins: the line under the headline (the other games' too), Play again and the way to the arcade.
  const msgTag = document.createElement('p'), msgCta = document.createElement('div');
  msgTag.className = 'qd-msg-tag font-body text-lead';
  msgTag.textContent = pqUi('defTagline');
  msgCta.className = 'qd-msg-cta';
  const againBtn = document.createElement('button'), arcadeLink = document.createElement('a');
  againBtn.type = 'button'; againBtn.className = 'pq-btn accent'; againBtn.textContent = pqUi('defPlayAgain');
  againBtn.addEventListener('click', () => { newGame(); el.focus({ preventScroll: true }); });
  arcadeLink.href = pqPath('/arcade/'); arcadeLink.className = 'pq-btn'; arcadeLink.textContent = pqUi('arcade');
  msgCta.append(againBtn, arcadeLink);
  msg.append(msgTitle, msgTag, msgCta, msgSub);
  el.append(canvas, msg, top, livesEl, help);
  document.body.append(el);
  const got = canvas.getContext('2d');
  if (!got) { el.remove(); dialog = null; return false; }
  const ctx: CanvasRenderingContext2D = got;

  // ---- Colors and drawings ------------------------------------------------------------------------
  let ink = '', second = '', bg = '', accent = '', red = '', hudFont = '', hudSpacing = '0px';
  let dpr = 1;
  const artSprites = new Map<string, { c: HTMLCanvasElement; ox: number; oy: number; w: number; h: number }>();
  const readColors = () => {
    const cs = getComputedStyle(el);
    ink = cs.color; bg = cs.backgroundColor;
    second = cs.getPropertyValue('--text-secondary').trim() || ink;
    accent = cs.getPropertyValue('--accent').trim() || ink;
    red = cs.getPropertyValue('--urg-act').trim() || accent;
    // (Not the `font` shorthand: it is empty where a face has tabular figures set, as the bar's has.)
    const hs = getComputedStyle(livesEl);
    hudFont = `${hs.fontWeight} ${hs.fontSize} ${hs.fontFamily}`; hudSpacing = hs.letterSpacing;
    textures.clear(); artSprites.clear();
  };
  const textures = new Map<boolean, CanvasPattern | string>();
  const texture = (g: CanvasRenderingContext2D, dots: boolean) => { let t = textures.get(dots); if (!t) { t = makeTexture(g, dots); textures.set(dots, t); } return t; };
  /** One of the two fills: a tile at the 4px pitch, the vertical hatch or the dot grid. */
  const makeTexture = (g: CanvasRenderingContext2D, dots: boolean): CanvasPattern | string => {
    const tile = document.createElement('canvas');
    tile.width = tile.height = Math.round(4 * dpr);
    const t = tile.getContext('2d');
    if (!t) return bg;
    t.scale(tile.width / 4, tile.width / 4);
    t.fillStyle = bg; t.fillRect(0, 0, 4, 4);
    if (dots) { t.fillStyle = second; t.beginPath(); t.arc(2, 2, 0.6, 0, TAU); t.fill(); }
    else { t.strokeStyle = second; t.lineWidth = 0.6; t.beginPath(); t.moveTo(0.5, 0); t.lineTo(0.5, 4); t.stroke(); }
    const p = g.createPattern(tile, 'repeat');
    if (!p) return bg;
    p.setTransform(new DOMMatrix([4 / tile.width, 0, 0, 4 / tile.width, 0, 0]));
    return p;
  };
  type Fill = 'bg' | 'hatch' | 'dots' | 'solid' | null;
  type Stroke = 'sil' | 'line' | 'detail' | 'dash' | 'heavy' | null;
  /** The calendar's rules, on a canvas: fill and stroke the current path. */
  const paint = (g: CanvasRenderingContext2D, fill: Fill, stroke: Stroke) => {
    if (fill) { g.fillStyle = fill === 'bg' ? bg : fill === 'solid' ? ink : texture(g, fill === 'dots'); g.fill(); }
    if (!stroke) return;
    g.setLineDash(stroke === 'dash' ? [2, 2] : []);
    g.strokeStyle = stroke === 'detail' || stroke === 'dash' ? second : ink;
    g.lineWidth = stroke === 'sil' ? 1.25 : stroke === 'heavy' ? 3.5 : stroke === 'line' ? 1 : 0.75;
    g.stroke();
    g.setLineDash([]);
  };

  // The drawings (src/lib/defender-art.ts) are path data from the isometric kit. Each is painted once
  // to a canvas of its own at the size it is wanted, by the calendar's rules, and stamped from there.
  type Poly = { pts: number[][]; closed: boolean };
  const polys = (d: string): Poly[] => d.split('M').filter(Boolean).map((part) => {
    const [head, rest = ''] = part.replace(/z/g, '').split('l');
    const nums = (t: string) => (t.match(/-?\d*\.?\d+/g) ?? []).map(Number);
    let [x, y] = nums(head);
    const pts = [[x, y]], r = nums(rest);
    for (let i = 0; i + 1 < r.length; i += 2) { x += r[i]; y += r[i + 1]; pts.push([x, y]); }
    return { pts, closed: /z\s*$/.test(part) };
  });
  const ART: Record<string, () => Face[]> = { fridge, lockOld, up0: UPGRADES[0], up1: UPGRADES[1], up2: UPGRADES[2], up3: UPGRADES[3], agent };
  const artFaces = new Map<string, { k: FaceKind; accent: boolean; polys: Poly[] }[]>();
  /** A drawing at `u` px to the kit's unit: its canvas, and where in it the middle of its foot is. */
  const art = (name: string, u: number, lit = false) => {
    const key = `${name}@${u}${lit ? '+' : ''}`;
    const had = artSprites.get(key);
    if (had) return had;
    let faces = artFaces.get(name);
    if (!faces) { faces = ART[name]().map((f) => ({ k: f.k, accent: f.cls === 'qd-accent', polys: polys(f.d) })); artFaces.set(name, faces); }
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const f of faces) for (const p of f.polys) for (const [x, y] of p.pts) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const pad = 3, w = (x1 - x0) * u + pad * 2, h = (y1 - y0) * u + pad * 2;
    const c = document.createElement('canvas');
    c.width = Math.ceil(w * dpr); c.height = Math.ceil(h * dpr);
    const g = c.getContext('2d');
    // (`lit`: its lines and solid parts in the accent, as a lock is while it is being upgraded.)
    const keep = ink;
    if (lit) ink = accent;
    if (g) {
      g.scale(dpr, dpr); g.lineJoin = 'round'; g.lineCap = 'round';
      for (const f of faces) {
        g.beginPath();
        for (const p of f.polys) {
          p.pts.forEach(([x, y], i) => { const X = (x - x0) * u + pad, Y = (y - y0) * u + pad; if (i) g.lineTo(X, Y); else g.moveTo(X, Y); });
          if (p.closed) g.closePath();
        }
        if (f.accent) { g.fillStyle = accent; g.fill(); }
        else if (f.k === 'top' || f.k === 'ring') paint(g, 'bg', 'line');
        else if (f.k === 'left') paint(g, 'hatch', 'line');
        else if (f.k === 'right') paint(g, 'dots', 'line');
        else if (f.k === 'solid') paint(g, 'solid', null);
        else paint(g, null, f.k === 'sil' ? 'sil' : f.k === 'shackle' ? 'heavy' : f.k === 'detail' ? 'detail' : f.k === 'dash' ? 'dash' : 'line');
      }
    }
    ink = keep;
    const made = { c, ox: -x0 * u + pad, oy: -y0 * u + pad, w, h };
    artSprites.set(key, made);
    return made;
  };
  /** Set a drawing down with the middle of its foot on (x, y), `s` times its size. */
  const place = (name: string, u: number, x: number, y: number, s = 1, lit = false) => { const a = art(name, u, lit); ctx.drawImage(a.c, x - a.ox * s, y - a.oy * s, a.w * s, a.h * s); };

  // ---- State ----------------------------------------------------------------------------------------
  // A point of the floor is an angle (0 towards the reader, a quarter turn either way to the back
  // corners) and a distance from the middle, 0 to 1.
  interface Foe { kind: 'qubit' | 'agent'; a: number; b: number; th: number; r: number; home: number; phase: number; fire: number; age: number; to: number; stay: number }
  interface Bolt { x: number; y: number; vx: number; vy: number; from: 'mark' | 'agent' }
  let CW = 0, CH = 0;
  let state: 'ready' | 'play' | 'over' | 'won' = 'ready';
  let since = 0; // seconds in this state
  let lives = V.lives, clock = 0, cool = 0, safe = 0;
  let mth = 0; // the mark's angle
  let finale = -1; // seconds of the last beams, from when the fourth lock is upgraded
  let foes: Foe[] = [], bolts: Bolt[] = [], rings: Ring[] = [];
  let parts: { x: number; y: number; vx: number; vy: number; t: number }[] = [];
  const fresh = () => V.lanes.map(() => ({ prog: 0, up: false, cool: 0, beam: 0, upAt: -1e9, hitAt: -1e9 }));
  let towers = fresh();
  let nextQ = 0, nextA = 0, bornAt = -1e9;
  let stars: { x: number; y: number; r: number; a: number; v: number }[] = [];
  const keys = new Set<string>();
  // A touch screen: a finger on the field moves the mark to it and fires for as long as it is down;
  // a tap starts a game. `aim` is where the finger is on the canvas, or null with none down.
  const touch = matchMedia('(pointer: coarse)').matches;
  let aim: number | null = null;
  const firing = () => keys.has('Space') || aim !== null;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const LOCK_NAMES = ['def4Ecdsa', 'def4Bls', 'def4Kzg', 'def4Code'] as const;
  const UP_NAMES = ['def5Sign', 'def5Xmss', 'def5Da', 'def5Proof'] as const;
  const upsN = () => towers.filter((t) => t.up).length;

  const hudText = () => { livesEl.textContent = pqUi('defLives', { n: lives }); };
  const say = (title: string, sub = '', won = false) => { msgTitle.textContent = title; msgSub.textContent = sub; msg.hidden = !title; msgTag.hidden = msgCta.hidden = !won; };
  const enter = (s: typeof state) => {
    state = s; since = 0;
    if (s === 'won') say(pqUi('def4LiveLine'), '', true);
    else if (s === 'ready') say(pqUi('defTitle'), `${pqUi(touch ? 'defStartTouch' : 'defStart')}\n${pqUi(touch ? 'defKeysTouch' : 'defKeys')}`);
    else if (s === 'over') say(pqUi('defOver'), pqUi(touch ? 'defAgainTouch' : 'defAgain'));
    else say('');
  };
  const end = (won: boolean) => { hudText(); enter(won ? 'won' : 'over'); if (won) snd.win(); else { snd.lose(); snd.buzz(90); } };

  // ---- The floor ------------------------------------------------------------------------------------
  // The middle of the half circle is far away, at the horizon under the quantum computer; its rim is
  // near, across the foot of the screen. A thing at distance r from the middle is drawn `s` times its
  // size, and is so much of the way down the floor. Every angle's line runs straight to the middle.
  const K5 = 1.4, S05 = 1 / (1 + K5), RIM5 = 1.07, NAME5 = 1.043; // (the names run round the floor at NAME5, between the locks and its edge)
  const T_RIM5 = (1 / (1 + K5 * (1 - RIM5)) - S05) / (1 - S05); // how far down the floor its edge is, past the locks
  let curve5 = 0.42; // how much of the floor's length the rim's curve takes: less on a tall, narrow screen, where the floor is long
  let cx = 0, w5 = 0, hy5 = 0, ny5 = 0, t5 = 10, f5 = 8; // the middle; half the rim's width, the horizon, the rim's nearest point, the units of the locks and of the quantum computer
  const p5 = (th: number, r: number): [number, number, number] => {
    const s = 1 / (1 + K5 * (1 - r)), t = (s - S05) / (1 - S05);
    return [cx + w5 * Math.sin(th) * t, hy5 + (ny5 - hy5) * t * (1 - curve5 * (1 - Math.cos(th))), s * (0.8 + 0.2 * Math.cos(th))];
  };
  const wpos = (th: number, r: number): [number, number] => [r * Math.sin(th), r * Math.cos(th)];
  const cu = () => t5 * 0.85; // the unit of the mark and of what comes at it
  /** Where on the screen a point of the floor is, `lift` px over it (as drawn at the rim). */
  const pt = (th: number, r: number, lift = 0): [number, number] => { const [x, y, s] = p5(th, r); return [x, y - lift * s]; };
  /** Which of its two lanes a qubit is in, and how near it is to changing over. */
  const laneOf = (o: Foe): [number, number] => { const u = (clock + o.phase) / V.flip; return [Math.floor(u) % 2 ? o.b : o.a, u % 1]; };
  const foeTh = (o: Foe) => (o.kind === 'qubit' ? V.lanes[laneOf(o)[0]] : o.th);
  const burst = (x: number, y: number, n: number) => {
    if (reduced) return;
    for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = 150 * (0.3 + Math.random() * 0.7); parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: performance.now() }); }
  };
  /** Is this one in lock i's lane, where its beam goes? */
  const inLane = (o: Foe, i: number) => {
    if (o.kind === 'qubit') return laneOf(o)[0] === i && o.r > 0.1;
    const [x, y] = wpos(o.th, o.r), s = Math.sin(V.lanes[i]), c = Math.cos(V.lanes[i]);
    return x * s + y * c > 0.08 && Math.abs(x * c - y * s) < 0.09;
  };
  const slay = (o: Foe) => {
    const [x, y] = pt(foeTh(o), o.r, (o.kind === 'qubit' ? 2.6 : 1.5) * cu());
    foes = foes.filter((p) => p !== o);
    rings.push({ x, y, t: performance.now(), round: o.kind === 'qubit' });
    burst(x, y, 8);
    if (o.kind === 'qubit') snd.bounce(); else snd.pop();
  };
  /** A lane for something new, other than `not`: mostly one whose lock is still to be upgraded, so that
   *  what comes goes where the mark is still needed. */
  const oneLane = (not: number) => {
    const all = V.lanes.map((_, i) => i).filter((i) => i !== not), open = all.filter((i) => !towers[i].up);
    const from = open.length && open.length < all.length && Math.random() < V.press.lanes ? open : all;
    return from[Math.floor(Math.random() * from.length)];
  };
  const twoLanes = (): [number, number] => { const a = oneLane(-1); return [a, oneLane(a)]; };
  /** The lane the mark is in, or -1 between two. */
  const markLane = () => V.lanes.findIndex((th) => Math.abs(mth - th) < V.laneHalf);

  // ---- The rules ------------------------------------------------------------------------------------
  const newGame = () => {
    lives = V.lives; safe = 0; clock = 0; cool = 0; mth = 0; finale = -1;
    foes = []; bolts = []; rings = []; parts = [];
    towers = fresh();
    nextQ = V.calm; nextA = V.aEvery[0]; bornAt = -1e9;
    hudText();
    enter('play');
    snd.wake(); snd.layer(0);
  };
  const lose = (x: number, y: number) => {
    if (safe > 0) return;
    rings.push({ x, y, t: performance.now(), round: false });
    lives--; safe = 1.2;
    snd.brk(); snd.buzz(35);
    hudText();
    if (lives <= 0) end(false);
  };
  const step = (dt: number) => {
    if (state !== 'over' && state !== 'won') {
      // The keys take the mark round the floor; a finger takes it to the angle the finger is at.
      const go = (keys.has('ArrowRight') ? 1 : 0) - (keys.has('ArrowLeft') ? 1 : 0);
      const to = aim === null ? null : Math.asin(Math.max(-1, Math.min(1, (aim - cx) / (p5(Math.PI / 2, V.markR)[0] - cx))));
      const by = to === null ? go * V.speed * dt : Math.max(-V.speed * 1.6 * dt, Math.min(V.speed * 1.6 * dt, to - mth));
      mth = Math.max(-V.reach, Math.min(V.reach, mth + by));
    }
    if (state !== 'play') return;
    const now = performance.now();
    clock += dt; cool -= dt; safe -= dt;
    const wave = Math.min(V.qEvery.length - 1, Math.floor(clock / V.wave)), [mx, my] = wpos(mth, V.markR);
    if (firing() && cool <= 0) { bolts.push({ x: mx * 0.94, y: my * 0.94, vx: (-mx / V.markR) * V.bullet, vy: (-my / V.markR) * V.bullet, from: 'mark' }); cool = V.cooldown; snd.shot(); }

    // The lock whose lane the mark is in is being upgraded, for as long as the mark is there.
    const at = markLane();
    if (at >= 0 && !towers[at].up && finale < 0) {
      const t = towers[at];
      t.prog += dt / V.upTime;
      if (t.prog >= 1) {
        const [x, y] = pt(V.lanes[at], 1, 2 * t5);
        t.prog = 1; t.up = true; t.upAt = now; t.cool = 0.4;
        rings.push({ x, y, t: now, round: true }); burst(x, y, 16);
        snd.batch(3); snd.buzz(12);
      }
    }
    // The end: with the fourth lock upgraded every beam is on at once, and the floor is cleared.
    if (finale < 0 && upsN() === towers.length) { finale = 0; for (const t of towers) t.beam = V.finale; }
    if (finale >= 0 && (finale += dt) >= V.finale) { foes = []; bolts = []; end(true); return; }

    // What the quantum computer sends: more, and faster, as the run goes on.
    if (finale < 0) {
      if ((nextQ -= dt) <= 0) {
        nextQ = V.qEvery[wave] * (1 - V.press.q * upsN());
        const [a, b] = twoLanes();
        foes.push({ kind: 'qubit', a, b, th: 0, r: 0.06, home: 0, phase: Math.random() * V.flip * 2, fire: 0, age: 0, to: 0, stay: 0 });
        bornAt = now;
        snd.atom();
      }
      if ((nextA -= dt) <= 0) {
        nextA = V.aEvery[wave] * (1 - V.press.q * upsN());
        if (foes.filter((o) => o.kind === 'agent').length < V.aMax[wave] + V.press.a * upsN()) {
          const to = oneLane(-1);
          foes.push({ kind: 'agent', a: 0, b: 0, th: V.lanes[to] * 0.5, r: 0.06, home: 0.45 + Math.random() * 0.3, phase: 0, fire: 1.4, age: 0, to, stay: 0.6 });
          snd.squad();
        }
      }
    }
    for (const o of [...foes]) {
      o.age += dt;
      if (o.kind === 'qubit') {
        // A qubit that reaches the rim is at the lock of the lane it is in: a life.
        o.r += V.qSpeed[wave] * dt;
        if (o.r < 0.93) continue;
        const i = laneOf(o)[0], [x, y] = pt(V.lanes[i], 1, 2 * t5);
        foes = foes.filter((p) => p !== o);
        if (safe <= 0) { towers[i].hitAt = now; lose(x, y); }
        continue;
      }
      // An agent comes out to its distance, and goes from lane to lane: across to one, a wait in it, then on to another.
      if (o.r < o.home) o.r += V.aSpeed * dt;
      const d = V.lanes[o.to] - o.th, by = V.aTurn * dt;
      if (Math.abs(d) > by) o.th += Math.sign(d) * by;
      else {
        o.th = V.lanes[o.to];
        if ((o.stay -= dt) <= 0) { o.to = oneLane(o.to); o.stay = V.aStay[0] + Math.random() * (V.aStay[1] - V.aStay[0]); }
      }
      // It shoots at where the mark is.
      if (o.r >= o.home * 0.7 && (o.fire -= dt) <= 0) {
        o.fire = V.aFire * (0.7 + Math.random() * 0.6);
        const [x, y] = wpos(o.th, o.r), far = Math.hypot(mx - x, my - y) || 1;
        bolts.push({ x, y, vx: ((mx - x) / far) * V.shot, vy: ((my - y) / far) * V.shot, from: 'agent' });
        snd.bite();
      }
    }
    if (state !== 'play') return;

    // The locks. One as it is today does nothing. An upgraded one sends a beam when something is in
    // its lane, which clears the lane for as long as it is on.
    towers.forEach((t, i) => {
      if (!t.up) return;
      const there = foes.filter((o) => inLane(o, i));
      t.cool -= dt;
      if (t.beam > 0) { t.beam -= dt; for (const o of there) slay(o); return; }
      if (t.cool > 0 || !there.length) return;
      t.beam = V.beam; t.cool = V.beamEvery;
      snd.stamp();
    });

    // Shots: the mark's goes all the way to the middle and stops at the first thing in line with it
    // (a qubit only in the lane it is in); an agent's stops at the mark.
    bolts = bolts.filter((b) => {
      b.x += b.vx * dt; b.y += b.vy * dt;
      const r = Math.hypot(b.x, b.y);
      if (b.from === 'agent') {
        if (Math.hypot(b.x - mx, b.y - my) < 0.06) { lose(...pt(mth, V.markR, 2.9 * cu())); return false; }
        return r < 1.15 && b.y > -0.05;
      }
      if (r < 0.04) return false;
      const bth = Math.atan2(b.x, b.y);
      for (const o of foes) {
        if (Math.abs(o.r - r) > V.hitR || Math.abs(foeTh(o) - bth) > V.hitTh) continue;
        slay(o);
        return false;
      }
      return true;
    });
  };

  // ---- Drawing --------------------------------------------------------------------------------------
  // The Ethereum mark as it is (256 x 417): six faces, each let through as much as the logo's is, so
  // that what is behind the mark shows through it.
  const GLYPH: [number[][], number][] = [
    [[[128, 6], [6, 212], [128, 156]], 0.3], [[[128, 6], [250, 212], [128, 156]], 0.55],
    [[[6, 212], [128, 156], [128, 284]], 0.5], [[[250, 212], [128, 156], [128, 284]], 0.8],
    [[[6, 238], [128, 310], [128, 411]], 0.3], [[[250, 238], [128, 310], [128, 411]], 0.55],
  ];
  /** The mark standing with its foot at (x, foot), `h` tall: the one the reader moves. */
  const glyph = (x: number, foot: number, h: number) => {
    const k = h / 417;
    ctx.fillStyle = ink; ctx.strokeStyle = ink; ctx.lineWidth = 1;
    for (const [pts, a] of GLYPH) {
      ctx.beginPath();
      pts.forEach(([u, v], i) => { const X = x + (u - 128) * k, Y = foot - (417 - v) * k; if (i) ctx.lineTo(X, Y); else ctx.moveTo(X, Y); });
      ctx.closePath();
      ctx.globalAlpha = a; ctx.fill();
      ctx.globalAlpha = 1; ctx.stroke();
    }
  };
  /** A qubit: the atom of the other two games (two crossed orbits, an electron on each, round the
   *  nucleus), with depth. The far half of each orbit is behind the nucleus and fainter, the near half
   *  in front of it, and an electron is larger the nearer it is. */
  const atom = (x: number, y: number, r: number, spin: number, alpha: number) => {
    if (alpha <= 0) return;
    const orbits = [0.9, -0.9].map((tilt, i) => ({ tilt, a: spin * (i ? -1 : 1) + i * 2 }));
    const half = (o: { tilt: number; a: number }, near: boolean) => {
      ctx.save(); ctx.rotate(o.tilt);
      ctx.globalAlpha = alpha * (near ? 1 : 0.45); ctx.lineWidth = Math.max(0.75, r * (near ? 0.1 : 0.06));
      ctx.beginPath(); ctx.ellipse(0, 0, r, r * 0.42, 0, near ? 0 : Math.PI, near ? Math.PI : TAU); ctx.stroke();
      const depth = Math.sin(o.a);
      if (depth > 0 === near) { ctx.beginPath(); ctx.arc(Math.cos(o.a) * r, depth * r * 0.42, r * (0.15 + 0.06 * depth), 0, TAU); ctx.fill(); }
      ctx.restore();
    };
    ctx.save(); ctx.translate(x, y); ctx.strokeStyle = ink; ctx.fillStyle = ink; ctx.lineCap = 'butt';
    for (const o of orbits) half(o, false);
    // The nucleus: a ball, lit from the top left.
    ctx.globalAlpha = alpha;
    ctx.beginPath(); ctx.arc(0, 0, r * 0.3, 0, TAU); ctx.fill();
    ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(-r * 0.1, -r * 0.11, r * 0.09, 0, TAU); ctx.fill();
    ctx.fillStyle = ink;
    for (const o of orbits) half(o, true);
    ctx.restore();
  };
  const drawParts = (now: number) => {
    // The bits a hit throws: they slow, and fade.
    ctx.fillStyle = ink;
    parts = parts.filter((p) => {
      const v = (now - p.t) / 650;
      if (v >= 1) return false;
      const d = (1 - (1 - v) ** 2) * 0.65;
      ctx.globalAlpha = 0.9 * (1 - v);
      ctx.fillRect(p.x + p.vx * d - 1.2, p.y + p.vy * d - 1.2, 2.4, 2.4);
      return true;
    });
    ctx.globalAlpha = 1;
  };
  const drawRings = (now: number) => {
    // What an impact leaves: a ring for a qubit, a square for the rest, as in the hero.
    ctx.strokeStyle = accent; ctx.lineWidth = 1;
    rings = rings.filter((r) => {
      const v = (now - r.t) / RING_MS;
      if (v >= 1) return false;
      const size = 2 + 13 * (1 - (1 - v) ** 3);
      ctx.globalAlpha = 0.8 * (1 - v);
      ctx.beginPath();
      if (r.round) ctx.arc(r.x, r.y, size, 0, TAU); else ctx.rect(r.x - size * 0.8, r.y - size * 0.8, size * 1.6, size * 1.6);
      ctx.stroke();
      return true;
    });
    ctx.globalAlpha = 1;
  };

  const draw = (now: number) => {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, CW, CH);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    const live = state !== 'ready', c = cu(), T = 12, Q = Math.PI / 2;
    const bob = (phase: number) => (reduced ? 0 : Math.sin(now / 300 + phase) * 2.5);
    // The stars, all round the floor: only the floor itself is filled, over them.
    ctx.fillStyle = second;
    for (const s of stars) { ctx.globalAlpha = s.a * 0.8; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, TAU); ctx.fill(); }
    ctx.globalAlpha = 1;

    // The floor: from the middle out to the rim. The rim's edge is dotted, as a face to the right is.
    const rim = Array.from({ length: 49 }, (_, i) => p5(-Q + (Math.PI * i) / 48, RIM5));
    ctx.beginPath();
    rim.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    for (let i = rim.length - 1; i >= 0; i--) ctx.lineTo(rim[i][0], rim[i][1] + T * rim[i][2]);
    ctx.closePath();
    paint(ctx, 'dots', 'sil');
    ctx.beginPath(); ctx.moveTo(cx, hy5);
    for (const [x, y] of rim) ctx.lineTo(x, y);
    ctx.closePath();
    paint(ctx, 'bg', 'sil');
    // The Ethereum mark, flat on the floor between the middle lanes: an outline, which fills with the
    // accent a quarter at each upgrade, and with all four in beats with the line that joins them.
    const beat = reduced ? 1 : 0.75 + 0.25 * Math.sin(now / 380), got = live ? upsN() : 0;
    // (Where the floor is long for its width the mark is wider and shorter on it, so that it is not drawn out.)
    const drawn = Math.max(1, (ny5 - hy5) / w5 / 1.02), gx = Math.min(1.6, Math.sqrt(drawn)), gy = (gx / drawn) * (drawn > 1 ? 0.8 : 1);
    const lay = ([u, v]: number[]) => { const X = (u - 128) * 0.00105 * gx, Y = 0.5 + (v - 208) * 0.00105 * gy; return p5(Math.atan2(X, Y), Math.hypot(X, Y)); };
    for (const [pts, a] of GLYPH) {
      ctx.beginPath();
      pts.forEach((q, i) => { const [x, y] = lay(q); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); });
      ctx.closePath();
      if (got) { ctx.fillStyle = accent; ctx.globalAlpha = a * 0.6 * (got / 4) * (got === 4 ? beat : 1); ctx.fill(); }
      ctx.globalAlpha = got === 4 ? 1 : 0.7; ctx.strokeStyle = got === 4 ? accent : second; ctx.lineWidth = 0.75; ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // Upgraded locks that stand next to each other are joined: a line round the rim through the rings
    // at their feet, which glows and beats, with dashes running along it.
    if (live) for (let i = 0; i + 1 < towers.length; i++) {
      if (!towers[i].up || !towers[i + 1].up) continue;
      const a0 = V.lanes[i], a1 = V.lanes[i + 1];
      ctx.beginPath();
      for (let j = 0; j <= 16; j++) { const [x, y] = p5(a0 + ((a1 - a0) * j) / 16, 1); if (j) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
      ctx.strokeStyle = accent; ctx.shadowColor = accent;
      ctx.lineWidth = 9; ctx.globalAlpha = 0.14 * beat; ctx.stroke();
      ctx.shadowBlur = 14 * beat; ctx.lineWidth = 1.5; ctx.globalAlpha = 0.9; ctx.stroke();
      if (!reduced) { ctx.setLineDash([16, 52]); ctx.lineDashOffset = -now / 14; ctx.lineWidth = 3.5; ctx.globalAlpha = 1; ctx.stroke(); ctx.setLineDash([]); ctx.lineDashOffset = 0; }
      ctx.shadowBlur = 0; ctx.globalAlpha = 1;
    }
    // Each lock's lane, straight to the middle: dashed. Once its lock is upgraded the lane is held: a
    // band of the accent on the floor the width of the beam, with pulses running up it from the lock.
    V.lanes.forEach((th, i) => {
      const [x1, y1, s1] = p5(th, 0.9), on = live && towers[i].up;
      if (on) {
        const d = Math.hypot(cx - x1, hy5 - y1) || 1, nx = (-(hy5 - y1) / d) * 2.2 * t5 * s1, ny = ((cx - x1) / d) * 2.2 * t5 * s1;
        ctx.fillStyle = accent; ctx.globalAlpha = 0.1 + (towers[i].beam > 0 ? 0.12 : 0);
        ctx.beginPath(); ctx.moveTo(x1 + nx, y1 + ny); ctx.lineTo(cx, hy5); ctx.lineTo(x1 - nx, y1 - ny); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = accent; ctx.globalAlpha = 0.9;
        for (let k = 0; k < 5; k++) {
          const r = 0.9 - (reduced ? k / 5 : (now / 1600 + k / 5) % 1) * 0.86, [x, y, s] = p5(th, r), [xb, yb] = p5(th, Math.min(0.9, r + 0.035));
          ctx.lineWidth = Math.max(1, 3.5 * s); ctx.beginPath(); ctx.moveTo(xb, yb); ctx.lineTo(x, y); ctx.stroke();
        }
      }
      ctx.strokeStyle = on ? accent : second; ctx.lineWidth = on ? 1 : 0.75; ctx.setLineDash(on ? [] : [2, 4]); ctx.globalAlpha = on ? 0.5 : 0.8;
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(cx, hy5); ctx.stroke();
      ctx.setLineDash([]);
    });
    ctx.globalAlpha = 1;
    // The mark, in a lane, is upgrading its lock: a line on the floor joins the two, with dashes running to the lock.
    const at = state === 'play' && finale < 0 ? markLane() : -1;
    if (at >= 0 && !towers[at].up) {
      const [x0, y0] = p5(mth, V.markR), [x1, y1] = p5(V.lanes[at], 1);
      ctx.strokeStyle = accent; ctx.lineWidth = 6; ctx.globalAlpha = 0.2;
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
      ctx.lineWidth = 2.5; ctx.globalAlpha = 1;
      if (!reduced) { ctx.setLineDash([7, 7]); ctx.lineDashOffset = -now / 22; }
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
      ctx.setLineDash([]); ctx.lineDashOffset = 0;
    }

    // The quantum computer, over the middle. A ring opens from its chip as it sends something.
    const qy = hy5 - f5 * 0.5;
    place('fridge', f5, cx, qy);
    const sent = (now - bornAt) / 500;
    if (live && sent < 1) { ctx.strokeStyle = accent; ctx.lineWidth = 1; ctx.globalAlpha = 1 - sent; ctx.beginPath(); ctx.ellipse(cx, qy - f5, f5 * (1 + 2.4 * sent), f5 * 0.58 * (1 + 2.4 * sent), 0, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }

    const shadow = (x: number, y: number, w: number) => {
      ctx.fillStyle = second; ctx.globalAlpha = 0.26;
      ctx.beginPath(); ctx.ellipse(x, y, w, w * 0.34, 0, 0, TAU); ctx.fill();
      ctx.globalAlpha = 1;
    };
    // Everything that stands on the floor, furthest first.
    const items: [number, () => void][] = [];
    for (const o of foes) {
      const fade = Math.min(1, o.age / 0.4);
      if (o.kind === 'qubit') {
        // In two lanes at once: plain in one, faint in the other, which brightens as the change comes.
        const [inL, u] = laneOf(o);
        for (const l of [o.a, o.b]) {
          const [x, y, s] = p5(V.lanes[l], o.r), here = l === inL;
          items.push([y, () => {
            if (here) shadow(x, y, c * 1.3 * s);
            atom(x, y - (2.6 * c - bob(o.phase)) * s, 1.7 * c * s, reduced ? o.phase : now / 420 + o.phase, fade * (here ? 1 : u > 0.8 ? (Math.sin(now / 28) > 0 ? 0.6 : 0.25) : 0.2));
            ctx.globalAlpha = 1;
          }]);
        }
      } else {
        const [x, y, s] = p5(o.th, o.r);
        items.push([y, () => { shadow(x, y, c * 1.6 * s); ctx.globalAlpha = fade; place('agent', c * 1.1, x, y, s); ctx.globalAlpha = 1; }]);
      }
    }
    for (const b of bolts) {
      const th = Math.atan2(b.x, b.y), r = Math.hypot(b.x, b.y), [x, y, s] = p5(th, r), up = (b.from === 'agent' ? 1.5 : 2.4) * c * s;
      items.push([y, () => {
        if (b.from === 'agent') { ctx.fillStyle = ink; ctx.fillRect(x - 3 * s, y - up - 3 * s, 6 * s, 6 * s); shadow(x, y, 5 * s); return; }
        // The mark's shot is a short line the way it is going.
        const [x1, y1, s1] = p5(th, r + 0.05);
        ctx.strokeStyle = accent; ctx.lineWidth = Math.max(1, 3 * s);
        ctx.beginPath(); ctx.moveTo(x, y - up); ctx.lineTo(x1, y1 - 2.4 * c * s1); ctx.stroke();
      }]);
    }
    V.lanes.forEach((th, i) => {
      const [x, y, s] = p5(th, 1), t = towers[i], upgraded = live && t.up;
      items.push([y, () => {
        // Round the foot of a lock, a ring that closes as it is upgraded: heavier while the mark is in its lane. Round an upgraded one, a whole ring.
        const hit = (now - t.hitAt) / 450, sx = x + (hit < 1 && !reduced ? Math.sin(now / 14) * 3 * (1 - hit) : 0);
        const due = live ? t.prog : 0;
        if (due > 0) { ctx.strokeStyle = accent; ctx.lineWidth = upgraded ? 1 : i === at ? 3.5 : 2; ctx.globalAlpha = upgraded || i === at ? 1 : 0.6; ctx.beginPath(); ctx.ellipse(x, y, t5 * 3.7 * s, t5 * 1.7 * s, 0, -Q, -Q + TAU * Math.min(1, due)); ctx.stroke(); ctx.globalAlpha = 1; }
        // An upgraded lock grows into its new drawing.
        const g = (now - t.upAt) / 500, grow = !upgraded || g >= 1 || reduced ? 1 : 0.5 + 0.5 * (1 + 2.7 * (g - 1) ** 3 + 1.7 * (g - 1) ** 2);
        place(upgraded ? `up${i}` : 'lockOld', t5, sx, y, grow * s, !upgraded && i === at);
        if (hit < 1) { ctx.strokeStyle = red; ctx.lineWidth = 2; ctx.globalAlpha = 1 - hit; ctx.beginPath(); ctx.ellipse(x, y, t5 * 3.7 * s, t5 * 1.7 * s, 0, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
      }]);
    });
    if (state !== 'over') {
      const [x, y, s] = p5(mth, V.markR);
      items.push([y, () => { shadow(x, y, c * 1.5 * s); if (safe <= 0 || Math.floor(now / 90) % 2 === 0) glyph(x, y + (bob(0) - 0.5 * c) * s, 5.6 * c * s); }]);
    }
    items.sort((p, q) => p[0] - q[0]);
    for (const [, paintIt] of items) paintIt();

    // The beams: from an upgraded lock up its lane to the middle, narrowing with the distance.
    towers.forEach((t, i) => {
      if (t.beam <= 0 || !live) return;
      const [x0, y0, s0] = p5(V.lanes[i], 0.95), [x1, y1, s1] = p5(V.lanes[i], 0.04), up = 2.4 * c;
      const a = Math.min(1, t.beam / 0.15), d = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / d, ny = (x1 - x0) / d;
      ctx.fillStyle = accent;
      for (const [w, alpha] of [[9, 0.18], [4.5, 0.4], [1.6, 1]]) {
        ctx.globalAlpha = alpha * a;
        ctx.beginPath();
        ctx.moveTo(x0 + nx * w * s0, y0 - up * s0 + ny * w * s0); ctx.lineTo(x1 + nx * w * s1, y1 - up * s1 + ny * w * s1);
        ctx.lineTo(x1 - nx * w * s1, y1 - up * s1 - ny * w * s1); ctx.lineTo(x0 - nx * w * s0, y0 - up * s0 - ny * w * s0);
        ctx.closePath(); ctx.fill();
      }
      ctx.globalAlpha = 1;
    });

    // Below each lock, what it is: its name, and once it is upgraded the name of what replaced it. The
    // names run round the floor just inside its edge, each letter turned to the edge.
    ctx.font = hudFont; ctx.letterSpacing = '0px'; ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
    const gap = parseFloat(hudSpacing) || 0;
    /** How many px a radian is along the names' line at angle a, and which way the line runs there. */
    const run = (a: number): [number, number] => { const [x0, y0] = p5(a - 0.01, NAME5), [x1, y1] = p5(a + 0.01, NAME5); return [Math.hypot(x1 - x0, y1 - y0) / 0.02, Math.atan2(y1 - y0, x1 - x0)]; };
    V.lanes.forEach((th, i) => {
      const upgraded = live && towers[i].up, chars = [...pqUi(upgraded ? UP_NAMES[i] : LOCK_NAMES[i])], ws = chars.map((ch) => ctx.measureText(ch).width);
      const total = ws.reduce((p, q) => p + q, 0) + gap * (chars.length - 1), span = total / run(th)[0];
      let a = Math.max(-Q + 0.03, Math.min(Q - 0.03 - span, th - span / 2));
      ctx.fillStyle = upgraded ? ink : second;
      chars.forEach((ch, j) => {
        a += ws[j] / 2 / run(a)[0];
        const [x, y] = p5(a, NAME5), [v, turn] = run(a);
        ctx.save(); ctx.translate(x, y); ctx.rotate(turn); ctx.fillText(ch, 0, 0); ctx.restore();
        a += (ws[j] / 2 + gap) / v;
      });
    });
    ctx.textBaseline = 'alphabetic';
    drawParts(now);
    drawRings(now);
    // Before a run and after one the picture is faint, so that the message over it can be read.
    if (state !== 'play') { ctx.fillStyle = bg; ctx.globalAlpha = 0.8; ctx.fillRect(0, 0, CW, CH); ctx.globalAlpha = 1; }
  };

  // ---- Layout, the loop and the keys ------------------------------------------------------------------
  const layout = () => {
    CW = canvas.clientWidth; CH = canvas.clientHeight;
    if (!CW || !CH) return;
    const d = Math.min(window.devicePixelRatio || 1, 2);
    if (d !== dpr) { dpr = d; textures.clear(); artSprites.clear(); }
    canvas.width = Math.round(CW * dpr); canvas.height = Math.round(CH * dpr);
    // The rim across the whole canvas, the middle under the quantum computer.
    cx = CW / 2;
    w5 = Math.max(60, Math.min((CW / 2 - 20) / T_RIM5, 760));
    t5 = Math.round(Math.max(9.5, Math.min(16, w5 / 30)) * 2) / 2;
    // The quantum computer is under the buttons across the top, no larger than suits the floor's width;
    // the floor has the rest of the height. Where that makes it long for its width (a phone held
    // upright) the rim's curve stays a low half circle across the foot of the screen, no more than
    // about a third of the way up, and the floor's sides run straight from it to the middle.
    const head = 68, fit = Math.max(4, Math.min(10, (CH * 0.26) / 20, w5 / 20));
    const foot = CH - 46, long = Math.max(80, Math.min(foot - head - 19.6 * fit, 4.6 * w5));
    hy5 = foot - long; ny5 = hy5 + long / T_RIM5;
    f5 = Math.round(Math.max(4, Math.min(fit, (hy5 - head) / 19.6)) * 2) / 2;
    curve5 = Math.min(0.42, Math.min(0.3 * CH, 1.25 * w5) / long);
    const n = Math.max(40, Math.min(220, Math.round((CW * CH) / 6000)));
    stars = Array.from({ length: n }, () => ({ x: Math.random() * CW, y: Math.random() * CH, r: 0.5 + Math.random() * 0.9, a: 0.12 + Math.random() * 0.4, v: 5 + Math.random() * 12 }));
  };

  let raf = 0, last = 0;
  const frame = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000 || 0);
    last = now;
    since += dt;
    if (!reduced) for (const s of stars) s.y = (s.y + s.v * dt) % CH;
    if (CW && CH) { if (!help.open) step(dt); draw(now); }
    raf = requestAnimationFrame(frame);
  };

  const GAME_KEYS = ['ArrowLeft', 'ArrowRight', 'Space'];
  const canStart = () => state === 'ready' || ((state === 'over' || state === 'won') && since > 0.6);
  const onKeyDown = (e: KeyboardEvent) => {
    if (!GAME_KEYS.includes(e.code) || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    keys.add(e.code);
    // Space starts a game, and another once one has ended (not at once, so a held key does not).
    if (e.code === 'Space' && !e.repeat && canStart()) newGame();
  };
  const onKeyUp = (e: KeyboardEvent) => { if (GAME_KEYS.includes(e.code)) { e.preventDefault(); keys.delete(e.code); } };
  const onBlur = () => { keys.clear(); aim = null; };
  const onTheme = () => readColors();
  const watch = new ResizeObserver(layout);

  el.addEventListener('keydown', onKeyDown);
  el.addEventListener('keyup', onKeyUp);
  addEventListener('blur', onBlur);
  addEventListener('themechange', onTheme);
  const onFinger = (e: PointerEvent) => {
    if (e.pointerType === 'mouse') return;
    e.preventDefault();
    if (e.type === 'pointerdown') {
      canvas.setPointerCapture(e.pointerId);
      if (canStart()) newGame();
    } else if (aim === null) return;
    aim = e.clientX - canvas.getBoundingClientRect().left;
  };
  const offFinger = (e: PointerEvent) => { if (e.pointerType !== 'mouse') aim = null; };
  canvas.addEventListener('pointerdown', onFinger);
  canvas.addEventListener('pointermove', onFinger);
  canvas.addEventListener('pointerup', offFinger);
  canvas.addEventListener('pointercancel', offFinger);
  closeBtn.addEventListener('click', () => el.close());
  howBtn.addEventListener('click', () => {
    if (help.open) return;
    keys.clear(); aim = null;
    helpKeys.textContent = pqUi(touch ? 'defKeysTouch' : 'defKeys');
    goBtn.textContent = pqUi(state === 'play' ? 'rlResume' : 'rlStart');
    help.showModal();
  });
  goBtn.addEventListener('click', () => { const go = state !== 'play' && canStart(); help.close(); if (go) newGame(); });
  help.addEventListener('close', () => el.focus({ preventScroll: true }));
  el.addEventListener('close', () => {
    cancelAnimationFrame(raf);
    watch.disconnect();
    removeEventListener('blur', onBlur);
    removeEventListener('themechange', onTheme);
    snd.close();
    el.remove();
    dialog = null;
  });

  el.showModal();
  el.focus();
  readColors();
  layout();
  watch.observe(canvas);
  hudText();
  enter('ready');
  last = performance.now();
  raf = requestAnimationFrame(frame);
  return true;
}
