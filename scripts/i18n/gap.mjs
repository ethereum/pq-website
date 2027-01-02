// The note on a translated page that is not fully translated yet (docs/i18n.md): it tells the reader, in
// their language, that part of the page is still in English, about how much, and links the English page.
// integrations/i18n.mjs adds it after translating the page, so its own words never count toward coverage.
import { GAP_NOTICE } from '../../i18n/config.mjs';

/** The words a reader sees: the page's text (kind 'text'), not its attributes, meta tags, JSON-LD or the
 *  briefs' JSON island, which every page carries whole for the brief dialog. */
export function visibleWords(segments) {
  let total = 0, done = 0;
  for (const s of segments) {
    if (s.kind !== 'text') continue;
    total += s.words;
    if (s.done) done += s.words;
  }
  return { total, done };
}

/** How much of the page is still English, as a whole percent for the note, or null when none is.
 *  Whole percents below 10% and above 90%, where a point matters; the nearest 5% between. Never 0 or 100:
 *  under half a percent is "less than 1%", and the most it says is 99%. */
export function pendingShare({ total, done }) {
  if (!total || done >= total) return null;
  const p = (total - done) / total;
  if (p < 0.005) return { under: true, pct: 1 };
  const n = p < 0.1 || p > 0.9 ? Math.round(p * 100) : Math.round(p * 20) * 5;
  return { under: false, pct: Math.min(99, Math.max(1, n)) };
}

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

/** The note's HTML for a locale, or '' when the page is fully translated. `english` is the English page's
 *  path ('/plan/'). */
export function gapNotice(code, words, english) {
  const share = pendingShare(words);
  const t = GAP_NOTICE[code];
  if (!share || !t) return '';
  const amount = (share.under ? t.under : t.about).replace('{pct}', String(share.pct));
  const text = t.text.replace('{share}', amount);
  // No space after a full-width full stop (Chinese); one after a Latin one.
  const gap = /[。！？]$/.test(text) ? '' : ' ';
  return `<div class="i18n-gap wrap" role="note" data-nosnippet><p>${esc(text)}${gap}<a href="${esc(english)}" hreflang="en">${esc(t.link)}</a></p></div>`;
}

/** The page with the note at the top of its main content, or as it was when there is none to add. */
export function addGapNotice(html, code, words, english) {
  const note = gapNotice(code, words, english);
  return note ? html.replace(/<main id="main-content"[^>]*>/, (m) => m + note) : html;
}
