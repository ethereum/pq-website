# Reviewing translations of pq.ethereum.org

The brief for an independent review of a translation pull request. You did not write these
translations; review them against the English only. Read `i18n/rules/translate.md` first: it is the
standard the translations must meet.

## What to read

The pull request's diff of `i18n/tm/<code>.json`: each added or changed line is one English segment
and its translation. For context, `npm run build` then open `dist/<code>/…` (never start a server),
and the glossary in `i18n/.work/glossary-<code>.json` (written by `npm run i18n -- status`) and
`i18n/terms.json`. Run `npm run i18n -- check <code>`: errors there are critical by definition.

Read every changed pair. For a large first translation, read all claims and statuses, every heading,
and at least a third of the rest, chosen across pages.

## Severity

**Critical** (fix before merge):

1. Meaning changed: a wrong word, a negation lost or added, the wrong actor, a wrong number or name.
2. Claim strength or status changed: proposed/considered/scheduled/declined/live swapped or
   softened or strengthened; doubt ("may", "expected", "a target") dropped; tense moved (past
   decision told as pending, or the reverse).
3. Something left out or added.
4. A `keep` term or name translated or transliterated; ETHGlossary's form ignored for a term it has.
5. Wrong language variant or register (Traditional characters or 您 in zh; usted or Spain-only words
   in es), or English left in a sentence.
6. The state labels in the table of `translate.md` not used.

**Warning** (fix if cheap, otherwise list): awkward or literal phrasing, the same English term given
two translations in different segments, style (punctuation, spacing), length that may not fit a
label or button.

## Output

Report each finding as: severity, the English segment (first 80 characters), the translation, the
problem, and the fixed translation. Then a one-line verdict per language: ready to merge, or not
until the critical findings are fixed. Do not push or edit files unless your task says so.
