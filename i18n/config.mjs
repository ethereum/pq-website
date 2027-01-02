// Translations for pq.ethereum.org. The English build is the source: after `astro build`,
// integrations/i18n.mjs reads every page in dist/, looks each piece of text up in the translation memory
// (i18n/tm/<code>.json) and writes the translated page to dist/<code>/. Text with no translation yet stays
// English, so a translation can never be out of date. docs/i18n.md explains the whole loop.

/** Whether this build writes the translated pages, from the I18N_PUBLISH environment variable (set per
 *  deploy context in Netlify): 'true' on, 'false' off. Unset: on everywhere except production
 *  (CONTEXT=production), so deploy previews, branch deploys and local builds have them. */
export const publish = (env = process.env) =>
  env.I18N_PUBLISH === 'true' || (env.I18N_PUBLISH !== 'false' && env.CONTEXT !== 'production');

/** A translated page with less than this share of its words translated is noindexed and left out of the
 *  sitemap and hreflang. */
export const MIN_COVERAGE = 0.95;

export const LOCALES = [
  { code: 'zh', lang: 'zh-Hans', hreflang: 'zh-Hans', intl: 'zh-Hans-CN', ogLocale: 'zh_CN', name: '简体中文', short: '中文', english: 'Chinese (Simplified)', glossary: 'zh' },
  { code: 'es', lang: 'es', hreflang: 'es', intl: 'es', group: '\u202f', ogLocale: 'es_ES', name: 'Español', short: 'ES', english: 'Spanish', glossary: 'es' },
];

/** Pages that stay English only (path prefixes). Explainers are drafts by their author; /cambridge/ is
 *  protected content about a past event; the rest are internal or transactional. */
export const EXCLUDE = ['/cambridge/', '/learn/', '/design/', '/dev/', '/subscribed/'];

/** Attributes whose values are copy. `data-t-*` is the convention for words a client script shows
 *  (read them with el.dataset.t…, never as string literals in the script). */
export const ATTRS = ['alt', 'title', 'aria-label', 'aria-description', 'aria-roledescription', 'placeholder'];
export const ATTR_PREFIX = 'data-t-';

/** Attributes that hold JSON, and the keys in it that are copy (with everything under them). */
export const JSON_ATTRS = { 'data-fig': ['label', 'labels', 'prefix'] };

/** <meta> tags whose content is copy, by name or property. */
export const META = ['description', 'pq:card-title', 'pq:card-line', 'og:title', 'og:description', 'og:image:alt', 'twitter:title', 'twitter:description', 'twitter:image:alt'];

/** JSON islands (<script type="application/json" id=…>) and the keys in them that are not copy. */
export const ISLANDS = {
  'pqai-briefs': {
    skip: ['id', 'kind', 'layer', 'claim', 'flag', 'date', 'checked', 'author', 'url', 'discussion', 'evidence', 'document', 'out'],
  },
};

/** JSON-LD: keys that are copy, and the node types whose names stay as they are (they name real
 *  entities, matched by Wikidata sameAs). */
export const LD_KEYS = ['name', 'description', 'headline', 'alternativeHeadline', 'text', 'caption', 'abstract'];
export const LD_KEEP_TYPES = ['Organization', 'Person', 'Thing', 'WebSite'];

/** The note on a translated page that is not fully translated yet (scripts/i18n/gap.mjs). It is written
 *  after the page is translated, so it never counts toward coverage and never goes through the memory:
 *  its words are here, one entry per locale, reviewed by hand. A new locale needs its entry.
 *  `text` is the note, with {share} for how much is still English; `about` and `under` fill {share}
 *  with {pct} (a whole number); `since` is the sentence that follows when the build can date the gap,
 *  with {date} in the locale's date format; `link` is the link to the English page; `sep` goes between
 *  the sentences and before the link (none after a Chinese full stop).
 *  In English: "This page is not fully translated yet: about 12% of it is still in English. English
 *  updates since 2 January 2027 are still being translated." / "less than 1%" / "Read it in English" */
export const GAP_NOTICE = {
  zh: {
    text: '本页尚未完全翻译，{share}的内容仍为英文。',
    since: '自 {date} 以来的英文更新仍在翻译中。',
    about: '约 {pct}% ',
    under: '不到 1% ',
    link: '阅读英文版',
    sep: '',
  },
  es: {
    text: 'Esta página aún no está traducida del todo: {share} del texto sigue en inglés.',
    since: 'Las actualizaciones en inglés desde el {date} aún se están traduciendo.',
    about: 'alrededor del {pct}%',
    under: 'menos del 1%',
    link: 'Leer en inglés',
    sep: ' ',
  },
};

/** The note shows only when at least this many words of a page's own content are still English, so a
 *  month name or one new label does not raise it. */
export const GAP_MIN_WORDS = 10;
