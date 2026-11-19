// Site-wide settings for Mission PQAI.

/** Visible "Last updated" date. Bump on material content edits only, never at build time. */
export const LAST_UPDATED = '2026-11-19';
export const LAST_UPDATED_DISPLAY = 'November 19, 2026';

/** The five pages, in nav order. */
export const NAV_PAGES = [
  { id: 'transition', label: 'Transition', href: '/transition/' },
  { id: 'roadmap', label: 'Roadmap', href: '/roadmap/' },
  { id: 'record', label: 'Record', href: '/record/' },
  { id: 'resources', label: 'Resources', href: '/resources/' },
  { id: 'faq', label: 'FAQ', href: '/faq/' },
] as const;
