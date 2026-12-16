import { test } from 'node:test';
import assert from 'node:assert/strict';
import { check, parse, apply, plainLanguage, acronymsOnce, type Term } from './plain.ts';
import type { Entry } from './render.ts';

const SRC = 'Glamsterdam activates on Hoodi. The testnet finalized epoch 143,616, the scheduled fork epoch. Mainnet activation remains scheduled for 26 January 2027. The proposed attester slashing cap remains open.';
const GLOSSARY: Term[] = [{ term: 'Testnet', text: 'A network for trying changes before they reach Ethereum Mainnet.' }];
const CTX = GLOSSARY.map((g) => `${g.term} ${g.text}`).join(' ');

const entry = (id: string, title: string, text: string): Entry => ({
  id,
  category: 'research',
  kind: 'Research',
  future: false,
  date: '2026-12-10',
  when: '10 Dec 2026',
  title,
  text,
  url: `https://pq.ethereum.org/updates/#${id}`,
  sources: [],
});

test('check: a faithful plain rewrite passes', () => {
  assert.equal(check(SRC, 'The Glamsterdam upgrade went live on Hoodi, a test network. It is still scheduled to reach Mainnet on 26 January 2027, and one proposal remains open.', CTX), 'says something settled the entry doesn\'t (live…)');
  assert.equal(check(SRC, 'The Glamsterdam upgrade activated on the Hoodi testnet. It is still scheduled for Mainnet on 26 January 2027. A proposed cap on slashing remains open.', CTX), null);
});

test('check: new numbers, dates and counts are refused', () => {
  assert.match(check(SRC, 'Glamsterdam activates on Hoodi after 3 weeks.', CTX)!, /adds the number 3/);
  assert.match(check(SRC, 'Mainnet activation is scheduled for 26 February 2027.', CTX)!, /adds a date/);
  assert.match(check(SRC, 'Two proposals remain open.', CTX)!, /adds a count/);
  assert.equal(check(SRC, 'The testnet reached epoch 143616.', CTX), null);
});

test('check: a decision the entry does not state is refused', () => {
  assert.match(check(SRC, 'Developers approved the slashing cap.', CTX)!, /settled/);
  assert.match(check('The proposal remains open.', 'The proposal was decided.')!, /settled/);
});

test('check: new names are refused, sentence starts and known words pass', () => {
  assert.match(check(SRC, 'Glamsterdam activates on Hoodi, says Vitalik.', CTX)!, /adds the name "Vitalik"/);
  assert.match(check(SRC, 'It uses EIP-9999 on Hoodi.', CTX)!, /adds the number 9999/);
  assert.match(check(SRC, 'It uses leanVM on Hoodi.', CTX)!, /adds the name "leanVM"/);
  assert.equal(check(SRC, 'Ethereum tested Glamsterdam on Hoodi. Mainnet comes later, on 26 January 2027.', CTX), null);
});

test('check: style rules and size', () => {
  assert.match(check(SRC, 'Glamsterdam is live on Hoodi — the testnet.', CTX)!, /dash/);
  assert.match(check(SRC, 'This is a crucial step for Hoodi.', CTX)!, /crucial/);
  assert.match(check(SRC, 'See https://example.com', CTX)!, /link/);
  assert.match(check(SRC, '{{ TrackView }}', CTX)!, /braces/);
  assert.match(check(SRC, 'a'.repeat(50), CTX, 20)!, /longer/);
  assert.equal(check(SRC, '  ', CTX), 'empty');
});

test('parse: takes the JSON out of a fenced answer, refuses junk', () => {
  assert.deepEqual(parse('```json\n{"summary":"s","entries":[]}\n```'), { summary: 's', entries: [] });
  assert.equal(parse('no json here'), null);
  assert.equal(parse('{"summary":"s"}'), null);
});

test('apply: uses passing rewrites, keeps the rest, never changes ids, dates or links', () => {
  const entries = [entry('rec-1', 'Glamsterdam activates on Hoodi', SRC), entry('rec-2', 'A title', 'A text.')];
  const r = apply(entries, { summary: 'Glamsterdam activated on Hoodi.', entries: [{ id: 'rec-1', title: 'Glamsterdam activates on the Hoodi testnet.', text: 'The upgrade activated on Hoodi, a test network.' }] }, GLOSSARY);
  assert.equal(r.entries[0].title, 'Glamsterdam activates on the Hoodi testnet');
  assert.equal(r.entries[0].url, entries[0].url);
  assert.equal(r.entries[0].date, entries[0].date);
  assert.equal(r.entries[1], entries[1]);
  assert.deepEqual(r.report.map((x) => x.status), ['rewritten', 'kept']);
  assert.equal(r.summary, 'Glamsterdam activated on Hoodi.');

  const bad = apply(entries, { summary: 'Approved by 9 teams.', entries: [{ id: 'rec-1', title: 'Glamsterdam is approved', text: 'x' }] }, GLOSSARY);
  assert.equal(bad.entries[0], entries[0]);
  assert.match(bad.report[0].reason!, /^title says something settled/);
  assert.equal(bad.summary, undefined);
  assert.ok(bad.summaryReason);
});

test('plainLanguage: falls back to the second model, and to the site wording when both fail', async () => {
  const entries = [entry('rec-1', 'Glamsterdam activates on Hoodi', SRC)];
  const calls: string[] = [];
  const ok = { choices: [{ message: { content: JSON.stringify({ summary: 'Glamsterdam activated on Hoodi.', entries: [{ id: 'rec-1', title: 'Glamsterdam activates on Hoodi', text: 'The upgrade activated on Hoodi.' }] }) } }] };
  const fetchFn = async (url: string, init?: RequestInit) => {
    const model = JSON.parse(String(init!.body)).model as string;
    calls.push(`${url} ${model}`);
    return model === 'a' ? new Response('down', { status: 503 }) : Response.json(ok);
  };
  const r = await plainLanguage(entries, GLOSSARY, { url: 'https://x.test/v1/', key: 'k', models: ['a', 'b'] }, fetchFn);
  assert.deepEqual(calls, ['https://x.test/v1/chat/completions a', 'https://x.test/v1/chat/completions b']);
  assert.equal(r.model, 'b');
  assert.equal(r.entries[0].text, 'The upgrade activated on Hoodi.');

  const none = await plainLanguage(entries, GLOSSARY, { url: 'https://x.test/v1', key: 'k', models: ['a'] }, async () => new Response('down', { status: 503 }));
  assert.equal(none.entries, entries);
  assert.match(none.error!, /HTTP 503/);
});

test('acronymsOnce: spells out an acronym only the first time, in email order', () => {
  const [a, b, c] = acronymsOnce([
    entry('a', 'ACDC #193 meets', 'All Core Devs Consensus (ACDC) #193 meets. Ethereum Improvement Proposal (EIP) 8558 is out.'),
    entry('b', 'More', 'All Core Devs Consensus (ACDC) #194 follows, with Ethereum Improvement Proposal (EIP) 8483.'),
    entry('c', 'Unchanged', 'Nothing to do here.'),
  ]);
  assert.equal(a.text, 'All Core Devs Consensus (ACDC) #193 meets. Ethereum Improvement Proposal (EIP) 8558 is out.');
  assert.equal(b.text, 'ACDC #194 follows, with EIP-8483.');
  assert.equal(c.text, 'Nothing to do here.');
});

test('acronymsOnce: keeps the words before the long form, and leaves loose matches alone', () => {
  const [, b] = acronymsOnce([
    entry('a', 'T', 'All Core Devs Execution (ACDE) #249 meets. It drops fork-choice enforced inclusion lists (FOCIL).'),
    entry('b', 'T', 'At All Core Devs Execution (ACDE) call #250, teams drop fork-choice enforced inclusion lists (FOCIL).'),
  ]);
  assert.equal(b.text, 'At ACDE call #250, teams drop fork-choice enforced inclusion lists (FOCIL).');
});
