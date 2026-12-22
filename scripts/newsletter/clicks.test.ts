// node --test scripts/newsletter/clicks.test.ts (npm run test:newsletter)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { report, format, issuesIn, today, type Visit } from './clicks.ts';

const click = (entry: string, timestamp: number, issue = '2026-12-18') =>
  ({ type: 'event', eventCategory: 'email', eventAction: issue, eventName: entry, timestamp });
let n = 0;
const visit = (visitorId: string, ...actionDetails: ReturnType<typeof click>[]): Visit => ({ idVisit: ++n, visitorId, serverDate: '2026-12-20', actionDetails });

test('readers are visitors; a scanner opening every entry within seconds is left out', () => {
  const scanner = Array.from({ length: 25 }, (_, i) => visit('scanner', click(`rec-${i}`, 1000 + Math.floor(i / 10))));
  const r = report([
    ...scanner,
    visit('a', click('rec-53', 500)),
    visit('b', click('rec-53', 600), click('rec-54', 900)),
    visit('c', click('rec-53', 700), click('rec-53', 5000)),
  ], '2026-12-18');
  assert.equal(r.readers, 3);
  assert.equal(r.clicks, 5);
  assert.equal(r.several, 1, 'opening the same entry twice is not several entries');
  assert.deepEqual(r.automated, { visitors: 1, clicks: 25 });
  assert.deepEqual(r.entries, [['rec-53', 3], ['rec-54', 1]], 'readers per entry, not clicks');
});

test('a reader opening entries in background tabs, about one a second, is still a reader', () => {
  const tabs = report([visit('a', ...Array.from({ length: 8 }, (_, i) => click(`rec-${i}`, i)))], '2026-12-18');
  assert.equal(tabs.readers, 1);
  assert.equal(tabs.automated.visitors, 0);
  const same = report([visit('a', ...Array.from({ length: 6 }, (_, i) => click('rec-1', i / 2)))], '2026-12-18');
  assert.equal(same.readers, 1, 'one entry, opened again and again');
  const fast = report([visit('s', ...Array.from({ length: 5 }, (_, i) => click(`rec-${i}`, i * 0.5)))], '2026-12-18');
  assert.equal(fast.automated.visitors, 1, 'five entries within three seconds');
});

test('only the issue\'s own clicks count: not the test copy, another issue, other events, a visit listed twice, or a day past the window', () => {
  const twice = visit('a', click('rec-1', 0));
  const r = report([
    twice, twice,
    visit('t', click('rec-1', 0, '2026-12-18-test')),
    visit('o', click('rec-1', 0, '2026-12-25')),
    visit('e', { ...click('x', 2), eventCategory: 'newsletter' }),
    { ...visit('late', click('rec-2', 0)), serverDate: '2027-01-01' },
  ], '2026-12-18', '2026-12-31');
  assert.equal(r.readers, 1);
  assert.equal(r.clicks, 1);
  assert.deepEqual(issuesIn([visit('x', click('a', 0, '2026-12-18-test'), click('b', 0, '2026-12-25'), click('c', 0))]), ['2026-12-25', '2026-12-18']);
});

test('the summary names entries by title and says whether the numbers are final', () => {
  const r = report([visit('a', click('rec-53', 0)), visit('s', ...Array.from({ length: 5 }, (_, i) => click(`rec-${i}`, i / 2)))], '2026-12-18');
  assert.equal(format(r, '2026-12-31', true, new Map([['rec-53', 'Some news']])), [
    '**2026-12-18 issue** (final, to 2026-12-31): 1 reader, 1 click. Left out: 1 automated visitor (5 or more entries within 3 seconds), 5 clicks.',
    '',
    '- 1 reader: Some news',
  ].join('\n'));
  assert.equal(format(report([], '2026-12-18'), '2026-12-21', false), '**2026-12-18 issue** (so far, to 2026-12-21): 0 readers, 0 clicks.');
});

test('today is the site\'s date (Zurich), not UTC\'s', () => {
  assert.equal(today(new Date('2026-12-20T23:30:00Z')), '2026-12-21');
  assert.equal(today(new Date('2026-12-20T22:30:00Z')), '2026-12-20');
});
