// Turns the organisers' agenda data into render-ready rows for the /cambridge page.
// Everything here runs at build time; the page ships plain HTML.
import { event, type Break, type Day, type Kind, type Room, type Session } from '../data/cambridge-agenda';
import { loadAgenda } from './sheet-agenda';

export { sheetViewUrl } from './sheet-agenda';

// Agenda comes from the Google Sheet, falling back to src/data/cambridge-agenda.ts (see sheet-agenda.ts).
const { days, info } = await loadAgenda();
export const agendaSource = info;

export const ROOMS: Room[] = ['elena', 'sibilla'];

export const KIND_LABELS: Record<Kind, string> = {
  talk: 'Talk',
  workshop: 'Workshop',
  keynote: 'Keynote',
  welcome: 'Welcome',
  debrief: 'Debrief',
  idea: 'Idea',
};

const toMinutes = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

/** UTC offset of Europe/London on a given date, e.g. "+01:00" during BST. */
function londonOffset(date: string): string {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: event.timezone, timeZoneName: 'longOffset' })
    .formatToParts(new Date(`${date}T12:00:00Z`));
  const name = parts.find((p) => p.type === 'timeZoneName')?.value ?? 'GMT';
  return name === 'GMT' ? '+00:00' : name.replace('GMT', '');
}

const formatDate = (date: string, options: Intl.DateTimeFormatOptions) =>
  new Date(`${date}T12:00:00Z`).toLocaleDateString('en-GB', { timeZone: 'UTC', ...options });

interface BaseItem {
  id: string;
  start: string;
  end: string;
  startMin: number;
  endMin: number;
  startIso: string;
  endIso: string;
  gridRow: string;
  gridColumn: string;
  /** True when an earlier item in the list already shows this start time (mobile stacks them under one time). */
  sharesStart: boolean;
}

export interface SessionItem extends BaseItem, Omit<Session, 'start' | 'end'> {
  type: 'session';
  plenary: boolean;
}

export interface BreakItem extends BaseItem, Omit<Break, 'start' | 'end'> {
  type: 'break';
  dinnerTalks?: Day['dinnerTalks'];
}

export type AgendaItem = SessionItem | BreakItem;

export interface AgendaDay {
  id: string;
  label: string;
  date: string;
  shortDate: string;
  longDate: string;
  tracks: Record<Room, string>;
  items: AgendaItem[];
  slotTimes: { time: string; row: number }[];
  sessionCount: number;
}

const overlaps = (a: Session, b: Session) =>
  toMinutes(a.start) < toMinutes(b.end) && toMinutes(b.start) < toMinutes(a.end);

function buildDay(day: Day): AgendaDay {
  const offset = londonOffset(day.date);
  const boundaries = [...new Set([...day.sessions, ...day.breaks].flatMap((i) => [i.start, i.end]))]
    .sort((a, b) => toMinutes(a) - toMinutes(b));
  // Row 1 holds the room headings, so slot rows start at 2.
  const row = (time: string) => boundaries.indexOf(time) + 2;

  const base = (item: { start: string; end: string }, id: string, gridColumn: string) => ({
    id,
    start: item.start,
    end: item.end,
    startMin: toMinutes(item.start),
    endMin: toMinutes(item.end),
    startIso: `${day.date}T${item.start}${offset}`,
    endIso: `${day.date}T${item.end}${offset}`,
    gridRow: `${row(item.start)} / ${row(item.end)}`,
    gridColumn,
    sharesStart: false,
  });

  const sessions: SessionItem[] = day.sessions.map((s) => {
    // A session with nothing running in the other room is a plenary in Elena Hall.
    const plenary = !day.sessions.some((o) => o.room !== s.room && overlaps(s, o));
    const column = plenary ? '2 / 4' : s.room === 'elena' ? '2 / 3' : '3 / 4';
    return {
      ...s,
      ...base(s, `${day.id}-${s.start.replace(':', '')}-${s.room}`, column),
      type: 'session',
      plenary,
    };
  });

  const breaks: BreakItem[] = day.breaks.map((b) => ({
    ...b,
    ...base(b, `${day.id}-${b.start.replace(':', '')}-break`, '2 / 4'),
    type: 'break',
    dinnerTalks: b.title.startsWith('Dinner') ? day.dinnerTalks : undefined,
  }));

  const order = (i: AgendaItem) => (i.type === 'break' ? -1 : ROOMS.indexOf(i.room));
  const items: AgendaItem[] = [...sessions, ...breaks].sort((a, b) => a.startMin - b.startMin || order(a) - order(b));
  items.forEach((item, i) => { item.sharesStart = i > 0 && items[i - 1].start === item.start; });

  return {
    id: day.id,
    label: day.label,
    date: day.date,
    shortDate: formatDate(day.date, { weekday: 'short', day: 'numeric', month: 'short' }),
    longDate: formatDate(day.date, { weekday: 'long', day: 'numeric', month: 'long' }),
    tracks: day.tracks,
    items,
    slotTimes: boundaries.slice(0, -1).map((time) => ({ time, row: row(time) })),
    sessionCount: sessions.length,
  };
}

export const agendaDays: AgendaDay[] = days.map(buildDay);
export { event };
