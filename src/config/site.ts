// Site-wide settings for Mission PQAI.

/** Visible "Last updated" date. Bump on material content edits only, never at build time. */
export const LAST_UPDATED = '2026-11-23';
export const LAST_UPDATED_DISPLAY = 'November 23, 2026';

export type NavLink = { id: string; label: string; href: string };
export type NavGroup = { id: string; label: string; children: NavLink[] };

/** Main navigation, in order. A group renders as a dropdown. */
export const NAV: (NavLink | NavGroup)[] = [
  { id: 'for-you', label: 'For you', href: '/for-you/' },
  { id: 'transition', label: 'Transition', href: '/transition/' },
  { id: 'roadmap', label: 'Roadmap', href: '/roadmap/' },
  { id: 'updates', label: 'Updates', href: '/updates/' },
  {
    id: 'content',
    label: 'Content',
    children: [
      { id: 'events', label: 'Events', href: '/events/' },
      { id: 'videos', label: 'Videos', href: '/videos/' },
      { id: 'learn', label: 'Explainers', href: '/learn/' },
      { id: 'library', label: 'Library', href: '/library/' },
    ],
  },
  { id: 'faq', label: 'FAQ', href: '/faq/' },
];

/** The external protocol roadmap, last item in the nav. */
export const PROTOCOL_ROADMAP = { label: 'Protocol Roadmap', href: 'https://strawmap.org' };

/** Pages that belong to a nav group, so the group shows as active on them. */
export const NAV_PARENT: Record<string, string> = { events: 'content', videos: 'content', library: 'content', learn: 'content', cambridge: 'content' };
