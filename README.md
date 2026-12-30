# pq.ethereum.org

**PQAI27: Futureproof Ethereum.** The source of [pq.ethereum.org](https://pq.ethereum.org), the Ethereum Foundation's website on making Ethereum post-quantum secure and ready for the AI era: the plan, the progress, what changes for each kind of user, and the sources behind it all.

[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Built with Astro](https://img.shields.io/badge/built%20with-Astro-BC52EE.svg)](https://astro.build)
[![Good first issues](https://img.shields.io/github/issues/ethereum/pq-website/good%20first%20issue?label=good%20first%20issues)](https://github.com/ethereum/pq-website/labels/good%20first%20issue)

Contributions are welcome, whether you fix a typo, correct an outdated date, suggest a source or improve the code.

> **Looking for the protocol work itself?** This repository is only the website. The research and code live in [leanEthereum](https://github.com/leanEthereum), [ethereum/lean-sphincs](https://github.com/ethereum/lean-sphincs), the [EIPs](https://eips.ethereum.org) and the call records in [ethereum/pm](https://github.com/ethereum/pm).

## Contents

- [What is on the site](#what-is-on-the-site)
- [Ways to contribute](#ways-to-contribute)
- [Quick start](#quick-start)
- [How the content works](#how-the-content-works)
- [Making a change](#making-a-change)
- [Project structure](#project-structure)
- [For maintainers](#for-maintainers)
- [Review and credit](#review-and-credit)
- [Security, conduct and license](#security-conduct-and-license)

## What is on the site

| Page | What it covers |
|---|---|
| [Home](https://pq.ethereum.org/) | The short answer: where things stand, whether you need to do anything, why now |
| [The plan](https://pq.ethereum.org/plan/) | The target, upcoming dates, the fork sequence and what has to be done |
| [Updates](https://pq.ethereum.org/updates/) | Official announcements from the EF blog and a dated record of progress |
| [Transition](https://pq.ethereum.org/transition/) | What changes at each protocol layer, what it costs, how the lanes fit together |
| [What to do](https://pq.ethereum.org/for-you/) | Guidance by role: holders, wallets, apps, rollups, client teams and more |
| [Resources](https://pq.ethereum.org/resources/) | [Calendar](https://pq.ethereum.org/calendar/) (calls, events and milestones by week), [Events](https://pq.ethereum.org/events/), [Library](https://pq.ethereum.org/library/) (briefs, repositories, papers) and [Videos](https://pq.ethereum.org/videos/) |
| [FAQ](https://pq.ethereum.org/faq/) and [Glossary](https://pq.ethereum.org/glossary/) | Plain answers and definitions |

Every brief also has its own page at `/briefs/<id>/`. For agents and scripts there is [`/llms.txt`](https://pq.ethereum.org/llms.txt), which lists the rest: a Markdown twin of every page (in English, Chinese and Spanish), [`/events.ics`](https://pq.ethereum.org/events.ics), and JSON feeds of the [briefs](https://pq.ethereum.org/api/briefs.json), [dates and forks](https://pq.ethereum.org/api/dates.json), [guidance by role](https://pq.ethereum.org/api/guidance.json), [FAQ](https://pq.ethereum.org/api/faq.json), [events](https://pq.ethereum.org/api/events.json) and [updates](https://pq.ethereum.org/api/updates.json).

## Ways to contribute

| You want to | Do this |
|---|---|
| Fix something wrong or out of date | [Open a content correction](https://github.com/ethereum/pq-website/issues/new?template=content-correction.yml) with the page, the text and a source. Small sourced fixes can go straight to a pull request |
| Suggest a brief, paper, repository or page | [Open a request](https://github.com/ethereum/pq-website/issues/new?template=feature-request.yml) |
| Report something broken | [Open a bug report](https://github.com/ethereum/pq-website/issues/new?template=bug-report.yml) |
| Write code or improve the design | Pick a [good first issue](https://github.com/ethereum/pq-website/labels/good%20first%20issue) or any open issue. For anything large, comment first and agree the approach |
| Report a security problem | Not in a public issue. See [SECURITY.md](SECURITY.md) |

Read [CONTRIBUTING.md](CONTRIBUTING.md) before your first pull request. It is short.

## Quick start

You need [Node.js 24](.nvmrc) and npm. No accounts, secrets or environment variables.

```bash
git clone https://github.com/<your-username>/pq-website.git
cd pq-website
npm install
npm run dev            # http://localhost:4321
```

| Command | What it does |
|---|---|
| `npm run dev` | Starts the dev server |
| `npm run build` | Builds the site into `dist/`. Fails on an unknown brief, gate or claim id |
| `npm run preview` | Serves the production build |
| `npm run check` | Type-checks (also `npm run lint`) |
| `npm run lint:copy` | Checks the built copy against the style guide. Run it after `build` |
| `npm run test:faq` | Checks the built FAQ: every answer in the HTML, its headings, and the same questions in the JSON-LD, `/api/faq.json` and `/faq.md`. Run it after `build` |
| `npm run test:seo` | Checks the built site as search engines and agents get it: canonicals, languages, structured data, dates, links, Markdown twins and feeds, and that they all state the same plan. Run it after `build` |
| `npm run smoke` | Checks a deployed site's headers and formats, read-only: the public site, or the address you give it |
| `npm run ai:questions` | Writes a sheet for scoring what AI assistants answer ([docs/measurement.md](docs/measurement.md)) |
| `npm run test:edge` | Tests the Netlify edge functions. Only needed if you change `netlify/` |
| `npm run test:newsletter` | Tests the update email's plain-language checks. Only needed if you change `scripts/newsletter/` |

The build reads a few public feeds (the EF blog, call records). To build offline, set `PQAI_FEED=off`. The email sign-up needs production secrets, so the form does not work locally.

## How the content works

**Content is data, not markup.** Almost everything a reader sees comes from JSON files in [`src/content/pqai/`](src/content/pqai/), validated by the schemas in [`src/content.config.ts`](src/content.config.ts). Edit the data, and the pages update.

| To change | Edit |
|---|---|
| Briefs (the library, brief pages, brief counts) | `resources.json` |
| The dated record on /updates/ and the home timeline (past entries only) | `chronology.json` |
| Upcoming dates and the target (anything scheduled goes here, never in the record) | `dates.json`, `target.json` |
| Events | `events.json` |
| Roles on /for-you/ | `personas.json` |
| FAQ and glossary | `faq.json`, `glossary.json` |
| EF blog announcements (fallback when the feed is down) | `posts.json` |
| Navigation and the "Last updated" date | `src/config/site.ts` (maintainers bump the date) |

All copy follows [docs/content-style.md](docs/content-style.md), based on the [ethereum.org style guide](https://ethereum.org/contributing/style-guide/): plain and objective, sentence-case headings, day-first dates, no em dashes.

**Sourced facts only.** The site records what has been decided, published or scheduled. Every factual change needs a primary source: an EIP, a call record, a specification, a paper or an Ethereum Foundation blog post. Some text is protected (the original FAQ answers, the Cambridge archive and others). The list is in the style guide under "Scope".

## Making a change

1. **Fork** the repository and create a branch.
2. **Make one change** per pull request. Keep unrelated edits out.
3. **Run the checks:**
   ```bash
   npm run check && npm run build && npm run lint:copy
   ```
4. **Open a pull request** and fill in the template: summary, linked issue, sources for facts, screenshots for UI.
5. **Check the preview.** Netlify builds a preview of every pull request and links it in a comment. Previews from forks may wait for a maintainer to approve them.
6. **Review.** A maintainer may push small fixes to your branch. Once merged, `main` deploys to pq.ethereum.org automatically.

**Code conventions:** Astro 5, vanilla TypeScript islands (no client-side framework), Tailwind CSS 3. Use the design tokens in [`src/styles/global.css`](src/styles/global.css) rather than hard-coded colours or sizes. The site has one dark theme.

## Project structure

```text
src/
├── content/pqai/      # All site content as JSON (see "How the content works")
├── content.config.ts  # Content schemas (zod)
├── pages/             # One file per route: index, plan, updates, transition, for-you,
│                      # resources, events, library, videos, faq, glossary, briefs/, api/
├── components/        # Astro components; pqai/ holds the timeline, lane map, briefs
├── layouts/           # Page shells: base, page, mission
├── config/            # site.ts (nav, "Last updated"), feature flags
├── lib/               # Content loaders and helpers
├── assets/            # SVG illustrations, fonts
└── styles/global.css  # Design tokens and Tailwind directives
netlify/               # Edge functions (email sign-up, Markdown negotiation, analytics) and tests
scripts/               # Copy linter, newsletter release, maintenance scripts
docs/content-style.md  # The style guide
docs/dated-guidance.md # Guidance that ends on a date, and the build that removes it
netlify.toml           # Build, redirects and headers
```

<details>
<summary><strong>Design tokens</strong></summary>

| Token | Value | Use |
|---|---|---|
| `--bg` | `#171717` | Background |
| `--text` | `#e8e4dc` | Body text |
| `--text-secondary` | `#9a9590` | Secondary text |
| `--line` | `#302e2b` | Rules and borders |
| `--accent` | `#D587EA` | Accent |

Fonts: **Figtree** for headings and body, **JetBrains Mono** for labels, navigation and code.

| Width | Tailwind | Behaviour |
|---|---|---|
| < 480px | default | Stacked actions, smaller type |
| 768px+ | `md:` | Wider padding |
| 900px+ | none | Lane map and gate graph switch to grids |
| 1024px+ | `lg:` | Full navigation, side section dots |

</details>

## For maintainers

<details>
<summary><strong>Deploys</strong></summary>

Hosted on Netlify. `main` deploys to production. Every pull request gets a preview at `https://deploy-preview-<PR>--pq-website.netlify.app`. Build settings are in `netlify.toml` (`npm run build`, publish `dist`). Trigger a deploy when a new PQAI post goes out on the EF blog, so /updates/ picks it up.

</details>

<details>
<summary><strong>Explainers (hidden)</strong></summary>

Long-form explainers live in `src/content/explainers/` (MDX) but are not built until the EF blog announces them. Set `EXPLAINERS_ENABLED=true` in `netlify.toml` to build `/learn/`. While the flag is off, `/learn/*` redirects to /transition/ and explainer links point at their sources (`src/config/explainers.ts`).

</details>

<details>
<summary><strong>Update emails</strong></summary>

A weekly email with new /updates/ entries is built by `.github/workflows/newsletter.yml` and `scripts/newsletter/`, and sent through the EF's self-hosted listmonk. The sign-up forms (`src/components/pqai/Subscribe.astro`: in the footer, the /updates/ banner, a card where reading ends on briefs, /plan/ and /faq/, and a corner prompt once a reader has scrolled past a page's header) post to the edge function in `netlify/edge-functions/subscribe.ts`. Secrets live only in Netlify and in GitHub settings, never in the repository. Issues are left as drafts for a person to review before sending. An optional pass (`scripts/newsletter/plain.ts`) has the EF's inference service reword the entries in plain language; each rewrite is checked so it adds no number, date, name or decision, and falls back to the site's wording when it does. Setup and release details are in the header comments of those files.

</details>

<details>
<summary><strong>Analytics</strong></summary>

Matomo (site 45) runs on production only, with cookies off. Pages marked `noindex` are left out, unless they set `analytics` (`/arcade/`). The snippet in `src/layouts/BaseLayout.astro` sends the page view, outlinks and downloads (`enableLinkTracking`) and a heartbeat for time on page (`enableHeartBeatTimer`). `src/lib/analytics.ts` adds these events, with no personal data, query strings or typed text:

| Category | Action | Name | When |
|---|---|---|---|
| `click` | The id of the link's `section`, or `nav`, `footer`, `page` | Pathname and hash | A link to another page or section of this site |
| `click` | As above | The button's `data-track` value | A button marked `data-track` |
| `faq` | `open` | The item's id (`q-<slug>`) | An answer opened on /faq/ |
| `scroll` | `section` | The section's id | A homepage section reaches the middle of the screen, once per page view |
| `newsletter` | `subscribe` | The form (`footer`, `banner`, `card`, `prompt`), then the pathname | A sign-up form's request is accepted |
| `newsletter` | `prompt shown`, `prompt closed` | Pathname | The corner sign-up prompt first shows, or is closed, in a page view |
| `arcade` | `open` | The game's id (`towers` is Q-Day, `relock`, `defender`) | A game's dialog opens from the cabinet on /arcade/. It counts opens, not runs, finished games or people: "How to play" can come first, and Play again inside a game is not counted |

The edge function `netlify/edge-functions/matomo-ai-tracker.ts` records two things server-side, where the snippet can't see them:

- AI assistants that fetch pages for a user, which run no JavaScript, when `MATOMO_AI_TRACKER_ENABLED` is set.
- Clicks from the update email, which tracker blockers would hide (`netlify/lib/matomo-email.ts`), on pq.ethereum.org only. Each is an event: category `email`, action the issue's date, name the entry's id. Requests from headless browsers, bots, HTTP libraries and prefetches don't count; a scanner using a full browser with an ordinary user agent does. Each request with the email's campaign gets a response header, `x-pq-email-click` ("sent", or why it was skipped), and one line in the edge function log with the details and Matomo's reply. Matomo's spam protection drops tracking requests from cloud servers, so these are recorded only with `MATOMO_API_TOKEN` set in Netlify (secret, production, a token with write access to site 45): the click is then sent authenticated, with the reader's network (/24, or /48 for IPv6) in place of the edge server's address, and Matomo anonymizes it further. With `EMAIL_READER_KEY` also set in Netlify (secret, production, a random value of its own), each click carries a visitor id made from the issue's date, the reader's network (/24, or /64 for IPv6) and browser, hashed with that key, so one reader's clicks on one issue are one visitor while nothing links a reader from one issue to the next. Clicks from listmonk's public archive aren't counted, and the reviewers' test copy is filed as `<date>-test`. Each log line carries the request's Sec-Fetch headers, the evidence for any later scanner filter. Mail scanners that drive a full browser still get through; they show as one visitor opening many entries within seconds. `scripts/newsletter/clicks.ts` reports each issue's readers and clicks with those left out (`node scripts/newsletter/clicks.ts 2026-12-18`, or `--recent`, with `MATOMO_TOKEN`, a token with view access), and the weekly run adds it to its summary in a step of its own when the `newsletter` environment has the secret `MATOMO_TOKEN`.

</details>

<details>
<summary><strong>Offline support</strong></summary>

A service worker (`src/sw/sw.js`, built by `integrations/service-worker.mjs`) precaches the main pages. HTML is network-first; hashed assets and fonts are cache-first. Bump `GENERATION` when the caching strategy changes.

</details>

## Review and credit

| Area | Reviewed by |
|---|---|
| Facts, briefs, the record, dates | The EF Post-Quantum team |
| Design, components, code | The EF Digital Studio |

Reviews can take a few days. Everyone who has contributed is listed on the [contributors graph](https://github.com/ethereum/pq-website/graphs/contributors). Thank you.

## Security, conduct and license

- **Security:** report vulnerabilities privately through [GitHub](https://github.com/ethereum/pq-website/security/advisories/new). See [SECURITY.md](SECURITY.md). Protocol and client bugs go to the [Ethereum bug bounty](https://ethereum.org/bug-bounty/).
- **Conduct:** everyone taking part follows the [code of conduct](CODE_OF_CONDUCT.md).
- **License:** [MIT](LICENSE), for the code and the content alike. Third-party material keeps its own license: the fonts (SIL Open Font License) and the Matomo tracker code (`netlify/lib/LICENSE-matomo-tracker-cloudflare.txt`).
