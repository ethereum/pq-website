// Warns about expected dates that have passed: an item still marked as not yet happened, or text
// that still says "is due" or "will launch on" a date that is already behind us. Content goes stale
// quietly when a call or a launch happens and nobody updates its status; this lists what to check.
//
//   node scripts/check-dates.mjs            warn, exit 0
//   node scripts/check-dates.mjs --strict   warn, exit 1 if anything is stale
//   --today=YYYY-MM-DD                      check as of another day (UTC); default today
//
// It reads:
//   src/content/pqai/dates.json, events.json   items whose `state` is Scheduled, Due, Upcoming or Next,
//                                              dated by `start`, or else by a day-first `when`
//   src/data/pq-path.ts DEVNETS                rows with status 'Upcoming' and a dated `launched`
//   dist/ (after a build)                      the visible text of every page, the Markdown twins and
//                                              llms files, for "due to launch on", "is due", "are due",
//                                              "expected on", "will launch on" followed by a past date
//
// An item with an `outcome` is reported too: the page shows it as held, but its state still says it
// is to come.
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const DAY = 86_400_000;

/** States that say an item has not happened yet. */
export const OPEN_STATES = new Set(['Scheduled', 'Due', 'Upcoming', 'Next']);

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const MONTH_RE = '(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|June?|July?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)';
/** A day-first date: "11 December", "11 Dec 2026", "About 27 Nov". */
const DAY_FIRST = new RegExp(`\\b(\\d{1,2})\\s+${MONTH_RE}\\b(?:\\s+(\\d{4}))?`, 'i');

/** Midnight UTC of a YYYY-MM-DD day, in ms. */
export const dayStart = (iso) => Date.parse(`${iso}T00:00:00Z`);

/**
 * A day-first date in `text`, as YYYY-MM-DD, or null. With no year, the year is the one that puts
 * the date nearest `today`: within six months back or forward.
 */
export function parseDayFirst(text, today) {
  const m = DAY_FIRST.exec(text);
  if (!m) return null;
  const day = Number(m[1]);
  const month = MONTHS.indexOf(m[2].slice(0, 3).toLowerCase());
  if (month < 0 || day < 1 || day > 31) return null;
  let year = m[3] ? Number(m[3]) : Number(today.slice(0, 4));
  const iso = (y) => `${y}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  if (!m[3]) {
    const diff = dayStart(iso(year)) - dayStart(today);
    if (diff > 183 * DAY) year -= 1;
    else if (diff < -183 * DAY) year += 1;
  }
  return iso(year);
}

/**
 * Whether a start ("2026-12-17T14:00:00Z" or a bare "2026-12-17") has passed by `today`: a timestamp
 * once its day is over, a bare date once its whole day is over (UTC), as the pages count it.
 */
export function isPast(start, today) {
  const t = /^\d{4}-\d{2}-\d{2}$/.test(start) ? dayStart(start) : Date.parse(start);
  if (Number.isNaN(t)) return false;
  return t < dayStart(today);
}

/** The date an item is expected on: its `start`, else a day-first `when`. */
export function itemDate(item, today) {
  if (item.start) return item.start;
  return item.when ? parseDayFirst(item.when, today) : null;
}

/** Stale items in one collection: open state, dated, and before today. */
export function staleItems(items, today) {
  const out = [];
  for (const item of items) {
    if (!OPEN_STATES.has(item.state)) continue;
    const date = itemDate(item, today);
    if (date && isPast(date, today)) out.push({ id: item.id, date: date.slice(0, 10), state: item.state, outcome: Boolean(item.outcome) });
  }
  return out;
}

/** Devnet rows from pq-path.ts that are still 'Upcoming' with a launch date before today. */
export function staleDevnets(source, today) {
  const out = [];
  const row = /\{\s*name:\s*'([^']+)'[^}]*?status:\s*'([^']+)'[^}]*?launched:\s*'([^']+)'/g;
  for (const m of source.matchAll(row)) {
    const [, name, status, launched] = m;
    if (status !== 'Upcoming') continue;
    const date = parseDayFirst(launched, today);
    if (date && isPast(date, today)) out.push({ id: name, date, state: status });
  }
  return out;
}

const PHRASES = ['due to launch on', 'is due', 'are due', 'expected on', 'will launch on'];
const PHRASE_RE = new RegExp(`\\b(${PHRASES.join('|').replace(/ /g, '\\s+')})\\b([^.;:]{0,40})`, 'gi');

/** Sentences in `text` that expect something on a date already past. */
export function stalePhrases(text, today) {
  const out = [];
  for (const m of text.matchAll(PHRASE_RE)) {
    const date = parseDayFirst(m[2], today);
    if (date && isPast(date, today)) {
      let from = Math.max(0, m.index - 60);
      if (from > 0) from = text.indexOf(' ', from) + 1 || from; // start on a whole word
      out.push({ phrase: m[1].toLowerCase(), date, context: text.slice(from, m.index + m[0].length).replace(/\s+/g, ' ').trim() });
    }
  }
  return out;
}

const ENTITIES = { nbsp: ' ', '#160': ' ', amp: '&', '#39': "'", '#x27': "'", rsquo: "'" };

/** Visible text of an HTML page: no scripts, styles or tags. */
export function htmlText(html) {
  return html
    .replace(/<(script|style|template)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    // One pass, so '&amp;#39;' stays '&#39;' rather than being unescaped twice.
    .replace(/&(nbsp|#160|amp|#39|#x27|rsquo);/g, (_, e) => ENTITIES[e])
    .replace(/\s+/g, ' ');
}

function walk(dir) {
  const files = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) files.push(...walk(p));
    else if (/\.(html|md|txt)$/.test(name)) files.push(p);
  }
  return files;
}

function main(argv) {
  const strict = argv.includes('--strict');
  const todayArg = argv.find((a) => a.startsWith('--today='));
  const today = todayArg ? todayArg.slice(8) : new Date().toISOString().slice(0, 10);
  const warnings = [];

  for (const name of ['dates', 'events']) {
    const file = `src/content/pqai/${name}.json`;
    const items = JSON.parse(readFileSync(join(ROOT, file), 'utf8'));
    for (const s of staleItems(items, today)) {
      warnings.push(`${file}  ${s.id}  ${s.date}  still "${s.state}"${s.outcome ? ' (has an outcome)' : ''}`);
    }
  }

  const path = 'src/data/pq-path.ts';
  for (const s of staleDevnets(readFileSync(join(ROOT, path), 'utf8'), today)) {
    warnings.push(`${path}  ${s.id}  ${s.date}  still "${s.state}"`);
  }

  const dist = join(ROOT, 'dist');
  if (existsSync(dist)) {
    const seen = new Set();
    for (const file of walk(dist)) {
      const raw = readFileSync(file, 'utf8');
      const text = file.endsWith('.html') ? htmlText(raw) : raw;
      for (const s of stalePhrases(text, today)) {
        const rel = relative(ROOT, file);
        const key = `${rel}|${s.context}`;
        if (seen.has(key)) continue;
        seen.add(key);
        warnings.push(`${rel}  ${s.date}  "${s.context}"`);
      }
    }
  } else {
    console.log('check:dates: no dist/, so the built pages were not scanned. Run npm run build first.');
  }

  if (warnings.length === 0) {
    console.log(`check:dates: no elapsed expected dates as of ${today}.`);
    return 0;
  }
  console.log(`check:dates: ${warnings.length} expected date(s) have passed as of ${today}:`);
  for (const w of warnings) console.log(`  warn  ${w}`);
  return strict ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = main(process.argv.slice(2));
}
