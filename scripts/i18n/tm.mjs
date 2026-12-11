// The translation memory: one JSON file per locale, i18n/tm/<code>.json, mapping each English segment
// (as segment.mjs writes it) to its translation. Keys are sorted so a pull request shows each change as
// one English line and its translation.

import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

export const ROOT = fileURLToPath(new URL('../../', import.meta.url));
export const tmPath = (code) => path.join(ROOT, 'i18n', 'tm', `${code}.json`);

export function loadTM(code) {
  const p = tmPath(code);
  return new Map(existsSync(p) ? Object.entries(JSON.parse(readFileSync(p, 'utf8'))) : []);
}

export function saveTM(code, tm) {
  const p = tmPath(code);
  mkdirSync(path.dirname(p), { recursive: true });
  const sorted = Object.fromEntries([...tm.entries()].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));
  writeFileSync(p, JSON.stringify(sorted, null, 2) + '\n');
}
