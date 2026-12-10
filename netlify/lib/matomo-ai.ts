// Server-side Matomo tracking for AI assistants that fetch pages for a user (ChatGPT-User, Claude-User,
// Perplexity-User...). They run no JavaScript, so the page's Matomo snippet never sees them; this
// records each fetch through the Matomo Measurement Protocol, where Matomo files it under AI Chatbots.
// Used by netlify/edge-functions/matomo-ai-tracker.ts; kept here so it can be tested with node --test.
//
// Adapted from ethereum.org's port (ethereum/ethereum-org-website, netlify/edge-functions/
// matomo-ai-tracker, MIT) of Matomo's Cloudflare worker (matomo-org/tracker-cloudflare,
// BSD-3-Clause, Copyright (c) 2026, Matomo Open Source Analytics; licence in
// LICENSE-matomo-tracker-cloudflare.txt). Configuration is reduced to what this site needs.

/** User agents that fetch on a person's behalf (not crawlers that index or train). */
export const AI_USER_AGENTS = /(?:ChatGPT-User|MistralAI-User|Gemini-Deep-Research|Claude-User|Perplexity-User|Google-NotebookLM)/i;

/** Assets are not pages. Markdown twins and the llms .txt files are tracked: they are what agents read. */
export const EXCLUDE = /^[^?]+\.(?:css|js|mjs|map|json|xml|ics|webmanifest|png|jpe?g|gif|webp|avif|svg|ico|woff2?|ttf|otf|wasm)(?:\?|$)/i;

/** The same Matomo site as the page snippet. */
export const DEFAULTS = { url: 'https://ethereumfoundation.matomo.cloud/', siteId: 45, timeoutMs: 5000 };

const pad = (n: number) => String(n).padStart(2, '0');
/** Matomo's `cdt`: "YYYY-MM-DD HH:MM:SS", UTC. */
export const matomoTime = (d: Date) =>
  `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`;

export type Hit = Record<string, string | number>;

/** The hit for one request, or null when it should not be tracked. */
export function buildHit(request: Request, response: Response, durationMs: number, siteId: number, at: Date): Hit | null {
  if (request.method.toUpperCase() !== 'GET') return null;
  const ua = request.headers.get('user-agent') ?? '';
  if (!AI_USER_AGENTS.test(ua)) return null;
  if (EXCLUDE.test(request.url)) return null;
  const hit: Hit = { idsite: siteId, rec: 1, recMode: 1, url: request.url, source: 'Netlify', cdt: matomoTime(at), ua };
  if (response.status) hit.http_status = response.status;
  const bytes = Number.parseInt(response.headers.get('content-length') ?? '', 10);
  if (!Number.isNaN(bytes)) hit.bw_bytes = bytes;
  if (durationMs >= 0) hit.pf_srv = Math.round(durationMs);
  return hit;
}

/** The tracking URL for a hit: <base>/matomo.php?<params>. */
export function hitUrl(base: string, hit: Hit) {
  const url = new URL(base);
  url.pathname = `${url.pathname.replace(/matomo\.php$/i, '').replace(/\/?$/, '/')}matomo.php`;
  url.search = new URLSearchParams(Object.entries(hit).map(([k, v]) => [k, String(v)])).toString();
  url.hash = '';
  return url.toString();
}
