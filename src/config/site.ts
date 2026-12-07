// Site-wide settings for Mission PQAI.
import { EXPLAINERS_ENABLED } from './explainers';
import { icon, type IconName } from '../lib/icons';

/** Visible "Last updated" date. Bump on material content edits only, never at build time. */
export const LAST_UPDATED = '2026-11-25';
export const LAST_UPDATED_DISPLAY = '25 Nov 2026';

/** The site's second version: a small countdown to the target, fixed at the bottom right of every page
 *  (src/components/pqai/Countdown.astro). `false` is the first version, without it. */
export const SHOW_COUNTDOWN = true;

/** One page in the navigation: what the reader gets there, and its icon (a Carbon icon, by name). */
export type NavItem = { id: string; label: string; desc: string; href: string; icon: IconName; external?: boolean };
export type NavGroup = { id: 'main' | 'resources' | 'more'; label: string; items: NavItem[] };

/** The top bar's three links, after the logo (which is Home) and before Resources and the "What to do" button.
 *  "The plan" is /roadmap/; /transition/ also counts as The plan (NAV_ALIAS). */
export const NAV_LINKS: NavItem[] = [
  { id: 'roadmap', label: 'The plan', desc: 'The 2027 target and what has to be proven', href: '/roadmap/', icon: 'roadmap' },
  { id: 'updates', label: 'News', desc: 'Official announcements and the record of decisions', href: '/updates/', icon: 'list' },
  { id: 'developments', label: 'Developments', desc: 'The engineering work, in plain English or technical detail', href: '/developments/', icon: 'table' },
];

/** What is changing: out of the top bar, counted as The plan, still in the footer's sitemap. */
const TRANSITION: NavItem = { id: 'transition', label: 'What is changing', desc: 'Why the cryptography has to change, layer by layer', href: '/transition/', icon: 'locked' };

/** Resources: one page (/resources/) in the top bar. Its three fuller pages are in the footer. */
export const RESOURCES_PAGE = { id: 'resources', label: 'Resources', href: '/resources/' };
export const RESOURCES_MENU: NavItem[] = [
  { id: 'events', label: 'Events', desc: 'Public calls and workshops, including Cambridge', href: '/events/', icon: 'calendar' },
  { id: 'library', label: 'Library', desc: 'Specifications, repositories and papers, searchable', href: '/library/', icon: 'book' },
  { id: 'videos', label: 'Videos', desc: 'Talks, working calls and workshop recordings', href: '/videos/', icon: 'video' },
];

/** Pages kept out of the top bar: in the footer's sitemap and the llms files only. */
const NAV_MORE: NavItem[] = [
  { id: 'faq', label: 'FAQ', desc: 'Plain answers on quantum risk and AI-era security', href: '/faq/', icon: 'help' },
  ...(EXPLAINERS_ENABLED ? [{ id: 'learn', label: 'Explainers', desc: 'How each piece works, with interactive figures', href: '/learn/', icon: 'cube' as const }] : []),
  { id: 'strawmap', label: 'EF Protocol Roadmap', desc: 'The full Ethereum roadmap at strawmap.org', href: 'https://strawmap.org', external: true, icon: 'map' },
];

/** The one solid button in the top bar: `cta` is the button's text, `label` the page's name (sitemap, llms.txt). */
export const FOR_YOU = { id: 'for-you', label: 'What to do', cta: 'What to do', href: '/for-you/' };

/** Every page, in three groups: the footer's sitemap and the llms files. */
export const NAV_GROUPS: NavGroup[] = [
  { id: 'main', label: 'Mission', items: [NAV_LINKS[0], TRANSITION, ...NAV_LINKS.slice(1), { id: FOR_YOU.id, label: FOR_YOU.label, desc: 'What to do now, by who you are', href: FOR_YOU.href, icon: 'help' }] },
  { id: 'resources', label: 'Resources', items: [{ id: RESOURCES_PAGE.id, label: 'All resources', desc: 'Events, documents and videos on one page', href: RESOURCES_PAGE.href, icon: 'book' }, ...RESOURCES_MENU] },
  { id: 'more', label: 'More', items: NAV_MORE },
];

/** Pages that count as Resources in the top bar: its own page, its three pages, and /cambridge/ (Events). */
export const RESOURCES_IDS = [RESOURCES_PAGE.id, ...RESOURCES_MENU.map((it) => it.id), 'cambridge'];

/** Pages that count as a row: /cambridge/ is Events, /transition/ is The plan. */
export const NAV_ALIAS: Record<string, string> = { cambridge: 'events', transition: 'roadmap' };

/** A menu row's icon as inline SVG: a Carbon icon at 20px (1.25px lines), currentColor. */
export const navIcon = (name: IconName, cls = 'nav-ic') => icon(name, { size: 20, class: cls });
