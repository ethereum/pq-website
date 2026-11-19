// Single-colour line drawings, all in currentColor, shared by the server components and the
// client islands. Sources: pqai-handoff/illustrations/ (c-* claim marks and eth-line).

/** Claim marks, 20 x 20. Each one says what kind of claim an entry is. */
export const CLAIM_MARKS: Record<string, string> = {
  live: '<circle cx="10" cy="10" r="7.5" fill="currentColor"/>',
  decision: '<rect x="3" y="3" width="14" height="14" fill="currentColor"/>',
  proposal: '<circle cx="10" cy="10" r="7" fill="none" stroke="currentColor" stroke-width="2"/><path d="M10 3a7 7 0 0 0 0 14z" fill="currentColor"/>',
  prototype: '<path d="M10 2.8 18 16.6H2z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  session: '<circle cx="10" cy="10" r="7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-dasharray="2.6 2.4"/>',
  position: '<circle cx="10" cy="10" r="7" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="10" cy="10" r="2.6" fill="currentColor"/>',
  target: '<circle cx="10" cy="10" r="8" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="10" cy="10" r="4" fill="none" stroke="currentColor" stroke-width="1.8"/>',
  checkpoint: '<path d="M10 2 18 10 10 18 2 10z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  declined: '<path d="M4 4 16 16M16 4 4 16" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" fill="none"/>',
  reference: '<rect x="3.5" y="3.5" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2"/>',
};

export function claimSvg(claim: string, cls = 'claim-mark') {
  return `<svg class="${cls}" viewBox="0 0 20 20" aria-hidden="true" focusable="false">${CLAIM_MARKS[claim] ?? ''}</svg>`;
}

/** The Ethereum line mark, 256 x 417. */
export const ETH_LINE =
  '<g fill="none" stroke="currentColor" stroke-width="18" stroke-linejoin="round" stroke-linecap="round"><path d="M128 6 L6 212 L128 284 L250 212 Z"/><path d="M128 6 V284"/><path d="M6 212 L128 156 L250 212"/><path d="M6 238 L128 310 L250 238 L128 411 Z"/><path d="M128 310 V411"/></g>';
