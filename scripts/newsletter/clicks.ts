// Who clicked through from an issue of the update email, from Matomo: readers and clicks, with
// automated visitors left out. The clicks are recorded by the edge function (netlify/lib/
// matomo-email.ts) as events in category "email", action the issue's date, name the entry's id; a
// reader is one Matomo visitor (one id per reader and issue).
//
//   node scripts/newsletter/clicks.ts <issue date, YYYY-MM-DD> [--days 14]
//
// release.ts adds the same report for the last issue sent to each weekly run's summary.
//
// Automated: a visitor who opens BURST.clicks links of the issue within BURST.seconds. No one reads
// that fast; mail security scanners and link checkers open every link in an email within a second or
// two (one did, two days after the 18 Dec 2026 issue went out: 25 links in 3 seconds).
//
// Settings (environment):
//   MATOMO_TOKEN    a Matomo token with view access to the site (secret in CI)
//   MATOMO_URL      https://ethereumfoundation.matomo.cloud/
//   MATOMO_SITE_ID  45
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { DEFAULTS } from '../../netlify/lib/matomo-ai.ts';

export const BURST = { clicks: 5, seconds: 10 };

type Action = { type?: string; eventCategory?: string; eventAction?: string; eventName?: string; timestamp?: number };
export type Visit = { visitorId: string; actionDetails: Action[] };

export type Report = {
  issue: string;
  /** Visitors who aren't automated. */
  readers: number;
  /** Their clicks. */
  clicks: number;
  /** Readers who clicked more than once. */
  returning: number;
  automated: { visitors: number; clicks: number };
  /** Entry id and how many readers clicked it, most first. */
  entries: [string, number][];
};

/** The issue's clicks in `visits`, by visitor, with automated visitors counted apart. */
export function report(visits: Visit[], issue: string): Report {
  const byVisitor = new Map<string, { at: number; entry: string }[]>();
  for (const v of visits) {
    for (const a of v.actionDetails ?? []) {
      if (a.type !== 'event' || a.eventCategory !== 'email' || a.eventAction !== issue) continue;
      const list = byVisitor.get(v.visitorId) ?? [];
      list.push({ at: Number(a.timestamp) || 0, entry: a.eventName || 'unknown' });
      byVisitor.set(v.visitorId, list);
    }
  }
  const r: Report = { issue, readers: 0, clicks: 0, returning: 0, automated: { visitors: 0, clicks: 0 }, entries: [] };
  const entries = new Map<string, number>();
  for (const list of byVisitor.values()) {
    const at = list.map((c) => c.at).sort((a, b) => a - b);
    const burst = at.some((t, i) => i + BURST.clicks - 1 < at.length && at[i + BURST.clicks - 1] - t <= BURST.seconds);
    if (burst) {
      r.automated.visitors++;
      r.automated.clicks += list.length;
      continue;
    }
    r.readers++;
    r.clicks += list.length;
    if (list.length > 1) r.returning++;
    for (const entry of new Set(list.map((c) => c.entry))) entries.set(entry, (entries.get(entry) ?? 0) + 1);
  }
  r.entries = [...entries].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  return r;
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** The report as Markdown for a run's summary: a sentence, then the most-read entries as a list.
 *  `titles` maps entry ids to their titles. */
export function format(r: Report, until: string, titles = new Map<string, string>(), top = 5): string {
  let head = `Clicks from the ${r.issue} issue (to ${until}): ${plural(r.readers, 'reader')}, ${plural(r.clicks, 'click')}` +
    (r.returning ? `; ${plural(r.returning, 'reader')} clicked more than one link` : '') + '.';
  if (r.automated.visitors) {
    head += ` Left out: ${plural(r.automated.visitors, 'automated visitor')} (opening ${BURST.clicks} or more links within ${BURST.seconds} seconds), ${plural(r.automated.clicks, 'click')}.`;
  }
  const list = r.entries.slice(0, top).map(([id, n]) => `- ${plural(n, 'reader')}: ${titles.get(id) ?? id}`);
  return list.length ? `${head}\n\n${list.join('\n')}` : head;
}

/** The visits from the issue's date to `to` (YYYY-MM-DD, the site's time zone) with a click from the issue. */
export async function fetchVisits(issue: string, to: string, token: string, base = DEFAULTS.url, siteId = DEFAULTS.siteId): Promise<Visit[]> {
  const url = new URL('index.php', base.replace(/\/?$/, '/'));
  const visits: Visit[] = [];
  for (let offset = 0; ; offset += 500) {
    // POST, so the token isn't in a URL (a token limited to secure requests refuses that).
    const body = new URLSearchParams({
      module: 'API', method: 'Live.getLastVisitsDetails', format: 'JSON', idSite: String(siteId),
      period: 'range', date: `${issue},${to}`, segment: `eventCategory==email;eventAction==${issue}`,
      filter_limit: '500', filter_offset: String(offset), token_auth: token,
    });
    const res = await fetch(url, { method: 'POST', body, signal: AbortSignal.timeout(30_000) });
    if (!res.ok) throw new Error(`Matomo: HTTP ${res.status}`);
    const page = (await res.json()) as Visit[] | { result?: string; message?: string };
    if (!Array.isArray(page)) throw new Error(`Matomo: ${page.message ?? 'unexpected reply'}`);
    visits.push(...page);
    if (page.length < 500) return visits;
  }
}

/** The summary for one issue, `days` days from its date (not past `today`). */
export async function clickReport(issue: string, today: string, token: string, { days = 14, titles = new Map<string, string>(), base = DEFAULTS.url, siteId = DEFAULTS.siteId } = {}) {
  const end = new Date(Date.parse(`${issue}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
  const to = end < today ? end : today;
  return format(report(await fetchVisits(issue, to, token, base, siteId), issue), to, titles);
}

/** Matomo's settings from the environment, or undefined without a token. */
export function matomoEnv(env = process.env) {
  const token = env.MATOMO_TOKEN?.trim();
  if (!token) return undefined;
  return { token, base: env.MATOMO_URL?.trim() || DEFAULTS.url, siteId: Number.parseInt(env.MATOMO_SITE_ID ?? '', 10) || DEFAULTS.siteId };
}

async function main() {
  const { values, positionals } = parseArgs({ allowPositionals: true, options: { days: { type: 'string', default: '14' } } });
  const issue = positionals[0] ?? '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(issue)) throw new Error('usage: node scripts/newsletter/clicks.ts <issue date, YYYY-MM-DD> [--days 14]');
  const m = matomoEnv();
  if (!m) throw new Error('MATOMO_TOKEN is not set');
  const today = new Date().toISOString().slice(0, 10);
  console.log((await clickReport(issue, today, m.token, { days: Number(values.days) || 14, base: m.base, siteId: m.siteId })));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error(`[clicks] ${(err as Error).message}`);
    process.exit(1);
  });
}
