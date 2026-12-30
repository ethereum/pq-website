// Serves a page's Markdown twin (/plan.md, built by src/pages/[page].md.ts) at the page's own
// address when the request prefers text/markdown, as coding agents' fetch tools do. Browsers and
// search crawlers never ask for it and get the HTML. A translated page has a twin in its own language, or none. A page with no twin falls through to its HTML.
// Netlify runs this only when the Accept header mentions text/markdown (config below).
import { prefersMarkdown, twinPath } from '../lib/negotiate.ts';

type Context = { next: (request?: Request) => Promise<Response> };

export default async (request: Request, context: Context) => {
  if (!prefersMarkdown(request.headers.get('accept'))) return;
  const url = new URL(request.url);
  const twin = twinPath(url.pathname);
  if (!twin) return;

  // Load the twin through the CDN (not a same-site fetch), asking for anything so it is not
  // negotiated again.
  // No Range: the twin is served whole, so a partial response is never relabeled as complete.
  const headers = new Headers(request.headers);
  headers.set('accept', '*/*');
  headers.delete('range');
  headers.delete('if-range');
  const res = await context.next(new Request(new URL(twin, url.origin), { method: request.method, headers, redirect: 'manual' }));
  if (!res.ok) return;

  const out = new Headers(res.headers);
  out.set('content-type', 'text/markdown; charset=utf-8');
  out.set('vary', 'Accept');
  // The HTML page is the one to index.
  out.set('link', `<${url.origin}${twin.replace(/(?<=\/)index\.md$|\.md$/, (m) => (m === '.md' ? '/' : ''))}>; rel="canonical"`);
  // The twin's own noindex (netlify.toml) is for its .md address, not for the page's.
  out.delete('x-robots-tag');
  out.delete('content-range');
  out.delete('content-length');
  out.delete('transfer-encoding');
  return new Response(res.body, { status: 200, headers: out });
};

export const config = {
  path: '/*',
  excludedPath: ['/_astro/*', '/fonts/*', '/og/*', '/api/*', '/thumbs/*', '/*.md', '/briefs/*.md', '/*.txt', '/*.xml', '/*.json', '/*.ics', '/*.png', '/*.jpg', '/*.svg', '/*.js', '/*.webmanifest'],
  method: 'GET',
  // Media types are case-insensitive; the header matcher is not, so the pattern spells out both cases.
  header: { accept: '[Tt][Ee][Xx][Tt]/[Mm][Aa][Rr][Kk][Dd][Oo][Ww][Nn]' },
};
