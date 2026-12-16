// The share image of a page (1200 by 630), drawn at build time: the site's wordmark, small, at the top
// left; the page's question or subject in large type on the left, one line on what it answers under it (the body face, in the text's color),
// and the site's address; on the right,
// the homepage hero's drawing in its finished state (src/figures/hero-lock.ts): the padlock with the
// Ethereum mark as its keyhole, inside the Ethereum-shaped field of hash bits. The same drawing as
// public/og-pqai27.jpg, from its vector source, so it stays sharp and the file stays small.
// Text is set in the site's fonts (src/assets/og/, SIL Open Font License), so the render does not
// depend on the build machine's fonts. Chinese cards set their Chinese in a renamed subset of Source Han
// Sans SC, "PQ Card CJK" (scripts/i18n/og-font.mjs), with Figtree for the Latin in them.
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { Resvg } from '@resvg/resvg-js';
import sharp from 'sharp';
import { heroLock as L } from '../figures/hero-lock';
import type { Face } from './iso';

// Paths from the project root: the build runs this from a bundled chunk, so import.meta.url is not here.
export const OG_FONTS = ['Figtree-Black.ttf', 'Figtree-Regular.ttf', 'JetBrainsMono-Regular.ttf'].map((f) => resolve('src/assets/og', f));
const CJK_FONTS = ['PQCardCJK-Heavy.otf', 'PQCardCJK-Regular.otf'].map((f) => resolve('src/assets/og', f)).filter((f) => existsSync(f));
const FONT = { fontFiles: [...OG_FONTS, ...CJK_FONTS], loadSystemFonts: false, defaultFontFamily: 'Figtree' };
/** The sans family for a text: Figtree, or for Chinese the Source Han Sans SC subset first (its own
 *  Latin then matches its weight), with Figtree after it. */
const sans = (text: string) => (CJK.test(text) ? `'PQ Card CJK', Figtree` : 'Figtree');
/** Chinese, Japanese and Korean text breaks between words, not at spaces. */
const CJK = /[\u2e80-\u9fff\uf900-\ufaff\uff00-\uffef]/;
/** What never starts a line (punctuation, and the particle 的, which belongs to the words before
 *  it), and what never ends one. */
const NO_START = /^[，。、：；？！）》」』”’…·%的]/;
const NO_END = /[（《「『“‘]$/;

// The site's dark theme (src/styles/global.css).
const BG = '#171717', TEXT = '#e8e4dc', MUTED = '#9a9590', ACCENT = '#d587ea';
const W = 1200, H = 630;
/** Where the text column ends: the field's left corner comes in from here. */
const TEXT_X = 72, TEXT_W = 560;

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const r2 = (n: number) => Math.round(n * 100) / 100;

/** A small deterministic generator, so every build draws the same bits and stars. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}

/** The width of a line of text as set, from the font itself. */
function measure(text: string, size: number, family: string, weight = 900, spacing = 0) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="4000" height="400"><text x="0" y="200" font-family="${family}" font-weight="${weight}" font-size="${size}" letter-spacing="${spacing}">${esc(text)}</text></svg>`;
  return new Resvg(svg, { font: FONT }).getBBox()?.width ?? 0;
}

/** Words a line never breaks inside, where the segmenter splits them (以太|坊, 后|量子). */
const KEEP = ['以太坊', '后量子', '抗量子', '量子计算机', '量子计算', '路线图', '区块链', '密码学'];

/** The places a line may break: words and the spaces after them, or for Chinese the words a
 *  segmenter finds (never inside a KEEP word), with punctuation kept on the right side of the break. */
function pieces(text: string) {
  if (!CJK.test(text)) return text.split(' ').map((w, i, a) => (i < a.length - 1 ? `${w} ` : w));
  const cuts = new Set<number>();
  for (const { index } of new Intl.Segmenter('zh', { granularity: 'word' }).segment(text)) if (index) cuts.add(index);
  for (const k of KEEP) for (let at = text.indexOf(k); at >= 0; at = text.indexOf(k, at + 1)) for (let c = at + 1; c < at + k.length; c++) cuts.delete(c);
  const out: string[] = [];
  let from = 0;
  for (const c of [...[...cuts].sort((a, b) => a - b), text.length]) {
    const segment = text.slice(from, c);
    from = c;
    // A single Latin letter stays with the word after it ("Q 日" is Q-day).
    const prev = out[out.length - 1];
    if (prev !== undefined && (NO_START.test(segment) || NO_END.test(prev) || /^\s+$/.test(segment) || /^[A-Za-z0-9]\s$/.test(prev))) out[out.length - 1] += segment;
    else out.push(segment);
  }
  return out;
}
const join = (p: string[]) => p.join('').trim();

/** Words into lines no wider than `max`; two lines are balanced, so neither ends on a stray word. */
function wrap(text: string, size: number, max: number, family: string, weight: number, spacing: number) {
  const words = pieces(text);
  const lines: string[] = [];
  let cur: string[] = [];
  for (const w of words) {
    const next = [...cur, w];
    if (cur.length && measure(join(next), size, family, weight, spacing) > max) { lines.push(join(cur)); cur = [w]; } else cur = next;
  }
  if (cur.length) lines.push(join(cur));
  if (lines.length !== 2) return lines;
  // The split that leaves the longer line shortest.
  let best = lines, bestW = Infinity;
  for (let i = 1; i < words.length; i++) {
    const a = join(words.slice(0, i)), b = join(words.slice(i));
    const w = Math.max(measure(a, size, family, weight, spacing), measure(b, size, family, weight, spacing));
    if (w <= max && w < bestW) { best = [a, b]; bestW = w; }
  }
  return best;
}

/** The largest size, from `sizes`, at which the title fits in `maxLines` lines. */
function fitTitle(title: string) {
  for (const size of [76, 70, 64, 58, 52]) {
    const lines = wrap(title, size, TEXT_W, sans(title), 900, -0.025 * size);
    if (lines.length <= 3) return { size, lines };
  }
  return { size: 48, lines: wrap(title, 48, TEXT_W, sans(title), 900, -1.2) };
}

// ---- The drawing ------------------------------------------------------------------------------------
// The field's outline in the figure's units, and the scale that sets the drawing: the field a third
// taller than the image, so its top and foot run off it and the padlock is large, its centre at x 965,
// right of the text.
const hull: [number, number][] = [];
for (let i = 0; i < L.field.hull.length; i += 2) hull.push([L.field.hull[i], L.field.hull[i + 1]]);
const fx0 = Math.min(...hull.map((p) => p[0])), fx1 = Math.max(...hull.map((p) => p[0]));
const fy0 = Math.min(...hull.map((p) => p[1])), fy1 = Math.max(...hull.map((p) => p[1]));
const S = 850 / (fy1 - fy0);
const CX = 965, CY = H / 2 + 8;
const fcx = (fx0 + fx1) / 2, fcy = (fy0 + fy1) / 2;
const place = `translate(${r2(CX - fcx * S)} ${r2(CY - fcy * S)}) scale(${r2(S)})`;
/** A stroke `px` wide in the image, in the figure's units. */
const px = (n: number) => r2(n / S * 1000) / 1000;

/** The hash bits: a grid of cells, on or off, inside the field (clipped to it), in blocks of 16 by
 *  16 as on the homepage. Off cells are drawn faintly, so the grid reads as a texture. */
function bits() {
  const rand = rng(256);
  const pitch = 6, size = 3;
  const x0 = CX - ((fx1 - fx0) * S) / 2, x1 = CX + ((fx1 - fx0) * S) / 2;
  const on: string[] = [], off: string[] = [];
  for (let y = 0; y < H; y += pitch) {
    for (let x = Math.floor(x0 / pitch) * pitch; x < x1; x += pitch) {
      const block = (Math.floor(x / (pitch * 16)) * 7 + Math.floor(y / (pitch * 16)) * 13) % 5;
      (rand() < 0.42 + block * 0.04 ? on : off).push(`M${x} ${y}h${size}v${size}h-${size}z`);
    }
  }
  return `<g clip-path="url(#og-field)"><path d="${off.join('')}" fill="${MUTED}" opacity="0.16"/><path d="${on.join('')}" fill="${MUTED}" opacity="0.62"/></g>`;
}

/** A few faint stars over the background, as behind the homepage hero. */
function stars() {
  const rand = rng(27);
  const out: string[] = [];
  for (let i = 0; i < 90; i++) {
    const x = r2(rand() * W), y = r2(rand() * H), r = r2(0.6 + rand() * 1.1);
    out.push(`<circle cx="${x}" cy="${y}" r="${r}" fill="${TEXT}" opacity="${r2(0.12 + rand() * 0.35)}"/>`);
  }
  return out.join('');
}

const face = (f: Face) => {
  const fill = f.k === 'left' ? 'url(#og-hv)' : f.k === 'right' ? 'url(#og-dt)' : f.k === 'top' ? BG : 'none';
  const stroke = f.cls?.includes('skin') ? 'none' : TEXT;
  return `<path d="${f.d}" fill="${fill}" stroke="${stroke}" stroke-width="${px(f.k === 'sil' ? 2.2 : 1.5)}" stroke-linejoin="round"/>`;
};

function drawing() {
  return `
  <defs>
    <clipPath id="og-field"><path d="${L.field.outline}" transform="${place}"/></clipPath>
    <pattern id="og-hv" width="${px(6)}" height="${px(6)}" patternUnits="userSpaceOnUse"><rect width="${px(6)}" height="${px(6)}" fill="${BG}"/><path d="M${px(0.75)} 0V${px(6)}" stroke="${MUTED}" stroke-width="${px(1)}"/></pattern>
    <pattern id="og-dt" width="${px(5.5)}" height="${px(5.5)}" patternUnits="userSpaceOnUse"><rect width="${px(5.5)}" height="${px(5.5)}" fill="${BG}"/><circle cx="${px(2.75)}" cy="${px(2.75)}" r="${px(0.9)}" fill="${MUTED}"/></pattern>
  </defs>
  ${bits()}
  <g transform="${place}" fill="none">
    <path d="${L.field.crease + L.field.folds}" stroke="${MUTED}" stroke-width="${px(1.2)}" opacity="0.5"/>
    ${L.coreBody.map(face).join('')}
    <path d="${L.keyhole}" fill="${BG}"/>
    <path d="${L.keyhole}" fill="${ACCENT}" stroke="${ACCENT}" stroke-width="${px(1)}" stroke-linejoin="round"/>
    ${L.coreShackle.map(face).join('')}
    <path d="${L.field.outline}" stroke="${MUTED}" stroke-width="${px(1.5)}" opacity="0.8"/>
  </g>`;
}
const DRAWING = drawing();
const STARS = stars();

/** The site's wordmark at the top left, small: PQAI27 as in the header, the 27 in the accent. */
const LOGO = 26;
/** The line under the title: its size and its line height. */
const SUB = 27, SUB_LEAD = 37;

export type Card = { title: string; line: string; path: string };

/** The image's SVG. */
export function cardSvg({ title, line, path }: Card) {
  const t = fitTitle(title);
  const lead = Math.round(t.size * 1.04);
  // The line: the body face (Figtree, regular) in the text's color, 27px on 37px.
  const sub = wrap(line, SUB, TEXT_W, sans(line), 400, 0);
  const block = t.lines.length * lead + 28 + sub.length * SUB_LEAD;
  // The title and the line, centred as a block a little above the middle.
  let y = Math.round((H - block) / 2 + t.size * 0.82 - 10);
  const titleText = t.lines.map((l, i) => `<tspan x="${TEXT_X}" y="${y + i * lead}">${esc(l)}</tspan>`).join('');
  y += (t.lines.length - 1) * lead + 28 + 30;
  const subText = sub.map((l, i) => `<tspan x="${TEXT_X + 2}" y="${y + i * SUB_LEAD}">${esc(l)}</tspan>`).join('');
  const address = `PQ.ETHEREUM.ORG${path.replace(/\/$/, '').toUpperCase()}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <rect width="${W}" height="${H}" fill="${BG}"/>
  ${STARS}
  ${DRAWING}
  <text font-family="Figtree" font-weight="900" font-size="${LOGO}" fill="${TEXT}" letter-spacing="${r2(-0.025 * LOGO)}" x="${TEXT_X + 1}" y="80">PQAI<tspan fill="${ACCENT}">27</tspan></text>
  <text font-family="${sans(title)}" font-weight="900" font-size="${t.size}" fill="${TEXT}" letter-spacing="${r2(-0.025 * t.size)}">${titleText}</text>
  <text font-family="${sans(line)}" font-weight="400" font-size="${SUB}" fill="${TEXT}">${subText}</text>
  <text font-family="JetBrains Mono" font-size="17" fill="${TEXT}" letter-spacing="2.5"><tspan x="${TEXT_X + 2}" y="${H - 64}">${esc(address)}</tspan></text>
</svg>`;
}

/** The image as a PNG, in a palette of 64 colours: about a quarter of the size of a full-colour PNG
 *  (roughly 25 KB against 100 KB), with no visible difference on this flat, dark drawing. Small
 *  images load in every link preview; WhatsApp is widely reported to drop ones over about 300 KB. */
export async function cardPng(card: Card) {
  const png = new Resvg(cardSvg(card), { font: FONT, fitTo: { mode: 'width', value: W } }).render().asPng();
  return sharp(png).png({ palette: true, colors: 64, compressionLevel: 9 }).toBuffer();
}
