// Whether two records are the same event, for the calendar (src/lib/calendar.ts). Two things on one day,
// even at one moment, are not the same event unless their identity says so:
// - a milestone (src/content/pqai/dates.json) names its event: `event`, the id of an entry in
//   events.json. This decides on its own;
// - or both are the same call: the same day, the same series and the same number. A series has one
//   identity however its name is written ("ACDC", "All Core Devs: Consensus (ACDC)").
// A time alone, or a number alone, is no proof: PQ-CL #12 and PQ-EL #12 can be on one day. Where the
// identity is not clear, the two stay apart and both show.
// No imports, so `npm run test:calendar` can run it on its own.
export type DatedItem = { id: string; date: string; title: string };
export type DatedMilestone = { date: string; text: string; event?: string };

/** The names each series goes by in events.json, ethereum/pm's issues and Forkcast's index, as `squash`
 *  leaves them. A series not listed is known by its own name. */
const SERIES: Record<string, string[]> = {
  acdc: ['acdc', 'allcoredevsconsensus', 'allcoredevsconsensusacdc'],
  acde: ['acde', 'allcoredevsexecution', 'allcoredevsexecutionacde'],
  acdt: ['acdt', 'allcoredevstesting', 'allcoredevstestingacdt'],
  pqcl: ['pqcl', 'postquantumconsensus', 'postquantumconsensuspqcl', 'postquantumconsensuslayer', 'postquantumconsensuslayerpqcl'],
  pqel: ['pqel', 'postquantumexecution', 'postquantumexecutionpqel', 'postquantumexecutionlayer', 'postquantumexecutionlayerpqel'],
  pqts: ['pqts', 'postquantumtransactionsignatures', 'postquantumtransactionsignaturespqts'],
  pqi: ['pqi', 'pqinterop', 'postquantuminterop', 'postquantuminteroppqi'],
  frames: ['frame', 'frames', 'frametransaction', 'frametransactions'],
};
/** A name down to its letters and digits, without the words for a call. */
const squash = (name: string) => name.toLowerCase().replace(/\b(?:the|breakouts?|calls?|meeting)\b/g, '').replace(/[^a-z0-9]/g, '');
const seriesOf = (name: string) => { const s = squash(name); return Object.keys(SERIES).find((k) => SERIES[k].includes(s)) ?? s; };

/** A call's identity, "2027-01-07 acdc #195", or none for a title with no series and number. */
export function callId(date: string, title: string): string | undefined {
  const m = title.match(/^([^#]*)#(\d+)/), series = m && seriesOf(m[1]);
  return series ? `${date} ${series} #${Number(m![2])}` : undefined;
}

/** The call a text opens with ("All Core Devs Consensus (ACDC) #194 scheduled ..."), after nothing but
 *  the call's name. A call named later in the text is a mention, not the event. */
const opening = (text: string) => text.match(/^(?:(?:[A-Z][\w-]*|\([A-Z-]+\)|consensus|execution|breakout|call)\s+){1,8}#\d+/)?.[0] ?? '';

export function isSameEvent(m: DatedMilestone, item: DatedItem): boolean {
  if (m.event) return m.event === item.id;
  const id = callId(m.date, opening(m.text));
  return !!id && id === callId(item.date, item.title);
}
