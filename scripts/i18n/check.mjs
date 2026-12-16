// Checks one translation against its English segment. Errors block a translation from the memory;
// warnings go to the reviewer. docs/i18n.md lists what each one means.

/** A memory key is the English segment, or `<context>::<segment>` where the same English needs a
 *  different translation in one place (a pagination "Next"). */
export const splitKey = (key) => { const m = key.match(/^([a-z][\w-]*)::(.*)$/s); return m ? { ctx: m[1], text: m[2] } : { ctx: null, text: key }; };

const PH = /<(\d+)>|<\/(\d+)>|<(\d+)\/>|\{D(\d+)\}/g;
const VAR = /\{([a-z]\w*)\}/gi;
const strip = (s) => s.replace(PH, ' ').replace(VAR, ' ');
const list = (s, re) => [...s.matchAll(re)].map((m) => m[0]).sort();
const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
/** Numbers as written, separators dropped (1,894 and 1.894 are the same number). */
const numbers = (s) => (strip(s).match(/\d[\d.,]*\d|\d/g) || []).map((n) => n.replace(/[.,]/g, '')).sort();
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Terms of `glossary` ({ en, tr, keep }) that occur in `src`, longest first, without overlaps. */
export function termsIn(src, glossary) {
  const text = strip(src);
  const taken = [];
  const found = [];
  for (const g of [...glossary].sort((a, b) => b.en.length - a.en.length)) {
    // A term with a capital (Curve, Go, Ethereum) is a name: match it as written, never "curves" or "goes".
    const exact = /[A-Z0-9]/.test(g.en) || g.keep;
    const re = new RegExp(`(?<![\\p{L}\\p{N}-])${escapeRe(g.en)}(?:s|es)?(?![\\p{L}\\p{N}-])`, exact ? 'gu' : 'giu');
    for (const m of text.matchAll(re)) {
      const a = m.index, b = m.index + m[0].length;
      if (taken.some(([x, y]) => a < y && b > x)) continue;
      taken.push([a, b]);
      found.push(g);
      break;
    }
  }
  return found;
}

/** { errors: string[], warnings: string[] } for one entry. `locale` from i18n/config.mjs. */
export function checkEntry(key, tr, locale, glossary = []) {
  const src = splitKey(key).text;
  const errors = [];
  const warnings = [];
  if (typeof tr !== 'string' || !tr.trim()) return { errors: ['empty translation'], warnings };

  if (!same(list(src, PH), list(tr, PH))) errors.push(`placeholders differ: ${list(src, PH).join(' ') || 'none'} -> ${list(tr, PH).join(' ') || 'none'}`);
  if (!same(list(src, VAR), list(tr, VAR))) errors.push(`{name} values differ: ${list(src, VAR).join(' ') || 'none'} -> ${list(tr, VAR).join(' ') || 'none'}`);
  // Paired placeholders open before they close and nest properly.
  const stack = [];
  for (const m of tr.matchAll(PH)) {
    if (m[1] != null) stack.push(m[1]);
    else if (m[2] != null && stack.pop() !== m[2]) { errors.push(`placeholder </${m[2]}> closes out of order`); break; }
  }
  if (/<(?!\/?\d+\/?>)[a-z\/!]/i.test(tr)) errors.push('markup in the translation (only <0>…</0> placeholders are allowed)');
  if (/https?:\/\/|www\./.test(tr) && !/https?:\/\/|www\./.test(src)) errors.push('a URL that English does not have');

  // Spanish and Chinese spell out half-years and quarters ("H1 2027" is "el primer semestre de 2027" or
  // "1.er sem. 2027", "Q1" is "el primer trimestre" or "T1"; in Chinese 2027年上半年 and 2027年第一季度;
  // translate.md): their digit is then a word, not missing.
  const SPELLED = { 1: 'primer', 2: 'segundo', 3: 'tercer', 4: 'cuarto' };
  const ZH_HALF = { 1: '上半年', 2: '下半年' }, ZH_NUM = { 1: '一', 2: '二', 3: '三', 4: '四' };
  const spelled = (kind, d) => locale?.code === 'es'
    ? tr.includes(SPELLED[d]) || new RegExp(`\\b(?:T${d}|${d}\\.(?:er|º|o) )`).test(tr)
    : locale?.code === 'zh' && (kind === 'H' ? tr.includes(ZH_HALF[d] ?? '\0') : tr.includes(`第${ZH_NUM[d]}季度`));
  const halves = [...src.matchAll(/\b([HQ])([1-4])\b/g)].filter((m) => spelled(m[1], m[2])).map((m) => m[2]);
  const ns = numbers(src).filter((n) => { const i = halves.indexOf(n); if (i < 0) return true; halves.splice(i, 1); return false; }), nt = numbers(tr);
  const missing = ns.filter((n) => { const i = nt.indexOf(n); if (i < 0) return true; nt.splice(i, 1); return false; });
  const big = missing.filter((n) => n.length >= 3);
  if (big.length) errors.push(`numbers missing: ${big.join(', ')}`);
  if (missing.length > big.length) warnings.push(`small numbers missing: ${missing.filter((n) => n.length < 3).join(', ')}`);

  for (const g of termsIn(src, glossary)) {
    if (g.keep || g.tr === g.en) {
      if (!tr.includes(g.en)) (/[A-Z0-9]/.test(g.en) ? errors : warnings).push(`"${g.en}" stays as it is in English`);
    } else if (g.tr) {
      const want = g.tr.toLowerCase();
      const have = tr.toLowerCase();
      // Spanish inflects (poscuántica, firmas basadas): compare each word by its stem.
      const ok = locale.code === 'zh' ? have.includes(want) : want.split(/\s+/).every((w) => have.includes(w.slice(0, Math.max(3, w.length - 2))));
      if (!ok) warnings.push(`glossary: "${g.en}" is "${g.tr}"`);
    }
  }

  const plainSrc = strip(src).trim();
  const plainTr = strip(tr).trim();
  if (locale.code === 'zh') {
    const english = plainTr.match(/\b[a-z]{2,}(?: [a-z]{2,}){2,}\b/g);
    if (english) warnings.push(`English left in: "${english[0]}"`);
    if (/[,;:?!](?=\p{Script=Han})|(?<=\p{Script=Han})[,;:?!]/u.test(plainTr)) warnings.push('half-width punctuation next to Chinese (use ，；：？！)');
    if (/\p{Script=Han}[A-Za-z]|[A-Za-z]\p{Script=Han}/u.test(plainTr)) warnings.push('no space between Chinese and a Latin word');
  } else if (plainTr === plainSrc && (plainSrc.match(/\p{L}+/gu) || []).length >= 3) warnings.push('same as English');
  if (/—/.test(tr) && !/—/.test(src)) warnings.push('em dash (the style guide has none)');

  const ratio = plainTr.length / Math.max(1, plainSrc.length);
  const [lo, hi] = locale.code === 'zh' ? [0.12, 0.9] : [0.7, 1.9];
  if (plainSrc.length > 20 && (ratio < lo || ratio > hi)) warnings.push(`length ${Math.round(ratio * 100)}% of English`);
  return { errors, warnings };
}
