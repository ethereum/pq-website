// The calendar shows one event once, and two events on one day both (src/lib/same-event.ts).
// The rule is tested on its own, then in the built page and its Markdown twin (dist/, so build first).
// The built checks read src/content/pqai/, and cover the weeks the calendar holds when it is built
// (src/lib/calendar.ts), so they still pass once 7 January 2027 has left it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { callId, isSameEvent } from '../src/lib/same-event.ts';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const json = (n) => JSON.parse(read(`src/content/pqai/${n}.json`));
const decode = (s) => s.replace(/&(?:amp|#38);/g, '&').replace(/&(?:#39|apos);/g, "'").replace(/&(?:quot|#34);/g, '"');

const acdc195 = { id: 'event-20', date: '2027-01-07', title: 'ACDC #195' };
const pause = { date: '2027-01-07', text: 'EIP-8560 lists 7 January 2027 for the start of the attester slashing pause.' };

test('the slashing pause (06:27:35 UTC) and ACDC #195 (14:00 UTC) on 7 January are two events', () => {
  assert.equal(isSameEvent(pause, acdc195), false);
});
test('two independent events at the same time are two events', () => {
  const start = '2027-01-07T14:00:00Z';
  assert.equal(isSameEvent({ ...pause, start }, { ...acdc195, start }), false);
  assert.equal(isSameEvent({ date: '2027-01-07', text: 'ACDE #253 sets a date.', start }, { ...acdc195, start }), false);
});
test('one number in two series is two calls', () => {
  const day = '2027-01-05';
  assert.notEqual(callId(day, 'PQ-CL breakout #12'), callId(day, 'PQ-EL breakout #12'));
  assert.equal(isSameEvent({ date: day, text: 'PQ-EL breakout #12 agrees.' }, { id: 'x', date: day, title: 'PQ-CL breakout #12' }), false);
});
test('one call has one identity, however a source names it', () => {
  const day = '2027-01-07', same = (...names) => assert.equal(new Set(names.map((n) => callId(day, n))).size, 1, names.join(' / '));
  same('ACDC #195', 'All Core Devs: Consensus (ACDC) #195', 'AllCoreDevs - Consensus #195', 'All Core Devs Consensus (ACDC) #195');
  same('PQ-CL breakout #12', 'PQ-CL Breakout #12', 'PQ-CL #012', 'Post-quantum consensus breakout #12');
  same('PQTS breakout #19', 'Post Quantum Transaction Signatures #19', 'Post-Quantum Transaction Signatures (PQTS) breakout #19');
  same('Keystore breakout #1', 'Keystore Breakout #1');
  assert.notEqual(callId(day, 'ACDC #195'), callId('2027-01-08', 'ACDC #195'));
  assert.equal(callId(day, 'Post-quantum execution breakout'), undefined);
  assert.equal(callId(day, '#12'), undefined);
});
test('a text that opens with the call is that call; a later mention is not', () => {
  const m = { date: '2027-01-07' };
  assert.equal(isSameEvent({ ...m, text: 'ACDC #195 sets a date.' }, acdc195), true);
  assert.equal(isSameEvent({ ...m, text: 'All Core Devs Consensus (ACDC) #195 sets a date.' }, acdc195), true);
  assert.equal(isSameEvent({ ...m, text: 'ACDC #194 sets a date.' }, acdc195), false);
  assert.equal(isSameEvent({ ...m, text: 'A devnet agreed on ACDC #195 launches.' }, acdc195), false);
  assert.equal(isSameEvent({ ...m, text: 'Prysm ACDC #195 fixtures ship.' }, acdc195), false);
  assert.equal(isSameEvent({ date: '2027-01-08', text: 'ACDC #195 sets a date.' }, acdc195), false);
});
test('a milestone that names its event is that event only', () => {
  assert.equal(isSameEvent({ ...pause, event: 'event-20' }, acdc195), true);
  assert.equal(isSameEvent({ date: '2027-01-07', text: 'ACDC #195 sets a date.', event: 'event-19' }, acdc195), false);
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
test('no call shows twice in the page', () => {
  const ids = items.filter((i) => i.kind !== 'milestone').map((i) => callId(i.date, (i.html.match(/class="cal-name[^"]*"[^>]*>([\s\S]*?)<\/(?:h3|p)>/)?.[1] ?? '').replace(/<[^>]*>/g, '').trim())).filter(Boolean);
  assert.ok(ids.length > 0);
  assert.deepEqual(ids.filter((x, k) => ids.indexOf(x) !== k), []);
});
