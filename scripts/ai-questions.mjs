// A sheet for scoring what AI assistants answer about the transition (docs/measurement.md):
//   npm run ai:questions [address] > sheet.md
// The questions, the pages a good citation leads to and the common errors are in scripts/ai-questions.json.
// The expected facts are never written there: they are read from the site's own feeds when this runs
// (the public site by default), so the sheet is right for the day. It asks no assistant anything.
import { readFileSync } from 'node:fs';

const BASE = (process.argv[2] ?? 'https://pq.ethereum.org').replace(/\/$/, '');
const questions = JSON.parse(readFileSync(new URL('ai-questions.json', import.meta.url), 'utf8'));
const feeds = Object.fromEntries(await Promise.all(['briefs', 'dates', 'faq', 'guidance'].map(async (f) => {
  const res = await fetch(`${BASE}/api/${f}.json`, { headers: { 'user-agent': 'pq-site-questions' } });
  if (!res.ok) { console.error(`ai-questions: ${BASE}/api/${f}.json gave ${res.status}. This needs a site with the current feeds.`); process.exit(1); }
  return [f, await res.json()];
})));

/** "guidance.roles.holders" -> the entry with that id in that list of that feed. */
const entry = (ref) => { const [feed, list, ...id] = ref.split('.'); return feeds[feed][list].find((x) => x.id === id.join('.')); };
const say = (ref) => {
  const e = entry(ref);
  if (!e) throw new Error(`${ref} is not in the feeds`);
  if (e.fork) return `${e.fork}: Mainnet date ${e.mainnet_date ?? 'open'}. ${e.milestone}`;
  if (e.term) return `${e.term}: ${e.text}`;
  if (e.when) return `${e.start?.length > 10 ? `${e.start} (${e.status})` : e.when}: ${e.text}`;
  if (e.answer) return e.answer.replace(/\n+/g, ' ');
  if (e.actions) return `${e.name}: ${e.actions[0].text}`;
  return `${e.title}: ${e.status}. ${e.summary}`;
};

console.log(`# AI answers, ${new Date().toISOString().slice(0, 10)}

Expected facts from ${BASE}/api/, built ${feeds.guidance.built_at}. How to run and score: docs/measurement.md.
`);
for (const q of questions) console.log(`## ${q.q}

Expected:
${q.facts.map((f) => `- ${say(f)}`).join('\n')}

A good citation: ${q.cite.map((c) => `https://pq.ethereum.org${c}`).join(' or ')}, or the primary source it names.

Wrong if it:
${q.wrong.map((w) => `- ${w}`).join('\n')}

| Assistant | Date | Facts (0–2) | Citation (0–2) | Pages it cited | Notes |
|---|---|---|---|---|---|
|  |  |  |  |  |  |
`);
