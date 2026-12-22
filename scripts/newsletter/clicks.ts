// Who clicked through from the update email, from Matomo: readers and clicks per issue, with
// automated visitors left out. The clicks are recorded by the edge function (netlify/lib/
// matomo-email.ts) as events in category "email", action the issue's date, name the entry's id; a
// reader is one Matomo visitor (one id per reader and issue). The reviewers' test copy is filed as
// "<date>-test" and isn't reported.
//
//   node scripts/newsletter/clicks.ts <issue date, YYYY-MM-DD>   one issue, its first WINDOW_DAYS days
//   node scripts/newsletter/clicks.ts --recent                   every issue clicked in the last 20 days
//
// The weekly run (.github/workflows/newsletter.yml) runs --recent in a step of its own and adds the
// result to its summary. An issue's numbers are "so far" until WINDOW_DAYS have passed, then final,
// so each issue shows up as it comes in and once more when it is complete.
//
// Automated: a visitor who opens BURST.entries different entries of an issue within BURST.seconds.
// No one reads that fast, even opening links in background tabs; mail security scanners open every
// link in an email at once (one opened 25 in 3 seconds). Scanners that spread an email's links over
// many machines, or open only a few, aren't caught: each looks like a reader with one click.
//
// Settings (environment):
//   MATOMO_TOKEN    a Matomo token with view access to the site (secret in CI). Best from a Matomo
//                   user that can see this site only: the token can read its whole visitor log.
//   MATOMO_URL      https://ethereumfoundation.matomo.cloud/
//   MATOMO_SITE_ID  45
//   SITE_URL        https://pq.ethereum.org (for the entries' titles)
import { appendFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { DEFAULTS } from '../../netlify/lib/matomo-ai.ts';

export const BURST = { entries: 5, seconds: 3 };
/** How many days of clicks an issue is reported on, its date included. */
export const WINDOW_DAYS = 14;
/** Matomo reads dates in the site's time zone. */
const ZONE = 'Europe/Zurich';
const ISSUE = /^\d{4}-\d{2}-\d{2}$/;

type Action = { type?: string; eventCategory?: string; eventAction?: string; eventName?: string; timestamp?: number };
export type Visit = { idVisit?: number | string; visitorId: string; serverDate?: string; actionDetails: Action[] };

export type Report = {
  issue: string;
  /** Visitors who aren't automated. */
  readers: number;
  /** Their clicks. */
  clicks: number;
  /** Readers who opened more than one entry. */
  several: number;
  automated: { visitors: number; clicks: number };
  /** Entry id and how many readers opened it, most first. */
  entries: [string, number][];
};

/** The issue dates (YYYY-MM-DD) with a click in `visits`, newest first. */
export function issuesIn(visits: Visit[]): string[] {
  const all = new Set<string>();
  for (const v of visits) for (const a of v.actionDetails ?? []) {
    if (a.type === 'event' && a.eventCategory === 'email' && ISSUE.test(a.eventAction ?? '')) all.add(a.eventAction!);
  }
  return [...all].sort().reverse();
}

/** The issue's clicks in `visits` (on or before `until`, when given), by visitor, with automated
 *  visitors counted apart. */
export function report(visits: Visit[], issue: string, until?: string): Report {
  const seen = new Set<string>();
  const byVisitor = new Map<string, { at: number; entry: string }[]>();
  for (const v of visits) {
    // A visit can come twice when it changes while the pages are read.
    if (until && v.serverDate && v.serverDate > until) continue;
    const id = v.idVisit === undefined ? undefined : String(v.idVisit);
    if (id !== undefined) {
      if (seen.has(id)) continue;
      seen.add(id);
    }
    for (const a of v.actionDetails ?? []) {
      if (a.type !== 'event' || a.eventCategory !== 'email' || a.eventAction !== issue) continue;
      const list = byVisitor.get(v.visitorId) ?? [];
      list.push({ at: Number(a.timestamp) || 0, entry: a.eventName || 'unknown' });
      byVisitor.set(v.visitorId, list);
    }
  }
  const r: Report = { issue, readers: 0, clicks: 0, several: 0, automated: { visitors: 0, clicks: 0 }, entries: [] };
  const entries = new Map<string, number>();
  for (const list of byVisitor.values()) {
    if (burst(list)) {
      r.automated.visitors++;
      r.automated.clicks += list.length;
      continue;
    }
    const opened = new Set(list.map((c) => c.entry));
    r.readers++;
    r.clicks += list.length;
    if (opened.size > 1) r.several++;
    for (const entry of opened) entries.set(entry, (entries.get(entry) ?? 0) + 1);
  }
  r.entries = [...entries].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  return r;
}

/** Whether a visitor opened BURST.entries different entries within BURST.seconds. */
function burst(list: { at: number; entry: string }[]): boolean {
  const sorted = [...list].sort((a, b) => a.at - b.at);
  for (let i = 0; i < sorted.length; i++) {
    const within = new Set<string>();
    for (let j = i; j < sorted.length && sorted[j].at - sorted[i].at <= BURST.seconds; j++) within.add(sorted[j].entry);
    if (within.size >= BURST.entries) return true;
  }
  return false;
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const addDays = (date: string, days: number) => new Date(Date.parse(`${date}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
/** Today in the site's time zone, as Matomo reads dates. */
export const today = (at = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: ZONE }).format(at);

/** The report as Markdown: a sentence, then the most-read entries as a list. `until` is the last day
 *  counted; `final` says the issue's window is over. `titles` maps entry ids to their titles. */
export function format(r: Report, until: string, final: boolean, titles = new Map<string, string>(), top = 5): string {
  let head = `**${r.issue} issue** (${final ? 'final' : 'so far'}, to ${until}): ${plural(r.readers, 'reader')}, ${plural(r.clicks, 'click')}` +
    (r.several ? `; ${plural(r.several, 'reader')} opened more than one entry` : '') + '.';
  if (r.automated.visitors) {
    head += ` Left out: ${plural(r.automated.visitors, 'automated visitor')} (${BURST.entries} or more entries within ${BURST.seconds} seconds), ${plural(r.automated.clicks, 'click')}.`;
  }
  const list = r.entries.slice(0, top).map(([id, n]) => `- ${plural(n, 'reader')}: ${titles.get(id) ?? id}`);
  return list.length ? `${head}\n\n${list.join('\n')}` : head;
}

/** The visits from `from` to `to` (YYYY-MM-DD, both included, the site's time zone) with an email click. */
export async function fetchVisits(from: string, to: string, token: string, base = DEFAULTS.url, siteId = DEFAULTS.siteId): Promise<Visit[]> {
  const url = new URL('index.php', base.replace(/\/?$/, '/'));
  const visits: Visit[] = [];
  const size = 500;
  for (let page = 0; page < 40; page++) {
    // POST, so the token isn't in a URL (a token limited to secure requests refuses that).
    const body = new URLSearchParams({
      module: 'API', method: 'Live.getLastVisitsDetails', format: 'JSON', idSite: String(siteId),
      period: 'range', date: `${from},${to}`, segment: 'eventCategory==email',
      filter_limit: String(size), filter_offset: String(page * size), token_auth: token,
    });
    const res = await fetch(url, { method: 'POST', body, signal: AbortSignal.timeout(30_000) });
    if (!res.ok) throw new Error(`Matomo: HTTP ${res.status}`);
    const got = (await res.json()) as Visit[] | { result?: string; message?: string };
    if (!Array.isArray(got)) throw new Error(`Matomo: ${got.message ?? 'unexpected reply'}`);
    visits.push(...got);
    if (got.length < size) return visits;
  }
  throw new Error(`Matomo: more than ${40 * size} visits; narrow the dates`);
}

/** The report for each issue: one given, or every issue clicked in the last `recentDays` days. */
export async function clickReport(
  { issue, recentDays = 20, now = today() }: { issue?: string; recentDays?: number; now?: string },
  token: string,
  { titles = new Map<string, string>(), base = DEFAULTS.url, siteId = DEFAULTS.siteId } = {},
): Promise<string> {
  const from = issue ?? addDays(now, -recentDays);
  const lastDay = (date: string) => addDays(date, WINDOW_DAYS - 1);
  const to = issue && lastDay(issue) < now ? lastDay(issue) : now;
  const visits = await fetchVisits(from, to, token, base, siteId);
  const issues = issue ? [issue] : issuesIn(visits).filter((d) => d >= from);
  if (!issues.length) return `No email clicks since ${from}.`;
  return issues.map((d) => {
    const end = lastDay(d) < now ? lastDay(d) : now;
    return format(report(visits, d, end), end, lastDay(d) < now, titles);
  }).join('\n\n');
}

/** Matomo's settings from the environment, or undefined without a token. */
export function matomoEnv(env = process.env) {
  const token = env.MATOMO_TOKEN?.trim();
  if (!token) return undefined;
  return { token, base: env.MATOMO_URL?.trim() || DEFAULTS.url, siteId: Number.parseInt(env.MATOMO_SITE_ID ?? '', 10) || DEFAULTS.siteId };
}

/** The entries' titles from the site, or none if it can't be read. */
async function titles(site: string): Promise<Map<string, string>> {
  try {
    const res = await fetch(new URL('api/updates.json', site), { signal: AbortSignal.timeout(30_000) });
    const data = (await res.json()) as { entries: { id: string; title: string }[] };
    return new Map(data.entries.map((e) => [e.id, e.title]));
  } catch {
    return new Map();
  }
}

async function main() {
  const { values, positionals } = parseArgs({ allowPositionals: true, options: { recent: { type: 'boolean', default: false } } });
  const issue = positionals[0];
  if (!values.recent && !(issue && ISSUE.test(issue))) {
    throw new Error('usage: node scripts/newsletter/clicks.ts <issue date, YYYY-MM-DD> | --recent');
  }
  const m = matomoEnv();
  if (!m) {
    // In CI the secret is optional: no token, no report.
    console.log('[clicks] MATOMO_TOKEN is not set; no click report.');
    return;
  }
  const text = await clickReport({ issue: values.recent ? undefined : issue }, m.token, {
    titles: await titles(process.env.SITE_URL || 'https://pq.ethereum.org/'), base: m.base, siteId: m.siteId,
  });
  console.log(text);
  if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, `\n### Clicks from the email\n\n${text}\n`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error(`[clicks] ${(err as Error).message}`);
    process.exit(1);
  });
}
