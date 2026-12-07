// Single-colour line drawings, all in currentColor, shared by the server components and the
// client islands. Sources: pqai-handoff/illustrations/ (c-* claim marks, the four layer il-* drawings and eth-line).

/** Claim marks, 20 x 20. Each one says what kind of claim an entry is. */
export const CLAIM_MARKS: Record<string, string> = {
  live: '<circle cx="10" cy="10" r="7.5" fill="currentColor"/>',
  decision: '<rect x="3" y="3" width="14" height="14" fill="currentColor"/>',
  proposal: '<circle cx="10" cy="10" r="7" fill="none" stroke="currentColor" stroke-width="2"/><path d="M10 3a7 7 0 0 0 0 14z" fill="currentColor"/>',
  prototype: '<path d="M10 2.8 18 16.6H2z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  specified: '<rect x="3" y="3" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"/><path d="M6.2 10.2 8.9 12.9 13.9 7.2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square"/>',
  session: '<circle cx="10" cy="10" r="7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-dasharray="2.6 2.4"/>',
  position: '<circle cx="10" cy="10" r="7" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="10" cy="10" r="2.6" fill="currentColor"/>',
  target: '<circle cx="10" cy="10" r="8" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="10" cy="10" r="4" fill="none" stroke="currentColor" stroke-width="1.8"/>',
  checkpoint: '<path d="M10 2 18 10 10 18 2 10z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  declined: '<path d="M4 4 16 16M16 4 4 16" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" fill="none"/>',
  reference: '<rect x="3.5" y="3.5" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2"/>',
};

export function claimSvg(claim: string, cls = 'claim-mark') {
  return `<svg class="${cls}" data-claim="${claim}" viewBox="0 0 20 20" aria-hidden="true" focusable="false">${CLAIM_MARKS[claim] ?? ''}</svg>`;
}

/** Layer illustrations, 64 x 64, drawn as thin lines in currentColor. */
export const LAYER_ILLUSTRATIONS: Record<string, string> = {
  key: '<circle cx="20" cy="32" r="12"/><circle cx="20" cy="32" r="3.5"/><path d="M32 32H58M46 32v9M54 32v6"/>',
  merge: '<circle cx="8" cy="10" r="4"/><circle cx="8" cy="25" r="4"/><circle cx="8" cy="40" r="4"/><circle cx="8" cy="55" r="4"/><path d="M12 10C30 10 30 32 44 32M12 25C26 25 30 32 44 32M12 40C26 40 30 32 44 32M12 55C30 55 30 32 44 32"/><rect x="44" y="24" width="16" height="16"/>',
  grid: '<rect x="6" y="6" width="52" height="52"/><path d="M6 23.3H58M6 40.6H58M23.3 6V58M40.6 6V58"/><rect x="26.5" y="26.5" width="11" height="11" fill="currentColor"/><rect x="43.8" y="9.2" width="11" height="11" fill="currentColor"/><rect x="9.2" y="43.8" width="11" height="11" fill="currentColor"/>',
  proof: '<path d="M22 8C12 8 16 30 6 32C16 34 12 56 22 56M42 8C52 8 48 30 58 32C48 34 52 56 42 56M23 33l7 7 12-15"/>',
};

/** The Ethereum line mark, 256 x 417. */
export const ETH_LINE =
  '<g fill="none" stroke="currentColor" stroke-width="18" stroke-linejoin="round" stroke-linecap="round"><path d="M128 6 L6 212 L128 284 L250 212 Z"/><path d="M128 6 V284"/><path d="M6 212 L128 156 L250 212"/><path d="M6 238 L128 310 L250 238 L128 411 Z"/><path d="M128 310 V411"/></g>';
