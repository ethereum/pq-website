# Glossary page: for review

Branch `pqai-seo-glossary` (stacked on `pqai-seo`). A new page, /glossary/, for review with the PQ team;
nothing on it changes existing copy. Split out of the copy suggestions (`content-review/seo-copy.md` on
`pqai-seo-copy`) so it can be reviewed on its facts alone. Keyword data: `content-review/seo-keywords.md`.

## Why

The glossary terms carry the most search volume the site can realistically reach: Shor's algorithm
(2,500 US searches a month), ECDSA (2,000), Dilithium (450), harvest now, decrypt later (300). The site
has the expertise to answer them and today has no page that does.

## What it adds

22 terms in `src/content/pqai/glossary.json`, each with its own link (`/glossary/#shor`) and a few
plain sentences; 17 also link a page here that says more or the briefs they rest on. The page carries the
terms as a DefinedTermSet; the homepage's three-term set moves there. Listed in the footer under More,
and in llms.txt. Targets: Shor's algorithm (2,500 a month), ECDSA (2,000), Dilithium (450), harvest now
decrypt later (300), lattice-based cryptography (200), account abstraction (200), CRQC (150), zkVM
(150), Q-day (1,100 worldwide).

**Checked against primary sources** (independent fact-check, 8 Dec 2026), and corrected where needed:
Shor's 1994 paper; NIST FIPS 204 and 205 (2024) and FN-DSA (FIPS 206) still in development; ML-DSA
derived from CRYSTALS-Dilithium; ECDSA applying to externally owned accounts, not contract accounts;
ERC-4337 and EIP-7702 for account abstraction; public keys recoverable from published signatures; the
Beam Chain as the former name of the lean consensus effort (lean Ethereum blog post, 31 Jul 2025);
leanSig implementing an XMSS-like construction; EIP-8141 scheduled for Hegotá; EIP-8479 a draft.
Added 10 Dec 2026, from the briefs: leanSPHINCS for accounts in "Hash-based signatures" and "Frame transactions" (PQTS #19, PQAI #0), and a new entry, "AI-assisted bug finding" (PQAI #0). Every claim is checkable against public sources (linked from each entry's briefs); the additions of 10 Dec were checked against PQAI #0 and Forkcast's record of PQTS #19 (bogota-devnet-3, no aggregation, parameters open). A read by the PQ team is welcome but not required.

Content: `src/content/pqai/glossary.json` (one entry per term: `term`, `text`, an optional `see` link and
the brief ids in `refs`). Page: `src/pages/glossary.astro`. The build fails if an entry cites an
unknown brief.
