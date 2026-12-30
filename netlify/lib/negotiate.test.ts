// node --test netlify/lib/negotiate.test.ts (npm run test:edge)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LOCALE_CODES, prefersMarkdown, twinPath } from './negotiate.ts';
import { LOCALES } from '../../i18n/config.mjs';
import markdown from '../edge-functions/markdown.ts';

test('browsers get HTML', () => {
  assert.equal(prefersMarkdown('text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'), false);
  assert.equal(prefersMarkdown('*/*'), false);
  assert.equal(prefersMarkdown(null), false);
});

test('agents that ask for Markdown get it', () => {
  assert.equal(prefersMarkdown('text/markdown'), true);
  assert.equal(prefersMarkdown('text/markdown, text/html;q=0.9, */*;q=0.8'), true);
  assert.equal(prefersMarkdown('text/markdown;q=1, text/html;q=0.5'), true);
  assert.equal(prefersMarkdown('text/markdown, text/html'), true);
});

test('HTML wins when it is preferred or named first at the same quality', () => {
  assert.equal(prefersMarkdown('text/html, text/markdown;q=0.9'), false);
  assert.equal(prefersMarkdown('text/html, text/markdown'), false);
  assert.equal(prefersMarkdown('text/markdown;q=0, text/html'), false);
  assert.equal(prefersMarkdown('text/*;q=0.9, text/markdown;q=0.5'), false);
});

test('twin paths', () => {
  assert.equal(twinPath('/'), '/index.md');
  assert.equal(twinPath('/roadmap/'), '/roadmap.md');
  assert.equal(twinPath('/roadmap'), '/roadmap.md');
  assert.equal(twinPath('/for-you/index.html'), '/for-you.md');
  assert.equal(twinPath('/roadmap.md'), null);
  assert.equal(twinPath('/_astro/x.js'), null);
  assert.equal(twinPath('/a/b/'), null);
  assert.equal(twinPath('/briefs/eip8141/'), '/briefs/eip8141.md');
  assert.equal(twinPath('/briefs/eip8141'), '/briefs/eip8141.md');
});

test('translated pages have twins of their own', () => {
  assert.deepEqual([...LOCALE_CODES].sort(), LOCALES.map((l: { code: string }) => l.code).sort());
  assert.equal(twinPath('/es/'), '/es/index.md');
  assert.equal(twinPath('/es'), '/es/index.md');
  assert.equal(twinPath('/es/index.html'), '/es/index.md');
  assert.equal(twinPath('/zh/plan/'), '/zh/plan.md');
  assert.equal(twinPath('/es/briefs/eip8141/'), '/es/briefs/eip8141.md');
  assert.equal(twinPath('/es/plan.md'), null);
  assert.equal(twinPath('/fr/plan/'), null);
  assert.equal(twinPath('/es/a/b/'), null);
});

// The function itself, over a stand-in for the CDN that has the files named.
const files: Record<string, string> = { '/plan/': '<html lang="en">', '/plan.md': '# The plan', '/es/plan/': '<html lang="es">', '/es/plan.md': '# El plan', '/es/index.md': '# Inicio', '/es/only-html/': '<html lang="es">' };
const twinHeaders = { 'x-robots-tag': 'noindex', 'content-type': 'text/markdown' };
async function get(path: string, accept: string) {
  const serve = (p: string) => (files[p] ? new Response(files[p], { headers: p.endsWith('.md') ? twinHeaders : { 'content-type': 'text/html', vary: 'Accept' } }) : new Response('404', { status: 404, headers: { 'content-type': 'text/html' } }));
  const req = new Request(`https://pq.ethereum.org${path}`, { headers: { accept } });
  const res = (await markdown(req, { next: async (r) => serve(new URL((r ?? req).url).pathname) })) ?? serve(path);
  return { status: res.status, type: res.headers.get('content-type'), vary: res.headers.get('vary'), link: res.headers.get('link'), robots: res.headers.get('x-robots-tag'), body: await res.text() };
}
const BROWSER = 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8';

test('Markdown is served in the page\'s own language, indexable at the page\'s address, and names it as canonical', async () => {
  assert.deepEqual(await get('/es/plan/', 'text/markdown'), { status: 200, type: 'text/markdown; charset=utf-8', vary: 'Accept', link: '<https://pq.ethereum.org/es/plan/>; rel="canonical"', robots: null, body: '# El plan' });
  assert.equal((await get('/plan/', 'text/markdown')).link, '<https://pq.ethereum.org/plan/>; rel="canonical"');
  assert.equal((await get('/es/', 'text/markdown')).link, '<https://pq.ethereum.org/es/>; rel="canonical"');
});

test('a translated page with no twin stays HTML, never English Markdown; an unknown route stays a 404', async () => {
  assert.equal((await get('/es/only-html/', 'text/markdown')).body, '<html lang="es">');
  const missing = await get('/es/nothing/', 'text/markdown');
  assert.equal(missing.status, 404);
  assert.equal(missing.type, 'text/html');
});

test('each request is answered from its own Accept, whichever came first', async () => {
  for (const order of [[BROWSER, 'text/markdown'], ['text/markdown', BROWSER], ['text/html;q=0.4, text/markdown;q=0.6', 'text/html;q=0.6, text/markdown;q=0.4']]) {
    for (const accept of order) {
      const res = await get('/es/plan/', accept);
      assert.equal(res.body, prefersMarkdown(accept) ? '# El plan' : '<html lang="es">');
      assert.equal(res.vary, 'Accept');
    }
  }
});
