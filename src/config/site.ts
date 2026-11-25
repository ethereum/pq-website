// Site-wide settings for Mission PQAI.
import { EXPLAINERS_ENABLED } from './explainers';

/** Visible "Last updated" date. Bump on material content edits only, never at build time. */
export const LAST_UPDATED = '2026-11-25';
export const LAST_UPDATED_DISPLAY = '25 Nov 2026';

/** One row in a menu: a page, what the reader gets there, and its icon (24 x 24, at most six strokes). */
export type NavItem = { id: string; label: string; desc: string; href: string; icon: string; external?: boolean };
export type NavGroup = { id: 'learn' | 'progress' | 'resources'; label: string; items: NavItem[] };

/** The navigation: three menus of up to three rows (Explainers is listed only while EXPLAINERS_ENABLED), used by the top bar, the mobile sheet, the footer
 *  sitemap, the homepage's "Where to go next" and the page header labels. */
export const NAV_GROUPS: NavGroup[] = [
  {
    id: 'learn',
    label: 'Learn',
    items: [
      { id: 'transition', label: 'What is changing', desc: 'Why the cryptography has to change, layer by layer', href: '/transition/', icon: '<path d="M5 11h14v10H5z"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/><path d="M12 15v2"/>' },
      ...(EXPLAINERS_ENABLED ? [{ id: 'learn', label: 'Explainers', desc: 'How each piece works, with interactive figures', href: '/learn/', icon: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M4 7.5l8 4.5 8-4.5"/><path d="M12 12v9"/>' }] : []),
      { id: 'faq', label: 'FAQ', desc: 'Plain answers on quantum risk and AI-era security', href: '/faq/', icon: '<path d="M3 3h18v18H3z"/><path d="M9.5 9.2a2.5 2.5 0 1 1 3.6 2.2c-.7.4-1.1 1-1.1 1.7v.6"/><path d="M12 17h.01"/>' },
    ],
  },
  {
    id: 'progress',
    label: 'Progress',
    items: [
      { id: 'roadmap', label: 'Roadmap', desc: 'The 2028 target, the 2029 deadline and what has to be proven', href: '/roadmap/', icon: '<path d="M7 16V3"/><path d="M7 4h11l-2.5 3.5L18 11H7"/><path d="M3 21c3-3 6-4 9-3.5s6 .5 9-1.5"/>' },
      { id: 'updates', label: 'Updates', desc: 'Official announcements and the record of decisions', href: '/updates/', icon: '<path d="M4 7h.01"/><path d="M8 7h12"/><path d="M8 12h12"/><path d="M8 17h8"/>' },
      { id: 'events', label: 'Events', desc: 'Public calls and workshops, including Cambridge', href: '/events/', icon: '<path d="M3 5h18v16H3z"/><path d="M3 10h18"/><path d="M8 3v4"/><path d="M16 3v4"/>' },
    ],
  },
  {
    id: 'resources',
    label: 'Resources',
    items: [
      { id: 'library', label: 'Library', desc: 'Specifications, repositories and papers, searchable', href: '/library/', icon: '<path d="M4 4h3v16H4z"/><path d="M9 4h3v16H9z"/><path d="M14.4 5.1l2.9-.8 3.9 15-2.9.8z"/>' },
      { id: 'videos', label: 'Videos', desc: 'Talks, working calls and workshop recordings', href: '/videos/', icon: '<path d="M3 5h18v14H3z"/><path d="M10 9v6l5-3z"/>' },
      { id: 'strawmap', label: 'Protocol roadmap', desc: 'The full Ethereum roadmap at strawmap.org', href: 'https://strawmap.org', external: true, icon: '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14"/><path d="M15 6v8"/><path d="M14 20l5-5"/><path d="M15.5 15H19v3.5"/>' },
    ],
  },
];

/** The one solid button in the top bar. */
export const FOR_YOU = { id: 'for-you', label: 'What to do', href: '/for-you/' };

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

/** An icon as inline SVG: 24 x 24 grid, 1.5px line, round caps and joins, currentColor. */
export const navIcon = (inner: string, cls = 'nav-ic') =>
  `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${inner}</svg>`;
