// The six reader groups and the three urgency labels, shared by /for-you/ and the homepage's
// "What can you do?" grid. Roles and their urgency live in src/content/pqai/personas.json.
export const GROUPS = [
  { id: 'use', short: 'Use', title: 'If you use Ethereum.' },
  { id: 'build', short: 'Build', title: 'If you build on Ethereum.' },
  { id: 'run', short: 'Run', title: 'If you run Ethereum.' },
  { id: 'keys', short: 'Hold keys for others', title: 'If you hold keys for others.' },
  { id: 'study', short: 'Study or secure', title: 'If you study or secure it.' },
  { id: 'follow', short: 'Follow', title: 'If you follow it.' },
] as const;

export const URGENCY = {
  act: { label: 'Act now', note: 'work you can start today' },
  prepare: { label: 'Prepare', note: 'plan before a fork is scheduled' },
  watch: { label: 'Watch', note: 'nothing to do yet' },
} as const;
export type Urgency = keyof typeof URGENCY;
/** Most urgent first. */
export const URGENCIES = Object.keys(URGENCY) as Urgency[];

/** The most urgent label among a group's roles. */
export const mostUrgent = (us: Urgency[]): Urgency => URGENCIES.find((u) => us.includes(u)) ?? 'watch';

/** The status mark: solid (act now), half (prepare), outline (watch). */
export const urgencyMark = (u: Urgency) =>
  `<svg class="urg-mark" viewBox="0 0 10 10" aria-hidden="true" focusable="false">${
    u === 'act'
      ? '<rect x="0.5" y="0.5" width="9" height="9" fill="currentColor" stroke="currentColor"/>'
      : u === 'prepare'
        ? '<rect x="0.5" y="0.5" width="9" height="9" fill="none" stroke="currentColor"/><rect x="0.5" y="5" width="9" height="4.5" fill="currentColor"/>'
        : '<rect x="0.5" y="0.5" width="9" height="9" fill="none" stroke="currentColor"/>'
  }</svg>`;
