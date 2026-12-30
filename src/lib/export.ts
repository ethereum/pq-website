// The data behind the site, as JSON: the feeds under /api/ (src/pages/api/[feed].json.ts), linked
// from llms.txt. Dated snapshots, built with the site; nothing here is live. Fields are only ever added:
// others read these feeds.
import { LAST_UPDATED } from '../config/site';
import { ordered, pqai, BUILD_NOW } from './pqai';
import { timeState } from './event-time';
import { faqId, faqAliasIds } from './faq-slug';
import { faqGroups } from './faq-groups';
import { plain } from './page-md';
import { SITE, RECORD_MODIFIED } from './seo';
import { sourceOf, planStatus } from './plan-status';
import { guidance } from './guidance';
import { whenDates, precisionOf } from './when';
import { calendarWeeks, monday } from './calendar';
import { upcomingEvents, pastEvents, type EventRow } from './event-lists';

/** Every brief, with the claim types, the record and the recheck log. */
export async function briefsExport() {
  const { resources, claims, chronology, research } = await pqai();
  const log = await ordered('log');
  const sources = (ids: string[]) => Promise.all(ids.map(sourceOf));
  return {
    ...head('briefs', '/library/', RECORD_MODIFIED),
    checked: research.checked,
    note: 'Dated snapshot, not a live monitor. Fork-stage and document status are separate fields. A record entry states what was true on its date; for current guidance read `resources`, /api/dates.json and /api/guidance.json.',
    claims: claims.map((c) => ({ id: c.id, label: c.data.label, desc: c.data.desc })),
    resources: resources.map(({ id, data: d }) => ({
      id, url: `${SITE}/briefs/${id}/`, markdown: `${SITE}/briefs/${id}.md`, kind: d.kind, layer: d.layer, title: d.title, status: d.status, document: d.document, claim: d.claim, date: d.date,
      author: d.author, summary: d.summary, detail: d.detail, ...(d.update ? { update: d.update } : {}), caveat: d.caveat, next: d.next, ...(d.flag ? { flag: d.flag } : {}),
      links: { source: d.url, discussion: d.discussion, evidence: d.evidence, ...(d.tool ? { tool: d.tool.href } : {}) },
    })),
    chronology: await Promise.all(chronology.map(async (c) => ({ id: c.id, url: `${SITE}/updates/#${c.id}`, date: c.data.date, label: c.data.label, claim: c.data.claim, title: c.data.title, text: c.data.text, refs: c.data.refs, sources: await sources(c.data.refs), ...(c.data.future ? { future: true } : {}) }))),
    recheck_log: log.map((l) => ({ claim: l.data.what, source: l.data.source, checked: l.data.checked, state: l.data.state, note: l.data.note, url: l.data.url })),
  };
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
    precision: precisionOf(d),
    status: d.state === 'Held' || d.state === 'Done' ? 'held' : timeState(d, BUILD_NOW),
  };
};

/** What every feed opens with. `built_at` is when this file was made; `last_updated` is when its content
 *  last changed, and a rebuild does not move it. */
function head(name: string, page: string, updated: string = LAST_UPDATED) {
  return {
    publication: 'PQAI27, pq.ethereum.org',
    feed: `${SITE}/api/${name}.json`,
    page: `${SITE}${page}`,
    built_at: new Date(BUILD_NOW).toISOString(),
    last_updated: updated,
  };
}
const envelope = (name: string, page: string, data: Record<string, unknown>) => ({
  ...head(name, page),
  note: 'Dated snapshot, built with the site. Not a live monitor.',
  ...data,
});

/** The feeds under /api/, by name. */
export const FEEDS = {
  briefs: briefsExport,
  dates: async () => {
    const { targets, forks } = await planStatus();
    const target = await ordered('target');
    const dates = await ordered('dates');
    // A dated entry is cited at its week on the calendar, as long as the calendar goes back that far.
    const weeks = new Set((await calendarWeeks()).map((w) => w.start));
    const url = (day: string | null) => {
      if (!day) return `${SITE}/plan/`;
      const wk = monday(day);
      return `${SITE}/calendar/${weeks.has(wk) ? `#wk-${wk}` : ''}`;
    };
    return envelope('dates', '/plan/', {
      note: 'Dated snapshot, built with the site. Not a live monitor. `source_state` says what kind of date it is: Scheduled, Deadline, Target or Done. A target is what someone aims for, not an activation date or a deadline for accounts. `precision` is "period" where no day is set, and `date` is then null.',
      target: await Promise.all(targets.map(async (t, i) => ({ id: target[i].id, term: t.term, text: t.text, refs: t.refs, sources: await Promise.all(t.refs.map(sourceOf)) }))),
      forks: forks.map((f) => ({ id: f.id, fork: f.fork, layer: f.layer, milestone: f.milestone, mainnet_date: f.mainnet, mainnet_status: f.mainnet ? 'confirmed' : 'open', url: `${SITE}/plan/#path` })),
      dates: await Promise.all(dates.map(async (d) => {
        const t = timed(d.data);
        return { id: d.id, url: url(t.date), ...t, claim: d.data.claim, text: d.data.text, ref: d.data.ref, source: await sourceOf(d.data.ref), ...(d.data.outcome ? { outcome: d.data.outcome } : {}) };
      })),
    });
  },
  guidance: async () => envelope('guidance', '/for-you/', {
    note: 'What /for-you/ says to each kind of reader, as of built_at. An entry with `dated` changes or ends on `changes_on`: `phase` says which side of that day this build is on, so check built_at before relying on it. General information, not advice for a specific setup.',
    ...(await guidance()),
  }),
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
    // `refs` are brief ids, as before; `sources` resolves each to its title, primary source and brief.
    // `aliases` are links an answer had before, which still open it.
    return envelope('faq', '/faq/', {
      questions: await Promise.all(groups.flatMap((g) => g.entries.map(async (x) => ({
        id: faqId(x), group: g.title, question: x.question, answer: plain(x.answer), url: `${SITE}/faq/#${faqId(x)}`,
        ...(x.aliases.length ? { aliases: faqAliasIds(x).map((a) => `${SITE}/faq/#${a}`) } : {}),
        ...(x.refs.length ? { refs: x.refs, sources: await Promise.all(x.refs.map(sourceOf)) } : {}),
      })))),
    });
  },
} as const;
export type FeedName = keyof typeof FEEDS;
