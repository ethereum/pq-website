// Search and sharing metadata for every indexable page, in one place: the <title>, the meta
// description, the OG image's two lines of text and its alt text, the breadcrumb trail, and the
// Markdown twin (/<page>.md). Titles lead with the search term people use (content-review/seo-keywords.md)
// and end with the brand. Descriptions stay under 160 characters. Follow docs/content-style.md.
import targetFile from '../content/pqai/target.json';
import resourcesFile from '../content/pqai/resources.json';
import chronologyFile from '../content/pqai/chronology.json';
import postsFile from '../content/pqai/posts.json';
import { LAST_UPDATED } from '../config/site';

export const SITE = 'https://pq.ethereum.org';
const BRAND = 'Mission PQAI';

/** "H1 2027", from the target's own text, so the metadata moves with it. */
const TARGET = (targetFile as { id: string; text: string }[]).find((t) => t.id === 'target')!.text.split('.')[0];
const BRIEFS = (resourcesFile as unknown[]).length;

/** When the page last changed: LAST_UPDATED, or for /updates/ and /resources/ the newest entry or
 *  published PQAI post they show, when that is later. The sitemap's <lastmod> uses the same rule
 *  (integrations/seo.mjs). Posts read from the blog's feed at build time but not yet in posts.json
 *  are not counted. */
const LATEST_ENTRY = (chronologyFile as { date: string; future?: boolean }[]).filter((c) => !c.future).map((c) => c.date).sort().at(-1) ?? LAST_UPDATED;
const LATEST_POST = (postsFile as { date: string }[]).map((p) => p.date).sort().at(-1) ?? LAST_UPDATED;
const latest = (...d: string[]) => [...d].sort().at(-1)!;
export const modified = (id: PageId) =>
  id === 'updates' ? latest(LAST_UPDATED, LATEST_ENTRY, LATEST_POST) : id === 'resources' ? latest(LAST_UPDATED, LATEST_POST) : LAST_UPDATED;

export type PageId = 'home' | 'for-you' | 'roadmap' | 'updates' | 'transition' | 'resources' | 'events' | 'library' | 'videos' | 'faq' | 'glossary' | 'cambridge';

export type PageMeta = {
  path: string;
  title: string;
  description: string;
  /** The page's name in breadcrumbs and in the OG image's large line. */
  name: string;
  /** The OG image's second line. Pages without one use the site image (/og-image-v2.png). */
  og?: string;
  /** Where the page sits: the trail from Home, not counting the page itself. */
  parent?: PageId;
};

export const PAGES: Record<PageId, PageMeta> = {
  home: {
    path: '/',
    name: 'Home',
    title: `Ethereum quantum resistance and AI security | ${BRAND}`,
    description: `No known quantum computer can break Ethereum's cryptography today. How the Ethereum Foundation is preparing: the ${TARGET} target, the roadmap and what to do now.`,
  },
  'for-you': {
    path: '/for-you/',
    name: 'What to do',
    og: 'Is your ETH safe?',
    title: `Is your ETH quantum safe? What to do now | ${BRAND}`,
    description: "Holding ETH? There's nothing to do today. What Ethereum's quantum resistance work means for holders, developers, node operators, stakers and custodians.",
  },
  roadmap: {
    path: '/roadmap/',
    name: 'The plan',
    og: 'Post-quantum roadmap',
    title: `Ethereum post-quantum roadmap to ${TARGET} | ${BRAND}`,
    description: `Ethereum's post-quantum roadmap: the ${TARGET} target, the nine gates to quantum resistance, the dates ahead and the open trade-offs, with sources.`,
  },
  transition: {
    path: '/transition/',
    name: 'Transition',
    og: 'Layer by layer',
    title: `Ethereum's move to post-quantum cryptography | ${BRAND}`,
    description: 'How Ethereum plans to replace ECDSA, BLS and KZG with post-quantum cryptography and harden its code for the AI era, layer by layer, and where the work stands.',
  },
  updates: {
    path: '/updates/',
    name: 'Updates',
    og: 'Decisions and news',
    title: `Post-quantum Ethereum updates and decisions | ${BRAND}`,
    description: 'A curated record of post-quantum Ethereum decisions, working sessions and announcements since 7 September 2026, newest first, with dates and sources.',
  },
  resources: {
    path: '/resources/',
    name: 'Resources',
    og: 'Calls, papers, videos',
    title: `Post-quantum Ethereum resources | ${BRAND}`,
    description: 'Post-quantum Ethereum resources on one page: upcoming public calls, official announcements, repositories and papers, and call recordings.',
  },
  events: {
    path: '/events/',
    name: 'Events',
    og: 'Public calls',
    parent: 'resources',
    title: `Post-quantum Ethereum events and public calls | ${BRAND}`,
    description: 'Upcoming post-quantum Ethereum calls and past events, including the Cambridge research workshop and the Devcon 8 keynote, with a calendar feed.',
  },
  library: {
    path: '/library/',
    name: 'Library',
    og: 'Specs, code, papers',
    parent: 'resources',
    title: `Post-quantum Ethereum specs, code and papers | ${BRAND}`,
    description: `Search ${BRIEFS} dated briefs on post-quantum Ethereum, from EIP-8141 to hash-based signatures and leanVM, plus the repositories and papers behind them.`,
  },
  videos: {
    path: '/videos/',
    name: 'Videos',
    og: 'Calls and talks',
    parent: 'resources',
    title: `Post-quantum Ethereum videos and recordings | ${BRAND}`,
    description: 'Recordings of the post-quantum Ethereum working calls (PQ-CL, transaction signatures, interop, lean Ethereum) and of the Cambridge workshop talks.',
  },
  faq: {
    path: '/faq/',
    name: 'FAQ',
    og: 'Ethereum and quantum',
    title: `Ethereum and quantum computing: FAQ | ${BRAND}`,
    description: `Answers on Ethereum and quantum computing: when a quantum computer could break ECDSA, what is at risk, the ${TARGET} target and how AI changes security.`,
  },
  glossary: {
    path: '/glossary/',
    name: 'Glossary',
    og: 'From CRQC to leanVM',
    title: `Post-quantum cryptography glossary | ${BRAND}`,
    description: "Plain definitions of the terms behind Ethereum's post-quantum transition: CRQC, Shor's algorithm, Q-day, ECDSA, ML-DSA, hash-based signatures, leanVM and more.",
  },
  // Protected page: its title and description are set in src/pages/cambridge.astro and repeated here
  // as written. Changes are suggested in content-review/suggestions.md.
  cambridge: {
    path: '/cambridge/',
    name: 'Cambridge workshop',
    og: 'Research workshop 2026',
    parent: 'events',
    title: 'Post-Quantum Research Workshop, Cambridge 2026 | pq.ethereum.org',
    description: 'Agenda for the 2nd Annual Post-Quantum Research Workshop in Cambridge, UK, 10 to 12 October 2026: three days of talks and workshops on hash-based signatures, SNARKs, formal verification and post-quantum Ethereum.',
  },
};

export const PAGE_IDS = Object.keys(PAGES) as PageId[];

/** /roadmap/ -> /roadmap.md, / -> /index.md */
export const markdownPath = (id: PageId) => (id === 'home' ? '/index.md' : `${PAGES[id].path.replace(/\/$/, '')}.md`);
/** The page's OG image. */
export const ogImage = (id: PageId) => (PAGES[id].og ? `/og/${id}.png` : '/og-image-v2.png');
/** The OG image's alt text: the words on the image. */
export const ogAlt = (id: PageId) =>
  PAGES[id].og
    ? `${PAGES[id].name}: ${PAGES[id].og}. Mission PQAI, Futureproof Ethereum. pq.ethereum.org${PAGES[id].path.replace(/\/$/, '')}`
    : 'Mission PQAI: Futureproof Ethereum. Securing the protocol for the next century and beyond. pq.ethereum.org';

/** The page's id from its path, for pages that render outside MissionLayout. */
export const pageFromPath = (pathname: string) => PAGE_IDS.find((id) => PAGES[id].path === pathname.replace(/\/?$/, '/'));

const trail = (id: PageId): PageId[] => (id === 'home' ? [] : [...(PAGES[id].parent ? trail(PAGES[id].parent!) : ['home' as PageId]), id]);

/** BreadcrumbList: Home, then each parent, then the page. None on the homepage. */
export function breadcrumbSchema(id: PageId) {
  const ids = trail(id);
  if (!ids.length) return null;
  return {
    '@type': 'BreadcrumbList',
    '@id': `${SITE}${PAGES[id].path}#breadcrumb`,
    itemListElement: ids.map((p, i) => ({ '@type': 'ListItem', position: i + 1, name: PAGES[p].name, item: `${SITE}${PAGES[p].path}` })),
  };
}

/** WebPage for every page: what it is, where it sits, when it last changed, its image and its
 *  Markdown twin. `extra` adds page-specific fields (the homepage's `about`, a page's `mainEntity`). */
export function webPageSchema(id: PageId, extra: Record<string, unknown> = {}) {
  const p = PAGES[id];
  const url = `${SITE}${p.path}`;
  return {
    '@type': id === 'library' || id === 'updates' || id === 'videos' || id === 'resources' ? 'CollectionPage' : 'WebPage',
    '@id': `${url}#webpage`,
    url,
    name: p.title.replace(/ \| .*$/, ''),
    description: p.description,
    isPartOf: { '@id': `${SITE}/#website` },
    publisher: { '@id': `${SITE}/#organization` },
    inLanguage: 'en',
    dateModified: modified(id),
    primaryImageOfPage: { '@type': 'ImageObject', url: `${SITE}${ogImage(id)}`, width: 1200, height: 630 },
    ...(breadcrumbSchema(id) ? { breadcrumb: { '@id': `${url}#breadcrumb` } } : {}),
    encoding: { '@type': 'MediaObject', encodingFormat: 'text/markdown', contentUrl: `${SITE}${markdownPath(id)}` },
    ...extra,
  };
}
