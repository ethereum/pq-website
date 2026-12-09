// The data behind the site, as JSON: the brief index's export (the "Export JSON" button on /library/
// and /api/briefs.json) and the feeds under /api/ (src/pages/api/[feed].json.ts). Dated snapshots,
// built with the site; nothing here is live.
import { faqCategories } from '../data/faq';
import { LAST_UPDATED } from '../config/site';
import { ordered, pqai, isoFromWhen } from './pqai';
import { faqSlug } from './faq-slug';
import { plain } from './page-md';
import { SITE } from './seo';

/** The brief index's export: briefs, claim types, the record, the gates and the recheck log. */
export async function briefsExport() {
  const { resources, claims, chronology, gates, research } = await pqai();
  const log = await ordered('log');
  return {
    publication: 'Mission PQAI, pq.ethereum.org',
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

const envelope = (name: string, page: string, data: Record<string, unknown>) => ({
  publication: 'Mission PQAI, pq.ethereum.org',
  feed: `${SITE}/api/${name}.json`,
  page: `${SITE}${page}`,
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
    return envelope('dates', '/roadmap/', {
      target: target.map((t) => ({ id: t.id, term: t.data.term, text: t.data.text, refs: t.data.refs })),
      dates: dates.map((d) => ({ when: d.data.when, date: d.data.start ?? isoFromWhen(d.data.when), state: d.data.state, claim: d.data.claim, text: d.data.text, ref: d.data.ref, ...(d.data.outcome ? { outcome: d.data.outcome } : {}) })),
    });
  },
  gates: async () => {
    const { gates, ends } = await pqai();
    return envelope('gates', '/roadmap/', {
      note: 'Editorial synthesis from the cited sources, not an official activation sequence.',
      gates: gates.map((g) => ({ id: g.id, ...g.data, url: `${SITE}/roadmap/#gate-${g.id}` })),
      ends: ends.map((e) => ({ id: e.id, ...e.data })),
    });
  },
  events: async () => {
    const events = await ordered('events');
    return envelope('events', '/events/', {
      calendar: `${SITE}/events.ics`,
      events: events.map((e) => ({ id: e.id, title: e.data.title, when: e.data.when, start: e.data.start ?? isoFromWhen(e.data.when), state: e.data.state, text: e.data.text, url: e.data.url, ...(e.data.forkcast ? { forkcast: e.data.forkcast } : {}), ref: e.data.ref, ...(e.data.outcome ? { outcome: e.data.outcome } : {}) })),
    });
  },
  faq: async () => {
    const pq = await ordered('faq');
    const q = (question: string, answer: string, group: string, refs: string[] = []) => ({ group, question, answer: plain(answer), url: `${SITE}/faq/#q-${faqSlug(question)}`, ...(refs.length ? { refs } : {}) });
    return envelope('faq', '/faq/', {
      questions: [
        ...pq.map((x) => q(x.data.question, x.data.answer, 'Post-quantum and AI', x.data.refs)),
        ...faqCategories.flatMap((c) => c.questions.map((x) => q(x.question, x.answer, c.title))),
      ],
    });
  },
} as const;
export type FeedName = keyof typeof FEEDS;
