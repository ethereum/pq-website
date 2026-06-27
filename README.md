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
│   ├── MeshNetwork      # Traveling node scanner (JS interval)
│   └── CambridgeSkyline  # Cambridge skyline with pulsing stars (CSS)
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
│   ├── TrackItem        # Retreat track
│   ├── RetreatForm      # Registration form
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
7. **Retreat** — Cambridge skyline SVG + tracks + registration form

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
