// The Markdown twin of a translated page (/es/plan.md), written from the translated page itself: what is
// in its <main>, already translated and checked, with the page's own anchors. It adds no words, so a twin
// can never say in English what the page says in Spanish. (The English twins come from the data, in
// src/lib/page-md.ts: they hold the same facts, laid out a little differently.)
import { parse } from 'parse5';

/** Nothing to read in these: drawings, scripts and controls. */
const SKIP = new Set(['script', 'style', 'svg', 'canvas', 'form', 'nav', 'input', 'select', 'label', 'fieldset', 'template', 'iframe', 'noscript', 'figure', 'img', 'hr', 'colgroup']);
const INLINE = new Set(['a', 'abbr', 'b', 'bdi', 'cite', 'code', 'data', 'dfn', 'em', 'i', 'kbd', 'mark', 'q', 's', 'small', 'span', 'strong', 'sub', 'sup', 'time', 'u', 'var', 'wbr', 'br', 'button']);
const HEADING = /^h[1-6]$/;

const attr = (n, name) => n.attrs?.find((a) => a.name === name)?.value;
const hasClass = (n, c) => (attr(n, 'class') ?? '').split(/\s+/).includes(c);
const kids = (n) => n.childNodes ?? [];
const collapse = (s) => s.replace(/\s+/g, ' ').trim();
const find = (n, test) => { if (test(n)) return n; for (const c of kids(n)) { const f = find(c, test); if (f) return f; } return null; };

/** Left out: what screen readers skip, controls (but not a FAQ question, which is a button), and the
 *  calendar's other views of the same items. */
function skipped(n) {
  if (!n.tagName) return n.nodeName !== '#text';
  if (SKIP.has(n.tagName) || attr(n, 'aria-hidden') === 'true') return true;
  // Revealed by a script when it applies ("Today" on a day). A hidden block is a detail panel: its text is kept.
  if (attr(n, 'hidden') !== undefined && INLINE.has(n.tagName)) return true;
  if (n.tagName === 'button') return !hasClass(n, 'faq-question');
  const view = attr(n, 'data-view');
  return view !== undefined && view !== 'week' && !['body', 'main'].includes(n.tagName);
}
/** Inline all the way down, so it reads as part of a line. */
const isInline = (n) => n.nodeName === '#text' || (INLINE.has(n.tagName) && kids(n).every((c) => skipped(c) || isInline(c)));

/** @param {string} html The translated page.
 *  @param {{ url: string, source: string, omit?: string[] }} page Its address, its English page's, and the
 *  ids of blocks to leave out. */
export function pageToMarkdown(html, { url, source, omit = [] }) {
  const doc = parse(html);
  const main = find(doc, (n) => n.tagName === 'main');
  if (!main) throw new Error(`markdown: ${url} has no <main>`);
  const root = find(doc, (n) => n.tagName === 'html');
  const abs = (href) => new URL(href, url).href;

  /** One node as inline Markdown. */
  function inline(n) {
    if (n.nodeName === '#text') return n.value.replace(/\s+/g, ' ');
    if (skipped(n)) return '';
    if (n.tagName === 'br') return ' ';
    const body = line(kids(n));
    if (!body.trim()) return '';
    const wrap = (mark) => body.replace(/^(\s*)([\s\S]*?)(\s*)$/, (_, a, t, b) => `${a}${mark}${t}${mark}${b}`);
    if (n.tagName === 'a' && attr(n, 'href')) return `[${body.trim()}](${abs(attr(n, 'href'))})`;
    if (n.tagName === 'code' || n.tagName === 'kbd') return `\`${body.trim()}\``;
    if (n.tagName === 'strong' || n.tagName === 'b') return body.includes('**') ? body : wrap('**');
    return body;
  }
  /** Nodes in a row as one line. Two elements side by side (a label and its value) get a space. */
  function line(nodes) {
    let out = '', prev = null;
    for (const n of nodes) {
      const t = inline(n);
      if (!t) { if (n.tagName && out) prev = n; continue; }
      if (prev?.tagName && n.tagName && !/\s$/.test(out) && !/^\s/.test(t)) out += ' ';
      out += t;
      prev = n;
    }
    return out;
  }
  const text = (n) => collapse(line(kids(n)));

  // An id is lent to the first heading under it only: the next ones are parts of the same section.
  const lent = new Set();
  /** A heading links its own section: its id, or that of the block it opens. */
  function heading(n, ids) {
    const t = collapse(attr(n, 'aria-label') ?? (line(kids(n)) || kids(n).map((c) => (skipped(c) ? '' : line(kids(c)))).join(' ')));
    if (!t) return [];
    const near = ids.at(-1);
    const next = n.parentNode ? kids(n.parentNode).filter((c) => c.tagName) : [];
    const under = next[next.indexOf(n) + 1];
    // The list a heading names can hold the id (#holders on /for-you/).
    const id = attr(n, 'id') ?? (under && ['ul', 'ol'].includes(under.tagName) ? attr(under, 'id') : undefined) ?? (near && !lent.has(near) ? near : undefined);
    if (id) lent.add(id);
    const level = '#'.repeat(+n.tagName[1]);
    // The heading's own link, if it has one, is given after it.
    const own = t.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    const label = (own ? own[1] : t).replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replaceAll('**', '');
    return [`${level} ${id && n.tagName !== 'h1' ? `[${label}](${url}#${id})` : label}`, ...(own ? [`<${own[2]}>`] : [])];
  }

  function table(n) {
    const rows = [];
    let headed = false;
    const visit = (x) => {
      if (skipped(x)) return;
      if (x.tagName === 'tr') {
        const cells = kids(x).filter((c) => c.tagName === 'td' || c.tagName === 'th').map((c) => blocks(c, []).join(' ').replace(/\s*\n\s*/g, ' ').replace(/[\\|]/g, '\\$&'));
        if (!cells.some(Boolean)) return;
        rows.push(`| ${cells.join(' | ')} |`);
        if (!headed) { headed = true; rows.push(`|${cells.map(() => '---').join('|')}|`); }
      } else if (x.tagName !== 'caption') kids(x).forEach(visit);
    };
    visit(n);
    return rows.length ? [rows.join('\n')] : [];
  }

  /** The id a block lends: its own, or for a detail panel of the plan's diagram, its box's (the box is a
   *  button, #path-<id>, and the panel it opens has the text). */
  const idOf = (n) => [attr(n, 'data-panel') ? `path-${attr(n, 'data-panel')}` : attr(n, 'id')].filter(Boolean);

  /** A block's content as Markdown blocks. `ids`: the ids of the blocks around it, for headings. */
  function blocks(n, ids) {
    const out = [];
    let run = [];
    const flush = () => { const t = collapse(line(run)); if (t && /[\p{L}\p{N}]/u.test(t)) out.push(t); run = []; };
    for (const c of kids(n)) {
      if (skipped(c) || omit.includes(attr(c, 'id'))) continue;
      if (isInline(c)) { run.push(c); continue; }
      flush();
      const at = [...ids, ...idOf(c)];
      if (HEADING.test(c.tagName)) out.push(...heading(c, at));
      else if (c.tagName === 'p') { const t = text(c); if (t) out.push(t); }
      else if (c.tagName === 'table') out.push(...table(c));
      else if (c.tagName === 'ul' || c.tagName === 'ol') out.push(...list(c, at));
      else if (c.tagName === 'dl') out.push(...terms(c));
      else out.push(...blocks(c, at));
    }
    flush();
    return out;
  }
  /** List items as points; an item with a heading of its own is a section, not a point. */
  function list(n, ids) {
    const out = [], points = [];
    const flush = () => { if (points.length) out.push(points.splice(0).join('\n')); };
    for (const li of kids(n).filter((c) => c.tagName === 'li' && !skipped(c))) {
      const at = [...ids, ...idOf(li)];
      const inner = blocks(li, at);
      // A day with nothing on it is only its date.
      if (!inner.length || (hasClass(li, 'cal-day') && inner.length === 1)) continue;
      if (inner.some((b) => /^#{1,6} /.test(b))) { flush(); out.push(...inner); continue; }
      const [first, ...rest] = inner;
      points.push(`- ${first}${rest.map((b) => (/^- /.test(b) ? `\n${b.replace(/^/gm, '  ')}` : ` ${b}`)).join('')}`);
    }
    flush();
    return out;
  }
  function terms(n) {
    const out = [];
    let term = '';
    const visit = (x) => {
      if (skipped(x)) return;
      if (x.tagName === 'dt') term = blocks(x, []).join(' ');
      else if (x.tagName === 'dd') { const t = blocks(x, []).join(' '); if (t) out.push(`- **${term}**: ${t}`); }
      else kids(x).forEach(visit);
    };
    visit(n);
    return out.length ? [out.join('\n')] : [];
  }

  const description = attr(find(doc, (n) => n.tagName === 'meta' && attr(n, 'name') === 'description') ?? {}, 'content');
  const modified = html.match(/"dateModified":"(\d{4}-\d{2}-\d{2})"/)?.[1];
  const body = blocks(main, []);
  const h1 = body.findIndex((b) => b.startsWith('# '));
  if (h1 < 0) throw new Error(`markdown: ${url} has no h1`);
  const meta = ['---', `url: ${url}`, `language: ${attr(root, 'lang')}`, `translation_of: ${source}`, ...(modified ? [`last_modified: ${modified}`] : []), '---'].join('\n');
  // The same words twice in a row are one text, drawn twice.
  for (let i = body.length - 1; i > 0; i--) if (body[i] === body[i - 1]) body.splice(i, 1);
  // What stands over the title (a label, the way back) comes after it.
  const [title] = body.splice(h1, 1);
  return `${[meta, title, ...(description ? [`> ${collapse(description)}`] : []), ...body].join('\n\n')}\n`;
}
