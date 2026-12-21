// Server-side Matomo tracking, for what the page's snippet can't see:
// - page fetches by AI assistants acting for a user (netlify/lib/matomo-ai.ts). Off unless
//   MATOMO_AI_TRACKER_ENABLED is "true" for the deploy context (set it in Netlify for production only).
// - clicks from the update email (netlify/lib/matomo-email.ts), which tracker blockers would hide.
//   Always on, and only on pq.ethereum.org, so previews send nothing. Matomo only records them with
//   MATOMO_API_TOKEN (secret; a token with write access to the site): see matomo-email.ts.
// MATOMO_URL and MATOMO_SITE_ID override the defaults.
// Declared in netlify.toml so it runs before the Markdown function and sees the page's own address.
// Fails open: the response is never held up or changed, and a tracking error is only logged.
import { buildHit, hitUrl, DEFAULTS } from '../lib/matomo-ai.ts';
import { buildEmailHit, hitRequest, issueOf, readerId, signals, skipReason, CAMPAIGN } from '../lib/matomo-email.ts';

declare const Netlify: { env: { get: (name: string) => string | undefined } };
type Context = { next: () => Promise<Response>; waitUntil: (p: Promise<unknown>) => void; ip?: string };

export default async (request: Request, context: Context) => {
  const ai = Netlify.env.get('MATOMO_AI_TRACKER_ENABLED') === 'true';
  // A cheap look before waiting on the response: most requests are neither.
  if (!ai && !request.url.includes(`mtm_campaign=${CAMPAIGN}`)) return;
  const start = Date.now();
  const response = await context.next();
  const siteId = Number.parseInt(Netlify.env.get('MATOMO_SITE_ID') ?? '', 10) || DEFAULTS.siteId;
  const base = Netlify.env.get('MATOMO_URL') || DEFAULTS.url;
  const token = Netlify.env.get('MATOMO_API_TOKEN')?.trim() || undefined;
  const send = (url: string, init: RequestInit) =>
    context.waitUntil(
      fetch(url, { ...init, signal: AbortSignal.timeout(DEFAULTS.timeoutMs) })
        .then((r) => { if (!r.ok) console.warn('Matomo tracker: HTTP', r.status); })
        .catch((err) => console.warn('Matomo tracker:', err instanceof Error ? err.message : err)),
    );
  const aiHit = ai ? buildHit(request, response, Date.now() - start, siteId, new Date(start)) : null;
  if (aiHit) send(hitUrl(base, aiHit), {});
  // The reader's IP only goes with an authenticated hit: Matomo ignores `cip` without a token. The
  // domain is proxied by Cloudflare, so the reader is in CF-Connecting-IP; Netlify's own is Cloudflare's.
  const ip = token ? request.headers.get('cf-connecting-ip')?.trim() || context.ip : undefined;
  if (!request.url.includes(`mtm_campaign=${CAMPAIGN}`)) return response;
  // One visitor id per reader and issue (see matomo-email.ts); none without a token and an address.
  const reader = token && ip && !skipReason(request, response)
    ? await readerId(token, issueOf(new URL(request.url)), ip, request.headers.get('user-agent') ?? '').catch(() => undefined)
    : undefined;
  const emailHit = buildEmailHit(request, response, siteId, new Date(start), { ip, reader });
  // A click from the email: say what happened, in a header and in the function's log (no personal
  // data: the reader id's first characters, to see one reader's clicks together, and the headers).
  const outcome = emailHit
    ? `sent; auth=${token ? 'yes' : 'no'}; ip=${ip ? 'yes' : 'no'}; reader=${reader ? reader.slice(0, 6) : 'none'}; ${signals(request)}`
    : `skipped; ${skipReason(request, response)}; ${signals(request)}`;
  if (emailHit) {
    const r = hitRequest(base, emailHit, token);
    context.waitUntil(
      fetch(r.url, { ...r.init, signal: AbortSignal.timeout(DEFAULTS.timeoutMs) })
        .then((res) => console.log(`email click: ${outcome}; Matomo HTTP ${res.status}`))
        .catch((err) => console.warn(`email click: ${outcome}; Matomo error:`, err instanceof Error ? err.message : err)),
    );
  } else {
    console.log(`email click: ${outcome}`);
  }
  const out = new Response(response.body, response);
  out.headers.set('x-pq-email-click', outcome);
  return out;
};

export const config = { onError: 'bypass' };
