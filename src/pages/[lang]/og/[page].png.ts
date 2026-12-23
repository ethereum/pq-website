// Each indexable page's share image in each language, /<code>/og/<page>.png: the English card
// (src/pages/og/[page].png.ts) with its words from the locale's translation memory, English where it
// has none yet. The arcade, which is not indexed but has a card of its own (src/pages/og/arcade.png.ts),
// gets one too. Only built when translations are on (I18N_PUBLISH, i18n/config.mjs); the translated
// pages point at them (integrations/i18n.mjs).
import type { APIRoute, GetStaticPaths } from 'astro';
import { ARCADE, PAGE_IDS, PAGES } from '../../../lib/seo';
import { cardPng } from '../../../lib/og-card';
import { LOCALES, EXCLUDE, publish } from '../../../../i18n/config.mjs';
import { translateText } from '../../../../scripts/i18n/segment.mjs';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

/** The cards to draw, by file name: the indexable pages', then the arcade's. */
const CARDS: Record<string, { card: { title: string; line: string }; path: string }> = {
  ...Object.fromEntries(PAGE_IDS.map((id) => [id, PAGES[id]])),
  arcade: ARCADE,
};

export const getStaticPaths = (() =>
  publish()
    ? LOCALES.flatMap((l) => Object.keys(CARDS).filter((id) => !EXCLUDE.some((x) => CARDS[id].path.startsWith(x))).map((id) => ({ params: { lang: l.code, page: id } })))
    : []) satisfies GetStaticPaths;

const memories = new Map<string, Map<string, string>>();

export const GET: APIRoute = async ({ params }) => {
  const locale = LOCALES.find((l) => l.code === params.lang)!;
  const p = CARDS[params.page!];
  // From the project root: the build runs this from a bundled chunk, so scripts/i18n/tm.mjs's own
  // path (import.meta.url) is not where the memories are.
  if (!memories.has(locale.code)) memories.set(locale.code, new Map(Object.entries(JSON.parse(readFileSync(resolve('i18n/tm', `${locale.code}.json`), 'utf8')))));
  const tm = memories.get(locale.code)!;
  const tr = (s: string) => translateText(s, locale, (k: string) => tm.get(k) ?? null).text;
  const png = await cardPng({ title: tr(p.card.title), line: tr(p.card.line), path: `/${locale.code}${p.path}` });
  return new Response(new Uint8Array(png), { headers: { 'Content-Type': 'image/png' } });
};
