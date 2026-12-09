# Visible copy suggestions from the keyword map

Branch `pqai-seo-copy` (stacked on `pqai-seo`). Everything here is a suggestion for review with the PQ
team; the branch applies it so it can be seen in a deploy preview. Nothing on this branch merges into
`pqai-seo` without sign-off. Keyword data: `content-review/seo-keywords.md`.

## Why

Of the ten main pages, only the homepage has "quantum" in its H1; most of the others are one generic
word ("Library", "Updates"). Descriptive headings and short openings that say what the page answers
help readers find their way, and search snippets often draw on them. Google documents that it builds
title links and snippets from several parts of a page, so the H1 and opening are one input among
several, not a guarantee.

## H1s (src/content/pqai/headers.json, `title`)

The nav labels stay as they are ("The plan", "Updates"...); only the page's own heading changes.

| Page | Current | Suggested | Keyword |
| --- | --- | --- | --- |
| /roadmap/ | The plan | The post-quantum roadmap | ethereum post-quantum roadmap |
| /transition/ | Transition | Ethereum's post-quantum transition | ethereum post-quantum cryptography |
| /updates/ | Updates | Post-quantum updates | post-quantum ethereum updates |
| /for-you/ | What to do | What to do about quantum computers | is ethereum safe from quantum computing |
| /resources/ | Resources | Post-quantum resources | post-quantum ethereum resources |
| /events/ | Events and calls | Post-quantum events and calls | post-quantum ethereum events |
| /library/ | Library | Post-quantum library | post-quantum ethereum specifications |
| /videos/ | Videos | Post-quantum videos | post-quantum ethereum videos |
| /faq/ | Questions and answers | Questions on Ethereum and quantum computing | is ethereum quantum resistant |
| / | Ethereum is safe from AI & quantum computers today | No change | Already answers the main question |

The homepage H1 is the revamp's own copy and stays as written here. For the PQ team: the fact-check
found public sources for the quantum half ("no publicly known quantum computer can break Ethereum's
signatures today") but none for "safe from AI", and PQAI #0 names AI-assisted bug finding as a current
concern. A narrower headline would be easier to defend if an answer engine quotes it.

## Openings (src/content/pqai/headers.json, `statement`)

The four content pages open with the page's answer and its keyword in the first line, in 22 to 36
words. A first draft ran to 47 to 52 words; in review it read as heavy in the header, and no measurable
search benefit justified the length. The utility pages keep their statements.

| Page | Current | Suggested |
| --- | --- | --- |
| /transition/ | Why Ethereum is replacing the cryptography that keeps it honest, what changes in each layer, and where each piece of work stands. | Ethereum is developing replacements for the three schemes a future quantum computer could break, the signatures on accounts (ECDSA) and validators (BLS) and the commitments for data (KZG), and hardening its code for the AI era. |
| /roadmap/ | A target of H1 2027, a short list of dates still ahead, and nine things that have to be done before Ethereum gets there. | The target is H1 2027, with a timeline review in January 2027. No post-quantum fork has a Mainnet date yet. The plan lists nine things to get done first. |
| /updates/ | A curated record of decisions, sessions and positions since September 2026. | A curated record of decisions, working sessions and announcements on post-quantum Ethereum since 7 September 2026, newest first, each with its sources. |
| /for-you/ | What to do now, what the transition changes for you and where to read more. | No publicly known quantum computer can break Ethereum's signatures today. What each role should do now, and what the transition changes for it. |

## Header title width (src/components/pqai/PageHeader.astro)

From 1024px the H1 may run to ten of the twelve columns (the statement keeps its narrower measure),
with balanced lines, so the longer titles can set on two lines on desktop. The CSS does not fix the
line count; check each title at 1024px and 1440px.

## New FAQ entry (src/content/pqai/faq.json, first in "Post-quantum and AI")

**Is Ethereum quantum resistant?** The most searched Ethereum question in the cluster (50 a month in
the US, 90 worldwide). Every fact in the answer is already on the site (homepage, /transition/, the
target band).

> Not yet. No publicly known quantum computer can break Ethereum's cryptography today. A large enough
> one would expose three schemes: the signatures on accounts (ECDSA) and validators (BLS), and the
> commitments for data (KZG). Work to replace each is under way, at different stages; the transition
> page shows where each stands. The target is H1 2027, with a timeline review planned for January 2027.

The answer does not tie the H1 2027 target to completing all three replacements: the KZG replacement
(EIP-8479) is a draft with no fork assigned.

Sources shown as chips: PQAI #0, EIP-8141.

## Not drafted

- **How Ethereum's plan differs from Bitcoin's.** Bitcoin and generic crypto quantum queries have about
  6 times the volume of Ethereum ones ("quantum computing threat to bitcoin" 350, "will quantum computing break
  bitcoin" 250 at KD 0). An answer needs a sourced statement of Bitcoin's current proposals (BIP-360 and
  others), which the site does not have. Worth a brief and an FAQ entry if the PQ team wants to make the
  comparison.
