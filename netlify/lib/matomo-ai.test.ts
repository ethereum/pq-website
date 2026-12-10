// node --test netlify/lib/matomo-ai.test.ts (npm run test:edge)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildHit, hitUrl, matomoTime } from './matomo-ai.ts';

const req = (url: string, ua: string, method = 'GET') => new Request(url, { method, headers: { 'user-agent': ua } });
const res = new Response('x', { status: 200, headers: { 'content-length': '1' } });
const at = new Date(Date.UTC(2026, 11, 8, 9, 5, 7));

test('tracks AI assistants fetching pages, Markdown twins and llms files', () => {
  for (const path of ['/roadmap/', '/roadmap.md', '/llms.txt']) {
    const hit = buildHit(req(`https://pq.ethereum.org${path}`, 'Mozilla/5.0 (compatible; ChatGPT-User/1.0)'), res, 12.4, 45, at);
    assert.ok(hit, path);
    assert.equal(hit.url, `https://pq.ethereum.org${path}`);
    assert.equal(hit.idsite, 45);
    assert.equal(hit.cdt, '2026-12-08 09:05:07');
    assert.equal(hit.pf_srv, 12);
    assert.equal(hit.http_status, 200);
  }
  assert.ok(buildHit(req('https://pq.ethereum.org/', 'claude-user'), res, 1, 45, at), 'case-insensitive');
});

test('skips browsers, crawlers, assets and other methods', () => {
  assert.equal(buildHit(req('https://pq.ethereum.org/', 'Mozilla/5.0 Firefox/140.0'), res, 1, 45, at), null);
  assert.equal(buildHit(req('https://pq.ethereum.org/', 'GPTBot/1.1'), res, 1, 45, at), null);
  assert.equal(buildHit(req('https://pq.ethereum.org/og/roadmap.png', 'ChatGPT-User'), res, 1, 45, at), null);
  assert.equal(buildHit(req('https://pq.ethereum.org/api/briefs.json', 'ChatGPT-User'), res, 1, 45, at), null);
  assert.equal(buildHit(req('https://pq.ethereum.org/', 'ChatGPT-User', 'HEAD'), res, 1, 45, at), null);
});

test('hit URL', () => {
  const u = new URL(hitUrl('https://ethereumfoundation.matomo.cloud/', { idsite: 45, rec: 1, url: 'https://pq.ethereum.org/' }));
  assert.equal(u.pathname, '/matomo.php');
  assert.equal(u.searchParams.get('idsite'), '45');
  assert.equal(new URL(hitUrl('https://x.example/matomo.php', { rec: 1 })).pathname, '/matomo.php');
  assert.equal(matomoTime(new Date(Date.UTC(2026, 0, 2, 3, 4, 5))), '2026-01-02 03:04:05');
});
