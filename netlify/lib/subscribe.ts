// The sign-up edge function's logic (netlify/edge-functions/subscribe.ts), kept apart so it can be
// tested with node --test. Three guards stand before listmonk: the hidden `nonce` bot trap, a proof of
// work the browser solves while the reader types (and that can't be sent sooner than MIN_SOLVE_MS
// after it was issued), and Netlify's rate limit on the function. listmonk is then called from the
// server: with an API user when one is set, so the list can be private and this is the only way in;
// otherwise through listmonk's public API (public lists only).

export type Signup = { email: string; nonce: string; pow: string; lang: string };
export type Outcome = { ok: boolean; status: number; message: string };

const MESSAGES = {
  email: 'Enter a valid email address.',
  pow: 'Something went wrong. Reload the page and try again.',
  rejected: 'That address could not be signed up. Check it and try again.',
  busy: 'Too many sign-ups just now. Try again in a minute.',
  down: "Sign-up isn't working right now. Try again later.",
};

// Stricter than the standard allows, on purpose: plain addresses only, so the value is safe in the
// listmonk lookup below and junk is turned away early. listmonk does its own check too.
const EMAIL = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$/;

/** `langs`: the site's language codes ('en', 'zh', 'es'). The form sends the page's `lang` ('zh-Hans');
 *  anything not on the list counts as English. */
export function readSignup(fields: Record<string, unknown>, langs: readonly string[] = ['en']): Signup {
  const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
  const code = str(fields.lang).toLowerCase().split('-')[0];
  return { email: str(fields.email).toLowerCase().slice(0, 254), nonce: str(fields.nonce), pow: str(fields.pow), lang: langs.includes(code) ? code : 'en' };
}

/** The checks made before the proof of work. null when the sign-up can go ahead. */
export function precheck(s: Signup): Outcome | null {
  // A filled bot trap gets a success reply and nothing is sent.
  if (s.nonce) return { ok: true, status: 200, message: '' };
  if (!EMAIL.test(s.email)) return { ok: false, status: 400, message: MESSAGES.email };
  return null;
}

// ---- Proof of work --------------------------------------------------------------------------------
// The browser looks for the number n (0 to MAX_NUMBER) for which SHA-256(salt + n) equals `challenge`:
// MAX_NUMBER / 2 hashes on average, about a second on a phone. The salt carries
// when it was issued and when it expires, and the signature (HMAC of the challenge with
// SUBSCRIBE_POW_KEY) proves this server made it, so nothing has to be stored between the two requests.

export const MAX_NUMBER = 50_000;
export const MIN_SOLVE_MS = 2_000;
export const CHALLENGE_TTL_MS = 10 * 60_000;

export type Challenge = { algorithm: 'SHA-256'; salt: string; challenge: string; maxnumber: number; signature: string };

const enc = new TextEncoder();
const hex = (buf: ArrayBuffer) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
const sha256 = async (s: string) => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)));
async function hmac(key: string, s: string) {
  const k = await crypto.subtle.importKey('raw', enc.encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', k, enc.encode(s)));
}
function sameString(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function createChallenge(key: string, now: number, maxnumber = MAX_NUMBER): Promise<Challenge> {
  const rand = hex(crypto.getRandomValues(new Uint8Array(12)).buffer);
  const salt = `${rand}?issued=${now}&expires=${now + CHALLENGE_TTL_MS}`;
  const number = crypto.getRandomValues(new Uint32Array(1))[0] % (maxnumber + 1);
  const challenge = await sha256(salt + number);
  return { algorithm: 'SHA-256', salt, challenge, maxnumber, signature: await hmac(key, challenge) };
}

/** `pow` is base64 of JSON { salt, number, challenge, signature }, as the form sends it. */
export async function verifyPow(pow: string, key: string, now: number): Promise<boolean> {
  let p: { salt?: unknown; number?: unknown; challenge?: unknown; signature?: unknown };
  try {
    p = JSON.parse(atob(pow));
  } catch {
    return false;
  }
  if (typeof p.salt !== 'string' || typeof p.challenge !== 'string' || typeof p.signature !== 'string') return false;
  if (typeof p.number !== 'number' || !Number.isInteger(p.number)) return false;
  const params = new URLSearchParams(p.salt.split('?')[1] ?? '');
  const issued = Number(params.get('issued'));
  const expires = Number(params.get('expires'));
  if (!issued || !expires || now > expires || now - issued < MIN_SOLVE_MS) return false;
  if (!sameString(await hmac(key, p.challenge), p.signature)) return false;
  return sameString(await sha256(p.salt + p.number), p.challenge);
}

// ---- listmonk -------------------------------------------------------------------------------------

type Fetch = (url: string, init?: RequestInit) => Promise<Response>;
export type Listmonk = { url: string; listId: number; listUuid: string; user?: string; token?: string };

function interpret(status: number): Outcome {
  if (status >= 200 && status < 300) return { ok: true, status: 200, message: '' };
  if (status === 400 || status === 422) return { ok: false, status: 400, message: MESSAGES.rejected };
  if (status === 429) return { ok: false, status: 429, message: MESSAGES.busy };
  return { ok: false, status: 502, message: MESSAGES.down };
}

/** Puts the address on the list, unconfirmed: the list is double opt-in, so listmonk emails a
 *  confirmation link and sends nothing else until it is followed. A new subscriber gets the language
 *  of the page they signed up on as the attribute `lang`, for issues in other languages later; an
 *  existing one's attributes are left alone (other EF lists share them). Never throws. */
export async function subscribe(email: string, lm: Listmonk, fetchFn: Fetch, lang = 'en'): Promise<Outcome> {
  const json = { 'content-type': 'application/json' };
  const call = (path: string, init: RequestInit = {}) => fetchFn(`${lm.url}${path}`, { ...init, signal: AbortSignal.timeout(10_000) });
  try {
    if (!lm.user || !lm.token) {
      const res = await call('/api/public/subscription', { method: 'POST', headers: json, body: JSON.stringify({ email, list_uuids: [lm.listUuid] }) });
      return interpret(res.status);
    }
    const auth = { ...json, authorization: `token ${lm.user}:${lm.token}` };
    const name = email.split('@')[0];
    // A new subscriber: listmonk sends the confirmation email itself.
    const created = await call('/api/subscribers', {
      method: 'POST',
      headers: auth,
      body: JSON.stringify({ email, name, status: 'enabled', lists: [lm.listId], attribs: { lang }, preconfirm_subscriptions: false }),
    });
    if (created.status !== 409) return interpret(created.status);

    // Already a subscriber (of this or another EF list): find them. The address has passed EMAIL
    // above, so it holds no quote; doubling quotes is a second guard.
    const q = new URLSearchParams({ query: `subscribers.email = '${email.replace(/'/g, "''")}'`, per_page: '1' });
    const found = await call(`/api/subscribers?${q}`, { headers: auth });
    if (!found.ok) return interpret(found.status);
    type Sub = { id: number; status: string; lists?: { id: number; subscription_status: string }[] };
    const sub = ((await found.json()) as { data?: { results?: Sub[] } }).data?.results?.[0];
    if (!sub) return interpret(500);
    // A blocklisted address, or one already confirmed on this list, is left as it is, and the reader
    // sees the usual reply.
    if (sub.status === 'blocklisted') return { ok: true, status: 200, message: '' };
    if (sub.lists?.some((l) => l.id === lm.listId && l.subscription_status === 'confirmed')) return { ok: true, status: 200, message: '' };
    // Otherwise add them unconfirmed (or back, after an unsubscribe) and send the confirmation email,
    // which adding to a list through the API doesn't do by itself. Signing up again while unconfirmed
    // sends it again.
    const added = await call('/api/subscribers/lists', {
      method: 'PUT',
      headers: auth,
      body: JSON.stringify({ ids: [sub.id], action: 'add', target_list_ids: [lm.listId], status: 'unconfirmed' }),
    });
    if (!added.ok) return interpret(added.status);
    const optin = await call(`/api/subscribers/${sub.id}/optin`, { method: 'POST', headers: auth, body: '{}' });
    return interpret(optin.status);
  } catch {
    return interpret(0);
  }
}

export { MESSAGES };
