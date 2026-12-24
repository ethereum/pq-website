import { test } from 'node:test';
import assert from 'node:assert/strict';
import { confirm, unsubscribe, isUuid, MESSAGES, type Listmonk } from './subscription.ts';

const SUB = '3f1c2a8e-5b6d-4e7f-8a9b-0c1d2e3f4a5b';
const CAMP = 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d';
const LM: Listmonk = { url: 'https://lm.test', listUuid: 'b0cd2f94-6d26-402c-a8e6-0bef71185e84' };

// A fake listmonk: records each call (method, path, form body, forwarded address) and answers `status`.
function fake(status: number) {
  const calls: { key: string; form: string; ip: string | null }[] = [];
  const fetchFn = async (url: string, init: RequestInit = {}) => {
    const h = new Headers(init.headers);
    calls.push({ key: `${init.method} ${new URL(url).pathname}`, form: String(init.body ?? ''), ip: h.get('x-forwarded-for') });
    return new Response('<html></html>', { status });
  };
  return { calls, fetchFn };
}

test('isUuid: only canonical UUIDs', () => {
  assert.equal(isUuid(SUB), true);
  for (const v of ['', 'abc', `${SUB}/../x`, `${SUB}?l=1`, 42, undefined]) assert.equal(isUuid(v), false, String(v));
});

test('confirm: posts to listmonk\'s opt-in endpoint for our list only, with the reader\'s address', async () => {
  const { calls, fetchFn } = fake(200);
  assert.deepEqual(await confirm(SUB, LM, fetchFn, '203.0.113.5'), { ok: true, status: 200, message: '' });
  assert.deepEqual(calls, [{ key: `POST /subscription/optin/${SUB}`, form: `confirm=true&l=${LM.listUuid}`, ip: '203.0.113.5' }]);
});

test('unsubscribe: posts to listmonk\'s unsubscribe endpoint for that campaign, never the blocklist', async () => {
  const { calls, fetchFn } = fake(200);
  assert.equal((await unsubscribe(CAMP, SUB, LM, fetchFn)).ok, true);
  assert.deepEqual(calls, [{ key: `POST /subscription/${CAMP}/${SUB}`, form: '', ip: null }]);
});

test('a malformed link never reaches listmonk', async () => {
  const { calls, fetchFn } = fake(200);
  assert.equal((await confirm('../../api/lists', LM, fetchFn)).message, MESSAGES.invalid);
  assert.equal((await unsubscribe(CAMP, 'x', LM, fetchFn)).message, MESSAGES.invalid);
  assert.equal((await unsubscribe('x', SUB, LM, fetchFn)).message, MESSAGES.invalid);
  assert.deepEqual(calls, []);
});

test('listmonk errors and network failures map to reader-facing replies', async () => {
  assert.equal((await confirm(SUB, LM, fake(404).fetchFn)).message, MESSAGES.invalid);
  assert.equal((await confirm(SUB, LM, fake(500).fetchFn)).message, MESSAGES.down);
  assert.equal((await unsubscribe(CAMP, SUB, LM, fake(429).fetchFn)).message, MESSAGES.down);
  assert.equal((await confirm(SUB, LM, async () => { throw new Error('offline'); })).message, MESSAGES.down);
});
