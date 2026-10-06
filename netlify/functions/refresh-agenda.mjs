// POST /api/refresh-agenda: used by the "Refresh agenda" button on /cambridge.
// Rebuilds the site through the Netlify build hook, but only when the Google Sheet differs from the
// agenda the live site was built from, so pressing the button repeatedly can't cause extra builds.
// Needs the NETLIFY_BUILD_HOOK environment variable (Functions scope) in the Netlify site settings.
import { createHash } from 'node:crypto';

const SHEET_CSV = 'https://docs.google.com/spreadsheets/d/1d3hOLvXxjUyHTgPSt5tY1y9tFKhYAuYxw4yqqk5W9YE/export?format=csv&gid=2072670673';
const COOLDOWN_MS = 3 * 60 * 1000;

// Best effort: remembers the last triggered sheet version while this function instance is warm,
// so several people pressing the button during the same rebuild only start one build.
let lastTrigger = { hash: '', at: 0 };

const json = (status, body) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

export default async (req, context) => {
  if (req.method !== 'POST') return json(405, { status: 'error', message: 'Use POST.' });

  if (context?.deploy?.context && context.deploy.context !== 'production') {
    return json(200, { status: 'preview', message: 'Refreshing only works on pq.ethereum.org, not on previews.' });
  }
  const hook = process.env.NETLIFY_BUILD_HOOK;
  if (!hook) return json(503, { status: 'not-configured', message: 'Refreshing is not set up yet.' });

  try {
    const siteUrl = context?.site?.url || new URL(req.url).origin;
    const [sheet, live] = await Promise.all([
      fetch(SHEET_CSV, { signal: AbortSignal.timeout(10_000) }).then((r) => {
        if (!r.ok) throw new Error(`sheet HTTP ${r.status}`);
        return r.text();
      }),
      fetch(`${siteUrl}/agenda-source.json`, { signal: AbortSignal.timeout(10_000) })
        .then((r) => (r.ok ? r.json() : {}))
        .catch(() => ({})),
    ]);
    const hash = createHash('sha256').update(sheet).digest('hex');

    if (hash === live.sheetHash) return json(200, { status: 'up-to-date', message: 'The agenda is already up to date.' });
    if (lastTrigger.hash === hash && Date.now() - lastTrigger.at < COOLDOWN_MS) {
      return json(202, { status: 'already-triggered', message: 'An update is already on its way.' });
    }

    const res = await fetch(`${hook}?trigger_title=${encodeURIComponent('Refresh agenda button on /cambridge')}`, {
      method: 'POST',
      body: '{}',
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) throw new Error(`build hook HTTP ${res.status}`);
    lastTrigger = { hash, at: Date.now() };
    return json(202, { status: 'triggered', message: 'Updating the agenda. This takes about a minute.' });
  } catch (e) {
    console.error('[refresh-agenda]', e);
    return json(502, { status: 'error', message: "Couldn't refresh the agenda. Please try again." });
  }
};

export const config = { path: '/api/refresh-agenda' };
