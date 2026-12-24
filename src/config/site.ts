// Site-wide settings for Mission PQAI.
import { EXPLAINERS_ENABLED } from './explainers';
import { icon, type IconName } from '../lib/icons';

/** Visible "Last updated" date. Bump on material content edits only, never at build time. */
export const LAST_UPDATED = '2026-12-24';
export const LAST_UPDATED_DISPLAY = '24 Dec 2026';

/** The site's second version: a small countdown to the target, fixed at the bottom right of every page
 *  (src/components/pqai/Countdown.astro). `false` is the first version, without it. */
export const SHOW_COUNTDOWN = false;

/** One page in the navigation: what the reader gets there, and its icon (a Carbon icon, by name). */
export type NavItem = { id: string; label: string; desc: string; href: string; icon: IconName; external?: boolean };
export type NavGroup = { id: 'main' | 'resources' | 'more'; label: string; items: NavItem[] };

/** The top bar's first three links, after the logo (which is Home) and before the Resources menu and the "What to do" button. */
export const NAV_LINKS: NavItem[] = [
  { id: 'roadmap', label: 'The plan', desc: 'The 2027 target and what has to be done', href: '/plan/', icon: 'roadmap' },
  { id: 'updates', label: 'Updates', desc: 'Announcements and decisions', href: '/updates/', icon: 'list' },
  { id: 'transition', label: 'Transition', desc: 'Why the cryptography has to change', href: '/transition/', icon: 'locked' },
];

/** Resources: one page (/resources/) in the top bar. Its three fuller pages are in the footer. */
export const RESOURCES_PAGE = { id: 'resources', label: 'Resources', href: '/resources/' };
export const RESOURCES_MENU: NavItem[] = [
  { id: 'events', label: 'Events', desc: 'Public calls and workshops, including Cambridge', href: '/events/', icon: 'calendar' },
  { id: 'library', label: 'Library', desc: 'Specifications, repositories and papers, searchable', href: '/library/', icon: 'book' },
  { id: 'videos', label: 'Videos', desc: 'Talks, working calls and workshop recordings', href: '/videos/', icon: 'video' },
];

/** The FAQ: the last row of the top bar's Resources menu. In the footer it stays under "More". */
export const FAQ_PAGE: NavItem = { id: 'faq', label: 'FAQ', desc: 'Answers on quantum and AI risk', href: '/faq/', icon: 'help' };

/** The calendar: every call, event and milestone by week. In the Resources menu and the footer. */
export const CALENDAR_PAGE: NavItem = { id: 'calendar', label: 'Calendar', desc: 'Calls, events and milestones by week', href: '/calendar/', icon: 'calendar' };

/** The top bar's Resources menu, and the same three rows in the mobile menu: the Resources page,
 *  the calendar, the FAQ. */
export const RESOURCES_NAV: NavItem[] = [
  { id: RESOURCES_PAGE.id, label: RESOURCES_PAGE.label, desc: 'Events, documents and videos', href: RESOURCES_PAGE.href, icon: 'book' },
  CALENDAR_PAGE,
  FAQ_PAGE,
];

/** Pages kept out of the top bar (all but the FAQ): the footer's sitemap and the llms files. */
const NAV_MORE: NavItem[] = [
  FAQ_PAGE,
  { id: 'glossary', label: 'Glossary', desc: 'The terms behind the transition, in plain sentences', href: '/glossary/', icon: 'book' },
  { id: 'sources', label: 'Sources', desc: 'Where the updates come from, and when each source was last checked', href: '/library/#sources', icon: 'list' },
  ...(EXPLAINERS_ENABLED ? [{ id: 'learn', label: 'Explainers', desc: 'How each piece works, with interactive figures', href: '/learn/', icon: 'cube' as const }] : []),
  { id: 'strawmap', label: 'EF Protocol Roadmap', desc: 'The full Ethereum roadmap at strawmap.org', href: 'https://strawmap.org', external: true, icon: 'map' },
];

/** The one solid button in the top bar: `cta` is the button's text, `label` the page's name (sitemap, llms.txt). */
export const FOR_YOU = { id: 'for-you', label: 'What to do', cta: 'What to do', href: '/for-you/' };

/** Every page, in three groups: the footer's sitemap and the llms files. */
export const NAV_GROUPS: NavGroup[] = [
  { id: 'main', label: 'Mission', items: [...NAV_LINKS, { id: FOR_YOU.id, label: FOR_YOU.label, desc: 'What to do now, by who you are', href: FOR_YOU.href, icon: 'help' }] },
  { id: 'resources', label: 'Resources', items: [{ id: RESOURCES_PAGE.id, label: 'All resources', desc: 'Events, documents and videos on one page', href: RESOURCES_PAGE.href, icon: 'book' }, CALENDAR_PAGE, ...RESOURCES_MENU] },
  { id: 'more', label: 'More', items: NAV_MORE },
];

/** Pages that count as the Resources page in the menus: its own page, its three pages, and /cambridge/ (Events). */
export const RESOURCES_IDS = [RESOURCES_PAGE.id, ...RESOURCES_MENU.map((it) => it.id), 'cambridge'];

/** Pages that count as a row: /cambridge/ is Events. */
export const NAV_ALIAS: Record<string, string> = { cambridge: 'events' };

/** A menu row's icon as inline SVG: a Carbon icon at 20px (1.25px lines), currentColor. */
export const navIcon = (name: IconName, cls = 'nav-ic') => icon(name, { size: 20, class: cls });

/** A label in title case ("The Plan", "What To Do", "All Resources"), for the footer's links and the
 *  mobile menu's rows; the top bar keeps sentence case. Words already in capitals (FAQ, EF) stay as
 *  they are. */
export const titleCase = (s: string) => s.replace(/(^|\s)(\p{Ll})/gu, (_, sp, c) => sp + c.toUpperCase());
