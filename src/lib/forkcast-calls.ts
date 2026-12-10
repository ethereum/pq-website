// The latest call of a series on Forkcast (forkcast.org), read from its calls index at build time.
// If the index can't be read, the build carries on with the call given as the fallback.
export const CALLS_URL = 'https://forkcast.org/api/calls.json';

export type Call = {
  /** "PQ-CL Breakout #8" */
  name: string;
  /** YYYY-MM-DD */
  date: string;
  /** The call's page on Forkcast: its recording and notes. */
  href: string;
};

type Index = { series: Record<string, string>; calls: { type: string; date: string; number: string; path: string }[] };
let index: Promise<Index> | undefined;
const load = () =>
  (index ??= (async () => {
    if (process.env.PQAI_FEED === 'off') throw new Error('PQAI_FEED=off');
    const res = await fetch(CALLS_URL, { signal: AbortSignal.timeout(10_000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as Index;
  })());

/** The most recent call of a series (`pqcl`), or `fallback` when Forkcast can't be read or has none. */
export async function latestCall(series: string, fallback: Call): Promise<Call> {
  try {
    const { series: names, calls } = await load();
    const [last] = calls
      .filter((c) => c.type === series && /^\d{4}-\d{2}-\d{2}$/.test(c.date))
      .sort((a, b) => b.date.localeCompare(a.date) || Number(b.number) - Number(a.number));
    if (!last) return fallback;
    return { name: `${names[series] ?? series} #${Number(last.number)}`, date: last.date, href: `https://forkcast.org/calls/${last.path}/` };
  } catch (err) {
    console.warn(`[pqai] Forkcast calls not read (${(err as Error).message}); using the call set in the page`);
    return fallback;
  }
}

const squash = (t: string) => t.toLowerCase().replace(/[^a-z0-9]/g, '');
/** The Forkcast page of the series a call belongs to, from the call's name as its agenda issue has
 *  it ("All Core Devs - Consensus (ACDC) #193", "PQ-CL Breakout #9"): Forkcast has no page for a
 *  call until it has been held. All of Forkcast's calls when the series can't be told. */
export async function seriesPage(name: string): Promise<string> {
  const all = 'https://forkcast.org/calls/';
  try {
    const { series } = await load();
    const short = name.match(/\(([A-Za-z0-9]+)\)/)?.[1].toLowerCase();
    const key = short && series[short] ? short : Object.keys(series).find((k) => squash(name).startsWith(squash(series[k])));
    return key ? `${all}${key}/` : all;
  } catch {
    return all;
  }
}

/** The latest `limit` calls held in the given series (`pqcl`, `pqts`, ...), newest first. None when
 *  Forkcast can't be read. */
export async function heldCalls(types: string[], limit: number): Promise<(Call & { series: string; number: number })[]> {
  try {
    const { series: names, calls } = await load();
    return calls
      .filter((c) => types.includes(c.type) && /^\d{4}-\d{2}-\d{2}$/.test(c.date))
      .sort((a, b) => b.date.localeCompare(a.date) || Number(b.number) - Number(a.number))
      .slice(0, limit)
      .map((c) => ({ name: `${names[c.type] ?? c.type} #${Number(c.number)}`, date: c.date, href: `https://forkcast.org/calls/${c.path}/`, series: c.type, number: Number(c.number) }));
  } catch (err) {
    console.warn(`[pqai] Forkcast calls not read (${(err as Error).message}); no past calls are listed`);
    return [];
  }
}
