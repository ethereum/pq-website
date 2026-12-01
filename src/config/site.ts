// Site-wide settings for Mission PQAI.
import { EXPLAINERS_ENABLED } from './explainers';
import { icon, type IconName } from '../lib/icons';

/** Visible "Last updated" date. Bump on material content edits only, never at build time. */
export const LAST_UPDATED = '2026-11-25';
export const LAST_UPDATED_DISPLAY = '25 Nov 2026';

/** One row in a menu: a page, what the reader gets there, and its icon (a Carbon icon, by name). */
export type NavItem = { id: string; label: string; desc: string; href: string; icon: IconName; external?: boolean };
export type NavGroup = { id: 'learn' | 'progress' | 'resources'; label: string; items: NavItem[] };

/** The navigation: three menus of up to three rows (Explainers is listed only while EXPLAINERS_ENABLED), used by the top bar, the mobile sheet, the footer
 *  sitemap, the homepage's "Where to go next" and the page header labels. */
export const NAV_GROUPS: NavGroup[] = [
  {
    id: 'learn',
    label: 'Learn',
    items: [
      { id: 'transition', label: 'What is changing', desc: 'Why the cryptography has to change, layer by layer', href: '/transition/', icon: 'locked' },
      ...(EXPLAINERS_ENABLED ? [{ id: 'learn', label: 'Explainers', desc: 'How each piece works, with interactive figures', href: '/learn/', icon: 'cube' as const }] : []),
      { id: 'faq', label: 'FAQ', desc: 'Plain answers on quantum risk and AI-era security', href: '/faq/', icon: 'help' },
    ],
  },
  {
    id: 'progress',
    label: 'Progress',
    items: [
      { id: 'roadmap', label: 'Roadmap', desc: 'The 2028 target, the 2029 deadline and what has to be proven', href: '/roadmap/', icon: 'roadmap' },
      { id: 'updates', label: 'Updates', desc: 'Official announcements and the record of decisions', href: '/updates/', icon: 'list' },
      { id: 'events', label: 'Events', desc: 'Public calls and workshops, including Cambridge', href: '/events/', icon: 'calendar' },
    ],
  },
  {
    id: 'resources',
    label: 'Resources',
    items: [
      { id: 'library', label: 'Library', desc: 'Specifications, repositories and papers, searchable', href: '/library/', icon: 'book' },
      { id: 'videos', label: 'Videos', desc: 'Talks, working calls and workshop recordings', href: '/videos/', icon: 'video' },
      { id: 'strawmap', label: 'Protocol roadmap', desc: 'The full Ethereum roadmap at strawmap.org', href: 'https://strawmap.org', external: true, icon: 'map' },
    ],
  },
];

/** The one solid button in the top bar: `cta` is the button's text, `label` the page's name (sitemap, llms.txt). */
export const FOR_YOU = { id: 'for-you', label: 'What to do', cta: 'What can I do?', href: '/for-you/' };

/** Pages that count as a row: the explainer pages are Explainers, /cambridge/ is Events. */
export const NAV_ALIAS: Record<string, string> = { cambridge: 'events' };

/** The group and row a page belongs to, from its activeNav id. */
export function navPlace(activeNav: string) {
  const id = NAV_ALIAS[activeNav] ?? activeNav;
  for (const g of NAV_GROUPS) for (const it of g.items) if (it.id === id) return { group: g, item: it };
  return undefined;
}

/** "Learn / Explainers": the small label above a page title. */
export const navLabel = (activeNav: string, fallback: string) => {
  const at = navPlace(activeNav);
  return at ? `${at.group.label} / ${at.item.label}` : fallback;
};

/** A menu row's icon as inline SVG: a Carbon icon at 20px (1.25px lines), currentColor. */
export const navIcon = (name: IconName, cls = 'nav-ic') => icon(name, { size: 20, class: cls });
