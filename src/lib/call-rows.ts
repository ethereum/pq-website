// Calls as rows for the dated list (EventList), read at build time: the calls still to come, from
// ethereum/pm's agenda issues (src/lib/upcoming-calls.ts), and the post-quantum calls already held,
// from Forkcast's index (src/lib/forkcast-calls.ts). Either list is empty when its source can't be
// read, and the page shows what it has by hand instead.
import { fetchUpcoming, type UpcomingCall } from './upcoming-calls';
import { heldCalls, seriesPage } from './forkcast-calls';
import { fmtDate, BUILD_NOW } from './pqai';

// `fetched`: the title is another site's (an agenda issue's, a Forkcast page's), read at build time, and
// stays as it is on a translated page (translate="no", docs/i18n.md).
export type CallRow = { data: { when: string; state: string; title: string; text: string; url: string; forkcast?: string; start?: string; fetched?: true } };

const DAY = 86_400_000;
let upcoming: Promise<UpcomingCall[]> | undefined;
const readUpcoming = () =>
  (upcoming ??= (async () => {
    if (process.env.PQAI_FEED === 'off') return [];
    try {
      return await fetchUpcoming(BUILD_NOW);
    } catch (err) {
      console.warn(`[pqai] ethereum/pm issues not read (${(err as Error).message}); the calls set by hand are shown`);
      return [];
    }
  })());

/** The calls still to come, soonest first: at most `limit` of them, and none more than `days` ahead.
 *  Each has its time (UTC) as its line, its series' page on Forkcast and its agenda. */
export async function upcomingCallRows({ limit = Infinity, days = Infinity } = {}): Promise<CallRow[]> {
  const calls = (await readUpcoming()).filter((c) => Date.parse(c.start) - BUILD_NOW <= days * DAY).slice(0, limit);
  return Promise.all(calls.map(async (c) => ({
    data: { when: fmtDate(c.start.slice(0, 10)), state: 'Scheduled', title: c.name, text: `${c.start.slice(11, 16)} UTC`, url: c.href, forkcast: await seriesPage(c.name), start: c.start, fetched: true },
  })));
}

/** The post-quantum series on Forkcast: consensus, execution, transaction signatures, interop and
 *  the Frame transaction breakouts. */
export const PQ_SERIES = ['pqcl', 'pqel', 'pqts', 'pqi', 'aa'];

/** The latest `limit` post-quantum calls held, newest first: each links to its page on Forkcast (the
 *  recording and the notes). `date` (YYYY-MM-DD) and `key` ("pqts-19") are for sorting them in with
 *  other events and for dropping one that is also set by hand. */
export async function heldCallRows(limit: number): Promise<(CallRow & { date: string; key: string })[]> {
  return (await heldCalls(PQ_SERIES, limit)).map((c) => ({
    date: c.date,
    key: `${c.series}-${c.number}`,
    data: { when: fmtDate(c.date), state: '', title: c.name, text: '', url: c.href, fetched: true },
  }));
}
