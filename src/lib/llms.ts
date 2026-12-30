// llms.txt and llms-full.txt (src/pages/llms.txt.ts and src/pages/llms-full.txt.ts). llms.txt is the
// short guide. Every date, fork, target and status in it comes from the collections the pages are built
// from (src/lib/plan-status.ts, the briefs, the lane map); only the page summaries, the overview, the
// resource list, the workshop and the contact lines are written here. Never write a fork, a date or a
// proposal's status into this file.
// llms-full.txt is every page's Markdown twin (src/lib/page-md.ts), joined.
// The Explainers line follows the menu, so it comes back on its own when EXPLAINERS_ENABLED is on.
import { NAV_GROUPS, FOR_YOU } from '../config/site';
import { LOCALES, publish } from '../../i18n/config.mjs';
import { faqCategories } from '../data/faq';
import { ordered, pqai, fmtDate } from './pqai';
import { planStatus } from './plan-status';
import { siteModified } from './page-modified';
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

/** The briefs llms.txt names under "Key specifications", in reading order. Their status is their own. */
const KEY_BRIEFS = ['eip8483', 'pq-orbit', 'eip8530', 'eip8141', 'eip7851', 'eip8151', 'eip8560', 'eip8479', 'leanvm', 'ethlib', 'eip8051', 'eip8052'];
const LAYER_NAMES: Record<string, string> = { ecdsa: 'Execution Layer', bls: 'Consensus Layer', kzg: 'Data Layer', code: 'Code: all layers' };

/** The text up to the end of its first sentence. */
const firstSentence = (s: string) => s.match(/^.*?[.!?](?=\s|$)/s)?.[0] ?? s;

async function planLines() {
  const { scheduled, deadlines, targets, estimates, forks, split, hegota, earlier } = await planStatus();
  const { R } = await pqai();
  const dated = (list: typeof scheduled) => list.map((d) => `- ${d.when}${d.passed ? ' (this time has passed)' : ''}: ${firstSentence(d.text)} Source: ${R[d.ref].url}`).join('\n');
  const steps = (await ordered('personas')).filter((p) => p.data.until);
  return `### Scheduled dates and deadlines

Each line is a separate step.

${dated([...deadlines, ...scheduled])}
${steps.length ? `\nWhat to do about them: ${steps.map((p) => `[${p.data.name}](${SITE}/for-you/#${p.id})`).join(', ')}.\n` : ''}
### Targets

What someone aims for. A target is not an activation date, and not a deadline for moving accounts.

${targets.map((t) => `- ${t.term}: ${t.text} Source: ${t.refs.map((r) => R[r].url).join(', ')}`).join('\n')}

### Estimates

The team's own, from the plan's diagram (${SITE}/plan/#path):

${estimates.map((e) => `- ${e}`).join('\n')}

### Forks to come

The order set on ${split.when} (${split.title}: ${split.url}):

${forks.map((f, i) => `${i + 1}. ${f.fork} (${f.layer}; ${f.mainnet ? `Mainnet ${f.date}` : 'Mainnet date open'}): ${f.milestone}`).join('\n')}

### Earlier names and targets (historical)

Text dated before ${split.when} describes the plan as it was on its day.

- Hegotá: ${hegota}
${earlier.map((e) => `- ${e.when}: [${e.title}](${e.url})`).join('\n')}`;
}

/** Each layer in short: the change (locks.json) and its proposals' fork status (map.json, the briefs). */
async function layerLines() {
  const { layers, map, R } = await pqai();
  return (await ordered('locks')).map((l) => {
    const lane = layers.find((x) => x.data.lock === l.data.name);
    const scope = map.find((m) => m.data.lane === lane?.id)?.data.scope ?? [];
    const status = scope.length ? `Fork status: ${scope.map((id) => `${R[id].short}: ${R[id].status}`).join('; ')}.` : 'No fork status.';
    return `### ${LAYER_NAMES[l.id]}\n\n${l.id === 'code' ? '' : `Today: ${l.data.name}. `}The plan: ${l.data.replacement} ${status} Details: ${SITE}/transition/#layer4-${l.id}`;
  }).join('\n\n');
}

/** The translated editions, when this build has them (i18n/config.mjs). */
const languages = () => publish() ? `## Languages

English is the source. ${LOCALES.map((l) => `${l.english}: ${SITE}/${l.code}/`).join('. ')}. A translated page links its own Markdown twin when it has one, and the English twin, labeled as English, when it does not.

` : '';

export async function llmsShort() {
  const { R, research } = await pqai();
  const holders = (await ordered('personas')).find((p) => p.id === 'holders');
  const holderStep = holders?.data.actions.find((a) => typeof a === 'string');
  if (!holderStep) throw new Error('llms.txt: personas.json has no "holders" entry with a first action');
  return `# PQAI27: Futureproof Ethereum

> ${TAGLINE}

This is the official website of the Post-Quantum team within the Ethereum Foundation's Protocol cluster. Last updated: ${fmtDate(await siteModified())}. This file is a short guide with links; ${SITE}/llms-full.txt has the full text of every page.

## Current plan

For ETH holders: ${firstSentence(holderStep)} (${SITE}/for-you/#holders)

${await planLines()}

## Pages

${await pages()}

## Overview

The Post-Quantum (PQ) team works on securing Ethereum against the eventual threat of quantum computing to public-key cryptography. The approach is grounded in cryptographic agility — the ability to upgrade core primitives without destabilizing the network.

Quantum computing will eventually break ECDSA and BLS signatures used in Ethereum. The team is preparing multi-layer migration strategies spanning the execution layer, consensus layer, and data layer.

AI tools find implementation flaws faster every year, for attackers and defenders alike, and add uncertainty about how long cryptographic assumptions hold. The answer is hardening: formal verification, reproducible findings and client diversity.

## Key specifications

Fork status and document status are separate: a draft can be scheduled for a fork. The briefs were last rechecked together on ${fmtDate(research.checked)}; some have changed since.

${KEY_BRIEFS.map((id) => `- [${R[id].title}](${SITE}/briefs/${id}/): ${R[id].status}.${R[id].document ? ` Document: ${R[id].document}.` : ''} ${firstSentence(R[id].summary)} Source: ${R[id].url}`).join('\n')}

## Protocol layers

${await layerLines()}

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
- ${SITE}/api/guidance.json: what to do now, by role, with who it applies to, deadlines and sources. Dated guidance says which side of its date the file was built on.
- ${SITE}/api/dates.json: scheduled dates, deadlines, targets and the forks to come, with how exact each date is
- ${SITE}/api/briefs.json: every brief and the record, with sources
- ${SITE}/api/faq.json: every question and answer
- ${SITE}/api/events.json: public calls and events. As a calendar: ${SITE}/events.ics
- In the feeds, \`built_at\` is when the file was made and \`last_updated\` is when its content last changed.
- To cite: link the page section (the \`url\` in a feed, or the "Link" line in the Markdown), and the primary source given with it.

${languages()}## Links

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
> Last updated: ${fmtDate(await siteModified())}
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
