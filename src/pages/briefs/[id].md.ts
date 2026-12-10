// Each brief page's Markdown twin: /briefs/<id>.md (src/lib/page-md.ts).
import type { APIRoute, GetStaticPaths } from 'astro';
import { pqai } from '../../lib/pqai';
import { briefMarkdown } from '../../lib/page-md';

export const getStaticPaths = (async () => (await pqai()).resources.map((r) => ({ params: { id: r.id } }))) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ params }) =>
  new Response(await briefMarkdown(params.id!), { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
