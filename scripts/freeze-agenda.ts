// One-off: freezes the live Google Sheet agenda into src/data/cambridge-agenda.ts.
// Run with: npx --yes tsx scripts/freeze-agenda.ts
// Keeps the hand-written file's shape (the p()/mod() helpers) so the diff stays readable.
import { writeFileSync, readFileSync } from 'node:fs';
import { loadAgenda } from '../src/lib/sheet-agenda';
import type { Day, Speaker } from '../src/data/cambridge-agenda';

const DATA = 'src/data/cambridge-agenda.ts';

/** Single-quoted where it reads cleanly, JSON-escaped where it would not. */
const q = (s: string) => (/['\\\n]/.test(s) ? JSON.stringify(s) : `'${s}'`);

const speakers = (list: Speaker[]) => {
  if (list.length === 0) return '[]';
  // p('A', 'B') only covers plain names; anything with a role needs the object form.
  if (list.every((s) => !s.role)) return `p(${list.map((s) => q(s.name)).join(', ')})`;
  return `[${list
    .map((s) => (s.role === 'moderator' ? `mod(${q(s.name)})` : `{ name: ${q(s.name)}, role: ${q(s.role!)} }`))
    .join(', ')}]`;
};

const day = (d: Day) => {
  const breaks = d.breaks
    .map((b) => `      { start: ${q(b.start)}, end: ${q(b.end)}, title: ${q(b.title)}${b.location ? `, location: ${q(b.location)}` : ''} },`)
    .join('\n');
  const sessions = d.sessions
    .map((s) => `      { room: ${q(s.room)}, start: ${q(s.start)}, end: ${q(s.end)}, kind: ${q(s.kind)}, title: ${q(s.title)}, speakers: ${speakers(s.speakers)} },`)
    .join('\n');
  const dinner = d.dinnerTalks
    ? `
    dinnerTalks: {
      location: ${q(d.dinnerTalks.location)},
      talks: [
${d.dinnerTalks.talks.map((t) => `        { title: ${q(t.title)}, speakers: ${speakers(t.speakers)} },`).join('\n')}
      ],
    },`
    : '';
  return `  {
    id: ${q(d.id)}, label: ${q(d.label)}, date: ${q(d.date)},
    tracks: { elena: ${q(d.tracks.elena)}, sibilla: ${q(d.tracks.sibilla)} },
    breaks: [
${breaks}
    ],
    sessions: [
${sessions}
    ],${dinner}
  },`;
};

const { days, info } = await loadAgenda();
if (info.source !== 'sheet') throw new Error(`Refusing to freeze: agenda came from "${info.source}", not the sheet.`);

// Keep everything above `export const days` (types, event, helpers) exactly as it is.
const existing = readFileSync(DATA, 'utf8');
const head = existing.slice(0, existing.indexOf('export const days: Day[] = ['));
if (!head) throw new Error('Could not find the days export to replace.');

writeFileSync(DATA, `${head}export const days: Day[] = [\n${days.map(day).join('\n')}\n];\n`);

const n = days.reduce((t, d) => t + d.sessions.length, 0);
console.log(`Froze ${n} sessions across ${days.length} days from sheet ${info.sheetHash?.slice(0, 12)}`);
