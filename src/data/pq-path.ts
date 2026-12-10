// "The path to a post-quantum L1" on /plan/: the post-quantum line of the EF Protocol strawmap
// (strawmap.org, revision of 27 Nov 2026), reconciled with PQAI #2 (8 Dec 2026), as a grid: a column
// to each fork (today's devnets first, the north star last) and a row to each layer, in the
// strawmap's order (consensus, data, execution, then offchain), with a row for wallets and users and
// a track for formal verification under them. Shared by the page (src/components/pqai/PqPath.astro)
// and its Markdown version (src/lib/page-md.ts), so the two never drift. Lines are throughlines,
// not hard dependencies. Fork placement follows forks.json; timings past Hegotá are rough estimates.

export type PathColumnId = 'now' | 'h' | 'i' | 'j' | 'out';
export type PathRowId = 'cl' | 'dl' | 'el' | 'off' | 'users' | 'fv';

/** The columns, left to right: the fork, its rough timing and how much PQAI it carries. */
export const PATH_COLUMNS: { id: PathColumnId; fork: string; when?: string; tag?: string }[] = [
  { id: 'now', fork: 'Today', when: 'Dec 2026', tag: 'Devnets' },
  { id: 'h', fork: 'Hegotá', when: 'Q1 2027', tag: 'PQ execution' },
  { id: 'i', fork: 'I* upgrade', when: 'H1 2027', tag: 'Full PQAI' },
  { id: 'j', fork: 'J* upgrade' },
  { id: 'out', fork: 'North star', when: 'H1 2027' },
];

/** The rows, top to bottom: the strawmap's layers (C, D, E, then offchain), then users, then verification. */
export const PATH_ROWS: { id: PathRowId; label: string }[] = [
  { id: 'cl', label: 'Consensus' },
  { id: 'dl', label: 'Data' },
  { id: 'el', label: 'Execution' },
  { id: 'off', label: 'Offchain' },
  { id: 'users', label: 'Wallets and users' },
  { id: 'fv', label: 'Verification' },
];

/** What kind of step a box is: shown as a badge and in the box's outline. */
export type PathKind = 'devnet' | 'scoped' | 'opt-in' | 'cutover' | 'research' | 'ongoing' | 'north-star' | 'contingency';
export const PATH_KINDS: Record<PathKind, { label: string; legend?: string }> = {
  devnet: { label: 'On devnets', legend: 'Running on devnets today' },
  scoped: { label: 'Scoped', legend: 'Scoped for Hegotá' },
  'opt-in': { label: 'Opt-in', legend: 'Opt-in or additive: changes nothing until used' },
  cutover: { label: 'Cutover', legend: 'Protocol cutover, still in research' },
  research: { label: 'Offchain R&D', legend: 'Offchain research and tooling' },
  ongoing: { label: 'Ongoing' },
  'north-star': { label: 'North star' },
  contingency: { label: 'Contingency' },
};

export type PathNode = {
  id: string;
  col: PathColumnId;
  row: PathRowId;
  /** For a track across columns: the last column it reaches. */
  until?: PathColumnId;
  /** For the north star: the last row it reaches. */
  down?: PathRowId;
  kind: PathKind;
  /** Marks on the box's top right: whether it has an EIP, whether it is the fork's headliner. */
  marks?: string[];
  title: string;
  /** The box's second line. */
  sub?: string;
  /** The heading in the details, where it differs from the title. */
  long?: string;
  text: string;
  /** What feeds into this box: the ids of boxes in an earlier column. */
  from: string[];
  /** Links on the page the details point to, where the box leads off this drawing. */
  see?: { href: string; label: string }[];
};

/** The boxes, in their order across each row. */
export const PATH_NODES: PathNode[] = [
  // Today: the devnets and what users can do now (PQAI #2, 8 Dec 2026).
  { id: 'pq-devnet-1', col: 'now', row: 'cl', kind: 'devnet', title: 'pq-devnet-1', text: 'Prototypes a quantum-safe consensus layer: validators sign with hash-based XMSS in place of BLS, and leanVM aggregates the signatures.', from: [] },
  { id: 'daisugi', col: 'now', row: 'el', kind: 'devnet', title: 'Daisugi, hegota-devnet-0', long: 'Daisugi and hegota-devnet-0', text: 'Daisugi was the first devnet to make user transactions quantum-safe, prototyping EIP-8288 on top of frame transactions (EIP-8141). hegota-devnet-0 is implementing the PQAI features of Hegotá.', from: [] },
  { id: 'users-now', col: 'now', row: 'users', kind: 'opt-in', title: 'Bunker mode, PQ smart accounts', long: 'Bunker mode and post-quantum smart accounts', text: 'PQAI #2 points users to “Bunker mode” to protect their wallets, and says post-quantum smart accounts through ERC-4337 are in active development. Specialist setups available today carry operational risks, such as being locked out of your own account, and are not recommended for most users.', from: [], see: [{ href: '/for-you/', label: 'What to do' }] },

  // Hegotá: favoured by the EF for Mainnet in Q1 2027.
  { id: 'xmss-reg', col: 'h', row: 'cl', kind: 'opt-in', marks: ['EIP'], title: 'leanXMSS registrations', text: 'Validators register hash-based (XMSS) keys alongside their BLS keys ahead of the switch. Registering is additive and activates nothing on its own. PQAI #2 says leanXMSS and leanSPHINCS parameters are to be frozen within days, and that paths to a post-quantum consensus layer in Q1 2027 are being explored, with a full proposal expected on All Core Devs.', from: ['pq-devnet-1'] },
  { id: 'sphincs-frame', col: 'h', row: 'el', kind: 'scoped', marks: ['EIP'], title: 'leanSPHINCS frame', sub: 'on frame transactions (EIP-8141)', text: 'Lets an account sign with a hash-based (SPHINCS-family) signature inside a frame transaction. Frame transactions (EIP-8141), scheduled for Hegotá, let each account set its own validation rules. PQAI #2 says Hegotá “effectively provides full in-protocol PQAI security on the Execution Layer”. It protects the accounts that opt in, which matters most for accounts that have already exposed their public key by sending a transaction, and for high-value custody and bridges. The EF estimates that long-dormant, likely abandoned ETH is closer to 0.1% of supply.', from: ['daisugi'] },
  { id: 'leanvm', col: 'h', row: 'off', kind: 'research', title: 'leanVM proofs', sub: 'leanMultisig', text: 'A minimal zkVM that aggregates hash-based signatures (leanXMSS and leanSPHINCS) and data proofs into one SNARK proof, so post-quantum signatures stay cheap to verify onchain. Offchain work that feeds leanXMSS attestations, leanDA sampling and leanSPHINCS aggregation.', from: ['pq-devnet-1'] },
  { id: 'users-frames', col: 'h', row: 'users', kind: 'opt-in', title: 'Frame transaction wallets', text: 'With frame transactions on Mainnet, wallets can offer accounts that sign with post-quantum signatures natively. Follow your wallet provider\'s announcements about post-quantum support.', from: ['users-now', 'sphincs-frame'] },

  // I*: the rest of the strawmap's PQ line; timing is a rough estimate.
  { id: 'decoupled', col: 'i', row: 'cl', kind: 'cutover', marks: ['Headliner'], title: 'Decoupled consensus', text: 'The redesigned consensus that post-quantum attestations run on, named the leading candidate for I*.', from: [] },
  { id: 'xmss-att', col: 'i', row: 'cl', kind: 'cutover', title: 'leanXMSS attestations', text: 'Validators attest with hash-based signatures, aggregated with leanVM proofs in place of BLS aggregation. Consensus signatures protect the chain\'s finality and liveness; users\' funds are secured by their accounts on the execution layer.', from: ['xmss-reg', 'leanvm'] },
  { id: 'leanda', col: 'i', row: 'dl', kind: 'cutover', marks: ['EIP'], title: 'leanDA sampling', sub: 'post-quantum blobs', text: 'Data availability sampling with hash-based commitments, replacing the elliptic-curve (KZG) commitments used for blobs today. It depends on leanVM proofs.', from: ['leanvm'] },
  { id: 'sphincs-agg', col: 'i', row: 'el', kind: 'cutover', marks: ['EIP', 'Headliner'], title: 'leanSPHINCS aggregation', text: 'Many hash-based transaction signatures proven together in one leanVM proof, so large post-quantum signatures do not crowd out the block. This prepares the way to retire ECDSA.', from: ['leanvm', 'sphincs-frame'] },

  // J*: where the strawmap places the outcome.
  { id: 'users-default', col: 'j', row: 'users', kind: 'cutover', title: 'Post-quantum by default', sub: 'ECDSA retired', text: 'Post-quantum accounts become the default and ECDSA is retired. How existing accounts retire their ECDSA key is still open: SETSELFDELEGATE (EIP-7851) is the current candidate, with EIP-8151 restricting ecRecover.', from: ['users-frames', 'sphincs-agg'] },

  // The north star and the contingency.
  { id: 'pqai-l1', col: 'out', row: 'cl', down: 'el', kind: 'north-star', title: 'PQAI L1', sub: 'hash-based', long: 'PQAI L1 (hash-based)', text: 'Consensus, data and execution all secured by hash-based cryptography. The strawmap places this in J*.', from: ['decoupled', 'xmss-att', 'leanda', 'sphincs-agg', 'users-default'] },
  { id: 'mv-pq', col: 'out', row: 'users', kind: 'contingency', title: 'MV-PQ', sub: 'minimum viable contingency', long: 'MV-PQ: the minimum viable contingency', text: 'The published 2029 baseline adds a minimum viable contingency (MV-PQ) to keep Ethereum running through Q-day with reduced guarantees. It is a fallback if the full path is not ready in time, not a step on it.', from: [] },

  // Across the whole timeline.
  { id: 'fv', col: 'now', until: 'j', row: 'fv', kind: 'ongoing', title: 'Formal verification and hardening', sub: 'zkEVM Formal Verification Project · EthLib', text: 'The EF\'s $20M, three-year zkEVM Formal Verification Project formally verifies critical cryptographic components, including the SNARK primitives behind post-quantum signature aggregation. EthLib specifies the consensus and execution primitives and the leanXMSS and leanSPHINCS signature schemes in Lean 4, as one formally verified library. Not tied to any fork.', from: [], see: [{ href: '#debate', label: 'Open debates' }] },
];

/** The box selected when the page loads. */
export const PATH_START = 'pqai-l1';

/** What sits either side of the forks shown. */
export const PATH_CONTEXT = 'Before: Glamsterdam (penciled in for Mainnet on 26 January 2027, ahead of Hegotá) carries no PQ work. After: data and execution keep moving, such as removing blob transactions in K*, with proofs of custody and an encrypted mempool further out and still uncertain.';

/** How far to trust the timings: shown under the drawing. */
export const PATH_DISCLAIMER = 'Hegotá in Q1 2027 is the release the EF favours (PQAI #2). Fork timings beyond Hegotá are rough strawmap estimates, subject to client benchmarks and AI-accelerated research.';

/** Where it comes from. The source links are added where it is shown. */
export const PATH_SOURCE = {
  url: 'https://strawmap.org/',
  label: 'strawmap.org',
  url2: 'https://blog.ethereum.org/2026/12/08/pqai-2',
  label2: 'PQAI #2',
  rest: '. Lines show throughlines, not hard dependencies.',
};
