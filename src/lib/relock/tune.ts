// Relock: every balance number, and the two boards. The values were tuned with the simulated players
// in sim.test.ts: changing one shifts their results. There is no clock: a run is lost only
// when too many locks are broken at once.

export const TUNE = {
  broken: 8,                    // this many broken locks at once ends the run
  cap: [5, 6, 8],               // the most locks one drag can take, per platform: a proof holds more as the work goes on
  press: [0.25, 0.22, 0.2],     // seconds the work takes per lock, per platform: a released line is pressed lock by lock
  batch: 4,                     // a drag this long comes out hardened
  size: [5, 5, 6, 5],           // a platform's locks across and deep: on a phone, then on a wider screen
  mend: 2,                      // a broken lock takes this many times as long to press as an old one
  first: 1,                     // seconds from the first replaced lock to the first atom
  atomEvery: [8, 0.13],         // seconds between atoms, from no pressure to full pressure
  atomFall: [4.5, 0.9],         // seconds an atom takes to land
  hunt: 0.9,                    // at full heat, the share of atoms that aim at a lock in a released line
  squadEvery: [11, 0.9],        // seconds between squads
  drill: 5.4,                   // seconds a squad of three needs to open a lock
  // Pressure follows pace: heat rises with each replaced lock and falls with time (and with each broken
  // lock), so quick play meets a storm and a slow first run is not punished twice.
  heatUp: 0.1, heatDown: 0.04, cool: 0.1, calm: 0.3,
  lead: 0.7,                    // the share of pressure that is there from the first platform (the rest comes with progress)
  mercy: 0.35,                  // each broken lock stretches the gap to the next threat by this much
};

export type Layout = {
  tall: boolean;
  nx: number; ny: number;
  /** The diamond's cell on the first platform. */
  core: [number, number];
  /** Each platform's corner, in world units. */
  org: [number, number][];
  /** The direction each platform slides in from. */
  from: [number, number][];
};

const GAP = 0.35;
/** Phones stack three 5 x 5 platforms; wider screens fold three 6 x 5 platforms into an L. */
export const layoutFor = (tall: boolean): Layout => tall
  ? grid(tall, TUNE.size[0], TUNE.size[1], [[0, 0], [1, 1], [2, 2]], [[0, 0], [1, 1], [1, 1]])
  : grid(tall, TUNE.size[2], TUNE.size[3], [[0, 0], [0, 1], [1, 0]], [[0, 0], [0, 1], [1, 0]]);
/** Three nx x ny platforms, each at its step (in platforms) from the first. */
function grid(tall: boolean, nx: number, ny: number, at: [number, number][], from: [number, number][]): Layout {
  return { tall, nx, ny, core: [Math.floor((nx - 1) / 2), Math.floor((ny - 1) / 2)], org: at.map(([i, j]) => [i * (nx + GAP), j * (ny + GAP)]), from };
}
