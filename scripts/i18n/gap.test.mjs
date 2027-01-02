// The note on a page not fully translated (gap.mjs): node --test, npm run test:i18n.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { processPage } from './segment.mjs';
import { visibleWords, pendingShare, gapNotice, addGapNotice } from './gap.mjs';
import { GAP_NOTICE, LOCALES } from '../../i18n/config.mjs';

const zh = { code: 'zh', lang: 'zh-Hans', intl: 'zh-Hans-CN' };
const es = { code: 'es', lang: 'es', intl: 'es' };
const page = (main) => `<!DOCTYPE html><html lang="en"><head><title>The plan</title><meta name="description" content="How Ethereum moves to new keys."></head><body><nav><a href="/">Home</a></nav><main id="main-content"><h1>The plan</h1>${main}</main>`
  + '<script type="application/json" id="pqai-briefs">{"briefs":{"a":{"id":"a","title":"Frame transactions replace the account model for good"}}}</script></body></html>';

/** Translate a page with a memory; returns the page with its note and the words counted for it. */
function build(locale, html, tm) {
  const r = processPage(html, { locale, translate: (s) => tm[s] ?? null });
  const words = visibleWords(r.segments);
  return { words, html: addGapNotice(r.html, locale.code, words, '/plan/') };
}

test('a fully translated page has no note, even with untranslated meta and JSON', () => {
  const tm = { 'The plan': '计划', Home: '首页', 'Keys change in stages.': '密钥分阶段更换。' };
  const { words, html } = build(zh, page('<p>Keys change in stages.</p>'), tm);
  assert.deepEqual(words, { total: 9, done: 9 });
  assert.doesNotMatch(html, /i18n-gap/);
  assert.equal(gapNotice('zh', words, '/plan/'), '');
});

test('a page with untranslated text gets the note first in <main>, with the share still English', () => {
  const tm = { 'The plan': 'El plan', Home: 'Inicio', 'Keys change in stages.': 'Las claves cambian por etapas.' };
  // The title and the heading (2 + 2), Home (1) and the first paragraph (4) are translated; 3 of 12 words are not.
  const { words, html } = build(es, page('<p>Keys change in stages.</p><p>Not yet translated.</p>'), tm);
  assert.deepEqual(words, { total: 12, done: 9 });
  assert.match(html, /<main id="main-content"><div class="i18n-gap wrap" role="note" data-nosnippet><p>Esta página aún no está traducida del todo: alrededor del 25% del texto sigue en inglés\. La página en inglés siempre está al día\. <a href="\/plan\/" hreflang="en">Leer en inglés<\/a><\/p><\/div><h1>El plan<\/h1>/);
});

test('the note is in the page language and links the English page', () => {
  const note = gapNotice('zh', { total: 100, done: 88 }, '/faq/');
  assert.equal(note, '<div class="i18n-gap wrap" role="note" data-nosnippet><p>本页尚未完全翻译，约 10% 的内容仍为英文。英文页面始终是最新版本。<a href="/faq/" hreflang="en">阅读英文版</a></p></div>');
  assert.equal(gapNotice('en', { total: 100, done: 50 }, '/faq/'), '');
});

test('the share rounds sensibly and never reads 0% or 100%', () => {
  const at = (done) => pendingShare({ total: 1000, done });
  assert.equal(at(1000), null);
  assert.equal(pendingShare({ total: 0, done: 0 }), null);
  assert.deepEqual(at(999), { under: true, pct: 1 }); // 0.1%
  assert.deepEqual(at(993), { under: false, pct: 1 }); // 0.7%
  assert.deepEqual(at(930), { under: false, pct: 7 }); // 7%: whole percents under 10%
  assert.deepEqual(at(880), { under: false, pct: 10 }); // 12%: the nearest 5% from 10% to 90%
  assert.deepEqual(at(630), { under: false, pct: 35 }); // 37%
  assert.deepEqual(at(80), { under: false, pct: 92 }); // 92%: whole percents again
  assert.deepEqual(at(1), { under: false, pct: 99 }); // 99.9%
  assert.deepEqual(at(0), { under: false, pct: 99 });
  assert.match(gapNotice('es', { total: 1000, done: 999 }, '/'), /menos del 1% del texto/);
  assert.match(gapNotice('zh', { total: 1000, done: 999 }, '/'), /不到 1% 的内容/);
});

test('every locale has the note, with its placeholders', () => {
  for (const l of LOCALES) {
    const t = GAP_NOTICE[l.code];
    assert.ok(t, `${l.code}: no GAP_NOTICE entry`);
    assert.ok(t.text.includes('{share}') && t.about.includes('{pct}') && t.under && t.link, `${l.code}: GAP_NOTICE is incomplete`);
  }
});
