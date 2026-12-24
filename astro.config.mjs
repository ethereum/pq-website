import { defineConfig } from 'astro/config';
import tailwind from '@astrojs/tailwind';
import sitemap from '@astrojs/sitemap';
import mdx from '@astrojs/mdx';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import serviceWorker from './integrations/service-worker.mjs';
import seo, { sitemapLastmod } from './integrations/seo.mjs';
import i18n from './integrations/i18n.mjs';
import { readFileSync } from 'node:fs';

// Briefs that are only a playlist or a video (kind "Media") have pages but are not indexed: nothing on
// them to rank for. src/pages/briefs/[id].astro sets their noindex.
const MEDIA_BRIEFS = JSON.parse(readFileSync(new URL('./src/content/pqai/resources.json', import.meta.url), 'utf8'))
  .filter((r) => r.kind === 'Media').map((r) => `/briefs/${r.id}/`);

export default defineConfig({
  site: 'https://pq.ethereum.org',
  // Explainers are MDX; their math is rendered to HTML at build time, so no math engine runs in the browser.
  markdown: { remarkPlugins: [remarkMath], rehypePlugins: [rehypeKatex] },
  integrations: [
    tailwind(),
    mdx(),
    sitemap({
      // Explainer pages are drafts under review (noindex), so only the /learn/ index is listed, and only
      // while EXPLAINERS_ENABLED builds it (src/config/explainers.ts).
      filter: (page) => !page.includes('/design') && !page.includes('/dev/') && !page.includes('/arcade/') && !page.includes('/subscribed/') && !page.includes('/email/') && !/\/record\/$/.test(page) && !/\/learn\/.+\/$/.test(page) && !MEDIA_BRIEFS.some((b) => page.endsWith(b)),
      // <lastmod> from the last material content edit (integrations/seo.mjs).
      serialize: (item) => ({ ...item, lastmod: sitemapLastmod(item.url) }),
    }),
    serviceWorker(),
    seo(),
    // After seo(): writes the translated pages (dist/zh/, dist/es/) from the English ones (docs/i18n.md).
    i18n(),
  ],
});
