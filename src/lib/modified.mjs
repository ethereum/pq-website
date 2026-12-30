// The one rule for "when did this page's content last change", read by src/lib/seo.ts (the pages'
// JSON-LD, their Markdown, the feeds) and by integrations/seo.mjs (the sitemap's fallback). A rebuild
// never moves it: the build time is a separate field (`built_at`) wherever it is given.

/** @param {...(string | undefined)} dates The latest of some YYYY-MM-DD dates. */
export const latestDate = (...dates) => /** @type {string} */ (dates.filter(Boolean).sort().at(-1));

/** LAST_UPDATED, or for /updates/ and /resources/ the newest entry or published post they show, when that
 *  is later.
 *  @param {string} path The page's path on the site.
 *  @param {{ lastUpdated: string, entries: { date: string, future?: boolean }[], posts: { date: string }[] }} sources */
export function modifiedDate(path, { lastUpdated, entries, posts }) {
  const entry = latestDate(...entries.filter((e) => !e.future).map((e) => e.date));
  const post = latestDate(...posts.map((p) => p.date));
  if (path === '/updates/') return latestDate(lastUpdated, entry, post);
  if (path === '/resources/') return latestDate(lastUpdated, post);
  return lastUpdated;
}
