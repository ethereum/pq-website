// The update emails: sign-up goes straight to listmonk (the EF's self-hosted mailing list software),
// with no listmonk credentials in this site. The form posts to listmonk's public subscription form;
// listmonk sends the confirmation email (double opt-in) and, if this site's /subscribed/ page is
// among its trusted URLs, sends the reader back there. Issues are built and sent by
// .github/workflows/newsletter.yml (scripts/newsletter/).
//
// Build-time settings (Netlify environment):
// - NEWSLETTER_LIST_UUID: the list's public UUID (it is in the form's HTML, so not a secret).
//   Defaults to the "PQAI27 updates" list (id 21, made by scripts/newsletter/setup.ts). Set it to
//   "off" to hide the sign-up form and leave /subscribed/ unbuilt.
// - LISTMONK_URL: the listmonk instance. Defaults to https://listmonk.ethereum.org.
// - NEWSLETTER_CAPTCHA: "altcha" when the instance has ALTCHA turned on (it then rejects a form
//   without a solved challenge). The widget is loaded from listmonk itself, only once a reader
//   starts filling in the form.

const env: Record<string, string | undefined> = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env ?? {};

/** listmonk's "PQAI27 updates" list: public, double opt-in. */
const LIST_UUID = 'b0cd2f94-6d26-402c-a8e6-0bef71185e84';

export const NEWSLETTER_LIST_UUID = env.NEWSLETTER_LIST_UUID?.trim() || LIST_UUID;
export const NEWSLETTER_ENABLED = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(NEWSLETTER_LIST_UUID);
export const LISTMONK_URL = (env.LISTMONK_URL || 'https://listmonk.ethereum.org').replace(/\/+$/, '');
export const NEWSLETTER_CAPTCHA = env.NEWSLETTER_CAPTCHA === 'altcha' ? 'altcha' : '';
/** Where listmonk sends a reader after signing up. listmonk only follows it if this exact address is
 *  in its trusted URLs (Settings > Security); otherwise it shows its own "check your inbox" page. */
export const NEWSLETTER_NEXT_PATH = '/subscribed/';
