// Rebuilds the site when dated guidance has ended (`until` in src/content/pqai/personas.json), then checks
// that the live site shows it. Run by .github/workflows/dated-guidance.yml.
//
//   RUN_ON      the days (UTC, with the year) a scheduled run may act on; on any other it stops at once,
//               as cron has no year. A run started by hand always asks for a build.
//   BUILD_HOOK  the Netlify build hook. Whoever has it can start builds: it is never printed.
//
// Done means: the live site was built after the request (`built_at` in /api/events.json), and the ended
// guidance is gone from /updates.md and replaced or gone on /for-you.md. Anything else exits 1.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

/** What the live pages still get wrong on `today`: empty when every ended entry is gone or replaced. */
export function stale(personas, today, { updates, forYou }) {
  const out = [];
  for (const p of personas.filter((x) => x.until && x.until < today)) {
    if (updates.includes(`/for-you/#${p.id})`)) out.push(`/updates/ still links ${p.id}`);
    if (forYou.includes(`### ${p.name}\n`)) out.push(`/for-you/ still shows "${p.name}"`);
    if (p.after && !forYou.includes(`### ${p.after.name}\n`)) out.push(`/for-you/ does not show "${p.after.name}"`);
  }
  return out;
}

/** What to do: `skip` (not a day to run), `none` (scheduled, and the live site is right already) or `build`. */
export const plan = ({ event, today, runOn, problems }) =>
  event !== 'schedule' ? 'build' : !runOn.includes(today) ? 'skip' : problems.length ? 'build' : 'none';

async function main({ SITE = 'https://pq.ethereum.org', EVENT = 'workflow_dispatch', RUN_ON = '', BUILD_HOOK = '', WAIT_MINUTES = '20', POLL_SECONDS = '30' }) {
  const today = new Date().toISOString().slice(0, 10);
  const runOn = RUN_ON.split(/[\s,]+/).filter(Boolean);
  if (EVENT === 'schedule' && !runOn.includes(today)) return console.log(`::notice::${today} is not one of ${runOn.join(', ')}: nothing done.`);
  // Checked before anything else, so that a missing secret shows on every run, not only when a build is due.
  if (!BUILD_HOOK) throw new Error('the secret NETLIFY_BUILD_HOOK is not set: no build was asked for. Setup: docs/dated-guidance.md');

  const personas = JSON.parse(readFileSync(new URL('../src/content/pqai/personas.json', import.meta.url), 'utf8'));
  const get = async (path) => {
    const res = await fetch(SITE + path, { headers: { 'cache-control': 'no-cache' }, signal: AbortSignal.timeout(20_000) });
    if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`);
    return res.text();
  };
  const look = async () => {
    const [updates, forYou, events] = await Promise.all([get('/updates.md'), get('/for-you.md'), get('/api/events.json')]);
    return { problems: stale(personas, today, { updates, forYou }), builtAt: JSON.parse(events).built_at };
  };

  // A site that cannot be read is taken as out of date: a build does no harm.
  const before = await look().catch((e) => ({ problems: [e.message], builtAt: 'unknown' }));
  console.log(`Live build: ${before.builtAt}. ${before.problems.join('; ') || 'No ended guidance is showing.'}`);
  if (plan({ event: EVENT, today, runOn, problems: before.problems }) === 'none') return console.log('::notice::The live site is up to date: no build was needed.');

  const asked = Date.now();
  // Only the status is reported: an error from fetch could carry the hook's address.
  const res = await fetch(BUILD_HOOK, { method: 'POST', body: '{}', signal: AbortSignal.timeout(20_000) }).catch(() => null);
  if (!res?.ok) throw new Error(`Netlify did not accept the build hook (${res ? `HTTP ${res.status}` : 'no answer'})`);
  console.log('Netlify accepted the build. Waiting for it to go live.');

  let last = 'the site was not read yet';
  while (Date.now() - asked < Number(WAIT_MINUTES) * 60_000) {
    await new Promise((r) => setTimeout(r, Number(POLL_SECONDS) * 1000));
    const now = await look().catch((e) => ({ problems: [e.message] }));
    const fresh = Date.parse(now.builtAt) >= asked;
    if (fresh && !now.problems.length) return console.log(`::notice::Live: built ${now.builtAt}, and no ended guidance is showing.`);
    last = [fresh ? '' : `live build is ${now.builtAt ?? 'unknown'}`, ...now.problems].filter(Boolean).join('; ');
  }
  throw new Error(`the new build was not live after ${WAIT_MINUTES} minutes (${last}). Check the deploy in Netlify`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  main(process.env).catch((e) => { console.log(`::error::${e.message}`); process.exitCode = 1; });
}
