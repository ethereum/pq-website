// Words the page scripts write into the page (labels that change, messages, generated buttons).
// BaseLayout renders them as data-t-* attributes on hidden [data-ui-text] elements, so the translated pages carry them in
// their own language (integrations/i18n.mjs), and the scripts read them with pqUi() (src/ui-globals.d.ts). A script never
// holds copy as a string literal. {name} marks a value filled in by the script; keep it in translations.
// UI_CTX: words that need their own translation where the same English means something else (the
// pagination "Next" is not an event's "Next"); rendered with data-i18n-ctx, keyed `<ctx>::<text>`.

export const UI = {
  menu: 'Menu',
  closeMenu: 'Close menu',
  held: 'Held',
  next: 'Next',
  passed: 'Time passed; outcome not yet confirmed',
  outcome: 'Outcome',
  today: 'Today, {date}',
  subscribeError: "Sign-up isn't working right now. Try again later.",
  showing: 'Showing {shown} of {total}',
  showingFrom: 'Showing {shown} of {total} (from {all})',
  noBriefs: 'No briefs match',
  noBriefsHelp: 'No briefs match these filters. Clear the search or choose All.',
  showMore: 'Show {n} more',
  filterType: 'Type: {value}',
  filterLane: 'Lane: {value}',
  filterClaim: 'Claim: {value}',
  filters: 'Filters',
  filtersSet: 'Filters, {n} set',
  removeFilter: 'Remove filter: {filter}',
  previousPage: 'Previous page',
  page: 'Page {n}',
  nextPage: 'Next page',
  textToCopy: 'Text to copy',
  selectToCopy: 'Selected. Press Ctrl+C or ⌘C to copy',
  linkCopied: 'Link copied',
  close: 'Close',
  statusAsOf: 'Status, {date}',
  laneAndType: 'Lane and type',
  documentLabel: 'Document: {value}',
  dated: 'Dated',
  update: 'Update',
  caveat: 'Caveat',
  moveForward: 'What would move it forward',
  byAuthor: 'By {author}',
  forkcastCalls: 'Calls on Forkcast',
  howItWorks: 'How it works',
  appearsIn: 'Appears in',
  fullPage: 'See full page',
  themeSystem: 'Theme: system',
  themeLight: 'Theme: light',
  themeDark: 'Theme: dark',
  defTitle: 'Quantum Defender',
  defLevel: 'Level {n}',
  defScore: 'Score {n}',
  defLives: 'Lives {n}',
  defBest: 'Best {n}',
  defStart: 'Press space to play',
  defKeys: 'Arrow keys move. Space fires. Esc closes.',
  defOver: 'Game over',
  defWon: 'All three levels cleared',
  defAgain: 'Press space to play again',
  defStartTouch: 'Tap to play',
  defKeysTouch: 'Drag to move. Hold to fire.',
  defAgainTouch: 'Tap to play again',
  defCombo: 'Combo x{n}',
  defVersion: 'Version',
  defV1: 'V1',
  defV2: 'V2',
  defV3: 'V3',
  defBonus: 'Bonus {n}',
  defReinforcements: 'Reinforcements',
  defTagline: 'The post-quantum threat affects everyone. Ethereum is ahead.',
  defCtaDo: 'What to do',
  defCtaPlan: 'The plan',
} as const;

export const UI_CTX = {
  pagination: { prev: 'Prev', nextButton: 'Next' },
} as const;

type CtxKeys = { [C in keyof typeof UI_CTX]: keyof (typeof UI_CTX)[C] }[keyof typeof UI_CTX];
export type UiKey = keyof typeof UI | CtxKeys;

const kebab = (k: string) => k.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
const attrsOf = (o: Record<string, string>) => Object.fromEntries(Object.entries(o).map(([k, v]) => [`data-t-${kebab(k)}`, v]));
/** The hidden elements that carry the words (BaseLayout): the main set, then one per context. */
export const uiBlocks = () => [
  { ctx: undefined, attrs: attrsOf(UI) },
  ...Object.entries(UI_CTX).map(([ctx, o]) => ({ ctx, attrs: attrsOf(o) })),
];
