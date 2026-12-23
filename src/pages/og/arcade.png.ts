// The arcade's share image, /og/arcade.png, drawn at build time (src/lib/og-card.ts) as the other
// pages' are. The arcade is not indexed, so it is not one of src/lib/seo.ts's PAGES; its card text
// is ARCADE there.
import type { APIRoute } from 'astro';
import { ARCADE } from '../../lib/seo';
import { cardPng } from '../../lib/og-card';

export const GET: APIRoute = async () =>
  new Response(new Uint8Array(await cardPng({ ...ARCADE.card, path: ARCADE.path })), { headers: { 'Content-Type': 'image/png' } });
