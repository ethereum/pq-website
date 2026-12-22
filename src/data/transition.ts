// The original Overview and Protocol layers text on /transition/, shared by the page and the llms files
// (src/lib/llms.ts) so they never drift. The text is protected (scripts/copy-protected.mjs keeps its own
// copy to check against): change it only on the PQ team's request.

/** The Overview paragraphs. `ai` marks where the AI-era paragraph (threats.json, id "ai") goes. */
export const OVERVIEW: (string | { ai: true })[] = [
  'Ethereum is designed to serve as resilient, self-sovereign infrastructure — not for decades, but for centuries. Security is one of its non-negotiable properties: things must do what they claim to do, no more and no less. That commitment extends to ensuring Ethereum can withstand fundamental shifts in how the universe processes information.',
  'Quantum computing will eventually break the public-key cryptography that secures ownership, authentication, and consensus across all digital systems. We do not believe a cryptographically relevant quantum computer is imminent. But migrating a decentralized, global protocol takes years of coordination, engineering, and formal verification. The work must begin well before the threat arrives.',
  { ai: true },
  "Ethereum's approach is grounded in cryptographic agility — the ability to upgrade core primitives without destabilizing the network — and in treating this transition as an opportunity to strengthen the protocol's security, simplicity, and decentralization.",
];
export const OVERVIEW_NOTE = "This page outlines the post-quantum work underway across the Ethereum protocol, maintained by the Post-Quantum team within the Ethereum Foundation's Protocol cluster.";

export const LAYERS_INTRO = 'Post-quantum work touches every layer of Ethereum. It will land across several upgrades, not in one event.';

/** The three layers: the text inside each expandable box on /transition/. Plain and short (10 Dec 2026,
 *  at the PQ team's request): at most two paragraphs (split on a blank line), a status line, and the
 *  technical detail (sizes, gas, freeze dates, EIP history, exceptions) in the linked briefs. Fork
 *  letters in `roadmap` follow strawmap.org (27 Nov 2026), at the PQ team's request. */
export const LAYERS = {
  execution: {
    label: 'Execution Layer: user accounts',
    description: 'Frame transactions let accounts use new signature schemes, including post-quantum signatures. Users can upgrade gradually.\n\nWallets need to retire old keys safely. Apps must also address places where those old signatures would still be accepted.',
    status: 'Frames is scheduled for Hegotá. The migration proposals are still being tested.',
    links: [
      { id: 'eip8141', label: 'Frame transactions (EIP-8141)' },
      { id: 'eip7851', label: 'Retiring an account’s old key (EIP-7851)' },
      { id: 'eip8151', label: 'Old signatures in apps (EIP-8151)' },
    ],
    roadmap: 'Roadmap: leanSPHINCS frames (H*) → leanSPHINCS aggregation (Izar) → PQAI L1 (J*)',
  },
  consensus: {
    label: 'Consensus Layer',
    description: 'The plan replaces today’s validator signatures with post-quantum signatures. These larger signatures need new ways to keep the network efficient.\n\nleanVM would combine many signatures into one proof. Another proposal explores launching without it. Stateful validator keys also need safeguards against reusing one-time signatures.',
    status: 'The consensus design is still under discussion.',
    links: [
      { id: 'eip8483', label: 'Registering validator keys (EIP-8483)' },
      { id: 'eip8530', label: 'PQ Gasper, with leanVM (EIP-8530)' },
      { id: 'pq-orbit', label: 'PQ Orbit, launching without leanVM' },
      { id: 'leanvm', label: 'leanVM' },
    ],
    roadmap: 'Roadmap: leanXMSS registrations (H*) → leanXMSS attestations (Izar) → PQAI L1 (J*)',
  },
  data: {
    label: 'Data Layer',
    description: 'Ethereum plans to replace today’s blob commitments with post-quantum alternatives. This would protect how the network checks that blob data is available.',
    status: 'The design and rollout are still being developed.',
    links: [
      { id: 'eip8479', label: 'Post-quantum data availability (EIP-8479)' },
      { id: 'pqai1', label: 'The hash for these parts (PQAI #1)' },
    ],
    roadmap: 'Roadmap: leanDA sampling (Izar) → PQAI L1 (J*)',
  },
} as const;

/** Not protected, added for the page's summary and layer blocks. */

/** Who each change affects, by lock id (locks.json): roles on /for-you/ (ids from personas.json), with
 *  the short names this page uses for them. */
export const AFFECTS: Record<string, { id: string; label: string }[]> = {
  ecdsa: [
    { id: 'wallets', label: 'Wallet teams' },
    { id: 'apps', label: 'App developers' },
    { id: 'holders', label: 'ETH holders' },
    { id: 'admins', label: 'DAOs and admins' },
    { id: 'custody', label: 'Custodians' },
  ],
  bls: [
    { id: 'clients', label: 'Client developers' },
    { id: 'stakers', label: 'Solo stakers' },
    { id: 'pools', label: 'Staking pools' },
    { id: 'nodes', label: 'Node operators' },
  ],
  kzg: [
    { id: 'rollups', label: 'Rollup teams' },
    { id: 'clients', label: 'Client developers' },
  ],
  code: [
    { id: 'clients', label: 'Client developers' },
    { id: 'auditors', label: 'Auditors' },
    { id: 'researchers', label: 'Researchers' },
  ],
};

/** Planning status, under "Layer by layer": how far to trust the fork placement and the dates, and when it was checked. */
export const PLANNING = [
  'Fork placement (Hegotá, Izar, J*) follows the EF Protocol strawmap and is provisional. The Ethereum Foundation favors Hegotá on Mainnet in the first quarter of 2027 (PQAI #2). All Core Devs Execution (ACDE) #251 scheduled account migration proposals EIP-7851 and EIP-8151 on 17 December. The call set 29 December as the target for a specification freeze, which it said cannot be guaranteed. Hegotá has no Mainnet activation date. Ethlabs\' pqai27 sets a broader ambition: an Ethereum that is post-quantum, and plausibly post-AI, in 2027.',
];
export const STATUS_CHECKED = '17 Dec 2026';

/** "How an existing account could upgrade" on /transition/: the one-transaction migration proposed on
 *  ethresear.ch on 21 Dec 2026, checked against EIP-8141, EIP-7851 and EIP-7702 as published that day.
 *  Research, not a decision: keep it labeled as proposed. Where the post and an EIP differ (where the
 *  key is stored), the EIP's text is given. HTML: the page renders it, the Markdown twin converts the links. */
const POST = 'https://ethresear.ch/t/no-need-to-move-out-from-eoa-to-pq-in-one-transaction/26495';
const eip = (n: number) => `<a href="https://eips.ethereum.org/EIPS/eip-${n}" target="_blank" rel="noopener">EIP-${n}</a>`;
export const UPGRADE = {
  heading: 'How an existing account could upgrade',
  intro: `A <a href="${POST}" target="_blank" rel="noopener">research post published on 21 December</a> proposes how an existing account could move to a post-quantum key in one transaction, using Frame transactions (${eip(8141)}). It is a proposal. Its author says some details are still open, and parts of it have no specification change yet.`,
  steps: [
    'The account’s current ECDSA key signs the transaction one last time.',
    'The new post-quantum key signs the same transaction, which proves the owner holds it.',
    'The new key is recorded onchain. The post proposes a shared Keystore contract, while the current EIP-8141 draft stores the key in the account’s own storage.',
    `The account turns its old ECDSA key off for good (${eip(7851)}).`,
  ],
  outcome: 'The address stays the same, so tokens, NFTs, ENS names, approvals and DeFi positions stay where they are. Moving ETH to a new address would leave all of those behind.',
  why7702: {
    heading: 'Why EIP-7702 alone is not enough',
    text: [
      `${eip(7702)} lets an account run code, but its old ECDSA key stays valid and can replace that code at any time. EIP-7851 adds a second kind of delegation, marked by the prefix 0xef0101. Once an account has it, the old key can no longer authorize transactions or EIP-7702 changes, and nothing turns it back on.`,
      'ACDE #251 scheduled EIP-7851 for Hegotá on 17 December. The post gives no date for the migration it describes.',
    ],
  },
  open: {
    heading: 'What if ECDSA is broken first?',
    text: `In the proposal, the old ECDSA key authorizes the migration. A <a href="${POST}/2" target="_blank" rel="noopener">reply to the post</a> points out that an attacker who can forge ECDSA signatures could migrate an account that has not moved yet to a key of their own. It asks whether such migrations should stop at a cutoff, or accept only a post-quantum key the owner committed to in advance. This is an open question.`,
  },
  holders: 'For most holders there is nothing to do today. What you will need to do depends on your wallet and the kind of account you have, so follow your wallet provider’s own announcements. Treat anyone who contacts you offering to migrate your account as a likely scam, and never share your private keys or seed phrase.',
  source: { label: 'Proposed, 21 Dec 2026: read the post', href: POST },
};

/** The fork path of the one change that has none. */
export const NO_FORK = 'Continuous, not tied to any fork';

/** Per-signature sizes, one signature each: the table under "What it will cost". */
export const SIZES = [
  { name: 'ECDSA', detail: 'secp256k1: r, s and v, as in transactions today', bytes: 65, source: 'Ethereum transactions' },
  { name: 'BLS', detail: 'BLS12-381, a compressed G2 point', bytes: 96, source: 'the consensus specifications' },
  { name: 'leanXMSS', detail: '144-bit single-tree set used on the first joint Hegotá devnet. The next devnet draft uses 2,264-byte signatures, including for proof of possession. Final attestation parameters are open', bytes: 1894, source: 'the leanVM bindings v0.23.0-beta.3 prerelease and the hegota-devnet-1 draft' },
  { name: 'leanSPHINCS', detail: 'Stateless set used on the first joint Hegotá devnet. The next devnet draft uses a 6,772-byte signature. The scheme is under audit', bytes: 5646, source: 'the EIP-8141 draft and the hegota-devnet-1 draft' },
] as const;
/** A size with its thousands separator, and against ECDSA's ("37×"; one decimal below ten). */
export const bytes = (n: number) => n.toLocaleString('en-US');
export const times = (n: number) => {
  const r = n / SIZES[0].bytes;
  return `${r < 10 ? Math.round(r * 10) / 10 : Math.round(r)}×`;
};
