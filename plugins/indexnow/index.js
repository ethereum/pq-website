// Tells IndexNow search engines (Bing, Yandex, Naver, Seznam and others share submissions) which
// pages exist after each production deploy, so changes are recrawled within hours instead of weeks.
// Sends every URL in the sitemap; the list is short. Runs only on production deploys and never fails
// the deploy. Protocol: https://www.indexnow.org/documentation
import { readFile } from 'node:fs/promises';
import path from 'node:path';

const HOST = 'pq.ethereum.org';

export const onSuccess = async ({ inputs, constants, utils }) => {
  if (process.env.CONTEXT !== 'production') return;
  try {
    const xml = await readFile(path.join(constants.PUBLISH_DIR, 'sitemap-0.xml'), 'utf8');
    const urlList = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    const res = await fetch('https://api.indexnow.org/indexnow', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({ host: HOST, key: inputs.key, keyLocation: `https://${HOST}/${inputs.key}.txt`, urlList }),
    });
    // 200 and 202 are both success (202: key validation pending).
    console.log(`IndexNow: ${urlList.length} URLs, HTTP ${res.status}`);
  } catch (err) {
    utils.status.show({ title: 'IndexNow', summary: `Not sent: ${err.message}` });
  }
};
