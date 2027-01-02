// The note on a translated page that is not fully translated yet (docs/i18n.md): it tells the reader, in
// their language, that part of the page is still in English, about how much, since when, and links the
// English page. integrations/i18n.mjs adds it after translating the page, so its own words never count
// toward coverage.
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { GAP_NOTICE, GAP_MIN_WORDS, LOCALES } from '../../i18n/config.mjs';
import { formatDate } from './dates.mjs';

/** The words a reader sees in the page's own content: the text inside <main> (kind 'text'), not the nav,
 *  the footer or <title>, which are the same on every page and translated long before a new page is.
 *  Attributes, meta tags, JSON-LD and the briefs' JSON island (every page carries it whole for the brief
 *  dialog) are left out too. */
export function visibleWords(segments) {
  let total = 0, done = 0;
  for (const s of segments) {
    if (s.kind !== 'text' || !s.main) continue;
    total += s.words;
    if (s.done) done += s.words;
  }
  return { total, done };
}

/** How much of the page is still English, as a whole percent for the note, or null when the note is not
 *  worth showing: nothing is English, or fewer than GAP_MIN_WORDS words are (a month name, one new label).
 *  Whole percents below 10% and above 90%, where a point matters; the nearest 5% between. Never 0 or 100:
 *  under half a percent is "less than 1%", and the most it says is 99%. */
export function pendingShare({ total, done }) {
  if (!total || total - done < GAP_MIN_WORDS) return null;
  const p = (total - done) / total;
  if (p < 0.005) return { under: true, pct: 1 };
  const n = p < 0.1 || p > 0.9 ? Math.round(p * 100) : Math.round(p * 20) * 5;
  return { under: false, pct: Math.min(99, Math.max(1, n)) };
}

/** A page that opts out (data-i18n-gap="off" on its <main>: the arcade, one screen tall). */
export const gapOff = (html) => /<main\b[^>]*\sdata-i18n-gap="off"/.test(html);

/** Whether a translated page gets the note: the check in scripts/check-seo.mjs asks the same. */
export const wantsGap = (html, words) => !gapOff(html) && pendingShare(words) != null;

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

/** The note's HTML for a locale, or '' when there is none to show. `english` is the English page's path
 *  ('/plan/'); `since` (YYYY-MM-DD, optional) is when the English began to change after the last
 *  translation sync (driftSince), and adds the sentence that says so. */
export function gapNotice(code, words, english, since) {
  const share = pendingShare(words);
  const t = GAP_NOTICE[code];
  const locale = LOCALES.find((l) => l.code === code);
  if (!share || !t || !locale) return '';
  const amount = (share.under ? t.under : t.about).replace('{pct}', String(share.pct));
  const parts = [t.text.replace('{share}', amount)];
  if (since) parts.push(t.since.replace('{date}', formatDate(englishDate(since, 'long'), locale)));
  const text = parts.map(esc).join(t.sep);
  return `<div class="i18n-gap wrap" role="note" data-nosnippet><p>${text}${t.sep}<a href="${esc(english)}" hreflang="en">${esc(t.link)}</a></p></div>`;
}

/** Where the note goes: at the page's slot (data-i18n-gap-slot, an empty element the page places, as the
 *  homepage does after its hero), or else first in <main>. */
const SLOT = /<(\w+)\b[^>]*\sdata-i18n-gap-slot\b[^>]*>\s*<\/\1>/;

/** The page with the note, or as it was when there is none to add. */
export function addGapNotice(html, code, words, english, since) {
  if (gapOff(html)) return html;
  const note = gapNotice(code, words, english, since);
  if (!note) return html;
  if (SLOT.test(html)) return html.replace(SLOT, () => note);
  return html.replace(/<main id="main-content"[^>]*>/, (m) => m + note);
}

/** The note's link pointed somewhere else: the Markdown twin links the English twin, not the page. */
export const gapLinkTo = (html, href) =>
  html.replace(/(<div class="i18n-gap[^"]*"[^>]*><p>.*?<a href=")[^"]*(" hreflang="en">)/, (_, a, b) => `${a}${esc(href)}${b}`);

/** '2027-01-02' as English: '2 January 2027' ('long') or '2 Jan 2027' ('short'), in UTC. */
export const englishDate = (iso, month = 'short') =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month, year: 'numeric', timeZone: 'UTC' }).replace('Sept', 'Sep');

/** What makes the English change: the pages' sources, the build's integrations, the i18n settings. */
export const DRIFT_PATHS = ['src', 'integrations', 'i18n/config.mjs'];
const ROOT = fileURLToPath(new URL('../../', import.meta.url));

/**
 * When the English began to drift from a locale's translations, from git: the commit date (UTC) of the
 * first commit on HEAD's first-parent history after the last one that changed i18n/tm/<code>.json, among
 * the commits that touched DRIFT_PATHS. Every translation sync translates everything, so any gap a page
 * has began after it. Returns { date: 'YYYY-MM-DD', sha, sync } or, when git cannot say, { reason }:
 * no git or no repository, a shallow clone that does not reach the sync, no sync, or no change since.
 * Never a guess: without a date the note leaves the sentence out.
 */
export function driftSince(code, { cwd = ROOT, paths = DRIFT_PATHS } = {}) {
  const git = (...args) => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 20_000 }).trim();
  const tm = `i18n/tm/${code}.json`;
  try {
    if (git('rev-parse', '--is-inside-work-tree') !== 'true') return { reason: 'no git history' };
  } catch {
    return { reason: 'no git history' };
  }
  try {
    const shallow = git('rev-parse', '--is-shallow-repository') === 'true';
    const sync = git('log', '--first-parent', '-1', '--format=%H', 'HEAD', '--', tm);
    // In a shallow clone the oldest commit there seems to add every file, the memory included: a sync
    // found there, with no parent, may not be one.
    const grafted = shallow && sync && git('rev-list', '--parents', '-n', '1', sync).split(' ').length < 2;
    if (!sync || grafted) return { reason: shallow ? 'no git history (shallow)' : `no commit changed ${tm}` };
    const first = git('log', '--first-parent', '--reverse', '--format=%H %ct', `${sync}..HEAD`, '--', ...paths).split('\n')[0];
    if (!first) return { reason: `no English change since ${sync.slice(0, 7)}`, sync };
    const [sha, ct] = first.split(' ');
    return { date: new Date(Number(ct) * 1000).toISOString().slice(0, 10), sha, sync };
  } catch {
    return { reason: 'no git history' };
  }
}
