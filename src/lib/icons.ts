// The site's icons: IBM Carbon (@carbon/icons, Apache-2.0), inlined at build time from the 32px
// artwork and drawn in currentColor. Add an icon by importing its SVG here and naming it in ICONS.
// The isometric group drawings, the claim marks and the status marks are the site's own drawings
// (src/lib/group-icons.ts, src/lib/glyphs.ts, src/lib/reader-groups.ts), not icons from this set.
import arrowDown from '@carbon/icons/svg/32/arrow--down.svg?raw';
import arrowRight from '@carbon/icons/svg/32/arrow--right.svg?raw';
import arrowUpRight from '@carbon/icons/svg/32/arrow--up-right.svg?raw';
import book from '@carbon/icons/svg/32/book.svg?raw';
import calendar from '@carbon/icons/svg/32/calendar.svg?raw';
import checkmarkOutline from '@carbon/icons/svg/32/checkmark--outline.svg?raw';
import chevronDown from '@carbon/icons/svg/32/chevron--down.svg?raw';
import close from '@carbon/icons/svg/32/close.svg?raw';
import cube from '@carbon/icons/svg/32/cube.svg?raw';
import email from '@carbon/icons/svg/32/email.svg?raw';
import help from '@carbon/icons/svg/32/help.svg?raw';
import link from '@carbon/icons/svg/32/link.svg?raw';
import list from '@carbon/icons/svg/32/list.svg?raw';
import github from '@carbon/icons/svg/32/logo--github.svg?raw';
import locked from '@carbon/icons/svg/32/locked.svg?raw';
import map from '@carbon/icons/svg/32/map.svg?raw';
import roadmap from '@carbon/icons/svg/32/roadmap.svg?raw';
import rotateClockwise from '@carbon/icons/svg/32/rotate--clockwise.svg?raw';
import rotateCounterclockwise from '@carbon/icons/svg/32/rotate--counterclockwise.svg?raw';
import search from '@carbon/icons/svg/32/search.svg?raw';
import table from '@carbon/icons/svg/32/table.svg?raw';
import task from '@carbon/icons/svg/32/task.svg?raw';
import video from '@carbon/icons/svg/32/video.svg?raw';
import volumeMute from '@carbon/icons/svg/32/volume--mute.svg?raw';
import volumeUp from '@carbon/icons/svg/32/volume--up.svg?raw';

const ICONS = {
  'arrow-down': arrowDown, 'arrow-right': arrowRight, 'arrow-up-right': arrowUpRight, book, calendar, 'checkmark-outline': checkmarkOutline, 'chevron-down': chevronDown, close, cube, email, github, help, link, list, locked, map, roadmap,
  'rotate-clockwise': rotateClockwise, 'rotate-counterclockwise': rotateCounterclockwise,
  search, table, task, video, 'volume-mute': volumeMute, 'volume-up': volumeUp,
} as const;
export type IconName = keyof typeof ICONS;

/** A Carbon icon as inline SVG: `size` px square (the CSS class can resize it), currentColor, decorative. */
export function icon(name: IconName, opts: { size?: number; class?: string } = {}) {
  const { size = 16, class: cls } = opts;
  const inner = ICONS[name].replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '').replace(/<title>[\s\S]*?<\/title>/, '');
  return `<svg${cls ? ` class="${cls}"` : ''} width="${size}" height="${size}" viewBox="0 0 32 32" fill="currentColor" aria-hidden="true" focusable="false">${inner}</svg>`;
}
