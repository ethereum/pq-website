import { defineConfig } from 'astro/config';
import tailwind from '@astrojs/tailwind';
import sitemap from '@astrojs/sitemap';
import mdx from '@astrojs/mdx';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import serviceWorker from './integrations/service-worker.mjs';
import seo, { sitemapLastmod } from './integrations/seo.mjs';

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
      filter: (page) => !page.includes('/design') && !page.includes('/dev/') && !/\/record\/$/.test(page) && !/\/learn\/.+\/$/.test(page),
      // <lastmod> from the last material content edit (integrations/seo.mjs).
      serialize: (item) => ({ ...item, lastmod: sitemapLastmod(item.url) }),
    }),
    serviceWorker(),
    seo(),
  ],
});
