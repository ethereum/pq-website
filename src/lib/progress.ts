// Progress towards the target: how much of the bar is filled, the forks still to come, the next
// milestone and the target. Drawn by the plan's hero (PlanProgress.astro) and served as
// /api/progress.json for the update emails (scripts/newsletter/), so both show the same state.
import { getCollection } from 'astro:content';
import { ordered } from './pqai';

// The forks' names where they have one, as on /transition/.
const NAMES: Record<string, string> = { 'H*': 'Hegotá' };

export type Progress = {
  /** How much of the bar is filled, 0 to 1. Set by hand; never shown as a number. */
  fill: number;
  /** The forks still to come, in order. None has a date. */
  forks: { name: string; layer: string; milestones: string[] }[];
  /** The next milestone: its label, and when ("Jan 2027"). */
  next: { label: string; when: string };
  /** When the target is ("H1 2027"). */
  target: { when: string };
};

let cache: Promise<Progress> | undefined;

async function load(): Promise<Progress> {
  const [plan] = await getCollection('progress');
  if (!plan) throw new Error('progress.json: needs one entry, "plan"');
  const dates = await ordered('dates');
  const next = dates.find((d) => d.id === plan.data.next)?.data.hero;
  const target = dates.find((d) => d.data.state === 'Target')?.data.hero;
  if (!next) throw new Error(`progress.json: "next" (${plan.data.next}) must be a dates.json entry with a \`hero\` field`);
  if (!target) throw new Error('dates.json: the Target needs a `hero` field');
  const forks = (await ordered('forks')).map((f) => ({
    name: NAMES[f.data.fork] ?? f.data.fork,
    layer: f.data.layer,
    milestones: f.data.milestone.split(', '),
  }));
  return { fill: plan.data.fill, forks, next: { label: next.label, when: next.when }, target: { when: target.when } };
}

export function progress() {
  cache ??= load();
  return cache;
}
