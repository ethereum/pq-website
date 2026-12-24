// Clicks from the update email, recorded in Matomo by the server (netlify/edge-functions/
// matomo-ai-tracker.ts), so a reader's tracker blocker doesn't hide them. Every link from an issue to
// this site carries mtm_campaign=pqai-updates, mtm_kwd=<the issue's date> and mtm_content=<the entry's
// id> (scripts/newsletter/render.ts). A click is sent to Matomo as an event:
//
//   category  action                 name
//   email     <issue date> (mtm_kwd)  <entry id> (mtm_content)
//
// The event carries the page's address without its query, so it isn't a second campaign visit beside
// the one the page's own snippet records (when it isn't blocked). The Campaigns report shows only what
// the snippet saw.
//
// Readers, not just clicks: with EMAIL_READER_KEY (a random secret of its own, set in Netlify; not
// the Matomo token, which Matomo receives with every hit) and the reader's address, each click carries
// a visitor id (`cid`) made from the issue's date, the reader's network (the address cut to /24, or /64
// for IPv6) and the user agent, hashed with that key (readerId). One reader's clicks on one issue are
// one visitor (and clicks within 30 minutes one visit). The same reader gets a different id for every
// issue, so readers aren't followed from one issue to the next, and without the key an id can't be
// matched to a network. Cutting the address keeps a reader whose IPv6 address rotates (most do, about
// daily) as one reader; two readers with the same browser on one /24 would count as one. A reader who
// moves between networks (a phone on wifi, then mobile data) counts twice. Without the key, each click
// is a visit of its own (new_visit, a random id).
//
// Matomo's spam protection drops tracking requests from cloud IP ranges, which include the edge
// servers'. So with MATOMO_API_TOKEN (a token with write access to the site) the event is sent
// authenticated, by POST, with the reader's network as `cip` (the address cut to /24, or /48 for
// IPv6: enough for Matomo's country and its own cloud-range check, less than the snippet sends);
// Matomo then anonymizes it further, as it does every visit's. Without a token nothing is passed on but
// the browser's user agent (so Matomo doesn't file the click as a bot), and Matomo drops the event.
//
// Mail security scanners open the links in an email before the reader does, or days later. A request
// isn't sent when its user agent says it is headless, a bot or an HTTP library, it is a prefetch, or
// it asks for something other than a page (Sec-Fetch-Dest other than "document", or "empty" as the
// site's service worker sends it). Sec-Fetch-User isn't required: the browsers built into mail apps
// (Gmail, Outlook, Apple Mail) open links without it, so requiring it dropped most readers. A scanner
// driving a full browser with an ordinary user agent gets through; it shows as one visitor opening
// every link within seconds, and the click report (scripts/newsletter/clicks.ts) leaves such visitors
// out. The log line carries the request's Sec-Fetch headers (signals()) so a later filter can rest on
// what scanners actually send. Clicks from listmonk's public archive of the issue (Referer on
// ARCHIVE_HOST) aren't the email's readers and aren't sent; the reviewers' test copy carries
// "<date>-test" as the issue (scripts/newsletter/release.ts), so it is counted apart.
//
// skipReason() says why a request isn't counted. The edge function puts "sent" or the reason in a
// response header (x-pq-email-click) and logs one line per click: the outcome, the Sec-Fetch headers
// and the first 6 characters of the reader id (pseudonymous, to see one reader's clicks together).
import type { Hit } from './matomo-ai.ts';
import { hitUrl, matomoTime } from './matomo-ai.ts';

/** The campaign name on the email's links (MATOMO_CAMPAIGN in scripts/newsletter/render.ts). */
export const CAMPAIGN = 'pqai-updates';
/** Where clicks are counted: production only, so previews send nothing. */
export const HOST = 'pq.ethereum.org';
/** listmonk's public archive, where every issue is also published: clicks from there aren't the email's. */
export const ARCHIVE_HOST = 'listmonk.ethereum.org';

/** User agents of automated browsers and link checkers. */
export const AUTOMATED = /HeadlessChrome|bot\b|crawl|spider|scan|preview|python|curl|wget|go-http|java\//i;

/** An issue date or entry id as it appears in the links; anything else is dropped. */
const clean = (v: string | null) => (v && /^[\w.-]{1,64}$/.test(v) ? v : '');

/** Why a request isn't counted as a reader's click from the update email, or null when it is. */
export function skipReason(request: Request, response: Response): string | null {
  if (request.method.toUpperCase() !== 'GET') return 'method';
  const url = new URL(request.url);
  if (url.searchParams.get('mtm_campaign') !== CAMPAIGN) return 'campaign';
  if (url.hostname !== HOST) return 'host';
  // Only the page itself, so a redirect (/roadmap/ to /plan/) is counted once, where it lands.
  if (response.status < 200 || response.status >= 300) return `status ${response.status}`;
  const h = request.headers;
  // "empty" too: the site's service worker (src/sw/sw.js) fetches pages itself for readers who have
  // visited before, and that request is sent with Sec-Fetch-Dest "empty", not "document".
  const dest = h.get('sec-fetch-dest');
  if (dest && dest !== 'document' && dest !== 'empty') return `dest ${dest.slice(0, 20)}`;
  const ref = h.get('referer');
  if (ref && URL.canParse(ref) && new URL(ref).hostname === ARCHIVE_HOST) return 'archive';
  if (/prefetch|prerender/i.test(`${h.get('sec-purpose') ?? ''} ${h.get('purpose') ?? ''}`)) return 'prefetch';
  const ua = h.get('user-agent') ?? '';
  if (!ua) return 'no user agent';
  if (AUTOMATED.test(ua)) return 'automated user agent';
  return null;
}

/** The event for one request, or null when it isn't a reader's click from the update email. */
export function buildEmailHit(
  request: Request,
  response: Response,
  siteId: number,
  at: Date,
  { ip, reader, random = Math.random }: { ip?: string; reader?: string; random?: () => number } = {},
): Hit | null {
  if (skipReason(request, response)) return null;
  const url = new URL(request.url);
  const ua = request.headers.get('user-agent') ?? '';
  const page = `${url.origin}${url.pathname}`;
  const id = Array.from({ length: 16 }, () => Math.floor(random() * 16).toString(16)).join('');
  return {
    idsite: siteId,
    rec: 1,
    url: page,
    e_c: 'email',
    e_a: issueOf(url),
    e_n: clean(url.searchParams.get('mtm_content')) || 'unknown',
    ...(reader ? { cid: reader } : { _id: id, new_visit: 1 }),
    cdt: matomoTime(at),
    ua,
    send_image: 0,
    ...(ip ? { cip: network(ip, 3, 3) } : {}),
  };
}

/** The address cut to its network: the first `v4` bytes of an IPv4 address (the rest zero), or the
 *  first `v6` groups of an IPv6 address (the rest zero). Anything else is returned as it is. */
export function network(ip: string, v4: number, v6: number): string {
  const a = ip.trim().replace(/^\[|\]$/g, '').replace(/%.*$/, '');
  const m4 = /^(?:::ffff:)?(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/i.exec(a);
  if (m4) return m4.slice(1, 5).map((x, i) => (i < v4 ? String(Number(x)) : '0')).join('.');
  if (!a.includes(':')) return a;
  const [head, tail = ''] = a.split('::');
  const h = head ? head.split(':') : [];
  const t = a.includes('::') && tail ? tail.split(':') : [];
  const groups = a.includes('::') ? [...h, ...Array(Math.max(0, 8 - h.length - t.length)).fill('0'), ...t] : h;
  if (groups.length !== 8 || !groups.every((g) => /^[0-9a-f]{1,4}$/i.test(g))) return a;
  return `${groups.slice(0, v6).map((g) => g.toLowerCase().replace(/^0+(?=.)/, '')).join(':')}::`;
}

/** The issue's date on a link from the email, or "unknown". */
export const issueOf = (url: URL) => clean(url.searchParams.get('mtm_kwd')) || 'unknown';

/** A visitor id for one reader of one issue: 16 hex characters of an HMAC (SHA-256, keyed with
 *  `secret`) of the issue's date, the reader's network (/24, or /64 for IPv6) and the user agent. */
export async function readerId(secret: string, issue: string, ip: string, ua: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const mac = new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(`${issue}\n${network(ip, 3, 4)}\n${ua}`)));
  return Array.from(mac.slice(0, 8), (b) => b.toString(16).padStart(2, '0')).join('');
}

/** The request's Sec-Fetch headers and whether it has Accept-Language, for the log: what browsers,
 *  mail apps and scanners send, so scanners can later be told apart from readers by evidence. */
export function signals(request: Request): string {
  const h = request.headers;
  const v = (name: string) => (h.get(name) ?? '-').replace(/[^\w?.-]/g, '').slice(0, 16) || '-';
  return `fetch=${v('sec-fetch-mode')}/${v('sec-fetch-site')}/${v('sec-fetch-dest')}/${v('sec-fetch-user')}; lang=${h.has('accept-language') ? 'yes' : 'no'}`;
}

/** The request that sends a hit: with a token, a POST with everything in the body (so the token never
 *  appears in a URL, which a token limited to secure requests refuses); without one, a GET. */
export function hitRequest(base: string, hit: Hit, token?: string): { url: string; init: RequestInit } {
  if (!token) return { url: hitUrl(base, hit), init: {} };
  const url = new URL(hitUrl(base, {}));
  url.search = '';
  const body = new URLSearchParams(Object.entries({ ...hit, token_auth: token }).map(([k, v]) => [k, String(v)]));
  return { url: url.toString(), init: { method: 'POST', body, headers: { 'content-type': 'application/x-www-form-urlencoded' } } };
}
