// The calls still to come, soonest first: All Core Devs, the breakouts and the other protocol calls.
// Forkcast (forkcast.org) lists upcoming calls from the open agenda issues in ethereum/pm, and its
// own index (api/calls.json) only has calls already held, so this reads the same issues, by the
// same rules: an issue is a call when its body has a "Call Series" and a "UTC Date & Time" section.
// Used at build time (the homepage's "Coming up") and again in the browser on load, so the list
// stays right between builds. No imports and no Node APIs: it runs in both.
export const PM_ISSUES_URL = 'https://api.github.com/repos/ethereum/pm/issues?state=open&per_page=50';

export type UpcomingCall = {
  /** "All Core Devs - Consensus (ACDC) #193" */
  name: string;
  /** ISO timestamp, UTC. */
  start: string;
  /** The call's agenda: its issue in ethereum/pm. */
  href: string;
};

type Issue = { title: string; html_url: string; body?: string | null; pull_request?: unknown };

const WHEN_RE = /### UTC Date & Time[\s\S]{0,200}?([A-Za-z]{3,9})\s+(\d{1,2}),\s+(\d{4}),\s*(\d{1,2}):(\d{2})\s*UTC/i;
const SERIES_RE = /### Call Series\s*\n\s*\n([^\n\r]+)/i;
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
// An issue's title ends with the call's date ("…, December 10, 2026"): the name is the rest, with a
// colon for a spaced hyphen ("All Core Devs: Consensus (ACDC) #193"; docs/content-style.md).
const TITLE_DATE_RE = /[\s,]+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+\d{1,2},?\s+\d{4}\s*$/i;
/** A call's name from its issue title: the date dropped, a colon for a spaced hyphen, and no space
 *  inside brackets ("EIP Editing Office Hour (EIP + ERC ) Meeting #123" upstream). */
export const callName = (title: string) =>
  title.replace(TITLE_DATE_RE, '').replace(/\s+-\s+/g, ': ').replace(/\(\s+/g, '(').replace(/\s+\)/g, ')').trim();
/** A call stays listed until this long after its start. */
const RUNS_MS = 90 * 60_000;

/** The calls in a page of ethereum/pm issues that have not finished at `now`, soonest first. */
export function parseUpcoming(issues: Issue[], now: number): UpcomingCall[] {
  const calls: UpcomingCall[] = [];
  for (const i of issues) {
    if (i.pull_request || !i.body || !SERIES_RE.test(i.body)) continue;
    const m = i.body.match(WHEN_RE);
    if (!m) continue;
    const month = MONTHS.indexOf(m[1].slice(0, 3).toLowerCase());
    if (month < 0) continue;
    const start = new Date(Date.UTC(Number(m[3]), month, Number(m[2]), Number(m[4]), Number(m[5])));
    if (Number.isNaN(start.getTime())) continue;
    calls.push({ name: callName(i.title), start: start.toISOString(), href: i.html_url });
  }
  return stillToCome(calls, now);
}

/** `calls` less those that have finished at `now`, soonest first. */
export const stillToCome = (calls: UpcomingCall[], now: number) =>
  calls.filter((c) => Date.parse(c.start) + RUNS_MS > now).sort((a, b) => a.start.localeCompare(b.start));

/** Read the open issues and return the calls still to come. Throws when GitHub can't be read. */
export async function fetchUpcoming(now = Date.now()): Promise<UpcomingCall[]> {
  const res = await fetch(PM_ISSUES_URL, { headers: { Accept: 'application/vnd.github+json' }, signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return parseUpcoming((await res.json()) as Issue[], now);
}

/** "2026-12-10T14:00:00.000Z" -> "10 Dec 2026, 14:00 UTC" */
export function callWhen(start: string, lang = 'en-GB') {
  const d = new Date(start);
  const day = d.toLocaleDateString(lang, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
  return `${day}, ${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')} UTC`;
}
