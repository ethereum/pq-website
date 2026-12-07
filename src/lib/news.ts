// The list on /updates/: every entry in the record that has happened, and any PQAI post on the EF blog
// the record does not already carry, in one list, newest first. Each item has one of three categories
// (Announcements, Research, Ecosystem), worked out from what it is, and its byline and source from its
// first reference. Nothing new is written here.
import { pqai, type Chrono } from './pqai';
import { announcements } from './announcements';

export type NewsCategory = 'announcements' | 'research' | 'ecosystem';
export const NEWS_CATEGORIES: { id: NewsCategory; label: string; one: string }[] = [
  { id: 'research', label: 'Research', one: 'Research' },
  { id: 'announcements', label: 'Announcements', one: 'Announcement' },
  { id: 'ecosystem', label: 'Ecosystem', one: 'Ecosystem' },
];

export type NewsItem = {
  /** The item's anchor on /updates/: the record entry's id, or post-<n> for a post from the feed. */
  id: string;
  date: string;
  category: NewsCategory;
  title: string;
  text?: string;
  by?: string;
  /** Where "Read more" goes, and its site's name. */
  url?: string;
  source?: string;
  /** The record entry, for its mark, its briefs and its calls. */
  entry?: Chrono;
};

const BLOG = /^https?:\/\/blog\.ethereum\.org\//;
const norm = (u: string) => u.replace(/^https?:\/\/blog\.ethereum\.org\/en\//, 'https://blog.ethereum.org/').replace(/\/$/, '');
const site = (u: string) => new URL(u).hostname.replace(/^www\./, '');

/** EF blog posts, decisions and targets are announcements; positions are research; working sessions
 *  (calls, workshops, talks) are the ecosystem. */
function categoryOf(claim: string, url?: string): NewsCategory {
  if ((url && BLOG.test(url)) || claim === 'decision' || claim === 'target') return 'announcements';
  if (claim === 'position') return 'research';
  return 'ecosystem';
}

export async function news(): Promise<NewsItem[]> {
  const { chronology, R } = await pqai();
  const posts = await announcements();
  const fromRecord: NewsItem[] = chronology
    .filter((c) => !c.data.future)
    .map((c) => {
      const ref = c.data.refs.map((id) => R[id]).find(Boolean);
      return {
        id: c.id,
        date: c.data.date,
        category: categoryOf(c.data.claim, ref?.url),
        title: c.data.title,
        text: c.data.text,
        by: ref?.author || undefined,
        url: ref?.url,
        source: ref ? site(ref.url) : undefined,
        entry: c,
      };
    });
  const carried = new Set(chronology.flatMap((c) => c.data.refs.map((id) => R[id]?.url).filter(Boolean).map((u) => norm(u!))));
  const fromBlog: NewsItem[] = posts
    .filter((p) => !carried.has(norm(p.url)))
    .map((p) => ({
      id: p.n !== null ? `post-${p.n}` : `post-${p.date}`,
      date: p.date,
      category: 'announcements',
      title: p.title,
      by: 'Ethereum Foundation blog',
      url: p.url,
      source: site(p.url),
    }));
  return [...fromRecord, ...fromBlog].sort((a, b) => b.date.localeCompare(a.date));
}
