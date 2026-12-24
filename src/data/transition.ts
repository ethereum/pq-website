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
    description: 'The plan replaces today’s validator signatures with post-quantum signatures. These larger signatures need new ways to keep the network efficient.\n\nleanVM would combine many signatures into one proof. PQ Orbit uses individual post-quantum signatures for the Izar upgrade. Stateful validator keys also need safeguards against reusing one-time signatures.',
    status: "PQ Orbit is scheduled for Izar. PQ Orbit's final parameters and the Izar activation date are still open.",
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
  'Fork placement (Hegotá, Izar, J*) follows the EF Protocol strawmap and is provisional. The Ethereum Foundation favors Hegotá on Mainnet in the first quarter of 2027 (PQAI #2). All Core Devs Execution (ACDE) #251 scheduled account migration proposals EIP-7851 and EIP-8151 on 17 December. The call set 29 December as the target for a specification freeze, which it said cannot be guaranteed. On 22 December, All Core Devs Consensus (ACDC) #194 scheduled PQ Orbit for Izar and EIP-4758 for Hegotá. Hegotá has no Mainnet activation date. Ethlabs\' pqai27 sets a broader ambition: an Ethereum that is post-quantum, and plausibly post-AI, in 2027.',
];
export const STATUS_CHECKED = '22 Dec 2026';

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
