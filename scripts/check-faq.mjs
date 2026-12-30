// Checks the built FAQ (dist/, so build first) as a crawler gets it, before any JavaScript runs:
// - every question and its whole answer are in the page's HTML, with every answer closed and none
//   hidden for good (no hidden, inert or aria-hidden on a panel);
// - the outline: one h1, each group an h2, each question an h3;
// - the FAQPage JSON-LD has one node, with every question, in page order, its name and answer
//   matching the page's, no markup in an answer and a URL that lands on the question's anchor;
// - a question's earlier links (its aliases) are ids inside its own item, used once on the page, and are
//   the ones /api/faq.json lists;
// - /api/faq.json and /faq.md have the same questions, in the same order, with the same answers.
// Exits 1 on the first run of failures, listing each.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const DIST = process.argv[2] ? pathToFileURL(`${path.resolve(process.argv[2])}/`) : new URL('../dist/', import.meta.url);
const read = (p) => readFileSync(new URL(p, DIST), 'utf8');
const SITE = 'https://pq.ethereum.org';
const fails = [];
const fail = (m) => fails.push(m);

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const decode = (s) => s.replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (m, e) =>
  e[0] === '#' ? String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : +e.slice(1)) : ENT[e.toLowerCase()] ?? m);
// The text a reader sees: the characters outside tags, then entities decoded. Only compared, never
// written into a page, so it is not a sanitizer.
const text = (html) => {
  let out = '', inTag = false;
  for (const c of html) {
    if (c === '<') inTag = true;
    else if (c === '>' && inTag) inTag = false;
    else if (!inTag) out += c;
  }
  return decode(out);
};
// Whitespace only: no other difference is hidden.
const norm = (s) => s.replace(/\s+/g, ' ').trim();
// Markdown links ([text](url)) read as their text, as the page's links do.
const unlink = (s) => s.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1');

const html = read('faq/index.html');
const start = html.indexOf('id="faq-list"');
if (start < 0) { console.error('check-faq: no #faq-list in dist/faq/index.html'); process.exit(1); }
const list = html.slice(start, html.indexOf('</section>', start));

// The page's questions, from the HTML alone.
const items = [...list.matchAll(/<div class="faq-item[^"]*"[^>]*\bid="([^"]+)"[^>]*>([\s\S]*?)(?=<div class="faq-item|$)/g)].map(([, id, body]) => {
  // Its earlier links: empty spans in the question's own item, before its heading.
  const aliases = [];
  const rest = body.replace(/<span\b([^>]*)><\/span>/g, (all, attrs) => {
    if (!attrs.includes('data-faq-alias')) return all;
    aliases.push(attrs.match(/\bid="([^"]+)"/)?.[1]);
    return '';
  });
  const head = rest.match(/^\s*<(h\d)\b[^>]*>\s*<button\b([^>]*)>([\s\S]*?)<\/button>\s*<\/\1>/);
  const panel = body.match(/<div class="faq-answer"([^>]*)>/);
  const prose = body.match(/<div class="[^"]*\bfaq-prose\b[^"]*"[^>]*>([\s\S]*?)<\/div>/);
  const paras = prose ? [...prose[1].matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/g)].map((m) => norm(text(m[1]))) : [];
  return { id, aliases, level: head?.[1], button: head?.[2] ?? '', question: head ? norm(text(head[3])) : '', panel: panel?.[1] ?? null, paras };
});
const groups = [...list.matchAll(/<(h\d)\b[^>]*\bid="(g-[^"]+)"[^>]*>/g)];

if (!items.length) fail('no questions in the page HTML');
const ids = items.flatMap((i) => [i.id, ...i.aliases]);
if (new Set(ids).size !== ids.length) fail('duplicate question ids');
for (const i of items) {
  if (!i.question) fail(`${i.id}: no question heading with a button`);
  if (i.level !== 'h3') fail(`${i.id}: question is ${i.level}, not h3`);
  if (!/aria-expanded="false"/.test(i.button)) fail(`${i.id}: not closed in the HTML`);
  if (!/aria-controls="[^"]+"/.test(i.button)) fail(`${i.id}: button has no aria-controls`);
  if (i.panel === null) fail(`${i.id}: no answer panel`);
  else if (/\b(hidden|inert|aria-hidden)\b/.test(i.panel)) fail(`${i.id}: answer panel is hidden in the HTML`);
  if (!i.paras.length || i.paras.some((p) => p.length < 2)) fail(`${i.id}: answer has no readable paragraphs in the HTML`);
}
if ((html.match(/<h1\b/g) ?? []).length !== 1) fail('the page does not have exactly one h1');
if (!groups.length) fail('no group headings');
for (const [, level, id] of groups) if (level !== 'h2') fail(`${id}: group is ${level}, not h2`);
if (/<h4\b/.test(list)) fail('an h4 inside the FAQ list');

// FAQPage JSON-LD.
const lds = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m, n) => {
  try { return JSON.parse(m[1]); } catch { fail(`JSON-LD block ${n + 1} is not valid JSON`); return null; }
});
const faqNodes = [];
const walk = (o) => {
  if (Array.isArray(o)) o.forEach(walk);
  else if (o && typeof o === 'object') { if ([].concat(o['@type']).includes('FAQPage')) faqNodes.push(o); Object.values(o).forEach(walk); }
};
walk(lds);
if (faqNodes.length !== 1) fail(`${faqNodes.length} FAQPage nodes, not 1`);
const ld = faqNodes[0]?.mainEntity ?? [];
if (ld.length !== items.length) fail(`JSON-LD has ${ld.length} questions, the page ${items.length}`);
ld.forEach((q, n) => {
  const i = items[n];
  if (!i) return;
  const a = q.acceptedAnswer?.text ?? '';
  if (q['@type'] !== 'Question' || q.acceptedAnswer?.['@type'] !== 'Answer') fail(`JSON-LD ${n + 1}: not a Question with an Answer`);
  if (norm(q.name) !== i.question) fail(`JSON-LD ${n + 1}: name "${q.name}" is not the page's "${i.question}"`);
  if (/<[a-z/!]/i.test(a) || /&(#x?[\da-f]+|[a-z]+);/i.test(a)) fail(`JSON-LD ${n + 1}: markup or an entity in the answer`);
  if (norm(a) !== norm(i.paras.join(' '))) fail(`JSON-LD ${n + 1}: answer differs from the page's (${i.id})`);
  if (q.url !== `${SITE}/faq/#${i.id}`) fail(`JSON-LD ${n + 1}: url ${q.url} is not ${SITE}/faq/#${i.id}`);
});

// /api/faq.json.
const api = JSON.parse(read('api/faq.json')).questions ?? [];
if (api.length !== items.length) fail(`/api/faq.json has ${api.length} questions, the page ${items.length}`);
api.forEach((q, n) => {
  const i = items[n];
  if (!i) return;
  if (norm(q.question) !== i.question) fail(`/api/faq.json ${n + 1}: "${q.question}" is not the page's "${i.question}"`);
  if (norm(unlink(q.answer)) !== norm(i.paras.join(' '))) fail(`/api/faq.json ${n + 1}: answer differs from the page's (${i.id})`);
  if (q.url !== `${SITE}/faq/#${i.id}`) fail(`/api/faq.json ${n + 1}: url ${q.url} is not the question's anchor`);
  if (JSON.stringify(q.aliases ?? []) !== JSON.stringify(i.aliases.map((a) => `${SITE}/faq/#${a}`))) fail(`/api/faq.json ${n + 1}: aliases differ from the page's (${i.id})`);
});

// /faq.md: each question is a ### heading, then its link, then its answer: the text up to its
// sources or the next heading.
const md = read('faq.md').split(/^### /m).slice(1).map((s) => s.match(/^(.+)\n\n- Link: (\S+)\n\n([\s\S]*?)(?:\n\nSources:\n[\s\S]*?)?(?:\n\n## [\s\S]*)?\n*$/)).filter(Boolean).map(([, q, url, a]) => [, q, a, url]);
if (md.length !== items.length) fail(`/faq.md has ${md.length} questions, the page ${items.length}`);
md.forEach(([, q, a, url], n) => {
  const i = items[n];
  if (!i) return;
  if (norm(q) !== i.question) fail(`/faq.md ${n + 1}: "${q}" is not the page's "${i.question}"`);
  if (norm(unlink(a)) !== norm(i.paras.join(' '))) fail(`/faq.md ${n + 1}: answer differs from the page's (${i.id})`);
  if (url !== `${SITE}/faq/#${i.id}`) fail(`/faq.md ${n + 1}: link ${url} is not the question's anchor`);
});

if (fails.length) {
  console.error(`check-faq: ${fails.length} problem(s)\n` + fails.map((f) => `  - ${f}`).join('\n'));
  process.exit(1);
}
console.log(`check-faq: ${items.length} questions in ${groups.length} groups, the same in the page, the JSON-LD, /api/faq.json and /faq.md.`);
