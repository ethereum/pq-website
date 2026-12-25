// One update email, built from the site's own data: /api/updates.json (the entries on /updates/)
// and /api/progress.json (the steps on the bar on /roadmap/). Pure: no network, no files. Used by
// release.ts and by the preview at /dev/newsletter/.
//
// The body is the inside of the email only. The frame (page colour, width, the banner, the fonts,
// the footer with the unsubscribe link) is the listmonk campaign template, campaign-template.html,
// which wraps it. Both are Go templates in listmonk, so "{{" never reaches them from the data (see
// esc()).
//
// Type is the site's: Figtree (Black for headings and titles) and JetBrains Mono for labels, loaded
// by the template from pq.ethereum.org. Clients that don't load web fonts (Gmail, Outlook on Windows)
// fall back to the system sans and mono.
//
// Email clients drop most CSS: every style is inline and the layout is tables. As on the site's
// narrow layout, the bar stands upright beside the steps, filled up to "Today"; it is table cells
// (no image, so it shows with images off and loads nothing remote). Links to this site carry Matomo
// campaign parameters (mtm_*), so visits from an email are counted, cookieless, with the site's
// other visits, and each click is also counted by the server as an "email" event (netlify/lib/
// matomo-email.ts), which tracker blockers don't hide. Nothing identifies the reader, and there is
// no tracking pixel and no redirect.
//
// The copy is in plain words ("Post-quantum and AI-era Ethereum update"), not the mission's name: readers
// search for the former, and the subject line is the first thing they see.

export type Entry = {
  id: string;
  category: 'research' | 'announcements' | 'ecosystem';
  kind: string;
  future: boolean;
  /** YYYY-MM-DD */
  date: string;
  when: string;
  title: string;
  text: string;
  url: string;
  sources: { label: string; href: string }[];
};

export type Step = { when: string; label: string };

/** Where the plan stands, in order (src/lib/progress.ts). */
export type Progress = {
  /** https://pq.ethereum.org/roadmap/ */
  url: string;
  /** The latest thing done. */
  done: Step;
  next: Step;
  /** Expected after the next milestone, before the target. */
  ahead: Step[];
  target: Step;
};

export type Issue = {
  /** The issue's date, YYYY-MM-DD (UTC). */
  date: string;
  /** Newest first. */
  entries: Entry[];
  progress: Progress;
  /** https://pq.ethereum.org/updates/ */
  updatesUrl: string;
  /** Optional: the date of the last issue that went out, YYYY-MM-DD: the intro counts from it. Without
   *  it (the first issue), the intro counts from the oldest entry. */
  since?: string;
  /** Optional: the issue's number ("Edition #001"): the issues sent before it, plus one. */
  edition?: number;
  /** Optional: how many entries are shown in full. The rest follow as a short list of linked titles,
   *  so every entry is still in the issue (and counted as sent). All in full when not set. */
  featured?: number;
};

export type Rendered = { subject: string; preheader: string; html: string; text: string };

/** The campaign name in Matomo (mtm_campaign). */
export const MATOMO_CAMPAIGN = 'pqai-updates';

const C = {
  ink: '#171717',
  quiet: '#5f5a55',
  line: '#e4e0da',
  accent: '#8F31A6',
  track: '#eadcf0',
  onAccent: '#ffffff',
};
const SANS = "Figtree, -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif";
const MONO = "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, 'Liberation Mono', monospace";
/** Figtree Black, as the site's headings. */
const BLACK = `font-family:${SANS};font-weight:900;`;

/** HTML-escaped, with "{" as an entity so no "{{" can reach listmonk's template engine. */
export const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;').replace(/\{/g, '&#123;');
/** Plain text, with "{{" broken up for the same reason. */
const plain = (s: string) => s.replace(/\{\{/g, '{ {').replace(/\}\}/g, '} }');

/** 2026-11-19 -> 19 Nov 2026 (or 19 Nov, without the year) */
export function fmtDate(iso: string, year = true) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', ...(year ? { year: 'numeric' } : {}), timeZone: 'UTC' });
}

/** The issue's name: in the subject, and over the body. */
const NAME = 'Post-quantum and AI-era Ethereum update';

/** A link to this site, with the issue's Matomo campaign parameters. Other sites' links are left alone. */
export function tagged(url: string, site: string, issue: string, content: string) {
  const u = new URL(url);
  if (u.origin !== new URL(site).origin) return url;
  u.searchParams.set('mtm_campaign', MATOMO_CAMPAIGN);
  u.searchParams.set('mtm_kwd', issue);
  u.searchParams.set('mtm_medium', 'email');
  u.searchParams.set('mtm_content', content);
  return u.href;
}

/** The entry the preheader leads with: the newest announcement, or else the newest entry. Without the
 *  series' number ("PQAI #2: "), which means nothing in an inbox. */
const lead = (entries: Entry[]) => (entries.find((e) => e.category === 'announcements') ?? entries[0]).title.replace(/^PQAI\s*#\d+:\s*/, '');

/** "Post-quantum and AI-era Ethereum update, 10 Dec" */
export const subject = (issue: Issue) => `${NAME}, ${fmtDate(issue.date, false)}`;

const count = (n: number) => (n === 1 ? '1 update' : `${n} updates`);

/** "Edition #001" */
export const edition = (n: number) => `Edition #${String(n).padStart(3, '0')}`;

export function render(issue: Issue): Rendered {
  const { entries, progress: p, updatesUrl, date } = issue;
  const top = issue.featured && issue.featured > 0 ? entries.slice(0, issue.featured) : entries;
  const rest = entries.slice(top.length);
  if (!entries.length) throw new Error('render: an issue needs at least one entry');
  const site = updatesUrl;
  // From the last issue, not the oldest entry: an entry added after an issue went out can be dated a
  // day or two before it, and "since 17 Dec" reads wrong when the last issue was on the 18th.
  const intro = issue.since
    ? `${count(entries.length)} on post-quantum and AI-era Ethereum since the last issue on ${fmtDate(issue.since)}.`
    : `${count(entries.length)} on post-quantum and AI-era Ethereum since ${fmtDate(entries[entries.length - 1].date)}.`;
  const n = entries.length;
  const preheader = `${lead(entries)}${n > 1 ? ` + ${n - 1} more` : ''}. Next milestone: ${p.next.label}, ${p.next.when}.`;
  const allUrl = tagged(updatesUrl, site, date, 'all-updates');
  const planUrl = tagged(p.url, site, date, 'plan');

  const label = (t: string, color = C.quiet) =>
    `<p style="margin:0 0 12px;font-family:${MONO};font-size:11px;line-height:16px;letter-spacing:0.12em;text-transform:uppercase;color:${color};">${esc(t)}</p>`;
  // The bar: upright, a stretch beside each step, in the accent for what is done and in the track's
  // colour for what is not; beside "Today", half and half. Then a gap, then the step.
  const BAR = 'width:8px;font-size:0;line-height:0;';
  const gap = '<td width="16" style="width:16px;font-size:0;line-height:0;">&nbsp;</td>';
  const step = (s: Step, bg: string, o: { done?: boolean; target?: boolean } = {}) => `
      <tr><td width="8" style="${BAR}background:${bg};">&nbsp;</td>${gap}<td style="padding:8px 0;">
        <p style="margin:0 0 2px;font-family:${MONO};font-size:11px;line-height:16px;letter-spacing:0.12em;text-transform:uppercase;color:${o.target ? C.accent : C.quiet};">${o.target ? 'Target: ' : ''}${esc(s.when)}</p>
        <p style="margin:0;${BLACK}font-size:16px;line-height:22px;color:${o.done ? C.quiet : C.ink};">${esc(s.label)}</p>
      </td></tr>`;
  const today = `
      <tr><td width="8" style="${BAR}"><table role="presentation" width="8" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">
        <tr><td height="14" style="height:14px;width:8px;background:${C.accent};font-size:0;line-height:0;">&nbsp;</td></tr>
        <tr><td height="14" style="height:14px;width:8px;background:${C.track};font-size:0;line-height:0;">&nbsp;</td></tr>
      </table></td>${gap}<td style="padding:0;font-family:${MONO};font-size:11px;line-height:28px;letter-spacing:0.12em;text-transform:uppercase;color:${C.accent};">Today</td></tr>`;
  const steps = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">${[
    step(p.done, C.accent, { done: true }),
    today,
    step(p.next, C.track),
    ...p.ahead.map((a) => step(a, C.track)),
    step(p.target, C.track, { target: true }),
  ].join('')}
    </table>`;

  const briefHtml = (e: Entry) => `
      <tr>
        <td width="64" valign="top" style="width:64px;padding:6px 0;font-family:${MONO};font-size:11px;line-height:22px;letter-spacing:0.12em;text-transform:uppercase;color:${C.quiet};white-space:nowrap;">${esc(fmtDate(e.date, false))}</td>
        <td valign="top" style="padding:6px 0;font-family:${SANS};font-size:15px;line-height:22px;color:${C.ink};"><a href="${esc(tagged(e.url, site, date, e.id))}" style="color:${C.ink};text-decoration:underline;text-decoration-color:${C.line};">${esc(e.title)}</a></td>
      </tr>`;
  const entryHtml = (e: Entry) => `
          <tr><td style="padding:20px 0;border-top:1px solid ${C.line};">
            <p style="margin:0 0 6px;font-family:${MONO};font-size:11px;line-height:16px;letter-spacing:0.12em;text-transform:uppercase;color:${C.quiet};">${esc(fmtDate(e.date))} &middot; ${esc(e.kind)}</p>
            <p style="margin:0 0 8px;${BLACK}font-size:20px;line-height:26px;color:${C.ink};"><a href="${esc(tagged(e.url, site, date, e.id))}" style="color:${C.ink};text-decoration:underline;">${esc(e.title)}</a></p>
            ${e.text ? `<p style="margin:0;font-family:${SANS};font-size:15px;line-height:23px;color:${C.quiet};">${esc(e.text)}</p>` : ''}
          </td></tr>`;

  const html = `<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;font-size:1px;line-height:1px;color:#ffffff;">${esc(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">
  <tr><td style="padding:0 0 28px;">
    ${label(`${issue.edition ? edition(issue.edition) : 'Update'} · ${fmtDate(date)}`, C.accent)}
    <h1 style="margin:0 0 12px;${BLACK}font-size:32px;line-height:38px;letter-spacing:-0.01em;color:${C.ink};">The latest</h1>
    <p style="margin:0;font-family:${SANS};font-size:16px;line-height:24px;color:${C.quiet};">${esc(intro)}</p>
  </td></tr>
  <tr><td style="padding:24px;border:1px solid ${C.line};">
    ${label('Where the plan stands')}
    ${steps}
    <p style="margin:12px 0 0;font-family:${SANS};font-size:14px;line-height:21px;color:${C.quiet};">In order; nothing after today has a set place in time. <a href="${esc(planUrl)}" style="color:${C.accent};">See the plan</a></p>
  </td></tr>
  <tr><td style="padding:28px 0 0;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">${top.map(entryHtml).join('')}
    </table>
  </td></tr>${
    rest.length
      ? `
  <tr><td style="padding:20px 0 0;border-top:1px solid ${C.line};">
    ${label(`Also new (${rest.length})`)}
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">${rest.map(briefHtml).join('')}
    </table>
  </td></tr>`
      : ''
  }
  <tr><td style="padding:12px 0 8px;">
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;"><tr>
      <td style="background:${C.accent};"><a href="${esc(allUrl)}" style="display:inline-block;padding:12px 20px;font-family:${MONO};font-size:12px;line-height:16px;font-weight:bold;letter-spacing:0.12em;text-transform:uppercase;color:${C.onAccent};text-decoration:none;">See all updates</a></td>
    </tr></table>
  </td></tr>
</table>`;

  const rule = '-'.repeat(48);
  const text = [
    `${NAME.toUpperCase()}, ${issue.edition ? `${edition(issue.edition).toUpperCase()}, ` : ''}${fmtDate(date).toUpperCase()}`,
    '',
    'THE LATEST',
    plain(intro),
    '',
    'WHERE THE PLAN STANDS',
    `Done, ${plain(p.done.when)}: ${plain(p.done.label)}`,
    'Today',
    `Next, ${plain(p.next.when)}: ${plain(p.next.label)}`,
    ...p.ahead.map((a) => `Then, ${plain(a.when)}: ${plain(a.label)}`),
    `Target, ${plain(p.target.when)}: ${plain(p.target.label)}`,
    `See the plan: ${planUrl}`,
    '',
    ...top.flatMap((e) => [
      rule,
      `${fmtDate(e.date)} · ${e.kind}`,
      plain(e.title),
      ...(e.text ? [plain(e.text)] : []),
      tagged(e.url, site, date, e.id),
    ]),
    rule,
    ...(rest.length ? ['', `ALSO NEW (${rest.length})`, ...rest.flatMap((e) => [`${fmtDate(e.date, false)}: ${plain(e.title)}`, tagged(e.url, site, date, e.id)])] : []),
    '',
    `See all updates: ${allUrl}`,
  ].join('\n');

  return { subject: subject(issue), preheader, html, text };
}

/** The entries for an issue: those that have taken place, are not in an earlier issue, and are no
 *  older than `lookbackDays` (so the first issue, and an entry added late with an old date, stay
 *  recent). Newest first, as given. */
export function pick(entries: Entry[], opts: { today: string; sent: Set<string>; lookbackDays: number }) {
  const t = Date.parse(`${opts.today}T00:00:00Z`);
  const floor = new Date(t - opts.lookbackDays * 86_400_000).toISOString().slice(0, 10);
  return entries.filter((e) => !e.future && e.date <= opts.today && e.date >= floor && !opts.sent.has(e.id));
}

/** The entry ids an earlier issue carried: every link to /updates/#<id> in its body. */
export function idsIn(body: string) {
  return [...body.matchAll(/\/updates\/[^"'\s#]*#([\w-]+)/g)].map((m) => m[1]);
}

/** The email as a reader would see it: the body inside the campaign template, with listmonk's
 *  template tags filled with stand-ins. For previews only. */
export function preview(template: string, r: Rendered) {
  return template
    .replace(/\{\{\s*template\s+"content"\s+\.\s*\}\}/, () => r.html)
    .replace(/\{\{\s*L\.T\s+"[^"]*"\s*\}\}/g, '')
    .replace(/\{\{\s*\.Campaign\.Subject\s*\}\}/g, esc(r.subject))
    .replace(/\{\{\s*(UnsubscribeURL|MessageURL|ManageURL|OptinURL)\s*\}\}/g, '#')
    .replace(/\{\{[^}]*\}\}/g, '');
}
