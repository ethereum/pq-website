// /library/, header area: a bookcase with one compartment (a shelf) per kind of claim, each holding
// one upright sheet per brief of that kind. Built from claims.json and resources.json at build time.
// Named states are the claim ids: the index's claim filter lights the matching shelf.
import { box, line, corners, type Face } from '../lib/iso';
import { type Figure, type Part, type State } from './types';

export type ShelfIn = { id: string; label: string; count: number };

const D = 4; // depth of the case
const SY = 0.7, SD = 2.9; // sheets stand from y = SY to SY + SD
const ST = 0.3, SP = 0.55, SH = 3.2; // sheet thickness, pitch, height
const H = 4.4; // inner height of a row
const B = 0.4; // board thickness
const PAD = 0.9; // space either side of the sheets in a compartment

/** An upright brief sheet, seen edge on: a thin slab with two ruled lines on its exposed face. */
function sheetUp(x: number, z: number): Face[] {
  const xf = x + ST;
  const rules = [0.55, 0.75].map((t) => line([xf, SY + SD * 0.2, z + SH * t], [xf, SY + SD * 0.8, z + SH * t])).join('');
  return [...box(x, SY, z, ST, SD, SH), { k: 'groove', d: rules }];
}

const plural = (n: number) => `${n} brief${n === 1 ? '' : 's'}`;

export function shelvesFigure(shelves: ShelfIn[]): Figure {
  const total = shelves.reduce((s, c) => s + c.count, 0);
  const need = (c: ShelfIn) => Math.max(c.count, 1) * SP + 2 * PAD;
  // Two rows, split where the wider row is narrowest; the first kinds of claim go on the top row.
  let split = 1, best = Infinity;
  for (let k = 1; k < shelves.length; k++) {
    const w = Math.max(shelves.slice(0, k).reduce((s, c) => s + need(c), 0), shelves.slice(k).reduce((s, c) => s + need(c), 0));
    if (w < best) { best = w; split = k; }
  }
  const rows = [shelves.slice(split), shelves.slice(0, split)]; // bottom row first
  const W = best + (Math.max(rows[0].length, rows[1].length) - 1) * B;
  const HT = rows.length * (H + B) + B;

  const parts: Part[] = [
    { id: 'back', faces: box(0, -0.3, 0, W, 0.3, HT) },
    { id: 'side-l', faces: box(-B, 0, 0, B, D, HT) },
  ];
  rows.forEach((row, r) => {
    const z0 = r * (H + B);
    parts.push({ id: `board-${r}`, faces: box(0, 0, z0, W, D, B) });
    // Widen every compartment in the row by the same amount so the row fills the case.
    const used = row.reduce((s, c) => s + need(c), 0) + (row.length - 1) * B;
    const extra = (W - used) / row.length;
    let x = 0;
    row.forEach((c, i) => {
      if (i) {
        parts.push({ id: `div-${c.id}`, faces: box(x, 0, z0 + B, B, D, H) });
        x += B;
      }
      const w = need(c) + extra;
      const sx = x + (w - c.count * SP + (SP - ST)) / 2;
      parts.push({ id: `shelf-${c.id}`, faces: Array.from({ length: c.count }, (_, k) => sheetUp(sx + k * SP, z0 + B)).flat(), label: `${c.label}: ${plural(c.count)}` });
      x += w;
    });
  });
  parts.push({ id: 'board-top', faces: box(0, 0, rows.length * (H + B), W, D, B) });
  parts.push({ id: 'side-r', faces: box(W, 0, 0, B, D, HT) });

  // The chosen shelf lights and its sheets lift a little, about 4px at the figure's size.
  const pick = (c: ShelfIn): State => ({ label: `${c.label}: ${plural(c.count)}`, lit: [`shelf-${c.id}`], move: { [`shelf-${c.id}`]: [0, 0, 0.3] }, ms: 230 });
  const end: State = { label: `${total} briefs on ${shelves.length} shelves`, ms: 500 };
  return {
    name: 'shelves',
    readout: {},
    title: 'The library: one shelf per kind of claim',
    desc: `A bookcase has ${shelves.length} compartments, one shelf per kind of claim (${shelves.map((c) => `${c.label}, ${c.count}`).join('; ')}). Each shelf holds one upright sheet per dated brief, ${total} in all. Playing it lights each shelf in turn. Choosing a claim in the index below lights the matching shelf and lifts its sheets a little. Hovering over a shelf shows its count.`,
    parts,
    bounds: [...corners(-B, -0.3, 0, W + 2 * B, D + 0.3, HT)],
    rest: { label: end.label },
    play: [...shelves.map(pick), end],
    named: Object.fromEntries(shelves.map((c) => [c.id, pick(c)])),
    caption: 'Every brief is filed by the kind of claim it makes.',
    status: { claim: 'reference', label: 'Index of dated briefs' },
    focus: `shelf-${shelves[0].id}`,
  };
}
