import { RECORDINGS_URL } from '../config/cambridge';
export const resources = [
  { label: 'leanEthereum GitHub org', href: 'https://github.com/leanEthereum', description: 'github.com/leanEthereum' },
  { label: 'leanVM', href: 'https://github.com/leanEthereum/leanVM', description: 'The minimal zkVM for aggregating post-quantum signatures.' },
  { label: 'leanSPHINCS', href: 'https://github.com/ethereum/lean-sphincs', description: 'The stateless hash-based signature scheme for Ethereum accounts, with its parameters and a Lean 4 security proof.' },
  { label: 'Hash-Based Multi-Signatures for Post-Quantum Ethereum (paper)', href: 'https://eprint.iacr.org/2025/055.pdf', description: 'eprint.iacr.org/2025/055.pdf' },
  { label: 'Securing Elliptic Curve Cryptocurrencies Against Quantum (Google × EF)', href: 'https://quantumai.google/static/site-assets/downloads/cryptocurrency-whitepaper.pdf', description: 'quantumai.google' },
  { label: 'Post-quantum consensus calls', href: 'https://youtube.com/playlist?list=PLQhQJmWcNH2k', description: 'YouTube playlist' },
  { label: 'Post-quantum transaction signatures', href: 'https://youtube.com/playlist?list=PLJqWcTqh_zKEOum3uR0odkH59fmGUYuZB', description: 'YouTube playlist' },
  { label: 'Post-quantum interoperability', href: 'https://youtube.com/playlist?list=PLJqWcTqh_zKF_Q9HNXBLW_AtktsjToTIu', description: 'YouTube playlist' },
  { label: 'lean Ethereum', href: 'https://youtube.com/playlist?list=PLJqWcTqh_zKGGuO_q1dgYLsfUoX1sNhWM', description: 'YouTube playlist' },
  { label: 'EF Protocol L1 roadmap', href: 'https://strawmap.org', description: 'strawmap.org' },
  { label: 'Forkcast', href: 'https://forkcast.org', description: "Summaries and agendas for Ethereum's core dev calls." },
];

/** The repositories and papers as cards (LinkCards): what kind of thing each is, its name, a line
 *  about it where the list has one (not a bare address), and the site it is on. The playlists are
 *  left out: they are under Videos. */
const KIND: [RegExp, string][] = [[/github\.com/, 'Repository'], [/\.pdf$/, 'Paper'], [/strawmap\.org/, 'Roadmap'], [/forkcast\.org/, 'Calls']];
export const resourceCards = () =>
  resources
    .filter((r) => r.description !== 'YouTube playlist')
    .map((r) => ({
      label: KIND.find(([re]) => re.test(r.href))?.[1],
      title: r.label.replace(/ \(paper\)$/, ''),
      text: /^[\w.-]+\.[a-z]{2,}(\/\S*)?$/.test(r.description) ? undefined : r.description,
      meta: new URL(r.href).hostname.replace(/^www\./, ''),
      href: r.href,
    }));

/** The playlists as cards: those in the list above, then the Cambridge workshop recordings. Each
 *  shows the thumbnail of its first video (public/thumbs/, 640 x 360, saved from YouTube). */
const THUMB: Record<string, string> = {
  'Post-quantum transaction signatures': '/thumbs/pq-transaction-signatures.jpg',
  'Post-quantum consensus calls': '/thumbs/pq-cl-breakout.jpg',
  'Post-quantum interoperability': '/thumbs/pq-interop.jpg',
  'lean Ethereum': '/thumbs/lean-ethereum.jpg',
  'Cambridge workshop': '/thumbs/cambridge-workshop.jpg',
};
export const playlistCards = () =>
  [...resources.filter((r) => r.description === 'YouTube playlist'), { label: 'Cambridge workshop', href: RECORDINGS_URL }]
    .map((r) => ({ title: r.label, meta: 'YouTube', href: r.href, image: THUMB[r.label] }));

/** Single recordings as cards, each with its own thumbnail (public/thumbs/, 640 x 360, saved from
 *  YouTube). */
export const videoCards = () => [
  { title: 'PQAI community call: app and wallet impact', meta: 'YouTube', href: 'https://www.youtube.com/watch?v=p0TJ1uDb5Pk', image: '/thumbs/pqai-community-call.jpg' },
];
