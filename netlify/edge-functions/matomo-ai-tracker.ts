// Server-side Matomo tracking, for what the page's snippet can't see:
// - page fetches by AI assistants acting for a user (netlify/lib/matomo-ai.ts). Off unless
//   MATOMO_AI_TRACKER_ENABLED is "true" for the deploy context (set it in Netlify for production only).
// - clicks from the update email (netlify/lib/matomo-email.ts), which tracker blockers would hide.
//   Always on, and only on pq.ethereum.org, so previews send nothing. Matomo only records them with
//   MATOMO_API_TOKEN (secret; a token with write access to the site); EMAIL_READER_KEY (secret; a
//   random value of its own) groups one reader's clicks on an issue: see matomo-email.ts.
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
  // A click from the email: sent after the response, with a visitor id per reader and issue when
  // EMAIL_READER_KEY is set (see matomo-email.ts). The log line says what happened.
  const skip = skipReason(request, response);
  const seen = signals(request);
  if (skip) {
    console.log(`email click: skipped; ${skip}; ${seen}`);
  } else {
    const key = Netlify.env.get('EMAIL_READER_KEY')?.trim();
    context.waitUntil((async () => {
      const ua = request.headers.get('user-agent') ?? '';
      const reader = key && ip ? await readerId(key, issueOf(new URL(request.url)), ip, ua).catch(() => undefined) : undefined;
      const hit = buildEmailHit(request, response, siteId, new Date(start), { ip, reader });
      if (!hit) return;
      const outcome = `sent; auth=${token ? 'yes' : 'no'}; ip=${ip ? 'yes' : 'no'}; reader=${reader ? reader.slice(0, 6) : 'none'}; ${seen}`;
      const r = hitRequest(base, hit, token);
      try {
        const res = await fetch(r.url, { ...r.init, signal: AbortSignal.timeout(DEFAULTS.timeoutMs) });
        console.log(`email click: ${outcome}; Matomo HTTP ${res.status}`);
      } catch (err) {
        console.warn(`email click: ${outcome}; Matomo error:`, err instanceof Error ? err.message : err);
      }
    })());
  }
  const out = new Response(response.body, response);
  // Only the outcome: the details (and the reader id) stay in the log.
  out.headers.set('x-pq-email-click', skip ? `skipped; ${skip}` : 'sent');
  return out;
};

export const config = { onError: 'bypass' };
