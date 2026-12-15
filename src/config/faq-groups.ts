// The groups of the FAQ's newer entries (src/content/pqai/faq.json, `group`), in page order: the
// reader's own questions first, then the transition, then the specialist ones. Within a group,
// entries follow `order`. An entry with no group goes under "More questions", last. The original
// answers (src/data/faq.ts) follow in their own groups. `short` is the label in the page's bar.
export const FAQ_GROUPS = [
  { id: 'your-eth', title: 'Your ETH and wallet', short: 'Your ETH' },
  { id: 'transition', title: "Ethereum's transition and timeline", short: 'Timeline' },
  { id: 'validators', title: 'Validators and staking', short: 'Validators' },
  { id: 'infrastructure', title: 'Applications, rollups and infrastructure', short: 'Rollups and apps' },
  { id: 'cryptography', title: 'Cryptography and research', short: 'Cryptography' },
  { id: 'ai', title: 'AI and Ethereum security', short: 'AI' },
  { id: 'follow', title: 'Following the work', short: 'Follow the work' },
] as const;

export type FaqGroupId = (typeof FAQ_GROUPS)[number]['id'];
export const FAQ_GROUP_IDS = FAQ_GROUPS.map((g) => g.id) as [FaqGroupId, ...FaqGroupId[]];
export const FAQ_OTHER = { id: 'more', title: 'More questions', short: 'More' } as const;

/** Bar labels for the original groups (src/data/faq.ts), whose titles are too long for the bar.
 *  The titles themselves are protected and stay as they are. */
export const ORIGINAL_SHORT: Record<string, string> = {
  'Understanding the threat': 'The threat',
  "Ethereum's approach": 'Approach',
  'Attack surface and risk': 'Risk',
  'Implementation and timeline': 'Implementation',
  'Ecosystem & Broader Context': 'Ecosystem',
};
