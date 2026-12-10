// The calls and events as /events/ lists them, in one place, so the page, its Markdown twin
// (/events.md), its structured data, /api/events.json and /events.ics agree:
// - upcoming: the calls read from ethereum/pm's agenda issues (src/lib/call-rows.ts), or, when those
//   can't be read, the events set by hand (src/content/pqai/events.json) that are still to come;
// - past: the events set by hand that are over, and every post-quantum call held, from Forkcast,
//   newest first. A call set by hand that Forkcast also has ("PQTS breakout #19") is listed once, as
//   Forkcast's.
import { ordered, BUILD_NOW, type PqEvent } from './pqai';
import { timeState } from './event-time';
import { upcomingCallRows, heldCallRows, type CallRow } from './call-rows';

export type EventRow = {
  /** Stable: the hand-set event's id, or one made from the call's name. */
  id: string;
  /** YYYY-MM-DD, for sorting; '' when the event has no day. */
  date: string;
  data: CallRow['data'] & Partial<Pick<PqEvent['data'], 'ref' | 'outcome'>>;
};

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const dateOf = (d: PqEvent['data']) => {
  if (d.start) return d.start.slice(0, 10);
  const m = d.when.match(/(\d{1,2})(?:[–-]\d{1,2})? ([A-Z][a-z]{2}) (\d{4})/);
  return m ? `${m[3]}-${String(MONTHS.indexOf(m[2]) + 1).padStart(2, '0')}-${m[1].padStart(2, '0')}` : '';
};
const keyOf = (title: string) => {
  const m = title.match(/^([A-Za-z-]+) breakout #(\d+)/i);
  return m ? `${m[1].replace(/-/g, '').toLowerCase()}-${Number(m[2])}` : '';
};
const gone = (e: PqEvent) => e.data.state === 'Held' || timeState(e.data, BUILD_NOW) !== 'upcoming';
const own = (e: PqEvent): EventRow => ({ id: e.id, date: dateOf(e.data), data: e.data });

/** The calls still to come, soonest first, none more than `days` ahead (the page shows a month). */
export async function upcomingEvents(days = 31): Promise<EventRow[]> {
  const calls = await upcomingCallRows({ days });
  if (calls.length) return calls.map((c) => ({ id: slug(c.data.title), date: c.data.start?.slice(0, 10) ?? '', data: c.data }));
  return (await ordered('events')).filter((e) => !gone(e)).map(own);
}

/** The events and post-quantum calls already held, newest first. */
export async function pastEvents(): Promise<EventRow[]> {
  const held = await heldCallRows(Infinity);
  const heldKeys = new Set(held.map((h) => h.key));
  const mine = (await ordered('events')).filter(gone).filter((e) => !heldKeys.has(keyOf(e.data.title))).map(own);
  return [...mine, ...held.map((h) => ({ id: h.key, date: h.date, data: h.data }))].sort((a, b) => b.date.localeCompare(a.date));
}
