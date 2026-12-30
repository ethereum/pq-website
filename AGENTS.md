# AGENTS.md: pq.ethereum.org

The website of the Ethereum Foundation's Post-Quantum team: a static Astro 5 site (vanilla TypeScript
islands, Tailwind 3, MDX explainers) deployed on Netlify, with a few edge functions. Scripts are in
`package.json`; the project structure and how each part works are in `README.md`. This file holds the
conventions you can't see from the code.

## Content

- Content is data. Briefs, the record, dates, events and roles are JSON in `src/content/pqai/`,
  validated by `src/content.config.ts`. Edit the data, not the components. An unknown brief or claim
  id fails the build.
- The record (`chronology.json`) is past news only: what happened and when. Never add an entry dated
  in the future, such as an upcoming call or a scheduled decision. A scheduled item goes in
  `dates.json` or `events.json`; it gets a record entry once it has happened, with its outcome.
- A brief's `status` has to agree with the rest of the brief. When you add or change an `update`, or
  sync new content into a brief, reread its `status` (and its `flag` and `next`) and change it if the
  news has settled, replaced or closed what it describes. A brief whose update says the question is
  decided cannot still read "Open debate".
- Every factual change needs a primary source. Never add a date, number, decision or attribution from
  memory.
- All reader-facing copy follows `docs/content-style.md`. No em dashes, sentence-case headings,
  day-first dates. `npm run lint:copy` checks what a script can check; it reads `dist/`, so build first.
- Protected text is never edited directly: the 14 original FAQ answers (`src/data/faq.ts`), the FAQ
  disclaimer, the original Overview and Protocol layers text, `/cambridge/` and the explainer drafts.
  Write suggestions in `content-review/suggestions.md`. The list is in `scripts/copy-protected.mjs`.
- The homepage timeline's devnets step (`RECENT` in `src/components/pqai/HomeProgress.astro`) is
  protected too: it reads "Post-quantum devnets live" and stays that length. Never lengthen or reword
  it in a content sync.
- The plan diagram on `/plan/` is exempt from the primary-source rule and protected: its columns,
  dates, tracks, marker, boxes and their text (the `PATH_*` data in `src/data/pq-path.ts`) are set by
  the team and are in flux, from the team's annotations and feedback and not from published sources.
  Never add to, remove from or reword it in a content sync or a review pass; it changes only when the
  team asks. The devnet table in the same file (`DEVNETS`) is not exempt.
- Leave `LAST_UPDATED` in `src/config/site.ts` alone unless asked: it marks material content edits.
- Pages are translated after the build into `/zh/` and `/es/` (`docs/i18n.md`). Copy a script shows
  lives in `src/lib/ui-text.ts` (read with the page global `pqUi()`) or in a `data-t-*` attribute, never in a string
  literal. Never edit `i18n/tm/*.json` except through `npm run i18n -- apply`.
- `llms.txt`, `llms-full.txt` and the Markdown twins of the pages are built from the page sources
  (`src/lib/llms.ts`, `src/lib/page-md.ts`). A new page needs its Markdown twin. What they say about the current plan comes from
  `src/lib/plan-status.ts` and `src/lib/guidance.ts`, which read the same data as the pages: never
  write a fork, date or client version into them.
- Published links keep working. A question whose wording changes in `faq.json` gets its old wording in
  `aliases`, so its old `#q-` link still opens it.
- A page's modification date comes from `src/lib/modified.mjs` everywhere it is shown.

## Code

- No client-side framework. Interactivity is vanilla TypeScript in Astro `<script>` blocks.
- Use the tokens: colors and type sizes are CSS custom properties in `src/styles/global.css`, mapped in
  `tailwind.config.mjs`. No hard-coded sizes or colors. There is one theme.
- Navigation, the footer's sitemap and the llms files all read `src/config/site.ts`. Add a page there.
- The explainers build only with `EXPLAINERS_ENABLED=true`. Code that links to `/learn/` must work
  with the flag off (`src/config/explainers.ts`).
- Edge functions live in `netlify/edge-functions/`, with their logic and tests in `netlify/lib/`. They
  read environment variables through `Netlify.env`. No secret belongs in the repository.

## Checks

```bash
npm run check                           # astro check
npm run build && npm run lint:copy      # build, then the copy lint
npm run test:faq                        # the built FAQ, as a crawler gets it
npm run test:llms                       # every llms-full.txt section links an id its page renders
npm run test:calendar                   # two things on one day both show, in the built calendar and calendar.md
npm run test:seo                        # what search engines and agents get, and that it all agrees
npm run test:edge                       # tests for netlify/lib
```

Set `PQAI_FEED=off` to build without the network, and `PQ_NOW=2027-01-08` to build as if on that day
(dated guidance, `docs/dated-guidance.md`). `npm run smoke` checks a deployed site (`docs/measurement.md`).
