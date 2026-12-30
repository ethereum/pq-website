// Read-only check of a deployed site: npm run smoke [address], the public site by default. It sends only
// GET requests, a few at a time, and none of them runs JavaScript, so the page analytics don't count them.
// Run it on a deploy preview before a merge and on the public site after a deploy. It checks what a build
// can't: the headers and the format each request really gets, in both request orders, unknown routes, and
// whether dated guidance needs a deploy (docs/dated-guidance.md). Exits 1 with every problem listed.
import { readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';

const SITE = 'https://pq.ethereum.org';
const BASE = (process.argv[2] ?? SITE).replace(/\/$/, '');
const live = BASE === SITE;
const fails = [], notes = [];
const check = (ok, m) => { if (!ok) fails.push(m); return !!ok; };
const HTML = 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8';
const run = Date.now().toString(36);
let n = 0;

async function get(path, accept = '*/*') {
  const res = await fetch(BASE + path, { headers: { accept, 'user-agent': 'pq-site-smoke-test' }, redirect: 'manual', signal: AbortSignal.timeout(20000) });
  n++;
  return { status: res.status, type: res.headers.get('content-type') ?? '', h: (k) => res.headers.get(k) ?? '', body: await res.text() };
}
/** Runs the tasks six at a time. */
async function all(tasks) {
  const queue = [...tasks];
  await Promise.all(Array.from({ length: 6 }, async () => {
    for (let t; (t = queue.shift());) await t().catch((e) => fails.push(`${t.label ?? 'a request'}: ${e.message}`));
  }));
}
const task = (label, fn) => Object.assign(fn, { label });
const pathOf = (link) => link.match(/<https?:\/\/[^/]+([^>]*)>; rel="canonical"/)?.[1];

// [page, its Markdown file, its language]
const PAGES = [
  ['/', '/index.md', 'en'], ['/plan/', '/plan.md', 'en'], ['/for-you/', '/for-you.md', 'en'], ['/faq/', '/faq.md', 'en'], ['/updates/', '/updates.md', 'en'],
  ['/transition/', '/transition.md', 'en'], ['/briefs/eip8483/', '/briefs/eip8483.md', 'en'],
  ['/es/for-you/', '/es/for-you.md', 'es'], ['/es/plan/', '/es/plan.md', 'es'], ['/es/faq/', '/es/faq.md', 'es'],
  ['/zh/for-you/', '/zh/for-you.md', 'zh-Hans'], ['/zh/plan/', '/zh/plan.md', 'zh-Hans'], ['/zh/briefs/eip8483/', '/zh/briefs/eip8483.md', 'zh-Hans'],
];
const isHtml = (r, p, what, lang) => {
  check(r.status === 200 && r.type.startsWith('text/html'), `${p}, ${what}: got ${r.status} ${r.type}, not HTML`);
  check(r.body.includes(`lang="${lang}"`), `${p}, ${what}: the HTML is not in ${lang}`);
  check(/\baccept\b(?!-)/i.test(r.h('vary')), `${p}, ${what}: no Vary: Accept (got "${r.h('vary')}")`);
  if (live) check(!/noindex/.test(r.h('x-robots-tag')), `${p}, ${what}: noindex`);
};
const isMarkdown = (r, p, what, lang) => {
  if (!check(r.status === 200 && r.type.startsWith('text/markdown'), `${p}, ${what}: got ${r.status} ${r.type}, not Markdown`)) return;
  check(lang === 'en' ? r.body.includes(`- Page: ${SITE}${p}`) : r.body.includes(`\nlanguage: ${lang}\n`), `${p}, ${what}: the Markdown is not this page's, in ${lang}`);
  check(/\baccept\b(?!-)/i.test(r.h('vary')), `${p}, ${what}: no Vary: Accept (got "${r.h('vary')}")`);
  check(pathOf(r.h('link')) === p, `${p}, ${what}: canonical header is "${r.h('link')}"`);
};

const tasks = [];
for (const [p, md, lang] of PAGES) {
  tasks.push(task(p, async () => {
    // Each order on its own address, so neither answer can come from a cache the other filled earlier.
    const a = `${p}?smoke=${run}a`, b = `${p}?smoke=${run}b`;
    isHtml(await get(a, HTML), p, 'HTML first', lang);
    isMarkdown(await get(a, 'text/markdown'), p, 'Markdown after HTML', lang);
    isMarkdown(await get(b, 'text/markdown'), p, 'Markdown first', lang);
    isHtml(await get(b, HTML), p, 'HTML after Markdown', lang);
  }), task(p, async () => {
    isHtml(await get(p, 'text/html, text/markdown;q=0.5'), p, 'HTML preferred', lang);
    isMarkdown(await get(p, 'text/markdown, text/html;q=0.9'), p, 'Markdown preferred', lang);
    isHtml(await get(p, '*/*'), p, 'any type', lang);
    isHtml(await get(p, 'text/markdown;q=0, text/html'), p, 'Markdown refused', lang);
  }), task(md, async () => {
    const r = await get(md);
    if (!check(r.status === 200 && /^text\/markdown/.test(r.type), `${md}: ${r.status} ${r.type}`)) return;
    check(/noindex/.test(r.h('x-robots-tag')), `${md}: no noindex header`);
    check(pathOf(r.h('link')) === p, `${md}: canonical header is "${r.h('link')}"`);
  }));
}
for (const p of ['/no-such-page/', '/es/no-such-page/', '/briefs/no-such-brief/']) for (const accept of [HTML, 'text/markdown'])
  tasks.push(task(p, async () => { const r = await get(p, accept); check(r.status === 404, `${p} (${accept.slice(0, 13)}): ${r.status}, not 404`); }));
tasks.push(task('/no-such-page.md', async () => check((await get('/no-such-page.md')).status === 404, '/no-such-page.md: not a 404')));

const feeds = {};
for (const f of ['briefs', 'dates', 'events', 'faq', 'guidance', 'updates', 'progress']) tasks.push(task(`/api/${f}.json`, async () => {
  const r = await get(`/api/${f}.json`);
  if (check(r.status === 200 && /json/.test(r.type), `/api/${f}.json: ${r.status} ${r.type}`)) feeds[f] = JSON.parse(r.body);
}));
tasks.push(task('/llms.txt', async () => {
  const r = await get('/llms.txt');
  check(r.status === 200 && /^text\/plain/.test(r.type) && /noindex/.test(r.h('x-robots-tag')), `/llms.txt: ${r.status} ${r.type}, robots "${r.h('x-robots-tag')}"`);
  check(r.body.includes('/api/guidance.json'), '/llms.txt: does not list the guidance feed');
}), task('/robots.txt', async () => {
  const r = await get('/robots.txt');
  check(r.status === 200 && r.body.trim() === readFileSync(new URL('../public/robots.txt', import.meta.url), 'utf8').trim(), '/robots.txt: not the one in public/');
}), task('/sitemap-index.xml', async () => check((await get('/sitemap-index.xml')).status === 200, '/sitemap-index.xml: not there')));
for (const p of ['/faq/', '/es/faq/', '/zh/faq/']) tasks.push(task(p, async () => {
  const { body } = await get(p, HTML);
  for (const id of ['q-what-has-actually-been-decided-for-hegota', 'q-what-did-core-developers-decide-about-heze-izar-and']) check(body.split(`id="${id}"`).length === 2, `${p}: #${id} is not there exactly once`);
}));
await all(tasks);

// Is the deployed site on the right side of its dates?
if (feeds.guidance) {
  const now = new Date().toISOString();
  for (const r of feeds.guidance.roles ?? []) if (r.dated?.changes_on && now.slice(0, 10) >= r.dated.changes_on && feeds.guidance.built_at.slice(0, 10) < r.dated.changes_on) fails.push(`#${r.id} changed on ${r.dated.changes_on} and the site was built before it: it needs a deploy (docs/dated-guidance.md)`);
  notes.push(`built ${feeds.guidance.built_at}, content last updated ${feeds.guidance.last_updated}`);
  if (feeds.dates) check(isDeepStrictEqual(feeds.dates.last_updated, feeds.guidance.last_updated) && Math.abs(Date.parse(feeds.dates.built_at) - Date.parse(feeds.guidance.built_at)) < 6e5, 'the feeds come from different builds');
}

if (fails.length) {
  console.error(`smoke ${BASE}: ${fails.length} problem(s) in ${n} requests\n${[...new Set(fails)].map((f) => `  - ${f}`).join('\n')}`);
  process.exit(1);
}
console.log(`smoke ${BASE}: ${n} requests, no problems; ${notes.join('; ')}.`);
