export interface FaqQuestion {
  question: string;
  /** The question as it was first worded: its link (#q-…) is still made from this, so old links keep working. */
  was?: string;
  answer: string;
}

export interface FaqCategory {
  title: string;
  questions: FaqQuestion[];
}

export const faqDisclaimer = `These answers come from the Post-Quantum team in the EF Protocol cluster and reflect their view as of 2026. The EF supports Ethereum but does not control it: upgrades are decided in open processes such as All Core Devs. See the <a href="https://ethereum.foundation/ef-mandate.pdf" target="_blank">EF Mandate</a>.`;

export const faqCategories: FaqCategory[] = [
  {
    title: 'Understanding the threat',
    questions: [
      {
        question: "What risk does quantum computing pose to blockchains?",
        was: "What cryptographic risk does quantum computing introduce for blockchains?",
        answer: 'The risk is concentrated in public-key cryptography — specifically digital signatures (ECDSA, BLS). A sufficiently powerful quantum computer running Shor\'s algorithm could recover private keys from public keys, enabling forged signatures — meaning theft and impersonation. For Ethereum, this primarily affects EOA keys (secp256k1/ECDSA) and validator keys (BLS).\n\nThe realistic failure mode is stolen funds and impersonation, not rewriting finalized history. Past transactions and finalized blocks remain valid.\n\nCommon misconceptions include confusing confidentiality risks with authentication risks. "Harvest now, decrypt later" mainly affects encrypted data, not blockchain signatures. Another frequent misunderstanding is that immediate migration to any post-quantum scheme is obviously safer — rushed deployment of immature cryptography can introduce more risk than it removes.',
      },
      {
        question: "When could a quantum computer break today's cryptography?",
        was: "When is a cryptographically relevant quantum computer likely to arrive?",
        answer: 'Most engineering roadmaps place cryptographic relevance in the early-to-mid 2030s, assuming continued progress in error correction, qubit scaling, and manufacturing. A <a href="https://arxiv.org/abs/2603.28846" target="_blank" rel="noopener noreferrer">2026 estimate</a> puts breaking 256-bit elliptic-curve cryptography at roughly 1,200 to 1,450 logical qubits, or under half a million physical qubits on superconducting hardware, running sustained fault-tolerant operation. That is far beyond current machines.\n\nTwo factors make precise timelines uncertain. First, quantum computing is now increasingly an engineering challenge rather than a scientific one. Second, capability will likely emerge gradually: early machines may target a small number of high-value keys rather than break all encryption simultaneously.\n\nFrom a protocol perspective, the critical point is lead time. Upgrading decentralized global infrastructure takes many years. Even if a cryptographically relevant machine is 8–12 years away, preparation must happen now.',
      },
      {
        question: "What does \"harvest now, decrypt later\" mean for blockchains?",
        was: "How should we think about \"harvest now, decrypt later\" in the blockchain context?",
        answer: 'In blockchains, this risk mainly affects confidentiality, not ownership. Blockchains are primarily integrity systems built on digital signatures, so recording transactions today does not enable retroactive theft of funds.\n\nWhere this risk clearly applies is to encrypted data surrounding the ecosystem: private communications, privacy-preserving transaction systems, custody infrastructure, and sensitive off-chain data.\n\nFor signatures and user funds, the risk is forward-looking. Once a cryptographically relevant quantum computer exists, exposed public keys could be used to derive private keys and authorize new transactions — but past transactions remain unaffected.',
      },
    ],
  },
  {
    title: "Ethereum's approach",
    questions: [
      {
        question: "Is quantum risk a cryptography problem or a design problem?",
        was: "Is quantum risk primarily a cryptography problem or a systems-design challenge?",
        answer: 'For our team, this has never been framed purely as a problem but more as an opportunity to advance the state of the art in protocol design. Choosing a post-quantum algorithm is only part of the challenge. The harder parts include safely upgrading hundreds of millions of accounts, preventing the migration from introducing new bugs, avoiding new attack surfaces, maintaining performance, and coordinating ecosystem-wide adoption.\n\nThis is why a parallel formal verification effort is critical. The Protocol Snarkification team at the Ethereum Foundation, led by Alex Hicks, is responsible for the zkEVM Formal Verification Project — a $20M, three-year initiative dedicated to formally verifying critical cryptographic components, including the SNARK primitives that underpin post-quantum signature aggregation. This work ensures that the machinery we build behaves exactly as mathematically defined, with no room for deviant execution.',
      },
      {
        question: "Why keep options open instead of picking a scheme now?",
        was: "Why prioritize cryptographic agility over committing to a specific scheme now?",
        answer: "Cryptographic agility avoids premature lock-in while uncertainty remains about which post-quantum schemes will prove secure, efficient, and deployable at global scale. Risks of committing too early include choosing a scheme later weakened by cryptanalysis, performance and DoS issues from large keys, implementation bugs in immature libraries, and lacking a safe rollback path.\n\nAt the execution layer, account abstraction enables this agility: smart accounts can upgrade signature verification logic without protocol-level intervention. At the consensus layer, the situation is different — validator signature schemes must be far more stable and changed only when clearly necessary.",
      },
      {
        question: "How is work split between the execution and consensus layers?",
        was: "How is work prioritized between execution layer and consensus layer?",
        answer: 'Work advances on both fronts in parallel.\n\nAt the execution layer: staged migration roadmap, account abstraction as the central upgrade strategy, evaluation of candidate schemes (Falcon, Dilithium, SPHINCS+), and emergency preparedness.\n\nOn the consensus side: a new XMSS-based signature scheme (leanXMSS), a Rust implementation (leanSig), a minimal zkVM for aggregation (leanMultisig), and EthLib, a formally verified Lean 4 library of Ethereum\'s consensus, execution and cryptographic primitives that passes the consensus-specs and execution-specs tests.',
      },
    ],
  },
  {
    title: 'Attack surface and risk',
    questions: [
      {
        question: "Which parts of Ethereum are most exposed to a future quantum computer?",
        was: "Which risk surfaces are most concerning under future quantum capability?",
        answer: "In order of priority: (1) User accounts (EOAs) — largest pool of value, public keys exposed after first transaction. (2) High-value operational keys — exchanges, bridges, custody hot wallets. (3) Governance and upgrade keys — admin multisigs controlling protocols. (4) Validator keys — affect consensus participation rather than directly holding assets.\n\nThe common pattern is concentration of value or control behind exposed, long-lived public keys. The quantum threat does not place all ETH at equal risk — severity depends on migration progress when quantum hardware becomes available.",
      },
      {
        question: "What happens to dormant funds and lost wallets?",
        was: "What about long-dormant funds and abandoned wallets?",
        answer: 'Accounts that have never revealed a public key are not directly exposed. However, the question of what should be done about funds that cannot or will not migrate is ultimately a community governance question. Two natural scenarios exist: do nothing, or freeze vulnerable coins.\n\nUnlike Bitcoin, where roughly 5% of the supply is associated with early address formats widely believed to be abandoned (including Satoshi\'s ~1M BTC), Ethereum\'s equivalent long-dormant exposure is closer to 0.1% (an EF estimate). This refers specifically to abandoned funds, not Ethereum\'s total quantum exposure — any account that has ever transacted has a revealed public key. This significantly smaller proportion makes the "do nothing" option much more viable for Ethereum than it would be for Bitcoin.\n\nViews vary widely within the community. The team\'s focus is on making migration paths as easy, inexpensive, and widely supported as possible — minimizing the pool of funds that remain unmigrated regardless of which governance path is ultimately chosen.',
      },
    ],
  },
  {
    title: 'Implementation and timeline',
    questions: [
      {
        question: "When will the transition happen?",
        was: "What is the expected timeline for a post-quantum transition?",
        answer: 'No single fixed date. The target is H1 2027. In its <a href="https://x.com/ethereumfndn/status/2128199550837948711" target="_blank" rel="noopener noreferrer">December 2, 2026 statement</a>, the Ethereum Foundation said it aims to help Ethereum reach post-quantum security without compromising security, liveness, or decentralization. H1 2027 is a target, not a confirmed fork date or a deadline for wallets and applications to finish migrating.\n\nThe transition unfolds across three phases: (1) readiness and infrastructure, (2) gradual adoption, and (3) protocol-level consolidation. For detailed milestone placement, see <a href="https://strawmap.org" target="_blank">strawmap.org</a>.',
      },
      {
        question: "What limits post-quantum cryptography onchain today?",
        was: "What are the main technical constraints limiting PQ deployment onchain?",
        answer: "Larger signatures increase bandwidth/storage. Verification is more computationally intensive. BLS's native aggregation has no post-quantum equivalent — SNARK-based methods are being developed. Implementation maturity requires careful auditing and formal verification.\n\nCurrent work focuses on aggregation, proof-based compression, and specialized precompiles to keep the effective onchain footprint manageable.",
      },
      {
        question: "What will migrating cost?",
        was: "What are the economic trade-offs of migrating to post-quantum cryptography?",
        answer: 'Larger signatures could increase gas costs. Heavier verification could raise validator operating costs.\n\nHowever, the transition is also an opportunity: SNARK-based aggregation and more efficient networking can offset heavier primitives and potentially improve decentralization. Early preparation is what enables this positive outcome.',
      },
    ],
  },
  {
    title: 'Ecosystem & Broader Context',
    questions: [
      {
        question: 'How do L2s and rollups need to upgrade for post-quantum security?',
        answer: 'L2 preparedness means securing high-leverage trust points: operational keys (sequencer, admin), bridges and cross-chain messaging, user accounts (via account abstraction), and for zk-rollups, the proof system itself. L2 preparedness relies on upgrading every place where a small number of keys control large amounts of value, while preserving interoperability.',
      },
      {
        question: 'How important is cross-chain coordination on post-quantum standards?',
        answer: "Coordination matters most at chain interfaces — bridges, wallets, custodians, infrastructure providers. Incompatible mechanisms make shared components weak points. Shared standards for signatures, verification, and key management reduce friction.\n\nProtocol-level evolution will remain chain-specific. The most effective approach is layered coordination: shared standards where interoperability matters, independent implementation where protocol details differ.",
      },
      {
        question: 'Does quantum computing create new opportunities for blockchains?',
        answer: 'Yes. Moving to PQ cryptography forces cryptographic agility, reducing dependence on any single assumption. The need for efficient handling of larger objects is accelerating research into aggregation and proof-based compression — developed as open-source public goods. Integrating PQ cryptography also encourages redesigning networking and validation paths, creating opportunities to reduce protocol complexity rather than simply replacing one primitive with a heavier one.',
      },
    ],
  },
];
