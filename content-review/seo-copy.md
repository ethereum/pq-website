# Visible copy suggestions from the keyword map

Branch `pqai-seo-copy` (stacked on `pqai-seo`). Everything here is a suggestion for review with the PQ
team; the branch applies it so it can be seen in a deploy preview. Keyword data:
`content-review/seo-keywords.md` on `pqai-seo`.

## Already adopted on `pqai-site`

The team has taken most of the first round (9 Dec 2026), so this branch no longer carries them:

- H1s: "Ethereum's post-quantum transition", "Post-quantum updates", "Post-quantum resources",
  "Post-quantum library", and "The post-quantum plan" for /roadmap/.
- New leads on /transition/, /roadmap/, /updates/ and /resources/, written by the team.
- Balanced line breaks and a smaller page title, which let the longer titles set well without the
  wider column this branch first proposed.
- The FAQ entry "Is Ethereum quantum resistant?", first in "Post-quantum and AI".

## What is left

### H1s (src/content/pqai/headers.json, `title`)

The nav labels stay as they are ("The plan", "What to do"...); only the page's own heading changes.
Search engines build title links from the `<title>` and from the page's main heading, so the heading
carries the words people search for.

| Page | Now | Suggested | Search term (US searches a month, Ahrefs, 8 Dec 2026) |
| --- | --- | --- | --- |
| /roadmap/ | The post-quantum plan | The post-quantum roadmap | "ethereum roadmap" 200; "ethereum post-quantum cryptography roadmap 2026" 80; no "plan" queries |
| /for-you/ | What to do | What to do about quantum computers | "is ethereum safe from quantum computing" |
| /events/ | Events and calls | Post-quantum events and calls | "post-quantum ethereum events" |
| /videos/ | Videos | Post-quantum videos | "post-quantum ethereum videos" |
| /faq/ | FAQ | Questions on Ethereum and quantum computing | "is ethereum quantum resistant" 50, "ethereum quantum computing" 20 |

### Leads (src/content/pqai/headers.json, `statement`)

| Page | Now | Suggested | Why |
| --- | --- | --- | --- |
| /for-you/ | What to do now, what the transition changes for you and where to read more. | No publicly known quantum computer can break Ethereum's signatures today. What each role should do now, and what the transition changes for it. | Answers the page's question in its first sentence, which is what search snippets and answer engines quote. |
| /roadmap/ | The target for Ethereum's PQAI transition is H1 2027. Here is what still has to be proven, and the next dates to watch. | The target for Ethereum's post-quantum transition is H1 2027. Here is the progress so far, the forks still to come and the open debates. | "PQAI" is a patent-search tool's name in search (80 US / 800 global searches a month, every top result theirs). And the gates ("what still has to be proven") and the dates list are off the page while the gate graph is reworked; the suggestion describes what the page shows now. |

## Not drafted

- **How Ethereum's plan differs from Bitcoin's.** Bitcoin and generic crypto quantum queries have about
  6 times the volume of Ethereum ones ("quantum computing threat to bitcoin" 350, "will quantum
  computing break bitcoin" 250 at KD 0). An answer needs a sourced statement of Bitcoin's current
  proposals (BIP-360 and others), which the site does not have. Worth a brief and an FAQ entry if the PQ
  team wants to make the comparison.

## Outcome (10 Dec 2026)

Reviewed on this branch after merging `main`. The page at /roadmap/ is now /plan/ (/roadmap/ redirects
to it), so "/roadmap/" above means /plan/.

| Page | Suggestion | Outcome | Why |
| --- | --- | --- | --- |
| /plan/ | H1 "The post-quantum roadmap" | Not taken: stays "The post-quantum plan" | The nav, the URL and the footer all say "plan", and a heading that disagrees with them is visible to every reader. The page's `<title>`, meta description and share card already say "post-quantum roadmap", and the title carries more weight in search than the heading, so the term is covered. |
| /plan/ | Lead | Taken, with "upgrades" for "forks" | "PQAI" out and the page described as it is now, as suggested. "Forks" is protocol jargon in the first sentence a general reader meets; the path diagram itself says "upgrade". The lead now reads: "The target for Ethereum's post-quantum transition is H1 2027. Here is the progress so far, the upgrades still to come and the open debates." |
| /for-you/ | H1 "What to do about quantum computers" | Taken | |
| /for-you/ | Lead | Taken, with the second sentence reworded | The opening answer is kept. "What each role should do now, and what the transition changes for it" became "What to do now, and what the transition changes for you": the page speaks to the reader directly, as its sections do. |
| /events/ | H1 "Post-quantum events and calls" | Taken | |
| /videos/ | H1 "Post-quantum videos" | Taken | |
| /faq/ | H1 "Questions on Ethereum and quantum computing" | Taken | Long for the header, but /faq/ is a secondary page and does not have to match the main pages' headers. |

The comparison with Bitcoin's plan ("Not drafted") is still not drafted.
