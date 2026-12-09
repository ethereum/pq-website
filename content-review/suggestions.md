# Suggested changes to protected text

Protected content is not edited directly (docs/content-style.md, "Suggest only"). Each entry gives the
current text, the suggested text and the reason.

## /transition/, Overview (src/data/transition.ts)

- **Current:** "But migrating a decentralized, global protocol takes years of coordination, engineering, and formal verification."
- **Suggested:** "But migrating a decentralized, global protocol takes coordination, engineering, and formal verification."
- **Reason:** Review feedback, 4 Dec 2026: the target is December 2027, so the site should not say the migration takes years.

## /transition/, Protocol layers (src/data/transition.ts)

- **Current:** "The transition is not a single event — it is a coordinated, multi-layer migration that will unfold over years."
- **Suggested:** "The transition is not a single event. It is a coordinated, multi-layer migration that will unfold across several forks."
- **Reason:** The same feedback. The suggested text also drops the em dash.

## /faq/, "How is work prioritized between execution layer and consensus layer?" (src/data/faq.ts)

- **Current:** "a minimal zkVM for aggregation (leanMultisig)"
- **Suggested:** "a minimal zkVM for aggregation (leanVM)"
- **Reason:** Review feedback, 4 Dec 2026: leanMultisig is outdated; the machine is leanVM.

## /cambridge/, title and meta description (src/pages/cambridge.astro)

- **Current title:** "Post-Quantum Research Workshop, Cambridge 2026 | pq.ethereum.org"
- **Suggested title:** "Post-quantum research workshop, Cambridge 2026 | Mission PQAI"
- **Reason:** The other pages now end with "| Mission PQAI" and no "| pq.ethereum.org" suffix (content-review/seo-keywords.md). Sentence case, as the headings rule asks.
- **Current description (212 characters):** "Agenda for the 2nd Annual Post-Quantum Research Workshop in Cambridge, UK, 10 to 12 October 2026: three days of talks and workshops on hash-based signatures, SNARKs, formal verification and post-quantum Ethereum."
- **Suggested description:** "Agenda and recordings of the 2nd Annual Post-Quantum Research Workshop, Cambridge, UK, 10–12 October 2026: hash-based signatures, proofs, formal verification."
- **Reason:** Search results often shorten long descriptions to fit the screen, so the shorter one keeps the agenda and recordings in view. The workshop is over and the page now links the recordings, which the suggestion says. Date range in the style the guide asks for; "proofs" in place of the unexplained acronym SNARKs.
