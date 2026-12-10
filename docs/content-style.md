# Content style for pq.ethereum.org

This is the standard for every word on the Mission PQAI pages. It follows the
[ethereum.org style guide](https://ethereum.org/en/contributing/style-guide/content-standardization/)
and adds a few rules of our own. `npm run lint:copy` checks the rules a script can check. Read the page
top to bottom for the rest.

## Scope

- **Edit directly:** all Mission PQAI copy. That covers pages, components, content collections, section
  labels and headings, figure readouts and hidden descriptions, alt text, aria labels, button and link
  text, the nav and footer, meta titles and descriptions, OG text, `llms.txt`, `llms-full.txt` and the
  README.
- **Suggest only:** protected content and the explainer drafts. Write the suggestions in
  `content-review/suggestions.md` (current text, suggested text, rule broken) and leave the text alone.
  - Protected content: the 14 original FAQ answers, the FAQ disclaimer, the original tagline, the
    original Overview and Protocol layers text, and `/cambridge/`.
  - The explainer drafts (`/learn/frame-transactions/`, `/learn/leanvm/`) belong to their author.
- **Attributed positions and quotes** stay faithful to their sources. Fix punctuation and the patterns
  below, never the meaning.
- **Keep as written:** "Futureproof Ethereum" (the brand line) and the closing line, "The Merge changed
  Ethereum's engine mid-flight. This time, we'll change the locks."

## Voice

1. **Plain, clear and objective.** Write for a curious reader who is new to the topic. Say how it
   affects them and what they can do.
   - Before: "Cryptographic agility is a pivotal enabler of protocol resilience."
   - After: "Ethereum can swap its cryptography without stopping the network."
2. **Active voice. Short sentences, one idea each.** Break long paragraphs.
   - Before: "Written positions were requested from client teams by ACDE #249."
   - After: "ACDE #249 asked client teams for written positions."
3. **No grand or unverifiable claims, no hype,** and no hostile or political language.
   - Before: "The most important upgrade in Ethereum's history."
   - After: "The largest change to Ethereum's cryptography so far."
4. **American spelling and Ethereum terms:** Ethereum, ether (lowercase), ETH, Mainnet, The Merge,
   onchain, offchain, proof-of-stake, zero-knowledge, ZK-proof, smart contract.
   - Before: "on-chain", "eth", "Proof of Stake". After: "onchain", "ETH", "proof-of-stake".
5. **Acronyms:** spell one out on its first use on each page, with the acronym in brackets. After that,
   use the acronym.
   - Before: "EIP-8141 removes all three rules." (first use on the page)
   - After: "Ethereum Improvement Proposal (EIP) 8141 removes all three rules."
   - In summaries (the home "Where each layer stands" board, cards, teasers), explain an acronym by what it does, with the
     acronym in brackets. Spell it out in full on the page that covers it.
     Before: "the Elliptic Curve Digital Signature Algorithm (ECDSA) for accounts"
     After: "the signatures on accounts (ECDSA)" (spelled out in full on /transition/)
6. **Headings in sentence case, with no trailing full stop.** Keep question marks. A heading of two
   or more sentences keeps its full stops.
   - Before: "The record." / "One Published Target." After: "The record" / "One published target".
   - Kept: "What can you do?"
7. **Dates, day first:** "23 November 2026" in prose, "23 Nov 2026" in mono labels. Ranges take an en
   dash with no spaces.
   - Before: "Last updated: November 23, 2026", "Oct 10 - 12". After: "Last updated: 23 Nov 2026",
     "10–12 Oct 2026".
8. **Hyphens follow ethereum.org** (re-enter, state-of-the-art). Put a comma after e.g. and i.e.
   - Before: "e.g. All Core Devs". After: "e.g., All Core Devs".

## Patterns to remove

- **Em dashes, in every form,** and spaced hyphens used as dashes (" - "). Use a comma, a colon,
  brackets or two sentences.
  - Before: "The transition is not a single event — it is a migration."
  - After: "The transition is a migration over several years, layer by layer."
- **"Not X, but Y" and "It's not just X, it's Y"** contrasts used for effect.
  - Before: "Not a deadline, but a direction." After: "A direction, with no fixed date."
- **Groups of three** adjectives or phrases added for rhythm.
  - Before: "clear, simple and fast". After: say the one that matters, or list real items.
- **Rhetorical questions in body text.** Headings may ask a real question.
  - Before: "Why does this matter? Because keys can be forged." After: "Keys can be forged."
- **Reveal colons and signposts:** "Here's the thing:", "In short", "Simply put", "The bottom line",
  "It's worth noting", "Importantly", "Ultimately".
- **Filler words:** delve, crucial, pivotal, robust, seamless, landscape, leverage, unlock, navigate,
  journey, ensure, foster, holistic, empower, realm, tapestry, testament, game-changer, cutting-edge,
  very, truly, incredibly.
  - Before: "to ensure validators stay online". After: "so validators stay online".
- **Short dramatic fragments** ("The work is real."), and a last sentence that repeats the paragraph's
  point as a summary.
- **The same opening word** across consecutive sentences or list items, for rhythm.
- **Bold-label-colon formatting inside running text,** scare quotes, ellipses and emoji.
  - Before: "**Bottom line:** keys are exposed." After: "Keys are exposed."
- **Hedges with no source** ("arguably", "it seems", "perhaps"). Where something is uncertain, say who
  says so or what is pending.
  - Before: "Hegotá will arguably ship in 2027." After: "No date is set for Hegotá; ACDE has not
    scheduled it."

## Type

One scale for the whole site. Each token is a CSS custom property in `src/styles/global.css` (`--fs-*`,
`--lh-*`) and a Tailwind size (`text-hero` to `text-mono-label`). Fluid sizes run linearly from 390px
to 1440px wide. Use a token, never a hard-coded size: in markup, in component styles and in figure
readouts.

Two typefaces, each one variable file in `public/fonts/`: Figtree for headings and running text, and
JetBrains Mono for labels. Figtree is set black (900) for headings, titles and large numerals.

| Token | Font | Size | Line height | Use |
| --- | --- | --- | --- | --- |
| hero | Figtree Black (900) | 30px → 88px | 1.05 | The home hero headline only: one sentence, balanced over two or three lines |
| display | Figtree Black (900) | 52px → 88px | 1.0 | Large numerals |
| h1 | Figtree Black (900) | 40px → 64px | 1.1 | Page titles |
| h2 | Figtree Black (900) | 32px → 48px | 1.15 | Section headings |
| h3 | Figtree Black (900) | 24px → 28px | 1.25 | Card, layer and role headlines |
| lead | Figtree | 20px → 22px | 1.5 | Leads and statements |
| body | Figtree | 18px | 1.65 | Running text |
| small | Figtree | 16px | 1.5 | Timeline labels, list and table text, notes, footer descriptions |
| mono-data | JetBrains Mono | 13px | 1.5 | Dates, chips, repository names (tabular numbers) |
| mono-label | JetBrains Mono | 12px | 1.5 | Uppercase, letter-spacing 0.1em: nav, section labels, table headers, status marks, buttons, figure readouts |

Floor: no text below 12px anywhere. A test scans every page at 390, 1024
and 1440 and fails on visible text below it (text inside SVG drawings and visually hidden
text excepted). When a layout gets tight, fix the wrapping or the layout; don't shrink the text.

## What the lint checks

`npm run lint:copy` reads the built pages in `dist/` (visible text, hidden descriptions, figure
readouts, alt, aria, title and meta text), the content collections in `src/content/pqai/`, and
the built `dist/llms.txt` and `dist/llms-full.txt`. It fails on:

- em dashes (—);
- spaced hyphens used as dashes;
- the filler words above;
- headings that end with a full stop;
- month-first dates ("November 23", "Nov 23, 2026");
- "on-chain" and "off-chain";
- lowercase "eth";
- e.g. or i.e. without a comma, and ellipses.

It skips protected content and the explainer drafts (listed in `scripts/copy-protected.mjs`), and the
titles of published works that the site reads at build time, such as EF blog posts (marked
`data-work-title`). Official post titles quoted verbatim, wherever they appear (a brief, the record,
the llms files), are skipped too: they are read from `src/content/pqai/posts.json`, so add each new
PQAI post there. It cannot
judge passive voice, long sentences, contrasts, groups of three, unexplained acronyms or hype, so read
the page after every edit.
