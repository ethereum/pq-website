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
