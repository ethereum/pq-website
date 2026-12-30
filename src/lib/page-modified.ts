// The date a page gives as its last change, everywhere it gives one: the JSON-LD on the page, the
// "Last updated" line of its Markdown, and llms.txt. /updates/ and /resources/ also change when a PQAI
// post is published, as read from the blog's feed at build time.
import { announcements } from './announcements';
import { latestDate } from './modified.mjs';
import { modified, RECORD_MODIFIED, type PageId } from './seo';

export async function pageModified(id: PageId): Promise<string> {
  if (id !== 'updates' && id !== 'resources') return modified(id);
  return latestDate(modified(id), (await announcements())[0]?.date);
}
/** For what holds every page (llms.txt, llms-full.txt): the latest of them all. */
export const siteModified = async () => latestDate(RECORD_MODIFIED, await pageModified('updates'));
