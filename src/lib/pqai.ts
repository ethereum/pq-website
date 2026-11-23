// Loads the Mission PQAI collections once, in order, with lookups the components share.
import { getCollection, type CollectionEntry, type CollectionKey } from 'astro:content';

type Ordered = { data: { order: number } };
const byOrder = <T extends Ordered>(a: T, b: T) => a.data.order - b.data.order;

async function ordered<K extends CollectionKey>(name: K) {
  const entries = (await getCollection(name)) as unknown as (CollectionEntry<K> & Ordered)[];
  return [...entries].sort(byOrder);
}

export type Resource = CollectionEntry<'resources'>;
export type Claim = CollectionEntry<'claims'>;
export type Gate = CollectionEntry<'gates'>;
export type End = CollectionEntry<'ends'>;
export type Chrono = CollectionEntry<'chronology'>;
export type PqEvent = CollectionEntry<'events'>;

let cache: Awaited<ReturnType<typeof load>> | undefined;

async function load() {
  const [research] = await getCollection('research');
  const claims = await ordered('claims');
  const layers = await ordered('layers');
  const resources = await getCollection('resources');
  const chronology = await ordered('chronology');
  const map = await ordered('map');
  const gates = [...(await getCollection('gates'))].sort((a, b) => a.data.n - b.data.n);
  const ends = await getCollection('ends');

  const R = Object.fromEntries(resources.map((r) => [r.id, r.data]));
  const C = Object.fromEntries(claims.map((c) => [c.id, c.data]));
  const L = Object.fromEntries(layers.map((l) => [l.id, l.data]));
  const G = Object.fromEntries(gates.map((g) => [g.id, g.data]));

  /** Where a brief is cited across the site, for the brief dialog. */
  function where(id: string) {
    const out: string[] = [];
    chronology.forEach((c) => c.data.refs.includes(id) && out.push(`Record, ${c.data.label}`));
    gates.forEach((g) => g.data.refs.includes(id) && out.push(`G${g.data.n} ${g.data.title}`));
    map.forEach((m) => m.data.spec.includes(id) && out.push(`${L[m.data.lane].name} lane, specification`));
    map.forEach((m) =>
      (['live', 'scope', 'draft', 'proto', 'declined'] as const).forEach(
        (k) => m.data[k].includes(id) && out.push(`${L[m.data.lane].name} lane`),
      ),
    );
    return [...new Set(out)];
  }

  return { research: research.data, claims, layers, resources, chronology, map, gates, ends, R, C, L, G, where };
}

export async function pqai() {
  cache ??= await load();
  return cache;
}

export { ordered };

/** 2026-11-19 -> 19 Nov 2026 */
export function fmtDate(iso: string, month: 'short' | 'long' = 'short') {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-GB', { day: 'numeric', month, year: 'numeric', timeZone: 'UTC' });
}

/** "25 Nov 2026", "About 27 Nov 2026" -> 2026-11-25. Undated entries ("Weekly", "Date to confirm") -> null. */
export function isoFromWhen(when: string): string | null {
  const m = when.match(/(\d{1,2}) (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]* (\d{4})/);
  if (!m) return null;
  const mo = 'JanFebMarAprMayJunJulAugSepOctNovDec'.indexOf(m[2]) / 3 + 1;
  return `${m[3]}-${String(mo).padStart(2, '0')}-${m[1].padStart(2, '0')}`;
}

/** The first dated event on or after `from` (YYYY-MM-DD), from the events collection. */
export async function nextEvent(from: string) {
  const events = await ordered('events');
  return events
    .map((e) => ({ ...e.data, date: isoFromWhen(e.data.when) }))
    .filter((e): e is typeof e & { date: string } => !!e.date && e.date >= from && e.state !== 'Held')
    .sort((a, b) => a.date.localeCompare(b.date))[0];
}
