// The core dev calls a brief names, each linked to its page on Forkcast (forkcast.org/calls/<series>/<n>/).
// Read from the brief's own text, so a call is linked wherever it is named: "ACDC #193", "PQ-CL #8",
// and lists such as "PQ-CL #3, #4 and #5".

const SERIES: Record<string, { key: string; name: string; pad: number }> = {
  ACDC: { key: 'acdc', name: 'All Core Devs Consensus', pad: 0 },
  ACDE: { key: 'acde', name: 'All Core Devs Execution', pad: 0 },
  'PQ-CL': { key: 'pqcl', name: 'Post-quantum consensus breakout', pad: 3 },
  'PQ-EL': { key: 'pqel', name: 'Post-quantum execution breakout', pad: 3 },
  PQTS: { key: 'pqts', name: 'Post-Quantum Transaction Signatures breakout', pad: 3 },
};

const CALL = /\b(ACDC|ACDE|PQ-CL|PQ-EL|PQTS) #(\d+)((?:(?:,| and| to) #\d+)*)/g;

export type CallLink = { label: string; href: string };

/** Every call named in the given texts, in the order first named, without repeats. */
export function callLinks(...texts: (string | undefined)[]): CallLink[] {
  const seen = new Map<string, CallLink>();
  for (const text of texts) {
    for (const m of (text ?? '').matchAll(CALL)) {
      const s = SERIES[m[1]];
      const nums = [m[2], ...[...m[3].matchAll(/#(\d+)/g)].map((n) => n[1])].map(Number);
      // "#3 to #7" names every call between the two.
      const all = / to #/.test(m[3]) && nums.length === 2 ? Array.from({ length: nums[1] - nums[0] + 1 }, (_, i) => nums[0] + i) : nums;
      for (const n of all) {
        const href = `https://forkcast.org/calls/${s.key}/${String(n).padStart(s.pad, '0')}/`;
        if (!seen.has(href)) seen.set(href, { label: `${s.name} (${m[1]}) #${n}`, href });
      }
    }
  }
  return [...seen.values()];
}
