// /api/progress.json: progress towards the target, as the bar on /roadmap/ shows it (src/lib/progress.ts):
// how much is filled (0 to 1, set by hand and never shown as a number), the forks still to come, the
// next milestone and the target. Built with the site; the update emails draw their bar from it.
import type { APIRoute } from 'astro';
import { progress } from '../../lib/progress';
import { BUILD_TODAY } from '../../lib/pqai';

export const GET: APIRoute = async ({ site }) => {
  const body = { built: BUILD_TODAY, url: new URL('/roadmap/', site).href, ...(await progress()) };
  return new Response(JSON.stringify(body, null, 2), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
};
