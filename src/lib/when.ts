// The dates in a `when` label, and how exact they are. A label with no day ("H1 2027", "Weekly") has no
// date: a period is never turned into one.
const MONTHS = 'JanFebMarAprMayJunJulAugSepOctNovDec';

/** "25 Nov 2026", "10–12 Oct 2026", "About 27 Nov 2026". */
export function whenDates(when: string) {
  const m = when.match(/(\d{1,2})(?:\s*[–-]\s*(\d{1,2}))? (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]* (\d{4})/);
  if (!m) return { date: null, end: null, approximate: false };
  const iso = (d: string) => `${m[4]}-${String(MONTHS.indexOf(m[3]) / 3 + 1).padStart(2, '0')}-${d.padStart(2, '0')}`;
  return { date: iso(m[1]), end: m[2] ? iso(m[2]) : null, approximate: /^about\b/i.test(when) };
}

export type Precision = 'time' | 'day' | 'days' | 'about' | 'period';
/** `time`: to the minute or second. `day`: one day. `days`: a range of days. `about`: near a day.
 *  `period`: a half-year, a quarter or a recurring slot, with no day. */
export function precisionOf(d: { when: string; start?: string }): Precision {
  const w = whenDates(d.when);
  if (!w.date) return 'period';
  if (w.approximate) return 'about';
  if (w.end) return 'days';
  return d.start && d.start.length > 10 ? 'time' : 'day';
}
