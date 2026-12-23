// Q-Day: every balance number, and the two boards. The values were tuned with the simulated
// players in sim.test.ts: changing one shifts their results.

export const TUNE = {
  qday: 100,                     // seconds from the first new lock until the quantum computer lands
  storm: { atoms: 12, squads: 6, gap: { atom: 0.9, squad: 1.7 }, hp: 0.7, max: 26 }, // what comes with it and how far apart, and the longest that can last
  stageAt: [0, 20, 44],         // when each platform joins: accounts, validators, data
  health: 12, hurt: { atom: 3, cube: 1 },
  start: 7, beat: 1.7,          // blocks in hand, and seconds between blocks from the live chain
  pay: { atom: 0.8, cube: 0.12 }, // blocks for stopping a threat
  cost: { sig: 3, press: 4, tree: 3, hard: 3 },
  old: { range: 1.7, every: 1.1, dmg: 0.7, slow: 1 },      // old locks still work, but only on cubes
  sig: { range: 2.35, every: 0.46, dmg: 1, slow: 1 },
  press: { range: 1.55, every: 1.55, dmg: 2.4, slow: 1 },
  tree: { range: 2.15, every: 0.9, dmg: 0.5, slow: 0.6 },
  hard: { range: 0.3, speed: 0.72, dmg: 1.25, slow: 0.46 }, // what hardening adds
  hp: { atom: [17, 42], cube: [5.4, 11.5] },                // from the first second to the last
  speed: { atom: 1.5, cube: 2.1 }, rush: 1.9,               // rush: how much faster everything is in the last storm
  every: [2.5, 1.2],            // seconds between arrivals
  squad: [2, 6],                // cubes in a squad
  drill: 5,                     // seconds one cube needs to break a new lock; each extra one saves 0.6
  ray: 1.7,                     // with every lock hardened, how close a threat gets before the glyph's ray takes it
  mercy: { gap: 1.4, hp: 0.65 }, // a hurt glyph stretches the gaps and softens what comes, so one bad minute is not the end
};

export const KINDS = ['sig', 'press', 'tree'] as const;
export type Kind = (typeof KINDS)[number];
export type Tool = Kind | 'hard';
export const TOOLS: Tool[] = [...KINDS, 'hard'];

type Pt = [number, number];
export type Lane = { p: Pt[]; s: number[]; len: number };
export type Layout = {
  tall: boolean;
  nx: number; ny: number;
  /** Each platform's corner, in world units. */
  org: Pt[];
  /** The direction a platform slides in from. */
  from: Pt;
  /** The glyph, on its own plate past the last ring, so it never hides a lock. */
  core: Pt;
  /** The four locks on a platform, from its corner. */
  spots: Pt[];
  /** The middle of the two locks that float apart, and where they dock. */
  stray: { at: Pt; dock: Pt };
  lanes: Lane[];
  /** Distances left to the glyph where each platform's ring begins, and where threats enter it. */
  split: number[]; enter: number[];
};

const GAP = 0.35;
/** Three platforms in a row, each a ring of two lanes around its locks. Phones stack 4 x 4 platforms
 *  down the screen; wider screens run 5 x 4 platforms along one diagonal. */
export function layoutFor(tall: boolean): Layout {
  const g = GAP, nx = tall ? 4 : 5, ny = 4;
  const org: Pt[] = [0, 1, 2].map((k) => (tall ? [-k * (nx + g), -k * (ny + g)] : [-k * (nx + g), 0]));
  const core: Pt = tall ? [4.62, 4.62] : [5.95, 2];
  const lanes = [0, 1].map((L) => {
    const p: Pt[] = [];
    for (const k of [2, 1, 0]) {
      const [x, y] = org[k];
      if (tall) p.push([x + 0.5, y + 0.5], L ? [x + 3.5, y + 0.5] : [x + 0.5, y + 3.5], [x + 3.5, y + 3.5]);
      else p.push([x + 0.5, y + 2], [x + 0.5, y + (L ? 0.5 : 3.5)], [x + 4.5, y + (L ? 0.5 : 3.5)], [x + 4.5, y + 2]);
    }
    p.push(core);
    p.unshift(tall ? [p[0][0] - 1.1, p[0][1] - 1.1] : [p[0][0] - 1.4, p[0][1]]);
    const s = [0];
    for (let i = 1; i < p.length; i++) s.push(s[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
    return { p, s, len: s[s.length - 1] };
  });
  const len = lanes[0].len, at = (i: number) => len - lanes[0].s[i], n = tall ? 3 : 4;
  const split = [at(1 + 2 * n), at(1 + n), at(1)];
  return {
    tall, nx, ny, org, core, lanes, split,
    from: tall ? [-1, -1] : [-1, 0],
    spots: tall ? [[1.5, 1.5], [2.5, 1.5], [1.5, 2.5], [2.5, 2.5]] : [[1.5, 1.5], [3.5, 1.5], [1.5, 2.5], [3.5, 2.5]],
    stray: tall ? { at: [-2.9, -6.05], dock: [-2.9, -4.9] } : { at: [-2.9, -1.75], dock: [-2.9, -0.55] },
    enter: split.map((d) => d + (tall ? 1.4 : 1.2)),
  };
}

/** Where something is on lane L with d still to go. */
export function spot(LAY: Layout, L: number, d: number): Pt {
  const l = LAY.lanes[L], s = Math.max(0, Math.min(l.len, l.len - d));
  let i = 1;
  while (i < l.s.length - 1 && l.s[i] < s) i++;
  const f = (s - l.s[i - 1]) / (l.s[i] - l.s[i - 1] || 1), a = l.p[i - 1], b = l.p[i];
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
}
/** Whether the two lanes are in different places with d still to go. */
export const apart = (LAY: Layout, d: number) => { const a = spot(LAY, 0, d), b = spot(LAY, 1, d); return Math.hypot(a[0] - b[0], a[1] - b[1]) > 0.25; };
