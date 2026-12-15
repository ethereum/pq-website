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
- **Suggested title:** "Post-quantum research workshop, Cambridge 2026"
- **Reason:** The other pages now carry no brand or "| pq.ethereum.org" suffix: the search engine shows the site name on its own (content-review/seo-keywords.md). Sentence case, as the headings rule asks.
- **Current description (212 characters):** "Agenda for the 2nd Annual Post-Quantum Research Workshop in Cambridge, UK, 10 to 12 October 2026: three days of talks and workshops on hash-based signatures, SNARKs, formal verification and post-quantum Ethereum."
- **Suggested description:** "Agenda and recordings of the 2nd Annual Post-Quantum Research Workshop, Cambridge, UK, 10–12 October 2026: hash-based signatures, proofs, formal verification."
- **Reason:** Search results often shorten long descriptions to fit the screen, so the shorter one keeps the agenda and recordings in view. The workshop is over and the page now links the recordings, which the suggestion says. Date range in the style the guide asks for; "proofs" in place of the unexplained acronym SNARKs.

## /learn/frame-transactions/ (src/content/explainers/frame-transactions.mdx), explainer draft

- **Current:** "Where do signatures go? In the transaction's `signatures` list. Each entry is `[scheme, signer, msg, signature]`..." (line 150; the same list in the payload table, line 97, and Figures 3 and 4), and "plus 2,800 per ECDSA signature" in the gas sum (line 177, Figure 6).
- **Suggested:** Follow the current EIP-8141: the payload is `[chain_id, nonce_keys, nonce, sender, frames, fees, blob_versioned_hashes]`, with no `signatures` list. A signature travels in a `PROOF` frame, which comes before all other frames, and a `VERIFY` frame checks its claim with `HASCLAIM` and calls `APPROVE`. Alice's transfer is three frames: `PROOF` (`SECP256K1_VERIFIER`), then `VERIFY`, then `SENDER`. The secp256k1 verifier costs 3,000 gas, and a proof frame is charged its full `limits.execution`. Rework the payload table, Figures 3 to 6 and the gas sums together.
- **Reason:** Content audit, 9 Dec 2026: EIP-8141 replaced the signature list with proof frames ("Proof frames instead of a signature list"; verifiers charge "200 gas more than the signature list did"). Source: https://eips.ethereum.org/EIPS/eip-8141

## /learn/leanvm/ (src/content/explainers/_leanvm/part1.mdx, part2.mdx), explainer draft: soundness

- **Current:** "the verifier accepts with probability at most $2^{-125}$, however the prover cheats" (part1.mdx, line 33) and "The result is 125 bits of security in the random-oracle model ... Against a quantum attacker with oracle access, the usual square-root loss gives about 62 bits." (part2.mdx, line 298)
- **Suggested:** "On its 13 December 2026 revision, leanVM uses a 192-bit field and targets 128-bit soundness in the random-oracle model; formal proofs for that revision are in progress and cover classical adversaries only. Quantum soundness is not established: the README states 64 bits in the quantum random-oracle model as a target, and a 9 December 2026 analysis proves about 58 bits in a simplified two-oracle model. About 62 bits is a ceiling, not a proof." In part 1, say the 2^-125 is the budget per challenge, with grinding, and name the leanVM revision it comes from.
- **Reason:** The [13 December leanVM protocol change](https://github.com/leanEthereum/leanVM/pull/1160) updates the soundness parameters. The [README at c2ca69cb](https://github.com/leanEthereum/leanVM/blob/c2ca69cb/README.md) lists "128-bit ROM (64-bit QROM) soundness". The [formal limitations](https://github.com/leanEthereum/leanVM/blob/main/formal/LIMITATIONS.md) say "Classical adversaries only, no quantum security". The [9 December analysis](https://ethresear.ch/t/post-quantum-soundness-of-leanvm-a-58-bit-bound-in-a-two-oracle-qrom-and-what-is-still-open/26382) describes its quantum model and assumptions.

## /faq/, transition date (src/data/faq.ts)

- **Current:** “No single fixed date. The target is H1 2027.”
- **Suggested:** “No single fixed date. Ethlabs gave H1 2027 as its target on 8 December.”
- **Reason:** H1 2027 comes from [Ethlabs' 8 December statement on X](https://x.com/ethlabs_org/status/2130347698826125795) (“We believe Ethereum will be PQAI by H1 2027”). PQAI #0 reports the earlier Devcon proposal. PQAI #2 gives the EF's Q1 preference for Hegotá.

## /learn/leanvm/, signature size and verification cost

- **Current:** “<td>leanXMSS: one layer of XMSS, a stateful hash signature</td><td>1,894 B</td><td>100</td>” (part2.mdx, line 330), with the source comment “The call count is the leanVM repository's (leanXMSS.pdf, checked 10 Dec 2026), for its own set of 1,556 bytes: one layer, 100 permutations.” (part2.mdx, lines 323–324)
- **Suggested:** The single-tree leanXMSS set in leanVM bindings v0.23.0 uses 1,894-byte signatures and 112 permutations for signature verification. The same signature size applies to the EIP-8483 proof of possession. Check Part 1 and Figure 1 against the same revision before updating them.
- **Reason:** The current row combines numbers from different parameter sets. The [tagged leanXMSS specification](https://github.com/leanEthereum/leanVM/blob/bindings-v0.23.0/doc/lean_xmss/main.tex) released on 11 December gives both numbers for one set. [EIP-8483](https://eips.ethereum.org/EIPS/eip-8483) specifies the proof-of-possession size.

## /learn/frame-transactions/, proof frame verifier

- **Current:** “Where do signatures go? In the transaction’s `signatures` list. Each entry is `[scheme, signer, msg, signature]`: the method (scheme 1 is ECDSA)…” (frame-transactions.mdx, line 150), written against an earlier Frames revision.
- **Suggested:** When updating the examples to proof frames, describe leanSPHINCS proofs as carrying a 36-byte public key and a 5,646-byte signature. The claim uses the public key hash. Native leanSPHINCS verification costs 21,200 gas in the draft. The protocol's native P-256 verifier was removed. Contract verifiers can still use the existing P256VERIFY precompile.
- **Reason:** [EIP-8141's 11 December revision](https://github.com/ethereum/EIPs/pull/12912) and the [joint Hegotá devnet execution fixtures](https://github.com/ethereum/execution-specs/releases/tag/tests-hegota-devnet%40v0.1.0) record those changes. The fixtures release counts 829 permutations for signature verification in that implementation and one for the public key hash. Distinguish the protocol verifier from the standalone EVM verifier when comparing costs.

## /learn/leanvm/, signature parameter versions

- **Current:** `<td>1,894 B</td>` (leanXMSS) and `<td>5,646 B</td>` (leanSPHINCS) in the comparison table (`src/content/explainers/_leanvm/part2.mdx`, lines 330 and 331).
- **Suggested:** Label those sizes as the versions tested on the first joint Hegotá devnet. Add that the 14 December revisions specify 2,260 bytes for leanXMSS and 6,772 bytes for leanSPHINCS. Tie the verification counts and benchmarks to the versions they measured.
- **Reason:** The 14 December revisions changed the signature sizes. ACDT #107 confirmed that the first joint Hegotá devnet uses the earlier bindings. [leanXMSS revision](https://github.com/ethereum/lean-xmss/blob/5856693ec1e5c07dab91dc6ec0325c71898e652d/README.md), [leanSPHINCS revision](https://github.com/ethereum/lean-sphincs/blob/b8baf1bfaf5037632236cad4cb3479dfc36985fb/README.md), [ACDT #107](https://forkcast.org/calls/acdt/107/).

## llms.txt, execution layer summary

- **Current:** “The published leanSPHINCS parameters (github.com/ethereum/lean-sphincs) give a 36-byte public key and a 5,646-byte signature; the scheme is under audit.”
- **Suggested:** “The Frame transaction draft and the first joint Hegotá devnet use a 36-byte leanSPHINCS public key and a 5,646-byte signature. The 14 December leanSPHINCS revision specifies a 40-byte public key and a 6,772-byte signature. The scheme is under audit.”
- **Reason:** The signature repository uses a newer parameter set than the EIP and devnet use. [leanSPHINCS revision](https://github.com/ethereum/lean-sphincs/blob/b8baf1bfaf5037632236cad4cb3479dfc36985fb/README.md), [EIP-8141](https://eips.ethereum.org/EIPS/eip-8141), [ACDT #107](https://forkcast.org/calls/acdt/107/).
