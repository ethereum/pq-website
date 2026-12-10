// Where the plan stands, as the bar on /roadmap/ (PlanProgress.astro) shows it, in order: the latest
// thing done, today, the next milestone, what is expected after it, and the target. Also served as
// /api/progress.json for the update emails (scripts/newsletter/), so both show the same steps.
// Nothing past today has a place in time: the steps are in order and say nothing about how far
// apart they are.
import { ordered } from './pqai';

/** `tags`: short names shown under the step on /roadmap/ (the devnets, say). */
export type Step = { when: string; label: string; tags?: string[] };

/** The latest thing done: where the bar starts. As on the homepage's bar (HomeProgress, RECENT). */
const DONE: Step = { when: 'Dec 2026', label: 'PQ devnets running on consensus and execution', tags: ['pq-devnet-1', 'pq-devnet-2', 'Daisugi'] };
/** Expected after the next milestone, before the target. As on the homepage's bar (HomeProgress, AHEAD). */
const AHEAD: Step[] = [{ when: 'Q1 2027', label: 'Hegotá on Mainnet: opt-in PQ accounts, frame transactions' }];
/** The next milestone: the dates.json entry of this id (the timeline review). */
const NEXT_ID = 'date-5';
/** What the target is, in words. As on the homepage's bar (HomeProgress, TARGET_LABEL). */
const TARGET_LABEL = 'Post-quantum execution on Mainnet, consensus ready';

export type Progress = { done: Step; next: Step; ahead: Step[]; target: Step };

let cache: Promise<Progress> | undefined;

async function load(): Promise<Progress> {
  const dates = await ordered('dates');
  const next = dates.find((d) => d.id === NEXT_ID)?.data.hero;
  const target = dates.find((d) => d.data.state === 'Target')?.data.hero;
  if (!next || !target) throw new Error(`dates.json: the plan's bar needs the next milestone (${NEXT_ID}) and the Target, each with a \`hero\` field`);
  return { done: DONE, next: { when: next.when, label: next.label }, ahead: AHEAD, target: { when: target.when, label: TARGET_LABEL } };
}

export function progress() {
  cache ??= load();
  return cache;
}
