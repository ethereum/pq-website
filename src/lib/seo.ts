// Search and sharing metadata for every indexable page, in one place: the <title>, the meta
// description, the share image and its alt text, the breadcrumb trail, and the Markdown twin
// (/<page>.md). Titles are the search terms people use, in about 60
// characters, with no brand suffix: the site's name is shown by the search engine on its own (see
// SITE_NAME). Descriptions stay under 160 characters and answer first. Follow docs/content-style.md.
import targetFile from '../content/pqai/target.json';
import resourcesFile from '../content/pqai/resources.json';
import chronologyFile from '../content/pqai/chronology.json';
import postsFile from '../content/pqai/posts.json';
import { LAST_UPDATED } from '../config/site';

export const SITE = 'https://pq.ethereum.org';
/** The site's name for search engines and link previews (WebSite structured data, og:site_name).
 *  Google shows it above every result from the site. What it is about, both halves of it, in plain
 *  words: "PQAI" is a patent-search tool's name in search, and "PQAI27" has no searches. The
 *  program's name is the WebSite node's alternateName (src/pages/index.astro). */
export const SITE_NAME = 'Ethereum Post-Quantum and AI';
/** The share image for every page, and what it shows. */
export const SITE_IMAGE = '/og-pqai27.jpg';
export const SITE_IMAGE_ALT = 'PQAI27: a padlock with the Ethereum mark on it, inside a diamond of hash bits.';

/** "H1 2027", from the target's own text, so the metadata moves with it: the text up to its first comma
 *  or full stop ("H1 2027, the target Ethlabs gave on 8 December. ..."), since every use below reads it
 *  as a bare date ("the H1 2027 target"). */
const TARGET = (targetFile as { id: string; text: string }[]).find((t) => t.id === 'target')!.text.split(/[.,]/)[0].trim();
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

export type PageId = 'home' | 'for-you' | 'roadmap' | 'updates' | 'transition' | 'resources' | 'events' | 'calendar' | 'library' | 'videos' | 'faq' | 'glossary' | 'cambridge';

export type PageMeta = {
  path: string;
  title: string;
  description: string;
  /** The page's name in breadcrumbs. */
  name: string;
  /** Its share image's text (src/lib/og-card.ts): the page's question or subject, as people search
   *  it, and one line on what the page answers. */
  card: { title: string; line: string };
  /** Where the page sits: the trail from Home, not counting the page itself. */
  parent?: PageId;
};

export const PAGES: Record<PageId, PageMeta> = {
  home: {
    path: '/',
    name: 'Home',
    card: { title: `Ethereum's plan for quantum computers and AI`, line: `No known quantum computer can break Ethereum today. Ethlabs target: ${TARGET}.` },
    title: 'Ethereum quantum resistance and AI security',
    description: `No known quantum computer can break Ethereum today, and AI is speeding up bug finding. How the Ethereum Foundation is preparing. Ethlabs targets ${TARGET}.`,
  },
  'for-you': {
    path: '/for-you/',
    name: 'What to do',
    card: { title: 'Is your ETH quantum safe?', line: 'Nothing to do today. What changes for holders, developers and stakers.' },
    title: 'Is your ETH quantum safe? What to do now',
    description: "Holding ETH? For most holders, there's nothing to do today. What Ethereum's quantum resistance work means for holders, developers, node operators, stakers and custodians.",
  },
  roadmap: {
    path: '/plan/',
    name: 'The plan',
    card: { title: `Ethereum's post-quantum roadmap`, line: `Ethlabs target: ${TARGET}. The forks ahead and the open debates.` },
    title: `Ethereum post-quantum roadmap and Ethlabs' ${TARGET} target`,
    description: `Ethereum's post-quantum roadmap: Ethlabs' ${TARGET} target, progress toward it, the fork sequence to quantum resistance and the open debates, with sources.`,
  },
  transition: {
    path: '/transition/',
    name: 'Transition',
    card: { title: "Ethereum's move to post-quantum cryptography", line: 'Replacing ECDSA, BLS and KZG, and hardening code for the AI era.' },
    title: "Ethereum's move to post-quantum cryptography",
    description: 'How Ethereum plans to replace ECDSA, BLS and KZG with post-quantum cryptography and harden its code for the AI era, layer by layer, and where the work stands.',
  },
  updates: {
    path: '/updates/',
    name: 'Updates',
    card: { title: 'Post-quantum Ethereum updates', line: 'Decisions, research and announcements, newest first.' },
    title: 'Post-quantum Ethereum updates and decisions',
    description: 'Post-quantum Ethereum news since 7 September 2026, newest first: decisions, research, announcements and ecosystem updates, each with its sources.',
  },
  resources: {
    path: '/resources/',
    name: 'Resources',
    card: { title: 'Post-quantum Ethereum resources', line: 'Public calls, papers, code and recordings.' },
    title: 'Post-quantum Ethereum resources: calls, papers, videos',
    description: 'Post-quantum Ethereum resources on one page: upcoming public calls, official announcements, repositories and papers, and call recordings.',
  },
  events: {
    path: '/events/',
    name: 'Events',
    card: { title: 'Post-quantum Ethereum calls and events', line: 'Upcoming protocol calls, with a calendar feed.' },
    parent: 'resources',
    title: 'Post-quantum Ethereum events and public calls',
    description: 'Upcoming Ethereum protocol calls, every post-quantum call held, and past events such as the Cambridge research workshop, with a calendar feed.',
  },
  calendar: {
    path: '/calendar/',
    name: 'Calendar',
    card: { title: 'Post-quantum Ethereum calendar', line: 'Calls, events and milestones, week by week.' },
    parent: 'resources',
    title: 'Post-quantum Ethereum calendar: calls, events and milestones',
    description: 'Every post-quantum Ethereum call, event and milestone on one calendar, by week, fortnight or month, with times in UTC and your own time zone.',
  },
  library: {
    path: '/library/',
    name: 'Library',
    card: { title: `Post-quantum Ethereum specs, code and papers`, line: `${BRIEFS} dated briefs, each with its sources.` },
    parent: 'resources',
    title: 'Post-quantum Ethereum specs, code and papers',
    description: `Search ${BRIEFS} dated briefs on post-quantum Ethereum, from EIP-8141 to hash-based signatures and leanVM, plus the repositories and papers behind them.`,
  },
  videos: {
    path: '/videos/',
    name: 'Videos',
    card: { title: 'Post-quantum Ethereum videos', line: 'Working calls and workshop talks.' },
    parent: 'resources',
    title: 'Post-quantum Ethereum videos and recordings',
    description: 'Recordings of the post-quantum Ethereum working calls (PQ-CL, transaction signatures, interop, lean Ethereum) and of the Cambridge workshop talks.',
  },
  faq: {
    path: '/faq/',
    name: 'FAQ',
    card: { title: 'Questions on Ethereum, quantum computing and AI', line: 'When could a quantum computer break ECDSA? How does AI change security?' },
    title: 'Ethereum, quantum computing and AI: FAQ',
    description: `Answers on Ethereum and quantum computing: when quantum computers could break ECDSA, whether your ETH is at risk, Ethlabs' ${TARGET} target and what AI changes.`,
  },
  glossary: {
    path: '/glossary/',
    name: 'Glossary',
    card: { title: 'Post-quantum and AI security glossary', line: "Shor's algorithm, Q-day, ECDSA, ML-DSA, leanVM and more, in plain words." },
    title: 'Post-quantum cryptography glossary',
    description: "Plain definitions of the terms behind Ethereum's post-quantum and AI-era security: CRQC, Shor's algorithm, Q-day, ECDSA, ML-DSA, leanVM and more.",
  },
  // Protected page: its title and description are set in src/pages/cambridge.astro and repeated here
  // as written. Changes are suggested in content-review/suggestions.md.
  cambridge: {
    path: '/cambridge/',
    name: 'Cambridge workshop',
    card: { title: 'Post-Quantum Research Workshop, Cambridge', line: '10–12 October 2026: the agenda and the recordings.' },
    parent: 'events',
    title: 'Post-Quantum Research Workshop, Cambridge 2026 | pq.ethereum.org',
    description: 'Agenda for the 2nd Annual Post-Quantum Research Workshop in Cambridge, UK, 10 to 12 October 2026: three days of talks and workshops on hash-based signatures, SNARKs, formal verification and post-quantum Ethereum.',
  },
};

export const PAGE_IDS = Object.keys(PAGES) as PageId[];

/** /plan/ -> /plan.md, / -> /index.md */
export const markdownPath = (id: PageId) => (id === 'home' ? '/index.md' : `${PAGES[id].path.replace(/\/$/, '')}.md`);
/** The page's share image (src/pages/og/[page].png.ts). */
export const ogImage = (id: PageId) => `/og/${id}.png`;
/** The share image's alt text: the subject ("Post-quantum and AI security", which the image itself no
 *  longer carries), the words on it, and what the drawing shows. */
export const cardAlt = (card: PageMeta['card'], path: string) =>
  `Post-quantum and AI security. ${card.title}. ${card.line} pq.ethereum.org${path.replace(/\/$/, '')}. Beside it, a padlock with the Ethereum mark as its keyhole, inside an Ethereum-shaped field of hash bits.`;
export const ogAlt = (id: PageId) => cardAlt(PAGES[id].card, PAGES[id].path);

/** The arcade (/arcade/, the site's games). It is not indexed, so it is not one of PAGES: it has no
 *  Markdown twin, breadcrumb or llms entry. A link to it that is shared still has a title, a
 *  description and a card of its own (src/pages/og/arcade.png.ts). */
export const ARCADE = {
  path: '/arcade/',
  card: { title: 'PQAI Arcade', line: 'Three short games about post-quantum Ethereum.' },
  title: 'PQAI Arcade: three games about post-quantum Ethereum',
  description: "Q-Day, Relock and Quantum Defender: three short games about Ethereum's move to post-quantum cryptography. Play in the browser, on a keyboard or a phone.",
  image: '/og/arcade.png',
};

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
    // The protected Cambridge title keeps its own suffix.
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
