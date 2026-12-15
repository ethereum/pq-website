// The data behind the site, as JSON: the feeds under /api/ (src/pages/api/[feed].json.ts), linked
// from llms.txt. Dated snapshots, built with the site; nothing here is live.
import { LAST_UPDATED } from '../config/site';
import { ordered, pqai, BUILD_NOW } from './pqai';
import { timeState } from './event-time';
import { faqSlug } from './faq-slug';
import { faqGroups } from './faq-groups';
import { plain } from './page-md';
import { SITE } from './seo';
import { upcomingEvents, pastEvents, type EventRow } from './event-lists';

/** Every brief, with the claim types, the record, the gates and the recheck log. */
export async function briefsExport() {
  const { resources, claims, chronology, gates, research } = await pqai();
  const log = await ordered('log');
  return {
    publication: 'PQAI27, pq.ethereum.org',
    last_updated: LAST_UPDATED,
    checked: research.checked,
    note: 'Dated snapshot, not a live monitor. Fork-stage and document status are separate fields.',
    claims: claims.map((c) => ({ id: c.id, label: c.data.label, desc: c.data.desc })),
    resources: resources.map(({ id, data: d }) => ({
      id, kind: d.kind, layer: d.layer, title: d.title, status: d.status, document: d.document, claim: d.claim, date: d.date,
      author: d.author, summary: d.summary, detail: d.detail, ...(d.update ? { update: d.update } : {}), caveat: d.caveat, next: d.next,
      links: { source: d.url, discussion: d.discussion, evidence: d.evidence },
    })),
    chronology: chronology.map((c) => ({ date: c.data.date, label: c.data.label, claim: c.data.claim, title: c.data.title, text: c.data.text, refs: c.data.refs, ...(c.data.future ? { future: true } : {}) })),
    gates: gates.map((g) => ({ id: g.id, ...g.data })),
    recheck_log: log.map((l) => ({ claim: l.data.what, source: l.data.source, checked: l.data.checked, state: l.data.state, note: l.data.note, url: l.data.url })),
  };
}

/** The dates in a `when` label: "25 Nov 2026", "10–12 Oct 2026", "About 27 Nov 2026". Undated labels
 *  ("Weekly", "Tue, Wed, Fri") give nulls. */
const MONTHS = 'JanFebMarAprMayJunJulAugSepOctNovDec';
function whenDates(when: string) {
  const m = when.match(/(\d{1,2})(?:\s*[–-]\s*(\d{1,2}))? (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]* (\d{4})/);
  if (!m) return { date: null, end: null, approximate: false };
  const iso = (d: string) => `${m[4]}-${String(MONTHS.indexOf(m[3]) / 3 + 1).padStart(2, '0')}-${d.padStart(2, '0')}`;
  return { date: iso(m[1]), end: m[2] ? iso(m[2]) : null, approximate: /^about\b/i.test(when) };
}

/** `source_state` is the state as recorded; `status` is the state at build time, as the pages show it:
 *  upcoming, held (with an outcome on record) or passed (time passed, outcome not yet confirmed). */
const timed = (d: { when: string; state: string; start?: string; outcome?: { label: string; url: string } }) => {
  const w = whenDates(d.when);
  return {
    when: d.when,
    ...(d.start ? { start: d.start } : {}),
    date: w.date,
    ...(w.end ? { end: w.end } : {}),
    ...(w.approximate ? { approximate: true } : {}),
    source_state: d.state,
    status: d.state === 'Held' || d.state === 'Done' ? 'held' : timeState(d, BUILD_NOW),
  };
};

const envelope = (name: string, page: string, data: Record<string, unknown>) => ({
  publication: 'PQAI27, pq.ethereum.org',
  feed: `${SITE}/api/${name}.json`,
  page: `${SITE}${page}`,
  built_at: new Date(BUILD_NOW).toISOString(),
  last_updated: LAST_UPDATED,
  note: 'Dated snapshot, built with the site. Not a live monitor.',
  ...data,
});

/** The feeds under /api/, by name. */
export const FEEDS = {
  briefs: async () => ({ ...(await briefsExport()), feed: `${SITE}/api/briefs.json`, page: `${SITE}/library/` }),
  dates: async () => {
    const target = await ordered('target');
    const dates = await ordered('dates');
    return envelope('dates', '/plan/', {
      target: target.map((t) => ({ id: t.id, term: t.data.term, text: t.data.text, refs: t.data.refs })),
      dates: dates.map((d) => ({ ...timed(d.data), claim: d.data.claim, text: d.data.text, ref: d.data.ref, ...(d.data.outcome ? { outcome: d.data.outcome } : {}) })),
    });
  },
  events: async () => {
    // As /events/ lists them (src/lib/event-lists.ts), with every call still to come, not just the next month's.
    const row = (e: EventRow) => ({ id: e.id, title: e.data.title, ...timed(e.data), text: e.data.text, url: e.data.url, ...(e.data.forkcast ? { forkcast: e.data.forkcast } : {}), ...(e.data.ref ? { ref: e.data.ref } : {}), ...(e.data.outcome ? { outcome: e.data.outcome } : {}) });
    return envelope('events', '/events/', {
      calendar: `${SITE}/events.ics`,
      upcoming: (await upcomingEvents(Infinity)).map(row),
      past: (await pastEvents()).map(row),
    });
  },
  faq: async () => {
    // In page order (src/lib/faq-groups.ts).
    const groups = await faqGroups();
    const { R } = await pqai();
    // `refs` are brief ids, as before; `sources` resolves each to its title, primary source and brief.
    const source = (id: string) => ({ id, title: R[id].title, url: R[id].url || `${SITE}/briefs/${id}/`, brief: `${SITE}/briefs/${id}/` });
    return envelope('faq', '/faq/', {
      questions: groups.flatMap((g) => g.entries.map((x) => ({ group: g.title, question: x.question, answer: plain(x.answer), url: `${SITE}/faq/#q-${faqSlug(x.was ?? x.question)}`, ...(x.refs.length ? { refs: x.refs, sources: x.refs.map(source) } : {}) }))),
    });
  },
} as const;
export type FeedName = keyof typeof FEEDS;
