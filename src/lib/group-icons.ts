// The six reader groups as small isometric objects: the icons on the /for-you/ picker and the homepage
// "What can you do?" grid (an inline SVG sprite, one <symbol> per group), and the six stations of the
// /for-you/ header figure (the same objects in world units, at station scale).
//   Use: the account cabinet with a large key sheet in its slot (lit: the key sheet, rises on hover).
//   Build: two stacked blocks and a third hovering above (lit: the hovering block, lowers on hover).
//   Run: two rack units stacked (lit: an indicator square on the top unit's front face).
//   Hold keys for others: a vault box with a round dial on its front face (lit: the dial).
//   Study or secure: a block under the inspection gantry from /updates/ (lit: the crossbar).
//   Follow: three thin brief sheets, the top one offset and lifted (lit: the top sheet, lifts on hover).
// Drawing rules (round 7, scaled for icons): 30-degree isometric, light from the top left; silhouette
// 1.25px and inner edges 1px in --text; top faces --bg, left faces a vertical hatch and right faces a
// dot grid at a 4px pitch in --text-secondary; no floor lattice; a hatched contact shadow only under a
// floating part. Each drawing is cropped to its own bounds and scaled so its larger side fills 90% of
// the 56 x 56 box, flush left and on one baseline. Scaling the geometry, not the viewBox, keeps the 4px pattern pitch and the
// line weights the same on all six.
// Hover runs on inherited custom properties, since selectors cannot reach into a <use>: the card sets
// --gi-lift: 1 (a 3px move along z for Use, Build and Follow, over 200ms) and --gi-fill (the lit
// part's fill, --text-secondary at rest and --text on hover; each lit path fades to it over 120ms).
// Reduced motion keeps --gi-lift at 0, so only the fill changes. The CSS is in global.css.
import { box, face, line, iso, hull, circleXZ, type Face, type V3, type Pt } from './iso';
import { cabinet } from './iso-objects';

export type GroupId = 'use' | 'build' | 'run' | 'keys' | 'study' | 'follow';
type Obj = { base: Face[]; lit: Face[]; shadow?: V3[]; move: -1 | 0 | 1 };

const gap = 0.45; // between a floating part and what is under it
/** The group's object with its front-left-bottom corner at (x, y), in world units. */
export function groupObject(id: GroupId, x = 0, y = 0): Obj {
  switch (id) {
    case 'use': {
      // A large key sheet standing well clear of the top, so Use does not read as Run's stacked units.
      const w = 2.6, d = 2, h = 2.2, kw = 2.1, kh = 2, t = 0.18;
      const kx = x + (w - kw) / 2, ky = y + d / 2 - t / 2;
      return { base: cabinet(x, y, 0, w, d, h, 3, true), lit: [...box(kx, ky, h - 0.25, kw, t, kh)], move: -1 };
    }
    case 'build': {
      const [bw, bd, bh] = [2.2, 1.9, 0.75];
      const top = 2 * bh;
      return {
        base: [...box(x, y, 0, bw, bd, bh), ...box(x, y, bh, bw, bd, bh)],
        lit: box(x, y, top + gap, bw, bd, bh),
        shadow: [[x, y, top], [x + bw, y, top], [x + bw, y + bd, top], [x, y + bd, top]],
        move: 1,
      };
    }
    case 'run': {
      // Plain units: vent lines blur at 56px, so each unit is a box with one seam on its front.
      const w = 2.6, d = 1.8, h = 1;
      const sq = 0.36, sx = x + w - 0.7, sz = h + (h - sq) / 2;
      const seam = (z: number): Face => ({ k: 'line', d: line([x + 0.3, y + d, z], [x + w * 0.5, y + d, z]) });
      return {
        base: [...box(x, y, 0, w, d, h), seam(h / 2), ...box(x, y, h, w, d, h), seam(h * 1.5)],
        lit: [face('solid', [[sx, y + d, sz], [sx + sq, y + d, sz], [sx + sq, y + d, sz + sq], [sx, y + d, sz + sq]])],
        move: 0,
      };
    }
    case 'keys': {
      const w = 2.4, d = 1.9, h = 2.1;
      return { base: box(x, y, 0, w, d, h), lit: [circleXZ(x + w / 2, y + d, h / 2, 0.62, 'solid')], move: 0 };
    }
    case 'study': {
      // The /updates/ inspection gantry over one block: back post, block, crossbar, front post.
      const [bw, bd, bh] = [2.2, 1.8, 1.2];
      const t = 0.3, span = bd + 0.7, hh = bh + 0.8;
      const gx = x + bw / 2 - t / 2, y0 = y - 0.35;
      return {
        base: [...box(gx, y0 - t, 0, t, t, hh), ...box(x, y, 0, bw, bd, bh), ...box(gx, y0 + span, 0, t, t, hh)],
        lit: box(gx, y0 - t, hh, t, span + 2 * t, t),
        move: 0,
      };
    }
    case 'follow': {
      const w = 2, d = 2.5, t = 0.16, step = 0.3;
      const lift = 0.55, ox = 0.35, oy = -0.3;
      return {
        base: [...box(x, y, 0, w, d, t), ...box(x + 0.12, y - 0.1, step, w, d, t)],
        lit: box(x + ox, y + oy, step + t + lift, w, d, t),
        shadow: [[x + ox, y + oy, step + t], [x + ox + w, y + oy, step + t], [x + ox + w, y + oy + d, step + t], [x + ox, y + oy + d, step + t]].map(
          // The shadow falls on the middle sheet: clip it to that sheet's top.
          ([a, b, c]) => [Math.min(Math.max(a, x + 0.12), x + 0.12 + w), Math.min(Math.max(b, y - 0.1), y - 0.1 + d), c] as V3,
        ),
        move: -1,
      };
    }
  }
}

export const GROUP_IDS: GroupId[] = ['use', 'build', 'run', 'keys', 'study', 'follow'];

// ---- The sprite ----
const BOX = 56, FILL = 0.9; // px; each drawing's larger side fills 90% of the box
const pts = (o: Obj) => [...o.base, ...o.lit].flatMap((f) => (f.d.match(/-?\d*\.?\d+/g) ?? []).length ? pathPts(f.d) : []);
/** Absolute points of the kit's compact path data (M, then relative l, z). */
function pathPts(d: string): Pt[] {
  const out: Pt[] = [];
  for (const seg of d.split('M').filter(Boolean)) {
    const nums = (seg.replace(/[lz]/g, ' ').match(/-?\d*\.?\d+/g) ?? []).map(Number);
    let px = nums[0], py = nums[1];
    out.push([px, py]);
    for (let i = 2; i + 1 < nums.length; i += 2) { px += nums[i]; py += nums[i + 1]; out.push([px, py]); }
  }
  return out;
}
const OBJS = Object.fromEntries(GROUP_IDS.map((id) => [id, groupObject(id)])) as Record<GroupId, Obj>;
const bounds = Object.fromEntries(GROUP_IDS.map((id) => {
  const p = pts(OBJS[id]);
  return [id, [Math.min(...p.map((q) => q[0])), Math.min(...p.map((q) => q[1])), Math.max(...p.map((q) => q[0])), Math.max(...p.map((q) => q[1]))]];
})) as Record<GroupId, number[]>;
/** Per group: its own scale, so the larger side of its bounds fills FILL of the box. */
const scale = (id: GroupId) => { const [x0, y0, x1, y1] = bounds[id]; return (BOX * FILL) / Math.max(x1 - x0, y1 - y0); };

const r1 = (n: number) => Math.round(n * 2) / 2; // half-pixel grid
const fmt = (n: number) => String(r1(n));
/** Re-project a face's path into icon pixels for this group. */
function px(d: string, id: GroupId) {
  const [x0, y0, x1, y1] = bounds[id], S = scale(id);
  // Flush left with the card text and on one baseline: 1px in from the left, the margin at the bottom
  // equal to the one at the top of the tallest drawing.
  const ox = 1, oy = BOX - (BOX * (1 - FILL)) / 2 - (y1 - y0) * S;
  const tx = (x: number) => (x - x0) * S + ox, ty = (y: number) => (y - y0) * S + oy;
  return d.split('M').filter(Boolean).map((seg) => {
    const closed = /z\s*$/.test(seg);
    const p = pathPts('M' + seg);
    return 'M' + p.map(([a, b]) => `${fmt(tx(a))} ${fmt(ty(b))}`).join('L') + (closed ? 'Z' : '');
  }).join('');
}
const STYLE: Partial<Record<Face['k'], string>> = {
  top: 'fill:var(--bg);stroke:var(--text);stroke-width:1',
  ring: 'fill:var(--bg);stroke:var(--text);stroke-width:1',
  left: 'fill:url(#gi-hv);stroke:var(--text);stroke-width:1',
  right: 'fill:url(#gi-dt);stroke:var(--text);stroke-width:1',
  sil: 'fill:none;stroke:var(--text);stroke-width:1.25;stroke-linejoin:round',
  line: 'fill:none;stroke:var(--text);stroke-width:1',
  detail: 'fill:none;stroke:var(--text-secondary);stroke-width:.75',
  solid: 'fill:var(--text);stroke:none',
};
// The lit part: solid in the lit fill (--text-secondary at rest, --text on hover); its inner edges in --bg.
// The fade is a transition on the lit paths themselves (120ms), the same on all six, so it does not
// depend on an animated property reaching into the <use>.
const LIT = 'fill:var(--gi-fill,var(--text-secondary));stroke:var(--bg);stroke-width:1;transition:fill var(--gi-ms,.12s) var(--gi-ease,linear)';
const LITSIL = 'fill:none;stroke:var(--gi-fill,var(--text-secondary));stroke-width:1.25;stroke-linejoin:round;transition:stroke var(--gi-ms,.12s) var(--gi-ease,linear)';
const path = (d: string, style: string) => `<path d="${d}" style="${style}" vector-effect="non-scaling-stroke"/>`;

function symbol(id: GroupId) {
  const o = OBJS[id];
  const base = o.base.map((f) => path(px(f.d, id), STYLE[f.k] ?? STYLE.line!)).join('');
  const shadow = o.shadow ? path(px(hull(o.shadow.map((q) => iso(...q))), id), 'fill:url(#gi-sh);stroke:none') : '';
  const lit = o.lit.map((f) => path(px(f.d, id), f.k === 'sil' ? LITSIL : f.k === 'line' || f.k === 'detail' ? 'fill:none;stroke:var(--bg);stroke-width:1' : LIT)).join('');
  // Lift: 3px along the isometric vertical, up (-1) or down (1), while the card sets --gi-lift to 1.
  const move = o.move ? `translate:0 calc(var(--gi-lift,0) * ${o.move * 3}px);transition:translate var(--gi-ms,.2s) var(--gi-ease,cubic-bezier(.2,.7,.2,1));` : '';
  // The lit fill is --gi-fill, which the card switches on hover (global.css); the paths fade to it.
  return `<symbol id="gi-${id}" viewBox="0 0 ${BOX} ${BOX}" style="overflow:visible">${base}${shadow}<g class="gi-lit" style="${move}">${lit}</g></symbol>`;
}

/** The sprite: patterns and the six symbols, once per page. */
export const groupSprite = () =>
  `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>` +
  `<pattern id="gi-hv" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="4" style="fill:var(--bg)"/><path d="M.5 0V4" style="stroke:var(--text-secondary);stroke-width:.6"/></pattern>` +
  `<pattern id="gi-dt" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="4" style="fill:var(--bg)"/><circle cx="2" cy="2" r=".6" style="fill:var(--text-secondary)"/></pattern>` +
  `<pattern id="gi-sh" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(-30)"><path d="M0 0V3" style="stroke:var(--text-secondary);stroke-width:.7"/></pattern>` +
  GROUP_IDS.map(symbol).join('') +
  `</defs></svg>`;

/** One group's icon: a <use> of its symbol. Decorative: the group's name is the text beside it. */
export const groupIcon = (id: GroupId, cls = 'group-il') =>
  `<svg class="${cls}" data-gi="${id}" viewBox="0 0 ${BOX} ${BOX}" aria-hidden="true" focusable="false"><use href="#gi-${id}"/></svg>`;
