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
export const EXCLUDE = ['/cambridge/', '/learn/', '/design/', '/dev/', '/subscribed/', '/email/'];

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
