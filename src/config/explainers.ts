// The technical explainers (/learn/, /learn/frame-transactions/, /learn/leanvm/) stay hidden until the
// EF blog announces them. They build only when EXPLAINERS_ENABLED=true is set at build time; the source,
// figures and tests stay in the repo either way. With the flag off:
// - no /learn/ page is built, so none is in the sitemap; netlify.toml sends /learn/* to /transition/
//   (the redirects are not forced, so they stop applying once the pages exist again);
// - "Explainers" leaves the Learn menu, the mobile menu, the footer and the homepage;
// - every "How it works" link to an explainer points at the matching source (explainerLink) or is
//   dropped where the matching brief is already shown.
// To turn them on: build with EXPLAINERS_ENABLED=true (see README, "Explainers"). The llms files are
// built from the menus (src/lib/llms.ts), so their Explainers line comes back too.

const env: Record<string, string | undefined> = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env ?? {};
export const EXPLAINERS_ENABLED = env.EXPLAINERS_ENABLED === 'true';

/** The source that stands in for each explainer while the explainers are hidden. */
export const EXPLAINER_SOURCE: Record<string, { label: string; href: string }> = {
  '/learn/frame-transactions/': { label: 'EIP-8141 on eips.ethereum.org', href: 'https://eips.ethereum.org/EIPS/eip-8141' },
  '/learn/leanvm/': { label: 'leanVM on GitHub', href: 'https://github.com/leanEthereum/leanVM' },
};

export const isExplainer = (href: string) => /^\/learn(\/|$)/.test(href);

/** A link to an explainer, or its stand-in source while the explainers are hidden. `learn` is true
 *  only when the link still goes to an explainer. Links that are not to an explainer pass through. */
export function explainerLink<T extends { label: string; href: string }>(l: T): (T & { learn: boolean }) | undefined {
  if (!isExplainer(l.href)) return { ...l, learn: false };
  if (EXPLAINERS_ENABLED) return { ...l, learn: true };
  const src = EXPLAINER_SOURCE[l.href];
  return src ? { ...l, ...src, learn: false } : undefined;
}
