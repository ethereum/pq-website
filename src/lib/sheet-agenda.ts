// Reads the organisers' Google Sheet (the visual grid, as-is) and turns it into agenda data.
//
// The site no longer calls this at build time: the agenda is frozen in src/data/cambridge-agenda.ts.
// This is now used on demand by scripts/freeze-agenda.ts to re-import a sheet into that file.
//
// How the grid is read, per room (a name column and a title column):
// - a row with a time range ("09:00–09:30") is a 30-minute slot; empty cells continue whatever came before
// - "welcome", "keynote", "workshop" and "debriefs" start a session; its speakers and title may follow on later rows
// - a row with both a speaker and a title starts a new talk, unless the open session is still missing one of them
// - "—" in a room means nothing runs there (the other room is a plenary)
// - a row with text only in the first room's name column ("lunch", "coffee", "dinner (Venue)") is a break
// - "(idea)" before a title marks an idea talk; rows without a time after a dinner are dinner keynotes
//
// If the sheet can't be fetched or doesn't parse cleanly, loadAgenda falls back to the committed
// agenda and says so in `info.source`, so the freeze script can refuse to overwrite good data.
import { createHash } from 'node:crypto';
import { AGENDA_SHEET, EVENT_WINDOW } from '../config/cambridge';
import { days as fallbackDays, type Break, type Day, type Kind, type Room, type Session, type Speaker } from '../data/cambridge-agenda';

const ROOMS: Room[] = ['elena', 'sibilla'];
const ROOM_HEADINGS: Record<Room, string> = { elena: 'elena hall', sibilla: 'sibilla room' };
const MARKERS: Record<string, Kind> = { welcome: 'welcome', keynote: 'keynote', workshop: 'workshop', debrief: 'debrief', debriefs: 'debrief' };
const TIME_RANGE = /^(\d{1,2}):(\d{2})\s*[–—-]\s*(\d{1,2}):(\d{2})$/;
const DAY_ROW = /^day\s*(\d+)$/i;
const NOTHING_HERE = /^[—–-]$/;

export interface AgendaSource {
  source: 'sheet' | 'fallback';
  /** SHA-256 of the sheet CSV used for this build (set even when parsing failed, so the sync job doesn't loop). */
  sheetHash: string | null;
  builtAt: string;
  error?: string;
}

/** Minimal RFC 4180 CSV parser (quoted fields, doubled quotes, newlines inside quotes). */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') { row.push(field); field = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(field); rows.push(row); row = []; field = '';
    } else field += ch;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  return rows;
}

const pad = (h: string, m: string) => `${h.padStart(2, '0')}:${m}`;
const toMinutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
const capitalise = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function addDays(date: string, n: number) {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** "Ron Rothblum (moderator), Benedikt Wagner (intro)" → speakers with roles. */
function parseSpeakers(cell: string): Speaker[] {
  return cell.split(/,\s*/).map((s) => s.trim()).filter(Boolean).map((s) => {
    const m = s.match(/^(.*?)\s*\((moderator|intro)\)$/i);
    return m ? { name: m[1], role: m[2].toLowerCase() as Speaker['role'] } : { name: s };
  });
}

/** "dinner (Westminster College)" → Dinner at Westminster College; "dinner (self-organised)" keeps its note. */
function parseBreak(cell: string, start: string, end: string): Break {
  const m = cell.match(/^(.*?)\s*\(([^)]+)\)$/);
  if (m && /[A-Z]/.test(m[2])) return { start, end, title: capitalise(m[1]), location: m[2] };
  return { start, end, title: capitalise(cell) };
}

interface Draft { kind: Kind; title: string; speakers: Speaker[]; start: string; end: string }

/** Feeds one room's cells into the open draft, or starts a new one. Returns the draft now open (or null). */
function feed(open: Draft | null, name: string, title: string, start: string, end: string, done: Draft[]): Draft | null {
  if (!name && !title) {
    if (open) open.end = end;
    return open;
  }
  if (NOTHING_HERE.test(name) && !title) {
    if (open) done.push(open);
    return null;
  }
  const marker = MARKERS[name.toLowerCase()];
  const merge = open && !marker
    && (!title || !open.title)
    && (!name || !open.speakers.length || !title);
  if (merge) {
    if (name) open!.speakers.push(...parseSpeakers(name));
    if (title) open!.title = title;
    open!.end = end;
    return open;
  }
  if (open) done.push(open);
  return marker
    ? { kind: marker, title, speakers: [], start, end }
    : { kind: 'talk', title, speakers: parseSpeakers(name), start, end };
}

function finishSession(d: Draft, room: Room): Session {
  let { kind, title } = d;
  const idea = title.match(/^\(idea\)\s*(.*)$/i);
  if (idea) { kind = 'idea'; title = idea[1]; }
  return { room, start: d.start, end: d.end, kind, title, speakers: d.speakers };
}

export function parseAgendaGrid(rows: string[][], firstDate: string): Day[] {
  // Locate the columns from the header row rather than assuming positions.
  const header = rows.findIndex((r) => ROOMS.every((room) => r.some((c) => c.trim().toLowerCase() === ROOM_HEADINGS[room])));
  if (header === -1) throw new Error('Could not find the "Elena Hall" and "Sibilla Room" header row');
  const col = Object.fromEntries(ROOMS.map((room) => [room, rows[header].findIndex((c) => c.trim().toLowerCase() === ROOM_HEADINGS[room])])) as Record<Room, number>;
  const timeCol = rows.reduce((found, r) => (found !== -1 ? found : r.findIndex((c) => DAY_ROW.test(c.trim()))), -1);
  if (timeCol === -1) throw new Error('Could not find any "day 1" row');

  const days: Day[] = [];
  let day: Day | null = null;
  let open: Record<Room, Draft | null> = { elena: null, sibilla: null };
  let drafts: Record<Room, Draft[]> = { elena: [], sibilla: [] };
  let openBreak: Break | null = null;
  let dinner: { open: Draft | null; done: Draft[]; location: string } | null = null;

  const closeDay = () => {
    if (!day) return;
    for (const room of ROOMS) {
      if (open[room]) drafts[room].push(open[room]!);
      day.sessions.push(...drafts[room].map((d) => finishSession(d, room)));
    }
    day.sessions.sort((a, b) => toMinutes(a.start) - toMinutes(b.start) || ROOMS.indexOf(a.room) - ROOMS.indexOf(b.room));
    if (dinner) {
      if (dinner.open) dinner.done.push(dinner.open);
      if (dinner.done.length) {
        day.dinnerTalks = {
          location: dinner.location,
          talks: dinner.done.map((d) => ({ title: d.title.replace(/^\(dinner\)\s*/i, ''), speakers: d.speakers })),
        };
      }
    }
    days.push(day);
  };

  for (const raw of rows.slice(header + 1)) {
    const cell = (i: number) => (raw[i] ?? '').trim();
    const label = cell(timeCol);
    const dayMatch = label.match(DAY_ROW);
    if (dayMatch) {
      closeDay();
      const n = Number(dayMatch[1]);
      day = {
        id: `day-${n}`, label: `Day ${n}`, date: addDays(firstDate, n - 1),
        tracks: { elena: capitalise(cell(col.elena)), sibilla: capitalise(cell(col.sibilla)) },
        breaks: [], sessions: [],
      };
      open = { elena: null, sibilla: null };
      drafts = { elena: [], sibilla: [] };
      openBreak = null;
      dinner = null;
      continue;
    }
    const cells = {
      elena: { name: cell(col.elena), title: cell(col.elena + 1) },
      sibilla: { name: cell(col.sibilla), title: cell(col.sibilla + 1) },
    };
    const empty = ROOMS.every((r) => !cells[r].name && !cells[r].title);
    if (!day) { if (!empty || label) throw new Error(`Content before the first "day" row: "${raw.join(',')}"`); continue; }

    const time = label.match(TIME_RANGE);
    if (!time) {
      if (empty && !label) continue;
      if (dinner && !label) {
        // Dinner keynotes: untimed rows after the dinner break, written in the first room's columns.
        dinner.open = feed(dinner.open, cells.elena.name, cells.elena.title, '', '', dinner.done);
        continue;
      }
      throw new Error(`${day.label}: row without a time range: "${raw.join(',').replace(/^,+|,+$/g, '')}"`);
    }
    const start = pad(time[1], time[2]);
    const end = pad(time[3], time[4]);

    // A lone name in the first room is a break ("lunch"), unless the open session there still needs its speakers.
    const elenaNeedsMore = open.elena && (!open.elena.speakers.length || !open.elena.title);
    const isBreak = cells.elena.name && !cells.elena.title && !cells.sibilla.name && !cells.sibilla.title
      && !MARKERS[cells.elena.name.toLowerCase()] && !elenaNeedsMore;
    if (isBreak) {
      for (const room of ROOMS) { if (open[room]) drafts[room].push(open[room]!); open[room] = null; }
      openBreak = parseBreak(cells.elena.name, start, end);
      day.breaks.push(openBreak);
      if (/^dinner\b/i.test(cells.elena.name)) dinner = { open: null, done: [], location: openBreak.location ?? '' };
      continue;
    }
    if (empty && openBreak) { openBreak.end = end; continue; }
    openBreak = null;
    for (const room of ROOMS) open[room] = feed(open[room], cells[room].name, cells[room].title, start, end, drafts[room]);
  }
  closeDay();
  return days;
}

/** Throws with a readable list of problems if the parsed agenda doesn't look right. */
export function validateDays(days: Day[]) {
  const problems: string[] = [];
  if (!days.length) problems.push('no days found');
  for (const day of days) {
    if (day.sessions.length < 3) problems.push(`${day.label}: only ${day.sessions.length} sessions found`);
    for (const s of day.sessions) {
      const where = `${day.label} ${s.start} ${s.room}`;
      if (!s.title) problems.push(`${where}: session without a title`);
      if (!(toMinutes(s.start) < toMinutes(s.end))) problems.push(`${where}: start ${s.start} is not before end ${s.end}`);
    }
    for (const room of ROOMS) {
      const list = day.sessions.filter((s) => s.room === room);
      for (let i = 1; i < list.length; i++) {
        if (toMinutes(list[i].start) < toMinutes(list[i - 1].end)) problems.push(`${day.label} ${room}: "${list[i - 1].title}" overlaps "${list[i].title}"`);
      }
    }
    for (const b of day.breaks) {
      if (!(toMinutes(b.start) < toMinutes(b.end))) problems.push(`${day.label} ${b.title}: start is not before end`);
      for (const s of day.sessions) {
        if (toMinutes(s.start) < toMinutes(b.end) && toMinutes(b.start) < toMinutes(s.end)) problems.push(`${day.label}: "${s.title}" overlaps ${b.title}`);
      }
    }
  }
  if (problems.length) throw new Error(`The agenda sheet didn't parse cleanly:\n  - ${problems.join('\n  - ')}`);
}

export const sheetCsvUrl = `https://docs.google.com/spreadsheets/d/${AGENDA_SHEET.id}/export?format=csv&gid=${AGENDA_SHEET.gid}`;

// Human-readable view of the same sheet, linked from the agenda. /preview rather than /edit so the
// link stays read-only even if the sheet's sharing is ever loosened beyond "anyone with the link can view".
export const sheetViewUrl = `https://docs.google.com/spreadsheets/d/${AGENDA_SHEET.id}/preview#gid=${AGENDA_SHEET.gid}`;

async function load(): Promise<{ days: Day[]; info: AgendaSource }> {
  const builtAt = new Date().toISOString();
  if (process.env.AGENDA_SOURCE === 'local') {
    return { days: fallbackDays, info: { source: 'fallback', sheetHash: null, builtAt, error: 'AGENDA_SOURCE=local' } };
  }
  let sheetHash: string | null = null;
  try {
    const res = await fetch(sheetCsvUrl, { signal: AbortSignal.timeout(15_000), redirect: 'follow' });
    if (!res.ok) throw new Error(`Google Sheets returned HTTP ${res.status}`);
    if (!/text\/csv/.test(res.headers.get('content-type') ?? '')) throw new Error('Google Sheets did not return CSV (is the sheet still shared as "anyone with the link"?)');
    const csv = await res.text();
    sheetHash = createHash('sha256').update(csv).digest('hex');
    const days = parseAgendaGrid(parseCsv(csv), EVENT_WINDOW.start.slice(0, 10));
    validateDays(days);
    console.log(`[agenda] Loaded ${days.reduce((n, d) => n + d.sessions.length, 0)} sessions from the Google Sheet (${sheetHash.slice(0, 12)})`);
    return { days, info: { source: 'sheet', sheetHash, builtAt } };
  } catch (e) {
    const error = e instanceof Error ? e.message : String(e);
    console.warn(`[agenda] WARNING: using the fallback agenda in src/data/cambridge-agenda.ts.\n[agenda] ${error}`);
    return { days: fallbackDays, info: { source: 'fallback', sheetHash, builtAt, error } };
  }
}

let cached: ReturnType<typeof load> | undefined;
/** Fetches and parses the sheet once per build. */
export const loadAgenda = () => (cached ??= load());
