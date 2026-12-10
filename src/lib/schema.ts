// Structured data built from the collections: the public calls on /events/ (Event), the updates on
// /updates/ (ItemList) and the playlists on /videos/ (ItemList). The WebPage and breadcrumb nodes
// every page gets are in src/lib/seo.ts.
import type { EventRow } from './event-lists';
import { SITE } from './seo';

const ORGANIZER = { '@id': `${SITE}/#organization` };

/** A start with a time of day. A bare date marks an approximate date or a deadline, not a call. */
export const hasTime = (start?: string) => !!start && /T\d{2}:\d{2}/.test(start);

/** One Event per call with a start time. Calls are held online; their page is the location. */
export function callSchema(events: EventRow[]) {
  return events
    .filter((e) => hasTime(e.data.start))
    .map((e) => {
      const d = e.data;
      const page = d.forkcast ?? d.url;
      return {
        '@type': 'Event',
        '@id': `${SITE}/events/#${e.id}`,
        name: d.title,
        // A call read from the agenda issues has only its time as its line.
        description: /^\d{2}:\d{2} UTC$/.test(d.text) ? `A public Ethereum protocol call. Agenda: ${d.url}` : d.text,
        startDate: d.start,
        eventAttendanceMode: 'https://schema.org/OnlineEventAttendanceMode',
        eventStatus: 'https://schema.org/EventScheduled',
        location: { '@type': 'VirtualLocation', url: page },
        url: page,
        isAccessibleForFree: true,
        organizer: ORGANIZER,
      };
    });
}

/** The updates as a list, newest first (src/lib/updates.ts: the record's entries and the posts read
 *  from feeds), each item linking to its row on /updates/. */
export function recordSchema(entries: { id: string; title: string }[]) {
  return {
    '@type': 'ItemList',
    '@id': `${SITE}/updates/#record`,
    name: 'Post-quantum Ethereum updates',
    itemListOrder: 'https://schema.org/ItemListOrderDescending',
    numberOfItems: entries.length,
    itemListElement: entries.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.title, url: `${SITE}/updates/#${c.id}` })),
  };
}

/** The playlists on /videos/. */
export function playlistSchema(cards: { title: string; href: string }[]) {
  return {
    '@type': 'ItemList',
    '@id': `${SITE}/videos/#playlists`,
    name: 'Post-quantum Ethereum playlists',
    numberOfItems: cards.length,
    itemListElement: cards.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.title, url: c.href })),
  };
}
