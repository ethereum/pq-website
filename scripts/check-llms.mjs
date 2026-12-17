// Checks the built llms-full.txt (dist/, so build first): every ### and #### section has a
// `- Link:` line (a brief's section has its `- Page:` instead), and every link's anchor is an id in
// the built page it points to. Prints the counts per page; exits 1 on any section without a link or
// any anchor the page does not render.
import { readFileSync } from 'node:fs';

const DIST = new URL('../dist/', import.meta.url);
const read = (p) => readFileSync(new URL(p, DIST), 'utf8');
const SITE = 'https://pq.ethereum.org';
const fails = [];

const idsCache = new Map();
/** The ids a built page renders, by its path on the site. */
const idsOf = (path) => {
  if (!idsCache.has(path)) {
    const html = read(`${path.replace(/^\//, '')}index.html`);
    idsCache.set(path, new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1])));
  }
  return idsCache.get(path);
};

const pages = read('llms-full.txt').split(/\n---\n/);
const rows = [];
for (const chunk of pages) {
  const page = URL.parse(chunk.match(/^- Page: (\S+)$/m)?.[1] ?? '');
  if (page?.origin !== SITE) continue;
  const path = page.pathname;
  const lines = chunk.split('\n');
  let sections = 0, links = 0, resolved = 0;
  for (let i = 0; i < lines.length; i++) {
    const h = lines[i].match(/^(#{3,4}) (.+)$/);
    if (!h) continue;
    let end = i + 1;
    while (end < lines.length && !/^#{1,6} /.test(lines[end])) end++;
    const body = lines.slice(i + 1, end);
    if (body.some((l) => l.startsWith(`- Page: ${SITE}/briefs/`))) continue;
    sections++;
    const link = body.map((l) => l.match(/^- Link: (\S+)$/)?.[1]).find(Boolean);
    if (!link) { fails.push(`${path}: "${h[2]}" has no - Link: line`); continue; }
    links++;
    const url = new URL(link);
    const id = decodeURIComponent(url.hash.slice(1));
    if (url.origin !== SITE || !id) fails.push(`${path}: "${h[2]}" links ${link}, not an anchor on ${SITE}`);
    else if (!idsOf(url.pathname).has(id)) fails.push(`${path}: "${h[2]}" links #${id}, which ${url.pathname} does not render`);
    else resolved++;
  }
  rows.push({ page: path, sections, links, resolved });
}

console.table(rows);
if (fails.length) {
  console.error(`check-llms: ${fails.length} problem(s)\n` + fails.map((f) => `  - ${f}`).join('\n'));
  process.exit(1);
}
const sum = (k) => rows.reduce((n, r) => n + r[k], 0);
console.log(`check-llms: ${sum('links')} section links in llms-full.txt, all ${sum('resolved')} resolve to an id on their page.`);
