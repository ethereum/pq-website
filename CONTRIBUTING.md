# Contributing to pq.ethereum.org

Thank you for helping. This repository is the source of [pq.ethereum.org](https://pq.ethereum.org), the
website of the Ethereum Foundation's Post-Quantum team. Everyone taking part follows the
[code of conduct](CODE_OF_CONDUCT.md).

## Ways to help

- **Correct the content.** A wrong date, an outdated number, a broken link, an unclear sentence. Open a
  [content correction](https://github.com/ethereum/pq-website/issues/new?template=content-correction.yml)
  with the page, the text and a source.
- **Suggest a brief or resource.** A specification, repository, paper or post the library should list.
  Open a [request](https://github.com/ethereum/pq-website/issues/new?template=feature-request.yml).
- **Report a bug.** Open a [bug report](https://github.com/ethereum/pq-website/issues/new?template=bug-report.yml).
- **Improve the code or the design.** Pick an open issue, or open one to propose the change.

Security problems do not go in public issues. See [SECURITY.md](SECURITY.md).

## Before you start

- **Small fixes** (a typo, a broken link, a sourced correction): open a pull request directly.
- **Anything larger** (a new page or section, a new component, a design change, a new dependency): open
  an issue first, or comment on the existing one, and wait for a maintainer to agree on the approach.
  This saves you from writing something that can't be merged.
- **One change per pull request.** Keep unrelated edits out of it.

## What we accept

- **Sourced facts only.** The site records what has been decided, published or scheduled. Every factual
  change needs a primary source: an EIP, a call record, a specification, a paper or an Ethereum
  Foundation blog post. Attributed positions and quotes stay faithful to their sources.
- **Original or permitted content only.** Contribute text, images and code that you wrote or have the
  right to contribute. Do not copy from other sites. By opening a pull request you agree that your
  contribution is released under this repository's [license](LICENSE), which covers the code and the
  content alike.
- **No promotion.** The site does not endorse products, tokens or companies.

Some text is protected and is not edited directly: the 14 original FAQ answers and the FAQ disclaimer,
the original Overview and Protocol layers text, `/cambridge/`, and the explainer drafts. Suggest a
change to it in an issue instead. The full list is in
[docs/content-style.md](docs/content-style.md) under "Scope".

## Set up

You need Node.js 24 (`.nvmrc`) and npm.

```bash
git clone https://github.com/<your-username>/pq-website.git
cd pq-website
npm install
npm run dev        # http://localhost:4321
```

No secrets or environment variables are needed. The build reads a few public feeds (the EF blog, call
records); set `PQAI_FEED=off` to build without the network. The update email sign-up needs Netlify
secrets, so the form does not work locally.

The [README](README.md) explains the project structure, where each kind of content lives and how the
pages are built.

## Making a change

- **Content** is data, in `src/content/pqai/` (JSON, validated by the schemas in
  `src/content.config.ts`). Edit the data, not the components. See "Editing PQAI27 content" in the
  README for which file holds what.
- **Copy** follows [docs/content-style.md](docs/content-style.md): plain and objective, sentence-case
  headings, day-first dates, no em dashes.
- **Code** is Astro with vanilla TypeScript and Tailwind. There is no client-side framework. Use the
  design tokens in `src/styles/global.css` instead of hard-coded colors and sizes.
- **"Last updated"** (`src/config/site.ts`) is bumped by maintainers on material content edits. Leave
  it as it is.

## Before you open a pull request

```bash
npm run check        # type-check
npm run build        # builds the site; fails on an unknown brief, gate or claim id
npm run lint:copy    # checks the built copy against the style guide (run after the build)
npm run test:edge    # only if you changed anything under netlify/
```

Then fill in the pull request template: a summary, the linked issue, sources for factual changes and
screenshots for UI changes. Netlify builds a preview of every pull request and links it in a comment.

## Review

- The Post-Quantum team reviews content: facts, briefs, the record, dates and explainers.
- The Ethereum Foundation's Digital Studio reviews design, components and code.

A maintainer may edit your branch to fix small things before merging. Reviews can take a few days.
