/** The stable link of a FAQ answer: #q-<slug>, from the first nine words of its question. */
export const faqSlug = (q: string) =>
  q.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').split('-').slice(0, 9).join('-');

/** The answer's one canonical id on the page and in every feed: from `was`, the question as first worded,
 *  where the wording changed since. */
export const faqId = (q: { question: string; was?: string }) => `q-${faqSlug(q.was ?? q.question)}`;
/** The ids an answer was published under before: links to them still open it. */
export const faqAliasIds = (q: { aliases?: string[] }) => (q.aliases ?? []).map((a) => `q-${faqSlug(a)}`);

/** Throws when two questions would share a link. */
export function assertUniqueSlugs(questions: string[]) {
  const seen = new Map<string, string>();
  for (const q of questions) {
    const s = faqSlug(q);
    if (seen.has(s)) throw new Error(`FAQ: "${q}" and "${seen.get(s)}" share the link #q-${s}`);
    seen.set(s, q);
  }
}
