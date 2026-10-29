// Single source of truth for the Cambridge workshop's dates and header promotion.

/** Set to false to remove the "Cambridge Workshop" button from the site header. */
export const SHOW_CAMBRIDGE_CTA = true;

export const CAMBRIDGE_PATH = '/cambridge/';

/**
 * Event window in Europe/London local time (BST, UTC+1, in October 2026).
 * After `end` the registration form is hidden and the "now" UI is switched off.
 */
export const EVENT_WINDOW = {
  start: '2026-10-10T08:30:00+01:00',
  end: '2026-10-12T20:30:00+01:00',
} as const;

/** The organisers' agenda grid. Must stay shared as "anyone with the link can view". */
export const AGENDA_SHEET = {
  id: '1d3hOLvXxjUyHTgPSt5tY1y9tFKhYAuYxw4yqqk5W9YE',
  gid: '2072670673',
} as const;

/** YouTube playlist of the workshop recordings, linked from the agenda and from each recorded session. */
export const RECORDINGS_PLAYLIST_ID = 'PLRfhczdwmPMs';
export const RECORDINGS_URL = `https://www.youtube.com/playlist?list=${RECORDINGS_PLAYLIST_ID}`;

/** A session's recording, opened inside the playlist so the next talk plays after it. */
export const recordingUrl = (videoId: string) => `https://www.youtube.com/watch?v=${videoId}&list=${RECORDINGS_PLAYLIST_ID}`;
