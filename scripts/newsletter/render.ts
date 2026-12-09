// One update email, built from the site's own data: /api/updates.json (the entries on /updates/)
// and /api/progress.json (the bar on /roadmap/). Pure: no network, no files. Used by release.ts and by
// the preview at /dev/newsletter/.
//
// The body is the inside of the email only. The frame (page colour, width, footer with the
// unsubscribe link) is the listmonk campaign template, campaign-template.html, which wraps it. Both
// are Go templates in listmonk, so "{{" never reaches them from the data (see esc()).
//
// Email clients drop most CSS: every style is inline, the layout is tables, the progress bar is two
// table cells (no image, so it shows with images off and loads nothing remote). Like the site, the
// bar's fill is never given as a number. Links to this site carry Matomo campaign parameters
// (mtm_*), so visits from an email are counted, cookieless, with the site's other visits; nothing
// identifies the reader, and there is no tracking pixel and no redirect.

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

export type Progress = {
  url: string;
  fill: number;
  forks: { name: string; layer: string; milestones: string[] }[];
  next: { label: string; when: string };
  target: { when: string };
};

export type Issue = {
  /** The issue's date, YYYY-MM-DD (UTC). */
  date: string;
  /** Newest first. */
  entries: Entry[];
  progress: Progress;
  /** https://pq.ethereum.org/updates/ */
  updatesUrl: string;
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
const SERIF = "Georgia, 'Times New Roman', serif";
const SANS = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif";
const MONO = "ui-monospace, SFMono-Regular, Menlo, Consolas, 'Liberation Mono', monospace";

/** HTML-escaped, with "{" as an entity so no "{{" can reach listmonk's template engine. */
export const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;').replace(/\{/g, '&#123;');
/** Plain text, with "{{" broken up for the same reason. */
const plain = (s: string) => s.replace(/\{\{/g, '{ {').replace(/\}\}/g, '} }');

/** 2026-11-19 -> 19 Nov 2026 */
export function fmtDate(iso: string) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
}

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

/** The entry the subject is named for: the newest announcement, or else the newest entry. */
const lead = (entries: Entry[]) => entries.find((e) => e.category === 'announcements') ?? entries[0];

export function subject(issue: Issue) {
  const n = issue.entries.length;
  const first = lead(issue.entries);
  // "PQAI #2: …" already names the mission; other titles get it in front.
  const name = /^PQAI\b/.test(first.title) ? first.title : `Mission PQAI: ${first.title}`;
  return n > 1 ? `${name} + ${n - 1} more` : name;
}

const count = (n: number) => (n === 1 ? '1 update' : `${n} updates`);

export function render(issue: Issue): Rendered {
  const { entries, progress: p, updatesUrl, date } = issue;
  if (!entries.length) throw new Error('render: an issue needs at least one entry');
  const site = updatesUrl;
  const oldest = entries[entries.length - 1].date;
  const intro = `${count(entries.length)} on post-quantum Ethereum since ${fmtDate(oldest)}.`;
  const preheader = `${intro} Next milestone: ${p.next.label}, ${p.next.when}.`;
  const allUrl = tagged(updatesUrl, site, date, 'all-updates');
  const planUrl = tagged(p.url, site, date, 'plan');
  const fill = Math.min(1, Math.max(0, p.fill));
  const pct = Math.round(fill * 100);
  const forks = p.forks.map((f) => `${f.name} (${f.layer})`).join(', ');

  const label = (t: string, color = C.quiet) =>
    `<p style="margin:0 0 12px;font-family:${MONO};font-size:11px;line-height:16px;letter-spacing:0.12em;text-transform:uppercase;color:${color};">${esc(t)}</p>`;
  const cell = (w: string, bg: string) =>
    `<td width="${w}" height="10" style="height:10px;background:${bg};font-size:0;line-height:0;">&nbsp;</td>`;
  const bar = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;"><tr>${[
    pct > 0 ? cell(`${pct}%`, C.accent) : '',
    pct < 100 ? cell(`${100 - pct}%`, C.track) : '',
  ].join('')}</tr></table>`;

  const entryHtml = (e: Entry) => `
          <tr><td style="padding:20px 0;border-top:1px solid ${C.line};">
            <p style="margin:0 0 6px;font-family:${MONO};font-size:11px;line-height:16px;letter-spacing:0.12em;text-transform:uppercase;color:${C.quiet};">${esc(fmtDate(e.date))} &middot; ${esc(e.kind)}</p>
            <p style="margin:0 0 8px;font-family:${SERIF};font-size:20px;line-height:26px;color:${C.ink};"><a href="${esc(tagged(e.url, site, date, e.id))}" style="color:${C.ink};text-decoration:underline;text-decoration-color:${C.line};">${esc(e.title)}</a></p>
            ${e.text ? `<p style="margin:0;font-family:${SANS};font-size:15px;line-height:23px;color:${C.quiet};">${esc(e.text)}</p>` : ''}
          </td></tr>`;

  const html = `<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;font-size:1px;line-height:1px;color:#ffffff;">${esc(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">
  <tr><td style="padding:0 0 28px;">
    ${label(`Mission PQAI · ${fmtDate(date)}`, C.accent)}
    <h1 style="margin:0 0 12px;font-family:${SERIF};font-size:30px;line-height:36px;font-weight:normal;color:${C.ink};">What changed</h1>
    <p style="margin:0;font-family:${SANS};font-size:16px;line-height:24px;color:${C.quiet};">${esc(intro)}</p>
  </td></tr>
  <tr><td style="padding:24px;border:1px solid ${C.line};">
    ${label('Where the plan stands')}
    ${bar}
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;margin-top:16px;"><tr>
      <td valign="top" style="padding:0 12px 0 0;font-family:${SANS};font-size:14px;line-height:21px;color:${C.quiet};">Next milestone<br /><span style="font-family:${SERIF};font-size:18px;line-height:24px;color:${C.ink};">${esc(p.next.label)}, ${esc(p.next.when)}</span></td>
      <td valign="top" align="right" style="padding:0;font-family:${SANS};font-size:14px;line-height:21px;color:${C.quiet};">Target<br /><span style="font-family:${SERIF};font-size:18px;line-height:24px;color:${C.ink};white-space:nowrap;">${esc(p.target.when)}</span></td>
    </tr></table>
    <p style="margin:16px 0 0;font-family:${SANS};font-size:14px;line-height:21px;color:${C.quiet};">Forks to come, in order: ${esc(forks)}. None has a date yet. <a href="${esc(planUrl)}" style="color:${C.accent};">See the plan</a></p>
  </td></tr>
  <tr><td style="padding:28px 0 0;">
    ${label('Updates')}
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">${entries.map(entryHtml).join('')}
    </table>
  </td></tr>
  <tr><td style="padding:12px 0 8px;">
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;"><tr>
      <td style="background:${C.accent};"><a href="${esc(allUrl)}" style="display:inline-block;padding:12px 20px;font-family:${MONO};font-size:12px;line-height:16px;font-weight:bold;letter-spacing:0.12em;text-transform:uppercase;color:${C.onAccent};text-decoration:none;">See all updates</a></td>
    </tr></table>
  </td></tr>
</table>`;

  const rule = '-'.repeat(48);
  const text = [
    `MISSION PQAI, ${fmtDate(date).toUpperCase()}`,
    '',
    plain(intro),
    '',
    'WHERE THE PLAN STANDS',
    `Next milestone: ${plain(p.next.label)}, ${plain(p.next.when)}`,
    `Target: ${plain(p.target.when)}`,
    `Forks to come, in order: ${plain(forks)}. None has a date yet.`,
    `See the plan: ${planUrl}`,
    '',
    'UPDATES',
    ...entries.flatMap((e) => [
      rule,
      `${fmtDate(e.date)} · ${e.kind}`,
      plain(e.title),
      ...(e.text ? [plain(e.text)] : []),
      tagged(e.url, site, date, e.id),
    ]),
    rule,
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
