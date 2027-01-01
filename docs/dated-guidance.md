# Dated guidance

An entry on `/for-you/` can end on a date: `until` in `src/content/pqai/personas.json` is the last day
(UTC) it shows. While it runs, `/updates/` links it. Builds after that day show its `after` text at the
same address, or leave it out if it has none.

The site is static, so the change needs a deploy on the day after `until`. On 8 January 2027 and
28 January 2027, trigger a deploy in Netlify (Deploys, Trigger deploy, Deploy site), or merge any PR to
main that day. Then check `/for-you/#operators-7-jan` (8 January) and that `#operators-26-jan` is gone
(28 January).

`npm run smoke` says when the public site was built before a change that is due.

`deadline` names the entry in `dates.json` the guidance is about. `/api/guidance.json` takes the exact time
from it, with the side of `until` the build is on (`dated.phase`) and what follows (`dated.then`).

Both sides are translated before the day comes. The build only shows one of them, so:

1. Build with the later date, `PQ_NOW=2027-01-08 npm run build`, then `npm run i18n -- status` and `apply`.
2. `npm run i18n -- prune` keeps the text of both sides, whichever one the build shows.
3. CI builds 7, 8 and 28 January 2027 and fails if one shows the wrong side, or if a dated card is
   untranslated while `/<code>/for-you/` is in the sitemap (`.github/workflows/copy-lint.yml`). Content
   PRs are English only and usually take every translated page below `MIN_COVERAGE` (each page carries
   every brief), so the check is off there and fails the next translation sync instead, until it
   translates both sides (`docs/i18n.md`). Both sides are translated before the day only if a
   translation sync merges in between. Update the dates when `until` changes or an entry is added.
