// The Chinese face of the share images (src/lib/og-card.ts). Figtree has no Chinese, so zh cards set
// their Chinese in a subset of Source Han Sans SC (Adobe, SIL Open Font License 1.1,
// src/assets/og/OFL-SourceHanSans.txt), Heavy beside Figtree Black and Regular beside Figtree Regular.
// The full fonts are 16 MB each, so the repository keeps a subset with only the characters the cards
// use, and the list of them (src/assets/og/PQCardCJK.chars.txt). A subset is a Modified Version under
// the OFL and "Source" is a Reserved Font Name, so the subset is renamed "PQ Card CJK" (file and name
// table). `npm run i18n -- og-font` rebuilds it after a zh card changes; `npm run i18n -- check` fails
// when a card has a character the subset lacks.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { ROOT } from './tm.mjs';

export const OG_DIR = path.join(ROOT, 'src', 'assets', 'og');
export const CHARS_FILE = path.join(OG_DIR, 'PQCardCJK.chars.txt');
/** The subset's family name: not the original's, which has a Reserved Font Name. */
export const FAMILY = 'PQ Card CJK';
/** The locale whose cards need it. */
export const CJK_LOCALE = 'zh';

// The fonts at a fixed commit of the release branch, checked by hash.
const COMMIT = 'a4f7cf94edfb9d7ffbdfc4841de276358bd7e0f2';
const FACES = [
  { weight: 'Heavy', sha256: '6374b11bc4c2cd4bd7be1a1d64cf5047906c8a6a025c64e023c6792e50ba985e' },
  { weight: 'Regular', sha256: 'f1d8611151880c6c336aabeac4640ef434fa13cbfbf1ffe82d0a71b2a5637256' },
];
const url = (w) => `https://raw.githubusercontent.com/adobe-fonts/source-han-sans/${COMMIT}/OTF/SimplifiedChinese/SourceHanSansSC-${w}.otf`;

/** Always in the subset, so a date or a number on a card never needs a new one: ASCII, digits, the
 *  date characters and the usual full-width punctuation. */
const BASE = [...Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)), ...'年月日，。：；？！（）“”‘’、·—…《》'];

/** The characters a list of card texts needs, sorted. */
export const charsOf = (texts) => [...new Set([...BASE, ...texts.join('')])].filter((c) => c.trim()).sort();

/** Characters of `text` the subset does not have (empty when there is no subset yet: then every one). */
export function missingChars(text) {
  const have = new Set(existsSync(CHARS_FILE) ? [...readFileSync(CHARS_FILE, 'utf8')] : []);
  return [...new Set(text)].filter((c) => c.trim() && /[^\x00-\x7f]/.test(c) && !have.has(c));
}

async function source(weight, cache) {
  const file = path.join(cache, `SourceHanSansSC-${weight}.otf`);
  if (!existsSync(file)) {
    console.log(`downloading Source Han Sans SC ${weight} (16 MB)…`);
    const res = await fetch(url(weight), { signal: AbortSignal.timeout(300_000) });
    if (!res.ok) throw new Error(`${url(weight)}: HTTP ${res.status}`);
    mkdirSync(cache, { recursive: true });
    writeFileSync(file, Buffer.from(await res.arrayBuffer()));
  }
  return readFileSync(file);
}

/** Write the subsets for these card texts. */
export async function buildSubset(texts, cache) {
  const { default: subsetFont } = await import('subset-font');
  const chars = charsOf(texts).join('');
  for (const { weight, sha256 } of FACES) {
    const font = await source(weight, cache);
    const hash = createHash('sha256').update(font).digest('hex');
    if (sha256 && hash !== sha256) throw new Error(`SourceHanSansSC-${weight}.otf: unexpected sha256 ${hash}`);
    const out = rename(await subsetFont(font, chars, { targetFormat: 'sfnt' }), weight);
    writeFileSync(path.join(OG_DIR, `PQCardCJK-${weight}.otf`), out);
    console.log(`PQCardCJK-${weight}.otf: ${[...chars].length} characters, ${Math.round(out.length / 1024)} KB`);
  }
  writeFileSync(CHARS_FILE, chars);
}

/** The font with a new name table: family FAMILY, style `weight`, and the original copyright and
 *  licence notices. Rebuilds the table directory and checksums (OpenType spec, "Font file"). */
export function rename(font, weight) {
  const u16 = (b, o) => b.readUInt16BE(o), u32 = (b, o) => b.readUInt32BE(o);
  const n = u16(font, 4);
  const tables = new Map();
  for (let i = 0; i < n; i++) {
    const r = 12 + i * 16;
    const tag = font.toString('latin1', r, r + 4);
    tables.set(tag, Buffer.from(font.subarray(u32(font, r + 8), u32(font, r + 8) + u32(font, r + 12))));
  }
  // Keep the notices (copyright 0, trademark 7, manufacturer 8, designer 9, licence 13 and 14).
  const old = tables.get('name');
  const kept = [];
  const count = u16(old, 2), strings = u16(old, 4);
  for (let i = 0; i < count; i++) {
    const r = 6 + i * 12;
    const [pid, eid, lid, nid, len, off] = [0, 2, 4, 6, 8, 10].map((k) => u16(old, r + k));
    if (pid === 3 && eid === 1 && lid === 0x409 && [0, 7, 8, 9, 13, 14].includes(nid)) kept.push([nid, old.subarray(strings + off, strings + off + len)]);
  }
  const utf16 = (s) => { const b = Buffer.from(s, 'utf16le'); for (let i = 0; i < b.length; i += 2) [b[i], b[i + 1]] = [b[i + 1], b[i]]; return b; };
  const ribbi = weight === 'Regular';
  const records = [
    ...kept,
    [1, utf16(ribbi ? FAMILY : `${FAMILY} ${weight}`)],
    [2, utf16('Regular')],
    [3, utf16(`${FAMILY.replace(/ /g, '')}-${weight}`)],
    [4, utf16(`${FAMILY} ${weight}`)],
    [6, utf16(`${FAMILY.replace(/ /g, '')}-${weight}`)],
    ...(ribbi ? [] : [[16, utf16(FAMILY)], [17, utf16(weight)]]),
  ].sort((a, b) => a[0] - b[0]);
  const head = Buffer.alloc(6 + records.length * 12);
  head.writeUInt16BE(0, 0); head.writeUInt16BE(records.length, 2); head.writeUInt16BE(head.length, 4);
  let off = 0;
  records.forEach(([nid, str], i) => {
    const r = 6 + i * 12;
    [3, 1, 0x409, nid, str.length, off].forEach((v, k) => head.writeUInt16BE(v, r + k * 2));
    off += str.length;
  });
  tables.set('name', Buffer.concat([head, ...records.map(([, s]) => s)]));
  // The CFF table keeps its internal PostScript name; software lists fonts by the name table.
  const tags = [...tables.keys()].sort();
  const pad = (b) => Buffer.concat([b, Buffer.alloc((4 - (b.length % 4)) % 4)]);
  const sum = (b) => { const p = pad(b); let s = 0; for (let i = 0; i < p.length; i += 4) s = (s + p.readUInt32BE(i)) >>> 0; return s; };
  tables.get('head').writeUInt32BE(0, 8);
  const dir = Buffer.alloc(12 + tags.length * 16);
  font.copy(dir, 0, 0, 4);
  dir.writeUInt16BE(tags.length, 4);
  const es = Math.floor(Math.log2(tags.length));
  dir.writeUInt16BE(16 * 2 ** es, 6); dir.writeUInt16BE(es, 8); dir.writeUInt16BE(tags.length * 16 - 16 * 2 ** es, 10);
  let at = dir.length;
  const bodies = tags.map((tag, i) => {
    const b = tables.get(tag), r = 12 + i * 16;
    dir.write(tag, r, 'latin1');
    dir.writeUInt32BE(sum(b), r + 4); dir.writeUInt32BE(at, r + 8); dir.writeUInt32BE(b.length, r + 12);
    at += pad(b).length;
    return pad(b);
  });
  const out = Buffer.concat([dir, ...bodies]);
  const headAt = u32(dir, 12 + tags.indexOf('head') * 16 + 8);
  out.writeUInt32BE((0xb1b0afba - sum(out)) >>> 0, headAt + 8);
  return out;
}
