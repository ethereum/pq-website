// npm run lint:copy: checks the rules in docs/content-style.md that a script can check, on the built
// pages in dist/ (visible text, hidden descriptions, figure readouts and labels, alt, aria, title and
// meta text, structured data), the content collections in src/content/pqai/ and the built
// dist/llms*.txt. Protected content, the explainer drafts and the titles of official posts, quoted
// verbatim, are skipped (scripts/copy-protected.mjs). Exits 1 on any hit. Run `npm run build` first.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { LOCALES } from '../i18n/config.mjs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { EXCLUDED_PAGES, PROTECTED, LLMS_MIRRORS, OFFICIAL_TITLES } from './copy-protected.mjs';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const DIST = join(ROOT, 'dist');

const FILLER = ['delve', 'delves', 'delving', 'crucial', 'crucially', 'pivotal', 'robust', 'robustly', 'seamless', 'seamlessly', 'landscape', 'landscapes', 'leverage', 'leverages', 'leveraging', 'unlock', 'unlocks', 'unlocked', 'unlocking', 'navigate', 'navigates', 'navigating', 'journey', 'journeys', 'ensure', 'ensures', 'ensured', 'ensuring', 'foster', 'fosters', 'fostering', 'holistic', 'empower', 'empowers', 'empowering', 'realm', 'tapestry', 'testament', 'game-changer', 'game-changing', 'cutting-edge', 'very', 'truly', 'incredibly'];
const MONTH = '(?:January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)';
const RULES = [
  { id: 'em dash', re: /—/g },
  { id: 'spaced hyphen as a dash', re: /\S \- \S/g },
  { id: 'filler word', re: new RegExp(`\\b(?:${FILLER.join('|')})\\b`, 'gi') },
  { id: 'month-first date', re: new RegExp(`\\b${MONTH}\\.? \\d{1,2}(?!\\d)(?:st|nd|rd|th)?\\b`, 'g') },
  { id: 'on-chain or off-chain', re: /\b(?:on|off)-chain\b/gi },
  { id: 'lowercase eth', re: /(?<![\w.\/@-])eth(?![\w.\/@-])/g },
  { id: 'e.g. or i.e. without a comma', re: /\b(?:e\.g|i\.e)\.(?!,)/g },
  { id: 'ellipsis', re: /…|(?<!\.)\.\.\.(?!\.)/g },
];

const decode = (s) => s
  .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
  .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d))
  .replace(/&quot;/g, '"').replace(/&apos;|&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&rarr;/g, '→').replace(/&amp;/g, '&');
const norm = (s) => s.replace(/\s+/g, ' ').trim();
/** Remove protected text and official post titles from a run of text, so only in-scope copy is checked. */
const unprotect = (s) => { let t = norm(s); for (const p of [...PROTECTED, ...OFFICIAL_TITLES]) if (t.includes(p)) t = t.split(p).join(' ⟨protected⟩ '); return t; };
const urls = (s) => s.replace(/\bhttps?:\/\/\S+/g, ' ').replace(/\b[\w.-]+\.(?:org|com|ch|io|md|pdf|json|xyz|dev|net)(?:\/\S*)?/g, ' ');

/** Every string value in a JSON value. */
const strings = (v, out = []) => { if (typeof v === 'string') out.push(v); else if (Array.isArray(v)) v.forEach((x) => strings(x, out)); else if (v && typeof v === 'object') Object.values(v).forEach((x) => strings(x, out)); return out; };

/** The copy of one built page: text runs, attribute text, JSON strings, and its headings. */
function pageCopy(html) {
  const runs = [];
  // Structured data and embedded JSON (brief data, figure data): their string values.
  for (const m of html.matchAll(/<script[^>]*type="application\/(?:ld\+)?json"[^>]*>([\s\S]*?)<\/script>/g)) { try { runs.push(...strings(JSON.parse(m[1]))); } catch { /* not JSON */ } }
  for (const m of html.matchAll(/\sdata-fig="([^"]*)"/g)) { try { const d = JSON.parse(decode(m[1])); runs.push(...strings([d.rest?.label, d.play?.map((s) => s.label), Object.values(d.named ?? {}).map((s) => s.label), Object.values(d.labels ?? {})])); } catch { /* skip */ } }
  for (const m of html.matchAll(/\s(?:alt|aria-label|title|placeholder|content|data-label|data-on|data-off|data-t-[\w-]+)="([^"]*)"/g)) runs.push(decode(m[1]));
  // Titles of published works (EF blog posts, read from the feed at build time) stay as their authors
  // wrote them: the page marks them with data-work-title.
  const body = html.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<span data-work-title[^>]*>[^<]*<\/span>/g, ' ');
  const headings = [...body.matchAll(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/g)].map((m) => norm(decode(m[2].replace(/<[^>]+>/g, ' '))));
  // Visible and screen-reader text: block-level tags become breaks so runs don't merge.
  const text = decode(body.replace(/<(?:\/?(?:p|li|h[1-6]|div|section|header|footer|nav|td|th|dt|dd|figcaption|summary|button|br|ul|ol|figure|main|article|aside|label|select|option|table|tr)\b)[^>]*>/gi, '\n').replace(/<[^>]+>/g, ''));
  runs.push(...text.split('\n'));
  return { runs: runs.map((r) => norm(r)).filter(Boolean), headings };
}

const hits = new Map(); // rule + snippet -> files
const hit = (rule, snippet, file) => { const k = `${rule}\u0000${snippet}`; if (!hits.has(k)) hits.set(k, new Set()); hits.get(k).add(file); };
function check(runs, file) {
  for (const raw of runs) {
    const t = urls(unprotect(raw));
    for (const r of RULES) for (const m of t.matchAll(r.re)) {
      const i = m.index ?? 0;
      hit(r.id, `…${t.slice(Math.max(0, i - 40), i + m[0].length + 40)}…`, file);
    }
  }
}

// 1. Built pages.
if (!existsSync(DIST)) { console.error('lint:copy: no dist/. Run npm run build first.'); process.exit(2); }
const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));
// The English pages only. Translated pages (dist/zh/, dist/es/; docs/i18n.md) follow their own
// language's punctuation and are checked by `npm run i18n -- check`.
const LOCALE_DIRS = new Set(LOCALES.map((l) => l.code));
const english = (rel) => !LOCALE_DIRS.has(rel.split('/')[0]);
const pages = walk(DIST).filter((f) => f.endsWith('.html') && english(relative(DIST, f)));
let checked = 0;
for (const f of pages) {
  const rel = relative(DIST, f).replace(/(^|\/)index\.html$/, '').replace(/\.html$/, '');
  if (EXCLUDED_PAGES.some((x) => rel === x || rel.startsWith(x + '/'))) continue;
  const { runs, headings } = pageCopy(readFileSync(f, 'utf8'));
  check(runs, `/${rel}${rel ? '/' : ''}`);
  // A heading of two or more sentences keeps its full stops ("Ethereum is safe today. We are making
  // sure it stays that way.").
  for (const h of headings) if (/\.\s*$/.test(h) && !/[.?!]\s+\S/.test(h) && !PROTECTED.includes(h)) hit('heading ends with a full stop', h, `/${rel}${rel ? '/' : ''}`);
  checked++;
}
// 2. Content collections.
const coll = join(ROOT, 'src/content/pqai');
for (const f of readdirSync(coll).filter((x) => x.endsWith('.json'))) check(strings(JSON.parse(readFileSync(join(coll, f), 'utf8'))), `src/content/pqai/${f}`);
// 3. llms.txt, llms-full.txt and the pages' Markdown twins (/plan.md and so on), as built from the
//    page sources (src/lib/llms.ts, src/lib/page-md.ts). Their protected parts are skipped like the
//    pages; the twin of an excluded page (/cambridge.md) is skipped whole, and so are the translated twins.
const twins = walk(DIST).map((f) => relative(DIST, f)).filter((f) => f.endsWith('.md') && english(f) && !EXCLUDED_PAGES.includes(f.slice(0, -3)));
for (const f of ['llms.txt', 'llms-full.txt', ...twins]) {
  const p = join(DIST, f);
  if (!existsSync(p)) continue;
  // Sections that mirror protected text (LLMS_MIRRORS) are skipped, from their heading to the next
  // heading of the same or a higher level.
  let skip = 0;
  const lines = [];
  for (const l of readFileSync(p, 'utf8').split(/\n/)) {
    const h = l.match(/^(#+)\s*(.*)$/);
    if (h) {
      const level = h[1].length;
      if (skip && level <= skip) skip = 0;
      if (!skip && LLMS_MIRRORS.includes(h[2].trim())) { skip = level; continue; }
    }
    if (!skip) lines.push(l.replace(/^#+\s*/, '').replace(/^[-*>]\s+/, ''));
  }
  check(lines, `/${f}`);
}

if (!hits.size) { console.log(`lint:copy: ${checked} pages, the content collections and llms files are clean.`); process.exit(0); }
const byRule = {};
for (const [k, files] of hits) { const [rule, snip] = k.split('\u0000'); (byRule[rule] ??= []).push(`  ${snip}\n      in ${[...files].slice(0, 4).join(', ')}${files.size > 4 ? ` and ${files.size - 4} more` : ''}`); }
for (const [rule, list] of Object.entries(byRule)) console.log(`\n${rule} (${list.length}):\n${list.join('\n')}`);
console.log(`\nlint:copy: ${hits.size} problems in ${checked} pages, the content collections and llms files. See docs/content-style.md.`);
process.exit(1);
