// Where the site's updates come from: the feeds the build reads (src/lib/announcements.ts,
// src/lib/feeds.ts, src/lib/forkcast-calls.ts, src/lib/upcoming-calls.ts) and the places the recheck
// log (src/content/pqai/log.json) is checked against. Listed under "Sources" on /library/.
export const UPDATE_SOURCES = [
  { label: 'Ethereum Foundation blog', href: 'https://blog.ethereum.org/' },
  { label: 'Ethlabs writings', href: 'https://ethlabs.org/writings/' },
  { label: 'Forkcast', href: 'https://forkcast.org/calls/' },
  { label: 'ethereum/pm call agendas', href: 'https://github.com/ethereum/pm/issues' },
  { label: 'Ethereum Magicians', href: 'https://ethereum-magicians.org/' },
  { label: 'Ethereum Improvement Proposals', href: 'https://eips.ethereum.org/' },
  { label: 'ethereum/EIPs', href: 'https://github.com/ethereum/EIPs' },
];
