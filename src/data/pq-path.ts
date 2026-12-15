// "The path to a post-quantum L1" on /plan/: the post-quantum line of the EF Protocol Strawmap
// (strawmap.org, revision of 14 Dec 2026), with positions from PQAI #2 and Ethlabs, as a grid: a column
// to each fork (today's devnets first, the north star last) and a row to each layer, in the
// Strawmap's order (consensus, data, execution, then offchain), with a row for wallets and users and
// a track for formal verification under them. Shared by the page (src/components/pqai/PqPath.astro)
// and its Markdown version (src/lib/page-md.ts), so the two never drift. Lines are throughlines,
// not hard dependencies. Fork dates in the Strawmap are draft estimates.

export type PathColumnId = 'now' | 'h' | 'i' | 'j' | 'out';
export type PathRowId = 'cl' | 'dl' | 'el' | 'off' | 'users' | 'fv';

/** The columns, left to right: the fork, its rough timing and how much PQAI it carries. */
export const PATH_COLUMNS: { id: PathColumnId; fork: string; when?: string; tag?: string }[] = [
  { id: 'now', fork: 'Today', when: 'Dec 2026', tag: 'Devnets' },
  { id: 'h', fork: 'Hegotá', when: 'Draft: mid 2027', tag: 'max PQAI' },
  { id: 'i', fork: 'I* / Izar', when: 'Draft: late 2027', tag: 'max PQAI' },
  { id: 'j', fork: 'J* upgrade' },
  { id: 'out', fork: 'North star' },
];

/** The rows, top to bottom: the Strawmap's layers (C, D, E, then offchain), then users, then verification. */
export const PATH_ROWS: { id: PathRowId; label: string }[] = [
  { id: 'cl', label: 'Consensus' },
  { id: 'dl', label: 'Data' },
  { id: 'el', label: 'Execution' },
  { id: 'off', label: 'Offchain' },
  { id: 'users', label: 'Wallets and users' },
  { id: 'fv', label: 'Verification' },
];

/** What kind of step a box is: shown as a badge and in the box's outline. */
export type PathKind = 'devnet' | 'scoped' | 'opt-in' | 'cutover' | 'unpinned' | 'research' | 'ongoing' | 'north-star' | 'contingency';
export const PATH_KINDS: Record<PathKind, { label: string; legend?: string }> = {
  devnet: { label: 'On devnets', legend: 'On devnets' },
  scoped: { label: 'Scoped', legend: 'Scoped for Hegotá' },
  'opt-in': { label: 'Opt-in', legend: 'Opt-in or additive' },
  cutover: { label: 'Cutover', legend: 'Protocol cutover, in research' },
  unpinned: { label: 'Fork not chosen', legend: 'Timing set, fork not chosen' },
  research: { label: 'Offchain R&D', legend: 'Offchain research' },
  ongoing: { label: 'Ongoing' },
  'north-star': { label: 'North star' },
  contingency: { label: 'Contingency' },
};

/** The two paths left to the first post-quantum consensus after ACDC #193 (10 Dec 2026), not yet chosen
 *  between. The drawing shows one at a time, with a switch over it; a box that belongs to one path only
 *  says which (`only`), and the lines to it are drawn only while that path is shown. */
export type PathScenario = 'gasper' | 'orbit';
export const PATH_SCENARIOS: { id: PathScenario; label: string; note: string }[] = [
  { id: 'gasper', label: 'PQ Gasper', note: 'Aggregates the new signatures with leanVM, so every validator keeps attesting, and consensus waits on leanVM being ready.' },
  { id: 'orbit', label: 'PQ Orbit', note: 'Does without leanVM, so it does not wait on it: fewer validators attest each epoch until leanVM lets every validator attest again.' },
];
export const PATH_SCENARIO_INTRO = 'First post-quantum consensus';
export const PATH_SCENARIO_STATUS = 'Not chosen yet. ACDC #193 left these two paths on 10 December.';

export type PathNode = {
  id: string;
  /** On one consensus path only. */
  only?: PathScenario;
  col: PathColumnId;
  row: PathRowId;
  /** For a track across columns, or a step not tied to one fork (`unpinned`): the last column it reaches. */
  until?: PathColumnId;
  /** When it is due, where that is not a fork's date (shown in its details). */
  when?: string;
  /** For the north star: the last row it reaches. */
  down?: PathRowId;
  kind: PathKind;
  /** Marks on the box: "EIP" (it has one), set opposite its kind; "Headliner" (the fork's), on a line under them. */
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
  { id: 'pq-devnet-1', col: 'now', row: 'cl', kind: 'devnet', title: 'pq-devnet-1 to pq-devnet-4', long: 'pq-devnet-1 through pq-devnet-4', text: 'Prototype a quantum-safe consensus layer: validators sign with hash-based XMSS in place of BLS, and leanVM aggregates the signatures. pq-devnet-1 launched on 27 November with eight consensus clients. pq-devnet-2 ran from 8 to 10 December at a larger scale. pq-devnet-3 tested Woof for relaying aggregation proofs. pq-devnet-4 replaced it on 12 December to test announce and pull. ethPandaOps archived pq-devnet-1 and pq-devnet-4 on 14 December.', from: [], see: [{ href: '#devnets', label: 'All devnets' }] },
  { id: 'daisugi', col: 'now', row: 'el', kind: 'devnet', title: 'Daisugi, hegota-devnet-0', long: 'Daisugi and hegota-devnet-0', text: 'Daisugi, running on a chain relaunched on 18 November, was the first devnet to make user transactions quantum-safe, prototyping EIP-8288 on top of frame transactions (EIP-8141). hegota-devnet-0, the first joint consensus and execution devnet for Hegotá, launched on 14 December. It tests unaggregated signatures, account migration and validator key registration.', from: [], see: [{ href: '#devnets', label: 'All devnets' }] },
  { id: 'users-now', col: 'now', row: 'users', kind: 'opt-in', title: 'Bunker mode, PQ smart accounts', long: 'Bunker mode and post-quantum smart accounts', text: 'PQAI #2 points users to “Bunker mode” to protect their wallets, and says post-quantum smart accounts through ERC-4337 are in active development. Specialist setups available today carry operational risks, such as being locked out of your own account, and are not recommended for most users.', from: [], see: [{ href: '/for-you/', label: 'What to do' }] },

  // Hegotá: the EF favors Mainnet in Q1 2027. The Strawmap estimates mid 2027.
  { id: 'xmss-reg', col: 'h', row: 'cl', kind: 'opt-in', marks: ['EIP'], title: 'leanXMSS registrations', sub: 'EIP-8483', text: 'Validators register hash-based (leanXMSS) keys alongside their BLS keys ahead of the switch, through EIP-8483, scheduled for Hegotá on 10 December. Registering is additive and activates nothing on its own. EIPs pull request #12888 updated registration to 144-bit single-tree leanXMSS. Pull request #12896 aligned the validator contract with leanVM bindings-v0.23.0-beta.3, which the joint devnet spec names for testing. All Core Devs is still evaluating the paths to post-quantum consensus.', from: ['pq-devnet-1'], see: [{ href: '/briefs/eip8483/', label: 'EIP-8483 brief' }, { href: 'https://eips.ethereum.org/EIPS/eip-8483', label: 'EIP-8483 on eips.ethereum.org' }] },
  { id: 'sphincs-frame', col: 'h', row: 'el', kind: 'scoped', marks: ['EIP'], title: 'leanSPHINCS frame', sub: 'on frame transactions (EIP-8141)', text: 'Lets an account sign with a hash-based (SPHINCS-family) signature inside a frame transaction. Frame transactions (EIP-8141), scheduled for Hegotá, let each account set its own validation rules. PQAI #2 says Hegotá “effectively provides full in-protocol PQAI security on the Execution Layer”. It protects the accounts that opt in, which matters most for accounts that have already exposed their public key by sending a transaction, and for high-value custody and bridges. The EF estimates that long-dormant, likely abandoned ETH is closer to 0.1% of supply.', from: ['daisugi'] },
  { id: 'leanvm', col: 'h', row: 'off', kind: 'research', title: 'leanVM proofs', text: 'A minimal zkVM that aggregates hash-based signatures (leanXMSS and leanSPHINCS) and data proofs into one SNARK proof, so post-quantum signatures stay cheap to verify onchain. Offchain work that feeds leanXMSS attestations, leanDA sampling and leanSPHINCS aggregation, so it serves both the consensus and the execution layer. PQ Gasper (EIP-8530) depends on it for consensus; PQ Orbit would ship the first post-quantum consensus without it.', from: ['pq-devnet-1'], see: [{ href: '/briefs/leanvm/', label: 'leanVM brief' }] },
  { id: 'users-frames', col: 'h', row: 'users', kind: 'opt-in', title: 'Frame transaction wallets', text: 'With frame transactions on Mainnet, wallets can offer accounts that sign with post-quantum signatures natively. Follow your wallet provider\'s announcements about post-quantum support.', from: ['users-now', 'sphincs-frame'] },

  // Izar (I*): the rest of the Strawmap's PQ line; timing is a rough estimate.
  { id: 'xmss-att', only: 'gasper', col: 'i', row: 'cl', kind: 'cutover', marks: ['EIP'], title: 'PQ Gasper attestations', sub: 'EIP-8530 · aggregated by leanVM', long: 'PQ Gasper: leanXMSS attestations aggregated by leanVM', text: 'Validators attest with hash-based leanXMSS signatures, and leanVM proofs aggregate them in place of BLS aggregation, so every validator keeps attesting each epoch. Today\'s consensus protocol, Gasper, stays. Validators that have not registered a leanXMSS key through EIP-8483 are exited at the fork. This path depends on leanVM being ready. Consensus signatures protect the chain\'s finality and liveness; users\' funds are secured by their accounts on the execution layer.', from: ['xmss-reg', 'leanvm'], see: [{ href: '/briefs/eip8530/', label: 'PQ Gasper (EIP-8530)' }] },
  { id: 'orbit-att', only: 'orbit', col: 'h', until: 'i', row: 'cl', kind: 'unpinned', title: 'PQ Orbit attestations', sub: 'no leanVM · target Q1 2027', when: 'Target Q1 2027 · Hegotá or Izar, not chosen yet', long: 'PQ Orbit: leanXMSS attestations, not aggregated', text: 'Validators attest with hash-based leanXMSS signatures that are not aggregated, so this path does not need leanVM. The published EIP-8558 draft caps the number of attestations per epoch. It gives up to 6,144 seats to the core and 2,048 seats to a group sampled from other validators. Proposers are still drawn from all validators. Economic security is lower until stake consolidates. Ethlabs targets Mainnet in Q1 2027. The proposal has no fork assignment. Consensus signatures protect the chain\'s finality and liveness; users\' funds are secured by their accounts on the execution layer.', from: ['xmss-reg'], see: [{ href: '/briefs/pq-orbit/', label: 'PQ Orbit' }] },
  { id: 'leanda', col: 'i', row: 'dl', kind: 'cutover', marks: ['EIP'], title: 'leanDA sampling', sub: 'post-quantum blobs', text: 'Data availability sampling with hash-based commitments, replacing the elliptic-curve (KZG) commitments used for blobs today. It depends on leanVM proofs.', from: ['leanvm'] },
  { id: 'sphincs-agg', col: 'i', row: 'el', kind: 'cutover', marks: ['EIP', 'Headliner'], title: 'Mempool aggregation (leanSPHINCS)', text: 'Many hash-based transaction signatures proven together in one leanVM proof, so large post-quantum signatures do not crowd out the block. This prepares the way to retire ECDSA.', from: ['leanvm', 'sphincs-frame'] },

  // J*: later candidate milestones without a fork assignment.
  { id: 'orbit-agg', only: 'orbit', col: 'j', row: 'cl', kind: 'cutover', when: 'Fork placement open', title: 'Aggregated attestations', sub: 'every validator attests again', long: 'After PQ Orbit: attestations aggregated by leanVM', text: 'PQ Orbit is a stepping stone: once leanVM is ready, its proofs aggregate the leanXMSS signatures and every validator attests again, as under PQ Gasper. No fork has been named for this. The 14 December Strawmap shows no PQAI milestone in J*.', from: ['orbit-att', 'leanvm'], see: [{ href: '/briefs/leanvm/', label: 'leanVM brief' }] },
  { id: 'users-default', col: 'j', row: 'users', kind: 'cutover', when: 'Fork placement open', title: 'Post-quantum by default', sub: 'ECDSA retired', text: 'Post-quantum accounts become the default and ECDSA is retired. How existing accounts retire their ECDSA key is still open: SETSELFDELEGATE (EIP-7851) is the current candidate, with EIP-8151 restricting ecRecover.', from: ['users-frames', 'sphincs-agg'] },

  // The north star and the contingency.
  { id: 'pqai-l1', col: 'out', row: 'cl', down: 'el', kind: 'north-star', title: 'PQAI L1', sub: 'hash-based', long: 'PQAI L1 (hash-based)', text: 'Consensus, data and execution all secured by hash-based cryptography. The 14 December draft Strawmap places this at I*.', from: ['xmss-att', 'orbit-agg', 'leanda', 'sphincs-agg', 'users-default'] },
  { id: 'mv-pq', col: 'out', row: 'users', kind: 'contingency', title: 'MV-PQ', sub: 'minimum viable contingency', long: 'MV-PQ: the minimum viable contingency', text: 'The published 2029 baseline adds a minimum viable contingency (MV-PQ) to keep Ethereum running through Q-day with reduced guarantees. It is a fallback if the full path is not ready in time, not a step on it.', from: [] },

  // Across the whole timeline.
  { id: 'fv', col: 'now', until: 'j', row: 'fv', kind: 'ongoing', title: 'Formal verification and hardening', sub: 'zkEVM Formal Verification Project · EthLib', text: 'The EF\'s $20M, three-year zkEVM Formal Verification Project formally verifies critical cryptographic components, including the SNARK primitives behind post-quantum signature aggregation. The consensus-specs and execution-specs, written and hardened by protocol experts, are the source: EthLib converts them into Lean 4 with the help of AI, as one formally verified library that also covers Ethereum’s hash-based signature schemes. Getting the consensus-specs production-ready has been, and is expected to remain, the bottleneck. Not tied to any fork.', from: [], see: [{ href: '#debate', label: 'Open debates' }] },
];

/** The post-quantum devnets, for the table under the path on /plan/ (#devnets). From Forkcast's records
 *  of the PQ-CL and PQTS calls, devnet specifications and deployment records, checked 14 Dec 2026.
 *  “Launched” confirms a past launch. “Live” reflects current network evidence. `launched` is left out
 *  for a devnet that has not launched. A retired devnet stays here with the status “Retired”, and the
 *  table lists it last (DEVNETS_SHOWN). */
export type Devnet = { name: string; layer: 'Consensus' | 'Execution' | 'Both'; status: 'Live' | 'Launched' | 'Retired' | 'Upcoming'; launched?: string; tests: string; href: string; source: string };
export const DEVNETS: Devnet[] = [
  { name: 'pq-devnet-1', layer: 'Consensus', status: 'Retired', launched: '27 Nov 2026', tests: 'Validators sign with leanXMSS in place of BLS, and leanVM aggregates the signatures, across all eight consensus clients. ethPandaOps archived it on 14 December.', href: 'https://github.com/ethpandaops/pq-devnets/commit/3c3950ae', source: 'Deployment record' },
  { name: 'pq-devnet-2', layer: 'Consensus', status: 'Retired', launched: '8 Dec 2026', tests: 'Ran with 65,536 validators and gossipsub as the baseline for relaying aggregation proofs. pq-devnet-3 replaced it on 10 December.', href: 'https://notes.ethereum.org/@ethpandaops/pq-devnet-2', source: 'Devnet spec' },
  { name: 'pq-devnet-3', layer: 'Consensus', status: 'Retired', launched: '10 Dec 2026', tests: 'Tested Woof on the same setup as pq-devnet-2. pq-devnet-4 replaced it on 12 December.', href: 'https://notes.ethereum.org/@ethpandaops/pq-devnet-3', source: 'Devnet spec' },
  { name: 'pq-devnet-4', layer: 'Consensus', status: 'Retired', launched: '12 Dec 2026', tests: 'Tested announce and pull with Woof on the same 65,536-validator setup as the previous two runs. ethPandaOps archived it on 14 December.', href: 'https://github.com/ethpandaops/pq-devnets/commit/37dacc978da73c2e4276e75b30647ac5bce98519', source: 'Deployment record' },
  { name: 'pq-devnet-5', layer: 'Consensus', status: 'Upcoming', tests: 'The planned test uses single-layer leanXMSS. An open ethPandaOps documentation change proposes the experimental PQ Orbit branch and leanVM bindings v0.24.0-beta.1. The draft spec gives no launch date. PQ-CL #10 discussed parallel PQ Orbit and PQ Gasper devnets that fork from Gloas through Hegotá to Izar. Names and dates are unsettled.', href: 'https://notes.ethereum.org/@ethpandaops/pq-devnet-5', source: 'Draft devnet spec' },
  { name: 'pq-devnet-6', layer: 'Consensus', status: 'Upcoming', tests: 'The 11 December consensus breakout discussed this name for a PQ Orbit test. The 15 December breakout named the planned genesis run orb-devnet-0. No separate pq-devnet-6 launch record was available on 15 December.', href: 'https://forkcast.org/calls/pqcl/010/', source: 'PQ-CL #10' },
  { name: 'orb-devnet-0', layer: 'Consensus', status: 'Upcoming', tests: 'Tests PQ Orbit from genesis using the earlier Hegotá registration contract. The draft targets 16 December with at least three consensus clients, with 18 December as a fallback.', href: 'https://notes.ethereum.org/@ethpandaops/orb-devnet-0', source: 'Draft devnet spec' },
  { name: 'hegota-devnet-1', layer: 'Both', status: 'Upcoming', tests: 'The next joint Hegotá devnet targets 18 December, subject to specifications and client releases.', href: 'https://forkcast.org/calls/acdt/107/', source: 'ACDT #107' },
  { name: 'Daisugi', layer: 'Execution', status: 'Live', launched: '18 Nov 2026 (relaunch)', tests: 'Tests leanSPHINCS signatures for quantum-safe transactions. The 28 October PQTS breakout recorded a demo of one proof covering 20 signatures (EIP-8288).', href: 'https://daisugi.fyi/', source: 'daisugi.fyi' },
  { name: 'hegota-devnet-0', layer: 'Both', status: 'Live', launched: '14 Dec 2026', tests: 'Tests unaggregated leanSPHINCS in Frame transactions (EIP-8141), account migration (EIP-7851 and EIP-8151) and key registration (EIP-8483). Both registration contracts were deployed at genesis with the earlier parameters.', href: 'https://dora.hegota-devnet-0.ethpandaops.io/', source: 'Devnet explorer' },
];

/** The devnets as the table lists them: those running now first, then those to come, then those that
 *  launched earlier, then retired ones; each group in the order above. */
const DEVNET_ORDER: Devnet['status'][] = ['Live', 'Upcoming', 'Launched', 'Retired'];
export const DEVNETS_SHOWN = DEVNET_ORDER.flatMap((s) => DEVNETS.filter((d) => d.status === s));

/** What sits either side of the forks shown. */
export const PATH_CONTEXT = 'Before: Glamsterdam (scheduled for Mainnet on 26 January 2027, ahead of Hegotá) carries no PQ work. After: data and execution keep moving, such as removing blob transactions in K*, with proofs of custody and an encrypted mempool further out and still uncertain.';

/** Where it comes from. The source links are added where it is shown. */
export const PATH_SOURCE = {
  url: 'https://strawmap.org/',
  label: 'strawmap.org',
  revision: 'draft of 14 Dec 2026',
  url2: 'https://blog.ethereum.org/2026/12/08/pqai-2',
  label2: 'PQAI #2',
  rest: '. Lines show throughlines, not hard dependencies.',
};
