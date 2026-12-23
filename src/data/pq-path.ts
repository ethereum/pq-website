// "The path to a post-quantum L1" on /plan/: the team's working plan for the post-quantum transition,
// as a grid. Across, a time axis of periods (PATH_SLOTS), the same on both consensus paths; each path
// places its columns on it (PATH_TRACKS), so switching the path moves the forks along the axis, and a
// column may span several periods. Down, a row to each layer (consensus, data, execution), then
// wallets and users, then the leanVM bar, then verification. leanVM is a bar of its steps that ends at
// a marker (PATH_MARKER); everything that depends on it starts after the marker. A milestone is a
// container: a frame around the boxes that deliver it (`holds`), in their column.
// Shared by the page (src/components/pqai/PqPath.astro) and its Markdown version
// (src/lib/page-md.ts), so the two never drift.
//
// EXEMPT from the primary-source rule (see AGENTS.md): the diagram's content (its columns, dates,
// tracks, marker, boxes and their text) is set by the team and is in flux. It comes from the team's
// annotations and feedback, not from published sources. A content sync or a review pass never changes
// it; it changes only when the team asks. The devnet table below (DEVNETS) is not exempt.

export type PathRowId = 'cl' | 'dl' | 'el' | 'users' | 'off' | 'fv';
export type PathColumnId = 'now' | 'pre' | 'h' | 'vm' | 'i' | 'j';
export type PathScenario = 'gasper' | 'orbit';
type By = Record<PathScenario, string>;

/** The rows, top to bottom. */
export const PATH_ROWS: { id: PathRowId; label: string }[] = [
  { id: 'cl', label: 'Consensus' },
  { id: 'dl', label: 'Data' },
  { id: 'el', label: 'Execution' },
  { id: 'users', label: 'Wallets and users' },
  { id: 'off', label: 'leanVM proofs' },
  { id: 'fv', label: 'Verification' },
];

/** The columns, left to right: the fork, its timing and what it carries (`whenBy` and `tagBy` where
 *  those differ by consensus path). `only`: shown on one consensus path. */
export const PATH_COLUMNS: { id: PathColumnId; fork: string; when?: string; whenBy?: By; tag?: string; tagBy?: By; only?: PathScenario }[] = [
  { id: 'now', fork: 'Today', when: 'Dec 2026', tag: 'Devnets' },
  { id: 'pre', fork: 'Pre-fork', when: 'Jan 2027', tag: 'Pre-reg + Glamsterdam' },
  { id: 'h', fork: 'Hegotá', when: 'Q1 2027', tag: 'PQ execution' },
  { id: 'vm', fork: 'leanVM', when: 'July 2027', tag: 'Freeze · verify · audit', only: 'gasper' },
  { id: 'i', fork: 'Izar', whenBy: { gasper: 'Aug 2027', orbit: 'Apr 2027' }, tagBy: { gasper: 'Full PQAI', orbit: 'L1 PQAI' } },
  { id: 'j', fork: 'J* upgrade', when: 'After leanVM', tag: 'Full PQAI', only: 'orbit' },
];

/** The axis: its periods, left to right, one track of the grid to each. */
export const PATH_SLOTS: { label: string }[] = [
  { label: 'Dec 2026' },
  { label: 'Jan 2027' },
  { label: 'Q1 2027' },
  { label: 'Apr 2027' },
  { label: 'Jul 2027' },
  { label: 'Aug 2027' },
];

/** The column in each track of the grid, by consensus path. A column named in several tracks in a
 *  row spans them: PQ Gasper's wait on leanVM runs from April to the end of July. null: nothing in
 *  that track on that path. */
export const PATH_TRACKS: Record<PathScenario, (PathColumnId | null)[]> = {
  gasper: ['now', 'pre', 'h', 'vm', 'vm', 'i'],
  orbit: ['now', 'pre', 'h', 'i', null, 'j'],
};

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

/** The two paths to the first post-quantum consensus, not yet chosen between. The drawing shows one at
 *  a time, with a switch over it; a box or column that belongs to one path only says which (`only`). */
export const PATH_SCENARIOS: { id: PathScenario; label: string; note: string }[] = [
  { id: 'gasper', label: 'PQ Gasper', note: 'Aggregates the new signatures with leanVM, so every validator keeps attesting. Consensus waits until leanVM is frozen, verified and audited (July 2027).' },
  { id: 'orbit', label: 'PQ Orbit', note: 'Does without leanVM, so it can ship first, targeting Izar (April 2027). Fewer validators attest each epoch until a later fork restores full attestation.' },
];
export const PATH_SCENARIO_INTRO = 'Two paths to post-quantum consensus';
export const PATH_SCENARIO_STATUS = 'Neither is chosen yet. A public Q&A is set for the All Core Devs Consensus call (ACDC) on 22 December. A formal decision follows then only if there is rough consensus, and otherwise at the first ACDC of 2027.';

/** The marker where leanVM is ready: a line down the drawing before the column named, by consensus path. */
export const PATH_MARKER: { label: string; before: Record<PathScenario, PathColumnId>; after: By } = {
  label: 'leanVM ready, end Jul 2027',
  before: { gasper: 'i', orbit: 'j' },
  after: { gasper: 'Gasper attestations, leanDA and leanSPHINCS aggregation start here.', orbit: 'Full attestation, leanDA and leanSPHINCS aggregation start here.' },
};
export const PATH_MARKER_AFTER = 'After leanVM';

/** The tag on the two steps that together make users and apps PQAI ready, before each one's count. */
export const PATH_READY = 'Users & apps';

/** The line under the drawing, and under it in the Markdown version. */
export const PATH_NOTE = 'Review draft of 15 December 2026, from the team\'s annotations. Not yet checked against published sources.';

export type PathNode = {
  id: string;
  /** On one consensus path only. */
  only?: PathScenario;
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

const VM_STEPS = [
  { label: 'Now', text: 'Offchain R&D, devnets' },
  { label: 'Step 1', text: 'Code freeze' },
  { label: 'Step 2', text: 'Formal verification' },
  { label: 'Step 3', text: 'External audits' },
];
const VM_TEXT = 'A minimal zkVM that aggregates hash-based signatures (leanXMSS and leanSPHINCS) and data proofs into one SNARK proof. It runs from today\'s offchain research and devnets through a code freeze, formal verification and external audits, to the end of July 2027. Everything that needs leanVM starts after that.';

export const PATH_NODES: PathNode[] = [
  // The milestones first, so each heads the cell it shares with what it holds.
  { id: 'users-ready', col: 'h', row: 'el', kind: 'milestone', title: 'Users & apps PQAI ready', sub: 'opt-in, frame transactions', text: 'Users and apps can secure their accounts with post-quantum signatures: the leanSPHINCS frame lets an account sign with a hash-based signature inside a frame transaction, and frame transaction wallets offer those accounts.', from: ['sphincs-frame', 'users-frames'], holds: ['sphincs-frame', 'users-frames'] },
  { id: 'pqai-l1', only: 'gasper', col: 'i', row: 'cl', kind: 'north-star', title: 'Full PQAI ready', sub: 'L1 & L2, hash-based', text: 'Consensus, data and execution all secured by hash-based cryptography. On this path it comes directly after the leanVM bar ends, in August 2027.', from: ['xmss-att', 'leanda', 'sphincs-agg'], holds: ['xmss-att', 'leanda', 'sphincs-agg'] },
  { id: 'pqai-l1-orbit', only: 'orbit', col: 'i', row: 'cl', kind: 'north-star', title: 'L1 PQAI ready', sub: 'hash-based', text: 'Consensus and execution secured by hash-based cryptography, in April 2027 on this path. Full attestation, leanDA sampling and leanSPHINCS aggregation follow it, once leanVM is ready.', from: ['orbit-att', 'sphincs-frame'], holds: ['orbit-att'] },
  { id: 'pqai-full-orbit', only: 'orbit', col: 'j', row: 'cl', kind: 'north-star', title: 'Full PQAI ready', sub: 'L1 & L2, hash-based', when: 'After leanVM', text: 'Consensus, data and execution all secured by hash-based cryptography. On this path it comes after the L1 is PQAI ready, once leanVM is ready and full attestation, leanDA sampling and leanSPHINCS aggregation are in.', from: ['orbit-agg', 'leanda-orbit', 'sphincs-agg-orbit'], holds: ['orbit-agg', 'leanda-orbit', 'sphincs-agg-orbit'] },

  // The boxes, in their order across each row.
  { id: 'pq-devnet-1', only: 'gasper', col: 'now', row: 'cl', kind: 'devnet', title: 'pq-devnet-1 to pq-devnet-4', long: 'pq-devnet-1 through pq-devnet-4', text: 'Prototype a quantum-safe consensus layer: validators sign with hash-based XMSS in place of BLS, and leanVM aggregates the signatures.', from: [], see: [{ href: '#devnets', label: 'All devnets' }] },
  { id: 'orb-devnet', only: 'orbit', col: 'now', row: 'cl', kind: 'devnet', title: 'orb-devnet-0, orb-devnet-1', sub: '16 Dec to end of December', long: 'orb-devnet-0 and orb-devnet-1', text: 'The PQ Orbit devnets, running from 16 December to the end of December.', from: [], see: [{ href: '#devnets', label: 'All devnets' }] },
  { id: 'daisugi', col: 'now', row: 'el', kind: 'devnet', title: 'Daisugi, hegota-devnet-0', long: 'Daisugi and hegota-devnet-0', text: 'Daisugi was the first devnet to make user transactions quantum-safe, prototyping EIP-8288 on top of frame transactions (EIP-8141). hegota-devnet-0 is the first joint consensus and execution devnet for Hegotá.', from: [], see: [{ href: '#devnets', label: 'All devnets' }] },
  { id: 'users-now', col: 'now', row: 'users', kind: 'opt-in', title: 'Bunker mode, PQ smart accounts', long: 'Bunker mode and post-quantum smart accounts', text: 'PQAI #2 points users to “Bunker mode” to protect their wallets, and says post-quantum smart accounts through ERC-4337 are in active development.', from: [], see: [{ href: '/for-you/', label: 'What to do' }] },
  { id: 'prereg', col: 'pre', row: 'cl', kind: 'scoped', badge: 'Contract', title: 'Preregistration contract deployed', sub: 'mid-Jan 2027 (target)', when: 'Mid-January 2027 (target, not decided)', text: 'The preregistration contract is deployed about mid-January 2027, a date that is not decided yet. From then, operators can start submitting their post-quantum keys. Glamsterdam follows on 26 January.', from: ['pq-devnet-1', 'orb-devnet'] },
  { id: 'xmss-reg', col: 'h', row: 'cl', kind: 'scoped', badge: 'Required before Izar', marks: ['EIP'], title: 'leanXMSS preregistrations', sub: 'EIP-8483', text: 'Every validator must preregister post-quantum (leanXMSS) keys before Izar, through EIP-8483. It is not opt-in: at Izar, BLS keys are deactivated and validators that have not registered are exited. Consensus clients start processing preregistrations at Hegotá, and registration stays open after it.', from: ['prereg'], see: [{ href: '/briefs/eip8483/', label: 'EIP-8483 brief' }] },
  { id: 'cred-00', col: 'h', row: 'cl', kind: 'cutover', title: '0x00 credentials retired', sub: 'move to 0x01 or 0x02', text: '0x00 (BLS) withdrawal credentials are disabled at Hegotá. Holders must move to 0x01 or 0x02 credentials to preregister. What happens to the stake of those who do not is still open.', from: [] },
  { id: 'sphincs-frame', col: 'h', row: 'el', kind: 'scoped', ready: '1/2', marks: ['EIP'], title: 'leanSPHINCS frame', sub: 'on frame transactions', text: 'Lets an account sign with a hash-based (SPHINCS-family) signature inside a frame transaction. Frame transactions (EIP-8141), scheduled for Hegotá, let each account set its own validation rules.', from: ['daisugi'] },
  { id: 'users-frames', col: 'h', row: 'users', kind: 'opt-in', ready: '2/2', title: 'Frame transaction wallets', text: 'With frame transactions on Mainnet, wallets can offer accounts that sign with post-quantum signatures natively.', from: ['users-now', 'sphincs-frame'] },
  { id: 'vm-gate', only: 'gasper', col: 'vm', row: 'cl', kind: 'open', badge: 'Gate', title: 'PQ Gasper waits on leanVM', text: 'PQ Gasper attestations can only start once leanVM is code-frozen, formally verified and audited, so Izar follows the leanVM bar and not a fixed quarter. The wait also gives registration tooling time to mature and be audited, and gives operators more weeks to preregister. That matters most for non-professional operators, who are otherwise exited at the fork.', from: ['xmss-reg'], after: ['vm-bar'] },
  { id: 'xmss-att', only: 'gasper', col: 'i', row: 'cl', kind: 'cutover', badge: 'Cutover, after leanVM', marks: ['EIP'], title: 'PQ Gasper attestations', sub: 'EIP-8530', long: 'PQ Gasper: leanXMSS attestations aggregated by leanVM', text: 'Validators attest with hash-based leanXMSS signatures, and leanVM proofs aggregate them in place of BLS aggregation, so every validator keeps attesting each epoch. It starts once leanVM is ready.', from: ['vm-gate'], after: ['vm-bar'], see: [{ href: '/briefs/eip8530/', label: 'PQ Gasper (EIP-8530)' }] },
  { id: 'orbit-att', only: 'orbit', col: 'i', row: 'cl', kind: 'cutover', marks: ['EIP'], title: 'PQ Orbit attestations', sub: 'EIP-8558 (draft), no leanVM', long: 'PQ Orbit: leanXMSS attestations, not aggregated', text: 'Validators attest with hash-based leanXMSS signatures that are not aggregated, so this path does not need leanVM and targets Izar in April 2027. Feedback from the PQ consensus breakout of 15 December: PQ Orbit may be more complex than first presented and needs more testing and devnets, and concentrating attesters in a few data centers is an open concern.', from: ['xmss-reg'], see: [{ href: '/briefs/pq-orbit/', label: 'PQ Orbit' }] },
  { id: 'staker', col: 'i', row: 'cl', kind: 'open', badge: 'Under investigation', title: 'Izar staker changes', text: 'Changes at Izar that matter to stakers, the same on either path. At the fork, BLS keys are switched off and unregistered validators are exited. Under investigation and not committed: raising the max effective balance from 2,048 to 8,192 ETH, consolidation requests inside preregistration, mass consolidation applied at the fork, a custom sweep threshold (EIP-8148), possible automatic conversion of 0x01 to 0x02 credentials and a new post-quantum deposit contract.', from: ['xmss-reg', 'cred-00'] },
  { id: 'light-clients', only: 'orbit', col: 'i', row: 'users', kind: 'open', badge: 'Under investigation', title: 'Light clients', sub: 'sync committee removed', text: 'PQ Orbit drops the sync committee, which breaks today\'s light clients. They are used by at least one large exchange for verification, and by bridges. What replaces them is to be defined.', from: ['orbit-att'] },
  { id: 'leanda', only: 'gasper', col: 'i', row: 'dl', kind: 'cutover', badge: 'Cutover, after leanVM', marks: ['EIP'], title: 'leanDA sampling', sub: 'L2 post-quantum blobs', text: 'Data availability sampling with hash-based commitments, replacing the elliptic-curve (KZG) commitments used for blobs today. It starts once leanVM is ready.', from: [], after: ['vm-bar'] },
  { id: 'sphincs-agg', only: 'gasper', col: 'i', row: 'el', kind: 'cutover', badge: 'Cutover, after leanVM', marks: ['EIP'], title: 'leanSPHINCS aggregation', text: 'Many hash-based transaction signatures proven together in one leanVM proof, so large post-quantum signatures do not crowd out the block. It starts once leanVM is ready.', from: ['sphincs-frame'], after: ['vm-bar'] },
  { id: 'orbit-agg', only: 'orbit', col: 'j', row: 'cl', kind: 'open', title: 'Full attestation restored', sub: 'all validators attest again', text: 'What follows PQ Orbit is not settled. Every validator attests again through PQ Gasper, or through PQ decoupled consensus (PQ-DC), which was proposed as the next step on the 15 December call. No fork has been named for this; J* is a placeholder.', from: ['pqai-l1-orbit'], after: ['vm-bar-orbit'] },
  { id: 'leanda-orbit', only: 'orbit', col: 'j', row: 'dl', kind: 'cutover', badge: 'Cutover, after leanVM', marks: ['EIP'], title: 'leanDA sampling', sub: 'L2 post-quantum blobs', text: 'Data availability sampling with hash-based commitments, replacing the elliptic-curve (KZG) commitments used for blobs today. On PQ Orbit it comes after the L1 is PQAI ready, once leanVM is ready.', from: ['pqai-l1-orbit'], after: ['vm-bar-orbit'] },
  { id: 'sphincs-agg-orbit', only: 'orbit', col: 'j', row: 'el', kind: 'cutover', badge: 'Cutover, after leanVM', marks: ['EIP'], title: 'leanSPHINCS aggregation', text: 'Many hash-based transaction signatures proven together in one leanVM proof. It needs leanVM, as leanDA sampling does, so on PQ Orbit it moves from Izar to J*.', from: ['sphincs-frame'], after: ['vm-bar-orbit'] },
  { id: 'vm-bar', only: 'gasper', col: 'now', until: 'vm', row: 'off', kind: 'bar', title: 'leanVM proofs', steps: VM_STEPS, when: 'Today to the end of July 2027', text: VM_TEXT, from: [], see: [{ href: '/briefs/leanvm/', label: 'leanVM brief' }] },
  { id: 'vm-bar-orbit', only: 'orbit', col: 'now', until: 'i', row: 'off', kind: 'bar', title: 'leanVM proofs', steps: VM_STEPS, when: 'Today to the end of July 2027', text: VM_TEXT, from: [], see: [{ href: '/briefs/leanvm/', label: 'leanVM brief' }] },
  { id: 'fv', col: 'now', until: 'j', row: 'fv', kind: 'ongoing', title: 'Formal verification and audits', sub: 'leanVM formal verification and audits · leanXMSS and leanSPHINCS audits · preregistration contract audit', when: 'Ongoing', text: 'The verification and audit work this path depends on: leanVM formal verification and audits, leanXMSS and leanSPHINCS audits, and the preregistration contract audit.', from: [] },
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
  { name: 'orb-devnet-0', layer: 'Consensus', status: 'Live', launched: '17 Dec 2026', tests: 'Tests PQ Orbit from genesis. The public explorer shows finalized epochs. Some nodes ran out of disk space because blob expiry was not set, and ethPandaOps has since changed the setting.', href: 'https://dora.orb-devnet-0.ethpandaops.io/', source: 'Devnet explorer' },
  { name: 'orb-devnet-1', layer: 'Consensus', status: 'Upcoming', tests: 'The draft tests PQ Orbit in Izar with leanVM bindings v0.25.0, updated registration contracts and GossipSub. On 22 December, ACDC #194 agreed that orb-devnet-1 activates PQ Orbit at the Izar fork. The launch date is not set.', href: 'https://notes.ethereum.org/@ethpandaops/orb-devnet-1', source: 'Draft devnet spec' },
  { name: 'hegota-devnet-1', layer: 'Both', status: 'Upcoming', tests: 'Tests updated signatures and key registration, the VOUCH instruction (EIP-8565) and SENDALL (EIP-4758). Execution fixtures shipped on 22 December. ethPandaOps is preparing tooling and client builds for a 22–23 December launch target.', href: 'https://notes.ethereum.org/@ethpandaops/hegota-devnet-1', source: 'Draft devnet spec' },
  { name: 'Daisugi', layer: 'Execution', status: 'Live', launched: '18 Nov 2026 (relaunch)', tests: 'Tests leanSPHINCS signatures for quantum-safe transactions. The 28 October PQTS breakout recorded a demo of one proof covering 20 signatures (EIP-8288).', href: 'https://daisugi.fyi/', source: 'daisugi.fyi' },
  { name: 'hegota-devnet-0', layer: 'Both', status: 'Live', launched: '14 Dec 2026', tests: 'Tests unaggregated leanSPHINCS in Frame transactions (EIP-8141), account migration (EIP-7851 and EIP-8151) and key registration (EIP-8483). Both registration contracts were deployed at genesis with the earlier parameters.', href: 'https://dora.hegota-devnet-0.ethpandaops.io/', source: 'Devnet explorer' },
];

/** The devnets as the table lists them (it opens on the live ones alone): those running now first, then those to come, then those that
 *  launched earlier, then retired ones; each group in the order above. */
const DEVNET_ORDER: Devnet['status'][] = ['Live', 'Upcoming', 'Launched', 'Retired'];
export const DEVNETS_SHOWN = DEVNET_ORDER.flatMap((s) => DEVNETS.filter((d) => d.status === s));
