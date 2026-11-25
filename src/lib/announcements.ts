// Official announcements: the PQAI series on the Ethereum Foundation blog.
// Read from the blog's RSS feed at build time. If the feed can't be read, the build carries on with
// the published posts listed in src/content/pqai/posts.json. This site lists and links each post and
// never reprints one.
import { z } from 'astro/zod';
import postsFile from '../content/pqai/posts.json';

/** Fallback list: published PQAI posts only, no placeholders. Used when the feed can't be read. */
const LocalPost = z.object({ title: z.string(), date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), url: z.string().url(), summary: z.string().optional() });

export const FEED_URL = 'https://blog.ethereum.org/en/feed.xml';

export type Announcement = {
  /** The series number from "PQAI #n", when the title carries one. */
  n: number | null;
  title: string;
  /** YYYY-MM-DD */
  date: string;
  url: string;
  /** Title and summary, lowercased, for matching an explainer's `announce` keywords. */
  text: string;
};

const isPqai = (title: string, categories: string[]) => /^PQAI\s*#/i.test(title) || categories.some((c) => /\bPQAI\b/i.test(c));
const number = (title: string) => {
  const m = title.match(/PQAI\s*#\s*(\d+)/i);
  return m ? Number(m[1]) : null;
};
const unwrap = (s = '') => s.replace(/^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/, '$1').trim();
const decode = (s: string) =>
  s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
const tag = (xml: string, name: string) => decode(unwrap(xml.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`))?.[1]));
const iso = (d: string) => {
  const t = new Date(d);
  return Number.isNaN(t.getTime()) ? '' : t.toISOString().slice(0, 10);
};

async function fromFeed(): Promise<Announcement[]> {
  if (process.env.PQAI_FEED === 'off') throw new Error('PQAI_FEED=off');
  const res = await fetch(FEED_URL, { signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const xml = await res.text();
  const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map((m) => m[1]);
  if (!items.length) throw new Error('no items in feed');
  return items
    .map((it) => {
      const title = tag(it, 'title');
      const categories = [...it.matchAll(/<category>([\s\S]*?)<\/category>/g)].map((c) => decode(unwrap(c[1])));
      return { title, categories, url: tag(it, 'link'), date: iso(tag(it, 'pubDate')), summary: tag(it, 'description') };
    })
    .filter((p) => p.title && p.url && p.date && isPqai(p.title, p.categories))
    .map((p) => ({ n: number(p.title), title: p.title, date: p.date, url: p.url, text: `${p.title} ${p.summary}`.toLowerCase() }));
}

async function load(): Promise<Announcement[]> {
  const local: Announcement[] = z.array(LocalPost).parse(postsFile).map((p) => ({
    n: number(p.title),
    title: p.title,
    date: p.date,
    url: p.url,
    text: `${p.title} ${p.summary ?? ''}`.toLowerCase(),
  }));
  let feed: Announcement[] = [];
  try {
    feed = await fromFeed();
  } catch (err) {
    console.warn(`[pqai] EF blog feed not read (${(err as Error).message}); using src/content/pqai/posts.json`);
  }
  // The feed links to /en/2026/...; posts.json may use the address without the language. Same post.
  const key = (u: string) => u.replace(/^https?:\/\/blog\.ethereum\.org\/en\//, 'https://blog.ethereum.org/').replace(/\/$/, '');
  const seen = new Set(feed.map((p) => key(p.url)));
  return [...feed, ...local.filter((p) => !seen.has(key(p.url)))].sort((a, b) => b.date.localeCompare(a.date));
}

let cache: Promise<Announcement[]> | undefined;
/** PQAI posts on the EF blog, newest first. Empty until the first one is published. */
export function announcements() {
  cache ??= load();
  return cache;
}

/** Posts whose title or summary mentions any of the keywords. */
export async function related(keywords: string[]) {
  const k = keywords.map((w) => w.toLowerCase());
  return (await announcements()).filter((p) => k.some((w) => p.text.includes(w)));
}
