// node --test netlify/lib/matomo-email.test.ts (npm run test:edge)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildEmailHit, hitRequest, network, readerId, signals, skipReason, CAMPAIGN } from './matomo-email.ts';
import { MATOMO_CAMPAIGN } from '../../scripts/newsletter/render.ts';

const at = new Date(Date.UTC(2026, 11, 25, 14, 3, 9));
const ok = new Response('x', { status: 200 });
const click = { 'sec-fetch-dest': 'document', 'sec-fetch-user': '?1', 'user-agent': 'Mozilla/5.0 Firefox/146.0' };
const link = `https://pq.ethereum.org/updates/?mtm_campaign=${CAMPAIGN}&mtm_kwd=2026-12-25&mtm_medium=email&mtm_content=rec-56#rec-56`;
const req = (url: string, headers: Record<string, string> = click, method = 'GET') => new Request(url, { method, headers });

test('the campaign name matches the one the email puts on its links', () => {
  assert.equal(CAMPAIGN, MATOMO_CAMPAIGN);
});

test('a reader following a link from the email is an event, by issue and entry', () => {
  const hit = buildEmailHit(req(link), ok, 45, at, { random: () => 0.5 });
  assert.ok(hit);
  assert.equal(hit.url, 'https://pq.ethereum.org/updates/', 'no query, so no second campaign visit');
  assert.equal(hit.e_c, 'email');
  assert.equal(hit.e_a, '2026-12-25');
  assert.equal(hit.e_n, 'rec-56');
  assert.equal(hit.idsite, 45);
  assert.equal(hit.cdt, '2026-12-25 14:03:09');
  assert.equal(hit._id, '8888888888888888');
  assert.equal(hit.new_visit, 1, 'readers clicking at once are not merged into one visit');
  assert.equal(hit.ua, 'Mozilla/5.0 Firefox/146.0');
  assert.equal('cip' in hit, false, 'no IP address');
});

test('a mail app\'s built-in browser counts, with or without Sec-Fetch headers', () => {
  const { 'sec-fetch-user': _, ...inApp } = click;
  assert.ok(buildEmailHit(req(link, inApp), ok, 45, at), 'no Sec-Fetch-User (Gmail, Outlook, Apple Mail)');
  assert.ok(buildEmailHit(req(link, { 'user-agent': 'Mozilla/5.0 (iPhone) AppleWebKit/605.1.15 Mobile/15E148' }), ok, 45, at), 'no Sec-Fetch headers at all');
  assert.equal(skipReason(req(link, inApp), ok), null);
  assert.ok(buildEmailHit(req(link, { 'sec-fetch-dest': 'empty', 'sec-fetch-mode': 'same-origin', 'user-agent': click['user-agent'] }), ok, 45, at), 'fetched by the site\'s service worker');
});

test('scanners, prefetches, redirects, previews and other links are not counted', () => {
  assert.equal(buildEmailHit(req(link, { ...click, 'sec-purpose': 'prefetch;prerender' }), ok, 45, at), null);
  assert.equal(buildEmailHit(req(link, { ...click, 'sec-fetch-dest': 'image' }), ok, 45, at), null);
  assert.equal(buildEmailHit(req(link, click, 'HEAD'), ok, 45, at), null);
  for (const ua of ['', 'Mozilla/5.0 HeadlessChrome/140.0', 'Mozilla/5.0 (compatible; Googlebot/2.1)', 'python-requests/2.32', 'curl/8.5']) {
    assert.equal(buildEmailHit(req(link, { ...click, 'user-agent': ua }), ok, 45, at), null, ua || 'no user agent');
  }
  assert.equal(buildEmailHit(req(link), new Response(null, { status: 302, headers: { location: '/plan/' } }), 45, at), null);
  assert.equal(buildEmailHit(req(link.replace('pq.ethereum.org', 'deploy-preview-1--pq-website.netlify.app')), ok, 45, at), null);
  assert.equal(buildEmailHit(req(link.replace(CAMPAIGN, 'other')), ok, 45, at), null);
  assert.equal(buildEmailHit(req('https://pq.ethereum.org/updates/'), ok, 45, at), null);
  assert.equal(skipReason(req(link, { ...click, 'user-agent': 'curl/8.5' }), ok), 'automated user agent');
  assert.equal(skipReason(req(link.replace('pq.ethereum.org', 'x.netlify.app')), ok), 'host');
  assert.equal(skipReason(req(link), new Response(null, { status: 302 })), 'status 302');
});

test('odd values in the link are not passed on', () => {
  const hit = buildEmailHit(req(`https://pq.ethereum.org/?mtm_campaign=${CAMPAIGN}&mtm_kwd=<script>&mtm_content=${'x'.repeat(65)}`), ok, 45, at);
  assert.equal(hit?.e_a, 'unknown');
  assert.equal(hit?.e_n, 'unknown');
});

test('the reader\'s IP is passed on only when given (with a token), and a token is sent in a POST body', async () => {
  const hit = buildEmailHit(req(link), ok, 45, at, { ip: '203.0.113.7' });
  assert.equal(hit?.cip, '203.0.113.0', 'the network only');
  const plain = hitRequest('https://m.example/', buildEmailHit(req(link), ok, 45, at)!);
  assert.equal(new URL(plain.url).pathname, '/matomo.php');
  assert.equal(new URL(plain.url).searchParams.get('e_c'), 'email');
  assert.equal(plain.init.method, undefined, 'GET');
  const auth = hitRequest('https://m.example/', hit!, 'secret-token');
  assert.equal(auth.url, 'https://m.example/matomo.php', 'nothing in the URL');
  assert.equal(auth.init.method, 'POST');
  const body = new URLSearchParams(String(auth.init.body));
  assert.equal(body.get('token_auth'), 'secret-token');
  assert.equal(body.get('cip'), '203.0.113.0');
  assert.equal(body.get('e_n'), 'rec-56');
});

test('with a reader id, a click is that reader\'s visit, not one of its own', () => {
  const hit = buildEmailHit(req(link), ok, 45, at, { ip: '203.0.113.7', reader: '0123456789abcdef' });
  assert.equal(hit?.cid, '0123456789abcdef');
  assert.equal('new_visit' in hit!, false, 'clicks within 30 minutes are one visit');
  assert.equal('_id' in hit!, false);
});

test('a reader id is the same for one reader of one issue, and different for the next issue', async () => {
  const ua = click['user-agent'];
  const a = await readerId('k', '2026-12-25', '203.0.113.7', ua);
  assert.match(a, /^[0-9a-f]{16}$/);
  assert.equal(await readerId('k', '2026-12-25', '203.0.113.7', ua), a);
  assert.notEqual(await readerId('k', '2027-01-01', '203.0.113.7', ua), a, 'not followed from issue to issue');
  assert.equal(await readerId('k', '2026-12-25', '203.0.113.8', ua), a, 'same /24');
  assert.notEqual(await readerId('k', '2026-12-25', '203.0.114.7', ua), a, 'another /24');
  const v6 = await readerId('k', '2026-12-25', '2a02:a420:2282:7d00:1c2b:3a4d:5e6f:7081', ua);
  assert.equal(await readerId('k', '2026-12-25', '2a02:a420:2282:7d00:aaaa:bbbb:cccc:dddd', ua), v6, 'a rotated IPv6 address on the same /64');
  assert.notEqual(await readerId('k', '2026-12-25', '203.0.113.7', `${ua} x`), a);
  assert.notEqual(await readerId('other key', '2026-12-25', '203.0.113.7', ua), a);
});

test('the log gets the request\'s Sec-Fetch headers and no values from the request beyond them', () => {
  assert.equal(signals(req(link, { ...click, 'sec-fetch-mode': 'navigate', 'sec-fetch-site': 'none', 'accept-language': 'nl-NL' })), 'fetch=navigate/none/document/?1; lang=yes');
  assert.equal(signals(req(link, { 'user-agent': 'x' })), 'fetch=-/-/-/-; lang=no');
  assert.equal(signals(req(link, { ...click, 'sec-fetch-mode': 'a b;c=d<script>' })), 'fetch=abcdscript/-/document/?1; lang=no');
});

test('addresses are cut to their network', () => {
  assert.equal(network('203.0.113.77', 3, 3), '203.0.113.0');
  assert.equal(network('::ffff:203.0.113.77', 3, 3), '203.0.113.0');
  assert.equal(network('2a02:a420:2282:7d00:1c2b:3a4d:5e6f:7081', 3, 3), '2a02:a420:2282::');
  assert.equal(network('2a02:a420:2282:7d00:1c2b:3a4d:5e6f:7081', 3, 4), '2a02:a420:2282:7d00::');
  assert.equal(network('2001:db8::1', 3, 4), '2001:db8:0:0::');
});

test('a click from the public archive of an issue is not a reader of the email', () => {
  assert.equal(skipReason(req(link, { ...click, referer: 'https://listmonk.ethereum.org/' }), ok), 'archive');
  assert.equal(skipReason(req(link, { ...click, referer: 'https://mail.example.org/' }), ok), null);
});
