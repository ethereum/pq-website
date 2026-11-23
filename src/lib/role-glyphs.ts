// "For you" drawings, 48 x 48: thin single-colour lines in currentColor, drawn at 1px whatever the
// display size (vector-effect), with round caps, like the four layer drawings. One per role, and one
// per group built from the same parts. A `fill` part is the one solid detail a drawing may have.

const lit = (d: string) => `<path d="${d}" fill="currentColor" stroke="none"/>`;

/** One per role id in src/content/pqai/personas.json. */
export const ROLE_GLYPHS: Record<string, string> = {
  // A wallet with a key.
  holders: '<path d="M5 14h30v22H5z"/><path d="M5 20h30"/><path d="M27 23h8v6h-8z"/><circle cx="33" cy="38" r="4"/><path d="M37 38h8M42 38v3M45 38v3"/>',
  // A contract page with a seal.
  apps: '<path d="M10 5h19l8 8v29H10z"/><path d="M29 5v8h8"/><path d="M15 16h11M15 21h17M15 26h12"/><circle cx="30" cy="34" r="5"/><path d="M27 38.5l-2 5.5M33 38.5l2 5.5"/>',
  // Two keys on a ring.
  wallets: '<circle cx="15" cy="12" r="7"/><circle cx="24" cy="23" r="4.5"/><path d="M27.2 26.2L41 40M36.5 35.5l3-3M39.5 38.5l2.5-2.5"/><circle cx="11" cy="26" r="4.5"/><path d="M11 30.5V45M11 40.5h4M11 44h3"/>',
  // Stacked blocks with a bridge.
  rollups: '<path d="M4 31h12v12H4zM4 19h12v12H4zM32 31h12v12H32zM32 19h12v12H32z"/><path d="M16 23h16M16 23c4-8 12-8 16 0M20 23v-4M24 23v-5.5M28 23v-4"/>',
  // A plug and cable.
  infra: '<path d="M17 9h14v13H17z"/><path d="M21 9V3M27 9V3M20 22h8l-1 4h-6z"/><path d="M24 26v5c0 8-14 5-14 13"/>',
  // A small box with a status light.
  nodes: '<path d="M6 14h36v20H6z"/><path d="M11 24h14M11 28h14M11 20h14M10 34v4M38 34v4"/><circle cx="34" cy="24" r="3"/>' + lit('M34 21a3 3 0 1 1 0 6a3 3 0 1 1 0-6z'),
  // A validator stack with one lit slab.
  stakers: '<path d="M8 8h32v8H8zM8 32h32v8H8z"/>' + lit('M8 20h32v8H8z'),
  // A row of stacks.
  pools: '<path d="M3 30h12v6H3zM3 22h12v6H3zM3 14h12v6H3zM18 30h12v6H18zM18 22h12v6H18zM33 30h12v6H33zM33 22h12v6H33zM33 14h12v6H33zM3 40h42"/>',
  // A code bracket around a block.
  clients: '<path d="M14 9L6 24l8 15M34 9l8 15-8 15"/><path d="M17 17h14v14H17z"/>',
  // A key with a crown notch.
  admins: '<path d="M12 22v-6l3 3 3-4.5 3 4.5 3-3v6"/><circle cx="18" cy="30" r="7"/><circle cx="18" cy="30" r="2"/><path d="M25 30h19M38 30v5M43 30v4"/>',
  // A vault door.
  custody: '<path d="M5 5h38v38H5z"/><circle cx="24" cy="24" r="13"/><circle cx="24" cy="24" r="4"/><path d="M24 11v9M24 28v9M11 24h9M28 24h9M8 14v6M8 28v6"/>',
  // A hash tree.
  researchers: '<path d="M20 4h8v8h-8zM8 20h8v8H8zM32 20h8v8h-8zM2 36h8v8H2zM14 36h8v8h-8zM26 36h8v8h-8zM38 36h8v8h-8z"/><path d="M22 12l-8 8M26 12l8 8M10 28l-4 8M14 28l4 8M34 28l-4 8M38 28l4 8"/>',
  // A magnifier over a check mark.
  auditors: '<circle cx="20" cy="20" r="13"/><path d="M29.2 29.2L44 44M13 20.5l5 5 9-10"/>',
  // An open book.
  public: '<path d="M24 12C18 8 10 8 4 10v28c6-2 14-2 20 2 6-4 14-4 20-2V10c-6-2-14-2-20 2z"/><path d="M24 12v28M9 17h10M9 22h10M9 27h7M29 17h10M29 22h10M29 27h7"/>',
};

/** One per group, built from the role drawings' parts. */
export const GROUP_GLYPHS: Record<string, string> = {
  // Use: the wallet and key.
  use: ROLE_GLYPHS.holders,
  // Build: brackets around a contract page.
  build: '<path d="M10 9L4 24l6 15M38 9l6 15-6 15"/><path d="M15 9h14l5 5v24H15z"/><path d="M29 9v5h5M19 18h10M19 23h11M19 28h8"/>',
  // Run: a node box over a stack with one lit slab.
  run: '<path d="M8 6h32v14H8zM8 34h32v8H8z"/><circle cx="34" cy="13" r="3"/><path d="M12 11h12M12 15h12"/>' + lit('M8 24h32v8H8z'),
  // Hold keys for others: a vault door with a key.
  keys: '<path d="M5 5h30v30H5z"/><circle cx="20" cy="20" r="10"/><circle cx="20" cy="20" r="3"/><path d="M20 10v7M20 23v7M10 20h7M23 20h7"/><circle cx="36" cy="38" r="4"/><path d="M36 42v4M36 44h3"/>',
  // Study or secure: a magnifier over a hash tree.
  study: '<path d="M8 30h7v7H8zM20 30h7v7h-7zM14 18h7v7h-7z"/><path d="M15.5 25l-4 5M19.5 25l4 5"/><circle cx="32" cy="16" r="10"/><path d="M39 23l7 7M28 16l3 3 5-6"/>',
  // Follow: the open book.
  follow: ROLE_GLYPHS.public,
};

/** An inline <svg> for a drawing, sized by the caller's CSS. */
export function glyphSvg(inner: string, cls = 'role-il') {
  return `<svg class="${cls}" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${inner}</svg>`;
}
