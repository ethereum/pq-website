import { defineConfig } from 'astro/config';
import tailwind from '@astrojs/tailwind';
import sitemap from '@astrojs/sitemap';
import serviceWorker from './integrations/service-worker.mjs';

export default defineConfig({
  site: 'https://pq.ethereum.org',
  integrations: [
    tailwind(),
    sitemap({
      filter: (page) => !page.includes('/design') && !/\/(record|resources)\/$/.test(page),
    }),
    serviceWorker(),
  ],
});
