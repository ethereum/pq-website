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

## /faq/, new entry on the attester slashing pause (28 Dec 2026)

- **Status:** Applied on 29 December 2026 in `src/content/pqai/faq.json` (`slashing-pause`), reworded to hold before and after 7 January 2027.
- **Current:** No entry.
- **Suggested question:** “What is the attester slashing pause, and do I need to do anything?”
- **Suggested answer:** “Most ETH holders have nothing to do today, and this change does not alter that. From 7 January 2027 until the Izar upgrade, Ethereum nodes will reject blocks that contain an attester slashing, a type of validator penalty. This protects validators from forged penalties if today’s signatures are weakened. If you run a node, update your consensus client before then: see [what node operators need to do](https://pq.ethereum.org/for-you/#operators-7-jan). Everyone else, including wallet and app users, does nothing.”
- **Reason:** The pause starts on Mainnet at epoch 501,248, on 7 January 2027 at 06:27:35 UTC. After 7 January 2027 the linked card stays at the same address and tells operators who have not updated what to do, so the link keeps working. [EIP-8560](https://eips.ethereum.org/EIPS/eip-8560)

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
- **Current (same answer):** “H1 2027 is a target, not a confirmed fork date or a deadline for wallets and applications to finish migrating.”
- **Suggested:** “H1 2027 is Ethlabs' target, not a confirmed fork date or a deadline for wallets and applications to finish migrating.”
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

- **Closed 30 December 2026:** `llms.txt` no longer has a hand-written layer summary. Its fork status comes from the briefs (`src/lib/plan-status.ts`). Kept for the record.

- **Current:** “The published leanSPHINCS parameters (github.com/ethereum/lean-sphincs) give a 36-byte public key and a 5,646-byte signature; the scheme is under audit.”
- **Suggested:** “The Frame transaction draft and the first joint Hegotá devnet use a 36-byte leanSPHINCS public key and a 5,646-byte signature. The 14 December leanSPHINCS revision specifies a 40-byte public key and a 6,772-byte signature. The scheme is under audit.”
- **Reason:** The signature repository uses a newer parameter set than the EIP and devnet use. [leanSPHINCS revision](https://github.com/ethereum/lean-sphincs/blob/b8baf1bfaf5037632236cad4cb3479dfc36985fb/README.md), [EIP-8141](https://eips.ethereum.org/EIPS/eip-8141), [ACDT #107](https://forkcast.org/calls/acdt/107/).

## /faq/, original answers: technical review of 14 Dec 2026 (src/data/faq.ts)

Proposed in the PR "FAQ: correct outdated protocol details and clarify quantum security risks". Each entry gives the current text, the suggested text, the reason and the primary source. The PQ team decides; none of this is approved yet.

### "What risk does quantum computing pose to blockchains?" (finalized history)

- **Current:** "The realistic failure mode is stolen funds and impersonation, not rewriting finalized history. Past transactions and finalized blocks remain valid."
- **Suggested:** "For individual accounts, the realistic failure mode is stolen funds and impersonation. Forging an account's signature does not change transactions that have already happened. A large-scale compromise of validator keys is different: with more than a third of the stake, an attacker could halt finality, and with more than two thirds, could finalize conflicting chains. This is why the transition covers validators as well as accounts."
- **Reason:** The current sentence holds for account keys but not for validator keys, and a reader can quote it as an unconditional guarantee.
- **Source:** Babbush et al., "Securing Elliptic Curve Cryptocurrencies against Quantum Vulnerabilities" (Google Quantum AI and EF, arXiv 2603.28846, 30 Mar 2026). It says "> 1/3 of the stake … allows an attacker to halt finality (liveness failure), > 2/3 … grants the ability to rewrite history and censor transactions (safety failure)", and that "If more than two thirds of validators are compromised, the attacker can finalize inconsistent chains." https://arxiv.org/abs/2603.28846
- **Needs:** PQ and consensus team wording.

### "What does "harvest now, decrypt later" mean for blockchains?"

- **Current (third paragraph):** "For signatures and user funds, the risk is forward-looking. Once a cryptographically relevant quantum computer exists, exposed public keys could be used to derive private keys and authorize new transactions — but past transactions remain unaffected."
- **Suggested:** "For signatures and user funds, the risk is forward-looking. A public key revealed by a past transaction stays visible. Once a cryptographically relevant quantum computer exists, it could be used to derive the private key and authorize new transactions, for as long as that key still controls assets. Transactions that already happened are not changed by this."
- **Reason:** It says plainly that a revealed key keeps mattering while it controls assets, keeps the account-level statement consistent with the finality suggestion above, and drops the em dash.
- **Source:** Same whitepaper: Ethereum's account model puts "all accounts that have carried out transactions at risk".

### "When could a quantum computer break today's cryptography?"

- **Current:** "Most engineering roadmaps place cryptographic relevance in the early-to-mid 2030s, assuming continued progress in error correction, qubit scaling, and manufacturing. A 2026 estimate puts breaking 256-bit elliptic-curve cryptography at roughly 1,200 to 1,450 logical qubits, or under half a million physical qubits on superconducting hardware, running sustained fault-tolerant operation. That is far beyond current machines." Later: "Even if a cryptographically relevant machine is 8–12 years away, preparation must happen now."
- **Suggested:** "Nobody knows when a quantum computer able to break Ethereum's current cryptography will exist. Progress depends on hardware, error correction and running large computations reliably. A 2026 estimate by Google Quantum AI and the EF found that breaking 256-bit elliptic-curve cryptography needs fewer than 1,200 logical qubits and 90 million Toffoli gates, or fewer than 1,450 logical qubits and 70 million. On superconducting hardware with a one-in-a-thousand physical error rate, that could run in minutes on fewer than half a million physical qubits. Estimates like these describe what a future machine would need, not when it will be built. Upgrading a global, decentralized network takes time, so Ethereum is preparing now."
- **Reason:** No source on the site supports "most engineering roadmaps … early-to-mid 2030s" or "8–12 years away". The cited paper gives resource estimates, not a delivery date. The suggestion keeps its numbers as the paper states them. The other claims in the second paragraph ("an engineering challenge rather than a scientific one", capability emerging gradually) also have no source and could be cut.
- **Source:** arXiv 2603.28846, abstract. (It is the same Google Quantum AI and EF paper as the site's `google-ef` source.)
- **Needs:** PQ team: is there a defensible, dated source for any forecast?

### "Which parts of Ethereum are most exposed to a future quantum computer?"

- **Current:** "In order of priority: … (4) Validator keys — affect consensus participation rather than directly holding assets."
- **Suggested:** Drop "In order of priority", or say whose assessment the order is and how it was made. Replace item (4) with: "Validator keys: about 37 million ETH was staked in February 2026, and a large-scale compromise could halt finality or finalize conflicting chains." Keep: "public keys exposed after first transaction" (receiving ETH alone does not reveal the key).
- **Reason:** Ranking validators last understates the systemic risk the whitepaper describes. The account-exposure wording is already right.
- **Source:** arXiv 2603.28846: "As of February 2026, about 37 million ETH is staked and exposed to potential slashing and ejection due to quantum attacks exploiting the Consensus Vulnerability".

### "What happens to dormant funds and lost wallets?"

- **Current:** "Accounts that have never revealed a public key are not directly exposed." Later: "Unlike Bitcoin, where roughly 5% of the supply is associated with early address formats widely believed to be abandoned (including Satoshi's ~1M BTC), Ethereum's equivalent long-dormant exposure is closer to 0.1% (an EF estimate). … This significantly smaller proportion makes the "do nothing" option much more viable for Ethereum than it would be for Bitcoin."
- **Suggested:** "There is no decision on what Ethereum should do about accounts that cannot or do not migrate. Some accounts are inactive for years; others belong to people who have lost their keys, and the two are hard to tell apart. An account that has never revealed its public key is not exposed while its funds sit still, but spending from it reveals the key. Any protocol-level intervention would need broad community agreement. The team's focus is on making migration paths easy and widely supported, to keep the pool of unmigrated funds small whichever path is chosen."
- **Reason:**
  - The Bitcoin figures don't match the whitepaper. It gives "a little over 1.7 million bitcoin (nearly 9% of all bitcoin)" in P2PK scripts, and up to 2.3 million BTC of dormant quantum-vulnerable bitcoin.
  - No primary source was found for "0.1% (an EF estimate)", or for the method behind it.
  - "Do nothing is much more viable" is a governance preference, not a technical result.
  - "Not directly exposed" needs the at-rest qualification: the whitepaper says the first fast-clock machines "would enable on-spend attacks on public mempool transactions" of some cryptocurrencies, while for Ethereum it finds early fast-clock machines "unlikely to be able to launch on-spend attacks"; the risk is to keys already exposed.
- **Source:** arXiv 2603.28846.
- **Needs:** PQ team: the source and method for 0.1%, or remove it; and whether to compare with Bitcoin at all.

### "When will the transition happen?"

- **Current:** "No single fixed date. The target is H1 2027. In its December 2, 2026 statement …" (linked to x.com)
- **Suggested:** Replace "The target is H1 2027." with "Ethlabs gave H1 2027 as its target on 8 December.", keep the rest, and add after that sentence: "The EF favors releasing the Hegotá upgrade on Mainnet in Q1 2027, which covers user accounts; PQ Orbit, the first post-quantum consensus, is scheduled for the Izar upgrade after it, which has no Mainnet date. Wallets, applications and other infrastructure will adopt the new protections on their own timelines." Prefer an EF blog link to the X post for the statement, if one exists. Write the date day first, "2 December 2026".
- **Reason:** It aligns the answer with PQAI #2 and separates the development target, the fork and adoption.
- **Source:** PQAI #2, 8 Dec 2026, https://blog.ethereum.org/2026/12/08/pqai-2
- **Updated 23 December 2026:** The suggested text now reflects All Core Devs Consensus #194, which scheduled PQ Orbit for Izar on 22 December. Still pending review. [ACDC #194 corrected transcript, 01:06–01:08](https://github.com/ethereum/pm/blob/8428d91c87aaf53e2e32ba4697b5e805cd0812bd/.github/ACDbot/artifacts/acdc/2026-12-22_194/transcript_corrected.vtt)
- **Updated 28 December 2026:** The suggestion no longer keeps "The target is H1 2027.": H1 2027 is Ethlabs' target, as in "/faq/, transition date" above.

- **Current:** “No single fixed date. The target is H1 2027.”
- **Suggested:** “There is no single date. Ethlabs targets the first half of 2027. Core developers put post-quantum key registration in Heze and its execution companion, followed by the validator signature switch in Izar. Bogotá will bring Frame transactions. The three upgrades have no confirmed Mainnet dates.”
- **Reason:** The 29 December execution call split Hegotá’s scope. Ansgar Dietrichs confirmed the sequence at 00:21:27 and the Bogotá name at 01:05:01. [ACDE #252 corrected transcript](https://github.com/ethereum/pm/blob/3507b463e9d8102cf12f8d332511454692ec3510/.github/ACDbot/artifacts/acde/2026-12-29_252/transcript_corrected.vtt)

### "How is work split between the execution and consensus layers?"

- **Current:** "evaluation of candidate schemes (Falcon, Dilithium, SPHINCS+)" and "a minimal zkVM for aggregation (leanMultisig)". No data layer.
- **Suggested:** "At the execution layer: Frame transactions (EIP-8141), scheduled for Hegotá, let accounts adopt new signature schemes; the draft verifies leanSPHINCS, a hash-based scheme, natively, and precompiles for other schemes (ML-DSA, Falcon) are proposed separately; the ML-DSA precompile (EIP-8355) is declined for Hegotá. On the consensus side: leanXMSS signatures, with key registration (EIP-8483) scheduled for Hegotá and PQ Orbit (EIP-8558, a draft that does not aggregate the signatures) scheduled for Izar. PQ Orbit is meant to be temporary, until aggregation with leanVM is ready. At the data layer: EIP-8479, a draft, proposes hash-based commitments for blob data. EthLib, a formally verified Lean 4 library, covers consensus, execution and cryptographic primitives." The leanMultisig change is already suggested above.
- **Reason:** The candidate list predates the leanSPHINCS choice in the EIP-8141 draft, and the data layer is missing.
- **Source:** EIP-8141 (draft); EIP-8051, 8052 and 8355 (proposed precompiles); EIP-8483; EIP-8479 (ethereum/EIPs#12604); PQAI #2 (pq-devnet-1: XMSS aggregated by leanVM).
- **Updated 23 December 2026:** The suggested text now reflects All Core Devs Consensus #194, which scheduled PQ Orbit for Izar on 22 December. Still pending review. [ACDC #194 corrected transcript, 01:06–01:08](https://github.com/ethereum/pm/blob/8428d91c87aaf53e2e32ba4697b5e805cd0812bd/.github/ACDbot/artifacts/acdc/2026-12-22_194/transcript_corrected.vtt)

- **Current:** “Work advances on both fronts in parallel.”
- **Suggested:** “Heze and its execution companion will let validators and builders register post-quantum keys. Izar is scheduled to switch validators to those keys using PQ Orbit. Bogotá will bring Frame transactions and account migration changes.”
- **Reason:** The call agreed to move registration into a separate fork ahead of Frame transactions at 00:21:27. [ACDE #252 corrected transcript](https://github.com/ethereum/pm/blob/3507b463e9d8102cf12f8d332511454692ec3510/.github/ACDbot/artifacts/acde/2026-12-29_252/transcript_corrected.vtt)

### "What limits post-quantum cryptography onchain today?"

- **Current:** "BLS's native aggregation has no post-quantum equivalent — SNARK-based methods are being developed."
- **Suggested:** "Post-quantum signatures have no aggregation as simple as BLS's. Ethereum's designs aggregate them with proofs (leanVM), and PQ Orbit, scheduled for the Izar upgrade, has fewer validators attest each epoch until aggregation is ready."
- **Reason:** It reflects the current consensus work and drops the em dash.
- **Source:** PQAI #2 (pq-devnet-1); Forkcast, PQ-CL #8; the PQ Orbit proposal on Ethereum Magicians.
- **Updated 23 December 2026:** The suggested text now reflects All Core Devs Consensus #194, which scheduled PQ Orbit for Izar on 22 December. Still pending review. [ACDC #194 corrected transcript, 01:06–01:08](https://github.com/ethereum/pm/blob/8428d91c87aaf53e2e32ba4697b5e805cd0812bd/.github/ACDbot/artifacts/acdc/2026-12-22_194/transcript_corrected.vtt)

### "What will migrating cost?"

- **Current:** "Larger signatures could increase gas costs. Heavier verification could raise validator operating costs. …"
- **Suggested:** Start with: "The cost of moving an account has not been set. It will depend on the migration method, the wallet and network fees at the time, and your wallet should explain any steps and costs when an option is ready." Then keep the current text.
- **Reason:** The answer doesn't say what a user will pay. No source gives a fee, so the suggestion says so plainly.
- **Source:** EIP-8141 draft (the native verification charge is one part of the total cost, per the `eip8141` brief).

- **Current:** The answer has no link to the newer answer on transaction costs.
- **Suggested:** Add at the end: "For what a transaction is expected to cost, see <a href="/faq/#q-will-post-quantum-transactions-cost-more">Will post-quantum transactions cost more?</a>"
- **Reason:** The FAQ now has two answers on cost. This one covers the general trade-offs; the newer one, under "Your ETH and wallet", gives the gas estimates from the 15 December 2026 community call and explains gas used against the fee paid. The newer answer already links here.
- **Source:** [App and wallet community call](https://forkcast.org/calls/pqai/001/).

## /transition/, Protocol layers roadmap notes (src/data/transition.ts)

- **Current:** “Roadmap: leanSPHINCS frames (H*) → leanSPHINCS aggregation (Izar) → PQAI L1 (J*)”
- **Suggested:** “Draft roadmap: leanSPHINCS frame (Hegotá) → mempool aggregation (I*) → PQAI L1 milestone (I*)”
- **Reason:** The 14 December draft calls the I* headliner mempool aggregation. It moves the PQAI L1 milestone from J* to I*. [Strawmap](https://strawmap.org/)

- **Current:** “Roadmap: leanXMSS registrations (H*) → leanXMSS attestations (Izar) → PQAI L1 (J*)”
- **Suggested:** “Draft roadmap: leanXMSS registrations (Hegotá) → leanXMSS attestations and PQAI L1 milestone (I*)”
- **Reason:** The 14 December draft puts leanXMSS attestations and the PQAI L1 milestone at I*. [Strawmap](https://strawmap.org/)

- **Current:** “Roadmap: leanDA sampling (Izar) → PQAI L1 (J*)”
- **Suggested:** “Draft roadmap: leanDA sampling and PQAI L1 milestone (I*)”
- **Reason:** The 14 December draft puts both milestones at I*. [Strawmap](https://strawmap.org/)

## /transition/, Execution layer status line

- **Updated 30 December 2026:** Use the second entry; the first predates ACDE #252. Until it is applied, `/transition/` and `transition.md` are the only current pages that say “scheduled for Hegotá” in the present tense. A note on the page explains it, and `npm run test:seo` allows that one sentence. When it changes, remove `PROTECTED` from `scripts/check-seo.mjs`.

- **Current:** “Frames is scheduled for Hegotá. The migration proposals are still being tested.”
- **Suggested:** “Frames and the two migration proposals (EIP-7851 and EIP-8151) are scheduled for Hegotá. Testing continues on devnets.”
- **Reason:** All Core Devs Execution #251 scheduled EIP-7851 and EIP-8151 for Hegotá on 17 December. [ACDE #251 transcript, 00:42:15 and 00:42:39](https://github.com/ethereum/pm/blob/b00119d7cbd3e42cac19e80454572b7cd60456bb/.github/ACDbot/artifacts/acde/2026-12-17_251/transcript_corrected.vtt)

- **Current:** “Frames is scheduled for Hegotá. The migration proposals are still being tested.”
- **Suggested:** “Frame transactions and the two account migration proposals, EIP-7851 and EIP-8151, are scheduled for Bogotá. Testing continues on devnets.”
- **Reason:** The 29 December call put registration in its own fork and kept the name Bogotá for the Frame transactions fork. See 00:21:27 and 01:05:01. [ACDE #252 corrected transcript](https://github.com/ethereum/pm/blob/3507b463e9d8102cf12f8d332511454692ec3510/.github/ACDbot/artifacts/acde/2026-12-29_252/transcript_corrected.vtt)

### Frame transactions / Base gas in the worked example (18 Dec 2026)

- **Current:** “On top of the frames, the transaction pays a fixed cost computed from its contents alone: 12,000 gas, plus 475 per frame, plus the bytes it carries, plus 2,800 per ECDSA signature, plus 6,000 per frame that sends ETH to another account.”
- **Suggested:** “The draft sets a base cost of 9,000 gas for a Frame transaction. The transaction also pays for each frame, the data it carries, signature checks and frames that send ETH to another account.” Recalculate Figure 6 and its worked example from the same draft revision.
- **Reason:** The draft lowers the intrinsic base cost from 12,000 to 9,000 gas. [EIP-8141 revision](https://github.com/ethereum/EIPs/commit/cd68a8f704038dd75361225044e852582f1d4ed1)

### Frame transactions / Gas floor in the worked example (19 Dec 2026)

- **Current:** “When the payer light turns on, the payer reserves the worst case: the fixed cost plus every frame’s full budget.”
- **Suggested:** “When the payer light turns on, the payer reserves the larger of two amounts: the fixed cost plus every frame’s full budget, or a minimum charge for the transaction’s size plus every frame’s state budget. The minimum charge is 9,000 gas plus a per-byte rate for the frames’ encoded bytes.”
- **Reason:** The worked example should account for the gas floor. The draft applies 48 gas per proof byte for built-in verifiers and 64 gas per byte for other encoded frame bytes. Use the same draft revision for this change and the base cost correction above. [EIP-8141 revision](https://github.com/ethereum/EIPs/commit/cb3cde07849e7e8066789c44a5cffac3e66cad48)

### Frame transactions / Native proof verifier (21 Dec 2026)

- **Current:** “Where do signatures go? In the transaction’s `signatures` list. Each entry is `[scheme, signer, msg, signature]`: the method (scheme 1 is ECDSA), the signing account (empty means the sender), the message signed (empty means the whole transaction), and the signature bytes. Ethereum checks every entry before the first frame runs, and the transaction is invalid if one fails. Check frames can then read which entries were checked.”
- **Suggested:** “A native leanSPHINCS proof frame carries a 40-byte public key, a 40-byte message and a 6,772-byte signature. The draft charges 23,500 gas for verification. A separate minimum charge accounts for the bytes in the transaction.”
- **Reason:** The 21 December EIP-8141 draft supersedes the smaller verifier described in the earlier proof frame suggestion. The first joint devnet uses the earlier parameters, and the second devnet’s execution fixtures are still pending. [EIP-8141 revision](https://github.com/ethereum/EIPs/commit/4f04861db98989304507e1bce87ae11e0de4f33f)

### llms.txt / Execution layer summary (21 Dec 2026)

- **Closed 30 December 2026:** both entries below. The summary is now built from the briefs, which say “Scheduled for Bogotá”.

- **Current:** “The published leanSPHINCS parameters (github.com/ethereum/lean-sphincs) give a 36-byte public key and a 5,646-byte signature; the scheme is under audit. The route for retiring existing ECDSA keys is still open.”
- **Suggested:** “The 21 December Frame transaction draft verifies leanSPHINCS signatures of 6,772 bytes with 40-byte public keys. The first joint Hegotá devnet uses the earlier 36-byte keys and 5,646-byte signatures. The scheme is under audit. Hegotá is scheduled to include EIP-7851 and EIP-8151. The testing call selected EIP-8565 for the second joint devnet.”
- **Reason:** The latest Frames draft and the first joint devnet use different verifier revisions. The 17 December execution call scheduled the two migration proposals, and the 21 December testing call selected VOUCH for devnet testing. [EIP-8141 revision](https://github.com/ethereum/EIPs/commit/4f04861db98989304507e1bce87ae11e0de4f33f), [ACDE #251](https://forkcast.org/calls/acde/251/), [ACDT #108](https://forkcast.org/calls/acdt/108/)

- **Current:** “Frame transactions (EIP-8141, scheduled for Hegotá) let accounts set their own validation rules and leave ECDSA without a flag day.”
- **Suggested:** “Frame transactions (EIP-8141), scheduled for Bogotá, let accounts set their own validation rules and migrate to new signatures over time.”
- **Reason:** The 29 December execution call retained Bogotá for the Frame fork after moving key registration to an earlier fork. [ACDE #252 corrected transcript, 00:21:27 and 01:05:01](https://github.com/ethereum/pm/blob/3507b463e9d8102cf12f8d332511454692ec3510/.github/ACDbot/artifacts/acde/2026-12-29_252/transcript_corrected.vtt)

## /plan/, the plan diagram (src/data/pq-path.ts)

- **Updated 30 December 2026:** The PR "Plan: path diagram after ACDE #252 (for PQ team review)" proposes the entries below to the team, some with changed wording. They stay here until the team has reviewed it.

### Izar's column

- **Current:** `when: 'Q1/Q2 2027', tag: 'L1 PQAI, date open'`
- **Suggested:** `when: 'Date open', tag: 'L1 PQAI'`
- **Reason:** No published source gives Izar a quarter. ACDC #194 scheduled PQ Orbit for Izar and set no activation date, and the homepage timeline says "Date open". If the team keeps an estimate, name whose it is.

### "0x00 credentials retired" (`cred-00`)

- **Current title:** "0x00 credentials retired"
- **Suggested title:** "New 0x00 validators blocked"
- **Current line under it:** "move to 0x01 or 0x02"
- **Suggested line:** "existing ones keep running"
- **Current text:** "0x00 (BLS) withdrawal credentials are disabled at Hegotá. Holders must move to 0x01 or 0x02 credentials to preregister. What happens to the stake of those who do not is still open."
- **Suggested text:** "From Hegotá, deposits can no longer create validators with 0x00 (BLS) withdrawal credentials (EIP-8365). Existing 0x00 validators are not affected: they keep validating, earn rewards, and can still be topped up or converted to 0x01. To register post-quantum keys through EIP-8483, a validator needs 0x01 or 0x02 credentials. Retiring the remaining 0x00 validators would take a separate, later change."
- **Reason:** EIP-8365 only stops new ones: "Existing `0x00` validators are unaffected", and it calls itself "the first stage of a staged deprecation". EIP-8483 says the consensus layer ignores registrations for 0x00 validators, which "must first change to execution withdrawal credentials". The current title reads as if existing validators lose their credentials at Hegotá. It was there before the date attribution change.
- **Source:** https://eips.ethereum.org/EIPS/eip-8365, https://eips.ethereum.org/EIPS/eip-8483 ("Validators without execution withdrawal credentials")

### "mid-Jan 2027 (target)" (`prereg`)

- **Current:** `sub: 'mid-Jan 2027 (target)'`, `when: 'Mid-January 2027 (target, not decided)'`
- **Suggested:** `sub: 'date open'`, `when: 'Date open'`, and in the text, "The date is open." in place of "about mid-January 2027, a date that is not decided yet", unless the team can link a source for mid-January.
- **Reason:** The diagram links no source for mid-January, and EIP-8483 gives no deployment date. Submitting keys to the contract is also not the end of the step: the consensus layer records them from Hegotá, and they take effect only at a later fork. EIP-8483 is still a Draft.
- **Source:** https://eips.ethereum.org/EIPS/eip-8483

### "leanXMSS preregistrations" (`xmss-reg`)

- **Current:** “Consensus clients start processing preregistrations at Hegotá, and registration stays open after it.”
- **Suggested:** “Heze lets consensus clients record keys. The cutoff and whether validators can register after Izar remain open.”
- **Reason:** The 29 December call moved registration to Heze and its execution companion. The consensus breakout discussed late registration on 28 December and left it open. [ACDE #252 corrected transcript](https://github.com/ethereum/pm/blob/3507b463e9d8102cf12f8d332511454692ec3510/.github/ACDbot/artifacts/acde/2026-12-29_252/transcript_corrected.vtt), [28 December consensus breakout, 00:28:15–00:30:55 and 01:24:50–01:25:39](https://github.com/ethereum/pm/blob/f8d351bc5d0aa4a86b008ecaac4ab5871ba652bb/.github/ACDbot/artifacts/acdt/2026-12-28_109/transcript_cl.vtt)

### "leanSPHINCS frame" (`sphincs-frame`)

- **Current:** “Frame transactions (EIP-8141), scheduled for Hegotá, let each account set its own validation rules.”
- **Suggested:** “Frame transactions (EIP-8141), scheduled for Bogotá, let each account set its own validation rules.”
- **Reason:** The execution call separated registration and Frame transactions. The diagram would also need to show Bogotá after Izar. See 00:21:27 and 01:05:01. [ACDE #252 corrected transcript](https://github.com/ethereum/pm/blob/3507b463e9d8102cf12f8d332511454692ec3510/.github/ACDbot/artifacts/acde/2026-12-29_252/transcript_corrected.vtt)

### "L1 PQAI ready" (`pqai-l1-orbit`)

- **Current:** “Consensus and execution secured by hash-based cryptography, at Izar.”
- **Suggested:** “Consensus secured by hash-based cryptography at Izar. Frame transactions, which let accounts sign with hash-based signatures, come in Bogotá, after Izar.”
- **Reason:** The 29 December execution call kept Frame transactions in Bogotá, aimed at late March, with Heze and Izar before it. The node's link from `sphincs-frame` would also need to move. If accepted, the title "L1 PQAI ready" would no longer fit Izar's column: either retitle the node (for example "Consensus PQ ready") or move the north-star after Bogotá. [ACDE #252 corrected transcript, 00:21:27, 00:22:04 and 01:05:01](https://github.com/ethereum/pm/blob/3507b463e9d8102cf12f8d332511454692ec3510/.github/ACDbot/artifacts/acde/2026-12-29_252/transcript_corrected.vtt)

### "Izar staker changes" (`staker`)

- **Current:** “ACDC #194 agreed on a preparatory fork, about 1,000 epochs (around four days) before Izar, that stops processing registrations.”
- **Suggested:** “ACDC #194 agreed on a preparatory fork, about 1,000 epochs (around four days) before Izar, to stop processing registrations. The 28 December consensus breakout reopened that plan, and the registration cutoff is open.”
- **Reason:** The breakout discussed keeping registration open after Izar and later leaned toward leaving late registration out, pending operator feedback. [28 December consensus breakout, 00:28:15–00:30:55 and 01:24:50–01:25:39](https://github.com/ethereum/pm/blob/f8d351bc5d0aa4a86b008ecaac4ab5871ba652bb/.github/ACDbot/artifacts/acdt/2026-12-28_109/transcript_cl.vtt)

### "Full attestation restored" (`orbit-agg`)

- **Current:** “The design is not settled: PQ Gasper (EIP-8530), with leanVM aggregating the signatures, or PQ decoupled consensus (PQ-DC), which was proposed as the next step on the 15 December call.” Link label: “PQ Gasper (EIP-8530)”.
- **Suggested:** “The design is not settled. Options include aggregating the leanXMSS signatures with leanVM, or PQ decoupled consensus (PQ-DC), which was proposed as the next step on the 15 December call.” Link label: “Post-quantum consensus signatures (EIP-8530)”.
- **Reason:** On 30 December, EIPs pull request #13019 removed the aggregation-specific changes from EIP-8530, which now covers only the switch from BLS to XMSS signatures and is titled “Post-Quantum Consensus Signatures”. The brief this node links to now carries that title. [EIP-8530 at 7e9692c7](https://github.com/ethereum/EIPs/blob/7e9692c7af4ce1a83de5d62e9716bac94f24c732/EIPS/eip-8530.md), [EIPs #13019 merge](https://github.com/ethereum/EIPs/commit/962817682b75d9b1c14534210f75ca54f6faa7e9)

### Orbit devnets (`orb-devnet`)

- **Current:** `sub: 'orb-devnet-0 is live'`
- **Suggested:** `sub: 'orb-devnet-1 is live'`
- **Reason:** ethPandaOps archived orb-devnet-0 on 26 December and launched orb-devnet-1 on 28 December. [Archive commit](https://github.com/ethpandaops/ethereum-devnets/commit/c659dfae47f53db0c05df07e8212c87422f82d0c), [orb-devnet-1 notes](https://notes.ethereum.org/@ethpandaops/orb-devnet-1)

- **Current:** “The PQ Orbit devnets. orb-devnet-0 has been live since 17 December 2026 and tests PQ Orbit from genesis. orb-devnet-1 is upcoming, with no launch date set, and activates PQ Orbit at the Izar fork.”
- **Suggested:** “orb-devnet-0 tested PQ Orbit from genesis and was retired on 26 December 2026. orb-devnet-1 launched on 28 December 2026 with Izar and PQ Orbit active from genesis.”
- **Reason:** The deployment record and devnet notes establish the retirement and the launch. [Archive commit](https://github.com/ethpandaops/ethereum-devnets/commit/c659dfae47f53db0c05df07e8212c87422f82d0c), [orb-devnet-1 notes](https://notes.ethereum.org/@ethpandaops/orb-devnet-1)

### Plan note (`PATH_NOTE`)

- **Current:** “ACDC #194 placed PQ Orbit in Izar”
- **Suggested:** “ACDC #194 scheduled PQ Orbit for Izar”
- **Reason:** “Scheduled for” gives the fork stage and matches the wording used elsewhere on the site. [ACDC #194 transcript](https://github.com/ethereum/pm/blob/f8d351bc5d0aa4a86b008ecaac4ab5871ba652bb/.github/ACDbot/artifacts/acdc/2026-12-22_194/transcript_corrected.vtt)

- **Current:** “agreed on a preparatory fork, about 1,000 epochs (roughly four days) before Izar, that stops key registrations”
- **Suggested:** “agreed to stop processing key registrations in a preparatory fork about 1,000 epochs (roughly four days) before Izar.”
- **Reason:** The current phrasing can make “that stops key registrations” read as a description of Izar. The 28 December consensus breakout moved away from the preparatory fork and cutoff, then leaned toward leaving late registration out pending operator feedback. Revisit the sentence to reflect that both questions remain open. [ACDC #194 transcript](https://github.com/ethereum/pm/blob/f8d351bc5d0aa4a86b008ecaac4ab5871ba652bb/.github/ACDbot/artifacts/acdc/2026-12-22_194/transcript_corrected.vtt), [28 December consensus breakout](https://github.com/ethereum/pm/blob/f8d351bc5d0aa4a86b008ecaac4ab5871ba652bb/.github/ACDbot/artifacts/acdt/2026-12-28_109/transcript_cl.vtt)

- **Current:** “Other dates and placements are not yet checked against published sources.”
- **Suggested:** “Other dates and fork placements still need to be checked against published sources.”
- **Reason:** The note refers to which upgrades include the proposed changes. “Fork placements” makes that explicit.

- **Current:** “Review draft of 23 December 2026, from the team's annotations. ACDC #194 placed PQ Orbit in Izar and agreed on a preparatory fork, about 1,000 epochs (roughly four days) before Izar, that stops key registrations. Izar's date is still open. Other dates and placements are not yet checked against published sources.”
- **Suggested:** “Heze and a separate execution fork will handle key registration. Izar is scheduled to switch validators to their post-quantum keys with PQ Orbit. Bogotá will bring Frame transactions. The registration cutoff and the Mainnet dates are open.”
- **Reason:** The 29 December call separated key registration from Frame transactions. The 28 December consensus breakout reopened the earlier cutoff plan. [ACDE #252 corrected transcript](https://github.com/ethereum/pm/blob/3507b463e9d8102cf12f8d332511454692ec3510/.github/ACDbot/artifacts/acde/2026-12-29_252/transcript_corrected.vtt)

## /faq/, "When will the transition happen?" (src/data/faq.ts), whole first paragraph

- **Updated 29 December 2026:** This combined paragraph predates the 29 December execution call. Use the newer "/faq/, transition date" suggestion above for the fork names: Heze and its execution companion, then Izar, then Bogotá. [ACDE #252 corrected transcript, 00:21:27 and 01:05:01](https://github.com/ethereum/pm/blob/3507b463e9d8102cf12f8d332511454692ec3510/.github/ACDbot/artifacts/acde/2026-12-29_252/transcript_corrected.vtt)
- **Suggested, bringing the entries above together:** "No single fixed date. On 8 December 2026, Ethlabs said it believes Ethereum will be PQAI, secured against quantum computers and AI, by H1 2027. The Ethereum Foundation favors releasing the Hegotá upgrade on Mainnet in Q1 2027. Both are targets: Hegotá and Izar do not have confirmed Mainnet activation dates. Wallets and applications will finish migrating on their own timelines."
- **Reason:** The answer gives H1 2027 with no name. Ethlabs' sentence is about Ethereum as a whole ("We believe Ethereum will be PQAI by H1 2027"), so the suggestion keeps that scope and presents it as Ethlabs' belief.
- **Source:** https://x.com/ethlabs_org/status/2130347698826125795, https://blog.ethereum.org/2026/12/08/pqai-2

## EF blog, "Consensus Layer upgrade for January 7, 2027" (30 Dec 2026), for Protocol to verify

- **Current, in the post's FAQ on Glamsterdam:** "The consensus client releases listed above already include it, but you will also need a compatible execution client."
- **Discrepancy:** The post lists Silver v0.1.0-alpha.33. That tag's Mainnet configuration sets the pause at epoch 501,248 but leaves the Gloas fork epoch unscheduled (`gloas_fork_epoch: unscheduled()`), so the release would not follow Glamsterdam on Mainnet on 26 January 2027.
- **Suggested:** Protocol checks with the Silver team. If the configuration is confirmed, the post says that Silver needs a later release for Glamsterdam.
- **On this site:** Silver is listed for 7 January as an alpha release, and as not ready for 26 January. Change this only when a newer Silver release schedules Gloas on Mainnet.
- **Source:** [EF announcement](https://blog.ethereum.org/2026/12/29/cl-upgrade-jan727), [Silver's Mainnet configuration at the tag](https://github.com/gattaca-com/silver/blob/v0.1.0-alpha.33/crates/config/chain_spec/src/lib.rs#L849-L852)


## /plan/, PQ Orbit devnets in the fork diagram (1 Jan 2027)

- **Current:** “orb-devnet-0, orb-devnet-1” and “orb-devnet-1 is live”
- **Suggested:** “PQ Orbit devnets” and “orb-devnet-2 is live”
- **Reason:** ethPandaOps retired orb-devnet-1 on 1 January. Dora shows finalized epochs on orb-devnet-2. [Archive commit](https://github.com/ethpandaops/ethereum-devnets/commit/c4b8fbed9e2424cdedce95b4752ace9058d67b91), [Dora epoch 32](https://dora.orb-devnet-2.ethpandaops.io/api/v1/epoch/32)

- **Current:** “The PQ Orbit devnets. orb-devnet-0 tested PQ Orbit from genesis and was retired on 26 December 2026. orb-devnet-1 launched on 28 December 2026 with PQ Orbit active from genesis, and collects networking data. The full Heze-to-Izar transition is planned for izar-devnet-0.”
- **Suggested:** “orb-devnet-0 and orb-devnet-1 tested PQ Orbit from genesis and are retired. orb-devnet-2 launched on 1 January 2027 to measure how different core sizes affect the network. The full Heze-to-Izar transition is planned for izar-devnet-0.”
- **Reason:** The new deployment tests different core sizes with Izar active from genesis. [Deployment configuration](https://github.com/ethpandaops/ethereum-devnets/blob/a6ad49e7f814831d4f5dbe6db3aa2ac8c26b13c6/networks/orb/devnet-2/network.yaml), [Dora genesis epoch](https://dora.orb-devnet-2.ethpandaops.io/api/v1/epoch/0)
