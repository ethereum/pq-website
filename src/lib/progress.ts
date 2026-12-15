// Where the plan stands, as the bar on /roadmap/ (PlanProgress.astro) shows it, in order: the latest
// thing done, today, the next milestone, what is expected after it, and the target. Also served as
// /api/progress.json for the update emails (scripts/newsletter/), so both show the same steps.
// Nothing past today has a place in time: the steps are in order and say nothing about how far
// apart they are.
import { ordered } from './pqai';

/** `tags`: short names shown under the step on /roadmap/ (the devnets, say). */
export type Step = { when: string; label: string; tags?: string[] };

/** The latest thing done: where the bar starts. As on the homepage's bar (HomeProgress, RECENT). */
const DONE: Step = { when: 'Dec 2026', label: 'Post-quantum devnets live', tags: ['hegota-devnet-0', 'Daisugi'] };
/** The next milestone, and what is expected after it, before the target. As on the homepage's bar (HomeProgress, AHEAD). */
const NEXT: Step = { when: 'EF preference: Q1 2027', label: 'Hegotá: opt-in post-quantum accounts and Frame transactions' };
const AHEAD: Step[] = [{ when: 'Draft estimate: late 2027', label: 'I* / Izar: first post-quantum consensus design still open' }];
/** What the target is, in words. As on the homepage's bar (HomeProgress, TARGET_LABEL). */
const TARGET_LABEL = 'Ethlabs target for PQAI';

export type Progress = { done: Step; next: Step; ahead: Step[]; target: Step };

let cache: Promise<Progress> | undefined;

async function load(): Promise<Progress> {
  const dates = await ordered('dates');
  const target = dates.find((d) => d.data.state === 'Target')?.data.hero;
  if (!target) throw new Error('dates.json: the plan\'s bar needs the Target, with a `hero` field');
  return { done: DONE, next: NEXT, ahead: AHEAD, target: { when: target.when, label: TARGET_LABEL } };
}

export function progress() {
  cache ??= load();
  return cache;
}
