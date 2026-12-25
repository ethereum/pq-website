// node --test scripts/newsletter/render.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { render, type Entry, type Issue } from './render.ts';

const entry = (id: string, date: string): Entry => ({ id, category: 'research', kind: 'Research', future: false, date, when: date, title: `Entry ${id}`, text: 'Text.', url: `https://pq.ethereum.org/updates/#${id}`, sources: [] });
const step = { when: 'Q1 2027', label: 'Step' };
const issue = (more: Partial<Issue>): Issue => ({
  date: '2026-12-25',
  entries: [entry('rec-2', '2026-12-22'), entry('rec-1', '2026-12-17')],
  progress: { url: 'https://pq.ethereum.org/roadmap/', done: step, next: step, ahead: [], target: step },
  updatesUrl: 'https://pq.ethereum.org/updates/',
  ...more,
});

test('the intro counts from the last issue, even with an entry dated before it', () => {
  const r = render(issue({ since: '2026-12-18' }));
  assert.match(r.text, /2 updates on post-quantum and AI-era Ethereum since the last issue on 18 Dec 2026\./);
  assert.doesNotMatch(r.text, /since 17 Dec/);
});

test('the first issue counts from its oldest entry', () => {
  assert.match(render(issue({})).text, /2 updates on post-quantum and AI-era Ethereum since 17 Dec 2026\./);
});
