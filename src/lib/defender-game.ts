// Quantum Defender, the game (opened by src/lib/defender.ts). A fixed shooter in a <dialog> that
// covers the page: the Ethereum mark at the foot of the field, moved with the left and right arrow
// keys and fired with space. Three levels, each harder than the last; a score for every enemy shot.
//
// What comes down the field is the hero's two threats (src/components/pqai/HeroLock.astro):
//   qubits   an atom, a dot with two crossed orbits. Each is in two places at once: it is plain in
//            one and faint in the other, and changes over on its own beat. Only the plain one can be
//            shot; a shot passes through the faint one. Just before it changes over, the faint one
//            brightens.
//   agents   machines, of three kinds. A coder (a box on legs) shoots back. A knot (a hexagon) is
//            armoured and takes two shots. A loop leaves the formation and dives at the mark (from
//            the second level).
// Blocks cross the field between the mark and the formation, on rails: they stop every shot, the
// mark's and the agents' alike. Every ninth enemy shot drops a padlock; caught, it raises the field
// round the mark (the hero's Ethereum-shaped one), which takes one hit.
//
// The drawings are flat, in the rules of the calendar's (src/lib/cal-art.ts): outlines 1.25px and
// inner lines 1px in --text, detail 0.75px in --text-secondary, a vertical hatch and a dot grid at a
// 4px pitch for fills, solid parts in the ink. Shots, impacts and the field are in the accent. Each
// drawing is painted once to a canvas of its own and stamped from there.
//
// There are three versions, switched in the bar across the top (the choice is kept), each with its
// own best score. V1 is the game as above: three levels, one formation each. V2 is V1 with more in it:
//   bits     an enemy shot breaks into hash bits, which scatter and fade.
//   combo    every six hits in a row without a wasted shot raise what an enemy is worth, to five times.
//   leanVM   a second thing to catch (a chip), from the second level: it aggregates. One line goes
//            up the whole width of the field, through the blocks, and strikes the first row it meets.
//   the last a quantum computer, at the end of the third level: one large atom in four places at
//            once. It shoots in threes and sends loops down.
// V3 is another game on the same drawings, about pace. Two clocks pull against each other:
//   the march  the formation moves sideways in steps, as one, and at a wall drops a step and turns.
//              The fewer of it are left, the shorter the wait between steps.
//   the timer  a bar across the top, draining. Each enemy shot adds a little back, to the full bar
//              and no further. When it runs out the formation drops a step and its gaps are filled
//              from above, outermost columns first: fewer each time in a level. In its last three
//              seconds the bar flashes and the places to be filled are outlined.
// So shooting fast speeds the march, and shooting slowly brings reinforcements. Three shots of the
// mark's are in the air at a time, at most. Four covers of bits stand over the mark and are worn away by every
// shot and by the formation. A chip crosses the top now and then: shot, it scores and adds five
// seconds, past the full bar. Clearing a level scores the seconds left, doubled if no reinforcements came.

type Kind = 'qubit' | 'coder' | 'knot' | 'loop';
interface Enemy { kind: Kind; col: number; row: number; hp: number; phase: number; mode: 'form' | 'dive' | 'return'; x: number; y: number; t: number; once?: boolean }
interface Shot { x: number; y: number; vy: number; vx?: number }
interface Ring { x: number; y: number; t: number; round: boolean }
interface Level { waves: Kind[][]; boss?: boolean; time: number; sway: number; flip: number; fire: number; shot: number; dive: number; chains: { n: number; v: number }[] }

// Each level: its formations, one after another, each as its rows from the top; how long a formation takes to come down to the mark (s); how
// fast it sways; how long a qubit stays in one place (s); the wait between the agents' shots (s) and
// their speed (px/s); the wait between dives (s, 0 for none); and its rails of blocks, each with a
// number of blocks and a speed (px/s, negative to the left).
const LEVELS: Level[] = [
  { waves: [['qubit', 'qubit', 'coder', 'coder', 'coder']], time: 80, sway: 0.5, flip: 1.5, fire: 2.6, shot: 190, dive: 0, chains: [{ n: 2, v: 34 }] },
  { waves: [['loop', 'qubit', 'qubit', 'knot', 'coder', 'coder']], time: 78, sway: 0.65, flip: 1.15, fire: 1.4, shot: 230, dive: 4, chains: [{ n: 3, v: 46 }, { n: 2, v: -38 }] },
  { waves: [['loop', 'loop', 'qubit', 'qubit', 'knot', 'knot', 'coder']], time: 76, sway: 0.8, flip: 0.85, fire: 0.9, shot: 270, dive: 2.4, chains: [{ n: 3, v: 60 }, { n: 3, v: -50 }, { n: 2, v: 42 }] },
];
/** V2's levels. The last ends with the quantum computer. */
const LEVELS_2: Level[] = [
  { waves: [['qubit', 'qubit', 'knot', 'coder', 'coder']], time: 72, sway: 0.55, flip: 1.4, fire: 2, shot: 200, dive: 0, chains: [{ n: 2, v: 34 }] },
  { waves: [['loop', 'qubit', 'qubit', 'knot', 'coder', 'coder']], time: 70, sway: 0.7, flip: 1.1, fire: 1.2, shot: 240, dive: 3.2, chains: [{ n: 3, v: 46 }, { n: 2, v: -38 }] },
  { waves: [['loop', 'loop', 'qubit', 'qubit', 'knot', 'knot', 'coder']], boss: true, time: 68, sway: 0.8, flip: 0.85, fire: 0.85, shot: 280, dive: 2.2, chains: [{ n: 3, v: 60 }, { n: 3, v: -50 }, { n: 2, v: 42 }] },
];
// V3's numbers. Where there are three, they are: the first level's, the change each level, the limit.
const V3 = {
  rows: ['qubit', 'loop', 'loop', 'coder', 'coder'] as Kind[], points: [30, 20, 20, 10, 10],
  maxCols: 12, top: 78, stepX: 10, drop: 19, // the formation: its width, its top row, a step sideways and a step down (px)
  baseStep: 0.9, minStep: 0.03, curve: 1, // the wait between steps: baseStep with every enemy alive, times (alive / all) ^ curve
  timerMax: [28, -3, 20], back: [0.6, -0.05, 0.3], warn: 3, // the timer (s), what a shot enemy adds back, and the warning
  fill: 8, fillLess: 2, fillMin: 2, arrive: 1, // how many gaps the level's first wave fills, how many fewer each later one, and how long they take to fly in
  fire: [1.1, -0.15, 0.5], maxShots: 3, shot: 230, // the wait between the formation's shots, how many are in the air at most, their speed
  flip: [1.3, -0.15, 1], // how long a qubit stays in one place
  chipEvery: [20, 30], chipSpeed: 110, chipTime: 5, chipScores: [50, 100, 150, 300], over: 1.5, // the chip: how often, how fast, what it adds, and how far past full the timer may go
  levels: 3, respawn: 1, bullets: 3, cooldown: 0.2, // the mark's shots: how many in the air at once, and the wait between two
  cover: { n: 4, cols: 14, rows: 8, pitch: 4, bite: 6 }, // covers: how many, their cells, and how far round a hit the cells go (px)
};
const tune = ([first, per, limit]: number[], level: number) => (per < 0 ? Math.max(limit, first + per * level) : Math.min(limit, first + per * level));
const SCORE: Record<Kind, number> = { coder: 10, knot: 20, qubit: 30, loop: 40 };
const BEST_KEY = 'pq-defender-best', VERSION_KEY = 'pq-defender-version';
const BOSS_HP = 26, BOSS_SCORE = 500, BOSS_SITES = 4, BOSS_FLIP = 1.25;

const FIELD_MAX = 900; // the field's greatest width; a wider screen has stars either side of it
const SX = 46, SY = 38, TOP = 64; // the formation's pitch, and its top row's height
const SPEED = 360, COOLDOWN = 0.32, BULLET = 620; // the mark's speed, the wait between its shots, their speed
const LIVES = 3, DROP_EVERY = 9;
const BLOCK_W = 46, BLOCK_H = 20;
const RING_MS = 520;
const TAU = Math.PI * 2;

let dialog: HTMLDialogElement | null = null;

export function openDefender() {
  if (dialog) return;
  const el = document.createElement('dialog');
  dialog = el;
  el.className = 'qd';
  el.tabIndex = -1;
  el.setAttribute('aria-label', pqUi('defTitle'));
  const hud = document.createElement('div');
  hud.className = 'qd-hud font-mono text-mono-label';
  const span = (cls?: string) => { const s = document.createElement('span'); if (cls) s.className = cls; hud.append(s); return s; };
  const titleEl = span('qd-name'), levelEl = span(), scoreEl = span(), comboEl = span(), livesEl = span(), bestEl = span();
  titleEl.textContent = pqUi('defTitle');
  // The versions: a row of buttons, the one in play pressed.
  const versions = document.createElement('div');
  versions.className = 'qd-versions';
  versions.setAttribute('role', 'group');
  versions.setAttribute('aria-label', pqUi('defVersion'));
  const versionBtns = ([['defV1', 1], ['defV2', 2], ['defV3', 3]] as const).map(([key, n]) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'qd-version font-mono text-mono-label';
    b.textContent = pqUi(key);
    b.addEventListener('click', () => setVersion(n));
    versions.append(b);
    return b;
  });
  hud.append(versions);
  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'qd-close font-mono text-mono-label';
  closeBtn.textContent = pqUi('close');
  hud.append(closeBtn);
  const canvas = document.createElement('canvas');
  canvas.className = 'qd-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  const msg = document.createElement('div');
  msg.className = 'qd-msg';
  msg.setAttribute('aria-live', 'polite');
  const msgTitle = document.createElement('p'), msgSub = document.createElement('p');
  msgTitle.className = 'qd-msg-title font-serif text-h2';
  msgSub.className = 'qd-msg-sub font-mono text-mono-data';
  // For a reader who clears the last level: the site's line, and the homepage's two ways on.
  const msgTag = document.createElement('p'), msgCta = document.createElement('div');
  msgTag.className = 'qd-msg-tag font-body text-lead';
  msgTag.textContent = pqUi('defTagline');
  msgCta.className = 'qd-msg-cta';
  for (const [key, path, cls] of [['defCtaDo', '/for-you/', 'pq-btn accent'], ['defCtaPlan', '/plan/', 'pq-btn']] as const) {
    const a = document.createElement('a');
    a.href = pqPath(path); a.className = cls; a.textContent = pqUi(key);
    msgCta.append(a);
  }
  msg.append(msgTitle, msgTag, msgCta, msgSub);
  el.append(hud, canvas, msg);
  document.body.append(el);
  const got = canvas.getContext('2d');
  if (!got) { el.remove(); dialog = null; return; }
  const ctx: CanvasRenderingContext2D = got;

  // ---- Colors and drawings ------------------------------------------------------------------------
  let ink = '', second = '', bg = '', accent = '', amber = '', red = '', hudFont = '', hudSpacing = '0px';
  let dpr = 1;
  const sprites = new Map<string, HTMLCanvasElement>();
  const readColors = () => {
    const cs = getComputedStyle(el);
    ink = cs.color; bg = cs.backgroundColor;
    second = cs.getPropertyValue('--text-secondary').trim() || ink;
    accent = cs.getPropertyValue('--accent').trim() || ink;
    amber = cs.getPropertyValue('--urg-prepare').trim() || ink;
    red = cs.getPropertyValue('--urg-act').trim() || accent;
    // (Not the `font` shorthand: it is empty where a face has tabular figures set, as the bar's has.)
    const hs = getComputedStyle(hud);
    hudFont = `${hs.fontWeight} ${hs.fontSize} ${hs.fontFamily}`; hudSpacing = hs.letterSpacing;
    sprites.clear(); textures.clear();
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
  type Fill = 'bg' | 'hatch' | 'dots' | 'solid' | 'accent' | null;
  type Stroke = 'sil' | 'line' | 'detail' | 'dash' | 'heavy' | null;
  /** The calendar's rules, on a canvas: fill and stroke the current path. */
  const paint = (g: CanvasRenderingContext2D, fill: Fill, stroke: Stroke) => {
    if (fill) { g.fillStyle = fill === 'bg' ? bg : fill === 'solid' ? ink : fill === 'accent' ? accent : texture(g, fill === 'dots'); g.fill(); }
    if (!stroke) return;
    g.setLineDash(stroke === 'dash' ? [2, 2] : []);
    g.strokeStyle = stroke === 'detail' || stroke === 'dash' ? second : ink;
    g.lineWidth = stroke === 'sil' ? 1.25 : stroke === 'heavy' ? 3.5 : stroke === 'line' ? 1 : 0.75;
    g.stroke();
    g.setLineDash([]);
  };
  const poly = (g: CanvasRenderingContext2D, pts: number[][], close = true) => {
    g.beginPath();
    pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    if (close) g.closePath();
  };
  const rect = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) => { g.beginPath(); g.rect(x, y, w, h); };
  const circle = (g: CanvasRenderingContext2D, x: number, y: number, r: number) => { g.beginPath(); g.arc(x, y, r, 0, TAU); };

  // The Ethereum mark (256 x 417), 38px tall, about its middle.
  const U = 38 / 417;
  const m = (a: number, b: number) => [(a - 128) * U, (b - 208) * U];
  const DRAW: Record<string, { w: number; h: number; paint: (g: CanvasRenderingContext2D) => void }> = {
    // The mark: each piece hatched to the left of its ridge and dotted to the right.
    mark: { w: 30, h: 44, paint: (g) => {
      poly(g, [m(128, 6), m(6, 212), m(128, 284)]); paint(g, 'hatch', null);
      poly(g, [m(128, 6), m(250, 212), m(128, 284)]); paint(g, 'dots', null);
      poly(g, [m(6, 238), m(128, 310), m(128, 411)]); paint(g, 'hatch', null);
      poly(g, [m(250, 238), m(128, 310), m(128, 411)]); paint(g, 'dots', null);
      poly(g, [m(6, 212), m(128, 156), m(250, 212)], false); paint(g, null, 'detail');
      poly(g, [m(128, 6), m(128, 284)], false); paint(g, null, 'line');
      poly(g, [m(128, 310), m(128, 411)], false); paint(g, null, 'line');
      poly(g, [m(128, 6), m(6, 212), m(128, 284), m(250, 212)]); paint(g, null, 'sil');
      poly(g, [m(6, 238), m(128, 310), m(250, 238), m(128, 411)]); paint(g, null, 'sil');
    } },
    // A coder: a dotted box on four legs, an arm each side, two eyes.
    coder: { w: 42, h: 32, paint: (g) => {
      for (const x of [-10, -4, 4, 10]) { poly(g, [[x, 8], [x, 13]], false); paint(g, null, 'line'); }
      for (const x of [-19, 15]) { rect(g, x, -5, 4, 7); paint(g, 'bg', 'line'); }
      rect(g, -15, -12, 30, 20); paint(g, 'dots', 'sil');
      for (const x of [-8, 4]) { rect(g, x, -7, 4, 6); paint(g, 'solid', null); }
      poly(g, [[-9, 4], [9, 4]], false); paint(g, null, 'detail');
    } },
    // A knot: a hatched hexagon round a plain one, a dot at its middle.
    knot: { w: 36, h: 36, paint: (g) => {
      poly(g, hex(15, 0)); paint(g, 'hatch', 'sil');
      poly(g, hex(8, Math.PI / 6)); paint(g, 'bg', 'line');
      circle(g, 0, 0, 2); paint(g, 'solid', null);
    } },
    // The same with its armour shot off: plain, and cracked.
    knotHit: { w: 36, h: 36, paint: (g) => {
      poly(g, hex(15, 0)); paint(g, 'bg', 'sil');
      poly(g, [[-9, -8], [-3, -2], [-7, 3], [1, 9]], false); paint(g, null, 'dash');
      poly(g, hex(8, Math.PI / 6)); paint(g, null, 'detail');
      circle(g, 0, 0, 2); paint(g, 'solid', null);
    } },
    // A loop: one heavy line through a figure of eight, a dot in each half.
    loop: { w: 44, h: 26, paint: (g) => {
      const a = 18;
      poly(g, Array.from({ length: 49 }, (_, i) => { const t = (TAU * i) / 48, d = 1 + Math.sin(t) ** 2; return [(a * Math.cos(t)) / d, (a * 1.5 * Math.sin(t) * Math.cos(t)) / d]; }));
      paint(g, null, 'heavy');
      for (const x of [-10, 10]) { circle(g, x, 0, 1.6); paint(g, 'solid', null); }
    } },
    // A block: a plain box with an inked header and two lines of detail.
    block: { w: BLOCK_W + 4, h: BLOCK_H + 4, paint: (g) => {
      rect(g, -BLOCK_W / 2, -BLOCK_H / 2, BLOCK_W, BLOCK_H); paint(g, 'bg', 'sil');
      rect(g, -BLOCK_W / 2, -BLOCK_H / 2, BLOCK_W, 5); paint(g, 'solid', null);
      poly(g, [[-BLOCK_W / 2 + 5, 0], [BLOCK_W / 2 - 5, 0]], false); paint(g, null, 'detail');
      poly(g, [[-BLOCK_W / 2 + 5, 5], [BLOCK_W / 2 - 16, 5]], false); paint(g, null, 'detail');
    } },
    // leanVM: a chip, hatched, with three pins a side and its core in the accent.
    chip: { w: 32, h: 32, paint: (g) => {
      for (const o of [-6, 0, 6]) { poly(g, [[-13, o], [-9, o]], false); paint(g, null, 'line'); poly(g, [[9, o], [13, o]], false); paint(g, null, 'line'); poly(g, [[o, -13], [o, -9]], false); paint(g, null, 'line'); poly(g, [[o, 9], [o, 13]], false); paint(g, null, 'line'); }
      rect(g, -9, -9, 18, 18); paint(g, 'hatch', 'sil');
      rect(g, -3.5, -3.5, 7, 7); paint(g, 'accent', null);
    } },
    // The padlock: a dotted body, a heavy shackle, the keyhole (the mark's outline) in the accent.
    padlock: { w: 26, h: 32, paint: (g) => {
      g.beginPath(); g.moveTo(-6, -2); g.lineTo(-6, -6); g.arc(0, -6, 6, Math.PI, 0); g.lineTo(6, -2); paint(g, null, 'heavy');
      rect(g, -10, -2, 20, 15); paint(g, 'dots', 'sil');
      poly(g, [[0, 1], [3.5, 5.5], [0, 10], [-3.5, 5.5]]); paint(g, 'accent', null);
    } },
  };
  function hex(r: number, turn: number): number[][] { return Array.from({ length: 6 }, (_, i) => [r * Math.cos(turn + (TAU * i) / 6), r * Math.sin(turn + (TAU * i) / 6)]); }
  /** Stamp a drawing with its middle at (x, y). */
  const stamp = (name: string, x: number, y: number) => {
    const d = DRAW[name];
    let c = sprites.get(name);
    if (!c) {
      c = document.createElement('canvas');
      c.width = Math.round(d.w * dpr); c.height = Math.round(d.h * dpr);
      const g = c.getContext('2d');
      if (g) { g.scale(dpr, dpr); g.translate(d.w / 2, d.h / 2); g.lineJoin = 'round'; g.lineCap = 'round'; d.paint(g); }
      sprites.set(name, c);
    }
    ctx.drawImage(c, x - d.w / 2, y - d.h / 2, d.w, d.h);
  };

  // ---- State ----------------------------------------------------------------------------------------
  let CW = 0, CH = 0, FW = 0, OX = 0; // the canvas, the field's width, and where the field starts
  let cols = 8;
  let state: 'ready' | 'intro' | 'play' | 'over' | 'won' = 'ready';
  let ver = 3, v2 = false, v3 = true;
  const pick = (n: number) => { ver = n === 1 || n === 2 ? n : 3; v2 = ver === 2; v3 = ver === 3; };
  try { pick(Number(localStorage.getItem(VERSION_KEY))); } catch { /* private mode: V3 */ }
  let since = 0; // seconds in this state
  let level = 0, score = 0, lives = LIVES, kills = 0;
  let best = 0;
  const bestKey = () => (ver === 1 ? BEST_KEY : `${BEST_KEY}-${ver}`); // each version has its own best score
  const readBest = () => { best = 0; try { best = Number(localStorage.getItem(bestKey())) || 0; } catch { /* private mode: no best score */ } };
  readBest();
  let clock = 0; // seconds of play in this level: the blocks go by it
  let wt = 0, wave = 0; // seconds of this formation, and which of the level's it is
  let streak = 0, drops = 0; // hits in a row; things dropped so far
  let boss: { hp: number; site: number; to: number; t: number; fire: number; send: number } | null = null;
  let bossDone = false;
  let agg: { y: number } | null = null; // leanVM's line, on its way up
  let parts: { x: number; y: number; vx: number; vy: number; t: number }[] = [];
  // V3: where the formation is (px from the middle, px down) and which way it goes; the wait to its
  // next step; the timer and its two numbers for this level; the level's waves so far; the pauses
  // while a wave arrives and while the mark comes back; the chip; the covers; the "+0.6" marks.
  let fx = 0, fy = 0, dir = 1, stepIn = 0, total = 1;
  let timer = 0, tMax = 15, back = 0.6, waves = 0, arrive = 0, respawn = 0, bonus = 0;
  let chip: { x: number; dir: number } | null = null, chipIn = 0;
  let covers: { x: number; y: number; cells: Uint8Array }[] = [];
  let pops: { x: number; y: number; t: number; text: string }[] = [];
  let barX = 20; // where the timer's bar starts, after its label
  let waveAt = -1e9; // when the last wave came (frame clock): the field's edges flash and the field shakes
  let px = 0, cool = 0, safe = 0, shield = false;
  let enemies: Enemy[] = [], bullets: Shot[] = [], shots: Shot[] = [], rings: Ring[] = [];
  let pickup: { x: number; y: number; vm: boolean } | null = null;
  let fireIn = 0, diveIn = 0, descent = 0;
  let stars: { x: number; y: number; r: number; a: number; v: number }[] = [];
  const keys = new Set<string>();
  // A touch screen: a finger on the field moves the mark to it and fires for as long as it is down;
  // a tap starts a game. `aim` is where the finger is on the field, or null with none down.
  const touch = matchMedia('(pointer: coarse)').matches;
  let aim: number | null = null;
  const firing = () => keys.has('Space') || aim !== null;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /** How many columns the field takes: an even number (a qubit has two), from 6 to 14. */
  const fit = () => Math.max(6, Math.min(14, 2 * Math.floor((FW - 110) / (2 * SX))));
  const py = () => CH - 44; // the mark's height on the field
  const lv = () => (v2 ? LEVELS_2 : LEVELS)[level];
  const mult = () => (v2 ? Math.min(5, 1 + Math.floor(streak / 6)) : 1);
  const hudText = () => {
    levelEl.textContent = pqUi('defLevel', { n: level + 1 });
    scoreEl.textContent = pqUi('defScore', { n: score });
    comboEl.textContent = pqUi('defCombo', { n: mult() });
    comboEl.hidden = !v2;
    livesEl.textContent = pqUi('defLives', { n: lives });
    versionBtns.forEach((b, i) => b.setAttribute('aria-pressed', String(ver === i + 1)));
    bestEl.textContent = pqUi('defBest', { n: best });
  };
  const say = (title: string, sub = '', won = false) => { msgTitle.textContent = title; msgSub.textContent = sub; msg.hidden = !title; msgTag.hidden = msgCta.hidden = !won; };
  const enter = (s: typeof state) => {
    state = s; since = 0;
    if (s === 'ready') say(pqUi('defTitle'), `${pqUi(touch ? 'defStartTouch' : 'defStart')}\n${pqUi(touch ? 'defKeysTouch' : 'defKeys')}`);
    else if (s === 'intro') say(pqUi('defLevel', { n: level + 1 }), bonus ? pqUi('defBonus', { n: bonus }) : '');
    else if (s === 'over') say(pqUi('defOver'), pqUi(touch ? 'defAgainTouch' : 'defAgain'));
    else if (s === 'won') say(pqUi('defWon'), bonus ? `${pqUi('defBonus', { n: bonus })}\n${pqUi(touch ? 'defAgainTouch' : 'defAgain')}` : pqUi(touch ? 'defAgainTouch' : 'defAgain'), true);
    else say('');
  };

  /** Where an enemy in the formation is: `site` 1 is a qubit's other place, one column on. */
  const at = (e: Enemy, site = 0): [number, number] => {
    if (v3) {
      // In its slot of the marching formation; one still flying in (t from 1 to 0) is above it.
      const y = V3.top + e.row * SY + fy;
      return [FW / 2 + fx + (e.col + site - (cols - 1) / 2) * SX, y - e.t * e.t * (y + 40)];
    }
    const room = Math.max(0, (FW - (cols - 1) * SX) / 2 - 28);
    return [FW / 2 + room * Math.sin(wt * lv().sway) + (e.col + site - (cols - 1) / 2) * SX, TOP + e.row * SY + descent * wt];
  };
  /** Which of its two places a qubit is in, and how near it is to changing over (0 to 1). */
  const where = (e: Enemy): [number, number] => { const u = (wt + e.phase) / (v3 ? tune(V3.flip, level) : lv().flip); return [Math.floor(u) % 2, u % 1]; };

  const startWave = (n: number) => {
    wave = n; wt = 0;
    const L = lv(), rows = L.waves[n];
    enemies = [];
    rows.forEach((kind, row) => {
      for (let col = 0; col < cols; col += kind === 'qubit' ? 2 : 1) {
        enemies.push({ kind, col, row, hp: kind === 'knot' ? 2 : 1, phase: Math.random() * L.flip * 2, mode: 'form', x: 0, y: 0, t: 0 });
      }
    });
    // The formation comes down so that its lowest row reaches the mark in the level's time.
    descent = Math.max(2, (py() - 34 - (TOP + (rows.length - 1) * SY)) / L.time);
    fireIn = L.fire; diveIn = L.dive;
  };
  const startLevel = (n: number) => {
    level = n; clock = 0;
    boss = null; bossDone = false; agg = null;
    bullets = []; shots = []; rings = []; parts = []; pickup = null;
    startWave(0);
    hudText();
    enter('intro');
  };
  const newGame = () => { score = 0; lives = LIVES; kills = 0; streak = 0; drops = 0; bonus = 0; shield = false; safe = 0; respawn = 0; px = FW / 2; if (v3) { cols = Math.min(V3.maxCols, fit()); startLevel3(0); } else startLevel(0); };
  const end = (won: boolean) => {
    if (score > best) { best = score; try { localStorage.setItem(bestKey(), String(best)); } catch { /* private mode */ } }
    hudText();
    enter(won ? 'won' : 'over');
  };
  const nextLevel = () => { if (level + 1 < LEVELS.length) startLevel(level + 1); else end(true); };
  /** Another version: back to the start, with its own best score. */
  function setVersion(n: number) {
    if (n !== ver) {
      pick(n);
      try { localStorage.setItem(VERSION_KEY, String(ver)); } catch { /* private mode: it lasts for this game */ }
      level = 0; score = 0; lives = LIVES; streak = 0; bonus = 0; enemies = []; boss = null;
      readBest();
      hudText();
      enter('ready');
    }
    el.focus();
  }
  /** Hash bits thrown from (x, y): V2's mark of a hit. */
  const scatter = (x: number, y: number, n: number, speed = 150) => {
    if (!v2 || reduced) return;
    for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = speed * (0.3 + Math.random() * 0.7); parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: performance.now() }); }
  };
  /** Where the last enemy's place `i` is. */
  const bossAt = (i: number): [number, number] => [(FW * (i + 0.5)) / BOSS_SITES, 104 + 10 * Math.sin(clock * 1.3 + i * 1.7)];
  const hitBoss = (n: number) => {
    if (!boss) return;
    const [x, y] = bossAt(boss.site);
    boss.hp -= n;
    rings.push({ x, y, t: performance.now(), round: true });
    scatter(x, y, 6);
    if (boss.hp > 0) return;
    score += BOSS_SCORE * mult();
    scatter(x, y, 60, 320);
    for (const e of enemies) scatter(e.x, e.y, 8);
    enemies = []; shots = []; boss = null; bossDone = true;
    hudText();
  };

  /** A rail's blocks: where each one's middle is. They leave one side and come in at the other. */
  const blocks = (i: number): [number, number][] => {
    const c = lv().chains[i], span = FW + BLOCK_W * 2, y = py() - 78 - i * 44;
    return Array.from({ length: c.n }, (_, j) => {
      const x = (((clock * c.v + (j * span) / c.n + i * 97) % span) + span) % span;
      return [x - BLOCK_W, y] as [number, number];
    });
  };
  const blocked = (x: number, y: number) => lv().chains.some((_, i) => blocks(i).some(([bx, by]) => Math.abs(x - bx) < BLOCK_W / 2 + 1 && Math.abs(y - by) < BLOCK_H / 2 + 4));

  const kill = (e: Enemy, x: number, y: number) => {
    enemies = enemies.filter((o) => o !== e);
    score += SCORE[e.kind] * mult(); kills++;
    rings.push({ x, y, t: performance.now(), round: e.kind === 'qubit' });
    scatter(x, y, 12);
    if (kills % DROP_EVERY === 0 && !pickup) {
      // A padlock, or (V2, from the second level) every other time leanVM; no padlock while the field is up.
      const vmOk = v2 && level >= 1 && !agg, vm = vmOk && (shield || drops % 2 === 1);
      if (vm || !shield) { pickup = { x, y, vm }; drops++; }
    }
    hudText();
  };
  const struck = () => {
    if (safe > 0) return;
    streak = 0;
    rings.push({ x: px, y: py(), t: performance.now(), round: false });
    if (shield) { shield = false; safe = 0.6; return; }
    lives--; safe = 1.5;
    hudText();
    if (lives <= 0) end(false);
  };

  let shownCombo = 0;
  const hudCombo = () => { if (v2 && mult() !== shownCombo) { shownCombo = mult(); comboEl.textContent = pqUi('defCombo', { n: shownCombo }); } };

  const step = (dt: number) => {
    // The mark moves in every state but the last two, so the keys can be tried before the start.
    if (state !== 'over' && state !== 'won' && respawn <= 0) {
      // The keys, or a finger on the field: the mark goes to where the finger is, a little faster than the keys take it.
      const go = (keys.has('ArrowRight') ? 1 : 0) - (keys.has('ArrowLeft') ? 1 : 0);
      const by = aim === null ? go * SPEED * dt : Math.max(-SPEED * 1.6 * dt, Math.min(SPEED * 1.6 * dt, aim - px));
      px = Math.min(FW - 18, Math.max(18, px + by));
    }
    if (state === 'intro' && since > 1.4) enter('play');
    if (state !== 'play') return;
    if (v3) { step3(dt); return; }
    clock += dt; wt += dt;
    const L = lv(), y0 = py();
    cool -= dt; safe -= dt;
    if (firing() && cool <= 0) { bullets.push({ x: px, y: y0 - 22, vy: -BULLET }); cool = COOLDOWN; }

    // The agents shoot: a coder if there is one in the formation, or else a knot.
    fireIn -= dt;
    if (fireIn <= 0) {
      const inForm = enemies.filter((e) => e.mode === 'form');
      const from = inForm.filter((e) => e.kind === 'coder');
      const pool = from.length ? from : inForm.filter((e) => e.kind === 'knot');
      if (pool.length) { const [x, y] = at(pool[Math.floor(Math.random() * pool.length)]); shots.push({ x, y: y + 14, vy: L.shot }); }
      fireIn = L.fire * (0.6 + Math.random() * 0.8);
    }
    // A loop dives.
    if (L.dive) {
      diveIn -= dt;
      if (diveIn <= 0) {
        const loops = enemies.filter((e) => e.kind === 'loop' && e.mode === 'form');
        if (loops.length) { const e = loops[Math.floor(Math.random() * loops.length)]; [e.x, e.y] = at(e); e.mode = 'dive'; e.t = 0; }
        diveIn = L.dive * (0.7 + Math.random() * 0.6);
      }
    }
    for (const e of enemies) {
      if (e.mode === 'dive') {
        e.t += dt;
        e.y += 190 * dt;
        e.x += (Math.sign(px - e.x) * 70 + Math.cos(e.t * 5) * 90) * dt;
        if (e.y > CH + 30) { if (e.once) { enemies = enemies.filter((o) => o !== e); continue; } e.y = -30; e.mode = 'return'; }
        else if (Math.abs(e.x - px) < 24 && Math.abs(e.y - y0) < 26) { const [x, y] = [e.x, e.y]; kill(e, x, y); struck(); }
      } else if (e.mode === 'return') {
        const [tx, ty] = at(e), d = Math.hypot(tx - e.x, ty - e.y);
        if (d < 6) e.mode = 'form';
        else { e.x += ((tx - e.x) / d) * 240 * dt; e.y += ((ty - e.y) / d) * 240 * dt; }
      } else if (at(e)[1] >= y0 - 34) { end(false); return; } // the formation has reached the mark
    }

    // The last enemy: it changes place, shoots in threes and sends loops down.
    if (boss) {
      boss.t += dt;
      if (boss.t >= BOSS_FLIP) { boss.t = 0; boss.site = boss.to; boss.to = (boss.site + 1 + Math.floor(Math.random() * (BOSS_SITES - 1))) % BOSS_SITES; }
      const [bx, by] = bossAt(boss.site);
      boss.fire -= dt;
      if (boss.fire <= 0) { for (const vx of [-70, 0, 70]) shots.push({ x: bx, y: by + 30, vy: L.shot, vx }); boss.fire = 1; }
      boss.send -= dt;
      if (boss.send <= 0) { for (const dx of [-22, 22]) enemies.push({ kind: 'loop', col: 0, row: 0, hp: 1, phase: 0, mode: 'dive', x: bx + dx, y: by + 20, t: Math.random() * 3, once: true }); boss.send = 5; }
    }

    // The mark's shots: a block stops one; so does an enemy, but for a qubit's faint place. A shot
    // that hits nothing ends the run of hits.
    bullets = bullets.filter((b) => {
      b.y += b.vy * dt;
      if (b.y < -12) { streak = 0; return false; }
      if (blocked(b.x, b.y)) { streak = 0; rings.push({ x: b.x, y: b.y, t: performance.now(), round: false }); return false; }
      if (boss) { const [x, y] = bossAt(boss.site); if (Math.abs(b.x - x) < 30 && Math.abs(b.y - y) < 24) { streak++; hitBoss(1); return false; } }
      for (const e of enemies) {
        const [x, y] = e.mode === 'form' ? at(e, e.kind === 'qubit' ? where(e)[0] : 0) : [e.x, e.y];
        if (Math.abs(b.x - x) > 16 || Math.abs(b.y - y) > 14) continue;
        streak++;
        if (--e.hp <= 0) kill(e, x, y); else { rings.push({ x, y, t: performance.now(), round: false }); scatter(x, y, 4); }
        return false;
      }
      return true;
    });
    // leanVM's line: up the field, through the blocks, to the first row it meets (or the last enemy).
    if (agg) {
      agg.y -= BULLET * 0.8 * dt;
      const y = agg.y, row = enemies.filter((e) => e.mode === 'form' && Math.abs(at(e)[1] - y) < 14);
      if (row.length) {
        for (const e of row) { const [ex, ey] = at(e, e.kind === 'qubit' ? where(e)[0] : 0); if (--e.hp <= 0) kill(e, ex, ey); else rings.push({ x: ex, y: ey, t: performance.now(), round: false }); }
        agg = null;
      } else if (boss && Math.abs(bossAt(boss.site)[1] - y) < 20) { hitBoss(4); agg = null; }
      else if (y < -10) agg = null;
    }
    // The agents' shots.
    shots = shots.filter((s) => {
      s.y += s.vy * dt; s.x += (s.vx ?? 0) * dt;
      if (s.y > CH + 12 || blocked(s.x, s.y)) return false;
      if (Math.abs(s.x - px) < 13 && Math.abs(s.y - y0) < 20) { struck(); return false; }
      return true;
    });
    if (state !== 'play') return;
    if (pickup) {
      pickup.y += 100 * dt;
      if (Math.abs(pickup.x - px) < 24 && Math.abs(pickup.y - y0) < 28) { if (pickup.vm) agg = { y: y0 - 30 }; else shield = true; pickup = null; }
      else if (pickup.y > CH + 20) pickup = null;
    }
    hudCombo();
    if (boss || enemies.length) return;
    // The formation is gone: the level's next one, then (V2's last level) the last enemy, then the next level.
    if (wave + 1 < L.waves.length) startWave(wave + 1);
    else if (L.boss && !bossDone) boss = { hp: BOSS_HP, site: 0, to: 2, t: 0, fire: 1.5, send: 4 };
    else nextLevel();
  };

  // ---- V3 --------------------------------------------------------------------------------------------
  /** Every slot of the formation: a qubit takes two columns. */
  const slots = () => V3.rows.flatMap((kind, row) => Array.from({ length: kind === 'qubit' ? cols / 2 : cols }, (_, i) => ({ kind, row, col: kind === 'qubit' ? i * 2 : i })));
  const enlist = (sl: { kind: Kind; row: number; col: number }, flying: boolean): Enemy => ({ kind: sl.kind, col: sl.col, row: sl.row, hp: 1, phase: Math.random() * 3, mode: 'form', x: 0, y: 0, t: flying ? 1 : 0 });
  /** The gaps the next wave fills: outermost columns first, then from the top row down. */
  const plan = () => {
    const taken = new Set(enemies.map((e) => e.row * 100 + e.col));
    const out = (sl: { kind: Kind; col: number }) => Math.min(sl.col, cols - (sl.kind === 'qubit' ? 2 : 1) - sl.col);
    return slots().filter((sl) => !taken.has(sl.row * 100 + sl.col)).sort((a, b) => out(a) - out(b) || a.row - b.row).slice(0, Math.max(V3.fillMin, V3.fill - V3.fillLess * waves));
  };
  const startLevel3 = (n: number) => {
    level = n; clock = 0; wt = 0;
    tMax = tune(V3.timerMax, n); back = tune(V3.back, n); timer = tMax;
    waves = 0; arrive = 0; fx = 0; fy = n * V3.drop; dir = 1; stepIn = V3.baseStep;
    enemies = slots().map((sl) => enlist(sl, false)); total = enemies.length;
    bullets = []; shots = []; rings = []; parts = []; pops = []; pickup = null; boss = null; agg = null;
    chip = null; chipIn = V3.chipEvery[0] + Math.random() * (V3.chipEvery[1] - V3.chipEvery[0]);
    fireIn = tune(V3.fire, n);
    // The covers, whole again: evenly across the field, over the mark.
    const c = V3.cover, w = c.cols * c.pitch;
    covers = Array.from({ length: c.n }, (_, i) => ({ x: (FW * (i + 0.5)) / c.n - w / 2, y: py() - 100, cells: new Uint8Array(c.cols * c.rows).fill(1) }));
    hudText();
    enter('intro');
  };
  /** Wear the covers away round (x, y), `r` px each way. True if there was anything there. */
  const bite = (x: number, y: number, rx: number, ry = rx) => {
    const c = V3.cover;
    let any = false;
    for (const cv of covers) {
      if (x < cv.x - rx || x > cv.x + c.cols * c.pitch + rx || y < cv.y - ry || y > cv.y + c.rows * c.pitch + ry) continue;
      for (let i = 0; i < cv.cells.length; i++) {
        if (!cv.cells[i]) continue;
        const dx = cv.x + ((i % c.cols) + 0.5) * c.pitch - x, dy = cv.y + (Math.floor(i / c.cols) + 0.5) * c.pitch - y;
        if (Math.abs(dx) <= rx && Math.abs(dy) <= ry) { cv.cells[i] = 0; any = true; }
      }
    }
    return any;
  };
  /** Is there cover at (x, y)? */
  const covered = (x: number, y: number) => {
    const c = V3.cover;
    return covers.some((cv) => { const i = Math.floor((x - cv.x) / c.pitch), j = Math.floor((y - cv.y) / c.pitch); return i >= 0 && i < c.cols && j >= 0 && j < c.rows && cv.cells[j * c.cols + i] === 1; });
  };
  /** A shot that went from y0 to y1 at x: if it met cover on the way, the cover is worn there. */
  const meets = (x: number, y0: number, y1: number) => {
    const n = Math.max(1, Math.ceil(Math.abs(y1 - y0) / 3));
    for (let i = 1; i <= n; i++) { const y = y0 + ((y1 - y0) * i) / n; if (covered(x, y)) { bite(x, y, V3.cover.bite); return true; } }
    return false;
  };
  const addTime = (s: number, limit: number, x: number, y: number) => {
    timer = Math.max(timer, Math.min(limit, timer + s));
    pops.push({ x, y, t: performance.now(), text: `+${Number(s.toFixed(2))}` });
  };
  const kill3 = (e: Enemy, x: number, y: number) => {
    enemies = enemies.filter((o) => o !== e);
    score += V3.points[e.row]; kills++;
    rings.push({ x, y, t: performance.now(), round: e.kind === 'qubit' });
    addTime(back, tMax, x, y);
    hudText();
  };
  const struck3 = () => {
    if (safe > 0) return;
    rings.push({ x: px, y: py(), t: performance.now(), round: false });
    lives--;
    hudText();
    if (lives <= 0) { end(false); return; }
    // A short wait for the mark to come back, with the field clear of shots; the timer waits too.
    respawn = V3.respawn; safe = V3.respawn + 1; shots = []; bullets = [];
  };
  const step3 = (dt: number) => {
    const y0 = py();
    safe -= dt;
    if (respawn > 0) { respawn -= dt; return; }
    clock += dt; wt += dt;
    cool -= dt;
    if (firing() && cool <= 0 && bullets.length < V3.bullets) { bullets.push({ x: px, y: y0 - 22, vy: -BULLET }); cool = V3.cooldown; }
    for (const e of enemies) if (e.t > 0) e.t = Math.max(0, e.t - dt / V3.arrive);

    // The march: a step sideways, or at a wall a step down and a turn. The fewer are left, the sooner the next.
    stepIn -= dt;
    if (stepIn <= 0) {
      stepIn = Math.max(V3.minStep, V3.baseStep * (enemies.length / total) ** V3.curve);
      const lo = Math.min(...enemies.map((e) => e.col)), hi = Math.max(...enemies.map((e) => e.col + (e.kind === 'qubit' ? 1 : 0)));
      const edge = FW / 2 + fx + ((dir > 0 ? hi : lo) - (cols - 1) / 2) * SX + dir * (18 + V3.stepX);
      if (edge > FW - 6 || edge < 6) { fy += V3.drop; dir = -dir; } else fx += dir * V3.stepX;
    }
    // The timer: it waits while a wave flies in. Out of time: a step down, and the gaps are filled.
    if (arrive > 0) arrive -= dt; else timer -= dt;
    if (timer <= 0) {
      const gaps = plan();
      fy += V3.drop;
      for (const sl of gaps) enemies.push(enlist(sl, true));
      waves++; timer = tMax; arrive = V3.arrive; waveAt = performance.now();
    }
    for (const e of enemies) {
      const [x, y] = at(e);
      if (!e.t && y >= y0 - 30) { end(false); return; } // the formation has reached the mark
      bite(x + (e.kind === 'qubit' ? SX / 2 : 0), y, e.kind === 'qubit' ? 16 + SX / 2 : 16, 13);
    }

    // The formation shoots: from the lowest of a column, one time in three the column nearest the mark.
    fireIn -= dt;
    if (fireIn <= 0 && shots.length < V3.maxShots) {
      const lowest = new Map<number, Enemy>();
      for (const e of enemies) { if (e.t) continue; const o = lowest.get(e.col); if (!o || e.row > o.row) lowest.set(e.col, e); }
      const from = [...lowest.values()].map((e) => ({ e, p: at(e, e.kind === 'qubit' ? where(e)[0] : 0) }));
      if (from.length) {
        const near = Math.random() < 1 / 3;
        const one = near ? from.reduce((a, b) => (Math.abs(b.p[0] - px) < Math.abs(a.p[0] - px) ? b : a)) : from[Math.floor(Math.random() * from.length)];
        shots.push({ x: one.p[0], y: one.p[1] + 14, vy: V3.shot + 20 * level });
      }
      fireIn = tune(V3.fire, level) * (0.7 + Math.random() * 0.6);
    }
    // The chip crosses the top.
    if (chip) { chip.x += chip.dir * V3.chipSpeed * dt; if (chip.x < -40 || chip.x > FW + 40) chip = null; }
    else if ((chipIn -= dt) <= 0) { const d = Math.random() < 0.5 ? 1 : -1; chip = { x: d > 0 ? -30 : FW + 30, dir: d }; chipIn = V3.chipEvery[0] + Math.random() * (V3.chipEvery[1] - V3.chipEvery[0]); }

    bullets = bullets.filter((b) => {
      const from = b.y;
      b.y += b.vy * dt;
      if (b.y < -12 || meets(b.x, from, b.y)) return false;
      if (chip && Math.abs(b.x - chip.x) < 18 && Math.abs(b.y - 42) < 16) {
        score += V3.chipScores[Math.floor(Math.random() * V3.chipScores.length)];
        rings.push({ x: chip.x, y: 42, t: performance.now(), round: false });
        addTime(V3.chipTime, tMax * V3.over, chip.x, 42);
        chip = null;
        hudText();
        return false;
      }
      for (const e of enemies) {
        const [x, y] = at(e, e.kind === 'qubit' ? where(e)[0] : 0);
        if (Math.abs(b.x - x) > 16 || Math.abs(b.y - y) > 14) continue;
        kill3(e, x, y);
        return false;
      }
      return true;
    });
    shots = shots.filter((s) => {
      const from = s.y;
      s.y += s.vy * dt;
      if (s.y > CH + 12 || meets(s.x, from, s.y)) return false;
      if (Math.abs(s.x - px) < 13 && Math.abs(s.y - y0) < 20) { struck3(); return false; }
      return true;
    });
    if (state !== 'play' || enemies.length) return;
    // Cleared: the seconds left score, twice over if no wave came. Then the next level.
    bonus = Math.floor(Math.max(0, timer)) * 100 * (waves ? 1 : 2);
    score += bonus;
    if (level + 1 < V3.levels) startLevel3(level + 1); else end(true);
  };
  /** V3's part of the picture under the enemies: the timer's bar, the covers, the chip, the places a wave will fill. */
  const draw3 = (now: number) => {
    // The bar: the accent, amber under half, and in the last seconds red, dashed and flashing. What is past full is a thin line under it, in the ink.
    // Its label is to its left, set as the bar of labels above is.
    const label = pqUi('defReinforcements').toLocaleUpperCase(pqLang());
    ctx.font = hudFont; ctx.letterSpacing = hudSpacing; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = second;
    ctx.fillText(label, 20, 15.5);
    ctx.textBaseline = 'alphabetic';
    barX = 20 + ctx.measureText(label).width + 12;
    const x0 = barX, w = FW - 20 - barX, f = Math.max(0, timer / tMax), warn = timer <= V3.warn && state === 'play';
    ctx.strokeStyle = second; ctx.lineWidth = 0.75;
    ctx.strokeRect(x0, 12, w, 6);
    ctx.fillStyle = warn ? red : f < 0.5 ? amber : accent;
    if (warn) {
      ctx.globalAlpha = reduced || Math.floor(now / 160) % 2 ? 1 : 0.35;
      for (let x = 0; x < w * f; x += 8) ctx.fillRect(x0 + x, 12, Math.min(5, w * f - x), 6);
      ctx.globalAlpha = 1;
    } else ctx.fillRect(x0, 12, w * Math.min(1, f), 6);
    if (f > 1) { ctx.fillStyle = ink; ctx.fillRect(x0, 20, w * Math.min(1, (f - 1) / (V3.over - 1)), 2); }
    // The places the wave will fill, where they will be once the formation has dropped.
    if (warn && arrive <= 0) {
      ctx.strokeStyle = red; ctx.lineWidth = 1; ctx.setLineDash([3, 3]);
      for (const sl of plan()) {
        const x = FW / 2 + fx + (sl.col - (cols - 1) / 2) * SX, y = V3.top + sl.row * SY + fy + V3.drop;
        ctx.beginPath();
        if (sl.kind === 'qubit') { ctx.arc(x, y, 12, 0, TAU); ctx.moveTo(x + SX + 12, y); ctx.arc(x + SX, y, 12, 0, TAU); } else ctx.rect(x - 14, y - 10, 28, 20);
        ctx.stroke();
      }
      ctx.setLineDash([]);
    }
    ctx.fillStyle = ink;
    const c = V3.cover;
    for (const cv of covers) for (let i = 0; i < cv.cells.length; i++) if (cv.cells[i]) ctx.fillRect(cv.x + (i % c.cols) * c.pitch, cv.y + Math.floor(i / c.cols) * c.pitch, c.pitch - 1, c.pitch - 1);
    if (chip) stamp('chip', chip.x, 42);
  };
  /** Over everything: the time each shot enemy adds, flying to the bar. */
  const drawPops = (now: number) => {
    ctx.font = hudFont; ctx.letterSpacing = hudSpacing; ctx.textAlign = 'center'; ctx.fillStyle = ink;
    const tx = barX + (FW - 20 - barX) * Math.min(1, Math.max(0, timer / tMax));
    pops = pops.filter((p) => {
      const v = (now - p.t) / 700;
      if (v >= 1) return false;
      const e = v * v;
      ctx.globalAlpha = 1 - e;
      ctx.fillText(p.text, p.x + (tx - p.x) * e, p.y - 16 + (26 - (p.y - 16)) * e);
      return true;
    });
    ctx.globalAlpha = 1;
  };

  const draw = (now: number) => {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, CW, CH);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.fillStyle = second;
    for (const s of stars) { ctx.globalAlpha = s.a; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, TAU); ctx.fill(); }
    ctx.globalAlpha = 1;
    ctx.translate(OX, 0);
    // The field's edges, where the screen is wider than it.
    if (OX > 0) { ctx.strokeStyle = second; ctx.lineWidth = 0.75; ctx.setLineDash([2, 2]); for (const x of [0, FW]) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, CH); ctx.stroke(); } ctx.setLineDash([]); }
    const y0 = py();
    if (state === 'ready') { stamp('mark', px, y0); return; }
    // A wave has just come (V3): the field's edges flash, and the field shakes.
    const hit = v3 ? (now - waveAt) / 400 : 1;
    if (hit < 1) {
      ctx.strokeStyle = red; ctx.lineWidth = 3; ctx.globalAlpha = 1 - hit;
      for (const x of [1.5, FW - 1.5]) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, CH); ctx.stroke(); }
      ctx.globalAlpha = 1;
      if (!reduced) ctx.translate(0, Math.sin(now / 16) * 4 * (1 - hit));
    }
    if (v3) draw3(now);

    // The rails and their blocks.
    if (!v3) lv().chains.forEach((_, i) => {
      const bs = blocks(i);
      ctx.strokeStyle = second; ctx.lineWidth = 0.75; ctx.setLineDash([2, 2]);
      ctx.beginPath(); ctx.moveTo(0, bs[0][1]); ctx.lineTo(FW, bs[0][1]); ctx.stroke();
      ctx.setLineDash([]);
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, FW, CH); ctx.clip();
      for (const [x, y] of bs) stamp('block', x, y);
      ctx.restore();
    });
    if (pickup) stamp(pickup.vm ? 'chip' : 'padlock', pickup.x, pickup.y);

    // The enemies. In the level's first moments they fade in.
    const fadeIn = Math.min(1, (state === 'intro' ? since : wt + 0.1) / 0.8);
    /** A qubit's atom: two orbits crossed at 60 degrees either side of upright, turning, round a dot. */
    const atom = (x: number, y: number, a: number, turn: number) => {
      ctx.strokeStyle = ink; ctx.fillStyle = ink; ctx.lineWidth = 1;
      ctx.globalAlpha = a * fadeIn;
      for (const tilt of [-1.0472, 1.0472]) { ctx.beginPath(); ctx.ellipse(x, y, 13, 5, turn + tilt, 0, TAU); ctx.stroke(); }
      ctx.beginPath(); ctx.arc(x, y, 2.6, 0, TAU); ctx.fill();
    };
    for (const e of enemies) {
      if (e.kind === 'qubit') {
        const [site, u] = where(e), turn = reduced ? 0 : clock * 1.4 + e.phase;
        const [gx, gy] = at(e, 1 - site), [x, y] = at(e, site);
        // The faint one brightens, flickering, as the change comes.
        atom(gx, gy, u > 0.82 ? (Math.sin(now / 28) > 0 ? 0.6 : 0.25) : 0.2, turn);
        atom(x, y, 1, turn);
        ctx.globalAlpha = 1;
        continue;
      }
      const [x, y] = e.mode === 'form' ? at(e) : [e.x, e.y];
      ctx.globalAlpha = fadeIn;
      stamp(e.kind === 'knot' && e.hp < 2 ? 'knotHit' : e.kind, x, y);
    }
    ctx.globalAlpha = 1;

    // The last enemy: a large atom at each of its places, plain in one; the place it goes to next
    // flickers as the change comes. Over it, what it has left.
    if (boss) {
      const b = boss;
      for (let i = 0; i < BOSS_SITES; i++) {
        const [x, y] = bossAt(i), here = i === b.site;
        ctx.globalAlpha = here ? 1 : i === b.to && b.t > BOSS_FLIP * 0.75 ? (Math.sin(now / 28) > 0 ? 0.6 : 0.25) : 0.14;
        ctx.strokeStyle = ink; ctx.lineWidth = 1.25;
        const turn = reduced ? 0 : clock * 0.9;
        for (const tilt of [0, 1.0472, -1.0472]) { ctx.beginPath(); ctx.ellipse(x, y, 34, 12, turn + tilt, 0, TAU); ctx.stroke(); }
        circle(ctx, x, y, 8); paint(ctx, here ? 'dots' : 'bg', 'sil');
        circle(ctx, x, y, 3); paint(ctx, 'solid', null);
      }
      ctx.globalAlpha = 1;
      ctx.strokeStyle = second; ctx.lineWidth = 0.75;
      ctx.beginPath(); ctx.moveTo(FW / 2 - 80, 36); ctx.lineTo(FW / 2 + 80, 36); ctx.stroke();
      ctx.strokeStyle = accent; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(FW / 2 - 80, 36); ctx.lineTo(FW / 2 - 80 + 160 * Math.max(0, b.hp / BOSS_HP), 36); ctx.stroke();
    }
    // leanVM's line.
    if (agg) {
      ctx.strokeStyle = accent; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, agg.y); ctx.lineTo(FW, agg.y); ctx.stroke();
      ctx.lineWidth = 1; ctx.globalAlpha = 0.5; ctx.setLineDash([3, 3]);
      ctx.beginPath(); ctx.moveTo(0, agg.y + 7); ctx.lineTo(FW, agg.y + 7); ctx.stroke();
      ctx.setLineDash([]); ctx.globalAlpha = 1;
    }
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

    // Shots: the mark's are short lines in the accent; an agent's is a square with a dashed tail.
    ctx.strokeStyle = accent; ctx.lineWidth = 2;
    for (const b of bullets) { ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x, b.y + 9); ctx.stroke(); }
    ctx.strokeStyle = ink; ctx.fillStyle = ink; ctx.lineWidth = 1.2;
    for (const s of shots) {
      ctx.setLineDash([3, 3]);
      ctx.beginPath(); ctx.moveTo(s.x, s.y - 4); ctx.lineTo(s.x, s.y - 20); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillRect(s.x - 2.2, s.y - 2.2, 4.4, 4.4);
    }

    // The mark: it blinks while it cannot be hit. Round it, the field, when it is up.
    if (state !== 'over' && respawn <= 0 && (safe <= 0 || Math.floor(now / 90) % 2 === 0)) stamp('mark', px, y0);
    if (shield && state !== 'over') {
      ctx.strokeStyle = accent; ctx.lineWidth = 1;
      ctx.globalAlpha = reduced ? 0.8 : 0.55 + 0.35 * Math.sin(now / 380);
      ctx.beginPath(); ctx.moveTo(px, y0 - 34); ctx.lineTo(px + 26, y0 + 1); ctx.lineTo(px, y0 + 34); ctx.lineTo(px - 26, y0 + 1); ctx.closePath(); ctx.stroke();
      ctx.globalAlpha = 1;
    }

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
    if (v3) drawPops(now);
  };

  // ---- Layout, the loop and the keys ------------------------------------------------------------------
  const layout = () => {
    const was = FW;
    CW = canvas.clientWidth; CH = canvas.clientHeight;
    if (!CW || !CH) return;
    const d = Math.min(window.devicePixelRatio || 1, 2);
    if (d !== dpr) { dpr = d; sprites.clear(); }
    canvas.width = Math.round(CW * dpr); canvas.height = Math.round(CH * dpr);
    FW = Math.min(CW, FIELD_MAX); OX = (CW - FW) / 2;
    if (state === 'ready') cols = fit(); // set before a game, and kept through it
    px = was ? Math.min(FW - 18, Math.max(18, (px * FW) / was)) : FW / 2;
    const n = Math.max(40, Math.min(220, Math.round((CW * CH) / 6000)));
    stars = Array.from({ length: n }, () => ({ x: Math.random() * CW, y: Math.random() * CH, r: 0.5 + Math.random() * 0.9, a: 0.12 + Math.random() * 0.4, v: 5 + Math.random() * 12 }));
  };

  let raf = 0, last = 0;
  const frame = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000 || 0);
    last = now;
    since += dt;
    if (!reduced) for (const s of stars) s.y = (s.y + s.v * dt) % CH;
    if (CW && CH) { step(dt); draw(now); }
    raf = requestAnimationFrame(frame);
  };

  const GAME_KEYS = ['ArrowLeft', 'ArrowRight', 'Space'];
  const onKeyDown = (e: KeyboardEvent) => {
    if (!GAME_KEYS.includes(e.code) || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    keys.add(e.code);
    // Space starts a game, and another once one has ended (not at once, so a held key does not).
    if (e.code === 'Space' && !e.repeat && (state === 'ready' || ((state === 'over' || state === 'won') && since > 0.6))) { cols = fit(); newGame(); }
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
      if (state === 'ready' || ((state === 'over' || state === 'won') && since > 0.6)) { cols = fit(); newGame(); }
    } else if (aim === null) return;
    aim = e.clientX - canvas.getBoundingClientRect().left - OX;
  };
  const offFinger = (e: PointerEvent) => { if (e.pointerType !== 'mouse') aim = null; };
  canvas.addEventListener('pointerdown', onFinger);
  canvas.addEventListener('pointermove', onFinger);
  canvas.addEventListener('pointerup', offFinger);
  canvas.addEventListener('pointercancel', offFinger);
  closeBtn.addEventListener('click', () => el.close());
  el.addEventListener('close', () => {
    cancelAnimationFrame(raf);
    watch.disconnect();
    removeEventListener('blur', onBlur);
    removeEventListener('themechange', onTheme);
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
}
