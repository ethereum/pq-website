# pq.ethereum.org

Post-Quantum Ethereum website — built with Astro, Tailwind CSS, and deployed on Netlify.

**Live:** https://pq-website-designs.netlify.app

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
```

Requires **Node.js 20+**.

Dev server runs at `http://localhost:4321`.

## Project Structure

```
src/
├── assets/svg/          # Animated SVG illustration components
│   ├── OrbitalHero      # Hero orbital animation (CSS keyframes)
│   ├── LockIllustration  # Scroll-driven lock closing animation (JS)
│   ├── TimelineSvg      # Roadmap timeline (CSS + SMIL)
│   └── MeshNetwork      # Traveling node scanner (JS interval)
├── components/          # Reusable Astro components
│   ├── BaseHead         # <head> meta, OG, fonts, structured data
│   ├── Nav              # Sticky responsive nav with mobile hamburger
│   ├── ThemeToggle      # Dark/light theme toggle
│   ├── SideNav          # Fixed left section indicators (desktop)
│   ├── Footer           # 3-column footer
│   ├── SectionLabel     # Mono uppercase section label
│   ├── FadeIn           # Scroll fade-in wrapper
│   ├── FaqItem          # Accordion FAQ item
│   ├── FaqCategory      # FAQ category heading
│   ├── LayerItem        # Protocol layer block
│   ├── ResourceItem     # Resource link row
│   ├── RoadmapTable     # Milestone table
│   └── BlogPostCard     # Blog listing card
├── content/blog/        # Markdown blog posts (6 posts, currently hidden)
├── data/                # Static typed data (FAQ, resources, roadmap, nav)
├── layouts/
│   ├── BaseLayout       # HTML shell + theme init script
│   ├── PageLayout       # Nav + Footer + fade-in observer
│   └── BlogPostLayout   # Blog post with back nav + prose styles
├── pages/
│   ├── index.astro      # Homepage (7 sections)
│   └── 404.astro
└── styles/global.css    # CSS variables (design tokens) + Tailwind directives
```

## Design Tokens

All colors are CSS variables on `:root` / `[data-theme="dark"]`, referenced by Tailwind config:

| Token | Light | Dark |
|-------|-------|------|
| `--bg` | `#EDEBE4` | `#111111` |
| `--text` | `#1a1a1a` | `#e8e4dc` |
| `--text-secondary` | `#666666` | `#9a9590` |
| `--line` | `#c8c5bc` | `#2a2825` |
| `--dot` | `#d0cdc6` | `#1e1c1a` |

### Fonts

- **Playfair Display** — headings
- **Source Serif 4** — body text
- **IBM Plex Mono** — labels, nav, code

## Theme System

- Attribute-based: `data-theme="dark|light"` on `<html>`
- Default: dark
- Inline `<script>` in `<head>` reads `localStorage('pq-theme')` before paint (no FOUC)
- Toggle persists to localStorage

## Homepage Sections

1. **Hero** — headline + orbital SVG animation
2. **Overview** — mission statement + CTAs
3. **Protocol Layers** — execution, consensus, data layer descriptions
4. **Roadmap** — timeline SVG + milestone table
5. **Resources** — mesh network SVG + link list
6. **FAQ** — accordion grouped by category with disclaimer

## Blog

The blog is currently hidden — there are no published posts yet, and the
`/blog` routes have been removed along with the nav link.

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

## Cambridge Workshop Agenda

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

## Responsive Breakpoints

| Width | Tailwind | Behavior |
|-------|----------|----------|
| < 480px | default | Stacked CTAs, smaller type |
| 768px+ | `md:` | Full nav, wider padding |
| 1100px+ | `lg:` | Side navigation appears |

## Deploy

Hosted on Netlify. Deploys automatically from `main` branch, or manually:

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

## Tech Stack

- [Astro](https://astro.build) v5 — static site generator
- [Tailwind CSS](https://tailwindcss.com) v3 — utility-first CSS
- [Netlify](https://netlify.com) — hosting and CDN
- Zero client-side framework — all JS is vanilla (~2KB total)
