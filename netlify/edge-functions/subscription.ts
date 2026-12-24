// Confirm and unsubscribe, for the pages /email/confirm/ and /email/unsubscribe/ on this site: the
// links in our confirmation email and in each issue lead there, so the reader stays on
// pq.ethereum.org. The pages post here; this passes the click on to listmonk's own public endpoints
// (netlify/lib/subscription.ts), so it holds no listmonk credentials. Both pages need JavaScript:
// a link opened by a mail scanner must not confirm or unsubscribe anyone, so nothing happens until
// the reader presses the button.
import { confirm, unsubscribe, MESSAGES, type Outcome } from '../lib/subscription.ts';
import { NEWSLETTER_ENABLED, NEWSLETTER_LIST_UUID, LISTMONK_URL } from '../../src/config/newsletter.ts';

type Context = { ip?: string };
const noStore = { 'cache-control': 'no-store' };

export default async (request: Request, context: Context) => {
  const reply = (o: Outcome) => Response.json({ ok: o.ok, message: o.message }, { status: o.status, headers: noStore });
  if (!NEWSLETTER_ENABLED) return reply({ ok: false, status: 503, message: MESSAGES.down });

  let fields: Record<string, unknown> = {};
  try {
    fields = await request.json();
  } catch {
    return reply({ ok: false, status: 400, message: MESSAGES.invalid });
  }
  const lm = { url: LISTMONK_URL, listUuid: NEWSLETTER_LIST_UUID };
  const action = new URL(request.url).pathname.replace(/\/+$/, '');
  // The domain is proxied by Cloudflare, so the reader is in CF-Connecting-IP; Netlify's own is Cloudflare's.
  const ip = request.headers.get('cf-connecting-ip')?.trim() || context.ip;
  if (action === '/api/confirm') return reply(await confirm(fields.s, lm, fetch, ip));
  return reply(await unsubscribe(fields.c, fields.s, lm, fetch));
};

export const config = {
  path: ['/api/confirm', '/api/unsubscribe'],
  method: ['POST'],
  rateLimit: { windowLimit: 10, windowSize: 60, aggregateBy: ['ip', 'domain'] },
};
