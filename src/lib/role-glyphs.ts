// "What to do" picker drawings: one simple object per group, 24 x 24, 1.5px lines in currentColor.
// (The 14 role drawings were removed in round 7: the role rows start with the role name.)

/** The /for-you/ picker: one simple object per group on a 24 x 24 grid, at most six strokes, drawn at
 *  1.5px whatever the display size. Each must read at 32px. */
export const GROUP_GLYPHS: Record<string, string> = {
  // Use: a wallet (body, flap, clasp).
  use: '<path d="M3 8h18v12H3z"/><path d="M5 8V5h12v3"/><path d="M15 12h6v4h-6z"/>',
  // Build: a code bracket.
  build: '<path d="M8 6l-5 6 5 6"/><path d="M16 6l5 6-5 6"/><path d="M13.5 5l-3 14"/>',
  // Run: a server box (two units, a light on each, a slot).
  run: '<path d="M3 4h18v7H3z"/><path d="M3 13h18v7H3z"/><path d="M7 7.5h.01"/><path d="M7 16.5h.01"/><path d="M11 7.5h6"/>',
  // Hold keys for others: a vault door (frame, wheel, two spokes, hinge).
  keys: '<path d="M3 3h18v18H3z"/><path d="M12 7.5a4.5 4.5 0 1 1 0 9a4.5 4.5 0 1 1 0-9z"/><path d="M9 12h6"/><path d="M12 9v6"/><path d="M5 8v2.5M5 13.5V16"/>',
  // Study or secure: a magnifier.
  study: '<path d="M10.5 3.5a6.5 6.5 0 1 1 0 13a6.5 6.5 0 1 1 0-13z"/><path d="M15.4 15.4L21 21"/>',
  // Follow: an open book.
  follow: '<path d="M12 6.5C10 5 7 4.5 3 5v13c4-.5 7 0 9 1.5 2-1.5 5-2 9-1.5V5c-4-.5-7 0-9 1.5z"/><path d="M12 6.5v13"/>',
};

/** An inline <svg> for a drawing, sized by the caller's CSS. */
export function glyphSvg(inner: string, cls = 'role-il', size = 48) {
  return `<svg class="${cls}" viewBox="0 0 ${size} ${size}" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${inner}</svg>`;
}
