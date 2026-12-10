// Each indexable page's share image, /og/<page>.png, drawn at build time (src/lib/og-card.ts) from
// the page's card text in src/lib/seo.ts.
import type { APIRoute, GetStaticPaths } from 'astro';
import { PAGE_IDS, PAGES, type PageId } from '../../lib/seo';
import { cardPng } from '../../lib/og-card';

export const getStaticPaths = (() => PAGE_IDS.map((id) => ({ params: { page: id } }))) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ params }) => {
  const p = PAGES[params.page as PageId];
  return new Response(new Uint8Array(await cardPng({ ...p.card, path: p.path })), { headers: { 'Content-Type': 'image/png' } });
};
