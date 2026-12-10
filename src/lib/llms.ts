// llms.txt and llms-full.txt, built from the same sources as the pages (src/pages/llms.txt.ts and
// src/pages/llms-full.txt.ts): the menus, the /transition/ text, the fork table, the dates, the target,
// the FAQ (both groups, answers as plain text, exactly as on /faq/) and the brief count. Only the
// short summaries below, the resource list, the workshop and the contact lines are written here.
// The Explainers line follows the menu, so it comes back on its own when EXPLAINERS_ENABLED is on.
import { NAV_GROUPS, FOR_YOU, LAST_UPDATED_DISPLAY } from '../config/site';
import { faqCategories } from '../data/faq';
import { OVERVIEW, OVERVIEW_NOTE, LAYERS } from '../data/transition';
import { ordered, pqai } from './pqai';

const SITE = 'https://pq.ethereum.org';
const TAGLINE = 'Securing the protocol for the next century and beyond. Post-quantum and AI-era Ethereum (formerly Post-Quantum Ethereum).';

/** Plain text of an answer as /faq/ shows it: tags dropped, entities decoded. */
const plain = (html: string) =>
  html.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

/** What each page holds, for the Pages list. Pages not named here use their menu description. */
async function pageSummaries() {
  const { R } = await pqai();
  const faqCount = (await ordered('faq')).length + faqCategories.reduce((n, c) => n + c.questions.length, 0);
  const words = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty', 'twenty-one', 'twenty-two', 'twenty-three', 'twenty-four'];
  return {
    transition: 'Why the cryptography has to change, layer by layer: overview, the four things that change (accounts, validators, data, code), and where the work stands',
    learn: 'How each piece works, with interactive figures. Drafts under review: EIP-8141 Frame transactions (https://pq.ethereum.org/learn/frame-transactions/) and leanVM, a proof system built from zero (https://pq.ethereum.org/learn/leanvm/). An explainer on hash-based signatures is coming.',
    faq: `Plain answers on quantum risk and AI-era security, ${words[faqCount] ?? faqCount} in all`,
    roadmap: "The H1 2027 target, upcoming dates, the fork sequence, and what has to be done (gates G1 to G9)",
    updates: 'Official announcements, listed from the Ethereum Foundation blog, and the record of decisions since 7 September 2026',
    events: 'Public calls and workshops, including Cambridge (archive: https://pq.ethereum.org/cambridge/, 10–12 October 2026)',
    library: `Specifications, repositories and papers, searchable: a filterable index of ${Object.keys(R).length} briefs, ways to get involved by role, and the sources last verified`,
  } as Record<string, string>;
}

async function pages() {
  const sum = await pageSummaries();
  const abs = (h: string) => (h.startsWith('http') ? h : `${SITE}${h}`);
  const out = [
    `- [Home](${SITE}/): PQAI27 in brief: Ethereum is safe today and the target is H1 2027, whether you need to do anything, where each layer stands, why now, we've done this before, latest decisions`,
    `- [${FOR_YOU.label}](${SITE}${FOR_YOU.href}): What the transition means for ETH holders, app and wallet developers, rollups, tooling providers, node operators, stakers, staking pools, client developers, DAOs, custodians, researchers, auditors and the public`,
  ];
  for (const g of NAV_GROUPS) {
    out.push('', `### ${g.label}`);
    for (const it of g.items) if (it.id !== FOR_YOU.id) out.push(`- [${it.label}](${abs(it.href)}): ${sum[it.id] ?? it.desc}`);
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

/** The target and the review, from the target collection (the /roadmap/ target band). */
async function targetLines() {
  return (await ordered('target')).map((t) => `- ${t.data.term}: ${t.data.text}`).join('\n');
}

async function forkTable() {
  const forks = await ordered('forks');
  return ['| Fork | Milestone | Layer |', '|------|-----------|-------|', ...forks.map((f) => `| ${f.data.fork} | ${f.data.milestone} | ${f.data.layer} |`)].join('\n');
}

async function datesTable() {
  const dates = await ordered('dates');
  return ['| When | State | What |', '|------|-------|------|', ...dates.map((d) => `| ${d.data.when} | ${d.data.state} | ${d.data.text} |`)].join('\n');
}

async function faqText() {
  const pq = await ordered('faq');
  const out = ['### Post-quantum and AI', ''];
  for (const q of pq) out.push(`**${q.data.question}**`, plain(q.data.answer), '');
  for (const c of faqCategories) {
    out.push(`### ${c.title}`, '');
    for (const q of c.questions) out.push(`**${q.question}**`, plain(q.answer), '');
  }
  return out.join('\n').trimEnd();
}

const WORKSHOP = `- Location: Cambridge, UK
- Dates: October 10–12, 2026
- Agenda: https://pq.ethereum.org/cambridge/`;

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

## The target

${await targetLines()}

No fork has a date. Source: PQAI #0 on the EF blog (https://blog.ethereum.org/2026/11/23/pqai-0).

## Key projects

- **leanVM**: The minimal zkVM for aggregating post-quantum signatures
- **EthLib**: Ethereum's consensus, execution and cryptographic primitives, formally specified in Lean 4 as one shared library. Passes the consensus-specs and execution-specs test suites. Replaces leanSpec, which is no longer used
- **EIP-8051**: ML-DSA (Dilithium) precompile for execution layer
- **EIP-8052**: Falcon precompile for execution layer

## Roadmap milestones

Post-quantum milestones on strawmap.org, updated 27 Nov 2026:

${forks.map((f) => `- ${f.data.fork}: ${f.data.milestone} (${f.data.layer})`).join('\n')}

## Protocol layers

### Execution Layer
Frame transactions (EIP-8141, scheduled for Hegotá) let accounts set their own validation rules and leave ECDSA without a flag day. The draft has the protocol verify leanSPHINCS natively: stateless, hash-based over Keccak-256, with 7,740-byte signatures, carried in proof frames so they can later be aggregated (EIP-8288). The parameter set and the route for retiring existing ECDSA keys are still open.

### Consensus Layer
Replacing BLS with hash-based signatures (leanXMSS). SNARK-based aggregation via leanVM to restore scalability lost without BLS native aggregation.

### Data Layer
Post-quantum cryptography for blob handling. The role of aggregation at the data layer is still being explored.

### Code: all layers
Everything above, implemented in many independent clients. AI tools can find implementation flaws faster than they are fixed, for attackers and defenders alike. Replacement under study: formal verification, independently reproduced findings and client diversity.

## Resources

${RESOURCES.map(([l, u]) => `- ${l.split(',')[0]}: ${u}`).join('\n')}

## Events

### 2nd Annual Post-Quantum Research Workshop
${WORKSHOP}
- Rooms: Elena Hall, Sibilla Room
- Contact: will@ethereum.org

## Contact

- Team: Ethereum Foundation Post-Quantum Team
- Email: will@ethereum.org
- Website: https://pq.ethereum.org

## Links

- [Full website](https://pq.ethereum.org)
- [Brief index](https://pq.ethereum.org/library/#index)
- [Full content for LLMs](https://pq.ethereum.org/llms-full.txt)
`;
}

export async function llmsFull() {
  const ai = (await ordered('threats')).find((t) => t.id === 'ai')!.data.text;
  const locks = Object.fromEntries((await ordered('locks')).map((l) => [l.id, l.data]));
  const code = locks.code;
  const overview = OVERVIEW.map((p) => (typeof p === 'string' ? p : ai)).join('\n\n');
  return `# PQAI27: Futureproof Ethereum, full content

> ${TAGLINE}
> Website: https://pq.ethereum.org
> Last updated: ${LAST_UPDATED_DISPLAY}
> Organization: Ethereum Foundation, Post-Quantum team

---

## Pages

${await pages()}

---

## Overview

${overview}

${OVERVIEW_NOTE}

---

## Protocol layers

### Execution Layer

${LAYERS.execution.description}

${LAYERS.execution.roadmap}

### Consensus Layer

${LAYERS.consensus.description}

${LAYERS.consensus.roadmap}

### Data Layer

${LAYERS.data.description}

${LAYERS.data.roadmap}

### ${code.name}: ${code.lane.toLowerCase()}

${code.guards} ${code.risk}

Replacement under study: ${code.replacement.charAt(0).toLowerCase()}${code.replacement.slice(1)}

---

## Roadmap

The EF Protocol Architecture team maintains a living roadmap reflecting rough directional consensus across EF Architecture. Post-quantum milestones are integrated across all three protocol layers.

${await forkTable()}

Post-quantum milestones as shown on strawmap.org, updated 27 Nov 2026.

The roadmap reflects rough consensus within EF Architecture and is subject to change. Final protocol direction is determined through Ethereum's open governance processes (e.g., All Core Devs). Full roadmap: https://strawmap.org

## The target

${await targetLines()}

Source: PQAI #0 on the EF blog (https://blog.ethereum.org/2026/11/23/pqai-0) and the EF Protocol priorities of 7 September 2026 (https://blog.ethereum.org/2026/09/07/protocol-priorities). No fork has a date.

## The dates we know

${await datesTable()}

Everything between these dates is sequenced by forks and gates, not by the calendar. Details: https://pq.ethereum.org/roadmap/

---

## Resources

All post-quantum work is developed as open-source public goods.

${RESOURCES.map(([l, u]) => `- ${l}: ${u}`).join('\n')}

---

## Frequently asked questions

${await faqText()}

---

## 2nd Annual Post-Quantum Research Workshop

${WORKSHOP}
- Contact: will@ethereum.org

Building on the success of the inaugural workshop, we are convening researchers, developers, and institutional stakeholders for a focused week of collaboration on post-quantum cryptography and its implications for decentralized systems.

---

## Contact

- Ethereum Foundation Post-Quantum Team
- Email: will@ethereum.org
- Website: https://pq.ethereum.org
- GitHub: https://github.com/leanEthereum
`;
}
