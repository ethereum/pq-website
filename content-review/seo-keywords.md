# Keyword map for pq.ethereum.org

Source: Ahrefs Keywords Explorer and SERP Overview, US database, pulled 8 Dec 2026. "Vol" is the
average monthly US search volume over the last 12 months; "Global" is the sum across all countries; KD
is keyword difficulty (0 to 100, blank where Ahrefs has no SERP for the term). Long-tail terms with no
KD have too little volume for Ahrefs to track a SERP.

This file drives the `<title>`, meta description, OG and alt text on `pqai-seo` (edited directly) and
the H1 and body suggestions on `pqai-seo-copy` (suggestions only, for review).

## What the data says

1. **Demand for Ethereum and quantum is small and young.** No single "Ethereum + quantum" query passes
   100 searches a month in the US on its 12-month average. The 40 top queries matching "ethereum
   quantum" or "eth quantum" add up to about 960 US searches a month (after removing three unrelated
   rows), many of them phrased with 2026 ("... roadmap 2026", "... status 2026").
2. **Searchers say "quantum resistance" and "quantum resistant",** not "post-quantum" or "quantum safe":
   - "eth quantum resistance" 90, "ethereum quantum resistance" 70 (28 last month, rising), "is
     ethereum quantum resistant" 50 (20 last month);
   - "post-quantum ethereum" 0, "ethereum quantum upgrade" 0, "is ethereum quantum safe" 0,
     "quantum safe wallet" 40.
   - The exception is the roadmap cluster, where "post-quantum cryptography" appears in the query
     ("ethereum post-quantum cryptography roadmap 2026" 80).
   - Titles and descriptions should carry both: "post-quantum" (the field's term, and the site's) and
     "quantum resistance" (what people type).
3. **"Ethereum Foundation quantum computing research"** jumped to 142 searches last month (12-month
   average 40). People are looking for the EF's work by name, so the home description names the
   Ethereum Foundation.
4. **Bitcoin and generic crypto get about 6 times the quantum searches Ethereum does.** The 40 top
   queries matching "quantum crypto", "quantum bitcoin" or "quantum blockchain" add up to about 6,200
   US searches a month after removing unrelated rows (a token, a spam term), against about 960 for
   Ethereum. Single Bitcoin queries reach 350 ("quantum computing threat to bitcoin", "bitcoin
   quantum"), against 90 for the best Ethereum one; "will quantum computing break bitcoin" has 250 at
   KD 0. Generic crypto terms: "quantum crypto" 450, "quantum computing crypto" 150 (KD 42), "quantum
   resistant blockchain" 100 (KD 0), "post-quantum cryptography blockchain" 90. A plain, factual FAQ
   answer on how Ethereum's plan differs from Bitcoin's is the most direct way to reach that audience
   (suggestion only; no comparison claims without a source).
5. **The glossary terms carry the most volume the site can realistically rank for:** Shor's algorithm
   2,500 (KD 38), ECDSA 2,000 (KD 44), dilithium 450 (ML-DSA's earlier name; "ml-dsa" itself 50),
   harvest now decrypt later 300 (KD 49), lattice-based cryptography 200, CRQC 150 (KD 7), zkVM 150 (KD
   4), Q-day 70 US / 1,100 global (KD 31). A /glossary/ page with one anchored entry per term is the
   cheapest way to catch them.
6. **EIP and fork names have real volume, mostly outside the US:** EIP-7702 300 / 1,300 global,
   Fusaka 500 / 1,400 global, Glamsterdam 20 / 1,100 global, EIP-8141 50 / 200 global, Hegotá 20 /
   100 global, lean Ethereum 50 / 200 global. Indexable brief pages (`pqai-seo-briefs`) are what can
   rank for these; today they exist only inside a dialog.
7. **No demand for the brand or the AI angle:** "PQAI" has no volume, "ethereum ai security" 0, "ai
   smart contract security" 0, "formal verification ethereum" 0 ("formal verification smart contracts"
   30, "ai smart contract audit" 50). Lead titles with the quantum terms and
   carry AI as the second term where the page covers it. "PQAI" is an open-source patent-search tool's
   name in search (80 US / 800 global a month, every top result theirs) and "PQAI27" has no searches,
   so neither goes in titles or the site name; the site name is "Ethereum Post-Quantum and AI", with
   PQAI27 as its alternate name.
8. **Where pq.ethereum.org stands:** Ahrefs shows no US organic rankings for the subdomain. Its AI
   responses count gives 1 citation in total across all platforms it tracks, and 0 on each of the six
   it breaks out (ChatGPT, AI Overviews, AI Mode, Gemini, Perplexity, Copilot), so the one citation is
   on a platform outside those six. The site starts from close to zero.

## Who ranks today

| Query | AI Overview | Top results |
| --- | --- | --- |
| ethereum roadmap (200, KD 42) | Yes, cites ethereum.org/roadmap, strawmap.org, leanroadmap.org | ethereum.org/roadmap (with /security/ sitelink), Fidelity, strawmap.org (DR 45), leanroadmap.org (DR 37) |
| quantum resistant blockchain (100, KD 0) | Yes, cites CoinGecko, CoinMarketCap, Circle, Hedera, Wikipedia, QRL | Reddit, coinweb.com (DR 44), cubix.co, Binance Square, dlnews |
| quantum computing crypto (150, KD 42) | Yes, cites IBM, Palo Alto, UMD | Deloitte, Reddit, Coinbase Learn, CoinGecko, YouTube |
| will quantum computing break bitcoin (250, KD 0) | Yes | Deloitte, Reddit, Quora, Yahoo Finance, River |
| q-day (70 US / 1,100 global, KD 31) | Yes | Palo Alto, QuSecure, Wikipedia "Quantum threat", AT&T, isitqday.com (DR 23) |
| ethereum quantum resistance, is ethereum quantum resistant, eip-8141 | No snapshot | Ahrefs returned no tracked SERP for these |

All five SERPs pulled here show an AI Overview, so being cited matters as much as ranking. Positions
and citations describe Ahrefs' saved US snapshots of 8 Dec 2026. Low-DR sites (strawmap.org,
leanroadmap.org, isitqday.com, coinweb.com) rank on page one, which suggests that focused pages on a
subdomain of ethereum.org can compete; it does not guarantee it.

## Keyword map by page

Titles: the descriptive keyword, with no brand or "| pq.ethereum.org" suffix (the search engine shows
the site name on its own), 60 characters or fewer where possible. Descriptions: 150 to 160 characters at most, answer first.

| Page | Primary | Secondaries |
| --- | --- | --- |
| / | ethereum quantum resistance | is ethereum quantum resistant, eth quantum resistance, ethereum quantum computing, ethereum foundation quantum computing research, post-quantum ethereum |
| /roadmap/ | ethereum post-quantum roadmap | ethereum post-quantum cryptography roadmap 2026, ethereum quantum resistance roadmap, ethereum roadmap, hegota |
| /transition/ | ethereum post-quantum cryptography | ethereum quantum computing threat, eth blockchain quantum computing vulnerability, ecdsa, hash-based signatures, harvest now decrypt later |
| /for-you/ | is ethereum safe from quantum computing | quantum safe wallet, what is a quantum safe wallet, eip-7702 quantum, ethereum quantum resistance for node operators, stakers, developers |
| /updates/ | post-quantum ethereum updates | ethereum quantum resistance status 2026, ethereum post-quantum cryptography plans, pqai blog |
| /resources/ | post-quantum ethereum resources | post-quantum cryptography blockchain, ethereum post-quantum cryptography research |
| /events/ | post-quantum ethereum events | ethereum events, pq interop call, all core devs post-quantum |
| /library/ | post-quantum ethereum specifications | hash-based signatures, leansig, xmss, eip-8141, post-quantum cryptography blockchain |
| /videos/ | post-quantum ethereum videos | ethereum post-quantum talks, cambridge post-quantum workshop recordings |
| /faq/ | is ethereum quantum resistant | can quantum computers break blockchain, will quantum computing break ethereum, when will quantum computers break ecdsa, crqc, q-day |
| /cambridge/ (protected) | post-quantum research workshop cambridge | hash-based signatures, snarks, formal verification |

### Brief and glossary targets

| Target | Vol / Global | Where |
| --- | --- | --- |
| Shor's algorithm | 2,500 / 5,700 (KD 38) | Glossary |
| ECDSA | 2,000 / 9,400 (KD 44) | Glossary, /transition/ |
| Fusaka | 500 / 1,400 (KD 21) | Brief, if one exists; /updates/ |
| dilithium (ML-DSA) | 450 / 700 (KD 34) | Glossary entry titled "ML-DSA (Dilithium)" |
| EIP-7702 | 300 / 1,300 | Brief page, /for-you/ |
| harvest now decrypt later | 300 / 1,200 (KD 49) | Glossary, /transition/ |
| lattice-based cryptography | 200 / 700 (KD 29) | Glossary |
| account abstraction | 200 / 500 (KD 39) | Glossary, EIP-8141 brief |
| CRQC | 150 / 500 (KD 7) | Glossary, FAQ |
| zkVM | 150 / 450 (KD 4) | Glossary (leanVM) |
| zk-SNARK | 150 / 350 (KD 33) | Glossary ("SNARK aggregation") |
| Glamsterdam | 20 / 1,100 | Brief page, /roadmap/ |
| Q-day | 70 / 1,100 (KD 31) | Glossary, FAQ |
| EIP-8141 / frame transactions | 50 / 200 | Brief page; glossary "frame transactions" |
| lean Ethereum | 50 / 200 | Brief page, glossary |
| Hegotá | 20 / 100 | Brief page, /roadmap/ |
| XMSS | 0 / 90 (KD 2) | Glossary (leanXMSS / leanSig) |
| hash-based signatures | 10 / 40 | Glossary |
| Falcon signature | 10 / 30 | Glossary |
| beam chain | 10 / 50 | Glossary, pointing at lean Ethereum |

## Titles and descriptions applied on `pqai-seo`

See the git diff on `pqai-seo` for the exact strings. The home title no longer carries "Futureproof
Ethereum"; the brand line stays as written on the page itself.

## Not applied (visible copy, for `pqai-seo-copy`)

- H1s that carry the primary keyword (see `content-review/seo-copy.md` on `pqai-seo-copy`).
- A new FAQ entry, "Is Ethereum quantum resistant?", answered in the first 50 words.
- A new FAQ entry on how Ethereum's plan differs from Bitcoin's, sourced.
- A /glossary/ page with the targets above.
- /cambridge/ title and description: the page is protected, so its suggestion goes in
  `content-review/suggestions.md`.
