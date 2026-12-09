// Markdown versions of the pages, for coding agents and answer engines: /index.md, /roadmap.md and so
// on (src/pages/[page].md.ts), served in place of the HTML when a request prefers text/markdown
// (netlify/edge-functions/markdown.ts). Each is built from the same collections and data files as its
// page, in the page's order. Nothing new is written here; the few lines of homepage copy that live in
// src/pages/index.astro are repeated below and must move with it. llms-full.txt is these pages joined.
import { GROUPS, URGENCY, mostUrgent } from './reader-groups';
import { faqCategories, faqDisclaimer } from '../data/faq';
import { OVERVIEW, OVERVIEW_NOTE, LAYERS_INTRO, LAYERS } from '../data/transition';
import { resourceCards, playlistCards } from '../data/resources';
import { days, event as workshop } from '../data/cambridge-agenda';
import { CAMBRIDGE_PATH, RECORDINGS_URL, recordingUrl } from '../config/cambridge';
import { LAST_UPDATED_DISPLAY } from '../config/site';
import { ordered, pqai, fmtDate, BUILD_NOW, BUILD_TODAY } from './pqai';
import { timeState, stateLabel } from './event-time';
import { announcements } from './announcements';
import { faqSlug } from './faq-slug';
import { PAGES, SITE, type PageId } from './seo';

/** Plain text of an HTML string: tags dropped, entities decoded, links kept as Markdown. */
export const plain = (html: string) =>
  html
    .replace(/<a [^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g, '[$2]($1)')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

const abs = (h: string) => (/^https?:/.test(h) ? h : `${SITE}${h}`);
/** A brief cited in Markdown links its own page. */
const briefUrl = (id: string) => `${SITE}/briefs/${id}/`;

async function briefLinks(ids: string[]) {
  const { R } = await pqai();
  return ids.filter((id) => R[id]).map((id) => `[${R[id].title}](${briefUrl(id)})`).join(', ');
}

/** The heading, the page's one-line statement and where it lives. */
async function head(id: PageId, h1: string) {
  const p = PAGES[id];
  const header = (await ordered('headers')).find((h) => h.id === id);
  return [
    `# ${header?.data.title ?? h1}`,
    '',
    `> ${header?.data.statement ?? p.description}`,
    '',
    `- Page: ${SITE}${p.path}`,
    `- Last updated: ${LAST_UPDATED_DISPLAY}`,
    '- Publisher: Ethereum Foundation, Post-Quantum team',
  ].join('\n');
}

const table = (cols: string[], rows: string[][]) =>
  [`| ${cols.join(' | ')} |`, `|${cols.map(() => '---').join('|')}|`, ...rows.map((r) => `| ${r.map((c) => c.replace(/\|/g, '\\|')).join(' | ')} |`)].join('\n');

async function targetLines() {
  return (await ordered('target')).map((t) => `- **${t.data.term}:** ${t.data.text}`).join('\n');
}

async function eventLines(which: 'upcoming' | 'past') {
  const events = await ordered('events');
  const gone = (e: (typeof events)[number]) => e.data.state === 'Held' || timeState(e.data, BUILD_NOW) !== 'upcoming';
  return events
    .filter((e) => (which === 'past' ? gone(e) : !gone(e)))
    .map((e) => {
      const links = [e.data.forkcast && `[Forkcast](${e.data.forkcast})`, `[Agenda or page](${e.data.url})`, e.data.outcome && `[${e.data.outcome.label}](${e.data.outcome.url})`].filter(Boolean).join(', ');
      // The state as the page shows it at build time: Held, or the time passed with no outcome on record.
      const state = e.data.state === 'Held' ? 'Held' : stateLabel(e.data, e.data.state, BUILD_NOW, false);
      return `- **${e.data.title}** (${e.data.when}, ${state}). ${e.data.text} ${links}`;
    })
    .join('\n');
}

async function home() {
  const { chronology, C } = await pqai();
  const personas = await ordered('personas');
  const MARKED = ['decision', 'session', 'position', 'target'];
  const latest = chronology.filter((c) => !c.data.future && MARKED.includes(c.data.claim)).slice(-3).reverse();
  const next = (await ordered('dates'))
    .filter((d) => d.data.hero && d.data.state !== 'Target' && d.data.state !== 'Deadline' && d.data.hero.date > BUILD_TODAY)
    .sort((a, b) => a.data.hero!.date.localeCompare(b.data.hero!.date))[0];
  return [
    '# Ethereum is safe from AI & quantum computers today',
    '',
    '> But advances in artificial intelligence and quantum computing are changing the security assumptions that underpin our digital world. Ethereum has been preparing for this moment for years. That work is now accelerating.',
    '',
    `- Page: ${SITE}/`,
    `- Last updated: ${LAST_UPDATED_DISPLAY}`,
    '- Publisher: Ethereum Foundation, Post-Quantum team (Mission PQAI)',
    '',
    '## The target',
    '',
    await targetLines(),
    ...(next ? ['', `Next milestone: ${next.data.hero!.label}, ${next.data.hero!.when}.`] : []),
    '',
    '## Do I need to do anything?',
    '',
    "Holding ETH? There's nothing to do today. Ignore anyone asking you to “migrate” or “register” your wallet keys.",
    '',
    ...GROUPS.map((g) => {
      const u = mostUrgent(personas.filter((p) => p.data.group === g.id).map((p) => p.data.urgency));
      return `- [${g.title}](${SITE}/for-you/#${g.id}) (${URGENCY[u].label}): ${g.desc}`;
    }),
    '',
    "## We've done this before",
    '',
    "On 15 September 2022, Ethereum replaced its consensus engine while the chain stayed live, with no downtime and no lost funds. The same open process, with many independent teams working in public, is now upgrading Ethereum's cryptography.",
    '',
    "The Merge changed Ethereum's engine mid-flight. This time, we'll change the locks.",
    '',
    '## Latest',
    '',
    ...latest.map((c) => `- ${fmtDate(c.data.date)}, ${C[c.data.claim].label}: [${c.data.title}](${SITE}/updates/#${c.id})`),
    '',
    `More: [What to do](${SITE}/for-you/), [The plan](${SITE}/roadmap/), [Updates](${SITE}/updates/).`,
  ].join('\n');
}

async function forYou() {
  const personas = await ordered('personas');
  const out = [await head('for-you', 'What to do')];
  const rank = (u: string) => Object.keys(URGENCY).indexOf(u);
  for (const g of GROUPS) {
    const people = personas.filter((p) => p.data.group === g.id).sort((a, b) => rank(a.data.urgency) - rank(b.data.urgency));
    if (!people.length) continue;
    out.push('', `## ${g.title}`, '', g.desc);
    for (const p of people) {
      const d = p.data;
      out.push('', `### ${d.name}`, '', `- Status: ${URGENCY[d.urgency].label} (${URGENCY[d.urgency].note})`, `- For you if: ${d.who}`, `- Link: ${SITE}/for-you/#${p.id}`, '', '**What to do now**', '', ...d.actions.map((a) => `- ${a}`), '', '**What changes for you**', '', d.changes);
      const reads = [...d.links.map((l) => `[${l.label}](${abs(l.href)})`)];
      const briefs = await briefLinks(d.briefs);
      if (reads.length || briefs) out.push('', `**Read more:** ${[...reads, briefs].filter(Boolean).join(', ')}`);
    }
  }
  return out.join('\n');
}

async function roadmap() {
  const { gates, ends, R } = await pqai();
  const dates = await ordered('dates');
  const positions = await ordered('positions');
  const settle = await ordered('settle');
  const forks = await ordered('forks');
  const out = [await head('roadmap', 'The plan'), '', '## The target', '', await targetLines()];
  out.push('', '## What has to be done', '', 'Nine gates, each with what has to be shown and what it depends on. Editorial synthesis from the cited sources, not an official activation sequence.');
  for (const g of gates) {
    const d = g.data;
    out.push('', `### G${d.n}. ${d.title}`, '', d.show, '', `- Track: ${d.track}`, `- Depends on: ${d.deps.length ? d.deps.map((x) => `G${x.slice(1)}`).join(', ') : 'nothing'}`, `- Sources: ${await briefLinks(d.refs)}`, `- Link: ${SITE}/roadmap/#gate-${g.id}`);
  }
  if (ends.length) out.push('', '### Where the gates lead', '', ...ends.map((e) => `- **${e.data.title}:** ${e.data.text} (after ${e.data.deps.map((x) => `G${x.slice(1)}`).join(' and ')})`));
  // As the page lists them: what is still ahead first, then the dates that have passed (DateList).
  const ahead = dates.filter((d) => d.data.state !== 'Done');
  const rows = [...ahead.filter((d) => timeState(d.data, BUILD_NOW) === 'upcoming'), ...ahead.filter((d) => timeState(d.data, BUILD_NOW) !== 'upcoming')];
  out.push('', '## What is scheduled next', '', table(['When', 'State', 'What'], rows.map((d) => [d.data.when, stateLabel(d.data, d.data.state, BUILD_NOW, false), d.data.text])));
  out.push('', '## Fork sequence', '', 'Post-quantum milestones on the EF Protocol roadmap (https://strawmap.org). No fork has a date.', '', table(['Fork', 'Milestone', 'Layer'], forks.map((f) => [f.data.fork, f.data.milestone, f.data.layer])));
  out.push('', '## Trade-offs being worked through', '');
  for (const p of positions) out.push(`- **${p.data.head}** (${p.data.who}, ${p.data.when} 2026): ${p.data.text} Source: ${await briefLinks([p.data.ref])}`);
  out.push('', '### What would settle parts of it', '', ...settle.map((s) => `- ${s.data.text} (G${s.data.gate.slice(1)})`));
  return out.join('\n');
}

async function transition() {
  const { layers, map, L } = await pqai();
  const ai = (await ordered('threats')).find((t) => t.id === 'ai')!.data.text;
  const locks = await ordered('locks');
  const out = [await head('transition', 'Transition'), '', '## Overview', '', OVERVIEW.map((p) => (typeof p === 'string' ? p : ai)).join('\n\n'), '', OVERVIEW_NOTE];
  out.push('', '## The four things that change');
  for (const l of locks) {
    const lane = layers.find((x) => x.data.lock === l.data.name);
    out.push('', `### ${l.data.name}: ${l.data.lane}`, '', `- Today: ${l.data.guards}`, `- Risk: ${l.data.risk}`, `- Plan: ${l.data.replacement}`, ...(lane ? [`- Lane: ${SITE}/transition/#row4-${lane.id}`] : []), `- Sources: ${await briefLinks(l.data.refs)}`);
  }
  out.push('', '## Protocol layers', '', LAYERS_INTRO);
  for (const [name, layer] of [['Execution Layer', LAYERS.execution], ['Consensus Layer', LAYERS.consensus], ['Data Layer', LAYERS.data]] as const) {
    out.push('', `### ${name}`, '', layer.description, '', layer.roadmap);
    const update = (layer as { update?: string }).update;
    if (update) out.push('', `Update: ${update}`);
  }
  out.push('', '## Where the work stands');
  const STAGES = [['live', 'Live'], ['scope', 'In scope for a fork'], ['draft', 'Draft'], ['proto', 'Early work'], ['declined', 'Declined']] as const;
  for (const m of map) {
    const d = m.data;
    out.push('', `### ${L[d.lane].name} lane`, '', `From "${d.from}" to "${d.to}".`, '');
    if (d.spec.length) out.push(`- Specification: ${await briefLinks(d.spec)}`);
    for (const [k, label] of STAGES) if (d[k].length) out.push(`- ${label}: ${await briefLinks(d[k])}`);
    if (d.gates.length) out.push(`- Gates: ${d.gates.map((g) => `[G${g.slice(1)}](${SITE}/roadmap/#gate-${g})`).join(', ')}`);
  }
  return out.join('\n');
}

async function updates() {
  const { chronology, C } = await pqai();
  const posts = await announcements();
  const out = [await head('updates', 'Updates')];
  if (posts.length) out.push('', '## Official announcements', '', 'The PQAI series on the Ethereum Foundation blog.', '', ...posts.map((p) => `- ${fmtDate(p.date)}: [${p.title}](${p.url})`));
  out.push('', '## All updates', '', 'Newest first. Each entry has its date, its kind and its sources.');
  for (const c of [...chronology].reverse()) {
    const d = c.data;
    out.push('', `### ${d.title}`, '', `- Date: ${d.label}${d.future ? ' (scheduled)' : ''}`, `- Kind: ${d.tag ?? C[d.claim].label}`, `- Link: ${SITE}/updates/#${c.id}`);
    if (d.refs.length) out.push(`- Sources: ${await briefLinks(d.refs)}`);
    if (d.outcome) out.push(`- Outcome: [${d.outcome.label}](${d.outcome.url})`);
    for (const call of d.calls) out.push(`- ${call.label}: [Forkcast](${call.forkcast}), [agenda](${call.agenda})`);
    out.push('', plain(d.text));
  }
  return out.join('\n');
}

async function events() {
  return [await head('events', 'Events and calls'), '', '## Upcoming calls', '', await eventLines('upcoming'), '', '## Past events', '', await eventLines('past'), '', `Calendar feed: ${SITE}/events.ics`].join('\n');
}

async function resources() {
  const posts = await announcements();
  const { resources: briefs } = await pqai();
  return [
    await head('resources', 'Resources'),
    '', '## Events', '', '### Upcoming calls', '', await eventLines('upcoming'), '', `All events: ${SITE}/events/. The Cambridge workshop: ${SITE}${CAMBRIDGE_PATH}`,
    '', '## Documents', '', '### Announcements', '', ...posts.map((p) => `- ${fmtDate(p.date)}: [${p.title}](${p.url})`),
    '', '### Repositories and papers', '', ...resourceCards().map((c) => `- [${c.title}](${c.href})${c.text ? `: ${c.text}` : ''}`),
    '', `Search all ${briefs.length} briefs: ${SITE}/library/. All updates: ${SITE}/updates/`,
    '', '## Videos', '', ...playlistCards().map((c) => `- [${c.title}](${c.href})`),
  ].join('\n');
}

type Lookups = Pick<Awaited<ReturnType<typeof pqai>>, 'R' | 'C' | 'L'>;

/** One brief, as on its page and in the library: its facts, then its text. */
function briefBlock(id: string, level: '#' | '###', { R, C, L }: Lookups) {
  const d = R[id];
  const out = [`${level} ${d.title}`, '', `- Kind: ${d.kind}`, `- Lane: ${L[d.layer].name}`, `- Claim: ${C[d.claim].label}`, `- Status: ${d.status}`, `- Document: ${d.document}`, `- Date: ${fmtDate(d.date)}`, `- Author: ${d.author}`, `- Source: ${d.url}`];
  if (d.discussion) out.push(`- Discussion: ${d.discussion}`);
  if (d.evidence && d.evidence !== d.url) out.push(`- Status evidence: ${d.evidence}`);
  out.push(`- Page: ${briefUrl(id)}`, '', d.summary);
  if (d.detail && d.detail !== d.summary) out.push('', d.detail);
  if (d.update) out.push('', `Update: ${d.update}`);
  if (d.caveat) out.push('', `Caveat: ${d.caveat}`);
  if (d.next) out.push('', `What would move it forward: ${d.next}`);
  return out.join('\n');
}

/** A brief's own page in Markdown (/briefs/<id>.md). */
export async function briefMarkdown(id: string) {
  const all = await pqai();
  const places = all.where(id);
  const out = [briefBlock(id, '#', all), '', `Status as checked on ${fmtDate(all.research.checked)}. A dated snapshot, not a live monitor. Publisher: Ethereum Foundation, Post-Quantum team.`];
  if (places.length) out.push('', '## Appears in', '', ...places.map((w) => (w.href ? `- [${w.label}](${abs(w.href)})` : `- ${w.label}`)));
  return `${out.join('\n').trimEnd()}\n`;
}

async function library() {
  const { resources: briefs, R, C, L, research } = await pqai();
  const log = await ordered('log');
  const rows = [...briefs].sort((a, b) => b.data.date.localeCompare(a.data.date) || a.data.title.localeCompare(b.data.title));
  const out = [await head('library', 'Library'), '', `## ${briefs.length} briefs`, '', `Each brief is a dated snapshot, last checked ${fmtDate(research.checked)}, not a live monitor. Fork stage and document status are separate fields. JSON: ${SITE}/api/briefs.json`];
  for (const r of rows) out.push('', briefBlock(r.id, '###', { R, C, L }));
  out.push('', '## Repositories and papers', '', ...resourceCards().map((c) => `- [${c.title}](${c.href})${c.text ? `: ${c.text}` : ''}`));
  out.push('', '## Sources last verified', '', table(['Claim', 'Source', 'Checked', 'State'], log.map((l) => [l.data.what + (l.data.note ? ` (${l.data.note})` : ''), `[${l.data.source}](${l.data.url})`, fmtDate(l.data.checked), l.data.state])));
  return out.join('\n');
}

async function videos() {
  return [await head('videos', 'Videos'), '', '## Playlists', '', ...playlistCards().map((c) => `- [${c.title}](${c.href})`)].join('\n');
}

async function faq() {
  const pq = await ordered('faq');
  const out = [await head('faq', 'Questions and answers'), '', '## Disclaimer', '', plain(faqDisclaimer), '', '## Post-quantum and AI'];
  for (const q of pq) out.push('', `### ${q.data.question}`, '', plain(q.data.answer), '', `Link: ${SITE}/faq/#q-${faqSlug(q.data.question)}`);
  for (const c of faqCategories) {
    out.push('', `## ${c.title}`);
    for (const q of c.questions) out.push('', `### ${q.question}`, '', plain(q.answer), '', `Link: ${SITE}/faq/#q-${faqSlug(q.question)}`);
  }
  return out.join('\n');
}

async function cambridge() {
  const p = PAGES.cambridge;
  const out = [`# 2nd Annual Post-Quantum Research Workshop`, '', `> ${p.description}`, '', `- Page: ${SITE}${p.path}`, `- Location: ${workshop.city}`, '- Dates: 10–12 October 2026 (held)', `- Recordings: ${RECORDINGS_URL}`];
  for (const day of days) {
    out.push('', `## ${day.label}, ${fmtDate(day.date, 'long')}`, '', `Tracks: ${Object.entries(day.tracks).map(([room, t]) => `${workshop.rooms[room as keyof typeof workshop.rooms]}: ${t}`).join('; ')}`, '');
    for (const s of [...day.sessions].sort((a, b) => a.start.localeCompare(b.start) || a.room.localeCompare(b.room))) {
      const who = s.speakers.map((sp) => (sp.role ? `${sp.name} (${sp.role})` : sp.name)).join(', ');
      out.push(`- ${s.start}–${s.end}, ${workshop.rooms[s.room]}, ${s.kind}: ${s.title}${who ? `. ${who}` : ''}${s.video ? `. [Recording](${recordingUrl(s.video)})` : ''}`);
    }
  }
  return out.join('\n');
}

const BUILDERS: Record<PageId, () => Promise<string>> = {
  home, 'for-you': forYou, roadmap, updates, transition, resources, events, library, videos, faq, cambridge,
};

/** The Markdown of one page, ending in a newline. */
export async function pageMarkdown(id: PageId) {
  return `${(await BUILDERS[id]()).replace(/\n{3,}/g, '\n\n').trimEnd()}\n`;
}
