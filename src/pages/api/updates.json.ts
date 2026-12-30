// /api/updates.json: every entry on /updates/, newest first, as the page lists them (src/lib/updates.ts).
// Built with the site, so it is a snapshot of what is live. The update emails are built from it
// (scripts/newsletter/), so an entry reaches subscribers only once it is on the site.
import type { APIRoute } from 'astro';
import { allUpdates, CATS } from '../../lib/updates';
import { BUILD_NOW, BUILD_TODAY } from '../../lib/pqai';
import { pageModified } from '../../lib/page-modified';

export const GET: APIRoute = async ({ site }) => {
  const page = new URL('/updates/', site);
  const entries = (await allUpdates()).map((r) => ({
    id: r.id,
    category: r.cat,
    kind: CATS[r.cat],
    future: r.future,
    date: r.date,
    when: r.when,
    title: r.title,
    text: r.text,
    url: `${page.href}#${r.id}`,
    sources: r.src,
  }));
  const body = { built: BUILD_TODAY, built_at: new Date(BUILD_NOW).toISOString(), last_updated: await pageModified('updates'), url: page.href, entries };
  return new Response(JSON.stringify(body, null, 2), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
};
