// A calendar feed of the public calls still to come, for any calendar app: subscribe to
// https://pq.ethereum.org/events.ics. The calls are the ones /events/ lists (src/lib/event-lists.ts:
// ethereum/pm's agenda issues, or the events set by hand when those can't be read), as far ahead as
// the issues go. Entries with only a day (approximate dates and deadlines) are left out. Calls carry
// no end time, as the source gives none. No METHOD: a subscription feed, not an iTIP message.
import type { APIRoute } from 'astro';
import { BUILD_NOW } from '../lib/pqai';
import { upcomingEvents } from '../lib/event-lists';
import { SITE } from '../lib/seo';
import { hasTime } from '../lib/schema';

const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
/** Lines longer than 75 octets are folded (RFC 5545, 3.1). */
const fold = (line: string) => {
  const bytes = new TextEncoder().encode(line);
  if (bytes.length <= 75) return line;
  const out: string[] = [];
  let cur = '';
  for (const ch of line) {
    if (new TextEncoder().encode(cur + ch).length > (out.length ? 74 : 75)) { out.push(cur); cur = ''; }
    cur += ch;
  }
  out.push(cur);
  return out.join('\r\n ');
};
const stamp = (ms: number) => new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

export const GET: APIRoute = async () => {
  const events = (await upcomingEvents(Infinity)).filter((e) => hasTime(e.data.start));
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Ethereum Foundation//pq.ethereum.org//EN',
    'CALSCALE:GREGORIAN',
    'X-WR-CALNAME:Ethereum protocol calls (pq.ethereum.org)',
    'X-WR-CALDESC:Upcoming public Ethereum protocol calls\\, including the post-quantum breakouts\\, from pq.ethereum.org',
    'REFRESH-INTERVAL;VALUE=DURATION:PT12H',
    ...events.flatMap((e) => {
      const d = e.data;
      const start = `DTSTART:${stamp(Date.parse(d.start!))}`;
      const url = d.forkcast ?? d.url;
      return [
        'BEGIN:VEVENT',
        `UID:${e.id}@pq.ethereum.org`,
        `DTSTAMP:${stamp(BUILD_NOW)}`,
        start,
        `SUMMARY:${esc(d.title)}`,
        `DESCRIPTION:${esc(`${/^\d{2}:\d{2} UTC$/.test(d.text) ? 'A public Ethereum protocol call.' : d.text}\nAgenda: ${d.url}${d.forkcast ? `\nForkcast: ${d.forkcast}` : ''}\nMore: ${SITE}/events/`)}`,
        `URL:${url}`,
        `LOCATION:${esc(url)}`,
        'END:VEVENT',
      ];
    }),
    'END:VCALENDAR',
  ];
  return new Response(lines.map(fold).join('\r\n') + '\r\n', { headers: { 'Content-Type': 'text/calendar; charset=utf-8' } });
};
