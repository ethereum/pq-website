// Server-side Matomo tracking, for what the page's snippet can't see:
// - page fetches by AI assistants acting for a user (netlify/lib/matomo-ai.ts). Off unless
//   MATOMO_AI_TRACKER_ENABLED is "true" for the deploy context (set it in Netlify for production only).
// - clicks from the update email (netlify/lib/matomo-email.ts), which tracker blockers would hide.
//   Always on, and only on pq.ethereum.org, so previews send nothing.
// MATOMO_URL and MATOMO_SITE_ID override the defaults.
// Declared in netlify.toml so it runs before the Markdown function and sees the page's own address.
// Fails open: the response is never held up or changed, and a tracking error is only logged.
import { buildHit, hitUrl, DEFAULTS, type Hit } from '../lib/matomo-ai.ts';
import { buildEmailHit, CAMPAIGN } from '../lib/matomo-email.ts';

declare const Netlify: { env: { get: (name: string) => string | undefined } };
type Context = { next: () => Promise<Response>; waitUntil: (p: Promise<unknown>) => void };

export default async (request: Request, context: Context) => {
  const ai = Netlify.env.get('MATOMO_AI_TRACKER_ENABLED') === 'true';
  // A cheap look before waiting on the response: most requests are neither.
  if (!ai && !request.url.includes(`mtm_campaign=${CAMPAIGN}`)) return;
  const start = Date.now();
  const response = await context.next();
  const siteId = Number.parseInt(Netlify.env.get('MATOMO_SITE_ID') ?? '', 10) || DEFAULTS.siteId;
  const hits = [ai ? buildHit(request, response, Date.now() - start, siteId, new Date(start)) : null, buildEmailHit(request, response, siteId, new Date(start))];
  for (const hit of hits.filter((h): h is Hit => h !== null)) {
    context.waitUntil(
      fetch(hitUrl(Netlify.env.get('MATOMO_URL') || DEFAULTS.url, hit), { signal: AbortSignal.timeout(DEFAULTS.timeoutMs) })
        .then((r) => { if (!r.ok) console.warn('Matomo tracker: HTTP', r.status); })
        .catch((err) => console.warn('Matomo tracker:', err instanceof Error ? err.message : err)),
    );
  }
  return response;
};

export const config = { onError: 'bypass' };
