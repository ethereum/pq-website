// The rows of the updates feed, newest first: the record's entries (src/content/pqai/chronology.json)
// and, at its date, each post read from a feed (src/lib/feeds.ts: the PQAI series on the EF blog,
// Ethlabs' writings) that the record has no entry of its own for yet. /updates/ lists them all; the
// homepage's "Latest" shows the newest three that have happened; /api/updates.json serves them all to
// the update emails (scripts/newsletter/), so the page and the emails carry the same entries.
import { pqai, fmtDate, type Chrono } from './pqai';
import { feedPosts, type FeedPost } from './feeds';

/** The feed's kinds, as named on a row. */
export const CATS = { research: 'Research', announcements: 'Announcement', ecosystem: 'Ecosystem' } as const;

export type UpdateRow = {
  /** The row's id on /updates/ (#rec-…). */
  id: string;
  cat: keyof typeof CATS;
  /** Scheduled, not yet happened. */
  future: boolean;
  /** YYYY-MM-DD */
  date: string;
  /** The date as shown: "19 Nov 2026", or a scheduled entry's own label ("Jan 2027"). */
  when: string;
  title: string;
  text: string;
  src: { label: string; href: string }[];
};

/** `entries` newest first; `posts` in any order. */
export async function updateRows(entries: Chrono[], posts: FeedPost[] = []): Promise<UpdateRow[]> {
  const { R } = await pqai();
  // An entry's sources: each of its references, by its short name, then its calls' pages.
  const sources = (c: Chrono) => [
    ...c.data.refs.map((id) => ({ label: R[id].short ?? R[id].title, href: R[id].url })),
    ...c.data.calls.flatMap((k) => [{ label: `${k.label} on Forkcast`, href: k.forkcast }, { label: `${k.label} agenda`, href: k.agenda }]),
  ];
  const rows: UpdateRow[] = entries.map((c) => ({
    id: c.id, cat: c.data.category, future: c.data.future, date: c.data.date,
    when: c.data.future ? c.data.label : fmtDate(c.data.date), title: c.data.title, text: c.data.text, src: sources(c),
  }));
  // The posts the record does not cover: none of its entries is named for the post ("PQAI #2: …")
  // or has the post among its sources, by address or by title. (The EF feed's addresses carry /en/;
  // the record's may not. The record may cite another copy of a post, under the same title.)
  const addr = (u: string) => u.replace(/^https?:\/\/blog\.ethereum\.org\/en\//, 'https://blog.ethereum.org/').replace(/\/$/, '');
  const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
  const covered = (p: FeedPost) => entries.some((c) =>
    (p.prefix !== undefined && c.data.title.startsWith(p.prefix)) || c.data.refs.some((id) => addr(R[id].url) === addr(p.url) || same(R[id].title, p.title)));
  // Oldest first, so that two posts of one day end up newest first. Each goes in at its date.
  for (const p of [...posts].filter((q) => !covered(q)).sort((a, b) => a.date.localeCompare(b.date))) {
    const row: UpdateRow = {
      id: p.id, cat: p.cat, future: false, date: p.date,
      when: fmtDate(p.date), title: p.title, text: p.summary, src: [{ label: p.label, href: p.url }],
    };
    const at = rows.findIndex((r) => r.date <= p.date);
    rows.splice(at === -1 ? rows.length : at, 0, row);
  }
  return rows;
}

/** Every row of /updates/, newest first. */
export async function allUpdates() {
  const { chronology } = await pqai();
  return updateRows([...chronology].reverse(), await feedPosts());
}
