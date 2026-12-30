import { test } from 'node:test';
import assert from 'node:assert/strict';
import { processPage, sameSlots, esMonthArticle, groupDigits } from './segment.mjs';
import { liftDates, formatDate } from './dates.mjs';
import { checkEntry } from './check.mjs';
import { missingChars, charsOf } from './og-font.mjs';
import { publish } from '../../i18n/config.mjs';
import { localeRedirects } from '../../integrations/i18n.mjs';

const zh = { code: 'zh', lang: 'zh-Hans', intl: 'zh-Hans-CN' };
const es = { code: 'es', lang: 'es', intl: 'es' };
const page = (body, head = '') => `<!DOCTYPE html><html lang="en"><head><title>The plan</title>${head}</head><body>${body}</body></html>`;
const srcs = (html) => processPage(html).segments.map((s) => s.src);

test('a paragraph with a link and code is one segment with placeholders', () => {
  assert.deepEqual(srcs(page('<p>Read <a href="/plan/">the plan</a> and run <code>npm ci</code>.</p>')), ['The plan', 'Read <0>the plan</0> and run <1/>.']);
});

test('icons and whitespace at the edges are not part of a segment', () => {
  assert.deepEqual(srcs(page('<button> <svg><path d="M0"/></svg> Copy link </button>')), ['The plan', 'Copy link']);
});

test('elements side by side with no text between are separate segments', () => {
  assert.deepEqual(srcs(page('<a href="/x/"><span>G2</span><span>Choose the consensus path</span></a>')), ['The plan', 'Choose the consensus path']);
});

test('dates are lifted out and words without lowercase are not segments', () => {
  assert.deepEqual(srcs(page('<p>As of 9 December 2026, it is scheduled.</p><span>EIP-8141</span><span>10 Dec 2026</span>')), ['The plan', 'As of {D0}, it is scheduled.']);
});

test('attributes, meta, JSON-LD and JSON islands are segments', () => {
  const html = page(
    '<img alt="A padlock being replaced"><button aria-label="Close menu" data-t-done="Thanks for signing up"></button>'
      + '<script type="application/json" id="pqai-briefs">{"briefs":{"a":{"id":"a","title":"Frame transactions","url":"https://x.org"}}}</script>',
    '<meta name="description" content="How Ethereum becomes quantum resistant."><script type="application/ld+json">{"@type":"WebPage","name":"The plan","inLanguage":"en"}</script>',
  );
  assert.deepEqual(new Set(srcs(html)), new Set(['The plan', 'How Ethereum becomes quantum resistant.', 'A padlock being replaced', 'Close menu', 'Thanks for signing up', 'Frame transactions']));
});

test('with no translations the page is unchanged, byte for byte', () => {
  const html = page('<p class="x">Read <a href="/plan/">the plan</a>.</p>  <ul><li>One</li></ul>');
  assert.equal(processPage(html, { locale: zh, translate: () => null }).html, html);
});

test('a translation keeps the markup and formats dates for the locale', () => {
  const html = page('<p class="lead">As of 9 December 2026, read <a href="/plan/" class="l">the plan</a>.</p>');
  const tm = { 'The plan': '计划', 'As of {D0}, read <0>the plan</0>.': '截至 {D0}，请阅读<0>计划</0>。' };
  const out = processPage(html, { locale: zh, translate: (s) => tm[s] ?? null }).html;
  assert.match(out, /<p class="lead">截至 2026年12月9日，请阅读<a href="\/plan\/" class="l">计划<\/a>。<\/p>/);
  assert.match(out, /<title>计划<\/title>/);
});

test('a translation that lost a placeholder is not used', () => {
  const html = page('<p>Read <a href="/plan/">the plan</a>.</p>');
  const out = processPage(html, { locale: es, translate: (s) => (s.startsWith('Read') ? 'Lee el plan.' : null) }).html;
  assert.equal(out, html);
});

test('links and lang are rewritten through ctx.rewrite, attributes inside a segment too', () => {
  const html = page('<p>See <a href="/faq/" title="Questions">the FAQ</a>.</p>');
  const out = processPage(html, {
    locale: es,
    translate: (s) => ({ 'See <0>the FAQ</0>.': 'Consulta <0>las preguntas frecuentes</0>.', Questions: 'Preguntas' })[s] ?? null,
    rewrite: (tag, attrs, name, value) => (tag === 'html' && name === 'lang' ? 'es' : tag === 'a' && name === 'href' ? `/es${value}` : undefined),
  }).html;
  assert.match(out, /<html lang="es">/);
  assert.match(out, /<p>Consulta <a href="\/es\/faq\/" title="Preguntas">las preguntas frecuentes<\/a>\.<\/p>/);
});

test('data-i18n-text replaces English-only markup with the translated sentence', () => {
  const html = page('<h1><span aria-hidden="true" data-i18n-text="Ethereum will be quantum-proof."><span>Ethereum</span> <span>will</span></span></h1>');
  assert.deepEqual(srcs(html), ['The plan', 'Ethereum will be quantum-proof.']);
  const out = processPage(html, { locale: es, translate: (s) => (s.startsWith('Ethereum') ? 'Ethereum será resistente a la computación cuántica.' : null) }).html;
  assert.match(out, /data-i18n-text="Ethereum will be quantum-proof\.">Ethereum será resistente a la computación cuántica\.<\/span>/);
});

test('JSON-LD paragraphs stay paragraphs', () => {
  const html = page('', '<script type="application/ld+json">{"@type":"Answer","text":"First part.\\n\\nSecond part."}</script>');
  const out = processPage(html, { locale: es, translate: (s) => ({ 'First part.': 'Primera parte.', 'Second part.': 'Segunda parte.' })[s] ?? null }).html;
  assert.match(out, /"text":"Primera parte\.\\n\\nSegunda parte\."/);
});

test('dates: shapes and formats', () => {
  assert.deepEqual(liftDates('From 10–12 Oct 2026 to December 2028, then 23 Nov–2 Dec and May.'), { text: 'From {D0} to {D1}, then {D2} and May.', dates: ['10–12 Oct 2026', 'December 2028', '23 Nov–2 Dec'] });
  assert.equal(formatDate('9 December 2026', zh), '2026年12月9日');
  assert.equal(formatDate('9 December 2026', es), '9 de diciembre de 2026');
  assert.equal(formatDate('10–12 Oct 2026', zh), '2026年10月10日至12日');
  assert.equal(formatDate('December 2028', es), 'diciembre de 2028');
});

test('sameSlots compares placeholders and dates', () => {
  assert.ok(sameSlots('<0>a</0> {D0}', '{D0} <0>b</0>'));
  assert.ok(!sameSlots('<0>a</0> {D0}', '<0>b</0>'));
});

test('check: errors for lost structure and numbers, warnings for glossary', () => {
  const g = [{ en: 'post-quantum', tr: '后量子' }, { en: 'leanVM', tr: 'leanVM', keep: true }];
  assert.deepEqual(checkEntry('EIP-8141 is <0>scheduled</0>.', 'EIP-8141 <0>已排期</0>。', zh, g).errors, []);
  assert.match(checkEntry('EIP-8141 is scheduled.', 'EIP 已排期。', zh, g).errors.join(), /numbers missing: 8141/);
  assert.match(checkEntry('Read <0>this</0>.', '请阅读。', zh, g).errors.join(), /placeholders differ/);
  assert.match(checkEntry('Showing {shown} of {total}', '显示 {shown} 项', zh, g).errors.join(), /\{name\} values differ/);
  assert.match(checkEntry('leanVM proofs', 'leanvm 证明', zh, g).errors.join(), /"leanVM" stays/);
  assert.match(checkEntry('The post-quantum plan', '量子计划', zh, g).warnings.join(), /glossary/);
  assert.deepEqual(checkEntry('Post-quantum signatures', 'Firmas poscuánticas', es, [{ en: 'post-quantum', tr: 'poscuántico' }]).warnings, []);
});

test('es: a month date drops the article a day date needs', () => {
  const html = page('<p>Review on 9 January 2027.</p><p>Review in January 2027.</p>');
  const tm = { 'Review on {D0}.': 'Revisión el {D0}.', 'Review in {D0}.': 'Revisión el {D0}.' };
  const out = processPage(html, { locale: es, translate: (s) => tm[s] ?? null }).html;
  assert.match(out, /Revisión el 9 de enero de 2027\./);
  assert.match(out, /Revisión en enero de 2027\./);
});

test('netlify.toml redirects get a locale copy; the catch-all 404 does not', () => {
  const toml = `[[redirects]]\nfrom = "/briefs/"\nto = "/library/#index"\nstatus = 301\nforce = true\n\n[[redirects]]\nfrom = "/blog/*"\nto = "/updates/"\nstatus = 301\n\n[[redirects]]\nfrom = "/roadmap.md"\nto = "/plan.md"\nstatus = 302\nforce = true\n\n[[redirects]]\nfrom = "/*"\nto = "/404"\nstatus = 404\n`;
  assert.deepEqual(localeRedirects('zh', toml), ['/zh/briefs/ /zh/library/#index 301!', '/zh/blog/* /zh/updates/ 301', '/zh/roadmap.md /zh/plan.md 302!']);
});

test('I18N_PUBLISH: unset is off in production only; true and false override', () => {
  assert.equal(publish({ CONTEXT: 'production' }), false);
  assert.equal(publish({ CONTEXT: 'deploy-preview' }), true);
  assert.equal(publish({}), true);
  assert.equal(publish({ CONTEXT: 'production', I18N_PUBLISH: 'true' }), true);
  assert.equal(publish({ CONTEXT: 'deploy-preview', I18N_PUBLISH: 'false' }), false);
});

test('es: the article before a month-only date', () => {
  const cases = { 'Revisión el ': 'Revisión en ', 'El ': 'En ', 'antes del ': 'antes de ', 'Al ': 'A ', 'desde el ': 'desde ', 'a partir del ': 'a partir de ' };
  for (const [before, after] of Object.entries(cases)) assert.equal(esMonthArticle(before), after);
});

test('es: a spelled-out half-year or quarter keeps its number', () => {
  const es = { code: 'es' };
  assert.equal(checkEntry('Target: H1 2027.', 'Objetivo: el primer semestre de 2027.', es).warnings.length, 0);
  assert.equal(checkEntry('Q1 2027', 'T1 2027', es).warnings.length, 0);
  assert.match(checkEntry('Q1 2027', '2027', es).warnings.join(), /small numbers missing/);
});

test('dates: "May" alone in a label is short, in prose long', () => {
  const es = { code: 'es', intl: 'es' };
  assert.equal(formatDate('27 May', es, { alone: true }), formatDate('27 Apr', es).replace(/abr/, 'may'));
  assert.match(formatDate('27 May', es), /mayo/);
});

test('groupDigits: four digits close up, longer numbers take the separator', () => {
  assert.equal(groupDigits('1,894 de 340,000 y 32,610,000; 0.1% y 1,000.5', ' '), '1894 de 340 000 y 32 610 000; 0.1% y 1000.5');
  assert.equal(groupDigits('EIP-8141, 2027, 1,2345 y 3,14', ' '), 'EIP-8141, 2027, 1,2345 y 3,14');
});

test('og-font: the subset covers the zh cards, and says what a new character needs', () => {
  assert.deepEqual(missingChars('以太坊 ETH：H1 2027。'), []);
  assert.deepEqual(missingChars('龘 abc'), ['龘']);
  assert.ok(charsOf(['以太坊']).includes('坊') && charsOf([]).includes('年'));
});

test('check: zh writes H1 and Q1 as 上半年 and 第一季度', () => {
  const zh = { code: 'zh', intl: 'zh-Hans-CN' };
  assert.deepEqual(checkEntry('Target: H1 2027.', '目标：2027年上半年。', zh, []).errors, []);
  assert.deepEqual(checkEntry('PQ Orbit in Q1 2027', '2027年第一季度的 PQ Orbit', zh, []).errors, []);
  assert.ok(checkEntry('Target: H1 2027.', '目标：2027年。', zh, []).warnings.some((w) => /small numbers/.test(w)));
});
