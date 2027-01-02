// The note on a page not fully translated (gap.mjs): node --test, npm run test:i18n.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { processPage } from './segment.mjs';
import { visibleWords, pendingShare, gapNotice, addGapNotice, gapLinkTo, wantsGap, driftSince } from './gap.mjs';
import { GAP_NOTICE, GAP_MIN_WORDS, LOCALES } from '../../i18n/config.mjs';

const zh = LOCALES.find((l) => l.code === 'zh');
const es = LOCALES.find((l) => l.code === 'es');
const page = (main, attrs = '') => `<!DOCTYPE html><html lang="en"><head><title>The plan</title><meta name="description" content="How Ethereum moves to new keys."></head><body><nav><a href="/">Home</a></nav><main id="main-content"${attrs}><h1>The plan</h1>${main}</main><footer><p>Written by the Post-Quantum team at the Ethereum Foundation.</p></footer>`
  + '<script type="application/json" id="pqai-briefs">{"briefs":{"a":{"id":"a","title":"Frame transactions replace the account model for good"}}}</script></body></html>';
const CHROME = { 'The plan': '计划', Home: '首页', 'Written by the Post-Quantum team at the Ethereum Foundation.': '由以太坊基金会后量子团队撰写。' };
const TEN = 'Accounts move to new keys in several stages over the coming years.'; // 12 words
const SIX = 'Each stage has its own fork.'; // 6 words

/** Translate a page with a memory; returns the page with its note and the words counted for it. */
function build(locale, html, tm, since) {
  const r = processPage(html, { locale, translate: (s) => tm[s] ?? null });
  const words = visibleWords(r.segments);
  return { words, html: addGapNotice(r.html, locale.code, words, '/plan/', since) };
}

test('a fully translated page has no note, even with untranslated meta and JSON', () => {
  const tm = { ...CHROME, [TEN]: '账户将在未来几年分几个阶段改用新密钥。' };
  const { words, html } = build(zh, page(`<p>${TEN}</p>`), tm);
  assert.deepEqual(words, { total: 14, done: 14 });
  assert.doesNotMatch(html, /i18n-gap/);
  assert.equal(gapNotice('zh', words, '/plan/'), '');
});

test('only <main> counts: translated chrome does not dilute an untranslated page', () => {
  // The title, the nav and the footer are translated; of <main>, only its heading (2 words) is.
  const { words, html } = build(zh, page(`<p>${TEN}</p><p>${TEN}</p>`), CHROME);
  assert.deepEqual(words, { total: 26, done: 2 });
  assert.match(html, /约 92% 的内容仍为英文/);
  // Counted over the whole page, the chrome's 12 words would have made it 24 of 38: about 65%.
  const all = processPage(page(`<p>${TEN}</p><p>${TEN}</p>`), { locale: zh, translate: (s) => CHROME[s] ?? null }).segments.filter((s) => s.kind === 'text');
  assert.ok(all.some((s) => !s.main && s.done), 'the chrome is segmented, outside <main>');
});

test('a page with enough untranslated text gets the note first in <main>, with the share still English', () => {
  const tm = { ...CHROME, 'The plan': 'El plan', [SIX]: 'Cada etapa tiene su propia bifurcación.' };
  const { words, html } = build(es, page(`<p>${SIX}</p><p>${TEN}</p>`), tm);
  assert.deepEqual(words, { total: 20, done: 8 });
  assert.match(html, /<main id="main-content"><div class="i18n-gap wrap" role="note" data-nosnippet><p>Esta página aún no está traducida del todo: alrededor del 60% del texto sigue en inglés\. <a href="\/plan\/" hreflang="en">Leer en inglés<\/a><\/p><\/div><h1>El plan<\/h1>/);
});

test('fewer than GAP_MIN_WORDS untranslated words show no note', () => {
  assert.equal(GAP_MIN_WORDS, 10);
  const { words, html } = build(es, page(`<p>${SIX}</p>`), { ...CHROME, 'The plan': 'El plan' });
  assert.deepEqual(words, { total: 8, done: 2 });
  assert.doesNotMatch(html, /i18n-gap/);
  assert.equal(pendingShare({ total: 100, done: 91 }), null); // 9 words
  assert.deepEqual(pendingShare({ total: 100, done: 90 }), { under: false, pct: 10 }); // 10 words
  assert.equal(wantsGap(page(''), { total: 100, done: 91 }), false);
  assert.equal(wantsGap(page(''), { total: 100, done: 90 }), true);
});

test('the note says since when, in the page language, and links the English page', () => {
  assert.equal(gapNotice('zh', { total: 100, done: 88 }, '/faq/', '2027-01-02'),
    '<div class="i18n-gap wrap" role="note" data-nosnippet><p>本页尚未完全翻译，约 10% 的内容仍为英文。自 2027年1月2日 以来的英文更新仍在翻译中。<a href="/faq/" hreflang="en">阅读英文版</a></p></div>');
  assert.equal(gapNotice('es', { total: 100, done: 88 }, '/faq/', '2027-01-02'),
    '<div class="i18n-gap wrap" role="note" data-nosnippet><p>Esta página aún no está traducida del todo: alrededor del 10% del texto sigue en inglés. Las actualizaciones en inglés desde el 2 de enero de 2027 aún se están traduciendo. <a href="/faq/" hreflang="en">Leer en inglés</a></p></div>');
  // No date: the sentence is left out.
  assert.equal(gapNotice('zh', { total: 100, done: 88 }, '/faq/'),
    '<div class="i18n-gap wrap" role="note" data-nosnippet><p>本页尚未完全翻译，约 10% 的内容仍为英文。<a href="/faq/" hreflang="en">阅读英文版</a></p></div>');
  assert.doesNotMatch(gapNotice('es', { total: 100, done: 50 }, '/faq/'), /siempre está al día/);
  assert.equal(gapNotice('en', { total: 100, done: 50 }, '/faq/'), '');
});

test('a page places the note with data-i18n-gap-slot, or opts out with data-i18n-gap="off"', () => {
  const slotted = page(`<section class="hero"><p>${TEN}</p></section><div data-i18n-gap-slot hidden></div><p>${SIX}</p>`);
  const { html } = build(zh, slotted, CHROME);
  assert.match(html, /<\/section><div class="i18n-gap wrap" role="note" data-nosnippet>.*?<\/div><p>/);
  assert.doesNotMatch(html, /data-i18n-gap-slot/);
  assert.match(html, /<main id="main-content"><h1>/);
  const off = page(`<p>${TEN}</p>`, ' data-i18n-gap="off"');
  assert.doesNotMatch(build(zh, off, CHROME).html, /i18n-gap wrap/);
  assert.equal(wantsGap(off, { total: 100, done: 0 }), false);
});

test('the Markdown twin links the English twin', () => {
  const note = gapNotice('es', { total: 100, done: 50 }, '/faq/');
  assert.match(gapLinkTo(`<main id="main-content">${note}<p><a href="/faq/" hreflang="en">x</a></p></main>`, '/faq.md'),
    /hreflang="en">Leer en inglés<\/a><\/p><\/div><p><a href="\/faq\/" hreflang="en">x/);
  assert.match(gapLinkTo(note, '/faq.md'), /<a href="\/faq\.md" hreflang="en">/);
});

test('the share rounds sensibly and never reads 0% or 100%', () => {
  const at = (done) => pendingShare({ total: 10000, done });
  assert.equal(at(10000), null);
  assert.equal(pendingShare({ total: 0, done: 0 }), null);
  assert.deepEqual(at(9990), { under: true, pct: 1 }); // 0.1%
  assert.deepEqual(at(9930), { under: false, pct: 1 }); // 0.7%
  assert.deepEqual(at(9300), { under: false, pct: 7 }); // 7%: whole percents under 10%
  assert.deepEqual(at(8800), { under: false, pct: 10 }); // 12%: the nearest 5% from 10% to 90%
  assert.deepEqual(at(6300), { under: false, pct: 35 }); // 37%
  assert.deepEqual(at(800), { under: false, pct: 92 }); // 92%: whole percents again
  assert.deepEqual(at(1), { under: false, pct: 99 }); // 99.99%
  assert.deepEqual(at(0), { under: false, pct: 99 });
  assert.match(gapNotice('es', { total: 10000, done: 9990 }, '/'), /menos del 1% del texto/);
  assert.match(gapNotice('zh', { total: 10000, done: 9990 }, '/'), /不到 1% 的内容/);
});

test('every locale has the note, with its placeholders', () => {
  for (const l of LOCALES) {
    const t = GAP_NOTICE[l.code];
    assert.ok(t, `${l.code}: no GAP_NOTICE entry`);
    assert.ok(t.text.includes('{share}') && t.about.includes('{pct}') && t.since.includes('{date}') && t.under && t.link && typeof t.sep === 'string', `${l.code}: GAP_NOTICE is incomplete`);
  }
});

// ---- The date, from git: a repository made for the test ----

const ENV = { ...process.env, GIT_AUTHOR_NAME: 'test', GIT_AUTHOR_EMAIL: 'test@example.invalid', GIT_COMMITTER_NAME: 'test', GIT_COMMITTER_EMAIL: 'test@example.invalid', GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' };
delete ENV.GIT_DIR;
delete ENV.GIT_WORK_TREE;
function repo(t) {
  const dir = mkdtempSync(path.join(tmpdir(), 'pq-gap-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const git = (...args) => execFileSync('git', args, { cwd: dir, env: ENV, stdio: ['ignore', 'pipe', 'pipe'] }).toString().trim();
  git('init', '-q', '-b', 'main');
  /** Commit files ({ path: text }) with a commit date (UTC). */
  const commit = (files, when, msg = 'c') => {
    for (const [f, text] of Object.entries(files)) {
      mkdirSync(path.dirname(path.join(dir, f)), { recursive: true });
      writeFileSync(path.join(dir, f), text);
    }
    git('add', '-A');
    execFileSync('git', ['commit', '-q', '-m', msg], { cwd: dir, env: { ...ENV, GIT_AUTHOR_DATE: when, GIT_COMMITTER_DATE: when } });
    return git('rev-parse', 'HEAD');
  };
  return { dir, git, commit };
}

test('driftSince: the first English change after the last sync of that locale', (t) => {
  const { dir, commit } = repo(t);
  commit({ 'src/a.astro': 'a', 'i18n/tm/zh.json': '{}', 'i18n/tm/es.json': '{}' }, '2026-12-01T10:00:00Z');
  commit({ 'src/a.astro': 'b' }, '2026-12-05T10:00:00Z');
  const sync = commit({ 'i18n/tm/zh.json': '{"a":"b"}' }, '2026-12-10T10:00:00Z');
  commit({ 'README.md': 'not English copy' }, '2026-12-11T10:00:00Z');
  const first = commit({ 'i18n/config.mjs': 'x' }, '2026-12-31T23:30:00-05:00'); // 1 January, UTC
  commit({ 'src/a.astro': 'c' }, '2027-01-02T10:00:00Z');
  assert.deepEqual(driftSince('zh', { cwd: dir }), { date: '2027-01-01', sha: first, sync });
  // es was last synced with the first commit: its drift began with the second.
  assert.equal(driftSince('es', { cwd: dir }).date, '2026-12-05');
});

test('driftSince: no sync, or nothing since it, gives no date', (t) => {
  const { dir, commit } = repo(t);
  commit({ 'src/a.astro': 'a' }, '2026-12-01T10:00:00Z');
  assert.deepEqual(driftSince('zh', { cwd: dir }), { reason: 'no commit changed i18n/tm/zh.json' });
  const sync = commit({ 'i18n/tm/zh.json': '{}' }, '2026-12-02T10:00:00Z');
  commit({ 'docs/x.md': 'x' }, '2026-12-03T10:00:00Z');
  assert.deepEqual(driftSince('zh', { cwd: dir }), { reason: `no English change since ${sync.slice(0, 7)}`, sync });
});

test('driftSince: a shallow clone that does not reach the sync, or no git, gives no date', (t) => {
  const { dir, commit } = repo(t);
  commit({ 'src/a.astro': 'a', 'i18n/tm/zh.json': '{}' }, '2026-12-01T10:00:00Z');
  commit({ 'i18n/tm/zh.json': '{"a":"b"}' }, '2026-12-03T10:00:00Z');
  commit({ 'src/a.astro': 'b' }, '2026-12-05T10:00:00Z');
  const clone = mkdtempSync(path.join(tmpdir(), 'pq-gap-shallow-'));
  t.after(() => rmSync(clone, { recursive: true, force: true }));
  const fetch = (...args) => execFileSync('git', args, { cwd: clone, env: ENV, stdio: 'ignore' });
  execFileSync('git', ['clone', '-q', '--depth', '1', `file://${dir}`, clone], { env: ENV, stdio: 'ignore' });
  assert.deepEqual(driftSince('zh', { cwd: clone }), { reason: 'no git history (shallow)' });
  // The sync is the oldest commit there: with no parent, it may only seem to change the memory.
  fetch('fetch', '-q', '--deepen', '1');
  assert.deepEqual(driftSince('zh', { cwd: clone }), { reason: 'no git history (shallow)' });
  // Deep enough to see the sync's parent: the date is known.
  fetch('fetch', '-q', '--deepen', '1');
  assert.equal(driftSince('zh', { cwd: clone }).date, '2026-12-05');
  const none = mkdtempSync(path.join(tmpdir(), 'pq-gap-none-'));
  t.after(() => rmSync(none, { recursive: true, force: true }));
  assert.deepEqual(driftSince('zh', { cwd: none }), { reason: 'no git history' });
});
