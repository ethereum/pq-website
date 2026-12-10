// "The path to a post-quantum L1" on /roadmap/: the post-quantum line of the EF Protocol strawmap
// (strawmap.org, revision of 27 Nov 2026) as two forks of work and the outcome they meet in. Shared by
// the page (src/components/pqai/PqPath.astro) and its Markdown version (src/lib/page-md.ts), so the
// two never drift. Lines are throughlines, not hard dependencies.

export type PathColumnId = 'h' | 'i' | 'out';

/** The three columns, left to right: the fork, its rough timing and how much PQAI it carries. */
export const PATH_COLUMNS: { id: PathColumnId; fork: string; when?: string; tag?: string }[] = [
  { id: 'h', fork: 'Hegotá', when: 'Late 2027', tag: 'Some PQAI' },
  { id: 'i', fork: 'I*', when: 'Mid 2028', tag: 'Full PQAI' },
  { id: 'out', fork: 'Outcome' },
];

export type PathNode = {
  id: string;
  col: PathColumnId;
  /** The layer the work is on, or "North star" for the outcome. */
  layer: string;
  /** Marks on the box's top right: whether it has an EIP, whether it is the fork's headliner. */
  marks?: string[];
  title: string;
  /** The outcome's second line in its box. */
  sub?: string;
  /** The heading in the details, where it differs from the title. */
  long?: string;
  text: string;
  /** What feeds into this box: the ids of boxes in an earlier column. */
  from: string[];
};

/** The boxes, in their order down each column. */
export const PATH_NODES: PathNode[] = [
  { id: 'xmss-reg', col: 'h', layer: 'Consensus', marks: ['EIP'], title: 'leanXMSS registrations', text: 'Validators register hash-based (XMSS) keys ahead of the switch. Registering activates nothing on its own.', from: [] },
  { id: 'leanvm', col: 'h', layer: 'Cross-layer', title: 'leanVM proofs', text: 'A minimal proving system used to aggregate hash-based signatures and data proofs, so post-quantum keys stay cheap to verify. Offchain work.', from: [] },
  { id: 'sphincs-frame', col: 'h', layer: 'Execution', title: 'leanSPHINCS frame', text: 'Lets an account sign with a hash-based (SPHINCS-family) signature inside a frame transaction. Builds on frame transactions (EIP-8141), scheduled for Hegotá, which let each account set its own validation rules.', from: [] },
  { id: 'decoupled', col: 'i', layer: 'Consensus', marks: ['Headliner'], title: 'Decoupled consensus', text: 'The redesigned consensus that post-quantum attestations run on, named the leading candidate for I*.', from: [] },
  { id: 'xmss-att', col: 'i', layer: 'Consensus', title: 'leanXMSS attestations', text: 'Validators attest with hash-based signatures, aggregated with leanVM proofs.', from: ['xmss-reg', 'leanvm'] },
  { id: 'leanda', col: 'i', layer: 'Data', marks: ['EIP'], title: 'leanDA sampling', text: 'Data availability sampling with hash-based commitments, replacing the elliptic-curve commitments used for blobs today.', from: ['leanvm'] },
  { id: 'sphincs-agg', col: 'i', layer: 'Execution', marks: ['EIP', 'Headliner'], title: 'leanSPHINCS aggregation', text: 'Many hash-based transaction signatures proven together in one proof, so post-quantum transactions do not crowd out the block.', from: ['leanvm', 'sphincs-frame'] },
  { id: 'pqai-l1', col: 'out', layer: 'North star', title: 'PQAI L1', sub: 'hash-based', long: 'PQAI L1 (hash-based)', text: 'Consensus, data and execution all secured by hash-based cryptography. The strawmap places this in I*.', from: ['decoupled', 'xmss-att', 'leanda', 'sphincs-agg'] },
];

/** The box selected when the page loads. */
export const PATH_START = 'pqai-l1';

/** What sits either side of the two forks. */
export const PATH_CONTEXT = 'Before: Glamsterdam (early 2027) carries no PQ work. After: data and execution keep moving, such as removing blob transactions in K*, with proofs of custody and an encrypted mempool further out and still uncertain.';

/** Where it comes from, and how far to trust the timings. The source link is added where it is shown. */
export const PATH_SOURCE = {
  url: 'https://strawmap.org/',
  label: 'strawmap.org',
  rest: ", EF Protocol, revision of 27 Nov 2026. Fork timings are the strawmap's rough estimates, which its authors say to treat with scepticism. Lines show throughlines, not hard dependencies.",
};
