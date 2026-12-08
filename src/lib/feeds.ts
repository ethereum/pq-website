// The posts /updates/ lists straight from a feed, read at build time: the PQAI series on the EF blog
// (src/lib/announcements.ts) and Ethlabs' writings. The page shows one only where the record
// (src/content/pqai/chronology.json) has no entry of its own for it.
import { announcements, rssItems, excerpt } from './announcements';

export const ETHLABS_FEED_URL = 'https://ethlabs.org/writings/feed.xml';

export type FeedPost = {
  /** The row's id on the page. */
  id: string;
  /** Which of the feed's filters the post is under. */
  cat: 'research' | 'announcements' | 'ecosystem';
  /** YYYY-MM-DD */
  date: string;
  title: string;
  /** The post's own lines from its feed. May be empty. */
  summary: string;
  url: string;
  /** The name of the post's source link. */
  label: string;
  /** A record entry whose title starts with this is the record's entry for the post ("PQAI #2:"). */
  prefix?: string;
};

// Ethlabs' feed carries everything it writes. Listed here: its writings (not its weekly updates)
// since the record began, that are about the post-quantum, post-AI work.
const RECORD_START = '2026-09-07';
const ABOUT = /pqai|post-quantum|quantum|leanvm|hash-based/i;

async function ethlabs(): Promise<FeedPost[]> {
  if (process.env.PQAI_FEED === 'off') return [];
  try {
    return (await rssItems(ETHLABS_FEED_URL))
      .filter((p) => p.title && p.url && p.date >= RECORD_START && /\/writings\//.test(p.url) && ABOUT.test(`${p.title} ${p.summary}`))
      .map((p) => {
        const summary = excerpt(p.summary);
        return {
          id: `rec-ethlabs-${p.url.replace(/\/$/, '').split('/').pop()!.replace(/\.html$/, '')}`,
          cat: 'ecosystem' as const,
          date: p.date,
          title: p.title,
          summary: /[\p{L}\p{N}]$/u.test(summary) ? `${summary}.` : summary,
          url: p.url,
          label: 'Ethlabs',
        };
      });
  } catch (err) {
    console.warn(`[pqai] Ethlabs feed not read (${(err as Error).message}); its posts are left out of /updates/`);
    return [];
  }
}

let cache: Promise<FeedPost[]> | undefined;
/** Every post read from a feed, newest first. */
export function feedPosts() {
  cache ??= (async () => {
    const pqai: FeedPost[] = (await announcements()).map((p) => ({
      id: `rec-${p.n !== null ? `pqai-${p.n}` : p.url.replace(/\/$/, '').split('/').pop()}`,
      cat: 'announcements',
      date: p.date,
      title: p.title,
      summary: p.summary,
      url: p.url,
      label: p.n !== null ? `PQAI #${p.n}` : 'EF blog',
      prefix: p.n !== null ? `PQAI #${p.n}:` : undefined,
    }));
    return [...pqai, ...(await ethlabs())].sort((a, b) => b.date.localeCompare(a.date));
  })();
  return cache;
}
