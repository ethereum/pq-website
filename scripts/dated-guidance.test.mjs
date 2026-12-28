// Tests for scripts/dated-guidance.mjs. The runs use a site and a build hook on this machine.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { stale, plan } from './dated-guidance.mjs';

const P = [{ id: 'a', name: 'Before', until: '2027-01-07', after: { name: 'After' } }, { id: 'b', name: 'Later', until: '2027-01-27' }, { id: 'c', name: 'Always' }];
const old = { updates: '[Before](https://x/for-you/#a)\n[Later](https://x/for-you/#b)', forYou: '### Before\n### Later\n### Always\n' };

test('stale: nothing until the day after, then the old card, its link and the missing new one', () => {
  assert.deepEqual(stale(P, '2027-01-07', old), []);
  assert.equal(stale(P, '2027-01-08', old).length, 3);
  assert.deepEqual(stale(P, '2027-01-08', { updates: '[Later](https://x/for-you/#b)', forYou: '### After\n### Later\n' }), []);
  assert.equal(stale(P, '2027-01-28', { updates: '', forYou: '### After\n### Later\n' }).length, 1);
});

test('plan: a schedule acts only on its dates and only when needed; by hand it always builds', () => {
  const runOn = ['2027-01-08'];
  assert.equal(plan({ event: 'schedule', today: '2027-01-08', runOn, problems: ['x'] }), 'build');
  assert.equal(plan({ event: 'schedule', today: '2027-01-08', runOn, problems: [] }), 'none');
  assert.equal(plan({ event: 'schedule', today: '2028-01-08', runOn, problems: ['x'] }), 'skip');
  assert.equal(plan({ event: 'workflow_dispatch', today: '2026-12-30', runOn, problems: [] }), 'build');
});

/** Runs the script against a local site; `deploys`: whether the hook leads to a new build. */
async function run(env, { deploys = true, hookStatus = 200 } = {}) {
  let hooks = 0, builtAt = '2026-01-01T00:00:00.000Z';
  const server = createServer((q, s) => {
    if (q.url === '/hook-secret') { hooks++; if (deploys) builtAt = new Date(Date.now() + 5).toISOString(); s.writeHead(hookStatus); return s.end(); }
    s.end(q.url === '/api/events.json' ? JSON.stringify({ built_at: builtAt }) : '');
  }).listen(0, '127.0.0.1');
  await new Promise((r) => server.once('listening', r));
  const site = `http://127.0.0.1:${server.address().port}`;
  const child = spawn(process.execPath, [fileURLToPath(new URL('./dated-guidance.mjs', import.meta.url))], { env: { SITE: site, BUILD_HOOK: `${site}/hook-secret`, POLL_SECONDS: '0.05', WAIT_MINUTES: '0.01', ...env } });
  let out = '';
  child.stdout.on('data', (d) => { out += d; }); child.stderr.on('data', (d) => { out += d; });
  const code = await new Promise((r) => child.on('close', r));
  server.close();
  assert.ok(!out.includes('hook-secret'), 'the hook is never printed');
  return { code, out, hooks };
}

test('by hand: builds, and passes only once a newer build is live', async () => {
  const ok = await run({});
  assert.deepEqual([ok.code, ok.hooks], [0, 1], ok.out);
  const stuck = await run({}, { deploys: false });
  assert.equal(stuck.code, 1); assert.match(stuck.out, /::error::the new build was not live/);
});

test('a missing secret or a refused hook is an error', async () => {
  const none = await run({ BUILD_HOOK: '' });
  assert.deepEqual([none.code, none.hooks], [1, 0]); assert.match(none.out, /::error::the secret NETLIFY_BUILD_HOOK is not set/);
  const no = await run({}, { hookStatus: 404 });
  assert.equal(no.code, 1); assert.match(no.out, /did not accept the build hook \(HTTP 404\)/);
});

test('a schedule in another year does nothing', async () => {
  const r = await run({ EVENT: 'schedule', RUN_ON: '1999-01-08' });
  assert.deepEqual([r.code, r.hooks], [0, 0]); assert.match(r.out, /nothing done/);
});
