// The update emails: sign-up goes to listmonk (the EF's self-hosted mailing list software), with no
// listmonk credentials in this site. The form posts to /api/subscribe on this site
// (netlify/edge-functions/subscribe.ts), which forwards it to listmonk's public subscription API, so
// the reader stays on pq.ethereum.org. Issues are built and sent by .github/workflows/newsletter.yml
// (scripts/newsletter/).
//
// Build-time settings (Netlify environment):
// - NEWSLETTER_LIST_UUID: the list's public UUID (it is in the form's HTML, so not a secret).
//   Defaults to the "Ethereum Post-Quantum and AI updates" list (id 21, made by scripts/newsletter/setup.ts). Set it to
//   "off" to hide the sign-up form and leave /subscribed/ unbuilt.
// - NEWSLETTER_LIST_ID: the same list's numeric id, used by the sign-up function. Defaults to 21.
// - LISTMONK_URL: the listmonk instance. Defaults to https://listmonk.ethereum.org.
// The sign-up function's secrets (its listmonk API user, the key that signs its challenges) are
// listed in netlify/edge-functions/subscribe.ts.

// At build time from process.env; in the edge function (Deno) from Netlify.env.
const g = globalThis as { process?: { env: Record<string, string | undefined> }; Netlify?: { env: { toObject(): Record<string, string> } } };
const env: Record<string, string | undefined> = g.process?.env ?? g.Netlify?.env.toObject() ?? {};

/** listmonk's "Ethereum Post-Quantum and AI updates" list (public). */
const LIST_UUID = 'b0cd2f94-6d26-402c-a8e6-0bef71185e84';

export const NEWSLETTER_LIST_UUID = env.NEWSLETTER_LIST_UUID?.trim() || LIST_UUID;
export const NEWSLETTER_ENABLED = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(NEWSLETTER_LIST_UUID);
export const NEWSLETTER_LIST_ID = Number(env.NEWSLETTER_LIST_ID) || 21;
export const LISTMONK_URL = (env.LISTMONK_URL || 'https://listmonk.ethereum.org').replace(/\/+$/, '');
/** Must match the list's opt-in setting in listmonk: true while it is "double", when listmonk emails a
 *  confirmation link first; false once it is "single", when the reader is subscribed straight away.
 *  The form's reply and the /subscribed/ page follow it. */
export const NEWSLETTER_DOUBLE_OPTIN = true;
