// Where the plan stands, from the collections that /plan/, /transition/, /for-you/ and /updates/ are
// built from, sorted by how firm each date is. llms.txt, /plan.md and the feeds read it, so none of them
// keeps a fork or milestone summary of its own. Nothing here is written by hand except the labels.
import { ordered, pqai, fmtDate, BUILD_NOW } from './pqai';
import { timeState } from './event-time';
import { PATH_NODES, PATH_MARKER } from '../data/pq-path';

const SITE = 'https://pq.ethereum.org';
export const briefPage = (id: string) => `${SITE}/briefs/${id}/`;

/** "26 Jan 2027, 14:40:23 UTC", or the day alone when no time is set. */
const whenUtc = (when: string, start?: string) => {
  if (!start || start.length <= 10) return when;
  const t = new Date(start).toISOString().slice(11, 19);
  return `${when}, ${t.endsWith(':00') ? t.slice(0, 5) : t} UTC`;
};

/** A brief's source as a feed gives it: its title, the document it is about, and the brief. */
export async function sourceOf(id: string) {
  const { R } = await pqai();
  return { id, title: R[id].title, url: R[id].url || briefPage(id), brief: briefPage(id) };
}

export async function planStatus() {
  const { chronology, R } = await pqai();
  const dates = await ordered('dates');
  const split = R.acde252;
  if (!split) throw new Error('plan-status: the brief acde252, which records the fork split, is missing');
  const row = (d: (typeof dates)[number]) => ({ id: d.id, when: whenUtc(d.data.when, d.data.start), text: d.data.text, passed: timeState(d.data, BUILD_NOW) !== 'upcoming', ref: d.data.ref, title: R[d.data.ref].title });
  const hegota = (await ordered('glossary')).find((g) => g.id === 'hegota');
  if (!hegota) throw new Error('plan-status: glossary.json has no "hegota" entry');
  return {
    /** Dates set in a published release, configuration or proposal. */
    scheduled: dates.filter((d) => d.data.state === 'Scheduled').map(row),
    deadlines: dates.filter((d) => d.data.state === 'Deadline').map(row),
    /** Working targets: what someone aims for. */
    targets: (await ordered('target')).map((t) => ({ term: t.data.term, text: t.data.text, refs: t.data.refs })),
    /** The team's own estimates, from the plan diagram. */
    estimates: [PATH_MARKER.label, ...PATH_NODES.filter((n) => /estimate/i.test(n.when ?? '')).map((n) => `${n.long ?? n.title}: ${n.when}`)],
    /** The forks still to come. `mainnet` is null while the date is open. */
    forks: (await ordered('forks')).map((f) => ({ id: f.id, ...f.data, date: f.data.mainnet ? fmtDate(f.data.mainnet) : 'date open' })),
    /** The decision the current fork order comes from, and what the older name meant. */
    split: { date: split.date, when: fmtDate(split.date), title: split.title, url: split.url, brief: briefPage('acde252') },
    hegota: hegota.data.text,
    /** Targets given before the forks were split: true of their day, not current guidance. */
    earlier: chronology.filter((c) => c.data.claim === 'target' && c.data.date < split.date && !c.data.future)
      .map((c) => ({ when: fmtDate(c.data.date), title: c.data.title, url: `${SITE}/updates/#${c.id}` })),
  };
}
