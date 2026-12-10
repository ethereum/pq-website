// Tells IndexNow search engines (Bing, Yandex, Naver, Seznam and others share submissions) which
// pages changed after a production deploy, so they are recrawled within hours instead of weeks.
// Before the deploy, the new sitemap is compared with the live one: pages that are new, whose
// <lastmod> moved, or that were removed (IndexNow learns of a removal by finding the 404) are
// submitted once the deploy succeeds. A deploy that changes no page submits nothing. If the live
// sitemap can't be read, every page is submitted. Runs on production deploys only and never fails the
// deploy. Protocol: https://www.indexnow.org/documentation
import { readFile } from 'node:fs/promises';
import path from 'node:path';

const HOST = 'pq.ethereum.org';
const SITEMAP = 'sitemap-0.xml';

/** URL -> lastmod */
const parse = (xml) => new Map([...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)].map(([, u]) => [u.match(/<loc>([^<]+)<\/loc>/)?.[1], u.match(/<lastmod>([^<]+)<\/lastmod>/)?.[1] ?? '']).filter(([u]) => u));

let pending = [];

export const onPostBuild = async ({ constants }) => {
  if (process.env.CONTEXT !== 'production') return;
  const next = parse(await readFile(path.join(constants.PUBLISH_DIR, SITEMAP), 'utf8'));
  let live = null;
  try {
    const res = await fetch(`https://${HOST}/${SITEMAP}`);
    if (res.ok) live = parse(await res.text());
  } catch {}
  if (!live) { pending = [...next.keys()]; return; }
  pending = [
    ...[...next].filter(([u, mod]) => live.get(u) !== mod).map(([u]) => u),
    ...[...live.keys()].filter((u) => !next.has(u)),
  ];
};

export const onSuccess = async ({ inputs, utils }) => {
  if (process.env.CONTEXT !== 'production') return;
  if (!pending.length) { console.log('IndexNow: no page changed, nothing sent'); return; }
  try {
    const res = await fetch('https://api.indexnow.org/indexnow', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({ host: HOST, key: inputs.key, keyLocation: `https://${HOST}/${inputs.key}.txt`, urlList: pending }),
    });
    // 200 and 202 (key validation pending) are success; anything else is shown on the deploy.
    if (res.status === 200 || res.status === 202) console.log(`IndexNow: ${pending.length} URLs, HTTP ${res.status}`);
    else utils.status.show({ title: 'IndexNow', summary: `HTTP ${res.status} for ${pending.length} URLs` });
  } catch (err) {
    utils.status.show({ title: 'IndexNow', summary: `Not sent: ${err.message}` });
  }
};
