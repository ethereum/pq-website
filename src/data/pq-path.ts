// "The path to post-quantum consensus" on /plan/: the team's working plan for the post-quantum
// transition, as a grid. Across, one sequence of columns (PATH_COLUMNS): a fork or a period to each,
// with its timing as far as it is known. The last column, what follows Bogotá, is drawn as secondary
// (`later`): no fork is named for it and it has no date. Down, a row to each layer (consensus, data,
// execution), then wallets and users, then the leanVM bar, then verification. leanVM is a bar of its
// steps that ends at a marker (PATH_MARKER); everything that depends on it starts after the marker. A
// milestone is a container: a frame around the boxes that deliver it (`holds`), in their column.
// Shared by the page (src/components/pqai/PqPath.astro) and its Markdown version
// (src/lib/page-md.ts), so the two never drift.
//
// EXEMPT from the primary-source rule (see AGENTS.md): the diagram's content (its columns, dates,
// tracks, marker, boxes and their text) is set by the team and is in flux. It comes from the team's
// annotations and feedback, not from published sources. A content sync or a review pass never changes
// it; it changes only when the team asks. The devnet table below (DEVNETS) is not exempt.

export type PathRowId = 'cl' | 'dl' | 'el' | 'users' | 'off' | 'fv';
export type PathColumnId = 'now' | 'pre' | 'h' | 'i' | 'b' | 'j';

/** The rows, top to bottom. */
export const PATH_ROWS: { id: PathRowId; label: string }[] = [
  { id: 'cl', label: 'Consensus' },
  { id: 'dl', label: 'Data' },
  { id: 'el', label: 'Execution' },
  { id: 'users', label: 'Wallets and users' },
  { id: 'off', label: 'leanVM proofs' },
  { id: 'fv', label: 'Verification' },
];

/** The columns, left to right: the fork, its timing and what it carries. `later`: drawn as secondary. */
export const PATH_COLUMNS: { id: PathColumnId; fork: string; when: string; tag: string; later?: boolean }[] = [
  { id: 'now', fork: 'Today', when: 'Dec 2026', tag: 'Devnets' },
  { id: 'pre', fork: 'Glamsterdam', when: 'Jan 2027', tag: 'On 26 January; registration contracts, date open' },
  { id: 'h', fork: 'Heze + execution companion', when: 'Date open', tag: 'Key registration' },
  { id: 'i', fork: 'Izar', when: 'Date open', tag: 'PQ Orbit' },
  { id: 'b', fork: 'Bogotá', when: 'Date open', tag: 'Frame transactions' },
  { id: 'j', fork: 'Later fork', when: 'After leanVM', tag: 'Full PQAI', later: true },
];

/** How a box is drawn, and its label where it has no `badge`. `bar`: the leanVM bar, a track of steps. */
export type PathKind = 'devnet' | 'scoped' | 'opt-in' | 'cutover' | 'open' | 'bar' | 'ongoing' | 'milestone' | 'north-star';
export const PATH_KINDS: Record<PathKind, { label: string }> = {
  devnet: { label: 'On devnets' },
  scoped: { label: 'Scoped' },
  'opt-in': { label: 'Opt-in' },
  cutover: { label: 'Cutover' },
  open: { label: 'Undecided' },
  bar: { label: 'Offchain' },
  ongoing: { label: 'Ongoing' },
  milestone: { label: 'Milestone' },
  'north-star': { label: 'North star' },
};

/** The line over the drawing: what is decided and what is open. */
export const PATH_STATUS = 'PQ Orbit is scheduled for Izar. All Core Devs Consensus (ACDC) #194 chose it on 22 December 2026. Its final parameters and the Izar activation date are open. PQ Orbit is an interim design: once leanVM is ready to aggregate signatures, a later fork is meant to restore full attestation.';

/** The marker where leanVM is ready: a line down the drawing before the column named. */
export const PATH_MARKER: { label: string; before: PathColumnId; after: string } = {
  label: 'leanVM ready, team estimate Jul 2027',
  before: 'j',
  after: 'Full attestation, leanDA and leanSPHINCS aggregation start here.',
};
export const PATH_MARKER_AFTER = 'After leanVM';

/** The tag on the two steps that together make users and apps PQAI ready, before each one's count. */
export const PATH_READY = 'Users & apps';

/** The line under the drawing, and under it in the Markdown version. */
export const PATH_NOTE = 'Review draft of 30 December 2026, from the team\'s annotations and the 29 December execution call (ACDE #252). Heze and a separate execution fork will handle key registration. Izar is scheduled to switch validators to their post-quantum keys with PQ Orbit. Bogotá will bring Frame transactions. ACDC #194 agreed on a preparatory fork before Izar to stop key registrations. The 28 December consensus breakout reconsidered it, and the registration cutoff is open. The Mainnet dates of Heze, its execution companion, Izar and Bogotá are open too. Other dates and fork placements still need to be checked against published sources.';

export type PathNode = {
  id: string;
  col: PathColumnId;
  /** For a track across columns: the last column it reaches. */
  until?: PathColumnId;
  row: PathRowId;
  kind: PathKind;
  /** The box's label, where it is not its kind's own. */
  badge?: string;
  /** A tag in the box: one of the steps that together make users and apps PQAI ready, as its place in the count ("1/2"). */
  ready?: string;
  /** Marks on the box: "EIP" (it has one). */
  marks?: string[];
  title: string;
  /** The box's second line: short enough for one line. */
  sub?: string;
  /** The heading in the details, where it differs from the title. */
  long?: string;
  /** The steps of a bar, in order: a label and what the step is. */
  steps?: { label: string; text: string }[];
  /** When it is due, where that is not its column's date. */
  when?: string;
  text: string;
  /** What feeds into this box, drawn as lines: the ids of boxes in an earlier column. */
  from: string[];
  /** What it waits on without a line drawn: the leanVM bar, shown by the marker. */
  after?: string[];
  /** For a milestone, drawn as a container: the boxes inside it, in its column. It takes the first row of what it holds. */
  holds?: string[];
  /** Links on the page the details point to, where the box leads off this drawing. */
  see?: { href: string; label: string }[];
};

export const PATH_NODES: PathNode[] = [
  // The milestones first, so each heads the cell it shares with what it holds.
  { id: 'users-ready', col: 'b', row: 'el', kind: 'milestone', title: 'Users & apps PQAI ready', sub: 'opt-in, frame transactions', text: 'Users and apps can secure their accounts with post-quantum signatures: the leanSPHINCS frame lets an account sign with a hash-based signature inside a frame transaction, and frame transaction wallets offer those accounts.', from: ['sphincs-frame', 'users-frames'], holds: ['sphincs-frame', 'users-frames'] },
  { id: 'consensus-ready', col: 'i', row: 'cl', kind: 'milestone', title: 'Consensus PQ ready', sub: 'hash-based', text: 'Consensus secured by hash-based cryptography, at Izar. The activation date is open. Frame transactions, which let accounts sign with hash-based signatures, come in Bogotá, after Izar.', from: ['orbit-att'], holds: ['orbit-att'] },
  { id: 'pqai-l1-orbit', col: 'b', row: 'cl', kind: 'north-star', title: 'L1 PQAI ready', sub: 'consensus and execution', text: 'Consensus and execution secured by hash-based cryptography, at Bogotá: validators sign with post-quantum keys from Izar, and Frame transactions let accounts do the same. The activation dates are open. Full attestation, leanDA sampling and leanSPHINCS aggregation follow in a later fork, once leanVM is ready.', from: ['consensus-ready', 'users-ready'] },
  { id: 'pqai-full-orbit', col: 'j', row: 'cl', kind: 'north-star', title: 'Full PQAI ready', sub: 'L1 & L2, hash-based', when: 'After leanVM', text: 'Consensus, data and execution all secured by hash-based cryptography. It comes after the L1 is PQAI ready, once leanVM is ready and full attestation, leanDA sampling and leanSPHINCS aggregation are in.', from: ['orbit-agg', 'leanda-orbit', 'sphincs-agg-orbit'], holds: ['orbit-agg', 'leanda-orbit', 'sphincs-agg-orbit'] },

  // The boxes, in their order across each row.
  { id: 'orb-devnet', col: 'now', row: 'cl', kind: 'devnet', title: 'orb-devnet-0, orb-devnet-1', sub: 'orb-devnet-1 is live', long: 'orb-devnet-0 and orb-devnet-1', text: 'The PQ Orbit devnets. orb-devnet-0 tested PQ Orbit from genesis and was retired on 26 December 2026. orb-devnet-1 launched on 28 December 2026 with PQ Orbit active from genesis, and collects networking data. The full Heze-to-Izar transition is planned for izar-devnet-0.', from: [], see: [{ href: '#devnets', label: 'All devnets' }] },
  { id: 'daisugi', col: 'now', row: 'el', kind: 'devnet', title: 'Daisugi, hegota-devnet-1', long: 'Daisugi, hegota-devnet-0 and hegota-devnet-1', text: 'Daisugi was the first devnet to make user transactions quantum-safe, prototyping EIP-8288 on top of frame transactions (EIP-8141). hegota-devnet-0 is the first joint consensus and execution devnet. hegota-devnet-1, live since 29 December 2026, tests updated signatures and key registration.', from: [], see: [{ href: '#devnets', label: 'All devnets' }] },
  { id: 'users-now', col: 'now', row: 'users', kind: 'opt-in', title: 'Bunker mode, PQ smart accounts', long: 'Bunker mode and post-quantum smart accounts', text: 'PQAI #2 points users to “Bunker mode” to protect their wallets, and says post-quantum smart accounts through ERC-4337 are in active development.', from: [], see: [{ href: '/for-you/', label: 'What to do' }] },
  { id: 'prereg', col: 'pre', row: 'cl', kind: 'scoped', badge: 'Contract', title: 'Preregistration contract deployed', sub: 'date open', when: 'Date open', text: 'Operators can start submitting their post-quantum keys once the preregistration contract is deployed. The date is open: on ACDE #252, Kevaundray Wedderburn said it would ideally be 7 January 2027, as part of a tentative timeline. The consensus layer records the keys from Heze. Glamsterdam is scheduled for 26 January 2027.', from: ['orb-devnet'] },
  { id: 'xmss-reg', col: 'h', row: 'cl', kind: 'scoped', badge: 'Required before Izar', marks: ['EIP'], title: 'leanXMSS preregistrations', sub: 'EIP-8483', text: 'Every validator must preregister post-quantum (leanXMSS) keys before Izar, through EIP-8483. It is not opt-in: at Izar, BLS keys are deactivated and validators that have not registered are exited. Heze lets consensus clients record keys, alongside a separate execution fork that carries EIP-8483 and has no name yet. The cutoff and whether validators can register after Izar remain open.', from: ['prereg'], see: [{ href: '/briefs/eip8483/', label: 'EIP-8483 brief' }] },
  { id: 'cred-00', col: 'h', row: 'cl', kind: 'cutover', title: 'New 0x00 validators blocked', sub: 'existing ones keep running', text: 'From Heze, deposits can no longer create validators with 0x00 (BLS) withdrawal credentials (EIP-8365). Existing 0x00 validators keep running and can convert to 0x01. Convert to 0x01 before Izar to register a post-quantum key: EIP-8483 registrations are ignored for 0x00 validators, and the PQ Orbit draft (EIP-8558) removes the conversion at Izar.', from: [] },
  { id: 'sphincs-frame', col: 'b', row: 'el', kind: 'scoped', ready: '1/2', marks: ['EIP'], title: 'leanSPHINCS frame', sub: 'on frame transactions', text: 'Lets an account sign with a hash-based (SPHINCS-family) signature inside a frame transaction. Frame transactions (EIP-8141), scheduled for Bogotá, let each account set its own validation rules. Bogotá has no confirmed date: on ACDE #252, Ansgar Dietrichs said it still aims for the end of Q1 or early Q2 2027.', from: ['daisugi'] },
  { id: 'users-frames', col: 'b', row: 'users', kind: 'opt-in', ready: '2/2', title: 'Frame transaction wallets', text: 'With frame transactions on Mainnet, at Bogotá, wallets can offer accounts that sign with post-quantum signatures natively.', from: ['users-now', 'sphincs-frame'] },
  { id: 'orbit-att', col: 'i', row: 'cl', kind: 'cutover', marks: ['EIP'], title: 'PQ Orbit attestations', sub: 'Scheduled by ACDC #194', long: 'PQ Orbit: leanXMSS attestations, not aggregated', text: 'Scheduled for Izar by All Core Devs Consensus (ACDC) #194 on 22 December 2026. Validators attest with hash-based leanXMSS signatures that are not aggregated, so it does not wait for leanVM. Fewer validators attest each epoch: the largest, and a rotating sample of the rest. EIP-8558 is a draft, and its final parameters and the Izar activation date are open. It is meant to be temporary, until signature aggregation is ready.', from: ['xmss-reg'], see: [{ href: '/briefs/pq-orbit/', label: 'PQ Orbit' }] },
  { id: 'staker', col: 'i', row: 'cl', kind: 'open', badge: 'Under investigation', title: 'Izar staker changes', text: 'Changes at Izar that matter to stakers. ACDC #194 agreed on a preparatory fork, about 1,000 epochs (around four days) before Izar, to stop processing registrations. The 28 December consensus breakout reconsidered that plan, and both the fork and the registration cutoff are open. At Izar, BLS keys are switched off and unregistered validators are exited. Under investigation and not committed: raising the max effective balance from 2,048 to 8,192 ETH, consolidation requests inside preregistration, mass consolidation applied at the fork, a custom sweep threshold (EIP-8148), possible automatic conversion of 0x01 to 0x02 credentials and a new post-quantum deposit contract.', from: ['xmss-reg', 'cred-00'] },
  { id: 'light-clients', col: 'i', row: 'users', kind: 'open', badge: 'Under investigation', title: 'Light clients', sub: 'sync committee removed', text: 'PQ Orbit drops the sync committee, which breaks today\'s light clients. They are used by at least one large exchange for verification, and by bridges. What replaces them is to be defined.', from: ['orbit-att'] },
  { id: 'orbit-agg', col: 'j', row: 'cl', kind: 'open', title: 'Full attestation restored', sub: 'all validators attest again', text: 'What follows PQ Orbit is not settled. Every validator attests again through PQ Gasper (EIP-8530), with leanVM aggregating the signatures, or through PQ decoupled consensus (PQ-DC), which was proposed as the next step on the 15 December call. No fork has been named for this; J* is a placeholder.', from: ['pqai-l1-orbit'], after: ['vm-bar-orbit'], see: [{ href: '/briefs/eip8530/', label: 'PQ Gasper (EIP-8530)' }] },
  { id: 'leanda-orbit', col: 'j', row: 'dl', kind: 'cutover', badge: 'Cutover, after leanVM', marks: ['EIP'], title: 'leanDA sampling', sub: 'L2 post-quantum blobs', text: 'Data availability sampling with hash-based commitments, replacing the elliptic-curve (KZG) commitments used for blobs today. It comes after the L1 is PQAI ready, once leanVM is ready.', from: ['pqai-l1-orbit'], after: ['vm-bar-orbit'] },
  { id: 'sphincs-agg-orbit', col: 'j', row: 'el', kind: 'cutover', badge: 'Cutover, after leanVM', marks: ['EIP'], title: 'leanSPHINCS aggregation', text: 'Many hash-based transaction signatures proven together in one leanVM proof. It needs leanVM, as leanDA sampling does, so it comes after Bogotá.', from: ['sphincs-frame'], after: ['vm-bar-orbit'] },
  { id: 'vm-bar-orbit', col: 'now', until: 'b', row: 'off', kind: 'bar', title: 'leanVM proofs', steps: [
    { label: 'Now', text: 'Offchain R&D, devnets' },
    { label: 'Step 1', text: 'Code freeze' },
    { label: 'Step 2', text: 'Formal verification' },
    { label: 'Step 3', text: 'External audits' },
  ], when: 'Today to the end of July 2027 (the team\'s estimate)', text: 'A minimal zkVM that aggregates hash-based signatures (leanXMSS and leanSPHINCS) and data proofs into one SNARK proof. It runs from today\'s offchain research and devnets through a code freeze, formal verification and external audits, to the end of July 2027 by the team\'s estimate. Everything that needs leanVM starts after that.', from: [], see: [{ href: '/briefs/leanvm/', label: 'leanVM brief' }] },
  { id: 'fv', col: 'now', until: 'j', row: 'fv', kind: 'ongoing', title: 'Formal verification and audits', sub: 'leanVM formal verification and audits · leanXMSS and leanSPHINCS audits · preregistration contract audit', when: 'Ongoing', text: 'The verification and audit work the plan depends on: leanVM formal verification and audits, leanXMSS and leanSPHINCS audits, and the preregistration contract audit.', from: [] },
];

/** The post-quantum devnets, for the table in its own section of /plan/ (#devnets). From Forkcast's records
 *  of the PQ-CL and PQTS calls, devnet specifications and deployment records, checked 14 Dec 2026
 *  (orb-devnet-0: its draft spec, checked 15 Dec 2026).
 *  “Launched” confirms a past launch. “Live” reflects current network evidence. `launched` is left out
 *  for a devnet that has not launched. A retired devnet stays here with the status “Retired”, and the
 *  table lists it last (DEVNETS_SHOWN). */
export type Devnet = { name: string; layer: 'Consensus' | 'Execution' | 'Both'; status: 'Live' | 'Launched' | 'Retired' | 'Upcoming'; launched?: string; tests: string; href: string; source: string };
const DEVNETS: Devnet[] = [
  { name: 'pq-devnet-1', layer: 'Consensus', status: 'Retired', launched: '27 Nov 2026', tests: 'Validators sign with leanXMSS in place of BLS, and leanVM aggregates the signatures, across all eight consensus clients. ethPandaOps archived it on 14 December.', href: 'https://github.com/ethpandaops/pq-devnets/commit/3c3950ae', source: 'Deployment record' },
  { name: 'pq-devnet-2', layer: 'Consensus', status: 'Retired', launched: '8 Dec 2026', tests: 'Ran with 65,536 validators and gossipsub as the baseline for relaying aggregation proofs. pq-devnet-3 replaced it on 10 December.', href: 'https://notes.ethereum.org/@ethpandaops/pq-devnet-2', source: 'Devnet spec' },
  { name: 'pq-devnet-3', layer: 'Consensus', status: 'Retired', launched: '10 Dec 2026', tests: 'Tested Woof on the same setup as pq-devnet-2. pq-devnet-4 replaced it on 12 December.', href: 'https://notes.ethereum.org/@ethpandaops/pq-devnet-3', source: 'Devnet spec' },
  { name: 'pq-devnet-4', layer: 'Consensus', status: 'Retired', launched: '12 Dec 2026', tests: 'Tested announce and pull with Woof on the same 65,536-validator setup as the previous two runs. ethPandaOps archived it on 14 December.', href: 'https://github.com/ethpandaops/pq-devnets/commit/37dacc978da73c2e4276e75b30647ac5bce98519', source: 'Deployment record' },
  { name: 'pq-devnet-5', layer: 'Consensus', status: 'Upcoming', tests: 'The draft tests the move from Hegotá to post-quantum consensus with aggregated signatures. Validators register keys and submit consolidation requests before the fork. Woof relays proofs using announce and pull. No launch date is set.', href: 'https://notes.ethereum.org/@ethpandaops/pq-devnet-5', source: 'Draft devnet spec' },
  { name: 'orb-devnet-0', layer: 'Consensus', status: 'Retired', launched: '17 Dec 2026', tests: 'Tested PQ Orbit from genesis and reached finality. Some nodes ran out of disk space because blob expiry was not set, and ethPandaOps changed the setting. ethPandaOps archived the devnet on 26 December.', href: 'https://github.com/ethpandaops/ethereum-devnets/commit/c659dfae47f53db0c05df07e8212c87422f82d0c', source: 'Deployment record' },
  { name: 'orb-devnet-1', layer: 'Consensus', status: 'Live', launched: '28 Dec 2026', tests: 'Collects networking data with PQ Orbit active from genesis. It uses GossipSub, consensus-specs v1.7.3 and leanVM bindings v0.25.0. The full Heze-to-Izar transition is planned for izar-devnet-0.', href: 'https://dora.orb-devnet-1.ethpandaops.io/', source: 'Devnet explorer' },
  { name: 'hegota-devnet-1', layer: 'Both', status: 'Live', launched: '29 Dec 2026', tests: 'Tests updated signatures and key registration, VOUCH (EIP-8565) and SENDALL (EIP-4758). It uses linear hashing for Frame transactions. Attester slashings are paused from genesis and Heze activates at epoch 20.', href: 'https://dora.hegota-devnet-1.ethpandaops.io/', source: 'Devnet explorer' },
  { name: 'Daisugi', layer: 'Execution', status: 'Live', launched: '18 Nov 2026 (relaunch)', tests: 'Tests leanSPHINCS signatures for quantum-safe transactions. The 28 October PQTS breakout recorded a demo of one proof covering 20 signatures (EIP-8288).', href: 'https://daisugi.fyi/', source: 'daisugi.fyi' },
  { name: 'hegota-devnet-0', layer: 'Both', status: 'Live', launched: '14 Dec 2026', tests: 'Tests unaggregated leanSPHINCS in Frame transactions (EIP-8141), account migration (EIP-7851 and EIP-8151) and key registration (EIP-8483). Both registration contracts were deployed at genesis with the earlier parameters.', href: 'https://dora.hegota-devnet-0.ethpandaops.io/', source: 'Devnet explorer' },
];

/** The devnets as the table lists them (it opens on the live ones alone): those running now first, then those to come, then those that
 *  launched earlier, then retired ones; each group in the order above. */
const DEVNET_ORDER: Devnet['status'][] = ['Live', 'Upcoming', 'Launched', 'Retired'];
export const DEVNETS_SHOWN = DEVNET_ORDER.flatMap((s) => DEVNETS.filter((d) => d.status === s));
