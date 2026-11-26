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

export const LAYERS_INTRO = 'Post-quantum considerations touch every layer of the Ethereum protocol. The transition is not a single event — it is a coordinated, multi-layer migration that will unfold over years.';

/** The three original layers. Fork letters in `roadmap` follow strawmap.org (20 Nov 2026), at the PQ team's request. */
export const LAYERS = {
  execution: {
    label: 'Execution Layer: user accounts',
    description: "Enabling users to transition to quantum-safe authentication through account abstraction, without a disruptive 'flag day.' This includes standardizing post-quantum signature verification via a vector math precompile and supporting gradual, opt-in migration paths.",
    roadmap: 'Roadmap: frame transactions (H*) → PQ transactions (I*) → hash-based PQ L1 (J*)',
  },
  consensus: {
    label: 'Consensus Layer',
    description: "Replacing the validator signature scheme (BLS) with post-quantum alternatives — specifically hash-based signatures (leanXMSS) — while preserving block production, gossip efficiency, and finality under increasingly tight timing constraints. Because post-quantum signatures are larger and lack BLS's native aggregation properties, a SNARK-based aggregation approach using a minimal zkVM (leanVM) is being developed to restore scalability.",
    roadmap: 'Roadmap: PQ key registry (H*) → leanVM PQ proofs (I*) → PQ attestations (J*)',
    /** Added under the original text, which stays as written. */
    update: 'PQAI #1 recommends Keccak-256 for the hash-based parts.',
  },
  data: {
    label: 'Data Layer',
    description: 'Securing data availability with post-quantum cryptography for post-quantum blob handling. The role of aggregation at the data layer is still being explored.',
    roadmap: 'Roadmap: leanVM (I*) → PQ sampling (J*)',
    /** Added under the original text, which stays as written. */
    update: 'PQAI #1 recommends Keccak-256 for the hash-based parts.',
  },
} as const;
