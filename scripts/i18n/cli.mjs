#!/usr/bin/env node
// The translation loop (docs/i18n.md). Reads the English pages in dist/, so build first.
//
//   npm run i18n -- status [code…]         what is not translated yet, written to i18n/.work/<code>.pending.json
//   npm run i18n -- apply <code> <file>    check translations ({ "<English>": "<translation>" }) and add the good ones
//                                          (--dry: check only)
//   npm run i18n -- check [code…]          check every translation the pages use; exits 1 on an error
//   npm run i18n -- prune [code…]          drop translations no page uses any more (dated guidance keeps both its sides)
//   npm run i18n -- og-font                rebuild the Chinese share-card font subset (scripts/i18n/og-font.mjs)
//
// --offline: use i18n/terms.json only, not ETHGlossary.

import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import { processPage, translateText, unescapeText, escapeText } from './segment.mjs';
import { linkText } from '../../src/lib/eip-links.ts';
import { buildSubset, missingChars, CJK_LOCALE } from './og-font.mjs';
import { loadTM, saveTM, ROOT } from './tm.mjs';
import { checkEntry, termsIn, splitKey } from './check.mjs';
import { pagePaths } from '../../integrations/i18n.mjs';
import { LOCALES } from '../../i18n/config.mjs';

const GLOSSARY_API = process.env.GLOSSARY_API_URL || 'https://glossary.ethereum.org/api/v1';
const DIST = path.join(ROOT, 'dist');
const WORK = path.join(ROOT, 'i18n', '.work');
const args = process.argv.slice(2);
const offline = args.includes('--offline');
const [cmd, ...rest] = args.filter((a) => !a.startsWith('--'));

const die = (msg) => { console.error(msg); process.exit(1); };
const localesFrom = (codes) => (codes.length ? codes.map((c) => LOCALES.find((l) => l.code === c) ?? die(`unknown locale ${c}`)) : LOCALES);

/** Every English segment the pages use: src -> { words, pages, before, after }. In page order. */
function collect() {
  if (!existsSync(path.join(DIST, 'index.html'))) die('No dist/. Run `npm run build` first.');
  const all = new Map();
  for (const p of pagePaths(DIST)) {
    const file = path.join(DIST, p.endsWith('/') ? `${p}index.html` : p);
    const segs = processPage(readFileSync(file, 'utf8')).segments;
    segs.forEach((s, i) => {
      const e = all.get(s.src) ?? { src: s.src, kind: s.kind, words: s.words, pages: [] };
      if (!e.pages.includes(p)) e.pages.push(p);
      // Context from the first page it appears on: the text around it.
      if (!e.before && !e.after) {
        const near = (j) => (segs[j] && segs[j].kind === 'text' ? segs[j].src.slice(0, 240) : undefined);
        e.before = near(i - 1);
        e.after = near(i + 1);
      }
      all.set(s.src, e);
    });
  }
  return all;
}

/** Glossary for a locale: i18n/terms.json, then ETHGlossary terms found in `text` (cached per run). */
async function glossary(locale, text) {
  const local = JSON.parse(readFileSync(path.join(ROOT, 'i18n', 'terms.json'), 'utf8')).terms.flatMap((t) => {
    const forms = [t.en, ...(t.aliases ?? [])];
    return forms.map((en) => ({ en, tr: t.keep ? t.en : t[locale.code], keep: !!t.keep, override: !!t.override, note: t.note, source: 'local' }));
  });
  if (offline) return local;
  const cache = path.join(WORK, `glossary-${locale.code}.json`);
  let remote;
  try {
    const res = await fetch(`${GLOSSARY_API}/filter`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ content: text.slice(0, 1_000_000), language: locale.glossary, fileType: 'markdown' }),
      signal: AbortSignal.timeout(20_000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    remote = (await res.json()).terms.map((t) => ({ en: t.english, tr: t.translation, note: t.note, source: 'ethglossary' }));
    mkdirSync(WORK, { recursive: true });
    writeFileSync(cache, JSON.stringify(remote, null, 2));
  } catch (e) {
    if (!existsSync(cache)) die(`ETHGlossary is not reachable (${e.message}). Use --offline to go on with i18n/terms.json only.`);
    console.warn(`ETHGlossary is not reachable (${e.message}); using the copy from the last run.`);
    remote = JSON.parse(readFileSync(cache, 'utf8'));
  }
  // ETHGlossary wins for a term it has, unless this site overrides it (i18n/terms.json `override`).
  const same = (a, b) => a.en.toLowerCase() === b.en.toLowerCase();
  const overrides = local.filter((l) => l.override);
  return [...remote.filter((r) => !overrides.some((o) => same(o, r))), ...local.filter((l) => l.override || !remote.some((r) => same(r, l)))];
}
const plain = (s) => s.replace(/<\/?\d+\/?>|\{D\d+\}/g, ' ');

/** Word-set similarity, for finding the old version of a changed sentence. */
const tokens = (s) => new Set(plain(s).toLowerCase().match(/[\p{L}\p{N}]+/gu) || []);
const similar = (a, b) => { let n = 0; for (const t of a) if (b.has(t)) n++; return n / Math.max(1, a.size + b.size - n); };

async function status(codes) {
  const segs = collect();
  mkdirSync(WORK, { recursive: true });
  for (const locale of localesFrom(codes)) {
    const tm = loadTM(locale.code);
    const missing = [...segs.values()].filter((s) => !tm.has(s.src));
    const orphans = [...tm.keys()].filter((k) => !segs.has(k)).map((k) => ({ en: k, tr: tm.get(k), t: tokens(k) }));
    const terms = await glossary(locale, missing.map((s) => plain(s.src)).join('\n'));
    const items = missing.map((s) => {
      const t = tokens(s.src);
      const best = orphans.map((o) => ({ o, sim: similar(t, o.t) })).sort((a, b) => b.sim - a.sim)[0];
      return {
        src: s.src,
        pages: s.pages.slice(0, 3),
        ...(s.before ? { before: s.before } : {}),
        ...(s.after ? { after: s.after } : {}),
        // The translation of the sentence this one replaced, to edit rather than start over.
        ...(best && best.sim >= 0.5 ? { previous: { en: best.o.en, tr: best.o.tr } } : {}),
        terms: termsIn(splitKey(s.src).text, terms).map((g) => g.en),
      };
    });
    const used = new Set(items.flatMap((i) => i.terms));
    const out = path.join(WORK, `${locale.code}.pending.json`);
    writeFileSync(out, JSON.stringify({ locale: locale.code, language: locale.english, glossary: terms.filter((g) => used.has(g.en)).map(({ en, tr, keep, note }) => ({ en, tr, ...(keep ? { keep } : {}), ...(note ? { note } : {}) })), items }, null, 2));
    const total = [...segs.values()].reduce((a, s) => a + s.words, 0);
    const todo = missing.reduce((a, s) => a + s.words, 0);
    console.log(`${locale.code}: ${missing.length} of ${segs.size} segments to translate (${todo} of ${total} words, ${Math.round((1 - todo / total) * 100)}% done); ${orphans.length} unused in the memory. -> ${path.relative(ROOT, out)}`);
  }
}

async function apply(code, file) {
  const locale = localesFrom([code])[0];
  if (!file) die('usage: apply <code> <file>');
  const input = JSON.parse(readFileSync(file, 'utf8'));
  const entries = Array.isArray(input) ? input.map((x) => [x.src, x.tr]) : Object.entries(input);
  const tm = loadTM(locale.code);
  const terms = await glossary(locale, entries.map(([s]) => plain(s)).join('\n'));
  // A key no page uses is a typo or a shortened key: it would sit unused until `prune`.
  const used = existsSync(path.join(DIST, 'index.html')) ? collect() : null;
  let added = 0, rejected = 0, warned = 0;
  for (const [src, tr] of entries) {
    const { errors, warnings } = checkEntry(src, tr, locale, terms);
    if (used && !used.has(src)) errors.push('no page uses this English (a shortened or stale key?)');
    if (errors.length) { rejected++; console.log(`REJECTED ${JSON.stringify(src.slice(0, 80))}\n  ${errors.join('\n  ')}`); continue; }
    if (warnings.length) { warned++; console.log(`warning ${JSON.stringify(src.slice(0, 80))}\n  ${warnings.join('\n  ')}`); }
    tm.set(src, tr);
    added++;
  }
  if (!args.includes('--dry')) saveTM(locale.code, tm);
  console.log(`${locale.code}: ${added} ${args.includes('--dry') ? 'would be added' : 'added'} (${warned} with warnings), ${rejected} rejected.`);
  if (rejected) process.exitCode = 1;
}

async function check(codes) {
  const segs = collect();
  let failed = false;
  for (const locale of localesFrom(codes)) {
    const tm = loadTM(locale.code);
    const used = [...tm.entries()].filter(([src]) => segs.has(src));
    const terms = await glossary(locale, used.map(([s]) => plain(s)).join('\n'));
    let errs = 0, warns = 0;
    for (const [src, tr] of used) {
      const { errors, warnings } = checkEntry(src, tr, locale, terms);
      errs += errors.length; warns += warnings.length;
      if (errors.length || warnings.length) console.log(`${errors.length ? 'ERROR' : 'warning'} [${locale.code}] ${JSON.stringify(src.slice(0, 90))}\n  ${[...errors, ...warnings].join('\n  ')}`);
    }
    // A Chinese share card can only show the characters its font subset has.
    if (locale.code === CJK_LOCALE) {
      const gaps = missingChars(cardTexts(locale).join(''));
      if (gaps.length) { errs++; console.log(`ERROR [${locale.code}] share cards use characters the font subset lacks: ${gaps.join('')}\n  run \`npm run i18n -- og-font\` and commit src/assets/og/`); }
    }
    console.log(`${locale.code}: ${used.length} translations checked, ${errs} errors, ${warns} warnings.`);
    if (errs) failed = true;
  }
  if (failed) process.exitCode = 1;
}

/** The share cards' words (pq:card-title, pq:card-line on each English page), in a locale. */
function cardTexts(locale) {
  const tm = loadTM(locale.code);
  const out = new Set();
  for (const p of pagePaths(DIST)) {
    const html = readFileSync(path.join(DIST, p.endsWith('/') ? `${p}index.html` : p), 'utf8');
    for (const m of html.matchAll(/<meta name="pq:card-(?:title|line)" content="([^"]*)"/g)) out.add(translateText(unescapeText(m[1]), locale, (k) => tm.get(k) ?? null).text);
  }
  return [...out];
}

async function ogFont() {
  collect();
  await buildSubset(cardTexts(localesFrom([CJK_LOCALE])[0]), path.join(WORK, 'fonts'));
}

/** The English of dated guidance on both sides of its date (personas.json, `until` and `after`): a build shows
 *  one side only, so `prune` must not take the other for unused. */
function datedSegments(personas = JSON.parse(readFileSync(path.join(ROOT, 'src/content/pqai/personas.json'), 'utf8'))) {
  const texts = personas.filter((p) => p.until).flatMap((p) => [p, p.after].filter(Boolean)
    .flatMap((x) => [x.name, x.who, x.changes, ...x.actions.flatMap((a) => (typeof a === 'string' ? [a] : [a.lead, ...a.points]))]).filter(Boolean));
  return new Set(texts.flatMap((t) => [linkText(t), escapeText(t)].flatMap((html) => processPage(`<!doctype html><html><head></head><body><p>${html}</p></body></html>`).segments.map((s) => s.src))));
}

function prune(codes) {
  const segs = collect();
  const dated = datedSegments();
  // A page can add its own words around one ("This is for you if: …").
  const datedTexts = [...dated];
  for (const locale of localesFrom(codes)) {
    const tm = loadTM(locale.code);
    const before = tm.size;
    for (const k of [...tm.keys()]) if (!segs.has(k) && !dated.has(k) && !datedTexts.some((t) => k.includes(t))) tm.delete(k);
    saveTM(locale.code, tm);
    console.log(`${locale.code}: ${before - tm.size} unused translations removed, ${tm.size} kept.`);
  }
}

const run = { status: () => status(rest), apply: () => apply(rest[0], rest[1]), check: () => check(rest), prune: () => prune(rest), 'og-font': () => ogFont() }[cmd];
if (!run) die('usage: npm run i18n -- status|apply|check|prune|og-font [args] (see scripts/i18n/cli.mjs)');
await run();
