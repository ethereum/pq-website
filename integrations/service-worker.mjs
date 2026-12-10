// Builds dist/sw.js from src/sw/sw.js once the static site has been generated.
// The precache list is every same-origin asset referenced by the offline pages,
// so visiting any page installs everything the homepage, the seven pages and /cambridge/ need offline.
import { createHash } from 'node:crypto';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { existsSync } from 'node:fs';

const OFFLINE_PAGES = ['/', '/for-you/', '/transition/', '/roadmap/', '/updates/', '/events/', '/videos/', '/learn/', '/learn/frame-transactions/', '/learn/leanvm/', '/library/', '/faq/', '/cambridge/'];
const EXTRA_ASSETS = ['/site.webmanifest', '/favicon.svg', '/favicon-32.png', '/icon-192.png', '/icon-512.png', '/apple-touch-icon.png'];

export default function serviceWorker() {
  return {
    name: 'pq-service-worker',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        const outDir = fileURLToPath(dir);
        const assets = new Set(EXTRA_ASSETS);
        const hash = createHash('sha256');

        // The /learn/ pages exist only while EXPLAINERS_ENABLED (src/config/explainers.ts).
        for (const page of OFFLINE_PAGES.filter((p) => existsSync(path.join(outDir, p, 'index.html')))) {
          const html = await readFile(path.join(outDir, page, 'index.html'), 'utf8');
          hash.update(html);
          for (const [, ref] of html.matchAll(/(?:href|src)="(\/(?:_astro|fonts)\/[^"?#]+)"/g)) assets.add(ref);
        }

        // Follow chunk imports inside bundled scripts (e.g. `import "./x.js"`).
        const queue = [...assets].filter((a) => a.endsWith('.js'));
        while (queue.length) {
          const file = queue.pop();
          const js = await readFile(path.join(outDir, file), 'utf8');
          for (const [, rel] of js.matchAll(/["'](\.\/[\w.-]+\.js)["']/g)) {
            const ref = path.posix.join(path.posix.dirname(file), rel);
            if (!assets.has(ref)) { assets.add(ref); queue.push(ref); }
          }
        }

        // Fonts are referenced from CSS, so precache them all.
        for (const font of await readdir(path.join(outDir, 'fonts'))) assets.add(`/fonts/${font}`);

        const assetList = [...assets].sort();
        hash.update(assetList.join('\n'));
        const template = await readFile(fileURLToPath(new URL('../src/sw/sw.js', import.meta.url)), 'utf8');
        hash.update(template);
        const version = hash.digest('hex').slice(0, 12);

        const sw = template
          .replace('__SW_VERSION__', version)
          .replace('__SW_PAGES__', JSON.stringify(OFFLINE_PAGES))
          .replace('__SW_ASSETS__', JSON.stringify(assetList, null, 2));
        await writeFile(path.join(outDir, 'sw.js'), sw);
        logger.info(`sw.js written (version ${version}, ${OFFLINE_PAGES.length} pages, ${assetList.length} assets)`);
      },
    },
  };
}
