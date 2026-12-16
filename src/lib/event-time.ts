// Time-based state for scheduled items: the home timeline, /events/, the /plan/ upcoming dates and
// the scheduled entries in the /updates/ record. Used at build time (the pages) and again in the
// browser on load (src/lib/event-time-client.ts), so a page stays right between builds.
//
// `start` is an ISO timestamp with a time zone ("2026-11-25T14:00:00Z") or a bare date ("2026-11-27").
// A bare date, exact or approximate ("About 27 Nov"), counts as passed only once its whole day has
// passed in UTC, and never becomes "Next" after that.
// Once an item has passed:
//   with an `outcome` (agenda, notes or recording): "Held", linking to it;
//   without one: "Time passed; outcome not yet confirmed", and it drops out of "Next".

export type Outcome = { label: string; url: string };
export type Timed = { start?: string; outcome?: Outcome };
export type TimeState = 'upcoming' | 'held' | 'passed';

export const PASSED_TEXT = 'Time passed; outcome not yet confirmed';
export const HELD_TEXT = 'Held';
export const NEXT_TEXT = 'Next';

const DAY = 86_400_000;
/** The moment an item counts as passed, in ms, or null when it has no start. */
export function passesAt(start?: string): number | null {
  if (!start) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(start)) return Date.parse(`${start}T00:00:00Z`) + DAY;
  const t = Date.parse(start);
  return Number.isNaN(t) ? null : t;
}

export function timeState(item: Timed, now: number): TimeState {
  const at = passesAt(item.start);
  if (at === null || now < at) return 'upcoming';
  return item.outcome ? 'held' : 'passed';
}

/** The label for an item's state column: Held or the passed text once it has passed; otherwise
 *  "Next" for the group's next item, else its own state ("Scheduled", "Due", ...). */
export function stateLabel(item: Timed, base: string, now: number, isNext: boolean): string {
  const s = timeState(item, now);
  if (s === 'held') return HELD_TEXT;
  if (s === 'passed') return PASSED_TEXT;
  return isNext ? NEXT_TEXT : base;
}

/** Index of the group's next item: the earliest one with a start that has not passed. -1 if none. */
export function nextIndex(items: Timed[], now: number): number {
  let best = -1, bestAt = Infinity;
  items.forEach((it, i) => {
    const at = passesAt(it.start);
    if (at === null || now >= at) return;
    const t = /^\d{4}-\d{2}-\d{2}$/.test(it.start!) ? at - DAY : at;
    if (t < bestAt) { best = i; bestAt = t; }
  });
  return best;
}

/** Data attributes for the browser to recompute the state (see event-time-client.ts). */
export const timeAttrs = (item: Timed, base: string) => ({
  'data-when-start': item.start,
  // data-t-*: copy, translated with the page (src/lib/ui-text.ts).
  'data-t-when-base': base,
  'data-when-outcome': item.outcome?.url,
  'data-t-when-outcome-label': item.outcome?.label,
});
