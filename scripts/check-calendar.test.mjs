// The calendar shows one event once, and two events on one day both (src/lib/same-event.ts).
// The rule is tested on its own, then in the built page and its Markdown twin (dist/, so build first).
// The built checks read src/content/pqai/, and cover the weeks the calendar holds when it is built
// (src/lib/calendar.ts), so they still pass once 7 January 2027 has left it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isSameEvent } from '../src/lib/same-event.ts';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const json = (n) => JSON.parse(read(`src/content/pqai/${n}.json`));
const decode = (s) => s.replace(/&(?:amp|#38);/g, '&').replace(/&(?:#39|apos);/g, "'").replace(/&(?:quot|#34);/g, '"');

const acdc195 = { id: 'event-20', date: '2027-01-07', start: '2027-01-07T14:00:00Z', title: 'ACDC #195' };
const pause = { date: '2027-01-07', start: '2027-01-07T06:27:35Z', text: 'The attester slashing pause starts.' };

test('two events on one day are two events', () => {
  assert.equal(isSameEvent(pause, acdc195), false);
  assert.equal(isSameEvent({ ...pause, start: undefined }, acdc195), false);
});
test('the same moment is the same event', () => {
  assert.equal(isSameEvent({ ...pause, start: '2027-01-07T15:00:00+01:00' }, acdc195), true);
});
test('a text that opens with the call is that call; a later mention is not', () => {
  const m = { date: '2027-01-07' };
  assert.equal(isSameEvent({ ...m, text: 'ACDC #195 sets a date.' }, acdc195), true);
  assert.equal(isSameEvent({ ...m, text: 'All Core Devs Consensus (ACDC) #195 sets a date.' }, acdc195), true);
  assert.equal(isSameEvent({ ...m, text: 'ACDC #194 sets a date.' }, acdc195), false);
  assert.equal(isSameEvent({ ...m, text: 'A devnet agreed on ACDC #195 launches.' }, acdc195), false);
  assert.equal(isSameEvent({ date: '2027-01-08', text: 'ACDC #195 sets a date.' }, acdc195), false);
});
test('a milestone that names its event is that event only', () => {
  assert.equal(isSameEvent({ ...pause, event: 'event-20' }, acdc195), true);
  assert.equal(isSameEvent({ ...pause, event: 'event-19', start: acdc195.start }, acdc195), false);
});

// The built calendar.
const html = read('dist/calendar/index.html');
const md = read('dist/calendar.md');
const weeks = [...html.matchAll(/data-week="(\d{4}-\d\d-\d\d)"/g)].map((m) => m[1]).sort();
const end = new Date(Date.parse(weeks.at(-1)) + 6 * 864e5).toISOString().slice(0, 10);
const events = json('events').filter((e) => e.start), dates = json('dates').filter((d) => d.start);
const shown = (x) => x.start.slice(0, 10) >= weeks[0] && x.start.slice(0, 10) <= end;
// Each item on the page: its day, whether it is a milestone, and its words. A call's own text can use
// a milestone's words, so only milestones are counted: on the page by kind, in the Markdown as a title.
const items = [...html.matchAll(/<li class="cal-item" data-kind="([^"]+)" data-date="([^"]+)"[^>]*>([\s\S]*?)<\/li>/g)].map((m) => ({ kind: m[1], date: m[2], html: decode(m[3]) }));

test('every dated milestone shows once in the page and once in the Markdown, unless it is a call that day', () => {
  assert.ok(items.length > 0, 'no items in dist/calendar/index.html');
  let seen = 0;
  for (const d of dates.filter(shown)) {
    const date = d.start.slice(0, 10);
    const want = events.some((e) => isSameEvent({ ...d, date }, { ...e, date: e.start.slice(0, 10) })) ? 0 : 1;
    seen += want;
    assert.equal(items.filter((i) => i.kind === 'milestone' && i.date === date && i.html.includes(d.text)).length, want, `${d.id} in the page`);
    assert.equal(md.split('\n').filter((l) => /^- /.test(l) && l.endsWith(`: ${d.text}`)).length, want, `${d.id} in calendar.md`);
  }
  if (dates.some((d) => shown(d) && d.id === 'date-30')) assert.ok(seen > 0);
});
test('7 January 2027 has the slashing pause at 06:27 and ACDC #195 at 14:00', { skip: !(weeks[0] <= '2027-01-07' && end >= '2027-01-07') }, () => {
  const day = items.filter((i) => i.date === '2027-01-07');
  // The moment, not how it is written: a build that reads ethereum/pm has "14:00:00.000Z" for "14:00:00Z".
  const at = (i, t) => Date.parse(i.html.match(/<time datetime="([^"]+)"/)?.[1] ?? '') === Date.parse(t);
  assert.ok(day.some((i) => at(i, '2027-01-07T06:27:35Z') && i.html.includes('attester slashing pause')), 'the pause, in the page');
  assert.ok(day.some((i) => at(i, '2027-01-07T14:00:00Z') && i.html.includes('ACDC #195')), 'the call, in the page');
  assert.match(md, /^- 7 Jan(?:uary)? 2027, 06:27 UTC: .*attester slashing pause/m);
  assert.match(md, /^- 7 Jan(?:uary)? 2027, 14:00 UTC: .*ACDC #195/m);
});
