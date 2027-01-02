// Splits a built HTML page into translatable segments and writes a translated copy of it.
//
// A segment is a run of text and inline elements inside one block (a paragraph, a heading, a list item, a
// button). Inline elements become numbered placeholders, so the translator moves them but never sees
// their markup: `Read <0>the plan</0> first<1/>`. Paired placeholders wrap translatable text (links,
// emphasis); self-closing ones stand for content that is never translated (code, icons, line breaks).
// Dates become {D0}, {D1}... (dates.mjs). Copy in attributes, <meta>, JSON islands and JSON-LD is a
// segment of its own.
//
// The page is never re-serialized: each change is a splice at parse5's source offsets, so everything the
// translator does not touch stays byte for byte as Astro wrote it.

import { parse } from 'parse5';
import { liftDates, formatDate } from './dates.mjs';
import { ATTRS, ATTR_PREFIX, JSON_ATTRS, META, ISLANDS, LD_KEYS, LD_KEEP_TYPES } from '../../i18n/config.mjs';

const INLINE = new Set(['a', 'abbr', 'b', 'bdi', 'bdo', 'br', 'cite', 'code', 'data', 'del', 'dfn', 'em', 'i', 'img', 'ins', 'kbd', 'mark', 'q', 's', 'samp', 'small', 'span', 'strong', 'sub', 'sup', 'svg', 'time', 'u', 'var', 'wbr', 'tspan']);
/** Inline elements whose content is never translated: one self-closing placeholder each. */
const ATOMIC = new Set(['br', 'wbr', 'img', 'code', 'kbd', 'samp', 'var', 'svg', 'input', 'math']);
/** Atomic elements that carry no words: dropped from the edges of a segment. */
const EDGE = new Set(['br', 'wbr', 'img', 'svg', 'input']);
/** Never descend into these. */
const SKIP = new Set(['style', 'pre', 'code', 'kbd', 'samp', 'textarea', 'math', 'iframe', 'object', 'noscript']);

const LETTER = /\p{L}/u;
/** Segments with no lowercase word (EIP-8141, ECDSA, ACDE #250, a date) are the same in every language. */
const SAME_EVERYWHERE = /^[\p{Lu}\p{N}\s#\-–—.,:;/&()+'’"%×·•|→←↑↓…]*$/u;
const PLACEHOLDER = /<(\d+)>|<\/(\d+)>|<(\d+)\/>|\{D(\d+)\}/g;

export const escapeText = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const escapeAttr = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
export const unescapeText = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
const collapse = (s) => s.replace(/\s+/g, ' ').trim();
export const words = (s) => (s.replace(PLACEHOLDER, ' ').match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu) || []).length;

const isText = (n) => n.nodeName === '#text';
const isComment = (n) => n.nodeName === '#comment';
const isEl = (n) => !!n.tagName;
const attr = (n, name) => n.attrs?.find((a) => a.name === name)?.value;
const kids = (n) => (n.tagName === 'template' ? n.content.childNodes : n.childNodes) || [];
const noTranslate = (n) => attr(n, 'translate') === 'no' || /(^|\s)katex(\s|$)/.test(attr(n, 'class') || '');

/** An element that sits in running text: an inline tag with no block element inside it. */
function isInline(n) {
  if (!isEl(n) || !INLINE.has(n.tagName)) return false;
  if (n.tagName === 'svg') return !hasSvgText(n);
  if (ATOMIC.has(n.tagName)) return true;
  return kids(n).every((c) => !isEl(c) || isInline(c));
}
const hasSvgText = (n) => kids(n).some((c) => isEl(c) && (['text', 'title', 'desc'].includes(c.tagName) || hasSvgText(c)));
const isAtomic = (n) => ATOMIC.has(n.tagName) || noTranslate(n);

/**
 * Process one page.
 * ctx.translate(src) -> translation | null (null: keep English)
 * ctx.locale        -> the locale from config.mjs, or null to only collect segments
 * ctx.rewrite(tag, attrs, name, value) -> new value | undefined (links, lang, canonical)
 * Returns { html, segments: [{ src, kind, words, done, main }] } with segments in page order; `main`:
 * the segment is inside <main>.
 */
/** Spanish text before a month-only date, with the day-date article fixed: "del" and "al" lose theirs
 *  ("antes de enero", "a enero"), "el" after a preposition goes ("desde enero"), and a bare "el"
 *  becomes "en" ("Revisión en enero de 2027", "En enero de 2027 se decide"). */
/** One string translated the way a page's meta description is (dates, digits, the memory's key), for
 *  text that is not on a page: a share card's words (src/pages/[lang]/og/[page].png.ts). Returns the
 *  plain text, English where the memory has no translation, and whether it had one. */
export function translateText(value, locale, translate) {
  const html = `<!doctype html><html><head><meta name="description" content="${escapeAttr(value)}"></head><body></body></html>`;
  const r = processPage(html, { locale, translate });
  const out = r.html.match(/<meta name="description" content="([^"]*)"/)[1];
  return { text: unescapeText(out.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))), done: r.segments.every((x) => x.done) };
}

/** Re-group US-style thousands ("1,894", "340,000") for a locale whose readers would take the comma
 *  for a decimal sign. Four digits close up ("1894"); longer numbers take `sep` between groups
 *  ("340 000"), as the RAE recommends. The decimal point stays. Memories keep the English digits. */
export function groupDigits(text, sep) {
  return text.replace(/(?<![\d.,])\d{1,3}(?:,\d{3})+(?!\d)/g, (n) => {
    const d = n.replaceAll(',', '');
    return d.length <= 4 ? d : n.replaceAll(',', sep);
  });
}

export function esMonthArticle(before) {
  return before
    .replace(/\b(?:(d)el|(a)l) $/i, (m) => (m.length === 4 ? `${m[0]}e ` : `${m[0]} `))
    .replace(/\b(desde|hasta|para|por|entre|sobre|tras|partir de|antes de|después de) el $/i, '$1 ')
    .replace(/(^|[^\p{L}])(el) $/iu, (m, pre, el) => `${pre}${el[0] === 'E' ? 'En' : 'en'} `);
}

export function processPage(html, ctx = {}) {
  const doc = parse(html, { sourceCodeLocationInfo: true });
  const edits = [];
  const segments = [];
  const locale = ctx.locale ?? null;

  // The context of the element being walked (data-i18n-ctx on it or an ancestor): part of the key.
  let ctxStack = [null];
  // How deep inside <main> the walk is: segments there are the page's own content, not the nav, the
  // footer or <title> (scripts/i18n/gap.mjs counts only those).
  let inMain = 0;
  /** Resolve one segment: returns the translated src, or null to keep English. */
  function resolve(src, kind) {
    const w = words(src);
    const plain = src.replace(PLACEHOLDER, '');
    if (!LETTER.test(plain) || SAME_EVERYWHERE.test(plain)) return src;
    const c = ctxStack.at(-1);
    const key = c ? `${c}::${src}` : src;
    const tr = locale ? ctx.translate?.(key) ?? null : null;
    segments.push({ src: key, kind, words: w, done: tr != null, main: inMain > 0 });
    return tr;
  }

  /** Turn a translated src back into HTML, with the placeholders' markup and the dates formatted. */
  function fill(tr, slots, dates) {
    const text = (s) => cleanText(locale?.group ? groupDigits(s, locale.group) : s);
    let out = '';
    let last = 0;
    for (const m of tr.matchAll(PLACEHOLDER)) {
      out += text(tr.slice(last, m.index));
      last = m.index + m[0].length;
      if (m[1] != null) out += slots[+m[1]].open;
      else if (m[2] != null) out += slots[+m[2]].close;
      else if (m[3] != null) out += slots[+m[3]].atomic;
      else {
        const d = dates[+m[4]];
        // Spanish: "el 9 de diciembre", but "en enero de 2027" (a month takes no article). A sentence
        // written around a day date may get a month date later, so the article is fixed here.
        if (locale?.code === 'es' && !/\d{1,2}[ –-]/.test(d)) out = esMonthArticle(out);
        out += escapeText(locale ? formatDate(d, locale, { alone: /^\s*\{D\d+\}\s*$/.test(tr) }) : d);
      }
    }
    return out + text(tr.slice(last));
  }
  // Translations are stored as escaped text; repair a bare & or < a translator may have written.
  const cleanText = (s) => s.replace(/&(?!(?:#\d+|#x[\da-f]+|[a-z][a-z\d]*);)/gi, '&amp;').replace(/<(?![\/\d])/g, '&lt;');

  /** Source slice with the attribute edits that fall inside it applied (they are then used up). */
  function slice(start, end, local) {
    let out = '';
    let at = start;
    for (const e of local.filter((e) => e.start >= start && e.end <= end).sort((a, b) => a.start - b.start)) {
      out += html.slice(at, e.start) + e.text;
      at = e.end;
      e.used = true;
    }
    return out + html.slice(at, end);
  }

  /** Copy in attributes, and the rewrites the caller asks for. Pushes to `into`. */
  function attrs(n, into) {
    const loc = n.sourceCodeLocation?.attrs;
    if (!loc || !n.attrs) return;
    const meta = n.tagName === 'meta' && META.includes(attr(n, 'name') || attr(n, 'property') || '');
    for (const { name, value } of n.attrs) {
      const at = loc[name];
      if (!at) continue;
      let next;
      const rw = ctx.rewrite?.(n.tagName, n.attrs, name, value);
      if (rw !== undefined) next = rw;
      else if ((ATTRS.includes(name) || name.startsWith(ATTR_PREFIX) || (meta && name === 'content')) && !noTranslate(n)) {
        next = text(value, 'attr');
        if (next != null) next = unescapeText(next);
      } else if (JSON_ATTRS[name] && !noTranslate(n)) next = jsonAttr(value, JSON_ATTRS[name]);
      if (next != null && next !== value) into.push({ start: at.startOffset, end: at.endOffset, text: `${name}="${escapeAttr(next)}"` });
    }
  }

  /** A JSON attribute (a figure's data): the strings at the listed keys, and everything under them. */
  function jsonAttr(value, keys) {
    let data;
    try { data = JSON.parse(value); } catch { return undefined; }
    let changed = false;
    const visit = (v, on) => {
      if (Array.isArray(v)) return v.map((x) => visit(x, on));
      if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, visit(x, on || keys.includes(k))]));
      if (!on || typeof v !== 'string') return v;
      const t = text(v, 'attr');
      if (t == null) return v;
      changed = true;
      return unescapeText(t);
    };
    data = visit(data, false);
    return changed ? JSON.stringify(data) : undefined;
  }

  /** Translate a plain string (attribute, JSON value). Returns escaped text, or null to keep it. */
  function text(value, kind) {
    // Paragraphs (an FAQ answer in JSON-LD) are segments of their own, and stay paragraphs.
    const paras = value.split(/\n\s*\n/);
    if (paras.length > 1) {
      const parts = paras.map((p) => [p, text(p, kind)]);
      if (parts.every(([, t]) => t == null)) return null;
      return parts.map(([p, t]) => t ?? escapeText(collapse(p))).join('\n\n');
    }
    const lifted = liftDates(escapeText(collapse(value)));
    const tr = resolve(lifted.text, kind);
    if (tr == null) return null;
    if (lifted.text === tr && !lifted.dates.length) return null;
    return fill(tr, [], lifted.dates);
  }

  /** Attribute edits for every element in an inline subtree. */
  function inlineAttrs(n, into) {
    if (!isEl(n)) return;
    attrs(n, into);
    if (!isAtomic(n)) kids(n).forEach((c) => inlineAttrs(c, into));
  }

  function walk(n) {
    const c = isEl(n) ? attr(n, 'data-i18n-ctx') : undefined;
    const main = n.tagName === 'main';
    if (c !== undefined) ctxStack.push(c || null);
    if (main) inMain++;
    try { walkIn(n); } finally { if (c !== undefined) ctxStack.pop(); if (main) inMain--; }
  }

  function walkIn(n) {
    if (isEl(n)) {
      if (n.tagName === 'script') return script(n);
      attrs(n, edits);
      if (SKIP.has(n.tagName) || noTranslate(n)) return;
      // English-only markup (a headline animated word by word) carries its sentence in data-i18n-text;
      // a translated page shows that sentence, translated, in its place.
      const whole = attr(n, 'data-i18n-text');
      if (whole != null) {
        const t = text(whole, 'text');
        const l = n.sourceCodeLocation;
        if (t != null && l.endTag) edits.push({ start: l.startTag.endOffset, end: l.endTag.startOffset, text: t });
        return;
      }
    }
    let run = [];
    for (const c of kids(n)) {
      if (isText(c) || isComment(c) || isInline(c)) run.push(c);
      else { flush(run); run = []; walk(c); }
    }
    flush(run);
  }

  function flush(run) {
    // Drop whitespace, comments and wordless atoms (icons, breaks) from both ends.
    const edge = (c) => isComment(c) || (isText(c) && !c.value.trim()) || (isEl(c) && EDGE.has(c.tagName) && !noTranslate(c));
    let a = 0, b = run.length;
    const local = [];
    while (a < b && edge(run[a])) inlineAttrs(run[a++], edits);
    while (b > a && edge(run[b - 1])) inlineAttrs(run[--b], edits);
    const items = run.slice(a, b);
    if (!items.length) return;
    // One link or span around all the text: translate inside it instead.
    if (items.length === 1 && isEl(items[0]) && !isAtomic(items[0])) return walk(items[0]);
    // Elements side by side with no text between them (a label and a value, cards in a row) are not one
    // sentence: each is a segment of its own.
    if (!items.some((c) => isText(c) && c.value.trim())) {
      return items.forEach((c) => (isEl(c) && !isAtomic(c) ? walk(c) : isEl(c) && inlineAttrs(c, edits)));
    }

    items.forEach((c) => inlineAttrs(c, local));
    const slots = [];
    const build = (list) => list.map((c) => {
      if (isText(c)) return escapeText(c.value);
      if (isComment(c)) return '';
      const l = c.sourceCodeLocation;
      const id = slots.length;
      if (isAtomic(c)) {
        slots.push({ atomic: slice(l.startOffset, l.endOffset, local) });
        return `<${id}/>`;
      }
      const slot = { open: slice(l.startTag.startOffset, l.startTag.endOffset, local), close: l.endTag ? html.slice(l.endTag.startOffset, l.endTag.endOffset) : '' };
      slots.push(slot);
      return `<${id}>${build(kids(c))}</${id}>`;
    }).join('');
    const raw = build(items);
    const lifted = liftDates(collapse(raw));
    const src = collapse(lifted.text);
    const tr = resolve(src, 'text');

    const start = items[0].sourceCodeLocation.startOffset;
    const end = items[items.length - 1].sourceCodeLocation.endOffset;
    if (tr == null || (tr === src && !lifted.dates.length) || !sameSlots(src, tr)) {
      // Unchanged: the attribute edits inside still apply on their own.
      local.forEach((e) => { e.used = false; edits.push(e); });
      return;
    }
    const rawText = html.slice(start, end);
    const lead = rawText.match(/^\s*/)[0];
    const trail = rawText.match(/\s*$/)[0];
    edits.push({ start, end, text: lead + fill(tr, slots, lifted.dates) + trail });
  }

  function script(n) {
    const type = attr(n, 'type');
    const body = n.childNodes?.[0];
    if (!body?.sourceCodeLocation) return;
    const loc = body.sourceCodeLocation;
    let data;
    try { data = JSON.parse(body.value); } catch { return; }
    let changed = false;
    const str = (v, kind) => {
      if (typeof v !== 'string' || !LETTER.test(v) || /^(https?:|mailto:|\/|#|\.)/.test(v)) return v;
      const t = text(v, kind);
      if (t == null) return v;
      changed = true;
      return unescapeText(t);
    };
    const href = (v) => {
      if (typeof v !== 'string') return v;
      const r = ctx.rewriteUrl?.(v);
      if (r === undefined || r === v) return v;
      changed = true;
      return r;
    };
    if (type === 'application/json' && ISLANDS[attr(n, 'id')]) {
      const skip = new Set(ISLANDS[attr(n, 'id')].skip);
      const visit = (v, key) => {
        if (Array.isArray(v)) return v.map((x) => visit(x, key));
        if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, skip.has(k) ? x : visit(x, k)]));
        if (typeof v === 'string' && v.startsWith('/')) return href(v);
        return str(v, 'json');
      };
      data = visit(data);
    } else if (type === 'application/ld+json') {
      const visit = (v, keep) => {
        if (Array.isArray(v)) return v.map((x) => visit(x, keep));
        if (!v || typeof v !== 'object') return v;
        const types = [].concat(v['@type'] || []);
        const k = keep || types.some((t) => LD_KEEP_TYPES.includes(t));
        return Object.fromEntries(Object.entries(v).map(([key, x]) => {
          if (key === 'inLanguage' && locale) { changed = true; return [key, locale.lang]; }
          if (['url', 'item', '@id'].includes(key)) return [key, href(x)];
          if (typeof x === 'string') return [key, !k && LD_KEYS.includes(key) ? str(x, 'ld') : x];
          // A nested entity decides for itself; a plain value object inherits.
          return [key, visit(x, x && typeof x === 'object' && !Array.isArray(x) && x['@type'] ? false : k)];
        }));
      };
      data = visit(data, false);
    } else return;
    if (changed) edits.push({ start: loc.startOffset, end: loc.endOffset, text: JSON.stringify(data).replace(/</g, '\\u003c') });
  }

  walk(doc);

  // Splice from the end so earlier offsets stay valid. Attribute edits used inside a segment are gone.
  let out = html;
  const live = edits.filter((e) => !e.used).sort((a, b) => b.start - a.start);
  let floor = Infinity;
  for (const e of live) {
    if (e.end > floor) throw new Error(`i18n: overlapping edits at ${e.start}-${e.end}`);
    out = out.slice(0, e.start) + e.text + out.slice(e.end);
    floor = e.start;
  }
  return { html: out, segments };
}

/** The placeholders of a translation must match its source's, one each. */
export function sameSlots(src, tr) {
  const list = (s) => [...s.matchAll(PLACEHOLDER)].map((m) => m[0]).sort().join(' ');
  return list(src) === list(tr);
}
