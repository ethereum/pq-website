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

/** The three original layers. Fork letters in `roadmap` follow strawmap.org (27 Nov 2026), at the PQ team's request. */
export const LAYERS = {
  execution: {
    label: 'Execution Layer: user accounts',
    // Reworked on 9 Dec 2026 on feedback from the protocol team: leanSPHINCS as EIP-8141 specifies it.
    description: 'Frame transactions (EIP-8141, scheduled for Hegotá) let an account set its own validation rules, so it can leave ECDSA without a flag day. The draft has the protocol verify leanSPHINCS natively: a stateless hash-based scheme over Keccak-256, with a 32-byte public key, a 7,740-byte signature and a fixed 13,200 gas to verify. A signature travels in a proof frame, so a block-level aggregate proof (EIP-8288) can later stand in for it. Still open: the parameter set, which is not yet frozen and decides the signature size, and how existing accounts retire their ECDSA key. SETSELFDELEGATE (EIP-7851) is the current candidate for that, with EIP-8151 restricting ecRecover.',
    roadmap: 'Roadmap: leanSPHINCS frames (H*) → leanSPHINCS aggregation (I*) → PQAI L1 (J*)',
  },
  consensus: {
    label: 'Consensus Layer',
    description: "Replacing the validator signature scheme (BLS) with post-quantum alternatives — specifically hash-based signatures (leanXMSS) — while preserving block production, gossip efficiency, and finality under increasingly tight timing constraints. Because post-quantum signatures are larger and lack BLS's native aggregation properties, a SNARK-based aggregation approach using a minimal zkVM (leanVM) is being developed to restore scalability.",
    roadmap: 'Roadmap: leanXMSS registrations (H*) → leanXMSS attestations (I*) → PQAI L1 (J*)',
    /** Added under the original text, which stays as written. */
    update: 'PQAI #1 recommends Keccak-256 for the hash-based parts.',
  },
  data: {
    label: 'Data Layer',
    description: 'Securing data availability with post-quantum cryptography for post-quantum blob handling. The role of aggregation at the data layer is still being explored.',
    roadmap: 'Roadmap: leanDA sampling (I*) → PQAI L1 (J*)',
    /** Added under the original text, which stays as written. */
    update: 'PQAI #1 recommends Keccak-256 for the hash-based parts.',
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

/** The fork path of the one change that has none. */
export const NO_FORK = 'Continuous, not tied to any fork';

/** Per-signature sizes, one signature each: the table under "What it will cost". */
export const SIZES = [
  { name: 'ECDSA', detail: 'secp256k1: r, s and v, as in transactions today', bytes: 65, source: 'Ethereum transactions' },
  { name: 'BLS', detail: 'BLS12-381, a compressed G2 point', bytes: 96, source: 'the consensus specifications' },
  { name: 'leanXMSS', detail: 'Two layers of XMSS, stateful', bytes: 2404, source: 'the leanVM repository benchmarks' },
  { name: 'leanSPHINCS', detail: 'Stateless, after SPHINCS+ (FIPS 205)', bytes: 7740, source: 'the leanVM repository benchmarks' },
] as const;
/** A size with its thousands separator, and against ECDSA's ("37×"; one decimal below ten). */
export const bytes = (n: number) => n.toLocaleString('en-US');
export const times = (n: number) => {
  const r = n / SIZES[0].bytes;
  return `${r < 10 ? Math.round(r * 10) / 10 : Math.round(r)}×`;
};
