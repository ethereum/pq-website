// Content negotiation for the Markdown twins (netlify/edge-functions/markdown.ts). Kept out of the
// edge-functions directory, where every file becomes a function, so it can be tested with node --test
// (netlify/lib/negotiate.test.ts).

/** The quality the Accept header gives a media type: its own entry, else type/*, else * / *. */
export function quality(accept: string, type: string): { q: number; order: number } {
  const [major] = type.split('/');
  let best = { q: 0, order: Infinity, specificity: -1 };
  accept.split(',').forEach((part, order) => {
    const [range, ...params] = part.trim().toLowerCase().split(';').map((s) => s.trim());
    if (!range) return;
    const specificity = range === type ? 2 : range === `${major}/*` ? 1 : range === '*/*' ? 0 : -1;
    if (specificity < 0 || specificity < best.specificity) return;
    const qp = params.find((p) => p.startsWith('q='));
    const q = qp ? Number(qp.slice(2)) : 1;
    best = { q: Number.isFinite(q) ? Math.min(Math.max(q, 0), 1) : 0, order, specificity };
  });
  return { q: best.q, order: best.order };
}

/** True when the request prefers Markdown to HTML: a higher quality, or the same quality and Markdown
 *  named first. A browser's Accept never names text/markdown, so it always gets HTML. */
export function prefersMarkdown(accept: string | null): boolean {
  if (!accept || !/text\/markdown/i.test(accept)) return false;
  const md = quality(accept, 'text/markdown');
  const html = quality(accept, 'text/html');
  if (md.q === 0) return false;
  return md.q > html.q || (md.q === html.q && md.order < html.order);
}

/** The languages with pages of their own (i18n/config.mjs; netlify/lib/negotiate.test.ts keeps them in step). */
export const LOCALE_CODES = ['zh', 'es'];
const LOCALE = `(/(?:${LOCALE_CODES.join('|')}))?`;
const HOME = new RegExp(`^${LOCALE}/(?:index\\.html)?$`);
const PAGE = new RegExp(`^${LOCALE}/((?:briefs/)?[a-z0-9-]+)(?:/|/index\\.html)?$`);
const HOME_BARE = new RegExp(`^/(${LOCALE_CODES.join('|')})$`);

/** The Markdown twin of a page's path: / -> /index.md, /plan/ (or /plan, /plan/index.html)
 *  -> /plan.md, /briefs/eip8141/ -> /briefs/eip8141.md. A translated page's twin is its own, in its
 *  language: /es/ -> /es/index.md, /es/plan/ -> /es/plan.md. Null for anything that is not a page. A path
 *  with no twin behind it gets the HTML: English is never served in its place. */
export function twinPath(pathname: string): string | null {
  const home = pathname.match(HOME);
  if (home) return `${home[1] ?? ''}/index.md`;
  const bare = pathname.match(HOME_BARE);
  if (bare) return `/${bare[1]}/index.md`;
  const m = pathname.match(PAGE);
  return m ? `${m[1] ?? ''}/${m[2]}.md` : null;
}
