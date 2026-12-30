// Whether a dated milestone (src/content/pqai/dates.json) is the same event as something already on the
// calendar that day, and so is left out. Two things on one day are not the same event: on 7 January
// 2027 the attester slashing pause starts at 06:27:35 UTC and ACDC #195 is at 14:00 UTC, and both show.
// A milestone is the same event as an item on its day when any of these holds:
// - it names the item (`event`, the id of an entry in events.json), for an event with no time or number;
// - both have a time, and it is the same moment;
// - it opens with the call's name and number ("All Core Devs Consensus (ACDC) #194 scheduled ...").
// A number later in the text is a mention, not the event.
// No imports, so `npm run test:calendar` can run it on its own.
export type DatedItem = { id: string; date: string; start: string; title: string };
export type DatedMilestone = { date: string; start?: string; text: string; event?: string };

const timed = (s?: string) => (s && s.length > 10 ? Date.parse(s) : undefined);
/** The "#194" of a call's title. */
const numberOf = (title: string) => title.match(/#(\d+)/)?.[1];
/** The "#194" a text opens with, after nothing but the call's name. */
const opening = (text: string) => text.match(/^(?:(?:[A-Z][\w-]*|\([A-Z]+\)|breakout|call)\s+){1,8}#(\d+)/)?.[1];

export function isSameEvent(m: DatedMilestone, item: DatedItem): boolean {
  if (m.event) return m.event === item.id;
  if (m.date !== item.date) return false;
  const a = timed(m.start), b = timed(item.start);
  if (a !== undefined && a === b) return true;
  const n = opening(m.text), k = numberOf(item.title);
  return !!n && !!k && Number(n) === Number(k);
}
