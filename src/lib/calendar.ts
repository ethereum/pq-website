// What /calendar/ shows, built once: every dated call, event and milestone as one list, and the
// weeks that hold them.
// - Calls and events: the events set by hand (src/content/pqai/events.json), the calls still to come
//   from ethereum/pm's agenda issues and the post-quantum calls held, from Forkcast
//   (src/lib/call-rows.ts). A call that two sources have (the same day, the same "#number") is one
//   item: the hand-set entry's words, with the other source's time and links.
// - Milestones: the dated entries of src/content/pqai/dates.json on a day with no call or event. A
//   day that has its call already says what happened there.
// - Goals: the forks' target periods, read from the plan's diagram (PATH_COLUMNS in
//   src/data/pq-path.ts), each pinned to the last weekday of its period ("Q1 2027" is on 31 March).
//   The day is only where the sheet has room for it: a goal is always shown by its period, with its
//   activation date open, and never as that day (the panel and /calendar.md say so too). A fork
//   with a range of periods, its date open (Izar, "Q1/Q2 2027"), has none.
// - Holidays: the few days marked the world over (HOLIDAYS). They belong to the day, not to its
//   items: a day's count, and the next event, leave them out.
// Any other item with no day ("Weekly", "H1 2027") is left out: a calendar has nowhere to put it.
import { ordered, BUILD_NOW, isoFromWhen } from './pqai';
import { PATH_COLUMNS } from '../data/pq-path';
import { upcomingCallRows, heldCallRows } from './call-rows';

export type CalKind = 'consensus' | 'execution' | 'testing' | 'signatures' | 'interop' | 'community' | 'milestone' | 'goal';
export type CalItem = {
  id: string;
  /** YYYY-MM-DD (UTC). */
  date: string;
  /** "14:00", UTC, when the item has a time. */
  time?: string;
  /** ISO timestamp or bare date, as the sources give it. */
  start: string;
  title: string;
  text: string;
  /** Where the title links: the call's Forkcast page, or its agenda or announcement. */
  href?: string;
  kind: CalKind;
  /** The call series' short name ("ACDE", "PQ-CL"): the block's mark. */
  code?: string;
  /** A milestone's claim type ("decision", "target"): its mark. */
  claim?: string;
  /** What `href` is, when that is known: a call still to come links to its agenda. */
  hrefIs?: 'agenda';
  /** The agenda, when the title links to Forkcast. */
  agenda?: string;
  forkcast?: string;
  /** A brief to open. */
  ref?: string;
  /** A goal's period, as the plan's diagram gives it ("Q1 2027"). */
  when?: string;
  /** Whose estimate that period is ("EF preference"). */
  whose?: string;
};
/** A day marked the world over; `art` names its drawing (src/lib/cal-art.ts). */
export type CalHoliday = { id: string; name: string; art?: 'tree' | 'fireworks' };
export type CalDay = { date: string; dow: number; day: number; month: string; items: CalItem[]; holiday?: CalHoliday };
export type CalWeek = { start: string; label: string; days: CalDay[] };

const DAY = 86_400_000;
const ymd = (t: number) => new Date(t).toISOString().slice(0, 10);
const utc = (d: string) => Date.parse(`${d}T00:00:00Z`);
/** The Monday of the week a day is in. */
export const monday = (d: string) => { const t = utc(d); return ymd(t - ((new Date(t).getUTCDay() + 6) % 7) * DAY); };

const kindOf = (title: string): CalKind =>
  /testing|\bACDT\b|devnet/i.test(title) ? 'testing'
  : /signature|\bPQTS\b/i.test(title) ? 'signatures'
  : /interop|\bPQI\b/i.test(title) ? 'interop'
  : /consensus|\bACDC\b|PQ-?CL/i.test(title) ? 'consensus'
  : /execution|\bACDE\b|frame|PQ-?EL/i.test(title) ? 'execution'
  : 'community';

/** A call's series, by its short name: the acronym its name gives in brackets, or the one the
 *  series is known by. None for a one-off event. */
const codeOf = (title: string) =>
  title.match(/\(([A-Z]{3,5})\)/)?.[1]
  ?? title.match(/^ACD[CET]\b/)?.[0]
  ?? (/PQ-?CL|consensus breakout/i.test(title) ? 'PQ-CL'
    : /PQ-?EL/i.test(title) ? 'PQ-EL'
    : /PQTS|transaction signatures/i.test(title) ? 'PQTS'
    : /\bPQI\b|interop/i.test(title) ? 'PQI'
    : /^frame/i.test(title) ? 'FRAME'
    : /^PQAI\b/.test(title) ? 'PQAI'
    : undefined);

/** The same call from two sources: the same day and the same "#number". */
const callKey = (date: string, title: string) => { const n = title.match(/#(\d+)/)?.[1]; return n ? `${date}#${Number(n)}` : ''; };
const timeOf = (start?: string) => (start && start.length > 10 ? new Date(start).toISOString().slice(11, 16) : undefined);

/** The days marked, by month and day. Boxing Day is left out: it is not kept everywhere. */
const HOLIDAYS: Record<string, CalHoliday> = {
  '12-24': { id: 'christmas-eve', name: 'Christmas Eve' },
  '12-25': { id: 'christmas-day', name: 'Christmas Day', art: 'tree' },
  '12-31': { id: 'new-years-eve', name: "New Year's Eve", art: 'fireworks' },
  '01-01': { id: 'new-years-day', name: "New Year's Day" },
};

/** The last weekday of a period the plan names: "Q1 2027" or "Apr 2027". */
function periodEnd(when: string): string | null {
  const qm = when.match(/^Q([1-4]) (\d{4})$/), mm = when.match(/^(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]* (\d{4})$/);
  const year = Number(qm?.[2] ?? mm?.[2]), month = qm ? Number(qm[1]) * 3 : mm ? 'JanFebMarAprMayJunJulAugSepOctNovDec'.indexOf(mm[1]) / 3 + 1 : 0;
  if (!month) return null;
  let t = Date.UTC(year, month, 0);
  while ([0, 6].includes(new Date(t).getUTCDay())) t -= DAY;
  return ymd(t);
}
/** Whose estimate a fork's period is: the EF favors Hegotá in Q1 2027 (PQAI #2). */
const WHOSE: Record<string, string> = { h: 'EF preference' };
/** Under every goal: what the period is, and is not. */
const GOAL_TEXT = 'Activation date open.';
/** The forks' targets: the forks the plan gives a period. One with a range of periods is left out. */
function goals(): CalItem[] {
  const out: CalItem[] = [];
  for (const c of PATH_COLUMNS) {
    if (c.id !== 'h' && c.id !== 'i') continue;
    const date = periodEnd(c.when);
    if (date) out.push({ id: `goal-${c.id}-${date}`, date, start: date, title: c.fork, text: GOAL_TEXT, href: '/plan/', kind: 'goal', when: c.when, whose: WHOSE[c.id] ?? 'Target' });
  }
  return out;
}

let built: Promise<CalItem[]> | undefined;
/** Every dated item, oldest first; within a day, by time. */
export const calendarItems = () => (built ??= build());

async function build(): Promise<CalItem[]> {
  const items: CalItem[] = [];
  const byKey = new Map<string, CalItem>();
  const add = (it: CalItem) => { items.push(it); const k = callKey(it.date, it.title); if (k) byKey.set(k, it); };

  for (const e of await ordered('events')) {
    const d = e.data;
    const date = d.start?.slice(0, 10) ?? isoFromWhen(d.when);
    if (!date) continue;
    add({ id: e.id, date, time: timeOf(d.start), start: d.start ?? date, title: d.title, text: d.text, href: d.forkcast ?? d.outcome?.url ?? d.url, kind: kindOf(d.title), code: codeOf(d.title), agenda: d.forkcast ? d.url : undefined, forkcast: d.forkcast, ref: d.ref });
  }
  for (const c of await upcomingCallRows({ days: 70 })) {
    const d = c.data;
    if (!d.start) continue;
    const date = d.start.slice(0, 10);
    const had = byKey.get(callKey(date, d.title));
    if (had) { had.time ??= timeOf(d.start); if (had.time) had.start = d.start; had.agenda ??= had.href === d.url ? undefined : d.url; continue; }
    add({ id: `call-${date}-${d.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`, date, time: timeOf(d.start), start: d.start, title: d.title, text: '', href: d.url, hrefIs: 'agenda', kind: kindOf(d.title), code: codeOf(d.title) });
  }
  for (const h of await heldCallRows(Infinity)) {
    const had = byKey.get(callKey(h.date, h.data.title));
    if (had) { if (!had.forkcast) { had.forkcast = h.data.url; if (had.href !== h.data.url) { had.agenda ??= had.href; had.href = h.data.url; } } continue; }
    add({ id: `held-${h.key}`, date: h.date, start: h.date, title: h.data.title, text: '', href: h.data.url, kind: kindOf(h.data.title), code: codeOf(h.data.title), forkcast: h.data.url });
  }
  const taken = new Set(items.map((i) => i.date));
  for (const m of await ordered('dates')) {
    const d = m.data;
    const date = d.start?.slice(0, 10) ?? isoFromWhen(d.when);
    if (!date || taken.has(date)) continue;
    items.push({ id: m.id, date, time: timeOf(d.start), start: d.start ?? date, title: d.text, text: '', kind: 'milestone', claim: d.claim, ref: d.ref });
  }
  items.push(...goals());
  return items.sort((a, b) => a.date.localeCompare(b.date) || (a.time ?? '99').localeCompare(b.time ?? '99'));
}

const fmt = (t: number, o: Intl.DateTimeFormatOptions) => new Date(t).toLocaleDateString('en-GB', { timeZone: 'UTC', ...o });

/** How far back the calendar goes: the calls held before then are on /events/. */
const WEEKS_BACK = 12;

/** The weeks the calendar holds, Monday first: from the first item's week, or WEEKS_BACK weeks before
 *  the build if that is later, to the later of the last item's month and two months past the build,
 *  so there is always a month ahead to turn to. */
export async function calendarWeeks(now = BUILD_NOW): Promise<CalWeek[]> {
  const items = await calendarItems();
  const today = ymd(now);
  const first = Math.max(utc(monday(items[0]?.date ?? today)), utc(monday(today)) - WEEKS_BACK * 7 * DAY);
  const ahead = new Date(now); ahead.setUTCMonth(ahead.getUTCMonth() + 2, 0);
  const lastItem = new Date(utc(items.at(-1)?.date ?? today)); lastItem.setUTCMonth(lastItem.getUTCMonth() + 1, 0);
  const last = utc(monday(ymd(Math.max(ahead.getTime(), lastItem.getTime()))));
  const byDay = new Map<string, CalItem[]>();
  for (const i of items) byDay.set(i.date, [...(byDay.get(i.date) ?? []), i]);
  const weeks: CalWeek[] = [];
  for (let w = first; w <= last; w += 7 * DAY) {
    const days = Array.from({ length: 7 }, (_, i) => {
      const t = w + i * DAY, date = ymd(t);
      return { date, dow: i, day: new Date(t).getUTCDate(), month: fmt(t, { month: 'short' }), items: byDay.get(date) ?? [], holiday: HOLIDAYS[date.slice(5)] };
    });
    const end = w + 6 * DAY;
    const sameMonth = new Date(w).getUTCMonth() === new Date(end).getUTCMonth();
    weeks.push({ start: ymd(w), label: `${fmt(w, sameMonth ? { day: 'numeric' } : { day: 'numeric', month: 'short' })}–${fmt(end, { day: 'numeric', month: 'short', year: 'numeric' })}`, days });
  }
  return weeks;
}
