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
 *  src/data/faq.ts so the list can never drift from the source. */
function faqStrings() {
  const src = read('src/data/faq.ts');
  const out = [];
  for (const m of src.matchAll(/\b(?:question|answer|title):\s*(['"`])((?:\\.|(?!\1)[^\\])*)\1/g)) out.push(m[2].replace(/\\(.)/g, '$1'));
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
  // The Execution Layer's text, reworked on 9 Dec 2026 on feedback from the protocol team, updated 10 Dec.
  'Frame transactions (EIP-8141, scheduled for Hegotá) let an account set its own validation rules, so it can leave ECDSA without a flag day. The EIP-8141 draft has the protocol verify leanSPHINCS natively: a stateless hash-based scheme over Keccak-256, with a 32-byte public key and a 7,740-byte signature. The current Frames draft specifies a proposed native verification charge of 13,200 gas. This charge is only one part of the total transaction cost. A signature travels in a proof frame, so a block-level aggregate proof (EIP-8288) can later stand in for it. Still open: the parameter set, which decides the signature size and was due to be frozen on 11 December, and how existing accounts retire their ECDSA key. SETSELFDELEGATE (EIP-7851) was chosen on 8 December as the candidate for the next devnet; it was declined for Hegotá in September and still needs ratifying. EIP-8151, considered for Hegotá, would restrict the ecRecover precompile for accounts that have disabled their ECDSA key, except for single signatures the account authorizes; contracts that verify ECDSA in their own code are not covered.',
  "Replacing the validator signature scheme (BLS) with post-quantum alternatives — specifically hash-based signatures (leanXMSS) — while preserving block production, gossip efficiency, and finality under increasingly tight timing constraints. Because post-quantum signatures are larger and lack BLS's native aggregation properties, a SNARK-based aggregation approach using a minimal zkVM (leanVM) is being developed to restore scalability.",
  'Securing data availability with post-quantum cryptography for post-quantum blob handling. The role of aggregation at the data layer is still being explored.',
  // The three roadmap notes: fork letters and milestones updated from strawmap.org (27 Nov 2026) at the
  // PQ team's request; the rest of each layer's text is the original.
  'Roadmap: leanSPHINCS frames (H*) → leanSPHINCS aggregation (I*) → PQAI L1 (J*)',
  'Roadmap: leanXMSS registrations (H*) → leanXMSS attestations (I*) → PQAI L1 (J*)',
  'Roadmap: leanDA sampling (I*) → PQAI L1 (J*)',
];

const norm = (s) => s.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
/** Every protected string, normalized (tags dropped, whitespace collapsed), longest first. */
export const PROTECTED = [...faqStrings(), ...ORIGINAL].map(norm).filter(Boolean).sort((a, b) => b.length - a.length);

/** Titles of official posts (the PQAI series on the EF blog), quoted verbatim wherever they appear. Read
 *  from src/content/pqai/posts.json, the published posts. */
export const OFFICIAL_TITLES = JSON.parse(read('src/content/pqai/posts.json')).map((p) => norm(p.title)).filter(Boolean);

/** Sections of llms.txt and llms-full.txt that mirror protected text (by heading): the original
 *  Overview and three layers, the original FAQ categories, and the /cambridge/ workshop. */
export const LLMS_MIRRORS = [
  'Overview', 'Execution Layer', 'Consensus Layer', 'Data Layer', '2nd Annual Post-Quantum Research Workshop', 'Disclaimer',
  ...[...readFileSync(new URL('src/data/faq.ts', root), 'utf8').matchAll(/\btitle:\s*(['"])((?:(?!\1).)*)\1/g)].map((m) => m[2]),
];
