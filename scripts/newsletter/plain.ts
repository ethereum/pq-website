// The plain-language pass: an LLM copy-edits each entry's title and text so it reads well in an email
// (the record is terse, and posts from elsewhere come with teaser titles), and writes a short summary
// for the top of the email. It keeps the technical terms. Optional: release.ts runs it only
// when the INFERENCE_* settings are there, and an issue that went through it is always left as a draft
// for someone to read before it is sent.
//
// The model only rewords. Dates, links, ids and the order of the entries are never its to change, and
// every rewrite passes check() before it is used: it may not bring in a number, a month, a name or a
// decision the entry doesn't have, nor break the copy style's mechanical rules. A rewrite that fails is
// dropped and the entry keeps the site's wording; the run's report says which and why. If the model
// can't be reached or answers badly, the whole issue keeps the site's wording.
//
// The model is reached through an OpenAI-compatible chat completions API (the EF's inference service,
// as ethereum.org's Ask AI uses it):
//   INFERENCE_URL             https://inference.ethereum.foundation/v1
//   INFERENCE_API_KEY         its key                                   (secret in CI)
//   INFERENCE_CHAT_MODEL      e.g. deepseek-v4.1-flash
//   INFERENCE_FALLBACK_MODEL  optional: tried when the first model fails

import type { Entry } from './render.ts';

export type Term = { term: string; text: string };
export type Inference = { url: string; key: string; models: string[] };
type Fetch = (url: string, init?: RequestInit) => Promise<Response>;

export type Report = { id: string; status: 'rewritten' | 'kept'; reason?: string; before: { title: string; text: string }; after: { title: string; text: string } };
export type PlainResult = { model?: string; summary?: string; summaryReason?: string; entries: Entry[]; report: Report[]; error?: string };

const LIMITS = { title: 90, text: 480, summary: 560 };

// ---- Checks ---------------------------------------------------------------------------------------

// ("may" is left out: as a verb it is far commoner than the month.)
const MONTHS = /\b(jan(uary)?|feb(ruary)?|mar(ch)?|apr(il)?|june?|july?|aug(ust)?|sep(t(ember)?)?|oct(ober)?|nov(ember)?|dec(ember)?|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/gi;
const NUMBER_WORDS = /\b(two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|dozens?|hundreds?|thousands?|millions?|billions?|half|twice|double|triple|first|second|third|fourth|fifth)\b/gi;
/** Words that say something was settled. The rewrite may use one only if the entry says as much. */
const SETTLED: [RegExp, RegExp][] = [
  [/\bdecid/i, /\bdecid|\bdecision/i],
  [/\bdecision/i, /\bdecid|\bdecision/i],
  [/\bapprov/i, /\bapprov/i],
  [/\bconfirm/i, /\bconfirm/i],
  [/\bagree/i, /\bagree/i],
  [/\bfinal/i, /\bfinal/i],
  [/\bschedul/i, /\bschedul/i],
  [/\blaunch/i, /\blaunch/i],
  [/\bactivat/i, /\bactivat/i],
  [/\breject/i, /\breject/i],
  [/\bcancel/i, /\bcancel/i],
  [/\bdelay/i, /\bdelay/i],
  [/\bship/i, /\bship/i],
  [/\blive\b/i, /\blive\b/i],
  [/\badopt/i, /\badopt/i],
  [/\baccept/i, /\baccept/i],
  [/\bmainnet\b/i, /\bmainnet\b/i],
  [/\bdeploy/i, /\bdeploy/i],
  [/\bcomplet/i, /\bcomplet/i],
];
/** From docs/content-style.md: patterns to remove. */
const FILLER = /\b(delve|crucial|pivotal|robust|seamless(ly)?|landscape|leverag\w*|unlock\w*|navigat\w*|journey|ensur\w*|foster\w*|holistic|empower\w*|realm|tapestry|testament|game-changer|cutting-edge|very|truly|incredibly|groundbreaking|revolutionary|exciting|importantly|ultimately|simply put|in short|the bottom line|it's worth noting)\b/i;
/** Words a rewrite may capitalize without the entry having them. */
const KNOWN = new Set(['ethereum', 'eth', 'ether', 'mainnet', 'i', 'a', 'an', 'the']);

const numbers = (s: string) => new Set([...s.matchAll(/\d[\d,.]*/g)].map((m) => m[0].replace(/[,.]+$/, '').replace(/,/g, '')));
const all = (s: string, re: RegExp) => new Set([...s.matchAll(re)].map((m) => m[0].toLowerCase().slice(0, 3)));
const words = (s: string) => new Set(s.toLowerCase().match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu) ?? []);

/** Why `out` can't stand in for `source` (with `context` as the other text it may draw names from,
 *  such as the glossary), or null when it can. */
export function check(source: string, out: string, context = '', max = LIMITS.text): string | null {
  const t = out.trim();
  if (!t) return 'empty';
  if (t.length > max) return `longer than ${max} characters`;
  if (/[—]|\s-\s|\s–\s/.test(t)) return 'uses a dash as punctuation';
  if (/https?:|www\.|[<>{}]/.test(t)) return 'contains a link, markup or braces';
  const filler = t.match(FILLER);
  if (filler) return `uses "${filler[0]}"`;

  const srcNums = numbers(source);
  for (const n of numbers(t)) if (!srcNums.has(n)) return `adds the number ${n}`;
  const srcMonths = all(source, MONTHS);
  for (const m of all(t, MONTHS)) if (!srcMonths.has(m)) return `adds a date (${m})`;
  const srcCount = all(source, NUMBER_WORDS);
  for (const w of all(t, NUMBER_WORDS)) if (!srcCount.has(w)) return `adds a count (${w}…)`;
  for (const [said, needs] of SETTLED) if (said.test(t) && !needs.test(source)) return `says something settled the entry doesn't (${t.match(said)![0]}…)`;

  // Names: any word with a capital, a digit or a capital inside (EIP, leanVM, Hoodi), other than the
  // first word of a sentence, must be in the entry or the context.
  const known = new Set([...words(source), ...words(context), ...KNOWN]);
  for (const m of t.matchAll(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu)) {
    const w = m[0];
    if (!/\p{Lu}|\d/u.test(w) || !/\p{L}/u.test(w)) continue; // plain words; bare numbers are checked above
    const before = t.slice(0, m.index).trimEnd();
    const sentenceStart = !before || /[.!?:]$/.test(before);
    const odd = /\p{Lu}/u.test(w.slice(1)) || /\d/.test(w);
    if (sentenceStart && !odd) continue;
    const base = w.toLowerCase().replace(/['’]s$/, '');
    if (!known.has(w.toLowerCase()) && !known.has(base)) return `adds the name "${w}"`;
  }
  return null;
}

// ---- The model --------------------------------------------------------------------------------------

/** What check() and the model see of an entry: its title and text, and who its sources are (Ethlabs,
 *  the EF blog), so a rewrite may say who published it. */
export const sourceOf = (e: Entry) => `${e.title}. ${e.text} ${e.sources.map((x) => x.label).join(' ')}`;

export function messages(entries: Entry[], glossary: Term[]) {
  const system = `You are the copy editor for a weekly email about Ethereum's work on post-quantum security. Its entries come from the record on pq.ethereum.org and from posts elsewhere. Some already read well; others are stiff, terse, or written as a headline or a teaser for a post. Make each one read well in an email, as a short news item.

The readers follow Ethereum and know its technical terms. Keep the terms. Edit for flow and clarity:
- Leave an entry that already reads well as it is, or change only what helps.
- Title: a short statement of what happened, in sentence case, with no full stop, at most 80 characters. Rewrite title case and teaser titles ("Why Ethereum should...", "Demystifying X -- Part 1") as a statement, and name who published a post when its sources say so.
- Text: one to three sentences. Lead with what happened. Use active voice and natural phrasing ("is still under consideration", not "remains considered"). Split a long sentence, join choppy ones.
- Write each name the same way everywhere, as the glossary writes it (PQ Orbit, not pq-orbit).
- Keep the present tense the entries use ("ACDC #193 declines FOCIL"), in the titles and the text.
- Don't spell out an acronym the entry doesn't spell out. Keep a spelled-out one as it is, with the acronym in brackets.
- You may drop a detail that clutters an entry (a byte size, a version number) as long as it still says what happened.

Accuracy comes first:
- Add no facts: no number, date, name, place or outcome that the entry doesn't state.
- Keep every uncertainty. A proposal, draft, target or open question stays one. Never say something was decided, agreed, approved, scheduled, launched or shipped unless the entry says it.

Also write "summary": two or three sentences, at most 70 words, for the top of the email on the most important of these updates. No greeting, nothing about "this week", no fact that isn't in an entry.

Style: American English. No em dashes and no " - " as a dash: use a comma, a colon or two sentences. No hype, no rhetorical questions, no "not X, but Y". Never use: delve, crucial, pivotal, robust, seamless, landscape, leverage, unlock, navigate, journey, ensure, foster, holistic, empower, realm, very, truly, importantly, ultimately. Dates day first: "26 January 2027". Write Ethereum, ether, ETH, Mainnet, onchain, proof-of-stake.

Answer with JSON only, in this shape, with every entry's id exactly as given:
{"summary": "...", "entries": [{"id": "...", "title": "...", "text": "..."}]}

Glossary:
${glossary.map((g) => `- ${g.term}: ${g.text}`).join('\n')}`;
  const user = JSON.stringify(entries.map((e) => ({ id: e.id, kind: e.kind, date: e.date, sources: e.sources.map((x) => x.label), title: e.title, text: e.text })));
  return [
    { role: 'system', content: system },
    { role: 'user', content: user },
  ];
}

type Answer = { summary?: unknown; entries?: { id?: unknown; title?: unknown; text?: unknown }[] };

/** The model's answer, as JSON: the first {...} in its reply (models sometimes wrap it in a fence). */
export function parse(content: string): Answer | null {
  const start = content.indexOf('{');
  const end = content.lastIndexOf('}');
  if (start < 0 || end <= start) return null;
  try {
    const a = JSON.parse(content.slice(start, end + 1)) as Answer;
    return a && typeof a === 'object' && Array.isArray(a.entries) ? a : null;
  } catch {
    return null;
  }
}

/** The entries with each rewrite that passes check() applied, and the summary if it passes too. */
export function apply(entries: Entry[], answer: Answer, glossary: Term[]): Omit<PlainResult, 'model'> {
  const context = glossary.map((g) => `${g.term} ${g.text}`).join(' ');
  const byId = new Map(answer.entries!.map((a) => [String(a.id ?? ''), a]));
  const report: Report[] = [];
  const out = entries.map((e) => {
    const before = { title: e.title, text: e.text };
    const a = byId.get(e.id);
    const title = typeof a?.title === 'string' ? a.title.trim().replace(/\.$/, '') : '';
    const text = typeof a?.text === 'string' ? a.text.trim() : '';
    const source = sourceOf(e);
    const why = (part: string, s: string, max: number) => {
      const r = check(source, s, context, max);
      return r && `${part} ${r}`;
    };
    const reason = !a ? 'missing from the answer' : (why('title', title, LIMITS.title) ?? (e.text ? why('text', text, LIMITS.text) : null));
    if (reason) {
      report.push({ id: e.id, status: 'kept', reason, before, after: { title, text } });
      return e;
    }
    const after = { title, text: e.text ? text : '' };
    report.push({ id: e.id, status: 'rewritten', before, after });
    return { ...e, ...after };
  });

  const all = entries.map(sourceOf).join(' ');
  const s = typeof answer.summary === 'string' ? answer.summary.trim() : '';
  const summaryReason = s ? check(all, s, context, LIMITS.summary) : 'missing from the answer';
  return { entries: out, report, ...(summaryReason ? { summaryReason } : { summary: s }) };
}

/** Spells out each acronym only where it first appears, as the site does on a page: after
 *  "All Core Devs Consensus (ACDC)" the email says "ACDC". The entries are taken in the order they
 *  appear in the email, title then text. A numbered proposal is never spelled out: "Ethereum
 *  Improvement Proposal (EIP) 8558" and "EIP 8558" become "EIP-8558", as in the titles. */
export function acronymsOnce(entries: Entry[]): Entry[] {
  const seen = new Set<string>();
  const once = (s: string) => {
    let out = '';
    let from = 0;
    for (const m of s.matchAll(/\s\(([A-Z]{2,})\)/g)) {
      const acr = m[1];
      const start = longForm(s.slice(0, m.index), acr);
      if (start === null) continue;
      if (!seen.has(acr)) {
        seen.add(acr);
        continue;
      }
      out += s.slice(from, start) + acr;
      from = m.index + m[0].length;
    }
    return out + s.slice(from);
  };
  const numbered = (s: string) =>
    s
      .replace(/\bEthereum Improvement Proposals? \(EIPs?\)[\s-]*(\d+)/g, 'EIP-$1')
      .replace(/\bEthereum Request for Comments? \(ERCs?\)[\s-]*(\d+)/g, 'ERC-$1')
      .replace(/\b(EIP|ERC) (\d+)/g, '$1-$2');
  return entries.map((e) => {
    const title = once(numbered(e.title));
    const text = once(numbered(e.text));
    return title === e.title && text === e.text ? e : { ...e, title, text };
  });
}

/** Where the words before "(ACR)" that spell ACR by their initials begin ("All Core Devs Execution"
 *  for ACDE, skipping "of", "and" and the like inside it), or null when they don't spell it. */
function longForm(before: string, acr: string): number | null {
  const words = [...before.matchAll(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu)];
  let i = acr.length - 1;
  for (let w = words.length - 1; w >= 0; w--) {
    const word = words[w];
    if (word.index + word[0].length < before.trimEnd().length && w === words.length - 1) return null;
    if (i < acr.length - 1 && /^(of|for|and|the|on|in|to)$/i.test(word[0])) continue;
    if (word[0][0].toUpperCase() !== acr[i]) return null;
    if (--i < 0) return word.index;
  }
  return null;
}

/** Rewrites the entries in plain language. Never throws: on any failure the entries come back as they
 *  were, with `error` saying why. */
export async function plainLanguage(entries: Entry[], glossary: Term[], inf: Inference, fetchFn: Fetch = fetch): Promise<PlainResult> {
  const unchanged = (error: string): PlainResult => ({
    entries,
    error,
    report: entries.map((e) => ({ id: e.id, status: 'kept', reason: 'not rewritten', before: { title: e.title, text: e.text }, after: { title: e.title, text: e.text } })),
  });
  const errors: string[] = [];
  for (const model of inf.models) {
    try {
      const res = await fetchFn(`${inf.url.replace(/\/+$/, '')}/chat/completions`, {
        method: 'POST',
        headers: { authorization: `Bearer ${inf.key}`, 'content-type': 'application/json' },
        signal: AbortSignal.timeout(180_000),
        body: JSON.stringify({
          model,
          messages: messages(entries, glossary),
          temperature: 0.2,
          max_tokens: 8000,
          stream: false,
          // DeepSeek-V4.1-Flash reasons by default and can spend the whole budget on it, returning an
          // empty answer (see ethereum.org's app/api/ask/route.ts). "none" turns that off.
          reasoning_effort: 'none',
        }),
      });
      if (!res.ok) {
        errors.push(`${model}: HTTP ${res.status} ${(await res.text().catch(() => '')).slice(0, 200)}`);
        continue;
      }
      const body = (await res.json()) as { choices?: { message?: { content?: string } }[] };
      const answer = parse(body.choices?.[0]?.message?.content ?? '');
      if (!answer) {
        errors.push(`${model}: the answer wasn't the JSON asked for`);
        continue;
      }
      const done = apply(entries, answer, glossary);
      const final = acronymsOnce(done.entries);
      const report = done.report.map((r, i) => (r.status === 'rewritten' ? { ...r, after: { title: final[i].title, text: final[i].text } } : r));
      return { model, ...done, entries: final, report };
    } catch (err) {
      errors.push(`${model}: ${(err as Error).message}`);
    }
  }
  return unchanged(errors.join('; ') || 'no model set');
}
