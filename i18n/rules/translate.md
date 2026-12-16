# Translating pq.ethereum.org

Read this whole file before translating. It is the brief for anyone, person or model, who adds
translations to `i18n/tm/<code>.json`. `docs/i18n.md` explains the loop around it.

## The job

`npm run i18n -- status <code>` writes `i18n/.work/<code>.pending.json`. Each item is one English
segment (`src`) with:

- `pages`: where it appears; `before` / `after`: the text around it on the page.
- `previous`: when present, the English this segment replaced and its translation. Edit that
  translation to match the new English, and change nothing that did not change in English.
- `terms`: glossary terms in it; their forms are in the file's `glossary` list.

Write a JSON object `{ "<src exactly as given>": "<translation>" }` to a file in `i18n/.work/`, then
run `npm run i18n -- apply <code> <file>`. It rejects any translation that breaks a rule a script can
check, and prints warnings. Fix every rejection and apply again. Read the warnings and fix the real
ones.

## Format: never break these

- `<0>…</0>` wraps text with markup around it (a link, bold). `<1/>` stands for something that is not
  translated (code, an icon, a line break). Keep every placeholder, exactly once. Move them where the
  grammar of the sentence needs them; keep each paired one around the words it marks.
- `{D0}`, `{D1}`: dates, formatted for the language when the page is built. Keep them as they are. Do
  not write a date yourself, and do not add 日 or "de" around them: `截至 {D0}`, `el {D0}`.
- `{name}` (`{shown}`, `{date}`): a value a script fills in. Keep it.
- The text is HTML-escaped: keep `&amp;` and `&lt;` as they are. Add no markup of your own.
- Keep every number as English writes it (`#250`, `1,894`, `EIP-8141`, `H1 2027`). Exception in Spanish: H1/Q1 are spelled out in prose (`el primer semestre de 2027`, `el primer trimestre de 2027`) and shortened in labels (`1.er sem. 2027`, `T1 2027`). Exception in Chinese: H1/H2 are `2027年上半年` / `2027年下半年` and Q1 is `2027年第一季度`, in prose and labels alike.

## What stays English

- Names of people, and of projects, specs, clients, calls and programs: leanVM, leanXMSS, leanSig,
  FOCIL, PQ Gasper, PQ Orbit, Forkcast, EthLib, PQAI, PQAI27, Hegotá, Glamsterdam, Pectra, ACDE #250,
  ACDC #193, PQ Interop #35, PQ-CL #6. The glossary marks them `keep`.
- Algorithm and standard names and acronyms: ECDSA, BLS, KZG, ML-DSA, Falcon, XMSS, SNARK, STARK, EIP-n.
- A segment that is only a name or a code stays as it is.

Translate the rest, titles included: brief titles, post titles, EIP titles after the number
("EIP-8298 / SETCODEFROM Code Reuse Instruction": translate "Code Reuse Instruction", keep the rest).

## Faithful first

The site's value is that it never overstates. A translation must say exactly what the English says:

- Keep the strength of every claim. "Proposed" is not "planned"; "considered" is not "scheduled";
  "a target" is not "a deadline"; "may", "could" and "is expected to" keep their doubt. Keep tense:
  what "was declined" stays in the past; what "is due on {D0}" is still to come.
- Keep negations, numbers, who did what, and every qualifier ("not user wallets", "for now").
- Add nothing, drop nothing. No explanations in brackets the English does not have.
- When English spells out an acronym, spell out the translated long form and keep the acronym:
  "Ethereum Improvement Proposal (EIP)" is "以太坊改进提案 (EIP)" / "Propuesta de Mejora de Ethereum (EIP)".
  Spanish has a short list of exceptions (see Spanish below).

Use these words for the site's states and labels, always the same:

| English | zh | es |
|---|---|---|
| Live | 已上线 | Activo |
| Decision | 决定 | Decisión |
| Proposal | 提案 | Propuesta |
| Prototype | 原型 | Prototipo |
| Specified | 已形成规范 | Especificado |
| Session | 会议 | Sesión |
| Position | 立场 | Postura |
| Target | 目标 | Objetivo |
| Checkpoint | 检查点 | Punto de control |
| Declined | 已拒绝 | Rechazado |
| Reference | 参考 | Referencia |
| Scheduled for (a fork) | 已排定纳入 | Programado para |
| Considered for (a fork) | 考虑纳入 | Considerado para |
| Proposed for (a fork) | 提议纳入 | Propuesto para |
| Declined for (a fork) | 拒绝纳入 | Rechazado para |
| Draft (an EIP) | 草案 | Borrador |
| devnet | 开发网 | red de desarrollo |
| Mainnet | 主网 | Red principal |
| fork / upgrade | 分叉 / 升级 | bifurcación / actualización |
| lane | 方向 | área |
| brief | 简报 | ficha |
| the record | 记录 | el registro |
| Updates (the page) | 更新 | Novedades |
| Hardening (the lane) | 加固 | Refuerzo |
| Scope (the lane) | 范围 | Alcance |
| Held (an event) | 已举行 | Realizado |
| Next (an event) | 下一场 | Próximo |
| Working session | 工作会议 | Sesión de trabajo |
| Recorded decision | 已记录的决定 | Decisión registrada |
| claim (the kind of statement) | 声明 | afirmación |
| event (a call, a workshop) | 活动 | evento |
| update (an upgrade of the protocol) | 升级 | actualización |

Names of calls (ACDE #250, PQ-CL #6, PQ Interop #35, "PQ-CL Breakout #9") stay exactly as written, "Breakout" included; the generic term in prose ("a breakout call") follows the glossary.

Glossary entries marked `override` in `i18n/terms.json` replace ETHGlossary's form on this site
(blob stays Blob in Chinese; fork, client and network names stay Latin).

A key of the form `pagination::Next` is the text after `::`, in that context (a page button, not an
event). Translate only that text; the key stays as given.

## Voice

The English follows `docs/content-style.md`: plain, objective, short sentences, active voice, for a
curious reader new to the topic. Write the same way in your language. No hype, no grand words.
Headings in sentence case where the language has case. Write what a careful native technical writer
would write, not a word-for-word copy.

Share-card text (a page's `pq:card-title` and `pq:card-line`, drawn on its link-preview image) is set
large in a narrow column: keep it as short as the English allows, and use the same wording as the
image's alt text (`og:image:alt`), which repeats it.

## Chinese (zh): Simplified, Mainland usage

- Translate by meaning. Use ETHGlossary's forms (`glossary` in the pending file): 以太坊, 智能合约,
  验证者, 共识层, 零知识证明. Names that have no established Chinese form stay Latin; never invent a
  phonetic name.
- 你, never 您. Full-width punctuation (，。：；？！（）) and Mainland quotes “” ‘’ in Chinese text, never 「」
  (Taiwan and Hong Kong style), including for names such as “合并”; ASCII inside Latin
  names and numbers. One ASCII space between Chinese and a Latin word (`使用 leanVM 证明`); none
  between a number and the Chinese unit after it (`3个`, `2027年`).
- No plural "s" on anything, no English left in a sentence.
- Tense needs words: "was declined" is 已被拒绝, "is expected" is 预计.
- attestation is 证明 (ETHGlossary), but where the same text also speaks of proofs (证明), write
  验证者投票 for attestation so the two stay apart: "aggregate attestations carry a STARK proof" is
  聚合验证者投票携带 STARK 证明. Sweeping funds out of an account (EIP-7851) is 资金归集, not 扫描.
- From the native review (December 2026):
  - Page names, in the top bar, on buttons and wherever a page is named: 计划 (The plan), 更新
    (Updates), 转型 (Transition), 资料 (Resources), 指南 (What to do), 文库 (Library, kept apart
    from 资料). A brief is 简报.
  - Headlines and story copy (the home page, section intros, the hero) read as Chinese copy, not as a
    translation: rebuild the sentence, keep the meaning. "The Merge changed Ethereum's engine
    mid-flight. This time, we'll change the locks." is 上一次，我们在飞行途中给以太坊换了引擎。这一次，
    我们要换的是门锁。 "We've done this before" is 我们曾经做到过.
  - Headings are short and lead with the verb: "The path to a post-quantum L1" is 迈向后量子 L1, not
    通往后量子 L1 的路径.
  - In prose, say what a metaphor stands for: The Merge "swapped Ethereum's engine" is 更换了共识机制.
  - Advice is advisory, not an order: 建议参考相关最佳实践, not 你应该查看最佳实践; "nothing you need to
    do today" is 目前无需采取任何行动.
  - Timeline and event labels read as the action: 提出抗量子议题, not 抗量子账户已提出.

## Spanish (es): neutral Latin American

- tú, never usted. "computadora", not "ordenador". No regionalisms.
- Spanish inflects: agree glossary terms in gender and number (firmas poscuánticas).
- Sentence case for headings; month names lowercase (dates are `{D0}` anyway). Write `el {D0}` for a
  day; when the date is only a month the build fixes the article (`en enero de 2027`, `desde enero`,
  `antes de enero`, `a enero`).
- Masculine for EIPs, meta-EIPs and FOCIL (they take the state labels: Programado, Propuesto).
- One word per term: hardening is refuerzo (reforzar), champions impulsores, breakout llamada temática,
  keynote conferencia principal, attest emitir atestaciones (attesters: atestadores).
- Keep English terms the glossary keeps (blob, staking where it says so); otherwise translate.
- Acronyms Spanish engineers use as they are (STARK, SNARK, RPC, SDK) drop the spelled-out long
  form even where English has it: "pruebas STARK", "servicios RPC", "SDK". Other acronyms follow the
  general rule.
- "Mainnet" is "Red principal" at the start of a sentence, "red principal" inside one, as the glossary
  has it.
- holders: "quienes tienen ETH" / "personas con ETH", never "poseedores". support (compatibility):
  "compatibilidad" / "admitir", never "soporte" / "soportar". retire (a key, ECDSA): "desactivar" /
  "dejar de usar". "are exited" (validators): "salen automáticamente". A GitHub issue is "issue".
- leanVM is feminine (la máquina virtual): "leanVM esté lista".
- No article before "Ethereum poscuántico": "sobre Ethereum poscuántico", "Videos sobre Ethereum poscuántico".
- Don't use "poscuántico" as a bare adjective on a page title ("Videos poscuánticos"); write what it is about.
