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
