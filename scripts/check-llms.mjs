// Checks the built llms-full.txt (dist/, so build first): every page its intro lists is present,
// every ### and #### section has a `- Link:` line to an anchor on its own page (a library brief has
// its `- Page:` instead), and every anchor is an id in that built page. Prints the counts per page;
// exits 1 on any problem.
import { existsSync, readFileSync } from 'node:fs';

const DIST = new URL('../dist/', import.meta.url);
const read = (p) => readFileSync(new URL(p, DIST), 'utf8');
const SITE = 'https://pq.ethereum.org';
const fails = [];

const idsCache = new Map();
/** The ids a built page renders, by its path on the site. */
const idsOf = (path) => {
  if (!idsCache.has(path)) {
    const file = `${path.replace(/^\//, '')}index.html`;
    const html = existsSync(new URL(file, DIST)) ? read(file) : '';
    idsCache.set(path, new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1])));
  }
  return idsCache.get(path);
};

/** A URL on this site, or null for anything else (another host, or not a URL). */
const onSite = (href) => {
  const url = URL.parse(href ?? '');
  return url?.origin === SITE ? url : null;
};

const text = read('llms-full.txt');
const lines = text.split('\n');

// The intro names every page's Markdown address; each must appear as a page below it.
const expected = new Set(
  [...(lines.find((l) => l.startsWith('Every page of the site')) ?? '').matchAll(/https:\/\/\S+?\.md\b/g)]
    .map((m) => onSite(m[0])?.pathname.replace(/^\/index\.md$/, '/').replace(/\.md$/, '/'))
    .filter(Boolean),
);
if (!expected.size) fails.push('the intro lists no page Markdown addresses');

const rows = new Map();
let page = null;
let fenced = false;
for (let i = 0; i < lines.length; i++) {
  const line = lines[i];
  if (line.startsWith('```')) { fenced = !fenced; continue; }
  if (fenced) continue;

  if (line.startsWith('## ')) {
    // A page starts at its title, with `- Page:` in the header lines that follow.
    const header = lines.slice(i + 1, i + 6).find((l) => l.startsWith('- Page: '));
    const url = onSite(header?.slice('- Page: '.length));
    page = url ? url.pathname : null;
    if (page) rows.set(page, rows.get(page) ?? { page, sections: 0, links: 0, resolved: 0 });
    continue;
  }

  const h = line.match(/^(#{3,4}) (.+)$/);
  if (!h) continue;
  if (!page) { fails.push(`line ${i + 1}: "${h[2]}" is not under any page's - Page: header`); continue; }

  let end = i + 1;
  while (end < lines.length && !/^#{1,6} /.test(lines[end])) end++;
  const body = lines.slice(i + 1, end);

  if (page === '/library/') {
    const brief = onSite(body.find((l) => l.startsWith('- Page: '))?.slice('- Page: '.length));
    if (brief?.pathname.startsWith('/briefs/')) {
      if (!existsSync(new URL(`${brief.pathname.slice(1)}index.html`, DIST))) {
        fails.push(`${page}: "${h[2]}" names ${brief.pathname}, which is not built`);
      }
      continue;
    }
  }

  const row = rows.get(page);
  row.sections++;
  const link = body.map((l) => l.match(/^- Link: (\S+)$/)?.[1]).find(Boolean);
  if (!link) { fails.push(`${page}: "${h[2]}" has no - Link: line`); continue; }
  row.links++;
  const url = onSite(link);
  const id = url ? decodeURIComponent(url.hash.slice(1)) : '';
  if (!url || !id) fails.push(`${page}: "${h[2]}" links ${link}, not an anchor on ${SITE}`);
  else if (url.pathname !== page) fails.push(`${page}: "${h[2]}" links ${link}, on another page`);
  else if (!idsOf(page).has(id)) fails.push(`${page}: "${h[2]}" links #${id}, which ${page} does not render`);
  else row.resolved++;
}
if (fenced) fails.push('a code fence is never closed');

for (const path of expected) if (!rows.has(path)) fails.push(`${path} is listed in the intro but has no page in llms-full.txt`);
const sum = (k) => [...rows.values()].reduce((n, r) => n + r[k], 0);
if (!sum('sections')) fails.push('no sections found');

console.table([...rows.values()]);
if (fails.length) {
  console.error(`check-llms: ${fails.length} problem(s)\n` + fails.map((f) => `  - ${f}`).join('\n'));
  process.exit(1);
}
console.log(`check-llms: ${sum('links')} section links in llms-full.txt across ${rows.size} pages, all ${sum('resolved')} resolve to an id on their own page.`);
