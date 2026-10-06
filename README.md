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

`/cambridge` is built from the organisers' Google Sheet ([agenda grid](https://docs.google.com/spreadsheets/d/1d3hOLvXxjUyHTgPSt5tY1y9tFKhYAuYxw4yqqk5W9YE/edit#gid=2072670673)), read as-is at build time by `src/lib/sheet-agenda.ts`. The sheet must stay shared as "anyone with the link can view".

- If the sheet can't be fetched or doesn't parse cleanly, the build uses `src/data/cambridge-agenda.ts` and prints `[agenda] WARNING` in the build log. `https://pq.ethereum.org/agenda-source.json` shows which source the live site used.
- `AGENDA_SOURCE=local npm run build` skips the sheet and uses the local data.
- Sheet conventions the parser relies on: one row per 30 minutes with a time range in the first column; "welcome", "keynote", "workshop" or "debriefs" start a session, with its speakers and title on the same or following rows; "—" means nothing runs in that room; "(idea)" before a title marks an idea talk; a name alone in the first room ("lunch", "coffee", "dinner (Venue)") is a break; untimed rows after a dinner are dinner keynotes. Notes in extra rows without a time stop the sheet from parsing (the site keeps the last good agenda).
- Event dates and the header button flag are in `src/config/cambridge.ts`.

### Publishing changes

Two ways, both through a Netlify build hook:

1. **"Website > Publish agenda to pq.ethereum.org"** in the sheet. Set up once with `scripts/google-sheets/publish-agenda.gs` (instructions at the top of the file).
2. **"Refresh agenda" button** on `/cambridge` (`netlify/functions/refresh-agenda.mjs`). It only rebuilds when the sheet has changed since the last build, so it is safe to leave public. It needs `NETLIFY_BUILD_HOOK` set as a Netlify environment variable (Functions scope) and only works on the production site.
3. **Automatic sync** during the workshop: `.github/workflows/cambridge-agenda-sync.yml` checks the sheet every 10 minutes on 9 to 12 October and rebuilds only when it has changed. It needs the `NETLIFY_BUILD_HOOK` repository secret.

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
