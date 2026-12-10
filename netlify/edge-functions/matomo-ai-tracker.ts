// Records page fetches by AI assistants acting for a user in Matomo (netlify/lib/matomo-ai.ts).
// Off unless MATOMO_AI_TRACKER_ENABLED is "true" for the deploy context (set it in Netlify for
// production only, so previews send nothing). MATOMO_URL and MATOMO_SITE_ID override the defaults.
// Declared in netlify.toml so it runs before the Markdown function and sees the page's own address.
// Fails open: the response is never held up or changed, and a tracking error is only logged.
import { buildHit, hitUrl, DEFAULTS } from '../lib/matomo-ai.ts';

declare const Netlify: { env: { get: (name: string) => string | undefined } };
type Context = { next: () => Promise<Response>; waitUntil: (p: Promise<unknown>) => void };

export default async (request: Request, context: Context) => {
  if (Netlify.env.get('MATOMO_AI_TRACKER_ENABLED') !== 'true') return;
  const start = Date.now();
  const response = await context.next();
  const siteId = Number.parseInt(Netlify.env.get('MATOMO_SITE_ID') ?? '', 10) || DEFAULTS.siteId;
  const hit = buildHit(request, response, Date.now() - start, siteId, new Date(start));
  if (hit) {
    context.waitUntil(
      fetch(hitUrl(Netlify.env.get('MATOMO_URL') || DEFAULTS.url, hit), { signal: AbortSignal.timeout(DEFAULTS.timeoutMs) })
        .then((r) => { if (!r.ok) console.warn('Matomo AI tracker: HTTP', r.status); })
        .catch((err) => console.warn('Matomo AI tracker:', err instanceof Error ? err.message : err)),
    );
  }
  return response;
};

export const config = { onError: 'bypass' };
