// Loads the Mission PQAI collections once, in order, with lookups the components share.
import { getCollection, type CollectionEntry, type CollectionKey } from 'astro:content';

type Ordered = { data: { order: number; until?: string; after?: object } };
const byOrder = <T extends Ordered>(a: T, b: T) => a.data.order - b.data.order;

async function ordered<K extends CollectionKey>(name: K) {
  const entries = (await getCollection(name)) as unknown as (CollectionEntry<K> & Ordered)[];
  // An entry with an end date (`until`): builds after that day show its `after` text in its place, with no
  // end date, or leave it out if it has none.
  return entries.flatMap((e) => {
    if (!e.data.until || e.data.until >= BUILD_TODAY) return [e];
    return e.data.after ? [{ ...e, data: { ...e.data, ...e.data.after, until: undefined, after: undefined } }] : [];
  }).sort(byOrder);
}

export type Resource = CollectionEntry<'resources'>;
export type Claim = CollectionEntry<'claims'>;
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

  const R = Object.fromEntries(resources.map((r) => [r.id, r.data]));
  const C = Object.fromEntries(claims.map((c) => [c.id, c.data]));
  const L = Object.fromEntries(layers.map((l) => [l.id, l.data]));

  /** Where a brief is cited across the site, for the brief dialog. */
  function where(id: string) {
    // Each place by its name and its address: an entry on /updates/, a lane on
    // /transition/ (the lane map's headings there have the ids row4-<lane>).
    const out = new Map<string, { label: string; href?: string }>();
    const add = (label: string, href?: string) => out.has(label) || out.set(label, { label, href });
    chronology.forEach((c) => c.data.refs.includes(id) && add(`Record, ${c.data.label}`, `/updates/#${c.id}`));
    map.forEach((m) => m.data.spec.includes(id) && add(`${L[m.data.lane].name} lane, specification`, `/transition/#row4-${m.data.lane}`));
    map.forEach((m) =>
      (['live', 'scope', 'draft', 'proto', 'declined'] as const).forEach(
        (k) => m.data[k].includes(id) && add(`${L[m.data.lane].name} lane`, `/transition/#row4-${m.data.lane}`),
      ),
    );
    return [...out.values()];
  }

  return { research: research.data, claims, layers, resources, chronology, map, R, C, L, where };
}

export async function pqai() {
  cache ??= await load();
  return cache;
}

export { ordered };

/** A log source split into what its link names and a trailing note in brackets, which goes after the
 *  link: "ethereum/EIPs 4289f36d (23 Dec, 16:28 UTC)" -> ["ethereum/EIPs 4289f36d", "(23 Dec, 16:28 UTC)"]. */
export function sourceParts(source: string): [string, string] {
  const m = source.match(/^(.*\S)\s+(\([^()]*\))$/);
  return m ? [m[1], m[2]] : [source, ''];
}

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

/** A position's day ("9 Nov", or with its year, "5 Jan 2027") -> 2026-11-09. Without a year it is in 2026. */
export function positionDate(when: string): string {
  const iso = isoFromWhen(/\d{4}$/.test(when) ? when : `${when} 2026`);
  if (!iso) throw new Error(`A position's date must read like "9 Nov" or "5 Jan 2027": ${when}`);
  return iso;
}

/** The build's clock, in ms. PQ_NOW (an ISO timestamp) fixes it, for tests; otherwise the build time.
 *  Scheduled items use it for their time-based state (src/lib/event-time.ts). */
export const BUILD_NOW = process.env.PQ_NOW ? Date.parse(process.env.PQ_NOW) : Date.now();
/** BUILD_NOW as YYYY-MM-DD (UTC). */
export const BUILD_TODAY = new Date(BUILD_NOW).toISOString().slice(0, 10);
