// Builds the next update email and hands it to listmonk. Run by .github/workflows/newsletter.yml once
// a week; it makes at most one issue every NEWSLETTER_EVERY_DAYS (7), and only when there is something
// new. By default an issue is left as a draft for someone to review and send (draft.ts); with
// NEWSLETTER_AUTO_SEND=true it is scheduled and sent with no one approving it.
//
//   node scripts/newsletter/release.ts [--dry-run] [--force] [--from <url|dir>] [--out <dir>] [--today YYYY-MM-DD]
//
// --dry-run  build the issue and write it to --out (default newsletter-out/); change nothing in
//            listmonk. Without listmonk credentials it treats every entry as unsent.
// --force    ignore the 7-day spacing (the entries already sent are still left out).
// --from     where to read /api/updates.json and /api/progress.json: the live site (default
//            SITE_URL, else https://pq.ethereum.org) or a local build (dist).
//
// What it does, in order:
// 1. Reads the entries and the progress from the site, as deployed, so an email never carries an
//    entry that is not on the site.
// 2. Reads the earlier issues from listmonk (campaigns tagged pqai-updates). Stops if the last one was
//    made less than 6 days ago, unless it was cancelled (a day's slack, so a run that starts late one
//    week and on time the next still goes out), and while an earlier issue is still a draft waiting
//    for review. An entry linked from an issue that was sent, is sending or is scheduled is never sent
//    again.
// 3. Picks the entries that have taken place, are not in an earlier issue and are at most
//    NEWSLETTER_LOOKBACK_DAYS (21) old. Stops if there are none.
// 3b. With the INFERENCE_* settings, rewrites the entries in plain language (plain.ts) and writes what
//    it changed to plain.json beside the issue (attached to the run).
// 4. Checks the campaign template has no tracking (no TrackView, no TrackLink) and has an unsubscribe
//    link. Stops if not.
// 5. Creates the campaign, publishes it to listmonk's public archive and sends a test copy to
//    NEWSLETTER_REVIEWERS. Then, by default, stops: the issue stays a draft until someone reads the
//    test copy and sends it (or deletes it; the next weekly run makes it again), with draft.ts or in
//    listmonk. With NEWSLETTER_AUTO_SEND=true it is instead scheduled NEWSLETTER_HOLD_HOURS (12) from
//    now, and goes out unless someone unschedules or deletes it; with a hold of 0, straight away.
// Every build or dry run with listmonk credentials also writes the list's subscriber counts to its summary (a
// weekly record in the Actions history). Exact counts need subscribers:get; without it they are the
// list's own counts, which listmonk caches and can be days old. With MATOMO_TOKEN it also writes who
// clicked through from the last issue sent (clicks.ts): readers, clicks and the entries they read.
//
// Settings (environment):
//   LISTMONK_URL             https://listmonk.ethereum.org
//   LISTMONK_API_USER        the API user's name                      (secret in CI)
//   LISTMONK_API_TOKEN       its token                                (secret in CI)
//   NEWSLETTER_LIST_ID       the list's numeric id
//   NEWSLETTER_TEMPLATE_ID   the id of campaign-template.html once installed in listmonk
//   NEWSLETTER_FROM          optional: "Name <address>"; listmonk's default otherwise
//   NEWSLETTER_REVIEWERS     optional: comma-separated addresses for the test copy (must be listmonk subscribers; secret in CI)
//   NEWSLETTER_AUTO_SEND     false: leave each issue as a draft to be reviewed and started by hand
//   NEWSLETTER_HOLD_HOURS    12 (only with NEWSLETTER_AUTO_SEND=true)
//   NEWSLETTER_EVERY_DAYS    7
//   NEWSLETTER_LOOKBACK_DAYS 21
//   NEWSLETTER_FEATURED      6: entries shown in full; the rest are listed by title, linked
//   MATOMO_TOKEN             optional: a Matomo token with view access to the site, for the click
//                            report (secret in CI); MATOMO_URL and MATOMO_SITE_ID as in clicks.ts
//   INFERENCE_URL, INFERENCE_API_KEY, INFERENCE_CHAT_MODEL, INFERENCE_FALLBACK_MODEL
//                            optional: the plain-language pass (see plain.ts); off unless the first three are set
import { mkdir, readFile, writeFile, appendFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { render, pick, idsIn, preview, type Entry, type Progress, type Issue } from './render.ts';
import { Listmonk, TAG, type Campaign } from './listmonk.ts';
import { plainLanguage, type Inference, type Term } from './plain.ts';
import { clickReport, matomoEnv } from './clicks.ts';

/** listmonk's tracking tags: {{ TrackView }} (the pixel), {{ TrackLink "…" }} and the url@TrackLink shorthand. */
const TRACKING = /\{\{-?\s*Track(View|Link)\b|@TrackLink\b/;
const HERE = fileURLToPath(new URL('.', import.meta.url));

const { values: args } = parseArgs({
  options: {
    'dry-run': { type: 'boolean', default: false },
    force: { type: 'boolean', default: false },
    from: { type: 'string' },
    out: { type: 'string', default: 'newsletter-out' },
    today: { type: 'string' },
  },
});

const env = process.env;
const num = (name: string, fallback?: number) => {
  const v = env[name]?.trim();
  if (!v) {
    if (fallback === undefined) throw new Error(`${name} is not set`);
    return fallback;
  }
  const n = Number(v);
  if (!Number.isFinite(n) || n < 0) throw new Error(`${name} must be a number (got "${v}")`);
  return n;
};
const log = (s: string) => console.log(`[newsletter] ${s}`);
/** The list's subscriber counts and the last issue's clicks, added to the summary once read. */
const notes: string[] = [];
/** A line in the run's summary on GitHub, where there is one. */
const summary = async (lines: string[]) => {
  const all = notes.length ? [...lines, ...notes.flatMap((n) => ['', n])] : lines;
  if (env.GITHUB_STEP_SUMMARY) await appendFile(env.GITHUB_STEP_SUMMARY, `${all.join('\n')}\n`);
};
const stop = async (why: string) => {
  log(why);
  await summary([`**No issue:** ${why}`]);
};

async function readJson<T>(from: string, path: string): Promise<T> {
  if (/^https?:\/\//.test(from)) {
    const url = new URL(path, from);
    const res = await fetch(url, { signal: AbortSignal.timeout(30_000), headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
    return (await res.json()) as T;
  }
  return JSON.parse(await readFile(join(resolve(from), path), 'utf8')) as T;
}

/** The plain-language pass's settings, or undefined when it is off. */
function inference(): Inference | undefined {
  const url = env.INFERENCE_URL?.trim();
  const key = env.INFERENCE_API_KEY?.trim();
  const models = [env.INFERENCE_CHAT_MODEL, env.INFERENCE_FALLBACK_MODEL].map((m) => m?.trim()).filter((m): m is string => !!m);
  if (url && key && models.length) return { url, key, models };
  if (url || key || models.length) log('plain-language pass off: INFERENCE_URL, INFERENCE_API_KEY and INFERENCE_CHAT_MODEL are all needed');
  return undefined;
}

/** "Subscribers: 49 confirmed, 7 waiting to confirm, 0 unsubscribed", or undefined if listmonk can't say. */
async function subscribers(lm: Listmonk, listId: number): Promise<string | undefined> {
  const label = { confirmed: 'confirmed', unconfirmed: 'waiting to confirm', unsubscribed: 'unsubscribed' } as const;
  try {
    const keys = Object.keys(label) as (keyof typeof label)[];
    const n = await Promise.all(keys.map((k) => lm.count(listId, k)));
    return `Subscribers: ${keys.map((k, i) => `${n[i]} ${label[k]}`).join(', ')}`;
  } catch (err) {
    // Usually no subscribers:get: the list's own counts, which listmonk caches.
    log(`exact subscriber counts not read (${(err as Error).message}); using the list's cached counts`);
    const list = await lm.list(listId).catch(() => undefined);
    const st = list?.subscriber_statuses;
    if (!st) return undefined;
    return `Subscribers (listmonk's cached count, can be days old): ${Object.entries(st).map(([k, v]) => `${v} ${label[k as keyof typeof label] ?? k}`).join(', ')}`;
  }
}

async function main() {
  const dry = args['dry-run'];
  const today = args.today ?? new Date().toISOString().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(today)) throw new Error('--today must be YYYY-MM-DD');
  const from = args.from ?? env.SITE_URL ?? 'https://pq.ethereum.org';
  const everyDays = num('NEWSLETTER_EVERY_DAYS', 7);
  const lookbackDays = num('NEWSLETTER_LOOKBACK_DAYS', 21);
  const holdHours = num('NEWSLETTER_HOLD_HOURS', 12);
  const autoSend = env.NEWSLETTER_AUTO_SEND?.trim() === 'true';

  const user = env.LISTMONK_API_USER?.trim();
  const token = env.LISTMONK_API_TOKEN?.trim();
  const lm = user && token ? new Listmonk(env.LISTMONK_URL || 'https://listmonk.ethereum.org', user, token) : undefined;
  if (!lm && !dry) throw new Error('LISTMONK_API_USER and LISTMONK_API_TOKEN are needed (or use --dry-run)');
  // The counts first, so even a run that fails on the site's data records them.
  if (lm && env.NEWSLETTER_LIST_ID?.trim()) {
    const counted = await subscribers(lm, num('NEWSLETTER_LIST_ID'));
    if (counted) {
      log(counted);
      notes.push(counted);
    }
  }

  // 1. The site's data, as deployed.
  const updates = await readJson<{ url: string; entries: Entry[] }>(from, 'api/updates.json');
  const progress = await readJson<Progress>(from, 'api/progress.json');
  log(`read ${updates.entries.length} entries from ${from}`);

  // 2. Earlier issues.
  const past: Campaign[] = lm ? await lm.campaigns(TAG) : [];
  const live = past.filter((c) => c.status !== 'cancelled');
  const sent = new Set(live.filter((c) => ['scheduled', 'running', 'paused', 'finished'].includes(c.status)).flatMap((c) => idsIn(c.body ?? '')));
  log(`${past.length} earlier issue(s); ${sent.size} entries already sent`);

  // Who clicked through from the last issue that went out. Never stops the run.
  const matomo = matomoEnv();
  const lastSent = live.find((c) => ['running', 'paused', 'finished'].includes(c.status))?.name.match(/\d{4}-\d{2}-\d{2}$/)?.[0];
  if (matomo && lastSent) {
    const titles = new Map(updates.entries.map((e) => [e.id, e.title]));
    try {
      const clicks = await clickReport(lastSent, today, matomo.token, { titles, base: matomo.base, siteId: matomo.siteId });
      log(clicks.split('\n\n')[0]);
      notes.push(clicks);
    } catch (err) {
      log(`click report not read: ${(err as Error).message}`);
    }
  }

  // A draft is an issue no one has reviewed yet: making another would pile up unsent copies of the
  // same entries. --force does not skip this; delete or start the draft first.
  const waiting = live.find((c) => c.status === 'draft');
  if (waiting) return stop(`"${waiting.name}" (campaign ${waiting.id}) is still a draft waiting for review: send or delete it (run "Update email" with "send the draft" or "delete the issue").`);

  const last = live[0];
  if (last && !args.force) {
    const now = args.today ? Date.parse(`${today}T12:00:00Z`) : Date.now();
    const days = (now - Date.parse(last.created_at)) / 86_400_000;
    if (days < everyDays - 1) return stop(`the last issue ("${last.name}", ${last.status}) was made ${days.toFixed(1)} days ago; the next is due after ${everyDays - 1}.`);
  }

  // 3. What is new.
  let entries = pick(updates.entries, { today, sent, lookbackDays });
  if (!entries.length) return stop(`nothing new on /updates/ since the last issue (looked back ${lookbackDays} days).`);
  const out = resolve(args.out);
  await mkdir(out, { recursive: true });

  // 3b. Plain language.
  const inf = inference();
  const plainLines: string[] = [];
  if (inf) {
    const glossary = (JSON.parse(await readFile(join(HERE, '../../src/content/pqai/glossary.json'), 'utf8')) as Term[]).map(({ term, text }) => ({ term, text }));
    const p = await plainLanguage(entries, glossary, inf);
    entries = p.entries;
    await writeFile(join(out, 'plain.json'), `${JSON.stringify({ model: p.model, error: p.error, entries: p.report }, null, 2)}\n`);
    const kept = p.report.filter((x) => x.status === 'kept');
    const head = p.error
      ? `not used: ${p.error}`
      : `${p.model}: ${p.report.length - kept.length} of ${p.report.length} entries rewritten`;
    log(`plain language ${head}`);
    plainLines.push('', `Plain language ${head}`, ...(p.error ? [] : kept.map((x) => `- kept the site's wording for ${x.id}: ${x.reason}`)));
  }

  // The edition: the issues that went out (or are on their way) before this one, plus one.
  const edition = live.filter((c) => ['scheduled', 'running', 'paused', 'finished'].includes(c.status)).length + 1;
  const issue: Issue = { date: today, entries, progress, updatesUrl: updates.url, edition, featured: num('NEWSLETTER_FEATURED', 6) };
  const r = render(issue);
  const template = await readFile(join(HERE, 'campaign-template.html'), 'utf8');
  await writeFile(join(out, 'body.html'), r.html);
  await writeFile(join(out, 'body.txt'), r.text);
  await writeFile(join(out, 'preview.html'), preview(template, r));
  log(`"${r.subject}": ${entries.length} entries (${entries.map((e) => e.id).join(', ')}); written to ${out}`);

  if (dry) {
    await summary([`**Dry run:** ${r.subject}`, '', ...entries.map((e) => `- ${e.date} ${e.title}`), ...plainLines]);
    return;
  }

  // 4. The template: no tracking, and an unsubscribe link.
  const templateId = num('NEWSLETTER_TEMPLATE_ID');
  const listId = num('NEWSLETTER_LIST_ID');
  const tpl = await lm!.template(templateId);
  if (TRACKING.test(tpl.body)) throw new Error(`template ${templateId} ("${tpl.name}") tracks readers (TrackView or TrackLink); use campaign-template.html`);
  if (!/UnsubscribeURL/.test(tpl.body)) throw new Error(`template ${templateId} ("${tpl.name}") has no unsubscribe link`);
  if (TRACKING.test(r.html + r.text)) throw new Error('the issue body contains a tracking tag');

  // 5. Create, archive, test, then leave as a draft or schedule.
  const sendAt = new Date(Date.now() + holdHours * 3_600_000);
  sendAt.setUTCSeconds(0, 0);
  const campaign: Record<string, unknown> = {
    name: `Post-quantum and AI-era Ethereum update, ${today}`,
    subject: r.subject,
    lists: [listId],
    type: 'regular',
    content_type: 'html',
    messenger: 'email',
    body: r.html,
    altbody: `${r.text}\n\nUnsubscribe: {{ UnsubscribeURL }}\n`,
    template_id: templateId,
    tags: [TAG],
    ...(env.NEWSLETTER_FROM?.trim() ? { from_email: env.NEWSLETTER_FROM.trim() } : {}),
    ...(autoSend && holdHours > 0 ? { send_at: sendAt.toISOString().replace(/\.\d{3}Z$/, 'Z') } : {}),
  };
  const created = await lm!.createCampaign(campaign);
  const admin = `${lm!.base}/admin/campaigns/${created.id}`;
  log(`created campaign ${created.id}: ${admin}`);
  await lm!.archive(created.id, { archive: true, archive_template_id: templateId, archive_meta: {}, archive_slug: `pqai-updates-${today}` });

  const reviewers = (env.NEWSLETTER_REVIEWERS ?? '').split(',').map((s) => s.trim()).filter(Boolean);
  if (reviewers.length) {
    try {
      await lm!.test(created.id, campaign, reviewers);
      log(`test copy sent to ${reviewers.length} reviewer(s)`);
    } catch (err) {
      // A failed test copy does not hold the issue back; the run's summary says so.
      log(`test copy not sent: ${(err as Error).message}`);
    }
  }

  if (autoSend) await lm!.status(created.id, holdHours > 0 ? 'scheduled' : 'running');
  const when = !autoSend
    ? `draft, waiting for review: read the test copy, then run "Update email" with "send the draft" (or "delete the issue") and campaign ${created.id}`
    : holdHours > 0
      ? `scheduled for ${sendAt.toISOString().slice(0, 16).replace('T', ' ')} UTC: to stop it, run "Update email" with "stop the scheduled issue" and campaign ${created.id}`
      : 'sending now';
  log(when);
  await summary([
    `**${r.subject}**: ${when}`,
    '',
    `Campaign: ${admin}`,
    '',
    ...entries.map((e) => `- ${e.date} ${e.title}`),
    ...plainLines,
  ]);
}

main().catch(async (err) => {
  console.error(`[newsletter] ${(err as Error).message}`);
  await summary([`**Failed:** ${(err as Error).message}`]);
  process.exit(1);
});
