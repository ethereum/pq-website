// The six reader groups and the three urgency labels (`title` is the group's heading on /for-you/,
// `key` the words in it that stand out there, and `desc` one sentence on who the group is, shown on
// the homepage's cards), shared by /for-you/ and the homepage's
// "What can you do?" grid. Roles and their urgency live in src/content/pqai/personas.json.
export const GROUPS = [
  { id: 'use', short: 'Use', title: 'I use Ethereum', key: 'use', desc: "You hold ETH or tokens in a wallet and use apps." },
  { id: 'build', short: 'Build', title: 'I build on Ethereum', key: 'build', desc: "You build the apps, contracts, wallets, rollups or tooling that run on Ethereum." },
  { id: 'run', short: 'Run', title: 'I run Ethereum', key: 'run', desc: "You run a node or a validator, or you write the client software they run." },
  { id: 'keys', short: 'Hold keys for others', title: 'I hold keys for others', key: 'hold keys', desc: "You control keys that guard other people's funds or a protocol." },
  { id: 'study', short: 'Study or secure', title: 'I study or secure Ethereum', key: 'study or secure', desc: "You research, audit or formally verify Ethereum's cryptography and code." },
  { id: 'follow', short: 'Follow', title: 'I follow Ethereum', key: 'follow', desc: "You report on, regulate or are curious about Ethereum." },
] as const;

export const URGENCY = {
  act: { label: 'Acting now', note: 'work you can start today' },
  prepare: { label: 'Preparing', note: 'plan before a fork is scheduled' },
  watch: { label: 'Following', note: 'nothing to do yet' },
} as const;
export type Urgency = keyof typeof URGENCY;
/** Most urgent first. */
export const URGENCIES = Object.keys(URGENCY) as Urgency[];

/** The most urgent label among a group's roles. */
export const mostUrgent = (us: Urgency[]): Urgency => URGENCIES.find((u) => us.includes(u)) ?? 'watch';

/** The status mark: solid (acting now), half (preparing), outline (following). */
export const urgencyMark = (u: Urgency) =>
  `<svg class="urg-mark" viewBox="0 0 10 10" aria-hidden="true" focusable="false">${
    u === 'act'
      ? '<rect x="0.5" y="0.5" width="9" height="9" fill="currentColor" stroke="currentColor"/>'
      : u === 'prepare'
        ? '<rect x="0.5" y="0.5" width="9" height="9" fill="none" stroke="currentColor"/><rect x="0.5" y="5" width="9" height="4.5" fill="currentColor"/>'
        : '<rect x="0.5" y="0.5" width="9" height="9" fill="none" stroke="currentColor"/>'
  }</svg>`;
