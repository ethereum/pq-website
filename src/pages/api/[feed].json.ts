// JSON feeds of the site's data: /api/briefs.json, /api/dates.json, /api/events.json,
// /api/faq.json and /api/guidance.json (src/lib/export.ts). Built with the site, so each is a dated snapshot.
import type { APIRoute, GetStaticPaths } from 'astro';
import { FEEDS, type FeedName } from '../../lib/export';

export const getStaticPaths = (() => Object.keys(FEEDS).map((feed) => ({ params: { feed } }))) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ params }) =>
  new Response(JSON.stringify(await FEEDS[params.feed as FeedName](), null, 2), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
