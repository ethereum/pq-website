import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readSignup, precheck, createChallenge, verifyPow, subscribe, MIN_SOLVE_MS, CHALLENGE_TTL_MS, type Challenge, type Listmonk } from './subscribe.ts';

const KEY = 'test-key';
const solve = (c: Challenge) => {
  for (let n = 0; n <= c.maxnumber; n++) if (createHash('sha256').update(c.salt + n).digest('hex') === c.challenge) return n;
  throw new Error('unsolved');
};
const payload = (c: Challenge, number = solve(c)) => btoa(JSON.stringify({ salt: c.salt, number, challenge: c.challenge, signature: c.signature }));

test('readSignup trims and lower-cases the address', () => {
  assert.deepEqual(readSignup({ email: '  A@B.org ', nonce: '', pow: 'x' }), { email: 'a@b.org', nonce: '', pow: 'x', lang: 'en' });
  assert.deepEqual(readSignup({ email: 42 }), { email: '', nonce: '', pow: '', lang: 'en' });
});

test('precheck: a filled bot trap looks like success and stops the sign-up', () => {
  assert.deepEqual(precheck({ email: 'a@b.org', nonce: 'bot', pow: '', lang: 'en' }), { ok: true, status: 200, message: '' });
});

test('precheck: refuses broken or unusual addresses, lets plain ones through', () => {
  for (const email of ['nope', '', 'a@b', "o'brien@x.org", 'a b@x.org', 'a@x..org']) assert.equal(precheck({ email, nonce: '', pow: '', lang: 'en' })?.status, 400, email);
  assert.equal(precheck({ email: 'first.last+pq@sub.example.org', nonce: '', pow: '', lang: 'en' }), null);
});

test('proof of work: a solved challenge passes once MIN_SOLVE_MS has gone by', async () => {
  const c = await createChallenge(KEY, 1_000, 500);
  assert.equal(await verifyPow(payload(c), KEY, 1_000 + MIN_SOLVE_MS), true);
});

test('proof of work: too early, expired, wrong number, other key or junk all fail', async () => {
  const c = await createChallenge(KEY, 1_000, 500);
  const n = solve(c);
  assert.equal(await verifyPow(payload(c, n), KEY, 1_000 + MIN_SOLVE_MS - 1), false, 'too early');
  assert.equal(await verifyPow(payload(c, n), KEY, 1_000 + CHALLENGE_TTL_MS + 1), false, 'expired');
  assert.equal(await verifyPow(payload(c, n + 1), KEY, 1_000 + MIN_SOLVE_MS), false, 'wrong number');
  assert.equal(await verifyPow(payload(c, n), 'other-key', 1_000 + MIN_SOLVE_MS), false, 'other key');
  assert.equal(await verifyPow('not base64 json', KEY, 1_000 + MIN_SOLVE_MS), false, 'junk');
  assert.equal(await verifyPow('', KEY, 1_000 + MIN_SOLVE_MS), false, 'empty');
});

test('readSignup: the page language is kept if the site has it, else English', () => {
  const langs = ['en', 'zh', 'es'];
  assert.equal(readSignup({ lang: 'zh-Hans' }, langs).lang, 'zh');
  assert.equal(readSignup({ lang: 'es' }, langs).lang, 'es');
  assert.equal(readSignup({ lang: 'fr' }, langs).lang, 'en');
  assert.equal(readSignup({ lang: '<script>' }, langs).lang, 'en');
  assert.equal(readSignup({}, langs).lang, 'en');
});

// A fake listmonk: answers by method and path, and records the calls.
function fake(routes: Record<string, (body: unknown) => [number, unknown?]>) {
  const calls: string[] = [];
  const fetchFn = async (url: string, init: RequestInit = {}) => {
    const key = `${init.method ?? 'GET'} ${new URL(url).pathname}`;
    calls.push(key);
    const [status, body] = routes[key]?.(init.body ? JSON.parse(String(init.body)) : undefined) ?? [404];
    return new Response(body === undefined ? null : JSON.stringify(body), { status });
  };
  return { calls, fetchFn };
}
const LM: Listmonk = { url: 'https://lm.test', listId: 21, listUuid: 'uuid', user: 'u', token: 't' };

test('subscribe: a new address is created on the list, unconfirmed (listmonk emails the link)', async () => {
  let sent: unknown;
  const { calls, fetchFn } = fake({ 'POST /api/subscribers': (b) => ((sent = b), [200, { data: { id: 1 } }]) });
  assert.equal((await subscribe('a@b.org', LM, fetchFn, 'zh')).ok, true);
  assert.deepEqual(calls, ['POST /api/subscribers']);
  assert.deepEqual(sent, { email: 'a@b.org', name: 'a', status: 'enabled', lists: [21], attribs: { lang: 'zh' }, preconfirm_subscriptions: false });
});

test('subscribe: an existing subscriber is added unconfirmed and sent the confirmation email', async () => {
  let added: unknown;
  const { calls, fetchFn } = fake({
    'POST /api/subscribers': () => [409, { message: 'E-mail already exists.' }],
    'GET /api/subscribers': () => [200, { data: { results: [{ id: 7, status: 'enabled', lists: [{ id: 3, subscription_status: 'confirmed' }, { id: 21, subscription_status: 'unsubscribed' }] }] } }],
    'PUT /api/subscribers/lists': (b) => ((added = b), [200, { data: true }]),
    'POST /api/subscribers/7/optin': () => [200, { data: true }],
  });
  assert.equal((await subscribe('a@b.org', LM, fetchFn)).ok, true);
  assert.deepEqual(calls, ['POST /api/subscribers', 'GET /api/subscribers', 'PUT /api/subscribers/lists', 'POST /api/subscribers/7/optin']);
  assert.deepEqual(added, { ids: [7], action: 'add', target_list_ids: [21], status: 'unconfirmed' });
});

test('subscribe: with our confirmation email, a new address is created on no list, added unconfirmed and sent ours', async () => {
  const bodies: Record<string, unknown> = {};
  const { calls, fetchFn } = fake({
    'POST /api/subscribers': (b) => ((bodies.created = b), [200, { data: { id: 9 } }]),
    'PUT /api/subscribers/lists': (b) => ((bodies.added = b), [200, { data: true }]),
    'POST /api/tx': (b) => ((bodies.tx = b), [200, { data: true }]),
  });
  assert.equal((await subscribe('a@b.org', { ...LM, confirmTemplateId: 12 }, fetchFn)).ok, true);
  assert.deepEqual(calls, ['POST /api/subscribers', 'PUT /api/subscribers/lists', 'POST /api/tx']);
  assert.deepEqual(bodies.created, { email: 'a@b.org', name: 'a', status: 'enabled', lists: [], attribs: { lang: 'en' }, preconfirm_subscriptions: false });
  assert.deepEqual(bodies.added, { ids: [9], action: 'add', target_list_ids: [21], status: 'unconfirmed' });
  assert.deepEqual(bodies.tx, { subscriber_id: 9, template_id: 12 });
});

test('subscribe: with our confirmation email, an existing subscriber is sent ours, not listmonk\'s', async () => {
  const { calls, fetchFn } = fake({
    'POST /api/subscribers': () => [409],
    'GET /api/subscribers': () => [200, { data: { results: [{ id: 7, status: 'enabled', lists: [] }] } }],
    'PUT /api/subscribers/lists': () => [200, { data: true }],
    'POST /api/tx': () => [200, { data: true }],
  });
  assert.equal((await subscribe('a@b.org', { ...LM, confirmTemplateId: 12 }, fetchFn)).ok, true);
  assert.deepEqual(calls, ['POST /api/subscribers', 'GET /api/subscribers', 'PUT /api/subscribers/lists', 'POST /api/tx']);
});

test('subscribe: a confirmation email listmonk refuses to send is reported', async () => {
  const { fetchFn } = fake({
    'POST /api/subscribers': () => [200, { data: { id: 9 } }],
    'PUT /api/subscribers/lists': () => [200, { data: true }],
    'POST /api/tx': () => [403, { message: 'permission denied' }],
  });
  assert.equal((await subscribe('a@b.org', { ...LM, confirmTemplateId: 12 }, fetchFn)).status, 502);
});

test('subscribe: a subscriber already confirmed on the list is left alone', async () => {
  const { calls, fetchFn } = fake({
    'POST /api/subscribers': () => [409],
    'GET /api/subscribers': () => [200, { data: { results: [{ id: 7, status: 'enabled', lists: [{ id: 21, subscription_status: 'confirmed' }] }] } }],
  });
  assert.equal((await subscribe('a@b.org', LM, fetchFn)).ok, true);
  assert.deepEqual(calls, ['POST /api/subscribers', 'GET /api/subscribers']);
});

test('subscribe: a failed confirmation email is reported', async () => {
  const { fetchFn } = fake({
    'POST /api/subscribers': () => [409],
    'GET /api/subscribers': () => [200, { data: { results: [{ id: 7, status: 'enabled' }] } }],
    'PUT /api/subscribers/lists': () => [200, { data: true }],
    'POST /api/subscribers/7/optin': () => [500],
  });
  assert.equal((await subscribe('a@b.org', LM, fetchFn)).status, 502);
});

test('subscribe: a blocklisted subscriber is left alone but gets the usual reply', async () => {
  const { calls, fetchFn } = fake({
    'POST /api/subscribers': () => [409],
    'GET /api/subscribers': () => [200, { data: { results: [{ id: 7, status: 'blocklisted' }] } }],
  });
  assert.equal((await subscribe('a@b.org', LM, fetchFn)).ok, true);
  assert.deepEqual(calls, ['POST /api/subscribers', 'GET /api/subscribers']);
});

test('subscribe: without an API user it uses the public API', async () => {
  const { calls, fetchFn } = fake({ 'POST /api/public/subscription': () => [200, { data: true }] });
  assert.equal((await subscribe('a@b.org', { ...LM, user: '', token: '' }, fetchFn)).ok, true);
  assert.deepEqual(calls, ['POST /api/public/subscription']);
});

test('subscribe: listmonk errors and network failures map to reader-facing replies', async () => {
  assert.equal((await subscribe('a@b.org', LM, fake({ 'POST /api/subscribers': () => [400] }).fetchFn)).status, 400);
  assert.equal((await subscribe('a@b.org', LM, fake({ 'POST /api/subscribers': () => [500] }).fetchFn)).status, 502);
  assert.equal((await subscribe('a@b.org', LM, async () => { throw new Error('offline'); })).status, 502);
});
