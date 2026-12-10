# Brief pages: prototype for review

Branch `pqai-seo-briefs` (stacked on `pqai-seo`). A change to how briefs are presented, so it needs
the PQ team's agreement before it merges.

## What changes

- **Every brief gets its own page,** `/briefs/<id>/` (56 pages, e.g. `/briefs/eip8141/`). The page shows
  the dialog's main fields in the same order and type, and adds the summary ahead of the detail when
  the two differ: the claim, the title (now the H1), status, lane
  and date, the text, the update and caveat, what would move it forward, the author and sources, and
  where the brief appears on the site. A breadcrumb leads back to Resources and the Library.
- **The dialog stays.** Every chip and brief link on the site still opens it on a plain click. Their
  `href` now points at the brief's page instead of `/library/#brief-<id>`, so a new tab, a reader
  without JavaScript, a search crawler or an AI agent lands on a real page. Existing `#brief-<id>` links
  still open the dialog when JavaScript runs.
- **The dialog ends on a "See full page" button** (bottom right), the permanent link to share. Save is
  out of the dialog; briefs are still saved from their rows in the library index.
- Each page has its own title (the brief's title), a meta description from the summary, structured data
  (WebPage, with the brief's source as `isBasedOn`, and a breadcrumb trail), and a Markdown twin at
  `/briefs/<id>.md` that the edge function serves to agents asking for Markdown.
- `/briefs/` redirects to the library's index.

## Why

The briefs are the site's most specific content: 19 numbered EIP-related briefs and one unnumbered EIP
draft, the fork names, the papers. They already appear in the library, in /library.md and in the JSON
export, but none has a URL of its own, so a search engine or answer engine cannot link to or rank one
brief. EIP and fork
names have real search volume, mostly outside the US: EIP-7702 1,300 a month worldwide, Fusaka 1,400,
Glamsterdam 1,100, EIP-8141 200 (content-review/seo-keywords.md). The site's 11 main pages carry 149 brief links, which now point at
these pages.

## Decided (10 Dec 2026)

- **No Save button on the page or in the dialog.** Briefs are saved from their rows in the library index.
- **No per-brief share image.** Brief pages use the site image (`og-pqai27.jpg`).
- **The four Media briefs** (`yt-pqts`, `yt-interop`, `yt-lean`, `pq-video`: a playlist or a video
  each) keep their pages for the links that lead to them, but are `noindex` and left out of the
  sitemap: there is nothing on them to rank for.
