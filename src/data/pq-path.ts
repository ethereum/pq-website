// "The path to post-quantum consensus" on /plan/: the team's working plan for the post-quantum
// transition, as a grid. Across, one sequence of columns (PATH_COLUMNS): a fork or a period to each,
// with its timing as far as it is known. The last column, the work after Bogotá, is drawn as secondary
// (`later`): a planning horizon with no date, not one fork. Down, a row to consensus and to execution, then
// wallets and users, then the leanVM bar, then data, whose one box waits on leanVM, then verification. leanVM is a bar of its
// steps that ends at a marker (PATH_MARKER); the work that waits on it is after the marker. A
// milestone is a container: a frame around the boxes that deliver it (`holds`), in their column. One
// that a frame can't reach without running over another row (leanDA, under the leanVM bar) feeds it by a line.
// Shared by the page (src/components/pqai/PqPath.astro) and its Markdown version
// (src/lib/page-md.ts), so the two never drift.
//
// EXEMPT from the primary-source rule (see AGENTS.md): the diagram's content (its columns, dates,
// tracks, marker, boxes and their text) is set by the team and is in flux. It comes from the team's
// annotations and feedback, not from published sources. A content sync or a review pass never changes
// it; it changes only when the team asks. The devnet table below (DEVNETS) is not exempt.

export type PathRowId = 'cl' | 'el' | 'users' | 'off' | 'dl' | 'fv';
export type PathColumnId = 'now' | 'pre' | 'h' | 'i' | 'b' | 'j';

/** The rows, top to bottom. */
export const PATH_ROWS: { id: PathRowId; label: string }[] = [
  { id: 'cl', label: 'Consensus' },
  { id: 'el', label: 'Execution' },
  { id: 'users', label: 'Wallets and users' },
  { id: 'off', label: 'leanVM proofs' },
  { id: 'dl', label: 'Data' },
  { id: 'fv', label: 'Verification' },
];

/** The columns, left to right: the fork, its timing and what it carries (a line to each part between dots). `later`: drawn as secondary. */
export const PATH_COLUMNS: { id: PathColumnId; fork: string; when: string; tag: string; later?: boolean }[] = [
  { id: 'now', fork: 'Today', when: 'Dec 2026', tag: 'Devnets' },
  { id: 'pre', fork: 'January 2027', when: 'Separate steps', tag: '7 Jan: pause · 26 Jan: Glamsterdam' },
  { id: 'h', fork: 'Heze + execution companion', when: 'Date open', tag: 'Key registration' },
  { id: 'i', fork: 'Izar', when: 'Date open', tag: 'PQ Orbit' },
  { id: 'b', fork: 'Bogotá', when: 'Date open', tag: 'Frame transactions' },
  { id: 'j', fork: 'Later work', when: 'No date', tag: 'May span several forks', later: true },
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
export const PATH_STATUS = 'PQ Orbit is scheduled for Izar. All Core Devs Consensus (ACDC) #194 chose it on 22 December 2026. Its final parameters and the Izar activation date are open. PQ Orbit is an interim design: once leanVM is ready to aggregate signatures, later work is meant to bring back full validator participation.';

/** The marker where leanVM is ready: a line down the drawing before the column named. */
export const PATH_MARKER: { label: string; before: PathColumnId; after: string } = {
  label: 'leanVM ready, team estimate Jul 2027',
  before: 'j',
  after: 'Full attestation, leanDA and leanSPHINCS aggregation wait on it. Each can ship on its own.',
};
export const PATH_MARKER_AFTER = 'After leanVM';

/** The tag on the two steps to post-quantum account options, before each one's count. */
export const PATH_READY = 'Account options';

/** The line under the drawing, and under it in the Markdown version. */
export const PATH_NOTE = 'Review draft of 30 December 2026, from the team\'s annotations, the 29 December execution call (ACDE #252) and the draft EIPs. Plans can change until the specifications are final. The attester slashing pause (7 January), the registration contract (no date) and Glamsterdam (26 January) are separate steps. Key registration is planned for Heze and a separate execution fork, PQ Orbit for Izar and Frame transactions for Bogotá. None of these forks has a confirmed Mainnet date. The registration cutoff is open: ACDC #194 agreed on a preparatory fork before Izar to stop key registrations, and the 28 December consensus breakout reconsidered it. Later work has no date and no fork. Other fork placements still need to be checked against published sources.';

export type PathNode = {
  id: string;
  col: PathColumnId;
  /** For a track across columns: the last column it reaches. */
  until?: PathColumnId;
  row: PathRowId;
  kind: PathKind;
  /** The box's label, where it is not its kind's own. */
  badge?: string;
  /** A tag in the box: one of the two steps to post-quantum account options, as its place in the count ("1/2"). */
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
  { id: 'users-ready', col: 'b', row: 'el', kind: 'milestone', title: 'PQ account options', sub: 'Opt-in, Frame transactions', text: 'Bogotá is planned to give accounts the option of post-quantum signatures, through Frame transactions. It is opt-in: wallets and apps must add support, and existing accounts are not migrated automatically. The activation date is open.', from: ['sphincs-frame', 'users-frames'], holds: ['sphincs-frame', 'users-frames'] },
  { id: 'consensus-ready', col: 'i', row: 'cl', kind: 'milestone', title: 'PQ consensus signatures', sub: 'Interim: PQ Orbit', text: 'At Izar, PQ Orbit replaces validators\' BLS signatures with hash-based ones, without waiting for signature aggregation. It is an interim design. Under the current draft (EIP-8558), only the attestations of a core set of validators count toward finality. A rotating sample of the others also attests, but does not count toward it. Full validator participation is meant to return later, once aggregation is ready. The activation date is open.', from: ['orbit-att'], holds: ['orbit-att'] },
  { id: 'pqai-l1-orbit', col: 'b', row: 'cl', kind: 'north-star', title: 'L1 PQAI: consensus + opt-in accounts', sub: 'Izar, then Bogotá', text: 'Two steps on the L1. Validator signatures change first, at Izar. Bogotá then lets accounts authorize transactions with post-quantum signatures. This does not make everything post-quantum secure: data commitments still rely on elliptic curves (KZG), and accounts that have not migrated still rely on ECDSA. The activation dates are open.', from: ['consensus-ready', 'users-ready'] },
  { id: 'pqai-full-orbit', col: 'j', row: 'cl', kind: 'north-star', title: 'Broader protocol PQ security', sub: 'Consensus, execution and data', when: 'No date, may span several forks', text: 'A planning horizon, not one confirmed fork: full attestation, hash-based data commitments and aggregated account signatures can each ship on their own. Hash-based data commitments improve the infrastructure that rollups build on. Each L2, wallet and app still needs its own migration, so a protocol that supports post-quantum cryptography does not mean that everything on Ethereum uses it.', from: ['orbit-agg', 'leanda-orbit', 'sphincs-agg-orbit'], holds: ['orbit-agg', 'sphincs-agg-orbit'] },

  // The boxes, in their order across each row.
  { id: 'orb-devnet', col: 'now', row: 'cl', kind: 'devnet', title: 'orb-devnet-0, orb-devnet-1', sub: 'orb-devnet-1 is live', long: 'orb-devnet-0 and orb-devnet-1', text: 'The PQ Orbit devnets. orb-devnet-0 tested PQ Orbit from genesis and was retired on 26 December 2026. orb-devnet-1 launched on 28 December 2026 with PQ Orbit active from genesis, and collects networking data. The full Heze-to-Izar transition is planned for izar-devnet-0.', from: [], see: [{ href: '#devnets', label: 'All devnets' }] },
  { id: 'daisugi', col: 'now', row: 'el', kind: 'devnet', title: 'Daisugi, hegota-devnet-1', long: 'Daisugi, hegota-devnet-0 and hegota-devnet-1', text: 'Daisugi was the first devnet to make user transactions quantum-safe, prototyping EIP-8288 on top of frame transactions (EIP-8141). hegota-devnet-0 is the first joint consensus and execution devnet. hegota-devnet-1, live since 29 December 2026, tests updated signatures and key registration.', from: [], see: [{ href: '#devnets', label: 'All devnets' }] },
  { id: 'users-now', col: 'now', row: 'users', kind: 'opt-in', title: 'Bunker mode, PQ smart accounts', long: 'Bunker mode and post-quantum smart accounts', text: 'PQAI #2 points users to “Bunker mode” to protect their wallets, and says post-quantum smart accounts through ERC-4337 are in active development.', from: [], see: [{ href: '/for-you/', label: 'What to do' }] },
  { id: 'slashing-pause', col: 'pre', row: 'cl', kind: 'scoped', badge: 'Scheduled', marks: ['EIP'], title: 'Attester slashing pause', sub: '7 Jan, 06:27:35 UTC', when: '7 January 2027, 06:27:35 UTC on Mainnet', text: 'A temporary change to the consensus layer (EIP-8560), with its own start time. It is not part of Glamsterdam, which is scheduled for 26 January 2027, or of key registration. From this time, updated nodes reject blocks that contain an attester slashing, so that forged BLS signatures could not be used to slash honest validators. Proposer slashings stay on. Attester slashings are meant to return after validators move to post-quantum signatures.', from: [], see: [{ href: '/for-you/#operators-7-jan', label: 'What node operators need to do' }, { href: '/briefs/eip8560/', label: 'EIP-8560 brief' }] },
  { id: 'prereg', col: 'pre', row: 'cl', kind: 'scoped', badge: 'Contract', title: 'Registration contract deployment', sub: 'date open', when: 'Date open', text: 'Deploying the contracts through which validators and builders register post-quantum keys (EIP-8483). They are not on Mainnet yet, and the date is open. This step is in this column because it comes before Heze, not because it is scheduled for January: it is separate from the attester slashing pause and from Glamsterdam. The contracts can queue registrations before a fork, and the consensus layer is planned to record them from Heze.', from: ['orb-devnet'] },
  { id: 'xmss-reg', col: 'h', row: 'cl', kind: 'scoped', badge: 'Needed for Izar (draft)', marks: ['EIP'], title: 'leanXMSS key registration', sub: 'EIP-8483', text: 'Operators prepare a validator\'s post-quantum (leanXMSS) keys. The account at its withdrawal address authorizes the registration (EIP-8483). Builders register their own keys through a separate contract. Heze is planned to let consensus clients record the keys, alongside a separate execution fork that carries EIP-8483 and has no name yet. To remain active at Izar, a validator needs an eligible finalized PQ registration. Under the draft (EIP-8558), a valid consolidation into another registered validator can preserve the stake in that target, but the validator that is consolidated does not stay active. The registration cutoff and late-registration rules are not final.', from: ['prereg'], see: [{ href: '/briefs/eip8483/', label: 'EIP-8483 brief' }] },
  { id: 'cred-00', col: 'h', row: 'cl', kind: 'cutover', title: 'New 0x00 validators blocked', sub: 'existing ones stay', text: 'From Heze, EIP-8365 is planned to stop deposits from creating validators with 0x00 (BLS) withdrawal credentials. Existing 0x00 validators can keep running, and can still convert to 0x01. They cannot register a post-quantum key until they convert to execution withdrawal credentials. The current Izar draft (EIP-8558) would remove that conversion, exit validators that have not registered, and leave the funds of those still on 0x00 locked. These are the terms of the draft, not final Mainnet rules.', from: [] },
  { id: 'sphincs-frame', col: 'b', row: 'el', kind: 'scoped', ready: '1/2', marks: ['EIP'], title: 'leanSPHINCS frame', sub: 'EIP-8141', text: 'Frame transactions (EIP-8141), scheduled for Bogotá, let an account authorize a transaction with a hash-based (leanSPHINCS) signature. Adding a new signature does not retire the old ECDSA key. EIP-7851 lets an account switch that key off for transactions and delegations. EIP-8151 then makes the ecRecover precompile reject it, which closes contract paths such as token permits. Contracts that check ECDSA signatures in their own code are not covered. Bogotá has no confirmed date: on ACDE #252, Ansgar Dietrichs said Frame transactions still aim for the end of Q1 or early Q2 2027.', from: ['daisugi'] },
  { id: 'users-frames', col: 'b', row: 'users', kind: 'opt-in', ready: '2/2', title: 'Frame transaction wallets', text: 'With Frame transactions (EIP-8141) on Mainnet, wallets can offer accounts that sign with post-quantum signatures. Wallets must support the new account options, and users must adopt them. In-place migration is intended where supported, so not every account is certain to keep its address. Opting in to a new signature does not retire the old ECDSA key. That is a separate step (EIP-7851 and EIP-8151), and until it is done the account is not fully protected.', from: ['users-now', 'sphincs-frame'] },
  { id: 'orbit-att', col: 'i', row: 'cl', kind: 'cutover', marks: ['EIP'], title: 'PQ Orbit attestations', sub: 'ACDC #194 decision', long: 'PQ Orbit: leanXMSS attestations, not aggregated', text: 'Scheduled for Izar by All Core Devs Consensus (ACDC) #194 on 22 December 2026. Validators attest with hash-based leanXMSS signatures that are not aggregated, so it does not wait for leanVM. Fewer validators attest each epoch: the largest, and a rotating sample of the rest. EIP-8558 is a draft, and its final parameters and the Izar activation date are open. It is meant to be temporary, until signature aggregation is ready.', from: ['xmss-reg'], see: [{ href: '/briefs/pq-orbit/', label: 'PQ Orbit' }] },
  { id: 'staker', col: 'i', row: 'cl', kind: 'open', badge: 'Under investigation', title: 'Izar staker changes', text: 'Changes at Izar that matter to stakers. ACDC #194 agreed on a preparatory fork, about 1,000 epochs (around four days) before Izar, to stop processing registrations. The 28 December consensus breakout reconsidered that plan, and both the fork and the registration cutoff are open. Under the current draft, Izar switches BLS keys off and exits unregistered validators. Under investigation and not committed: raising the max effective balance from 2,048 to 8,192 ETH, consolidation requests inside preregistration, mass consolidation applied at the fork, a custom sweep threshold (EIP-8148), possible automatic conversion of 0x01 to 0x02 credentials and a new post-quantum deposit contract.', from: ['xmss-reg', 'cred-00'] },
  { id: 'light-clients', col: 'i', row: 'users', kind: 'open', badge: 'Under investigation', title: 'Light clients', sub: 'no sync committee', text: 'PQ Orbit drops the sync committee, which breaks today\'s light clients. They are used by at least one large exchange for verification, and by bridges. What replaces them is to be defined.', from: ['orbit-att'] },
  { id: 'orbit-agg', col: 'j', row: 'cl', kind: 'open', title: 'Full attestation restored', sub: 'all validators attest', text: 'Every validator attests again, once signatures can be aggregated. It builds on PQ Orbit and on leanVM, not on Frame transactions. The design is not settled: PQ Gasper (EIP-8530), with leanVM aggregating the signatures, or PQ decoupled consensus (PQ-DC), which was proposed as the next step on the 15 December call. No fork or date is set.', from: ['orbit-att'], after: ['vm-bar-orbit'], see: [{ href: '/briefs/eip8530/', label: 'PQ Gasper (EIP-8530)' }] },
  { id: 'leanda-orbit', col: 'j', row: 'dl', kind: 'cutover', badge: 'Cutover, after leanVM', marks: ['EIP'], title: 'leanDA sampling', sub: 'replaces KZG', text: 'Data availability sampling with hash-based commitments, replacing the elliptic-curve (KZG) commitments used for blobs today. It waits on its own design and on leanVM proofs, not on Frame transactions. It improves the infrastructure that rollups build on, but each rollup still needs its own migration. No fork or date is set.', from: [], after: ['vm-bar-orbit'] },
  { id: 'sphincs-agg-orbit', col: 'j', row: 'el', kind: 'cutover', badge: 'Cutover, after leanVM', marks: ['EIP'], title: 'leanSPHINCS aggregation', text: 'Many hash-based transaction signatures proven together in one leanVM proof. It builds on the leanSPHINCS signatures in Frame transactions, and it needs leanVM. No fork or date is set.', from: ['sphincs-frame'], after: ['vm-bar-orbit'] },
  { id: 'vm-bar-orbit', col: 'now', until: 'b', row: 'off', kind: 'bar', title: 'leanVM proofs', steps: [
    { label: 'Now', text: 'Offchain R&D, devnets' },
    { label: 'Step 1', text: 'Code freeze' },
    { label: 'Step 2', text: 'Formal verification' },
    { label: 'Step 3', text: 'External audits' },
  ], when: 'Today to the end of July 2027 (the team\'s estimate, to be confirmed)', text: 'A minimal zkVM that aggregates hash-based signatures (leanXMSS and leanSPHINCS) and data proofs into one SNARK proof. It runs from today\'s offchain research and devnets through a code freeze, formal verification and external audits, to the end of July 2027 by the team\'s estimate, which is still to be confirmed. The work that needs leanVM comes after that.', from: [], see: [{ href: '/briefs/leanvm/', label: 'leanVM brief' }] },
  { id: 'fv', col: 'now', until: 'j', row: 'fv', kind: 'ongoing', title: 'Formal verification and audits', sub: 'leanVM formal verification and audits · leanXMSS and leanSPHINCS audits · registration contract audit', when: 'Ongoing', text: 'The verification and audit work the plan depends on: leanVM formal verification and audits, leanXMSS and leanSPHINCS audits, and the registration contract audit.', from: [] },
];

/** The boxes as both versions list them: row by row, top to bottom, each row's milestone first. */
const rowOf = (n: PathNode) => PATH_ROWS.findIndex((r) => r.id === n.row);
export const PATH_NODES_BY_ROW = [...PATH_NODES].sort((a, b) => rowOf(a) - rowOf(b));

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
  { name: 'heze-devnet-0', layer: 'Both', status: 'Upcoming', tests: 'The draft queues 46,000 post-quantum registrations before Heze. Launch depends on passing builds from at least three consensus clients and three execution clients.', href: 'https://notes.ethereum.org/@ethpandaops/heze-devnet-0', source: 'Draft devnet spec' },
  { name: 'orb-devnet-0', layer: 'Consensus', status: 'Retired', launched: '17 Dec 2026', tests: 'Tested PQ Orbit from genesis and reached finality. Some nodes ran out of disk space because blob expiry was not set, and ethPandaOps changed the setting. ethPandaOps archived the devnet on 26 December.', href: 'https://github.com/ethpandaops/ethereum-devnets/commit/c659dfae47f53db0c05df07e8212c87422f82d0c', source: 'Deployment record' },
  { name: 'orb-devnet-1', layer: 'Consensus', status: 'Retired', launched: '28 Dec 2026', tests: 'Collected networking data with PQ Orbit active from genesis. It used GossipSub, consensus-specs v1.7.3 and leanVM bindings v0.25.0. ethPandaOps retired it on 1 January.', href: 'https://github.com/ethpandaops/ethereum-devnets/commit/c4b8fbed9e2424cdedce95b4752ace9058d67b91', source: 'Deployment record' },
  { name: 'orb-devnet-2', layer: 'Consensus', status: 'Live', launched: '1 Jan 2027', tests: 'Tests PQ Orbit from genesis with different core sizes. The configuration schedules 160 to 640 votes per slot across 200 nodes. The full Heze-to-Izar transition is planned for izar-devnet-0.', href: 'https://dora.orb-devnet-2.ethpandaops.io/', source: 'Devnet explorer' },
  { name: 'hegota-devnet-1', layer: 'Both', status: 'Live', launched: '29 Dec 2026', tests: 'Tests updated signatures and key registration, VOUCH (EIP-8565) and SENDALL (EIP-4758). It uses linear hashing for Frame transactions. Attester slashings are paused from genesis and Heze activates at epoch 20.', href: 'https://dora.hegota-devnet-1.ethpandaops.io/', source: 'Devnet explorer' },
  { name: 'Daisugi', layer: 'Execution', status: 'Live', launched: '18 Nov 2026 (relaunch)', tests: 'Tests leanSPHINCS signatures for quantum-safe transactions. The 28 October PQTS breakout recorded a demo of one proof covering 20 signatures (EIP-8288).', href: 'https://daisugi.fyi/', source: 'daisugi.fyi' },
  { name: 'hegota-devnet-0', layer: 'Both', status: 'Live', launched: '14 Dec 2026', tests: 'Tests unaggregated leanSPHINCS in Frame transactions (EIP-8141), account migration (EIP-7851 and EIP-8151) and key registration (EIP-8483). Both registration contracts were deployed at genesis with the earlier parameters.', href: 'https://dora.hegota-devnet-0.ethpandaops.io/', source: 'Devnet explorer' },
];

/** The devnets as the table lists them (it opens on the live ones alone): those running now first, then those to come, then those that
 *  launched earlier, then retired ones; each group in the order above. */
const DEVNET_ORDER: Devnet['status'][] = ['Live', 'Upcoming', 'Launched', 'Retired'];
export const DEVNETS_SHOWN = DEVNET_ORDER.flatMap((s) => DEVNETS.filter((d) => d.status === s));
