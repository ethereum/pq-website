// The Markdown twin of each indexable page: /index.md, /roadmap.md and so on (src/lib/page-md.ts).
// Linked from each page as rel=alternate, and served in place of the HTML when a request prefers
// text/markdown (netlify/edge-functions/markdown.ts).
import type { APIRoute, GetStaticPaths } from 'astro';
import { PAGE_IDS, markdownPath, type PageId } from '../lib/seo';
import { pageMarkdown } from '../lib/page-md';

export const getStaticPaths = (() =>
  PAGE_IDS.map((id) => ({ params: { page: markdownPath(id).slice(1, -'.md'.length) }, props: { id } }))) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ props }) =>
  new Response(await pageMarkdown((props as { id: PageId }).id), { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
