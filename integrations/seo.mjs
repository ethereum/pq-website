// Search and agent checks after the static build:
// 1. The internal review pages (/design/, /dev/figures/) stay out of production. They are built (so a
//    deploy preview or `astro dev` still has them) and removed from dist/ unless Netlify's CONTEXT is a
//    preview or branch deploy.
// 2. Every URL in the sitemap has its Markdown twin (/plan.md, src/pages/[page].md.ts) and the page
//    links it as rel=alternate; the build fails otherwise.
// 3. Each URL's <lastmod> in the sitemap is the page's own WebPage dateModified (src/lib/seo.ts), so
//    the two never disagree. `sitemapLastmod` (astro.config.mjs) is the fallback for a page with none.
import { readFileSync, existsSync, rmSync } from 'node:fs';
import { appendFile, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { modifiedDate } from '../src/lib/modified.mjs';

const root = new URL('../', import.meta.url);
/** LAST_UPDATED from src/config/site.ts: the date of the last material content edit. */
const LAST_UPDATED = readFileSync(new URL('src/config/site.ts', root), 'utf8').match(/LAST_UPDATED = '(\d{4}-\d{2}-\d{2})'/)[1];
const json = (f) => JSON.parse(readFileSync(new URL(`src/content/pqai/${f}.json`, root), 'utf8'));

/** The sitemap's <lastmod> for a page with no dateModified of its own: the pages' own rule. */
export const sitemapLastmod = (url) =>
  modifiedDate(new URL(url).pathname, { lastUpdated: LAST_UPDATED, entries: json('chronology'), posts: json('posts') });

const INTERNAL = ['design', 'dev'];
/** Pages in the sitemap with no twin: the explainers' index, built only while EXPLAINERS_ENABLED. */
const NO_TWIN = ['/learn/'];
// The explainers' index is the one exception; llms.txt links a twin only for the pages that have one.
export const twinOf = (p) => (p === '/' ? '/index.md' : `${p.replace(/\/$/, '')}.md`);
/** Netlify `_headers` rules for a page with a Markdown twin: the page varies on Accept (the same address can
 *  serve either, netlify/edge-functions/markdown.ts); the twin at its own address is not indexed and names the
 *  page as canonical. netlify.toml sets the first two for the English pages as well. */
export const headerRules = (page, md) => [
  `${page}\n  Vary: Accept`,
  `${md}\n  X-Robots-Tag: noindex\n  Link: <https://pq.ethereum.org${page}>; rel="canonical"`,
];

export default function seo() {
  return {
    name: 'pq-seo',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        const out = fileURLToPath(dir);
        const context = process.env.CONTEXT;
        if (!context || context === 'production') {
          for (const d of INTERNAL) rmSync(path.join(out, d), { recursive: true, force: true });
          logger.info(`removed the internal pages (${INTERNAL.map((d) => `/${d}/`).join(', ')}) from the production build`);
        }

        const sitemap = path.join(out, 'sitemap-0.xml');
        if (!existsSync(sitemap)) throw new Error('pq-seo: dist/sitemap-0.xml is missing');
        const paths = [...(await readFile(sitemap, 'utf8')).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
        const problems = [];
        for (const p of paths.filter((x) => !NO_TWIN.includes(x))) {
          const md = twinOf(p);
          if (!existsSync(path.join(out, md))) { problems.push(`${p}: no Markdown twin at ${md}`); continue; }
          const html = await readFile(path.join(out, p, 'index.html'), 'utf8');
          if (!html.includes(`<link rel="alternate" type="text/markdown" href="${md}"`)) problems.push(`${p}: no rel=alternate link to ${md}`);
          const og = html.match(/<meta property="og:image" content="https:\/\/pq\.ethereum\.org([^"]+)"/)?.[1];
          if (!og || !existsSync(path.join(out, og))) problems.push(`${p}: OG image ${og ?? '(none)'} is missing`);
        }
        if (problems.length) throw new Error(`pq-seo: ${problems.length} problems:\n${problems.join('\n')}`);

        // The English twins name their page as canonical (Netlify reads _headers beside netlify.toml, whose
        // Vary and noindex rules already cover these).
        const rules = paths.filter((x) => !NO_TWIN.includes(x)).map((p) => `${twinOf(p)}\n  Link: <https://pq.ethereum.org${p}>; rel="canonical"`);
        await appendFile(path.join(out, '_headers'), `${rules.join('\n')}\n`);

        let xml = await readFile(sitemap, 'utf8');
        for (const p of paths) {
          const html = await readFile(path.join(out, p, 'index.html'), 'utf8');
          const mod = html.match(/"dateModified":"(\d{4}-\d{2}-\d{2})"/)?.[1];
          if (mod) xml = xml.replace(new RegExp(`(<loc>https://pq\\.ethereum\\.org${p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}</loc><lastmod>)[^<]+`), `$1${mod}T00:00:00.000Z`);
        }
        await writeFile(sitemap, xml);
        logger.info(`${paths.length} sitemap URLs, each with its Markdown twin and OG image`);
      },
    },
  };
}
