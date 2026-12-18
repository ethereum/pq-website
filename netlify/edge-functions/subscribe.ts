// Sign-up for the update emails (src/components/pqai/Subscribe.astro), at the site's own address so
// the reader never leaves pq.ethereum.org. GET hands out a proof-of-work challenge; POST checks the
// bot trap, the address and the solved challenge, then puts the address on the list in listmonk
// (netlify/lib/subscribe.ts). The form needs JavaScript to solve the challenge; a form sent without
// it gets a plain-text reply.
//
// Netlify environment (secrets):
//   SUBSCRIBE_POW_KEY         signs the challenges (any long random string)
//   LISTMONK_SUBSCRIBE_USER   listmonk API user that adds subscribers to the list. With it set, the
//   LISTMONK_SUBSCRIBE_TOKEN  list can be private, so this function is the only way to sign up.
//                             Without it, the public API is used and the list must stay public.
// Netlify environment (variable):
//   NEWSLETTER_CONFIRM_TEMPLATE_ID  listmonk's id of our confirmation email (made from
//                             scripts/newsletter/confirm-template.html by the "Update email"
//                             workflow). With it set, the API user sends that email (it needs
//                             tx:send); without it, listmonk sends its own.
import { readSignup, precheck, verifyPow, createChallenge, subscribe, MESSAGES, type Outcome } from '../lib/subscribe.ts';
import { NEWSLETTER_ENABLED, NEWSLETTER_LIST_UUID, NEWSLETTER_LIST_ID, LISTMONK_URL } from '../../src/config/newsletter.ts';
import { LOCALES } from '../../i18n/config.mjs';

const LANGS = ['en', ...LOCALES.map((l) => l.code)];

declare const Netlify: { env: { get(name: string): string | undefined } };

const noStore = { 'cache-control': 'no-store' };

export default async (request: Request) => {
  const key = Netlify.env.get('SUBSCRIBE_POW_KEY');
  if (!NEWSLETTER_ENABLED || !key) return Response.json({ ok: false, message: MESSAGES.down }, { status: 503, headers: noStore });

  if (request.method === 'GET') return Response.json(await createChallenge(key, Date.now()), { headers: noStore });

  const wantsJson = (request.headers.get('accept') ?? '').includes('application/json');
  const reply = (o: Outcome) => {
    if (wantsJson) return Response.json({ ok: o.ok, message: o.message }, { status: o.status, headers: noStore });
    if (o.ok) return Response.redirect(new URL('/subscribed/', request.url), 303);
    return new Response(`${o.message}\n\nGo back and try again.`, { status: o.status, headers: { 'content-type': 'text/plain; charset=utf-8' } });
  };

  let fields: Record<string, unknown> = {};
  try {
    const type = request.headers.get('content-type') ?? '';
    fields = type.includes('application/json') ? await request.json() : Object.fromEntries(await request.formData());
  } catch {
    return reply({ ok: false, status: 400, message: MESSAGES.email });
  }
  const signup = readSignup(fields, LANGS);
  const early = precheck(signup);
  if (early) return reply(early);
  if (!signup.pow) return reply({ ok: false, status: 400, message: 'Sign-up needs JavaScript. Turn it on and try again.' });
  if (!(await verifyPow(signup.pow, key, Date.now()))) return reply({ ok: false, status: 400, message: MESSAGES.pow });

  return reply(
    await subscribe(
      signup.email,
      {
        url: LISTMONK_URL,
        listId: NEWSLETTER_LIST_ID,
        listUuid: NEWSLETTER_LIST_UUID,
        user: Netlify.env.get('LISTMONK_SUBSCRIBE_USER'),
        token: Netlify.env.get('LISTMONK_SUBSCRIBE_TOKEN'),
        confirmTemplateId: Number(Netlify.env.get('NEWSLETTER_CONFIRM_TEMPLATE_ID')) || undefined,
      },
      fetch,
      signup.lang,
    ),
  );
};

// The rate limit counts challenges and sign-ups together, per visitor: a reader needs two requests.
// Netlify reads it at deploy time; it isn't applied by `netlify serve`.
export const config = {
  path: '/api/subscribe',
  method: ['GET', 'POST'],
  rateLimit: { windowLimit: 10, windowSize: 60, aggregateBy: ['ip', 'domain'] },
};
