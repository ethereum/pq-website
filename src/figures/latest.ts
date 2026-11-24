// Home, "The latest decisions and targets." (homepage restructure): the chain on its floor rails as a
// short train of four blocks, one per listed record entry, oldest at the back. Each block carries its
// claim's mark on its top face, drawn flat in the isometric plane like the claim marks in the text:
// a solid square (decision), a dashed ring (working session), a ring with a dot (position), two rings
// (target). The newest block is lit. Built from the same four entries as the list beside it; the page
// links the two: a list item lifts and lights its block (`e-<entry id>` plus an `iso-lift`), and a
// hovered block highlights its list item (`iso-hover`). It plays once: the blocks roll in along the
// rails, back to front. The readout shows the hovered entry's date, and nothing at rest.
import { face, type Face, type V3 } from '../lib/iso';
import { block, link, trainXs, trainRails, BLOCK } from '../lib/iso-objects';
import { type Figure, type Part, type State } from './types';

export type LatestEntry = { id: string; date: string; claim: string; title: string };

const GAP = 0.6;
const ROLL = 3.4; // how far back along the rails each block starts
const TOP = BLOCK[2];
const circle = (cx: number, cy: number, r: number, n = 24): V3[] =>
  Array.from({ length: n + 1 }, (_, i) => [cx + r * Math.cos((i / n) * 2 * Math.PI), cy + r * Math.sin((i / n) * 2 * Math.PI), TOP] as V3);
/** The claim's mark, flat on the top face of the block at x. */
function mark(claim: string, x: number): Face[] {
  const cx = x + BLOCK[0] / 2, cy = BLOCK[1] / 2;
  const m = (f: Face): Face => ({ ...f, cls: 'mark' });
  switch (claim) {
    case 'decision': {
      const s = 0.36;
      return [m(face('solid', [[cx - s, cy - s, TOP], [cx + s, cy - s, TOP], [cx + s, cy + s, TOP], [cx - s, cy + s, TOP]]))];
    }
    case 'session':
      return [m(face('dash', circle(cx, cy, 0.42)))];
    case 'position':
      return [m(face('line', circle(cx, cy, 0.42))), m(face('solid', circle(cx, cy, 0.14, 12)))];
    case 'target':
      return [m(face('line', circle(cx, cy, 0.46))), m(face('line', circle(cx, cy, 0.22, 16)))];
    default:
      return [];
  }
}

/** `entries`: newest first, as listed beside the figure. */
export function latestFigure(entries: LatestEntry[]): Figure {
  const old = [...entries].reverse(); // oldest first: the back of the train
  const xs = trainXs(old.length, 0, GAP);
  const ids = old.map((_, i) => `b${i}`);
  const newest = ids[ids.length - 1];
  const parts: Part[] = [
    { id: 'rails', faces: [trainRails(-ROLL - 0.6, xs[xs.length - 1] + BLOCK[0] + 1.2, 0)] },
    ...old.map((e, i): Part => ({
      id: ids[i],
      faces: [...block(xs[i], 0), ...mark(e.claim, xs[i]), ...(i < old.length - 1 ? [link(xs[i], 0, GAP)] : [])],
      label: e.date,
    })),
  ];
  const back = Object.fromEntries(ids.map((id) => [id, [-ROLL, 0, 0] as V3]));
  const rest: State = { label: '', move: back, hide: ids };
  const final: State = { label: '', lit: [newest], ms: 400 };
  return {
    name: 'latest',
    size: 'M',
    unit: 1,
    focus: newest,
    readout: {},
    caption: 'The latest entries in the record, oldest at the back.',
    title: `The latest ${old.length} entries in the record`,
    desc: `The chain is drawn as a short train of ${old.length} blocks on rails. Each block stands for one entry in the list beside it, with the oldest at the back. The top of each block carries the mark for its kind of claim: a solid square for a decision, a dashed ring for a working session, a ring with a dot for a position and two rings for a target. The newest block, ${entries[0]?.date ?? ''}, is drawn solid. Playing it rolls the blocks in along the rails, back to front.`,
    parts,
    rest,
    play: [{ label: '', ms: 900, stagger: true }, final],
    named: Object.fromEntries(old.map((e, i) => [`e-${e.id}`, { label: e.date, lit: [ids[i]], ms: 250 } as State])),
  };
}
