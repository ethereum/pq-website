import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseDayFirst, isPast, staleItems, staleDevnets, stalePhrases, htmlText } from './check-dates.mjs';

const TODAY = '2026-12-13';

test('parseDayFirst reads day-first dates, with and without a year', () => {
  assert.equal(parseDayFirst('17 Dec 2026', TODAY), '2026-12-17');
  assert.equal(parseDayFirst('on 11 December', TODAY), '2026-12-11');
  assert.equal(parseDayFirst('About 27 Nov', TODAY), '2026-11-27');
  assert.equal(parseDayFirst('Weekly', TODAY), null);
  assert.equal(parseDayFirst('H1 2027', TODAY), null);
});

test('parseDayFirst puts a yearless date within six months of today', () => {
  assert.equal(parseDayFirst('5 January', TODAY), '2027-01-05');
  assert.equal(parseDayFirst('5 January', '2027-12-20'), '2028-01-05');
  assert.equal(parseDayFirst('20 December', '2027-01-03'), '2026-12-20');
});

test('isPast counts a day as passed only once it is over (UTC)', () => {
  assert.equal(isPast('2026-12-12', TODAY), true);
  assert.equal(isPast('2026-12-13', TODAY), false);
  assert.equal(isPast('2026-12-12T23:00:00Z', TODAY), true);
  assert.equal(isPast('2026-12-13T09:00:00Z', TODAY), false);
  assert.equal(isPast('not a date', TODAY), false);
});

test('staleItems flags open states with a past date only', () => {
  const items = [
    { id: 'a', state: 'Scheduled', when: '11 Dec 2026' },
    { id: 'b', state: 'Scheduled', when: '17 Dec 2026', start: '2026-12-17T14:00:00Z' },
    { id: 'c', state: 'Done', when: '1 Dec 2026' },
    { id: 'd', state: 'Recurring', when: 'Tue, Fri' },
    { id: 'e', state: 'Scheduled', when: '15 Dec 2026', start: '2026-12-10T14:00:00Z', outcome: { label: 'Notes', url: 'https://x' } },
  ];
  assert.deepEqual(staleItems(items, TODAY), [
    { id: 'a', date: '2026-12-11', state: 'Scheduled', outcome: false },
    { id: 'e', date: '2026-12-10', state: 'Scheduled', outcome: true },
  ]);
});

test('staleDevnets flags Upcoming rows whose launch date has passed', () => {
  const src = `
  { name: 'x-1', layer: 'Both', status: 'Upcoming', launched: '11 Dec 2026', tests: 'a', href: 'h', source: 's' },
  { name: 'x-2', layer: 'Both', status: 'Upcoming', launched: 'Not yet', tests: 'a', href: 'h', source: 's' },
  { name: 'x-3', layer: 'Both', status: 'Live', launched: '1 Dec 2026', tests: 'a', href: 'h', source: 's' },`;
  assert.deepEqual(staleDevnets(src, TODAY), [{ id: 'x-1', date: '2026-12-11', state: 'Upcoming' }]);
});

test('stalePhrases finds expectations about past dates', () => {
  const text = 'hegota-devnet-0 is due to launch on 11 December. ACDE #251 is due on 17 December. Positions are due about 27 November.';
  const found = stalePhrases(text, TODAY).map((f) => [f.phrase, f.date]);
  assert.deepEqual(found, [['is due', '2026-12-11'], ['are due', '2026-11-27']]);
});

test('htmlText drops scripts and tags', () => {
  assert.equal(htmlText('<p>A <b>b</b></p><script>is due on 1 Dec</script>').trim(), 'A b');
});

test('htmlText decodes entities once', () => {
  assert.equal(htmlText('<p>A&nbsp;&amp;&#39;s &amp;#39;</p>').trim(), "A &'s &#39;");
});
