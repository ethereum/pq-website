// The FAQ in page order, for the page, /api/faq.json and /faq.md alike: the newer entries by group
// (src/config/faq-groups.ts), then the original answers (src/data/faq.ts) by their own groups.
import { ordered } from './pqai';
import { faqCategories } from '../data/faq';
import { FAQ_GROUPS, FAQ_OTHER, ORIGINAL_SHORT } from '../config/faq-groups';
import { faqSlug } from './faq-slug';

export interface FaqEntry { question: string; answer: string; was?: string; aliases: string[]; refs: string[] }
export interface FaqGroup { id: string; title: string; short: string; entries: FaqEntry[] }

export async function faqGroups(): Promise<FaqGroup[]> {
  const pq = (await ordered('faq')).map((e) => e.data);
  const newer = [...FAQ_GROUPS, FAQ_OTHER].map((g) => ({
    id: `g-${g.id}`, title: g.title, short: g.short,
    entries: pq.filter((e) => (e.group ?? FAQ_OTHER.id) === g.id).map(({ question, answer, was, aliases, refs }) => ({ question, answer, was, aliases, refs })),
  }));
  const original = faqCategories.map((c) => ({
    id: `g-${faqSlug(c.title)}`, title: c.title, short: ORIGINAL_SHORT[c.title] ?? c.title,
    entries: c.questions.map(({ question, answer, was }) => ({ question, answer, was, aliases: [], refs: [] })),
  }));
  return [...newer, ...original].filter((g) => g.entries.length > 0);
}
