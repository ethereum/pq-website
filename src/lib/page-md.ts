// Markdown versions of the pages, for coding agents and answer engines: /index.md, /plan.md and so
// on (src/pages/[page].md.ts), served in place of the HTML when a request prefers text/markdown
// (netlify/edge-functions/markdown.ts). Each is built from the same collections and data files as its
// page, in the page's order. Nothing new is written here; the few lines of homepage copy that live in
// src/pages/index.astro are repeated below and must move with it. llms-full.txt is these pages joined.
import { GROUPS, URGENCY } from './reader-groups';
import { OVERVIEW, OVERVIEW_NOTE, LAYERS_INTRO, LAYERS, PLANNING, STATUS_CHECKED, UPGRADE } from '../data/transition';
import { PATH_COLUMNS, PATH_ROWS, PATH_NODES, PATH_KINDS, PATH_SCENARIOS, PATH_SCENARIO_INTRO, PATH_SCENARIO_STATUS, PATH_READY, PATH_MARKER, PATH_MARKER_AFTER, PATH_NOTE, DEVNETS_SHOWN } from '../data/pq-path';
import { resourceCards, playlistCards, videoCards } from '../data/resources';
import { UPDATE_SOURCES } from '../data/update-sources';
import { days, event as workshop } from '../data/cambridge-agenda';
import { CAMBRIDGE_PATH, RECORDINGS_URL, recordingUrl } from '../config/cambridge';
import { LAST_UPDATED_DISPLAY } from '../config/site';
import { ordered, pqai, fmtDate, positionDate, BUILD_NOW } from './pqai';
import { calendarWeeks, type CalItem } from './calendar';
import { announcements } from './announcements';
import { faqSlug } from './faq-slug';
import { faqGroups } from './faq-groups';
import { feedPosts } from './feeds';
import { updateRows, CATS } from './updates';
import { upcomingEvents, pastEvents, type EventRow } from './event-lists';
import { PAGES, SITE, type PageId } from './seo';
import { callLinks } from './call-links';

/** Plain text of an HTML string: tags dropped, entities decoded, links kept as Markdown. */
export const plain = (html: string) =>
  html
    .replace(/<a [^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g, '[$2]($1)')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

const abs = (h: string) => (/^https?:/.test(h) ? h : `${SITE}${h}`);
/** A brief cited in Markdown links its own page. */
const briefUrl = (id: string) => `${SITE}/briefs/${id}/`;
/** A section's link: the id its page renders for that section (scripts/check-llms.mjs checks it). A
 *  section the page shows only in its header links #main-content. */
const link = (page: PageId, id: string) => `- Link: ${SITE}${PAGES[page].path}#${id}`;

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

/** One call or event as /events/ lists it: its name, its date, its line and its links. A call read
 *  from the agenda issues has only its time as its line. */
function eventLine(e: EventRow) {
  const d = e.data;
  const links = [d.forkcast && `[Forkcast](${d.forkcast})`, d.url && `[${d.forkcast ? 'Agenda' : 'Page'}](${d.url})`, d.outcome && `[${d.outcome.label}](${d.outcome.url})`].filter(Boolean).join(', ');
  return `- **${d.title}** (${[d.when, d.text && /^\d{2}:\d{2} UTC$/.test(d.text) ? d.text : ''].filter(Boolean).join(', ')}).${d.text && !/^\d{2}:\d{2} UTC$/.test(d.text) ? ` ${d.text}` : ''} ${links}`.trimEnd();
}

async function home() {
  const { chronology } = await pqai();
  const latest = (await updateRows([...chronology].reverse(), await feedPosts())).filter((r) => !r.future).slice(0, 3);
  const calls = (await upcomingEvents(Infinity)).slice(0, 4);
  return [
    '# Ethereum will be quantum-proof, AI-proof and future-proof',
    '',
    '> AI and quantum computing are changing the security assumptions of the digital world, from banks to browsers. Most ETH holders don\'t need to do anything today.',
    '',
    `- Page: ${SITE}/`,
    `- Last updated: ${LAST_UPDATED_DISPLAY}`,
    '- Publisher: Ethereum Foundation, Post-Quantum team (PQAI27)',
    '',
    '## The target',
    '',
    link('home', 'start'),
    '',
    await targetLines(),
    '',
    '## Where we stand today',
    '',
    link('home', 'h-what-to-do'),
    '',
    '### Users',
    '',
    link('home', 'holding-eth'),
    '',
    'For most individual holders, there is nothing you need to do today. If you hold a significant amount of assets, you should [review best practices](https://x.com/drakefjustin/status/2128545577956782355). There is no known practical attack arising from these developments that compromises Ethereum.',
    '',
    '- **Your wallet:** Post-quantum accounts are being tested now. When they are ready, the upgrade will come through the wallets you already use.',
    '- **Your keys:** Ignore anyone asking you to “migrate” or “register” your wallet keys. Nobody working on this upgrade will ask for them.',
    '',
    `[More details](${SITE}/for-you/)`,
    '',
    '### Developers',
    '',
    link('home', 'h-what-to-do'),
    '',
    'The work is public, and you can follow it or join it. Wallets, apps, rollups and clients all have changes ahead. The first post-quantum devnets have launched, and the specs and calls are open to everyone.',
    '',
    `More: [What to do](${SITE}/for-you/), [The plan](${SITE}/plan/), [Updates](${SITE}/updates/)`,
    '',
    "## We've done this before",
    '',
    link('home', 'h-before'),
    '',
    "In September 2022, The Merge swapped Ethereum's engine with the chain live: no downtime, no lost funds. The same open process, run by many independent teams, is now upgrading its cryptography.",
    '',
    "The Merge changed Ethereum's engine mid-flight. This time, we'll change the locks.",
    '',
    '## Latest updates',
    '',
    link('home', 'h-latest'),
    '',
    ...latest.map((r) => `- ${r.when}, ${CATS[r.cat]}: [${r.title}](${SITE}/updates/#${r.id})`),
    '',
    '## Upcoming public calls',
    '',
    link('home', 'h-calls'),
    '',
    'Ethereum has always been built in the open. The calls where its upgrades are debated and decided are public, and anyone can listen in, read the agenda and contribute.',
    '',
    ...calls.map(eventLine),
    '',
    `Calendar: ${SITE}/calendar/. All events: ${SITE}/events/`,
    '',
    '## PQAI27: The Mission',
    '',
    link('home', 'h-mission'),
    '',
    'To carry Ethereum safely into the age of quantum computing and AI.',
    '',
    'New cryptography, hardened code and no one left behind, built in the open by everyone who wants Ethereum to last for centuries.',
    '',
    `More: [What to do](${SITE}/for-you/), [The plan](${SITE}/plan/), [Calendar](${SITE}/calendar/).`,
  ].join('\n');
}

async function forYou() {
  const personas = await ordered('personas');
  const out = [await head('for-you', 'What to do')];
  const rank = (u: string) => Object.keys(URGENCY).indexOf(u);
  for (const g of GROUPS) {
    const people = personas.filter((p) => p.data.group === g.id).sort((a, b) => rank(a.data.urgency) - rank(b.data.urgency));
    if (!people.length) continue;
    out.push('', `## ${g.title}`, '', link('for-you', `h-${g.id}`), '', g.desc);
    for (const p of people) {
      const d = p.data;
      out.push('', `### ${d.name}`, '', `- Status: ${URGENCY[d.urgency].label} (${URGENCY[d.urgency].note})`, `- For you if: ${d.who}`, link('for-you', p.id), '', '**What to do now**', '', ...d.actions.flatMap((a) => typeof a === 'string' ? [`- ${a}`] : [`- **${a.lead}**`, ...a.points.map((pt) => `  - ${pt}`)]), ...(d.check ? ['', `**${d.check.title}**`, '', d.check.text, '', `[${d.check.link.label}](${abs(d.check.link.href)})`] : []), '', '**What changes for you**', '', d.changes);
      const reads = [...d.links.map((l) => `[${l.label}](${abs(l.href)})`)];
      const briefs = await briefLinks(d.briefs);
      if (reads.length || briefs) out.push('', `**Read more:** ${[...reads, briefs].filter(Boolean).join(', ')}`);
    }
  }
  return out.join('\n');
}

async function roadmap() {
  const positions = (await ordered('positions')).sort((a, b) => positionDate(b.data.when).localeCompare(positionDate(a.data.when)));
  const forks = await ordered('forks');
  const out = [await head('roadmap', 'The plan'), '', '## The target', '', link('roadmap', 'main-content'), '', await targetLines()];
  out.push('', '## Fork sequence', '', link('roadmap', 'main-content'), '', 'Post-quantum milestones and timing estimates from the 14 December 2026 draft Strawmap (https://strawmap.org). In PQAI #2, the Ethereum Foundation favors releasing Hegotá on Mainnet in Q1 2027. Ethlabs targets H1 2027 for PQAI.', '', table(['Fork', 'Milestone', 'Layer'], forks.map((f) => [f.data.fork, f.data.milestone, f.data.layer])));
  out.push('', '## The path to a post-quantum L1', '', link('roadmap', 'h-path'), '', 'The EF Protocol draft roadmap traces post-quantum work layer by layer, from today\'s devnets to an Ethereum secured by hash-based cryptography.');
  out.push('', `${PATH_SCENARIO_INTRO}: ${PATH_SCENARIOS.map((sc) => `**${sc.label}** (${sc.note.charAt(0).toLowerCase()}${sc.note.slice(1, -1)})`).join(' or ')}. ${PATH_SCENARIO_STATUS} Steps on one path only are marked "If PQ Gasper" or "If PQ Orbit".`);
  const scenario = (id?: string) => PATH_SCENARIOS.find((sc) => sc.id === id)?.label;
  const title = (id: string) => PATH_NODES.find((n) => n.id === id)!.title;
  for (const c of PATH_COLUMNS) {
    const when = c.when ?? (c.whenBy && PATH_SCENARIOS.map((sc) => `${c.whenBy![sc.id]} (${sc.label})`).join(' or '));
    const tag = c.tag ?? (c.tagBy && PATH_SCENARIOS.map((sc) => `${c.tagBy![sc.id]} (${sc.label})`).join(' or '));
    const nodes = PATH_NODES.filter((x) => x.col === c.id);
    // #path-<id> selects that box on load, switching scenario if it is on one path only.
    out.push('', `### ${[c.fork, when, tag].filter(Boolean).join(' · ')}${c.only ? ` (${scenario(c.only)} only)` : ''}`, '', link('roadmap', nodes[0] ? `path-${nodes[0].id}` : 'h-path'), '');
    for (const n of nodes) {
      const until = n.when ? `, ${n.when}` : n.until ? `, to ${PATH_COLUMNS.find((x) => x.id === n.until)!.fork}` : '';
      const marks = [PATH_ROWS.find((r) => r.id === n.row)!.label + until, ...[n.badge ?? PATH_KINDS[n.kind].label].filter((l) => l !== n.when), ...(n.marks ?? []), ...(n.ready ? [`${PATH_READY} ${n.ready}`] : [])].join(', ');
      const steps = n.steps ? ` Steps: ${n.steps.map((st) => `${st.label}: ${st.text}`).join('; ')}.` : '';
      const holds = n.holds ? ` Holds: ${n.holds.map(title).join(', ')}.` : '';
      const feeds = [...n.from, ...(n.after ?? [])].filter((f) => !n.holds?.includes(f));
      const fed = feeds.length ? ` Fed by: ${feeds.map(title).join(', ')}.` : '';
      const only = n.only ? `If ${scenario(n.only)}: ` : '';
      out.push(`- ${only}**${n.long ?? n.title}** (${marks}): ${n.text}${steps}${holds}${fed}`);
    }
  }
  out.push('', `**${PATH_MARKER.label}.** ${PATH_MARKER_AFTER}: ${PATH_SCENARIOS.map((sc) => `${sc.label}: ${PATH_MARKER.after[sc.id]}`).join(' ')}`);
  out.push('', PATH_NOTE);
  out.push('', '## Proposals', '', link('roadmap', 'h-debate'), '', 'Everyone agrees on the goal. The discussion is about order and risk.', '');
  for (const p of positions) out.push(`- **${p.data.head}** (${p.data.who}, ${fmtDate(positionDate(p.data.when))}): ${p.data.text} Source: ${await briefLinks([p.data.ref])}`);
  out.push('', '## Devnets', '', link('roadmap', 'h-devnets'), '', table(['Devnet', 'Layer', 'Status', 'Launched', 'What it tests', 'Link'], DEVNETS_SHOWN.map((d) => [d.name, d.layer === 'Both' ? 'Consensus and execution' : d.layer, d.status, d.launched ?? 'Not yet', d.tests, `[${d.source}](${d.href})`])));
  return out.join('\n');
}

async function transition() {
  const { layers, map, L, R } = await pqai();
  const ai = (await ordered('threats')).find((t) => t.id === 'ai')!.data.text;
  const locks = await ordered('locks');
  const out = [await head('transition', 'Transition'), '', '## Overview', '', link('transition', 'main-content'), '', OVERVIEW.map((p) => (typeof p === 'string' ? p : ai)).join('\n\n'), '', OVERVIEW_NOTE];
  out.push('', '## The four things that change', '', link('transition', 'main-content'));
  for (const l of locks) {
    const lane = layers.find((x) => x.data.lock === l.data.name);
    out.push('', `### ${l.data.name}: ${l.data.lane}`, '', `- Today: ${l.data.guards}`, `- Risk: ${l.data.risk}`, `- Plan: ${l.data.replacement}`, link('transition', `layer4-${l.id}`), ...(lane ? [`- Lane: ${SITE}/transition/#row4-${lane.id}`] : []), `- Sources: ${await briefLinks(l.data.refs)}`);
  }
  out.push('', '## Protocol layers', '', link('transition', 'h-layers'), '', LAYERS_INTRO, '', ...PLANNING.flatMap((t) => [t, '']), `Status checked ${STATUS_CHECKED}.`);
  // Each layer's text is its lock's card on the page (as ORIGINAL in src/pages/transition.astro).
  for (const [name, layer, lock] of [['Execution Layer', LAYERS.execution, 'ecdsa'], ['Consensus Layer', LAYERS.consensus, 'bls'], ['Data Layer', LAYERS.data, 'kzg']] as const) {
    out.push('', `### ${name}`, '', link('transition', `layer4-${lock}`), '', layer.description, '', `Status: ${layer.status}`, '', layer.roadmap, '', `More: ${await briefLinks(layer.links.map((l) => l.id))}`);
  }
  // The proposed one-transaction migration, after the layers as on the page.
  const U = UPGRADE;
  const upgrade = ['', `## ${U.heading}`, '', link('transition', 'h-upgrade'), '', plain(U.intro), '', ...U.steps.map((t, i) => `${i + 1}. ${plain(t)}`), '', U.outcome, '', `### ${U.why7702.heading}`, '', link('transition', 'why-7702'), '', ...U.why7702.text.flatMap((t) => [plain(t), '']), `### ${U.open.heading}`, '', link('transition', 'ecdsa-first'), '', plain(U.open.text), '', `${U.holders} [What to do as an ETH holder](${SITE}/for-you/#holders)`, '', `[${U.source.label}](${U.source.href})`];
  out.push('', '## Where the work stands', '', link('transition', 'map'));
  const STAGES = [['live', 'Live'], ['scope', 'In scope for a fork'], ['draft', 'Draft'], ['proto', 'Early work'], ['declined', 'Declined']] as const;
  for (const m of map) {
    const d = m.data;
    out.push('', `### ${L[d.lane].name} lane`, '', link('transition', `row4-${d.lane}`), '', `From "${d.from}" to "${d.to}".`, '');
    if (d.spec.length) out.push(`- Specification: ${await briefLinks(d.spec)}`);
    for (const [k, label] of STAGES) if (d[k].length) out.push(`- ${label}: ${await briefLinks(d[k])}`);
    if (d.scope.length) out.push(`- Hegotá status: ${d.scope.map((id) => `${R[id].short}: ${R[id].status ?? 'no status'}`).join('; ')}`);
  }
  out.push(...upgrade);
  return out.join('\n');
}

async function updates() {
  const { chronology } = await pqai();
  const ids = new Set(chronology.map((c) => c.id));
  const rows = await updateRows([...chronology].reverse(), await feedPosts());
  const posts = await announcements();
  const out = [await head('updates', 'Updates')];
  if (posts.length) out.push('', '## Latest announcement', '', link('updates', 'main-content'), '', `[${posts[0].title}](${posts[0].url}), ${fmtDate(posts[0].date)}, on the Ethereum Foundation blog.`);
  out.push('', '## All updates', '', link('updates', 'h-record'), '', 'Newest first. Each entry has its date, its kind and its sources.');
  for (const r of rows) {
    out.push('', `### ${r.title}`, '', `- Date: ${r.when}${r.future ? ' (scheduled)' : ''}`, `- Kind: ${CATS[r.cat]}`, link('updates', r.id));
    if (r.src.length) out.push(`- Sources: ${r.src.map((x) => `[${x.label}](${x.href})`).join(', ')}`);
    // The record's own entries, in full; a post read from a feed is linked, not reprinted.
    if (ids.has(r.id)) out.push('', plain(r.text));
  }
  out.push('', '## Sources', '', link('updates', 'h-sources'), '', ...UPDATE_SOURCES.map((s) => `- [${s.label}](${s.href})`));
  return out.join('\n');
}

async function events() {
  const upcoming = await upcomingEvents(31);
  return [
    await head('events', 'Events and calls'),
    '', '## Upcoming calls', '', link('events', 'h-calls'), '', ...(upcoming.length ? upcoming.map(eventLine) : ['None in the next month.']),
    '', '## Past events', '', link('events', 'h-past'), '', ...(await pastEvents()).map(eventLine),
    '', `Calendar feed: ${SITE}/events.ics`,
  ].join('\n');
}

/** The calendar as the page has it: each week's items under the week, from this week on, then the
 *  weeks before it, newest first. A week with nothing on it is left out. Each week links its own
 *  heading on the page (wk- and its Monday); the two groups have none of their own and link the title. */
async function calendar() {
  const today = new Date(BUILD_NOW).toISOString().slice(0, 10);
  const line = (i: CalItem) => `- ${fmtDate(i.date)}${i.time ? `, ${i.time} UTC` : ''}${i.when ? ` (target: ${i.when})` : ''}: ${i.href ? `[${i.title}](${i.href.startsWith('/') ? SITE + i.href : i.href})` : i.title}${i.text ? `. ${i.text}` : ''}`;
  const weeks = (await calendarWeeks()).map((w) => ({ w, items: w.days.flatMap((d) => d.items) })).filter((x) => x.items.length);
  const block = (list: typeof weeks) => list.flatMap(({ w, items }) => ['', `### ${w.label}`, '', link('calendar', `wk-${w.start}`), '', ...items.map(line)]);
  const ahead = weeks.filter(({ w }) => w.days[6].date >= today), before = weeks.filter(({ w }) => w.days[6].date < today).reverse();
  return [
    await head('calendar', 'Calendar'),
    '', '## This week and after', '', link('calendar', 'h-cal'), ...(ahead.length ? block(ahead) : ['', 'Nothing scheduled.']),
    ...(before.length ? ['', '## Earlier', '', link('calendar', 'h-cal'), ...block(before)] : []),
    '', `Times are UTC. Calendar feed: ${SITE}/events.ics. All events: ${SITE}/events/`,
  ].join('\n');
}

async function resources() {
  const posts = await announcements();
  const { resources: briefs } = await pqai();
  return [
    await head('resources', 'Resources'),
    '', '## Events', '', link('resources', 'h-events'), '', '### Upcoming calls', '', link('resources', 'h-events'), '', ...(await upcomingEvents(Infinity)).slice(0, 3).map(eventLine), '', `All events: ${SITE}/events/. The Cambridge workshop: ${SITE}${CAMBRIDGE_PATH}`,
    '', '## Documents', '', link('resources', 'h-docs'), '', '### Announcements', '', link('resources', 'h-docs'), '', ...posts.map((p) => `- ${fmtDate(p.date)}: [${p.title}](${p.url})`),
    '', '### Repositories and papers', '', link('resources', 'h-docs'), '', ...resourceCards().map((c) => `- [${c.title}](${c.href})${c.text ? `: ${c.text}` : ''}`),
    '', `Search all ${briefs.length} briefs: ${SITE}/library/. All updates: ${SITE}/updates/`,
    '', '## Videos', '', link('resources', 'h-videos'), '', ...videoCards().map((c) => `- [${c.title}](${c.href})`), ...playlistCards().map((c) => `- [${c.title}](${c.href})`),
  ].join('\n');
}

type Lookups = Pick<Awaited<ReturnType<typeof pqai>>, 'R' | 'C' | 'L'>;

/** One brief, as on its page and in the library: its facts, then its text. */
function briefBlock(id: string, level: '#' | '###', { R, C, L }: Lookups) {
  const d = R[id];
  const out = [`${level} ${d.title}`, '', `- Kind: ${d.kind}`, `- Lane: ${L[d.layer].name}`, `- Claim: ${C[d.claim].label}`, `- Status: ${d.status}`, `- Document: ${d.document}`, `- Date: ${fmtDate(d.date)}`, `- Author: ${d.author}`, `- Source: ${d.url}`];
  if (d.discussion) out.push(`- Discussion: ${d.discussion}`);
  if (d.evidence && d.evidence !== d.url) out.push(`- Status evidence: ${d.evidence}`);
  if (d.tool) out.push(`- ${d.tool.label}: ${d.tool.href}`);
  if (d.flag) out.push(`- Flag: ${d.flag}${d.flagLink ? ` (${d.flagLink.label}: ${abs(d.flagLink.href)})` : ''}`);
  const calls = callLinks(d.summary, d.detail, d.update, d.caveat, d.next);
  if (calls.length) out.push(`- Calls: ${calls.map((c) => `[${c.label}](${c.href})`).join(', ')}`);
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
  const out = [await head('library', 'Library'), '', `## ${briefs.length} briefs`, '', link('library', 'h-index'), '', `Each brief is a dated snapshot, last checked ${fmtDate(research.checked)}, not a live monitor. Fork stage and document status are separate fields. JSON: ${SITE}/api/briefs.json`];
  for (const r of rows) out.push('', briefBlock(r.id, '###', { R, C, L }));
  out.push('', '## Repositories and papers', '', link('library', 'h-resources'), '', ...resourceCards().map((c) => `- [${c.title}](${c.href})${c.text ? `: ${c.text}` : ''}`));
  out.push('', '## Sources', '', link('library', 'h-sources'), '', ...UPDATE_SOURCES.map((s) => `- [${s.label}](${s.href})`), '', table(['Claim', 'Source', 'Checked', 'State'], log.map((l) => [l.data.what + (l.data.note ? ` (${l.data.note})` : ''), `[${l.data.source}](${l.data.url})`, fmtDate(l.data.checked), l.data.state])));
  return out.join('\n');
}

async function videos() {
  return [await head('videos', 'Videos'), '', '## Recordings', '', link('videos', 'h-recordings'), '', ...videoCards().map((c) => `- [${c.title}](${c.href})`), '', '## Playlists', '', link('videos', 'h-playlists'), '', ...playlistCards().map((c) => `- [${c.title}](${c.href})`)].join('\n');
}

async function faq() {
  // In page order (src/lib/faq-groups.ts).
  const out = [await head('faq', 'Questions and answers')];
  const { R } = await pqai();
  // An answer's sources, as its chips on the page give them: each brief's primary source, and the
  // brief itself, so an answer read on its own still says where it comes from.
  const sources = (refs: string[]) => refs.length ? ['', 'Sources:', ...refs.map((id) => `- [${R[id].title}](${R[id].url || `${SITE}/briefs/${id}/`}), brief: ${SITE}/briefs/${id}/`)] : [];
  for (const g of await faqGroups()) {
    out.push('', `## ${g.title}`, '', link('faq', g.id));
    for (const q of g.entries) out.push('', `### ${q.question}`, '', link('faq', `q-${faqSlug(q.was ?? q.question)}`), '', plain(q.answer), ...sources(q.refs));
  }
  return out.join('\n');
}

async function cambridge() {
  const p = PAGES.cambridge;
  const out = [`# 2nd Annual Post-Quantum Research Workshop`, '', `> ${p.description}`, '', `- Page: ${SITE}${p.path}`, `- Location: ${workshop.city}`, '- Dates: 10–12 October 2026 (held)', `- Recordings: ${RECORDINGS_URL}`];
  for (const day of days) {
    out.push('', `## ${day.label}, ${fmtDate(day.date, 'long')}`, '', link('cambridge', `${day.id}-heading`), '', `Tracks: ${Object.entries(day.tracks).map(([room, t]) => `${workshop.rooms[room as keyof typeof workshop.rooms]}: ${t}`).join('; ')}`, '');
    for (const s of [...day.sessions].sort((a, b) => a.start.localeCompare(b.start) || a.room.localeCompare(b.room))) {
      const who = s.speakers.map((sp) => (sp.role ? `${sp.name} (${sp.role})` : sp.name)).join(', ');
      out.push(`- ${s.start}–${s.end}, ${workshop.rooms[s.room]}, ${s.kind}: ${s.title}${who ? `. ${who}` : ''}${s.video ? `. [Recording](${recordingUrl(s.video)})` : ''}`);
    }
  }
  return out.join('\n');
}

async function glossary() {
  const out = [await head('glossary', 'Glossary')];
  for (const t of await ordered('glossary')) {
    out.push('', `## ${t.data.term}`, '', t.data.text, '', link('glossary', t.id));
    if (t.data.see) out.push(`- More: [${t.data.see.label}](${abs(t.data.see.href)})`);
    if (t.data.refs.length) out.push(`- Sources: ${await briefLinks(t.data.refs)}`);
  }
  return out.join('\n');
}

const BUILDERS: Record<PageId, () => Promise<string>> = {
  home, 'for-you': forYou, roadmap, updates, transition, resources, events, calendar, library, videos, faq, glossary, cambridge,
};

/** The Markdown of one page, ending in a newline. */
export async function pageMarkdown(id: PageId) {
  return `${(await BUILDERS[id]()).replace(/\n{3,}/g, '\n\n').trimEnd()}\n`;
}
