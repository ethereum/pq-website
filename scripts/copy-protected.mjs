// What `npm run lint:copy` leaves alone (docs/content-style.md, "Scope"). Changes to this text are
// suggested in content-review/suggestions.md, never made directly.
import { readFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');

/** Pages skipped whole: /cambridge/ (protected), the explainer drafts (their author's text), and the
 *  internal design and figure review pages (not Mission PQAI copy). Shared chrome on these pages is
 *  checked on every other page. */
export const EXCLUDED_PAGES = ['cambridge', 'learn/frame-transactions', 'learn/leanvm', 'design', 'dev'];

/** The 14 original FAQ questions and answers, their category titles and the disclaimer, read from
 *  src/data/faq.ts so the list can never drift from the source. An answer's paragraphs (a blank
 *  line apart) are listed one by one, as the page shows them. */
function faqStrings() {
  const src = read('src/data/faq.ts');
  const out = [];
  for (const m of src.matchAll(/\b(?:question|answer|title):\s*(['"`])((?:\\.|(?!\1)[^\\])*)\1/g)) out.push(...m[2].replace(/\\n/g, '\n').replace(/\\(.)/g, '$1').split(/\n{2,}/));
  const d = src.match(/faqDisclaimer\s*=\s*`([\s\S]*?)`/);
  if (d) out.push(d[1]);
  return out;
}

/** The original tagline and the original Overview and Protocol layers text on /transition/. */
const ORIGINAL = [
  'Securing the protocol for the next century and beyond.',
  'Ethereum is designed to serve as resilient, self-sovereign infrastructure — not for decades, but for centuries. Security is one of its non-negotiable properties: things must do what they claim to do, no more and no less. That commitment extends to ensuring Ethereum can withstand fundamental shifts in how the universe processes information.',
  'Quantum computing will eventually break the public-key cryptography that secures ownership, authentication, and consensus across all digital systems. We do not believe a cryptographically relevant quantum computer is imminent. But migrating a decentralized, global protocol takes years of coordination, engineering, and formal verification. The work must begin well before the threat arrives.',
  "Ethereum's approach is grounded in cryptographic agility — the ability to upgrade core primitives without destabilizing the network — and in treating this transition as an opportunity to strengthen the protocol's security, simplicity, and decentralization.",
  "This page outlines the post-quantum work underway across the Ethereum protocol, maintained by the Post-Quantum team within the Ethereum Foundation's Protocol cluster.",
  'Post-quantum considerations touch every layer of the Ethereum protocol. The transition is not a single event — it is a coordinated, multi-layer migration that will unfold over years.',
  'Execution Layer: user accounts',
  'Consensus Layer',
  'Data Layer',
  'Protocol layers',
  // The three layers' text inside the expandable boxes, simplified on 10 Dec 2026 at the PQ team's
  // request: the paragraphs and status lines, as in src/data/transition.ts.
  'Frame transactions let accounts use new signature schemes, including post-quantum signatures. Users can upgrade gradually.',
  'Wallets need to retire old keys safely. Apps must also address places where those old signatures would still be accepted.',
  'Frames is scheduled for Hegotá. The migration proposals are still being tested.',
  'The plan replaces today’s validator signatures with post-quantum signatures. These larger signatures need new ways to keep the network efficient.',
  'leanVM would combine many signatures into one proof. PQ Orbit uses individual post-quantum signatures for the Izar upgrade. Stateful validator keys also need safeguards against reusing one-time signatures.',
  "PQ Orbit is scheduled for Izar. PQ Orbit's final parameters and the Izar activation date are still open.",
  'Ethereum plans to replace today’s blob commitments with post-quantum alternatives. This would protect how the network checks that blob data is available.',
  'The design and rollout are still being developed.',
  // The three roadmap notes: fork letters and milestones updated from strawmap.org (27 Nov 2026) at the
  // PQ team's request; the rest of each layer's text is the original.
  'Roadmap: leanSPHINCS frames (H*) → leanSPHINCS aggregation (I*) → PQAI L1 (J*)',
  'Roadmap: leanXMSS registrations (H*) → leanXMSS attestations (I*) → PQAI L1 (J*)',
  'Roadmap: leanDA sampling (I*) → PQAI L1 (J*)',
];

const norm = (s) => s.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
/** Every protected string, normalized (tags dropped, whitespace collapsed), longest first. */
export const PROTECTED = [...faqStrings(), ...ORIGINAL].map(norm).filter(Boolean).sort((a, b) => b.length - a.length);

/** Titles of official posts outside the PQAI series that the site's copy quotes. */
const OTHER_TITLES = [
  // https://blog.ethereum.org/en/2026/12/29/cl-upgrade-jan727
  'Consensus Layer upgrade for January 7, 2027',
];

/** Titles of official posts, quoted verbatim wherever they appear: the PQAI series on the EF blog, read
 *  from src/content/pqai/posts.json (the published posts), and the ones listed above. */
export const OFFICIAL_TITLES = [...JSON.parse(read('src/content/pqai/posts.json')).map((p) => p.title), ...OTHER_TITLES].map(norm).filter(Boolean);

/** Sections of llms.txt and llms-full.txt that mirror protected text (by heading): the original
 *  Overview and three layers, the original FAQ categories, and the /cambridge/ workshop. */
export const LLMS_MIRRORS = [
  'Overview', 'Execution Layer', 'Consensus Layer', 'Data Layer', '2nd Annual Post-Quantum Research Workshop', 'Disclaimer',
  ...[...readFileSync(new URL('src/data/faq.ts', root), 'utf8').matchAll(/\btitle:\s*(['"])((?:(?!\1).)*)\1/g)].map((m) => m[2]),
];
