// The built site as search engines and agents get it (dist/, so build first): npm run test:seo [dist folder].
// It reads the same content files the pages are built from and compares what each output says with them:
// - every sitemap URL, in English, Chinese and Spanish: one page, one title and description, a canonical that
//   is itself, reciprocal hreflang, no noindex, its image, valid JSON-LD, one modification date everywhere,
//   working internal links and #fragments, and its Markdown twin in its own language with its headers;
// - the note on a page not fully translated: never on an English page or a 404 page, and on each translated
//   page exactly when its <main> is English enough to call for it (scripts/i18n/gap.mjs);
// - the current plan, in llms.txt, llms-full.txt, the feeds and the pages: fork placements, dates, targets.
//   A dated or historical mention of Hegotá is fine; a present-tense one that contradicts the plan is not;
// - dated guidance: which side of each date this build is on (from the feeds' built_at, so PQ_NOW builds
//   check themselves), and that both sides are translated where /<code>/for-you/ is in the sitemap;
// - the FAQ's links, old ones included, in every language and format (scripts/check-faq.mjs checks its text).
// Exits 1 with every problem listed.
import { existsSync, readFileSync, globSync } from 'node:fs';
import { pathToFileURL, fileURLToPath } from 'node:url';
import path from 'node:path';
import { parse as parseToml } from 'smol-toml';
import { LOCALES, publish } from '../i18n/config.mjs';
import { processPage } from './i18n/segment.mjs';
import { loadTM } from './i18n/tm.mjs';
import { visibleWords, wantsGap } from './i18n/gap.mjs';
import { pagePaths } from '../integrations/i18n.mjs';
import { twinOf } from '../integrations/seo.mjs';

const SITE = 'https://pq.ethereum.org';
const ROOT = new URL('../', import.meta.url);
const DIST = process.argv[2] ? pathToFileURL(`${path.resolve(process.argv[2])}/`) : new URL('dist/', ROOT);
const has = (p) => existsSync(new URL(p.replace(/^\//, ''), DIST));
const read = (p) => readFileSync(new URL(p.replace(/^\//, ''), DIST), 'utf8');
const data = (f) => JSON.parse(readFileSync(new URL(`src/content/pqai/${f}.json`, ROOT), 'utf8'));
const fails = [];
const check = (ok, message) => { if (!ok) fails.push(message); return !!ok; };
if (!has('index.html')) { console.error('check-seo: no built site here. Run `npm run build` first.'); process.exit(1); }

const unescape = (s) => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const fileOf = (p) => (p.endsWith('/') ? `${p}index.html` : p);
const cache = new Map();
/** A built page: its HTML, the ids on it, and its head's fields. */
function page(p) {
  if (cache.has(p)) return cache.get(p);
  let out = null;
  if (has(fileOf(p))) {
    const html = read(fileOf(p));
    const one = (re) => { const m = html.match(re); return m && unescape(m[1]); };
    const ids = [...html.matchAll(/<[a-z][^>]*?\sid="([^"]+)"/gi)].map((m) => unescape(m[1]));
    const ld = [];
    for (const m of html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)) {
      try { ld.push(JSON.parse(m[1])); } catch { fails.push(`${p}: a JSON-LD block is not valid JSON`); }
    }
    out = {
      html, ids: new Set(ids), repeated: ids.filter((x, i) => ids.indexOf(x) !== i), ld,
      lang: one(/<html[^>]*\slang="([^"]+)"/), title: one(/<title>([^<]*)<\/title>/),
      description: one(/<meta name="description" content="([^"]*)"/), robots: one(/<meta name="robots" content="([^"]*)"/) ?? '',
      canonical: one(/<link rel="canonical" href="([^"]+)"/), image: one(/<meta property="og:image" content="([^"]+)"/),
      modified: one(/"dateModified":"(\d{4}-\d{2}-\d{2})"/), h1: (html.match(/<h1[\s>]/g) ?? []).length,
      alternates: Object.fromEntries([...html.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g)].map((m) => [m[1], m[2]])),
      markdown: html.match(/<link rel="alternate" type="text\/markdown" href="([^"]+)"(?: title="([^"]*)")?/)?.slice(1),
    };
  }
  cache.set(p, out);
  return out;
}

// ---- Headers and redirects, as Netlify reads them ----
const toml = parseToml(readFileSync(new URL('netlify.toml', ROOT), 'utf8'));
const headers = new Map(toml.headers.map((h) => [h.for, Object.fromEntries(Object.entries(h.values).map(([k, v]) => [k.toLowerCase(), v]))]));
let rule = null;
for (const line of has('_headers') ? read('_headers').split('\n') : []) {
  if (/^\S/.test(line)) { rule = headers.get(line) ?? {}; headers.set(line, rule); }
  else if (rule && line.trim()) { const [k, ...v] = line.trim().split(':'); rule[k.toLowerCase()] = v.join(':').trim(); }
}
/** The value of a header at a path: its own rule, else a wildcard's (/briefs/*, /*.md). */
const header = (p, name) => headers.get(p)?.[name]
  ?? [...headers].find(([k, v]) => k.includes('*') && v[name] && new RegExp(`^${k.split('*').map((x) => x.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('[^]*')}$`).test(p))?.[1][name];
const redirects = [
  ...toml.redirects.filter((r) => r.from !== '/*'),
  ...(has('_redirects') ? read('_redirects').split('\n').filter(Boolean).map((l) => { const [from, to, status] = l.split(/\s+/); return { from, to, status: parseInt(status, 10), force: status.endsWith('!') }; }) : []),
].filter((r) => r.status < 400);
const redirected = (p) => redirects.find((r) => (r.from.endsWith('/*') ? p === r.from.slice(0, -2) || p.startsWith(r.from.slice(0, -1)) : r.from.replace(/\/$/, '') === p.replace(/\/$/, '')));

/** A link on this site leads to something: a page or a file, and an id that page has. */
function resolves(href) {
  const u = new URL(href, SITE);
  if (u.origin !== SITE) return true;
  const moved = redirected(u.pathname);
  if (moved && !has(fileOf(u.pathname))) return true;
  const at = [u.pathname, `${u.pathname}/`].find((x) => has(fileOf(x)) && !x.endsWith('//') && (x.endsWith('/') || /\.\w+$/.test(x)));
  if (!at) return false;
  const id = decodeURIComponent(u.hash.slice(1));
  return !id || !/(\/|\.html)$/.test(at) || page(at).ids.has(id);
}

// ---- 1. Every page in the sitemap ----
const sitemap = [...read('sitemap-0.xml').matchAll(/<url><loc>https:\/\/pq\.ethereum\.org([^<]*)<\/loc>(?:<lastmod>([^<]*)<\/lastmod>)?/g)].map((m) => ({ p: m[1], lastmod: m[2]?.slice(0, 10) }));
const inSitemap = new Set(sitemap.map((x) => x.p));
check(sitemap.length > 0 && inSitemap.size === sitemap.length, 'the sitemap is empty or lists a URL twice');
const localeOf = (p) => LOCALES.find((l) => p.startsWith(`/${l.code}/`));
const titles = new Map(), descriptions = new Map(), badLinks = new Map();
let twins = 0, links = 0;
for (const { p, lastmod } of sitemap) {
  const d = page(p);
  if (!check(d, `${p}: in the sitemap, not built`)) continue;
  const l = localeOf(p);
  const url = SITE + p;
  check(!redirected(p), `${p}: in the sitemap, but redirected`);
  check(d.canonical === url, `${p}: canonical is ${d.canonical}`);
  check(!/noindex/.test(d.robots) && !/noindex/.test(header(p, 'x-robots-tag') ?? ''), `${p}: in the sitemap, but noindex`);
  check(d.lang === (l?.lang ?? 'en'), `${p}: lang is ${d.lang}`);
  check(d.h1 === 1, `${p}: ${d.h1} h1 headings`);
  check(!d.repeated.length, `${p}: repeated ids ${d.repeated.slice(0, 3).join(', ')}`);
  for (const [name, value, seen] of [['title', d.title, titles], ['description', d.description, descriptions]]) {
    if (!check(value?.trim(), `${p}: no ${name}`)) continue;
    const key = `${l?.code ?? 'en'} ${value}`;
    check(!seen.has(key), `${p}: the same ${name} as ${seen.get(key)}`);
    seen.set(key, p);
  }
  check(d.image?.startsWith(`${SITE}/`) && has(d.image.slice(SITE.length)), `${p}: share image ${d.image} is missing`);

  // Languages: each page names every other, and itself.
  const base = l ? p.slice(l.code.length + 1) : p;
  const others = LOCALES.filter((x) => inSitemap.has(`/${x.code}${base}`));
  if (others.length) {
    const want = { en: SITE + base, 'x-default': SITE + base, ...Object.fromEntries(others.map((x) => [x.hreflang, `${SITE}/${x.code}${base}`])) };
    check(JSON.stringify(Object.entries(d.alternates).sort()) === JSON.stringify(Object.entries(want).sort()), `${p}: hreflang is ${JSON.stringify(d.alternates)}`);
  } else check(!Object.keys(d.alternates).length, `${p}: hreflang names pages that are not in the sitemap`);

  // Structured data.
  const nodes = [];
  const walk = (o) => { if (Array.isArray(o)) o.forEach(walk); else if (o && typeof o === 'object') { nodes.push(o); Object.values(o).forEach(walk); } };
  walk(d.ld);
  const own = nodes.find((n) => n['@id'] === `${url}#webpage`);
  check(own?.url === url, `${p}: no WebPage node for its own address`);
  check(!own?.inLanguage || own.inLanguage === (l?.lang ?? 'en'), `${p}: WebPage inLanguage is ${own?.inLanguage}`);
  for (const n of nodes) for (const k of ['url', 'item']) if (typeof n[k] === 'string' && n[k].startsWith(`${SITE}/`)) check(resolves(n[k]), `${p}: JSON-LD ${k} ${n[k]} leads nowhere`);

  // One modification date.
  check(d.modified && d.modified === lastmod, `${p}: dateModified ${d.modified}, sitemap ${lastmod}`);

  // The Markdown twin: in the page's language, named by the page, with its headers.
  if (d.markdown) {
    const [md] = d.markdown;
    const encoding = nodes.find((n) => n.encodingFormat === 'text/markdown');
    check(md === (l ? `/${l.code}` : '') + twinOf(base), `${p}: its Markdown link is ${md}`);
    check(encoding?.contentUrl === SITE + md, `${p}: JSON-LD names the Markdown ${encoding?.contentUrl}, the page ${md}`);
    if (check(has(md), `${p}: ${md} is not built`)) {
      const text = read(md);
      twins++;
      const says = l ? text.match(/^last_modified: (\S+)$/m)?.[1] : text.match(/^- Last updated: (.+)$/m)?.[1];
      if (l) {
        check(text.includes(`\nurl: ${url}\nlanguage: ${l.lang}\ntranslation_of: ${SITE}${base}\n`), `${md}: its header does not name its page and language`);
        check(says === d.modified, `${md}: last modified ${says}, the page ${d.modified}`);
      } else {
        check(text.includes(`- Page: ${url}`), `${md}: does not name its page`);
        if (says) check(new Date(`${says.replace('Sept', 'Sep')} UTC`).toISOString().slice(0, 10) === d.modified, `${md}: last updated ${says}, the page ${d.modified}`);
      }
      for (const [, href] of text.matchAll(/\]\((https:\/\/pq\.ethereum\.org[^)\s]*)\)/g)) { links++; if (!resolves(href)) badLinks.set(href, md); }
    }
    check(header(md, 'x-robots-tag') === 'noindex', `${md}: no noindex header`);
    check(header(md, 'link') === `<${url}>; rel="canonical"`, `${md}: canonical header is ${header(md, 'link')}`);
    check(header(p, 'vary') === 'Accept', `${p}: serves two formats but has no Vary: Accept`);
  } else check(false, `${p}: no Markdown link`);

  for (const [, h] of d.html.matchAll(/<a\s[^>]*?href="(\/[^"]*|#[^"]+)"/g)) { links++; const href = new URL(unescape(h), url).href; if (!resolves(href)) badLinks.set(href, p); }
}
for (const [href, from] of badLinks) fails.push(`${from}: links ${href}, which is not there`);

// A page that is translated but not enough: out of the index, and its Markdown is the English, named so.
if (publish()) for (const { p } of sitemap.filter((x) => !localeOf(x.p))) for (const l of LOCALES) {
  const q = `/${l.code}${p}`;
  if (inSitemap.has(q) || !page(q)) continue;
  check(/noindex/.test(page(q).robots), `${q}: not in the sitemap, but indexable`);
  check(page(q).markdown?.[0] === twinOf(p) && page(q).markdown[1] === 'Markdown (English)', `${q}: its Markdown link must be the English twin, named as English`);
  check(!has(`/${l.code}${twinOf(p)}`), `${q}: a Markdown twin was written from a page that is not translated enough`);
}

// The note on a page not fully translated (scripts/i18n/gap.mjs): never on an English page or a 404 page;
// on a translated page exactly when enough of its <main> is still English, counted here again from the
// English page and the memory.
const NOTE = /<div class="i18n-gap[\s"]/;
let noted = 0;
for (const f of globSync('**/*.html', { cwd: fileURLToPath(DIST) })) {
  const l = LOCALES.find((x) => f.startsWith(`${x.code}/`));
  if (!l || f === `${l.code}/404.html`) check(!NOTE.test(read(f)), `/${f}: has the note for a page not fully translated, which only translated pages get`);
}
if (publish()) for (const l of LOCALES) {
  const tm = loadTM(l.code);
  for (const p of pagePaths(fileURLToPath(DIST)).filter((x) => x !== '/404.html')) {
    const en = read(fileOf(p)), own = page(`/${l.code}${p}`)?.html;
    if (!check(own, `/${l.code}${p}: not built`)) continue;
    const words = visibleWords(processPage(en, { locale: l, translate: (s) => tm.get(s) ?? null }).segments);
    const shown = NOTE.test(own);
    noted += shown;
    check(shown === wantsGap(en, words), `/${l.code}${p}: ${shown ? 'has' : 'lacks'} the note, with ${words.total - words.done} of ${words.total} words in <main> still English`);
  }
}

// ---- 2. The files for agents ----
const robots = readFileSync(new URL('public/robots.txt', ROOT), 'utf8');
check(read('robots.txt') === robots, 'robots.txt is not the one in public/');
for (const f of ['/llms.txt', '/llms-full.txt']) check(header(f, 'x-robots-tag') === 'noindex', `${f}: no noindex header`);
const feeds = Object.fromEntries(['briefs', 'dates', 'events', 'faq', 'guidance'].map((n) => [n, JSON.parse(read(`api/${n}.json`))]));
const llms = read('llms.txt'), full = read('llms-full.txt');
const siteFile = readFileSync(new URL('src/config/site.ts', ROOT), 'utf8');
const LAST_UPDATED = siteFile.match(/LAST_UPDATED = '([^']+)'/)[1];
for (const [n, f] of Object.entries(feeds)) {
  check(f.feed === `${SITE}/api/${n}.json` && resolves(f.page), `/api/${n}.json: feed or page address is wrong`);
  check(!Number.isNaN(Date.parse(f.built_at)) && f.built_at.length > 10, `/api/${n}.json: no built_at time`);
  check(/^\d{4}-\d{2}-\d{2}$/.test(f.last_updated) && f.last_updated >= LAST_UPDATED, `/api/${n}.json: last_updated is ${f.last_updated}`);
  check(llms.includes(`${SITE}/api/${n}.json`), `llms.txt does not list /api/${n}.json`);
}
check(llms.includes(`${SITE}/events.ics`), 'llms.txt does not list /events.ics');
for (const [, href] of llms.replace(/https:\S*<id>\S*/g, '').matchAll(/(https:\/\/pq\.ethereum\.org[^\s)>,"`]*)/g)) check(resolves(href.replace(/[.:]$/, '')), `llms.txt: ${href} leads nowhere`);
for (const [n, list] of [['briefs', feeds.briefs.resources], ['briefs', feeds.briefs.chronology], ['dates', feeds.dates.dates], ['guidance', feeds.guidance.roles], ['faq', feeds.faq.questions]]) {
  check(list.length > 0 && new Set(list.map((x) => x.id)).size === list.length && list.every((x) => x.id), `/api/${n}.json: an entry with no id, or an id used twice`);
  for (const x of list) {
    check(x.url?.startsWith(`${SITE}/`) && resolves(x.url), `/api/${n}.json ${x.id}: ${x.url} leads nowhere`);
    for (const s of [...(x.sources ?? []), ...(x.source ? [x.source] : [])]) check(/^https?:\/\//.test(s.url) && resolves(s.brief), `/api/${n}.json ${x.id}: source ${s.id} does not resolve`);
  }
}
// The fields the feeds have always had (others read them).
const keeps = (what, o, keys) => check(keys.every((k) => k in o), `${what}: missing ${keys.filter((k) => !(k in o)).join(', ')}`);
keeps('/api/briefs.json', feeds.briefs, ['publication', 'last_updated', 'checked', 'note', 'claims', 'resources', 'chronology', 'recheck_log', 'feed', 'page']);
keeps('/api/briefs.json resources', feeds.briefs.resources[0], ['id', 'kind', 'layer', 'title', 'status', 'document', 'claim', 'date', 'author', 'summary', 'detail', 'caveat', 'next', 'links']);
keeps('/api/briefs.json chronology', feeds.briefs.chronology[0], ['date', 'label', 'claim', 'title', 'text', 'refs']);
keeps('/api/dates.json dates', feeds.dates.dates[0], ['when', 'date', 'source_state', 'status', 'claim', 'text', 'ref']);
keeps('/api/events.json', feeds.events, ['calendar', 'upcoming', 'past']);
keeps('/api/faq.json questions', feeds.faq.questions[0], ['group', 'question', 'answer', 'url']);
keeps('/api/updates.json', JSON.parse(read('api/updates.json')), ['built', 'url', 'entries']);
keeps('/api/progress.json', JSON.parse(read('api/progress.json')), ['built', 'url', 'done', 'next', 'ahead', 'target']);

// ---- 3. The facts, against the content files ----
const [forks, dates, target, resources, personas] = ['forks', 'dates', 'target', 'resources', 'personas'].map(data);
const R = Object.fromEntries(resources.map((r) => [r.id, r]));
const planMd = read('plan.md'), transitionMd = read('transition.md');
for (const f of forks) {
  const fed = feeds.dates.forks.find((x) => x.id === f.id);
  check(fed?.fork === f.fork && fed.milestone === f.milestone && fed.mainnet_date === f.mainnet && fed.mainnet_status === (f.mainnet ? 'confirmed' : 'open'), `/api/dates.json: ${f.fork} differs from forks.json`);
  for (const [name, text] of [['llms.txt', llms], ['plan.md', planMd], ['llms-full.txt', full]]) check(text.includes(f.milestone), `${name}: does not have ${f.fork}'s milestone as forks.json has it`);
  if (!f.mainnet) check(llms.includes(`${f.fork} (${f.layer}; Mainnet date open)`) && planMd.includes(`| ${f.fork} | Open |`), `${f.fork}: its Mainnet date is open, and an agent file does not say so`);
}
for (const t of target) check(llms.includes(t.text) && planMd.includes(t.text) && feeds.dates.target.some((x) => x.text === t.text), `the target "${t.term}" is missing from an agent file`);
const month = (iso) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).replace('Sept', 'Sep');
for (const d of dates) {
  const fed = feeds.dates.dates.find((x) => x.id === d.id);
  if (!check(fed, `/api/dates.json: ${d.id} is missing`)) continue;
  check(fed.when === d.when && fed.source_state === d.state && fed.start === d.start, `/api/dates.json ${d.id}: its date or state differs from dates.json`);
  const exact = /^(About )?\d/.test(d.when);
  check(exact ? fed.date : fed.date === null && fed.precision === 'period' && !fed.start, `/api/dates.json ${d.id}: "${d.when}" is given as ${fed.date} (${fed.precision})`);
  check((fed.precision === 'time') === (d.start?.length > 10 && !/^About|–/.test(d.when)), `/api/dates.json ${d.id}: precision ${fed.precision}`);
  if (d.state === 'Scheduled' || d.state === 'Deadline') check(llms.includes(d.start?.length > 10 ? `${month(d.start)}, ${d.start.slice(11, 19)} UTC` : month(d.start)), `llms.txt: does not have ${d.id} (${d.when}) at its time`);
}
// A brief's fork status is the same on its page, in its Markdown, in the feed and in llms.txt.
for (const r of resources) {
  check(feeds.briefs.resources.find((x) => x.id === r.id)?.status === r.status, `/api/briefs.json: ${r.id}'s status differs`);
  check(read(`briefs/${r.id}.md`).includes(`- Status: ${r.status}`), `/briefs/${r.id}.md: status differs`);
  const line = llms.split('\n').find((x) => x.includes(`](${SITE}/briefs/${r.id}/):`));
  if (line) check(line.includes(`/): ${r.status}.`), `llms.txt: ${r.id}'s status differs`);
}

// Present-tense claims that something is in Hegotá, the name of the upgrade before it was split. Dated
// sentences are the record. The one protected line on /transition/ stands under the page's own note.
const SPLIT = R.acde252 && 'Hegotá';
const CURRENT = /\b(?:is|are|remains?|stays?|will be|to be)\b[^.]{0,40}\b(?:scheduled|planned|included|due|set)\b[^.]{0,40}\bHegotá|\bHegotá\b[^.]{0,60}\b(?:is|will|lets|includes|adds|brings|carries)\b/;
const PAST = /\b\d{1,2} (?:Jan|Feb|Mar|Apr|May|June?|July?|Aug|Sep|Oct|Nov|Dec)|#\d{2,3}\b|devnet|\b(?:was|were|had|favou?red|predates?|earlier|still|declined|withdr[ae]wn?|draft|describes)\b|“/i;
const PROTECTED = 'Frames is scheduled for Hegotá.';
const sentences = (text) => text.split(/\n|(?<=[.!?])\s+(?=[A-Z“])/);
const claims = (name, text, allowed = 0) => {
  for (const s of sentences(text)) if (CURRENT.test(s) && !PAST.test(s) && !(s.trim().endsWith(PROTECTED) && allowed-- > 0)) fails.push(`${name}: says of today what was true before the forks were split: "${s.trim().slice(0, 160)}"`);
};
if (SPLIT) {
  claims('llms.txt', llms);
  claims('llms-full.txt', full.split('\n').filter((l) => !/^- (?:Date|Kind|Link|Sources?|\[)/.test(l)).join('\n'), 1);
  claims('/api/guidance.json', JSON.stringify(feeds.guidance.roles.map((r) => [r.name, r.changes, r.actions])));
  claims('/api/faq.json', feeds.faq.questions.map((q) => q.answer).join('\n'));
}
check(/predate this split and still use Hegotá/.test(transitionMd) === /scheduled for Hegotá/.test(transitionMd), 'transition.md: the protected status line and the note that explains it must come together');
// The pause is not part of Glamsterdam, and the target is nobody's account deadline.
const pause = dates.find((d) => d.id === 'date-30'), glam = dates.find((d) => d.id === 'date-26');
check(pause.start < glam.start && llms.split('\n').some((l) => l.includes('7 Jan 2027, 06:27:35 UTC') && !l.includes('Glamsterdam')), 'llms.txt: the 7 January pause and Glamsterdam must be separate lines');
check(/not a deadline for moving accounts/.test(llms), 'llms.txt: does not say the target is not a deadline for accounts');

// ---- 4. Dated guidance ----
const today = feeds.guidance.built_at.slice(0, 10);
const forYou = page('/for-you/'), updatesPage = page('/updates/');
let before = 0, after = 0, ended = 0;
for (const p of personas) {
  const r = feeds.guidance.roles.find((x) => x.id === p.id);
  if (!p.until) { check(r && r.dated === null && r.name === p.name, `/api/guidance.json: ${p.id} is missing or dated`); continue; }
  const phase = today <= p.until ? 'before' : p.after ? 'after' : 'ended';
  const said = phase === 'after' ? { ...p, ...p.after } : p;
  const notice = updatesPage.html.includes(`/for-you/#${p.id}"`);
  if (phase === 'ended') {
    ended++;
    check(!r && feeds.guidance.ended.some((x) => x.id === p.id), `${p.id}: ended on ${p.until}, still in /api/guidance.json`);
    check(!forYou.ids.has(p.id) && !read('for-you.md').includes(`#${p.id}`), `${p.id}: ended on ${p.until}, still on /for-you/`);
  } else {
    phase === 'before' ? before++ : after++;
    if (!check(r, `/api/guidance.json: ${p.id} is missing`)) continue;
    check(r.dated.phase === phase && r.dated.until === p.until && r.dated.changes_on > p.until, `/api/guidance.json: ${p.id} is ${r.dated?.phase}, should be ${phase}`);
    check(r.name === said.name && r.changes === said.changes && JSON.stringify(r.actions) === JSON.stringify(said.actions.map((a) => (typeof a === 'string' ? { text: a } : { text: a.lead, points: a.points }))), `/api/guidance.json: ${p.id} differs from personas.json`);
    const d = dates.find((x) => x.id === p.deadline);
    check(r.deadline?.start === d?.start && r.deadline?.status === (Date.parse(feeds.guidance.built_at) < Date.parse(d.start) ? 'upcoming' : d.outcome ? 'held' : 'passed'), `/api/guidance.json: ${p.id}'s deadline is ${JSON.stringify(r.deadline)}`);
    for (const l of [null, ...(publish() ? LOCALES : [])]) check(page(`${l ? `/${l.code}` : ''}/for-you/`)?.ids.has(p.id), `${l ? `/${l.code}` : ''}/for-you/: no #${p.id}`);
    check(forYou.html.includes(said.name) && read('for-you.md').includes(`### ${said.name}`), `${p.id}: /for-you/ does not show "${said.name}"`);
    check(said.actions.every((a) => read('for-you.md').includes(typeof a === 'string' ? a : a.points.at(-1))), `${p.id}: for-you.md lacks an action`);
    check(!llms.includes(`#${p.id})`) || llms.includes(`[${said.name}](`), `llms.txt: names ${p.id} by its other side's title`);
  }
  check(notice === (phase === 'before'), `/updates/: ${notice ? 'still links' : 'does not link'} ${p.id}, which is ${phase}`);
}
// The operators' guidance is translated, on this side of its dates, wherever /<code>/for-you/ is in the
// sitemap (MIN_COVERAGE): each dated role card, nested <details> included. Content PRs are English only and
// usually take every page below it (each page carries every brief, pqai-briefs), so this fails the
// translation sync that brings the page back, not the content PR (docs/dated-guidance.md).
/** A role card's HTML on /for-you/, from its <details> to the one that closes it. */
const card = (id) => {
  const at = forYou.html.indexOf(`<details class="role" id="${id}"`);
  if (at < 0) return null;
  const tags = /<details[\s>]|<\/details>/g;
  tags.lastIndex = at;
  for (let depth = 0, m; (m = tags.exec(forYou.html));) if ((depth += m[0] === '</details>' ? -1 : 1) === 0) return forYou.html.slice(at, tags.lastIndex);
  return null;
};
if (publish()) for (const l of LOCALES) {
  if (!inSitemap.has(`/${l.code}/for-you/`)) continue;
  const tm = loadTM(l.code);
  for (const p of personas.filter((x) => x.until && forYou.ids.has(x.id))) {
    const html = card(p.id);
    if (!check(html, `/for-you/: #${p.id} is not a role card`)) continue;
    const missing = processPage(html, { locale: l, translate: (s) => tm.get(s) ?? null }).segments.filter((s) => !s.done);
    check(!missing.length, `/${l.code}/for-you/#${p.id}: ${missing.length} untranslated, such as "${missing[0]?.src.slice(0, 100)}"`);
  }
}

// ---- 5. The FAQ's links, in every language and format ----
const faqData = data('faq');
const questions = feeds.faq.questions;
const faqPages = ['/faq/', ...(publish() ? LOCALES.map((l) => `/${l.code}/faq/`) : [])];
for (const p of faqPages) {
  const { html, ids, ld } = page(p);
  const item = [...html.matchAll(/<div class="faq-item[^"]*"[^>]*?\sid="(q-[^"]+)"/g)].map((m) => m[1]);
  check(JSON.stringify(item) === JSON.stringify(questions.map((q) => q.id)), `${p}: its questions' ids are not /api/faq.json's`);
  const named = JSON.stringify(ld).match(/"url":"[^"]*\/faq\/#q-[^"]+"/g)?.map((x) => x.slice(7, -1)) ?? [];
  check(JSON.stringify(named) === JSON.stringify(questions.map((q) => `${SITE}${p}#${q.id}`)), `${p}: its JSON-LD links are not the questions' own`);
  // The Markdown the page names: its own, or the English one while it is not translated enough (checked
  // with the English page).
  const twin = page(p).markdown?.[0];
  if (twin && has(twin) && (twin !== twinOf('/faq/') || p === '/faq/')) {
    const md = read(twin);
    for (const q of questions) check(md.includes(`${SITE}${p}#${q.id}`), `${p}: its Markdown does not link #${q.id}`);
  }
  for (const q of questions) for (const a of q.aliases ?? []) {
    const id = new URL(a).hash.slice(1);
    // Inside the item it opens, so the page's script (src/layouts/MissionLayout.astro) finds it.
    const at = html.indexOf(`id="${id}"`), from = html.indexOf(`id="${q.id}"`), next = html.indexOf('class="faq-item', from + 1);
    check(ids.has(id) && from < at && (next < 0 || at < next), `${p}: the earlier link #${id} does not lead into ${q.id}`);
  }
}
check(questions.some((q) => q.aliases?.includes(`${SITE}/faq/#q-what-has-actually-been-decided-for-hegota`)), 'the published link #q-what-has-actually-been-decided-for-hegota no longer opens an answer');
check(faqData.every((e) => questions.some((q) => q.question === e.question)), '/api/faq.json lacks a question from faq.json');

// ---- 6. The questions for scoring AI answers (docs/measurement.md) still point at entries and pages ----
for (const q of JSON.parse(readFileSync(new URL('scripts/ai-questions.json', ROOT), 'utf8'))) {
  for (const f of q.facts) { const [feed, list, id] = f.split('.'); check(feeds[feed]?.[list]?.some((x) => x.id === id), `ai-questions.json, ${q.id}: ${f} is not in the feeds`); }
  for (const c of q.cite) check((!publish() && LOCALES.some((l) => c.startsWith(`/${l.code}/`))) || resolves(SITE + c), `ai-questions.json, ${q.id}: ${c} leads nowhere`);
}

if (fails.length) {
  console.error(`check-seo: ${fails.length} problem(s)\n` + [...new Set(fails)].slice(0, 80).map((f) => `  - ${f}`).join('\n') + (fails.length > 80 ? `\n  … and ${fails.length - 80} more` : ''));
  process.exit(1);
}
console.log(`check-seo: ${sitemap.length} pages, ${twins} Markdown twins and ${links} links; ${questions.length} questions in ${faqPages.length} languages; ${noted} translated pages with the note; built ${today}: dated guidance ${before} before, ${after} after, ${ended} ended.`);
