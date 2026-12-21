// node --test scripts/newsletter/clicks.test.ts (npm run test:newsletter)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { report, format, type Visit } from './clicks.ts';

const click = (entry: string, timestamp: number, issue = '2026-12-18') =>
  ({ type: 'event', eventCategory: 'email', eventAction: issue, eventName: entry, timestamp });
const visit = (visitorId: string, ...actionDetails: ReturnType<typeof click>[]): Visit => ({ visitorId, actionDetails });

test('readers are visitors; a scanner opening every link within seconds is left out', () => {
  const scanner = Array.from({ length: 25 }, (_, i) => visit('scanner', click(`rec-${i}`, 1000 + Math.floor(i / 10))));
  const r = report([
    ...scanner,
    visit('a', click('rec-53', 500)),
    visit('b', click('rec-53', 600), click('rec-54', 900)),
    visit('b', click('rec-53', 5000)),
  ], '2026-12-18');
  assert.equal(r.readers, 2);
  assert.equal(r.clicks, 4);
  assert.equal(r.returning, 1);
  assert.deepEqual(r.automated, { visitors: 1, clicks: 25 });
  assert.deepEqual(r.entries, [['rec-53', 2], ['rec-54', 1]], 'readers per entry, not clicks');
});

test('a reader opening a few links quickly is still a reader', () => {
  const r = report([visit('a', click('rec-1', 0), click('rec-2', 2), click('rec-3', 4), click('rec-4', 6))], '2026-12-18');
  assert.equal(r.readers, 1);
  assert.equal(r.automated.visitors, 0);
  const slow = report([visit('a', ...Array.from({ length: 8 }, (_, i) => click(`rec-${i}`, i * 3)))], '2026-12-18');
  assert.equal(slow.readers, 1, 'eight links, three seconds apart');
});

test('only the issue\'s email clicks count', () => {
  const r = report([visit('a', click('rec-1', 0, '2026-12-25'), { type: 'action', timestamp: 1 } as never, { ...click('x', 2), eventCategory: 'newsletter' })], '2026-12-18');
  assert.equal(r.readers, 0);
  assert.equal(r.clicks, 0);
});

test('the summary names entries by title where known', () => {
  const r = report([visit('a', click('rec-53', 0)), visit('s', ...Array.from({ length: 5 }, (_, i) => click(`rec-${i}`, i)))], '2026-12-18');
  assert.equal(format(r, '2026-12-25', new Map([['rec-53', 'Some news']])), [
    'Clicks from the 2026-12-18 issue (to 2026-12-25): 1 reader, 1 click. Left out: 1 automated visitor (opening 5 or more links within 10 seconds), 5 clicks.',
    '',
    '- 1 reader: Some news',
  ].join('\n'));
  assert.equal(format(report([], '2026-12-18'), '2026-12-25'), 'Clicks from the 2026-12-18 issue (to 2026-12-25): 0 readers, 0 clicks.');
});
