# pq.ethereum.org

PQAI27: Futureproof Ethereum. The website of the Ethereum Foundation's Post-Quantum team (formerly "Post-Quantum Ethereum"), covering post-quantum and AI-era Ethereum. Built with Astro and Tailwind CSS, and deployed on Netlify.

**Live:** https://pq.ethereum.org

## Setup

```bash
# Install dependencies
npm install

# Start dev server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview

# Type-check (also run as `npm run lint`)
npm run check
```

Requires **Node.js 24** (see `.nvmrc`).

Dev server runs at `http://localhost:4321`.

## Project structure

```
src/
├── assets/svg/          # Animated SVG illustration components
│   ├── OrbitalHero      # Hero orbital animation (CSS keyframes)
│   ├── LockIllustration  # Scroll-driven lock closing animation (JS)
│   ├── TimelineSvg      # Fork sequence timeline on /plan/ (CSS + SMIL)
│   └── MeshNetwork      # Traveling node scanner (JS interval)
├── components/          # Reusable Astro components
│   ├── BaseHead         # <head> meta, OG, fonts, structured data
│   ├── Nav              # Top bar: The plan, Updates, Transition, Resources, FAQ and the "What to do" button,
│   │                    # and a full-screen sheet below 1024px; pages in src/config/site.ts
│   ├── SideNav          # Fixed left section indicators (desktop)
│   ├── Footer           # Sitemap (every page, in three columns), then external links
│   ├── SectionLabel     # Mono uppercase section label
│   ├── FadeIn           # Scroll fade-in wrapper
│   ├── FaqItem          # Accordion FAQ item
│   ├── FaqCategory      # FAQ category heading
│   ├── LayerItem        # Protocol layer block
│   ├── ResourceItem     # Resource link row
│   ├── BlogPostCard     # Blog listing card
│   ├── Redirect         # Stub for a moved page (keeps the #fragment)
│   └── pqai/            # PQAI27 components: page header, hero timeline, why-now band,
│                        # record, lane map, gates, dates, brief index and brief dialog (vanilla TS islands)
├── config/
│   ├── site.ts          # "Last updated" date; NAV_GROUPS (menus, rows, descriptions, icons), FOR_YOU
│   └── cambridge.ts     # Cambridge workshop settings
├── content/blog/        # Markdown blog posts (6 posts, currently hidden)
├── content/pqai/        # PQAI27 content as JSON collections (schemas in content.config.ts)
├── content/explainers/  # Explainers in MDX (long ones split into _<slug>/ partials)
├── data/                # Static typed data (the 14 original FAQ answers, resource links, nav)
├── lib/                 # pqai.ts (collection loader), glyphs.ts (claim marks), saved.ts (saved briefs)
├── layouts/
│   ├── BaseLayout       # HTML shell + theme init script
│   ├── PageLayout       # Nav + Footer + fade-in observer
│   ├── MissionLayout    # Nav + side section indicator + Last updated + Footer + brief dialog
│   └── BlogPostLayout   # Blog post with back nav + prose styles
├── pages/
│   ├── index.astro      # Homepage: verdict hero, do I need to do anything, layer status, why now, done before, latest, closing action
│   ├── for-you.astro    # What it means for each kind of reader (14 personas in 6 groups)
│   ├── learn/           # Explainers: [...index].astro and [slug].astro, built only with EXPLAINERS_ENABLED
│   ├── transition.astro # Overview, protocol layers, what it will cost, lane map
│   ├── plan.astro       # H1 2027 target, upcoming dates, fork sequence, what has to be done
│   ├── updates.astro    # Official announcements (EF blog feed), record since 7 Sep 2026, trade-offs
│   ├── events.astro     # Cambridge workshop, calls and talks
│   ├── videos.astro     # Playlists, Cambridge recordings
│   ├── library.astro    # Brief index, repositories and papers, sources last verified
│   ├── record.astro     # Redirects to /updates/
│   ├── resources.astro  # Events, documents and videos on one page
│   ├── faq.astro        # Six PQAI answers + the fourteen original answers
│   ├── cambridge.astro  # Workshop archive
│   └── 404.astro
└── styles/global.css    # CSS variables (design tokens) + Tailwind directives
```

## Design tokens

All colors are CSS variables on `:root`, referenced by Tailwind config. One style: there is no light
theme and no theme switch.

| Token | Value |
|-------|-------|
| `--bg` | `#171717` |
| `--text` | `#e8e4dc` |
| `--text-secondary` | `#9a9590` |
| `--line` | `#302e2b` |
| `--dot` | `#232120` |
| `--accent` | `#D587EA` |

### Fonts

- **Figtree**: headings (900) and body text
- **JetBrains Mono**: labels, nav, code

## Pages

| Route | Menu / name | Contents |
|-------|-------------|----------|
| `/` | Home | Verdict hero with three dated facts, "Do I need to do anything?" (the holder answer and the six reader groups), "Where each layer stands", the "Why now" band, "We've done this before", the three latest entries, a closing action |
| `/for-you/` | For you (the solid button in the top bar) | A picker of six groups (filterable by urgency: Act now, Prepare, Watch), a sticky bar of group names, then one collapsible row per role: what changes, what to do now, how it works and what to read. `/for-you/#<role>` opens a role |
| `/transition/` | Learn / What is changing | Overview, protocol layers (execution, consensus, data, code) with brief chips, what it will cost, lane map |
| `/plan/` | The plan | H1 2027 target, upcoming dates, fork sequence, what has to be done (G1 to G9) |
| `/updates/` | Progress / Updates | Official announcements (the PQAI series on the EF blog, read from its feed), record from 7 September 2026 with a density strip, trade-offs being worked through (attributed views) |
| `/events/` | Progress / Events | Cambridge workshop, then calls and talks (upcoming before past) |
| `/videos/` | Resources / Videos | Three playlists, Cambridge workshop recordings |
| `/learn/` | Learn / Explainers | Explainers: one row per explainer with its figure, what you need first and reading time. `/learn/frame-transactions/` and `/learn/leanvm/` are drafts under review (noindex). Built only with `EXPLAINERS_ENABLED=true`; until then `/learn/*` redirects to `/transition/` |
| `/library/` | Resources / Library | Resource links, brief index, ways to get involved by role, sources last verified (collapsed) |
| `/faq/` | Learn / FAQ | Disclaimer, six PQAI answers, the fourteen original answers |
| `/cambridge/` | Progress / Events (archive) | Workshop archive |

Old homepage anchors (`/#overview`, `/#layers`, `/#roadmap`, `/#resources`, `/#faq`) redirect to
these pages, as do `/#brief-<id>` and `/#gate-<id>`. `/record/` 301s to `/updates/`
(netlify.toml), keeping the fragment.

Deep links: `/library/#brief-<id>` opens a brief. (`/plan/#gate-<id>` selected a gate; the gates are off the plan page while they are reworked.)

## Editing PQAI27 content

All new content is JSON in `src/content/pqai/`, validated by the zod schemas in
`src/content.config.ts`. Edit the data, not the components. The build fails if a brief, gate or
claim id doesn't exist.

- **Briefs:** `resources.json`. The brief count shown on the site is computed from this file.
- **Record, dates, events:** `chronology.json`, `dates.json`, `events.json`.
- **Homepage timeline:** drawn from the same files at build time. A record entry with a `key` label is
  marked and labeled under "So far"; dated events (with their `short` label) sit under "Ahead" until
  they pass. The H1 2027 target is the `Target` row in `dates.json`.
- **For you roles:** `personas.json`. Each role has an `urgency` (act, prepare, watch), brief ids (an
  unknown id fails the build) and optional explainer links. Drawings are in `src/lib/role-glyphs.ts`.
- **Official announcements:** read from the EF blog feed at build time (`src/lib/announcements.ts`).
  `posts.json` is the fallback used when the feed can't be read: list published posts only, each with
  a `title`, `date` (YYYY-MM-DD) and `url`; the build fails on a malformed entry. Set `PQAI_FEED=off` to build without the network.
- **Gates:** `gates.json` and `ends.json`. Graph edges are computed from `deps`.
- **Progress bar:** the steps on `/plan/` (latest done, next milestone, what is expected after it,
  target) are in `src/lib/progress.ts`; the next milestone and the target's date come from `dates.json`.
  The update emails show the same steps.
- **Research check date:** `research.json`. It stays as is until someone rechecks the research.
- **"Last updated":** `src/config/site.ts`. Bump it on material content edits only.
- **Original FAQ answers:** these stay in `src/data/faq.ts`, unchanged.

## Content style

All reader-facing copy follows [docs/content-style.md](docs/content-style.md), which is based on the
ethereum.org style guide. `npm run lint:copy` checks the rules a script can check. It reads the built
pages in `dist/`, so run it after `npm run build`:

```bash
npm run build
npm run lint:copy
```

## Explainers

The explainers are hidden until the EF blog announces them. They build only when
`EXPLAINERS_ENABLED=true` is set at build time (`netlify.toml` sets it to `"false"`); the source,
figures and tests stay in the repo. While the flag is off, `/learn/` and both explainer pages are not
built or listed in the sitemap, "Explainers" leaves the menus, the footer and the homepage, and each
"How it works" link points at its source instead (`src/config/explainers.ts`). `netlify.toml` sends
`/learn/*` to `/transition/` with a 301 that is not forced, so it stops applying once the pages are
built again.

To turn them on:

1. Set `EXPLAINERS_ENABLED = "true"` in `netlify.toml` (or the Netlify site settings).

`llms.txt` and `llms-full.txt` are built from the page sources (`src/lib/llms.ts`), so the
Explainers line comes back with the menu.

Each explainer is one MDX file in `src/content/explainers/`. The frontmatter holds the title,
statement, "You need" / "You will learn", reading time, header figure, status and the keywords that
match a PQAI post on the EF blog (`announce`). The body uses a few components from
`src/components/explainer/`:

- `<Section n={1} id="today" title="…">`: numbered sections. Write the three attributes in that order;
  the section nav is read from them. `collapsed` folds a section under its heading.
- `<Figure id="fig-…" n={1} label="…">caption</Figure>`: a numbered figure. Its drawing comes from
  `src/components/explainer/<slug>/figures*.ts`, which find figures by id.
- `<Box kind="definition|rule|theorem|example|warning">`, `<Check q="…">answer</Check>`, `<InkKey>`, `<FurtherReading>`.

Math is written as `$…$` and `$$…$$` and rendered at build time by KaTeX. The figures run on
`src/lib/explainer-runtime.ts`, ported from the authors' drafts. There is one ink, and each draft
colour is mapped to a line treatment with `setInk()` at the top of the explainer's figure script.

The isometric figures (explainer headers, the `/transition/` header) are SVG built at build time in
`src/components/explainer/iso/IsoFigure.astro` with the helpers in `src/lib/iso.ts`.

## How this site stays current

Official announcements come from the Ethereum Foundation blog. The PQAI series is published there,
and `/updates/` lists and links each post from the blog's feed (`https://blog.ethereum.org/en/feed.xml`),
read at build time. The site never reprints a post. When a post changes a fact (a date, a target, a
decision), the matching copy on this site is updated in the same week and cites the post. Netlify
rebuilds on every deploy, so trigger a deploy when a new post goes out.

## Update emails

Readers can sign up for a weekly email with the new entries from `/updates/` and where the
plan stands. Each issue is built automatically and left as a draft in listmonk until someone reads
the test copy and starts it. Every entry has already been reviewed on its way into `chronology.json`
(or comes from the EF blog or Ethlabs feeds, as on `/updates/`), and the copy around the entries is
fixed.

- **Mailing list:** [listmonk](https://listmonk.app) (FLOSS, self-hosted by the EF at
  `listmonk.ethereum.org`). The "PQAI27 updates" list is private, with single opt-in: readers are
  subscribed at once, with no confirmation email (`NEWSLETTER_DOUBLE_OPTIN` in
  `src/config/newsletter.ts` must match the list).
- **Sign-up:** `src/components/pqai/Subscribe.astro`, in the footer and on `/updates/`
  (`NEWSLETTER_LIST_UUID=off` in Netlify hides it). The form posts to `/api/subscribe`
  (`netlify/edge-functions/subscribe.ts`, logic in `netlify/lib/subscribe.ts`), which adds the
  reader through listmonk's API and answers on the page. The list being private, listmonk's own
  public sign-up can't be used to go around it. Against scripted sign-ups: a proof-of-work
  challenge the browser solves while the reader types (so the form needs JavaScript), a minimum of
  2 seconds between loading the challenge and sending, a hidden trap field, and a Netlify rate
  limit of 10 requests a minute per IP. Netlify secrets: `SUBSCRIBE_POW_KEY` (any long random
  string), `LISTMONK_SUBSCRIBE_USER` and `LISTMONK_SUBSCRIBE_TOKEN` (a listmonk API user that can
  add subscribers to the list). Without them the form answers that sign-up isn't working.
- **Data:** `/api/updates.json` (every row of `/updates/`) and `/api/progress.json` (the steps on
  the `/plan/` bar), built with the site. An entry reaches subscribers only once it is live.
- **Release:** `.github/workflows/newsletter.yml` runs `scripts/newsletter/release.ts` every Tuesday. It
  makes at most one issue every 7 days, and none when nothing is new. It creates the campaign in
  listmonk as a draft and sends a test copy to the reviewers. Someone reads it and starts it in
  listmonk, or deletes it (the next weekly run makes it again); no new issue is made while a draft
  waits. With the repository variable `NEWSLETTER_AUTO_SEND=true`, the release instead schedules the
  send 12 hours later, and an issue goes out unless someone unschedules or deletes it during the
  hold.
- **Privacy:** no tracking pixel and no redirected links; the release refuses a template that has
  either. Links to this site carry Matomo campaign parameters (`mtm_campaign=pqai-updates`), so visits
  from an email are counted with the site's other visits, cookieless. listmonk reports the list's size.
- **Template:** `scripts/newsletter/campaign-template.html`, installed in listmonk once.
- **Setup (once):** `scripts/newsletter/setup.ts`, with an admin's listmonk API user and token in a
  file outside the repository (`chmod 600`). Read-only by default; `--apply` makes the list (and a
  private one for the reviewers' test copies), installs the template, and creates an API user that
  can only run the release (its token goes to `~/.config/pq-website/listmonk-newsletter.env`, never
  to the terminal). It prints the ids for Netlify and GitHub.

```bash
node --env-file=$HOME/.config/pq-website/listmonk.env scripts/newsletter/setup.ts           # check
node --env-file=$HOME/.config/pq-website/listmonk.env scripts/newsletter/setup.ts --apply   # make
```

- **Preview:** `/dev/newsletter/` shows the email built from the current data. Or build one locally:

```bash
npm run build
node scripts/newsletter/release.ts --dry-run --from dist   # writes newsletter-out/preview.html
```

## Blog

The blog is hidden for now. There are no published posts yet, and the `/blog`
routes and the nav link have been removed.

Draft posts still live in `src/content/blog/` as markdown with frontmatter:

```yaml
title: "Post Title"
date: "2026-03-15"
excerpt: "Short description."
tags: ["Tag1", "Tag2"]
draft: false
```

To re-enable the blog, restore the route pages under `src/pages/blog/`
(`index.astro` listing + `[...slug].astro` post pages) and add the `Blog`
link back to `src/data/nav.ts` and `src/components/Nav.astro`. The
`BlogPostCard`, `BlogPostLayout`, and content collection config are still in
place.

## Cambridge workshop agenda

The workshop ran 10 to 12 October 2026 and is over. `/cambridge` is now a static archive: the
agenda lives in `src/data/cambridge-agenda.ts` and the build reads nothing from the network.

- The committed data is the final state of the organisers' sheet, frozen on 13 October 2026 from
  sheet hash `219bd7bd0106` (52 sessions). Edit that file to change the published agenda.
- Event dates and the header button flag are in `src/config/cambridge.ts`.
- `/cambridge` still links out to the source spreadsheet, read-only via `sheetViewUrl`. That link is
  the page's only remaining external dependency; it breaks if the sheet is ever deleted or unshared.

### Re-importing from a sheet

`src/lib/sheet-agenda.ts` still holds the CSV parser, now used on demand rather than at build time:

```
npx tsx scripts/freeze-agenda.ts
```

That fetches the sheet named in `src/config/cambridge.ts`, parses it, and rewrites
`src/data/cambridge-agenda.ts` in place. Review the diff and commit it. The sheet must be shared as
"anyone with the link can view", and the script refuses to write if the fetch or parse fails, so a
bad run can't silently blank the agenda.

Sheet conventions the parser relies on: one row per 30 minutes with a time range in the first
column; "welcome", "keynote", "workshop" or "debriefs" start a session, with its speakers and title
on the same or following rows; "—" means nothing runs in that room; "(idea)" before a title marks an
idea talk; a name alone in the first room ("lunch", "coffee", "dinner (Venue)") is a break; untimed
rows after a dinner are dinner keynotes.

### Live-sync machinery (removed)

While the workshop was running, three things could rebuild the site from the sheet: a "Refresh
agenda" button on `/cambridge`, a `Website > Publish agenda` menu item inside the sheet, and a
GitHub Actions cron job. All three went through a Netlify build hook. They were removed on
13 October 2026 along with the hook, its Netlify environment variable and the `NETLIFY_BUILD_HOOK`
repository secret. If the workshop runs again, rebuild them from this file's history rather than
leaving a long-lived build hook in place.

## Responsive breakpoints

| Width | Tailwind | Behavior |
|-------|----------|----------|
| < 480px | default | Stacked CTAs, smaller type |
| 768px+ | `md:` | Wider padding |
| 900px+ | none | Lane map and gate graph switch from stacked lists to grids |
| 1024px+ | `lg:` | Full nav (below this, the hamburger menu); side section dots appear |

## Offline

A service worker (`src/sw/sw.js`, built by `integrations/service-worker.mjs`) precaches the
homepage, the site's pages (including `/for-you/`, and `/learn/` with both explainers while they are
built) and `/cambridge/` with their assets, so any visit makes them available
offline.

- HTML is network-first: online visitors always get the deployed page. The cached copy is used
  offline, or when the network takes more than 4 seconds and a copy exists.
- Hashed assets in `/_astro/` and the fonts are cache-first.
- Cache names carry a generation (`v2`) and the build hash. On activate, every other `pq-` cache
  is deleted. Bump `GENERATION` when the caching strategy changes.
- A new worker takes over at once (`skipWaiting`, `clients.claim`). When it replaces a pre-v2
  worker, which served pages stale-while-revalidate, it reloads open tabs once so they show the
  current deploy on that visit.

## Deploy

Hosted on Netlify. Deploys automatically from the `main` branch, with a deploy preview for every pull
request (`https://deploy-preview-<PR>--pq-website.netlify.app`), or manually:

```bash
# Build and deploy to production
npm run build
npx netlify-cli deploy --prod --dir=dist
```

Config in `netlify.toml`:

```toml
[build]
  command = "npm run build"
  publish = "dist"
```

## Tech stack

- [Astro](https://astro.build) v5: static site generator
- [Tailwind CSS](https://tailwindcss.com) v3: utility-first CSS
- [Netlify](https://netlify.com): hosting and CDN
- No client-side framework: all JS is vanilla TypeScript islands

## Contributing

Corrections, briefs, bug reports and code are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) first,
and follow the [code of conduct](CODE_OF_CONDUCT.md). Report security problems privately, as
[SECURITY.md](SECURITY.md) describes.

## License

[MIT](LICENSE), for the code and the content alike. Third-party material keeps its own license: the fonts (Figtree and JetBrains Mono, SIL
Open Font License, in `src/assets/og/`) and the Matomo tracker code
(`netlify/lib/LICENSE-matomo-tracker-cloudflare.txt`).
