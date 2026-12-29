// llms.txt and llms-full.txt (src/pages/llms.txt.ts and src/pages/llms-full.txt.ts). llms.txt is the
// short guide: the menus, the target, the fork list and the brief count, from the page sources, with
// the short summaries, the resource list, the workshop and the contact lines written here.
// llms-full.txt is every page's Markdown twin (src/lib/page-md.ts), joined.
// The Explainers line follows the menu, so it comes back on its own when EXPLAINERS_ENABLED is on.
import { NAV_GROUPS, FOR_YOU, LAST_UPDATED_DISPLAY } from '../config/site';
import { faqCategories } from '../data/faq';
import { ordered, pqai } from './pqai';
import { PAGE_IDS, markdownPath, pageFromPath } from './seo';
import { pageMarkdown } from './page-md';

const SITE = 'https://pq.ethereum.org';
const TAGLINE = 'Securing the protocol for the next century and beyond. Post-quantum and AI-era Ethereum (formerly Post-Quantum Ethereum).';


/** What each page holds, for the Pages list. Pages not named here use their menu description. */
async function pageSummaries() {
  const { R } = await pqai();
  const faqCount = (await ordered('faq')).length + faqCategories.reduce((n, c) => n + c.questions.length, 0);
  const words = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty', 'twenty-one', 'twenty-two', 'twenty-three', 'twenty-four'];
  return {
    transition: 'Why the cryptography has to change, layer by layer: overview, the four things that change (accounts, validators, data, code), and where the work stands',
    learn: 'How each piece works, with interactive figures. Drafts under review: EIP-8141 Frame transactions (https://pq.ethereum.org/learn/frame-transactions/) and leanVM, a proof system built from zero (https://pq.ethereum.org/learn/leanvm/). An explainer on hash-based signatures is coming.',
    faq: `Plain answers on quantum risk and AI-era security, ${words[faqCount] ?? faqCount} in all`,
    roadmap: 'Ethlabs\' H1 2027 target, progress toward it, the post-quantum fork sequence, and the open debates on order and risk',
    updates: 'The record of decisions, research and ecosystem news since 7 September 2026, with the PQAI posts on the Ethereum Foundation blog',
    events: 'Upcoming public calls from the ethereum/pm agendas, past post-quantum calls from Forkcast, and workshops, including Cambridge (archive: https://pq.ethereum.org/cambridge/, 10–12 October 2026)',
    calendar: 'Every dated call, event and milestone on one calendar, by week, fortnight or month, with each time in UTC and the reader\'s own time zone',
    library: `Specifications, repositories and papers, searchable: a filterable index of ${Object.keys(R).length} briefs, ways to get involved by role, and the sources last verified`,
  } as Record<string, string>;
}

async function pages() {
  const sum = await pageSummaries();
  const abs = (h: string) => (h.startsWith('http') ? h : `${SITE}${h}`);
  /** The page's Markdown twin, after its description. */
  const md = (h: string) => { const id = h.startsWith('/') ? pageFromPath(h) : undefined; return id ? ` Markdown: ${SITE}${markdownPath(id)}` : ''; };
  const out = [
    `- [Home](${SITE}/): PQAI27 in brief: no publicly known quantum computer can currently break Ethereum's cryptography, Ethlabs targets H1 2027, whether you need to do anything, where each layer stands, why now, we've done this before, latest decisions.${md('/')}`,
    `- [${FOR_YOU.label}](${SITE}${FOR_YOU.href}): What the transition means for ETH holders, app and wallet developers, rollups, tooling providers, node operators, stakers, staking pools, client developers, DAOs, custodians, researchers, auditors and the public.${md(FOR_YOU.href)}`,
  ];
  for (const g of NAV_GROUPS) {
    out.push('', `### ${g.label}`);
    for (const it of g.items) if (it.id !== FOR_YOU.id) out.push(`- [${it.label}](${abs(it.href)}): ${sum[it.id] ?? it.desc}.${md(it.href)}`);
  }
  return out.join('\n');
}

const RESOURCES = [
  ['leanEthereum GitHub org', 'https://github.com/leanEthereum'],
  ['EthLib', 'https://github.com/ethereum/EthLib'],
  ['leanVM, the minimal zkVM for aggregating post-quantum signatures', 'https://github.com/leanEthereum/leanVM'],
  ['IACR paper: hash-based multi-signatures', 'https://eprint.iacr.org/2025/055.pdf'],
  ['EF Protocol L1 Roadmap', 'https://strawmap.org'],
  ["Forkcast, summaries and agendas for Ethereum's core dev calls", 'https://forkcast.org'],
];

/** The target and the review, from the target collection (the /plan/ target band). */
async function targetLines() {
  return (await ordered('target')).map((t) => `- ${t.data.term}: ${t.data.text}`).join('\n');
}





export async function llmsShort() {
  const forks = await ordered('forks');
  return `# PQAI27: Futureproof Ethereum

> ${TAGLINE}

This is the official website of the Post-Quantum team within the Ethereum Foundation's Protocol cluster. Last updated: ${LAST_UPDATED_DISPLAY}.

## Pages

${await pages()}

## Overview

The Post-Quantum (PQ) team works on securing Ethereum against the eventual threat of quantum computing to public-key cryptography. The approach is grounded in cryptographic agility — the ability to upgrade core primitives without destabilizing the network.

Quantum computing will eventually break ECDSA and BLS signatures used in Ethereum. The team is preparing multi-layer migration strategies spanning the execution layer, consensus layer, and data layer.

AI tools find implementation flaws faster every year, for attackers and defenders alike, and add uncertainty about how long cryptographic assumptions hold. The answer is hardening: formal verification, reproducible findings and client diversity.

## Targets

${await targetLines()}

In PQAI #2, the Ethereum Foundation favored releasing Hegotá on Mainnet in Q1 2027 (https://blog.ethereum.org/2026/12/08/pqai-2). Core developers later moved key registration into Heze and a separate execution companion fork ahead of Izar, and kept Frame transactions in Bogotá, a later fork. Mainnet dates are open.

## Key projects

- **leanVM**: The minimal zkVM for aggregating post-quantum signatures, for consensus (leanXMSS) and execution (leanSPHINCS)
- **Signature parameters**: The 21 December EIP-8141 draft uses 40-byte leanSPHINCS public keys and 6,772-byte signatures. The second joint Hegotá devnet launched on 29 December with leanVM bindings v0.25.0, with 40-byte public keys and 2,264-byte leanXMSS signatures. The first joint devnet uses the earlier 36-byte keys and 1,894-byte leanXMSS and 5,646-byte leanSPHINCS signatures.
- **EthLib**: a formally verified Lean 4 version of Ethereum's consensus, execution and cryptographic primitives, converted from the consensus-specs and execution-specs with the help of AI. The specifications, written and hardened by protocol experts, are the source, and getting the consensus-specs production-ready is the bottleneck. The EthLib README documents a test suite for the bindings. The archived leanSpec repository is a historical reference
- **EIP-8530 (PQ Gasper)**: replaces BLS with XMSS in the consensus layer, aggregated in STARK proofs (leanVM); validators that have not registered through EIP-8483 are exited at the fork
- **PQ Orbit** (first presented as FastPath): scheduled for Izar by All Core Devs Consensus #194 on 22 December 2026. PQ Orbit uses individual post-quantum signatures without leanVM aggregation. The published EIP-8558 draft uses up to 6,144 core seats and 2,048 sampled seats
- **EIP-8051**: ML-DSA (Dilithium) precompile for execution layer
- **EIP-8052**: Falcon precompile for execution layer

## Roadmap milestones

Core developers agreed to put key registration before Frame transactions on 29 December 2026 (https://forkcast.org/calls/acde/252/). The 14 December draft Strawmap (https://strawmap.org) predates that decision. Ethlabs targets H1 2027 for PQAI.

${forks.map((f) => `- ${f.data.fork}: ${f.data.milestone} (${f.data.layer})`).join('\n')}

## Protocol layers

### Execution Layer
Frame transactions (EIP-8141, scheduled for Hegotá) let accounts set their own validation rules and leave ECDSA without a flag day. The draft has the protocol verify leanSPHINCS natively: stateless, hash-based over Keccak-256, carried in proof frames so they can later be aggregated (EIP-8288). The published leanSPHINCS parameters (github.com/ethereum/lean-sphincs) give a 36-byte public key and a 5,646-byte signature; the scheme is under audit. The route for retiring existing ECDSA keys is still open.

### Consensus Layer
Izar is scheduled to replace BLS signatures with individual post-quantum signatures (leanXMSS) under PQ Orbit. Work on aggregation with leanVM continues.

### Data Layer
Post-quantum cryptography for blob handling. The role of aggregation at the data layer is still being explored.

### Code: all layers
Everything above, implemented in many independent clients. AI tools can find implementation flaws faster than they are fixed, for attackers and defenders alike. Replacement under study: formal verification, independently reproduced findings and client diversity.

## Resources

${RESOURCES.map(([l, u]) => `- ${l.split(',')[0]}: ${u}`).join('\n')}

## Events

### 2nd Annual Post-Quantum Research Workshop
- Location: Cambridge, UK
- Dates: 10–12 October 2026
- Agenda: https://pq.ethereum.org/cambridge/
- Rooms: Elena Hall, Sibilla Room
- Contact: will@ethereum.org

## Contact

- Team: Ethereum Foundation Post-Quantum Team
- Email: will@ethereum.org
- Website: https://pq.ethereum.org

## Machine-readable

- Each page listed above with a Markdown link has a Markdown twin, also served at the page's own address to requests that send \`Accept: text/markdown\`.
- Every brief has its own page, ${SITE}/briefs/<id>/, and Markdown twin, ${SITE}/briefs/<id>.md. The ids are in ${SITE}/api/briefs.json.
- JSON feeds: ${SITE}/api/briefs.json (every brief and the record), ${SITE}/api/dates.json, ${SITE}/api/events.json, ${SITE}/api/faq.json
- Calendar of public calls: ${SITE}/events.ics

## Links

- [Full website](https://pq.ethereum.org)
- [Brief index](https://pq.ethereum.org/library/#index)
- [Full content for LLMs](https://pq.ethereum.org/llms-full.txt)
`;
}

/** Every page's Markdown twin (src/lib/page-md.ts), joined, each one heading level down. */
export async function llmsFull() {
  const pages = await Promise.all(PAGE_IDS.map(async (id) => (await pageMarkdown(id)).replace(/^(#{1,5}) /gm, '#$1 ').trimEnd()));
  return `# PQAI27: Futureproof Ethereum, full content

> ${TAGLINE}
> Website: ${SITE}
> Last updated: ${LAST_UPDATED_DISPLAY}
> Organization: Ethereum Foundation, Post-Quantum team

Every page of the site in Markdown, in the order below. Each page is also at its own address: ${PAGE_IDS.map((id) => `${SITE}${markdownPath(id)}`).join(', ')}. JSON feeds and a calendar are listed in ${SITE}/llms.txt.

${pages.join('\n\n---\n\n')}

---

## Contact

- Ethereum Foundation Post-Quantum Team
- Email: will@ethereum.org
- Website: ${SITE}
- GitHub: https://github.com/leanEthereum
`;
}
