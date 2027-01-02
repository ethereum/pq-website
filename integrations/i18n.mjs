// Translated pages, written after the English build (docs/i18n.md).
// For every English page in dist/ and every locale in i18n/config.mjs, it writes dist/<code>/<page>,
// with each segment from the locale's translation memory (i18n/tm/<code>.json) and English for anything
// not translated yet. It then links the languages: the top bar's language switcher, hreflang, the sitemap,
// a Markdown twin of each translated page (or, for a page not translated enough, its English twin, labeled
// as English) and a 404 page per locale. A page not fully translated gets a note saying so
// (scripts/i18n/gap.mjs). Runs after integrations/seo.mjs, whose checks cover the English pages only.
import { readFileSync, writeFileSync, mkdirSync, globSync, appendFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { processPage } from '../scripts/i18n/segment.mjs';
import { loadTM } from '../scripts/i18n/tm.mjs';
import { pageToMarkdown } from '../scripts/i18n/markdown.mjs';
import { visibleWords, addGapNotice, gapLinkTo, driftSince, englishDate } from '../scripts/i18n/gap.mjs';
import { twinOf, headerRules } from './seo.mjs';
import { parse as parseToml } from 'smol-toml';
import { LOCALES, EXCLUDE, publish, MIN_COVERAGE } from '../i18n/config.mjs';

const SITE = 'https://pq.ethereum.org';
const CODES = LOCALES.map((l) => l.code);

/** netlify.toml's internal page redirects with the locale prefix, in _redirects syntax ('!' forces).
 * The Markdown twins' redirects are among them. */
export function localeRedirects(code, toml = readFileSync(fileURLToPath(new URL('../netlify.toml', import.meta.url)), 'utf8')) {
  return (parseToml(toml).redirects ?? [])
    .filter((r) => r.from.startsWith('/') && r.to.startsWith('/') && r.from !== '/*' && r.status >= 300 && r.status < 400)
    .map((r) => `/${code}${r.from} /${code}${r.to} ${r.status}${r.force ? '!' : ''}`);
}

/** Every English page that gets translated, as its URL path ('/', '/plan/', '/404.html'). */
export function pagePaths(dist) {
  return globSync('**/*.html', { cwd: dist })
    .filter((f) => !CODES.includes(f.split('/')[0]))
    .map((f) => (f === 'index.html' ? '/' : f.endsWith('/index.html') ? `/${f.slice(0, -'index.html'.length)}` : `/${f}`))
    .filter((p) => !EXCLUDE.some((x) => p.startsWith(x)))
    .sort();
}
const fileOf = (dist, p) => path.join(dist, p.endsWith('/') ? `${p}index.html` : p);


export default function i18n() {
  return {
    name: 'pq-i18n',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        if (!publish()) { logger.info('translations off for this build (I18N_PUBLISH, i18n/config.mjs)'); return; }
        const dist = fileURLToPath(dir);
        const pages = pagePaths(dist);
        const known = new Set(pages);
        const localize = (code, href) => {
          const m = href.match(/^([^?#]*)(.*)$/);
          const p = m[1] === '' ? null : m[1].endsWith('/') || m[1].endsWith('.html') ? m[1] : `${m[1]}/`;
          return p && known.has(p) ? `/${code}${p}${m[2]}` : undefined;
        };

        // Since when each locale's pages have been behind the English, for the note: from git, once per
        // build, with one log line either way.
        const drift = Object.fromEntries(LOCALES.map((l) => [l.code, driftSince(l.code)]));
        const reasons = new Set(Object.values(drift).map((d) => d.reason));
        logger.info(reasons.size === 1 && !reasons.has(undefined)
          ? `gap date: ${[...reasons][0]}`
          : `gap date ${Object.entries(drift).map(([code, d]) => `${code}: ${d.date ? `${englishDate(d.date)} (after ${d.sync.slice(0, 7)})` : `none, ${d.reason}`}`).join('; ')}`);

        // Translate every page, keeping each one's coverage for hreflang and the sitemap.
        const coverage = {};
        const visible = {};
        const results = {};
        for (const locale of LOCALES) {
          const tm = loadTM(locale.code);
          let total = 0, done = 0;
          for (const p of pages) {
            const html = readFileSync(fileOf(dist, p), 'utf8');
            const url = `${SITE}/${locale.code}${p}`;
            // The page's share image in this language, when the build drew one (src/pages/[lang]/og/).
            const card = (v) => {
              const m = v.match(/^https:\/\/pq\.ethereum\.org\/og\/([\w-]+\.png)$/);
              return m && existsSync(path.join(dist, locale.code, 'og', m[1])) ? `${SITE}/${locale.code}/og/${m[1]}` : undefined;
            };
            const rewrite = (tag, attrs, name, value) => {
              const a = (n) => attrs.find((x) => x.name === n)?.value;
              if (tag === 'meta' && name === 'content' && (a('property') === 'og:image' || a('name') === 'twitter:image')) return card(value);
              if (tag === 'html' && name === 'lang') return locale.lang;
              if (tag === 'link' && name === 'href' && a('rel') === 'canonical') return url;
              if (tag === 'meta' && name === 'content' && a('property') === 'og:url') return url;
              if (tag === 'meta' && name === 'content' && a('property') === 'og:locale') return locale.ogLocale;
              if ((tag === 'a' || tag === 'area') && name === 'href' && value.startsWith('/') && !value.startsWith('//')) return localize(locale.code, value);
              return undefined;
            };
            const rewriteUrl = (v) => {
              if (card(v)) return card(v);
              if (v.startsWith('/') && !v.startsWith('//')) return localize(locale.code, v);
              if (v.startsWith(`${SITE}/`) && !/#(organization|website)$/.test(v)) {
                const l = localize(locale.code, v.slice(SITE.length));
                return l && `${SITE}${l}`;
              }
              return undefined;
            };
            const r = processPage(html, { locale, translate: (src) => tm.get(src) ?? null, rewrite, rewriteUrl });
            const w = r.segments.reduce((a, s) => a + s.words, 0);
            const d = r.segments.reduce((a, s) => a + (s.done ? s.words : 0), 0);
            total += w; done += d;
            (coverage[p] ??= {})[locale.code] = w ? d / w : 1;
            (visible[p] ??= {})[locale.code] = visibleWords(r.segments);
            results[`${locale.code}${p}`] = r.html;
          }
          logger.info(`${locale.code}: ${pages.length} pages, ${total ? Math.round((done / total) * 100) : 100}% of words translated`);
        }

        // Link the languages on every page, English included, and write the translated pages.
        const headers = [];
        const indexable = (p, code) => p !== '/404.html' && coverage[p][code] >= MIN_COVERAGE;
        for (const p of pages) {
          const alternates = [
            `<link rel="alternate" hreflang="en" href="${SITE}${p}" />`,
            ...LOCALES.filter((l) => indexable(p, l.code)).map((l) => `<link rel="alternate" hreflang="${l.hreflang}" href="${SITE}/${l.code}${p}" />`),
            `<link rel="alternate" hreflang="x-default" href="${SITE}${p}" />`,
          ];
          const head = alternates.length > 2 ? alternates.join('') : '';
          const links = (current) => [
            `<a href="${p}" lang="en" hreflang="en" translate="no"${current === 'en' ? ' aria-current="true"' : ''}>English</a>`,
            ...LOCALES.map((l) => `<a href="/${l.code}${p}" lang="${l.lang}" hreflang="${l.hreflang}" translate="no"${current === l.code ? ' aria-current="true"' : ''}>${l.name}</a>`),
          ].join('');
          // The language switcher in the top bar (data-i18n-switch, its list data-i18n-langs) gets its links and
          // is shown; its button gets the current language's short name.
          const finish = (html, current) => {
            const l = LOCALES.find((x) => x.code === current);
            return html
              .replace('</head>', `${head}</head>`)
              .replace(/<(\w+)([^>]*?) data-i18n-langs([^>]*)>\s*<\/\1>/g, (_, tag, a, b) => `<${tag}${a} data-i18n-langs${b.replace(/ hidden(?=[\s>]|$)/, '')}>${links(current)}</${tag}>`)
              .replace(/(<[^>]* data-i18n-switch[^>]*?) hidden(?=[\s>])/g, '$1')
              .replace(/<span data-i18n-current([^>]*)>[^<]*<\/span>/g, `<span data-i18n-current$1 lang="${l?.lang ?? 'en'}">${l?.short ?? 'EN'}</span>`);
          };

          writeFileSync(fileOf(dist, p), finish(readFileSync(fileOf(dist, p), 'utf8'), 'en'));
          for (const l of LOCALES) {
            // The note on a page not fully translated, with how much of what the reader sees is still English.
            // Added after translating, so it never counts; its words are in i18n/config.mjs (GAP_NOTICE).
            const page = p === '/404.html' ? results[`${l.code}${p}`] : addGapNotice(results[`${l.code}${p}`], l.code, visible[p][l.code], p, drift[l.code].date);
            let html = finish(page, l.code);
            if (!indexable(p, l.code)) html = html.replace(/<meta name="robots" content="[^"]*"/, '<meta name="robots" content="noindex, follow"');
            const file = fileOf(path.join(dist, l.code), p);
            mkdirSync(path.dirname(file), { recursive: true });
            // The page's Markdown: its own in this language, from the translated page, when enough of it is
            // translated; the English one, named as English, when not. Never English under a /<code>/ address.
            const en = twinOf(p);
            if (html.includes(`type="text/markdown" href="${en}"`)) {
              const own = indexable(p, l.code);
              const md = own ? `/${l.code}${en}` : en;
              html = html
                .replace(/<link rel="alternate" type="text\/markdown" href="[^"]*"( title="[^"]*")?/, (_, title = '') => `<link rel="alternate" type="text/markdown" href="${md}"${own ? title : ' title="Markdown (English)"'}`)
                .replace(`"contentUrl":"${SITE}${en}"`, `"contentUrl":"${SITE}${md}","inLanguage":"${own ? l.lang : 'en'}"`);
              if (own) {
                const url = `${SITE}/${l.code}${p}`;
                // The verification log on /updates/ is on /library/ too, and in that twin.
                // The note, if the page has one, links the English twin there.
                writeFileSync(path.join(dist, md), pageToMarkdown(gapLinkTo(html, en), { url, source: `${SITE}${p}`, omit: p === '/updates/' ? ['q-log'] : [] }));
                headers.push(...headerRules(`/${l.code}${p}`, md));
              }
            }
            writeFileSync(file, html);
          }
        }

        if (headers.length) appendFileSync(path.join(dist, '_headers'), `${headers.join('\n')}\n`);
        logger.info(`${headers.length / 2} translated Markdown twins`);

        // Sitemap: each translated page that is indexable, next to its English page.
        const sitemap = path.join(dist, 'sitemap-0.xml');
        if (existsSync(sitemap)) {
          let xml = readFileSync(sitemap, 'utf8');
          const added = [];
          xml = xml.replace(/<url><loc>https:\/\/pq\.ethereum\.org([^<]*)<\/loc>(.*?)<\/url>/g, (all, p, rest) => {
            const extra = LOCALES.filter((l) => coverage[p] && indexable(p, l.code)).map((l) => `<url><loc>${SITE}/${l.code}${p}</loc>${rest}</url>`);
            added.push(...extra);
            return all + extra.join('');
          });
          writeFileSync(sitemap, xml);
          logger.info(`sitemap: ${added.length} translated pages`);
        }

        // The renamed-page redirects in netlify.toml, once per locale, then a 404 page per locale (Netlify
        // serves the nearest one for a missing path). _redirects rules run before netlify.toml's, so the
        // locale's catch-all has to come after its redirects.
        const lines = LOCALES.flatMap((l) => localeRedirects(l.code));
        if (pages.includes('/404.html')) lines.push(...LOCALES.map((l) => `/${l.code}/* /${l.code}/404.html 404`));
        if (lines.length) appendFileSync(path.join(dist, '_redirects'), lines.join('\n') + '\n');
      },
    },
  };
}
