// Page headers (round 14): one isometric figure per page, in the site's one vocabulary (the chain is
// a train of blocks on rails, a milestone a gantry, a proof a press, a signature a standing sheet, an
// account a cabinet). Size M, shown at most 320px wide beside the page title; each plays once, has no
// readout and no words. Registered in index.ts; named in headers.json.
// No figure here draws data: tick positions, counts and lengths are composition only.
import { box, line, face, ethMark, sheet, type Face, type V3 } from '../lib/iso';
import { block, link, trainXs, trainRails, gantry, cabinet, sheetUp, press, ruler, token } from '../lib/iso-objects';
import { up, type Figure, type Part, type State } from './types';

const X = (dx: number, dz = 0): V3 => [dx, 0, dz];
const Y = (dy: number): V3 => [0, dy, 0];

/** Two rails `gauge` apart along a route of floor points that turns only along x or y. */
function railsOn(pts: [number, number][], gauge = 0.8, kind: 'detail' | 'draw' = 'detail'): Face {
  const d = [-1, 1].map((s) => pts.slice(1).map((q, i) => {
    const p = pts[i];
    const alongX = p[1] === q[1];
    const o: [number, number] = alongX ? [0, (s * gauge) / 2] : [(s * gauge) / 2, 0];
    return line([p[0] + o[0], p[1] + o[1], 0], [q[0] + o[0], q[1] + o[1], 0]);
  }).join('')).join('');
  return { k: kind, cls: 'rail', d };
}

// ---------------------------------------------------------------------------------------------
// /roadmap/: rails leave on one line, split into two tracks, each through a gantry, and rejoin at a
// platform carrying the Ethereum mark. A token takes one track to the platform.
const SPLIT = 2, GX = 5.5, JOIN = 9, PX = 10.5, TA = 0, TB = 3.6, MID = (TA + TB) / 2;
const roadmapParts: Part[] = [
  { id: 'rails', faces: [railsOn([[-2, MID], [SPLIT, MID], [SPLIT, TA], [JOIN, TA], [JOIN, MID], [PX, MID]]), railsOn([[SPLIT, MID], [SPLIT, TB], [JOIN, TB], [JOIN, MID]])], ctx: true },
  { id: 'gate-a', faces: gantry(GX, TA, 1.8, 2.2, 0.28), label: 'A gate on one track' },
  { id: 'gate-b', faces: gantry(GX, TB, 1.8, 2.2, 0.28), label: 'A gate on the other track' },
  { id: 'platform', faces: box(PX, MID - 1.4, 0, 2.6, 2.8, 0.5), label: 'The published target' },
  { id: 'mark', faces: [ethMark(PX + 1.3, MID - 1.1, 0.5, 3.2)], label: 'The published target' },
  { id: 'token', faces: token(-1.6, MID - 0.4), label: 'The work, moving' },
];
const tok = (v: V3, label: string, ms: number, lit: string[] = []): State => ({ label, move: { token: v }, lit, ms });
export const hdrRoadmap: Figure = {
  name: 'hdr-roadmap',
  focus: 'platform',
  title: 'Two tracks through two gates to one target',
  desc: 'Rails leave on one line and split into two tracks, each passing under a gantry. They rejoin at a platform that carries the Ethereum mark. Playing it moves a small token along one track, under its gantry, to the platform.',
  parts: roadmapParts,
  rest: { label: 'Two tracks, two gates, one target' },
  play: [
    tok(X(SPLIT + 1.2), 'To the split', 350),
    tok([SPLIT + 1.2, TA - MID, 0], 'Onto one track', 300),
    tok([JOIN + 0.8, TA - MID, 0], 'Under its gate', 650, ['gate-a']),
    tok(X(JOIN + 0.8), 'Back on one line', 300, ['gate-a']),
    tok(X(PX - 0.2), 'At the target', 400, ['token']),
  ],
};

// ---------------------------------------------------------------------------------------------
// /learn/ (explainers): two subjects on one bench, a frame transaction as a stack of slabs with two
// lamps, and the press that turns many signatures into one proof. Playing it opens each in turn.
const BW = 11, BD = 4.6, BT = 0.4;
const FW = 3.2, FD = 2.6, FT = 0.35, FG = 0.15;
const fz = (i: number) => BT + i * (FT + FG);
const LP = press(5.8, 1, 3, 2.6, 2.2, BT);
const learnParts: Part[] = [
  { id: 'bench', faces: box(0, 0, 0, BW, BD, BT), ctx: true },
  { id: 'act2', faces: box(0.8, 1, fz(0), FW, FD, FT), label: 'A frame transaction: act frames' },
  { id: 'act1', faces: box(0.8, 1, fz(1), FW, FD, FT), label: 'A frame transaction: act frames' },
  { id: 'check', faces: [...box(0.8, 1, fz(2), FW, FD, FT), ...box(1.4, 1.9, fz(2) + FT, 0.5, 0.5, 0.35), ...box(2.4, 1.9, fz(2) + FT, 0.5, 0.5, 0.35)], label: 'A frame transaction: the check frame and its lamps' },
  { id: 'tiles', faces: [0, 1, 2].flatMap((i) => box(6.4 + i * 0.7, 1.5, BT + 0.3, 0.55, 0.55, 0.12)), label: 'Signatures in' },
  { id: 'press', faces: LP.frame, label: 'leanVM: the press' },
  { id: 'head', faces: LP.head },
  { id: 'proof', faces: box(9.6, 1.7, BT, 0.9, 0.9, 0.4), label: 'One proof out' },
];
export const hdrLearn: Figure = {
  name: 'hdr-learn',
  focus: 'check',
  title: 'Two explainers on one bench',
  desc: 'A bench holds the subjects of the two explainers. One is a frame transaction, drawn as a stack of three thin slabs with two small lamps on top. The other is a press with a few signature tiles on its bed. Playing it lifts the check frame off the stack. Then the press comes down on the tiles, and one small slab, the proof, comes out.',
  parts: learnParts,
  rest: { label: 'Frames and leanVM', move: { proof: X(-2) }, hide: ['proof'] },
  play: [
    { label: 'The check frame lifts off', move: { check: up(1.2), act1: up(0.5), proof: X(-2) }, hide: ['proof'], lit: ['check'], ms: 600 },
    { label: 'The press comes down', move: { check: up(1.2), act1: up(0.5), head: up(-0.55), proof: X(-2) }, hide: ['proof', 'tiles'], ms: 500 },
    { label: 'One proof comes out', move: { check: up(1.2), act1: up(0.5) }, hide: ['tiles'], lit: ['proof'], ms: 600 },
  ],
};

// ---------------------------------------------------------------------------------------------
// /updates/: the record. A train runs along rails; beside it a floor ruler, and a marker stands up
// from the floor at each entry as the train passes it. The marks are not dated or to scale.
const MARKS = [1.2, 3.4, 5.6, 6.6, 7.4, 8.1];
const UT = trainXs(3, -1.5, 0.5);
const RY = 2.6;
const updatesParts: Part[] = [
  { id: 'rails', faces: [trainRails(-2.5, 12, 0)], ctx: true },
  { id: 'ruler', faces: [ruler(0, 10, RY, MARKS, 0.3)], ctx: true },
  ...MARKS.map((x, i): Part => ({ id: `m${i}`, faces: box(x - 0.15, RY - 0.15, 0, 0.3, 0.3, 1.1), clip: 'floor', label: 'An entry in the record' })),
  ...UT.map((x, i): Part => ({ id: `t${i}`, faces: [...block(x, 0), ...(i < UT.length - 1 ? [link(x, 0, 0.5)] : [])] as Face[], steady: true, label: 'The chain' })),
];
const ADV = 3.6;
const hiddenMarks = (n: number) => Object.fromEntries(MARKS.map((_, i) => [`m${i}`, up(i < n ? 0 : -1.2)] as [string, V3]));
const updState = (k: number): State => {
  const n = MARKS.filter((x) => x < UT[UT.length - 1] + 1.6 + k * ADV).length;
  return { label: 'Entry by entry', move: { ...hiddenMarks(n), ...Object.fromEntries(UT.map((_, i) => [`t${i}`, X(k * ADV)])) }, lit: n ? [`m${n - 1}`] : [], ms: 700, stagger: false };
};
export const hdrUpdates: Figure = {
  name: 'hdr-updates',
  focus: 't2',
  title: 'The record, entry by entry',
  desc: 'A short train of blocks on rails, the chain, runs beside a ruler on the floor. Playing it moves the train along. As the train passes each mark on the ruler, a small marker stands up from the floor, one per entry in the record. The marks are not dated or drawn to scale.',
  parts: updatesParts,
  rest: { ...updState(0), label: 'The record' },
  play: [1, 2].map(updState),
};

// ---------------------------------------------------------------------------------------------
// /events/: a station. A platform between two tracks; a short train arrives on each side, from
// opposite ends, and both stop at the platform.
const PL = { x: -1, y: 2, w: 9, d: 2 };
const BACK = 0, FRONT = PL.y + PL.d + 0.6;
const ev1 = trainXs(2, 0.2, 0.5), ev2 = trainXs(2, 3.6, 0.5);
const eventsParts: Part[] = [
  { id: 'rails', faces: [trainRails(-4, 11, BACK), trainRails(-4, 11, FRONT)], ctx: true },
  ...ev1.map((x, i): Part => ({ id: `a${i}`, faces: [...block(x, BACK), ...(i === 0 ? [link(x, BACK, 0.5)] : [])] as Face[], label: 'A train arriving' })),
  { id: 'platform', faces: [...box(PL.x, PL.y, 0, PL.w, PL.d, 0.5), ...box(PL.x + PL.w / 2 - 0.12, PL.y + PL.d / 2 - 0.12, 0.5, 0.24, 0.24, 1.8)], label: 'Where the work meets' },
  { id: 'canopy', faces: box(PL.x + PL.w / 2 - 1.6, PL.y + PL.d / 2 - 0.5, 2.3, 3.2, 1, 0.14), label: 'Where the work meets' },
  ...ev2.map((x, i): Part => ({ id: `b${i}`, faces: [...block(x, FRONT), ...(i === 0 ? [link(x, FRONT, 0.5)] : [])] as Face[], label: 'A train arriving' })),
];
const evMove = (a: number, b: number) => ({ ...Object.fromEntries(ev1.map((_, i) => [`a${i}`, X(a)])), ...Object.fromEntries(ev2.map((_, i) => [`b${i}`, X(b)])) });
export const hdrEvents: Figure = {
  name: 'hdr-events',
  focus: 'canopy',
  title: 'A station where trains meet',
  desc: 'A station platform has a track on each side. Playing it brings a short train of blocks in on each track, from opposite ends, and both stop at the platform.',
  parts: eventsParts,
  rest: { label: 'A station', move: evMove(-4, 4), hide: [] },
  play: [
    { label: 'Trains arrive', move: evMove(-1.2, 1.2), ms: 700 },
    { label: 'Both stop at the platform', move: evMove(0, 0), lit: ['canopy'], ms: 600 },
  ],
};

// ---------------------------------------------------------------------------------------------
// /videos/: a screen standing on a stand, a play mark on its face, and a scrubber on the floor in
// front whose playhead runs from start to end.
const SW = 6, SH = 3.6, SZ = 1, SD = 0.4;
const tri = (cx: number, cz: number, r: number): V3[] => [[cx - r * 0.6, SD, cz - r], [cx - r * 0.6, SD, cz + r], [cx + r, SD, cz]];
const SCR = { y: 2.2, x0: 0, x1: SW };
const videosParts: Part[] = [
  { id: 'stand', faces: [...box(SW / 2 - 1.2, -0.6, 0, 2.4, 1.6, 0.25), ...box(SW / 2 - 0.25, 0, 0.25, 0.5, SD, SZ - 0.25)], ctx: true },
  { id: 'screen', faces: [...box(0, 0, SZ, SW, SD, SH), face('line', [[0.35, SD, SZ + 0.35], [SW - 0.35, SD, SZ + 0.35], [SW - 0.35, SD, SZ + SH - 0.35], [0.35, SD, SZ + SH - 0.35], [0.35, SD, SZ + 0.35]])], label: 'Talks, calls and workshops' },
  { id: 'play', faces: [face('solid', tri(SW / 2, SZ + SH / 2, 0.8))], label: 'Play' },
  { id: 'scrub', faces: [ruler(SCR.x0, SCR.x1, SCR.y, [SCR.x0, SCR.x1], 0.3)], ctx: true },
  { id: 'head', faces: box(SCR.x0 - 0.25, SCR.y - 0.25, 0, 0.5, 0.5, 0.35), label: 'The playhead' },
];
export const hdrVideos: Figure = {
  name: 'hdr-videos',
  focus: 'screen',
  title: 'A screen and its playhead',
  desc: 'A screen stands on a stand, with a play mark on its face and a scrubber line on the floor in front of it. Playing it lights the play mark and runs the playhead from the start of the line to the end.',
  parts: videosParts,
  rest: { label: 'Videos' },
  play: [
    { label: 'Play', lit: ['play'], ms: 400 },
    { label: 'Playing', move: { head: X(SW * 0.55) }, lit: ['play', 'head'], ms: 900 },
    { label: 'To the end', move: { head: X(SW) }, lit: ['play'], ms: 600 },
  ],
};

// ---------------------------------------------------------------------------------------------
// /library/: a rack of three shelves, each holding standing sheets (briefs). Playing it draws one
// sheet off the middle shelf, forward along y, and lays it on the floor in front, open to read.
const RW = 7, RD = 2, RH = 6, ST = 0.25;
const SHELF = [0, 2, 4];
const SHEETS = [[0.5, 1.3, 2.1, 2.9, 3.7], [0.5, 1.3, 2.1, 3.6, 4.4, 5.2], [0.5, 1.3, 2.9, 3.7]];
const PULL = { s: 1, i: 2 };
const libraryParts: Part[] = [
  { id: 'rack', faces: [...box(0, 0, 0, 0.25, RD, RH), ...box(RW - 0.25, 0, 0, 0.25, RD, RH), ...SHELF.flatMap((z) => box(0.25, 0, z, RW - 0.5, RD, ST)), ...box(0.25, 0, RH - ST, RW - 0.5, RD, ST)], label: 'The library' },
  ...SHELF.flatMap((z, s) => SHEETS[s].filter((_, i) => !(s === PULL.s && i === PULL.i)).map((x, i): Part => ({ id: `s${s}-${i}`, faces: sheetUp(x, RD / 2 - 0.06, z + ST, 0.65, 1.35), label: 'A brief' }))),
  { id: 'pulled', faces: sheetUp(SHEETS[PULL.s][PULL.i], RD / 2 - 0.06, SHELF[PULL.s] + ST, 0.65, 1.35), label: 'A brief, with its sources' },
  { id: 'open', faces: sheet(2.4, RD + 1.2, 0, 2.2, 2.8), label: 'A brief, open to read' },
];
export const hdrLibrary: Figure = {
  name: 'hdr-library',
  focus: 'pulled',
  title: 'A rack of briefs',
  desc: 'A rack has three shelves, each holding standing sheets, one per brief. Playing it draws one sheet forward off the middle shelf and lays it open on the floor in front of the rack.',
  parts: libraryParts,
  rest: { label: 'A rack of briefs', hide: ['open'] },
  play: [
    { label: 'One brief comes off the shelf', move: { pulled: Y(RD + 0.6) }, hide: ['open'], lit: ['pulled'], ms: 650 },
    { label: 'Open to read', move: { pulled: Y(RD + 0.6), open: up(0) }, hide: ['pulled'], lit: ['open'], ms: 600 },
  ],
};

// ---------------------------------------------------------------------------------------------
// /faq/: a cabinet with three drawers. Playing it pulls the middle drawer open along y; the answer
// inside, a sheet, lifts and lights.
const CW = 4.4, CD = 3.2, CH = 4.2, DR = 3;
const DH = CH / DR;
const DZ = DH * 1 + 0.12; // the middle drawer
const faqParts: Part[] = [
  { id: 'cabinet', faces: cabinet(0, 0, 0, CW, CD, CH, DR, false), label: 'Questions, filed' },
  { id: 'drawer', faces: [...box(0.25, CD - 2.4, DZ, CW - 0.5, 2.45, DH - 0.24), { k: 'line', d: line([CW / 2 - 0.35, CD + 0.05, DZ + (DH - 0.24) / 2], [CW / 2 + 0.35, CD + 0.05, DZ + (DH - 0.24) / 2]) }], label: 'One question open' },
  { id: 'answer', faces: sheet(0.7, CD - 2.1, DZ + DH - 0.24, CW - 1.4, 1.8), label: 'Its answer' },
];
const OPEN = Y(2.2);
export const hdrFaq: Figure = {
  name: 'hdr-faq',
  focus: 'drawer',
  title: 'A cabinet with one drawer open',
  desc: 'A cabinet has three drawers. Playing it pulls the middle drawer open, and the sheet inside, the answer, lifts and lights.',
  parts: faqParts,
  rest: { label: 'Questions and answers', hide: ['answer'] },
  play: [
    { label: 'One drawer opens', move: { drawer: OPEN, answer: OPEN }, hide: ['answer'], ms: 650 },
    { label: 'Its answer', move: { drawer: OPEN, answer: [0, 2.2, 0.5] }, lit: ['answer'], ms: 550 },
  ],
};

export const HEADER_FIGURES: Record<string, Figure> = {
  'hdr-roadmap': hdrRoadmap,
  'hdr-learn': hdrLearn,
  'hdr-updates': hdrUpdates,
  'hdr-events': hdrEvents,
  'hdr-videos': hdrVideos,
  'hdr-library': hdrLibrary,
  'hdr-faq': hdrFaq,
};
