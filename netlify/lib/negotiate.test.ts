// node --test netlify/lib/negotiate.test.ts (npm run test:edge)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { prefersMarkdown, twinPath } from './negotiate.ts';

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
