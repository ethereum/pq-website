// The logic of the confirm and unsubscribe function (netlify/edge-functions/subscription.ts), kept
// apart so it can be tested with node --test. The pages /email/confirm/ and /email/unsubscribe/ take
// the reader's click and send it here; this passes it on to listmonk's own public endpoints, the
// ones its default pages post to, so it needs no listmonk credentials and can do nothing a reader
// couldn't do from listmonk's pages:
//   confirm      POST /subscription/optin/<subscriber>, with confirm=true and our list only, so an
//                unconfirmed subscription to any other list is left as it is.
//   unsubscribe  POST /subscription/<campaign>/<subscriber>: unsubscribes from the lists that
//                campaign went to (ours), as listmonk's own link does. Never the blocklist.
// The subscriber's UUID in the link is what lets the reader act, as in listmonk's links.

export type Outcome = { ok: boolean; status: number; message: string };
type Fetch = (url: string, init?: RequestInit) => Promise<Response>;
export type Listmonk = { url: string; listUuid: string };

export const MESSAGES = {
  invalid: "This link isn't valid any more. Sign up again from any page on pq.ethereum.org to get a new one.",
  down: "That didn't work just now. Try again in a minute.",
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (s: unknown): s is string => typeof s === 'string' && UUID.test(s);

function interpret(status: number): Outcome {
  if (status >= 200 && status < 300) return { ok: true, status: 200, message: '' };
  if (status >= 400 && status < 500 && status !== 429) return { ok: false, status: 400, message: MESSAGES.invalid };
  return { ok: false, status: 502, message: MESSAGES.down };
}

async function post(fetchFn: Fetch, url: string, form: Record<string, string>, ip?: string): Promise<Outcome> {
  try {
    const headers: Record<string, string> = { 'content-type': 'application/x-www-form-urlencoded' };
    // listmonk records the address a confirmation came from when it is set to (Privacy settings):
    // the reader's, not this function's.
    if (ip) headers['x-forwarded-for'] = ip;
    const res = await fetchFn(url, { method: 'POST', headers, body: new URLSearchParams(form).toString(), redirect: 'manual', signal: AbortSignal.timeout(10_000) });
    return interpret(res.status);
  } catch {
    return interpret(0);
  }
}

/** Confirms the subscriber's subscription to our list. Never throws. */
export function confirm(subscriber: unknown, lm: Listmonk, fetchFn: Fetch, ip?: string): Promise<Outcome> {
  if (!isUuid(subscriber) || !isUuid(lm.listUuid)) return Promise.resolve(interpret(400));
  return post(fetchFn, `${lm.url}/subscription/optin/${subscriber}`, { confirm: 'true', l: lm.listUuid }, ip);
}

/** Unsubscribes the subscriber from the lists the campaign went to. Never throws. */
export function unsubscribe(campaign: unknown, subscriber: unknown, lm: Listmonk, fetchFn: Fetch): Promise<Outcome> {
  if (!isUuid(campaign) || !isUuid(subscriber)) return Promise.resolve(interpret(400));
  return post(fetchFn, `${lm.url}/subscription/${campaign}/${subscriber}`, {});
}
