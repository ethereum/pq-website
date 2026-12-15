// Dates in English copy ("9 December 2026", "10–12 Oct 2026", "17–18 Nov", "December 2028") are lifted
// out of each segment as {D0}, {D1}... before it is keyed and translated, and formatted per locale when
// the page is rendered. A date that moves (the daily "As of" line) then never makes a sentence stale.

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const SHORT = { Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5, Jul: 6, Aug: 7, Sep: 8, Sept: 8, Oct: 9, Nov: 10, Dec: 11 };
const M = `(${MONTHS.join('|')}|Sept|${Object.keys(SHORT).join('|')})`;
const D = '(\\d{1,2})';
const Y = '(\\d{4})';
const DASH = '[–-]';

// Longest shapes first. Every shape has a day or a year, so a bare month ("in May") stays prose.
const SHAPES = [
  // 23 Nov–2 Dec 2026 / 23 November–2 December
  { re: `${D} ${M}${DASH}${D} ${M}(?: ${Y})?`, parse: (m) => ({ d1: +m[1], m1: m[2], d2: +m[3], m2: m[4], y: m[5] }) },
  // 10–12 Oct 2026 / 17–18 Nov
  { re: `${D}${DASH}${D} ${M}(?: ${Y})?`, parse: (m) => ({ d1: +m[1], d2: +m[2], m1: m[3], m2: m[3], y: m[4] }) },
  // 9 December 2026 / 9 Dec 2026 / 9 Dec
  { re: `${D} ${M}(?: ${Y})?`, parse: (m) => ({ d1: +m[1], m1: m[2], y: m[3] }) },
  // December 2028
  { re: `${M} ${Y}`, parse: (m) => ({ m1: m[1], y: m[2] }) },
];
const DATE_RE = new RegExp(`(?<![\\w-])(?:${SHAPES.map((s) => `(?:${s.re})`).join('|')})(?![\\w-])`, 'g');
const SHAPE_RES = SHAPES.map((s) => ({ ...s, rx: new RegExp(`^${s.re}$`) }));

const monthIndex = (name) => (name in SHORT && name.length <= 4 && !MONTHS.includes(name) ? SHORT[name] : MONTHS.indexOf(name));
const isShort = (name) => !MONTHS.includes(name);

/** Parse one matched date string. Returns null when it is not a real date (e.g., "31 Feb"). */
export function parseDate(text) {
  for (const s of SHAPE_RES) {
    const m = text.match(s.rx);
    if (!m) continue;
    const p = s.parse(m);
    const m1 = monthIndex(p.m1);
    const m2 = p.m2 ? monthIndex(p.m2) : m1;
    if (m1 < 0 || m2 < 0) return null;
    if ((p.d1 && (p.d1 < 1 || p.d1 > 31)) || (p.d2 && (p.d2 < 1 || p.d2 > 31))) return null;
    return { d1: p.d1, d2: p.d2, m1, m2, y: p.y ? +p.y : undefined, short: isShort(p.m1) };
  }
  return null;
}

/** Replace each date in `text` with {D<n>}, numbering from `start`. Returns the new text and the dates. */
export function liftDates(text, start = 0) {
  const dates = [];
  const out = text.replace(DATE_RE, (match) => {
    if (!parseDate(match)) return match;
    dates.push(match);
    return `{D${start + dates.length - 1}}`;
  });
  return { text: out, dates };
}

const utc = (y, m, d) => new Date(Date.UTC(y ?? 2000, m, d ?? 1));

/** Format an English date string for a locale (config.mjs `intl`). Unknown shapes come back unchanged.
 *  `alone`: the date is the whole text (a label in a list of dates). "May" is the same word short and
 *  long, so it cannot say which it is; alone, it is taken as short, like the "Apr" and "Jun" beside it. */
export function formatDate(text, locale, { alone = false } = {}) {
  const p = parseDate(text);
  if (!p) return text;
  const short = p.short || (alone && p.d1 && /\bMay\b/.test(text) && !/\b(?:January|February|March|April|June|July|August|September|October|November|December)\b/.test(text));
  const month = short ? 'short' : 'long';
  const fmt = (o) => new Intl.DateTimeFormat(locale.intl, { timeZone: 'UTC', ...o });
  if (!p.d1) return fmt({ month, year: 'numeric' }).format(utc(p.y, p.m1));
  const opts = { day: 'numeric', month, ...(p.y ? { year: 'numeric' } : {}) };
  const a = utc(p.y, p.m1, p.d1);
  if (!p.d2) return fmt(opts).format(a);
  const b = utc(p.y, p.m2, p.d2);
  if (locale.code === 'zh') {
    // Intl's zh range is numeric (2026/12/9 – 2026/12/12); write it the way Chinese prose does.
    const y = p.y ? `${p.y}年` : '';
    return p.m1 === p.m2
      ? `${y}${p.m1 + 1}月${p.d1}日至${p.d2}日`
      : `${y}${p.m1 + 1}月${p.d1}日至${p.m2 + 1}月${p.d2}日`;
  }
  return fmt(opts).formatRange(a, b);
}
