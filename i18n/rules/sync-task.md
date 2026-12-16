# Translation sync: runbook for the orchestrator

The scheduled task runs this every few hours; step 0 ends most runs early. You orchestrate: you run
the commands, start the translator and reviewer delegates, apply their work and open the pull request. Follow each delegate's `next`; do
not poll. Never merge. Never start a dev or preview server.

## 0. Gate

The task runs every few hours; most runs end here, after a fetch and a comparison.

- In the project root: `git fetch -q origin`. The state file is
  `$(git rev-parse --git-common-dir)/pq-i18n-sync-last-main` (outside every worktree, never committed).
- If the state file holds the current `origin/main` SHA: reply `No change (<short SHA>)` and stop.
- If nothing that can change the pages' text changed since that SHA
  (`git diff --quiet <state> origin/main -- src i18n integrations astro.config.mjs netlify.toml public`):
  write the new SHA to the state file, reply `No page changes (<short SHA>)` and stop.
- Otherwise go on. Write the `origin/main` SHA you built from to the state file only once the run
  has finished (pull request opened or updated, or nothing to translate), so a failed run is retried.

## 1. Set up

- `git fetch origin`. Open pull requests: `gh pr list --state open`.
- If an open pull request from this task exists (branch `i18n-sync/*`), work on that branch: check it
  out in a worktree under `.worktrees/`, merge `origin/main` into it (never rebase, never force-push).
  Otherwise create `i18n-sync/<YYYY-MM-DD>` from `origin/main` in a new worktree under `.worktrees/`.
- `npm ci`, then `npm run build` with the network on (not `PQAI_FEED=off`).

## 2. What changed

`npm run i18n -- status`. It writes `i18n/.work/<code>.pending.json` per language and prints the
count. If every language has 0 segments to translate, run `npm run i18n -- prune`; if that changed
`i18n/tm/`, commit it as below and continue at step 5; otherwise report "nothing to translate" (step 6)
and stop.

## 3. Translate

One delegate per language with pending segments, in parallel: provider claudeAgent, model
claude-opus-5-5, role implementation, in your worktree (give its absolute path). Brief:

> Translate `i18n/.work/<code>.pending.json` into <language>. Read `i18n/rules/translate.md` in full
> first; it is your standard. Items with `previous` replace an old sentence: edit that translation,
> change only what changed in English. Write `{ "<src exactly as given>": "<translation>" }` to
> `i18n/.work/<code>.out.json`, then run `npm run i18n -- apply <code> i18n/.work/<code>.out.json
> --dry` and fix until 0 rejected. Do not apply without `--dry`, do not commit. Report: count,
> warnings left and why, ambiguous English.

More than 400 pending segments in one language: split the items into batches of about 400 (same
glossary) and start one delegate per batch.

Then apply each output yourself: `npm run i18n -- apply <code> i18n/.work/<code>.out.json`. It must
report 0 rejected.

## 4. Check and review

- `npm run i18n -- prune`, `npm run build`, `npm run i18n -- check` (0 errors), `npm run test:i18n`,
  `npm run lint:copy`, `npm run check`.
- Commit (step 5) so the reviewer sees a diff, and push.
- One review delegate per language: provider claudeAgent, model claude-opus-5-5, options
  {effort: "high"}, role review, in a separate worktree of the branch. Give it the branch, the language
  and `i18n/rules/review.md`; not the translator's report. Ask for `i18n/.work/<code>.review.json`
  and `i18n/.work/<code>.review-fixes.json` (validated with `apply --dry`), scoped to the segments
  this pull request adds or changes, and no pushes.
- Apply the fixes with `npm run i18n -- apply`. If there were critical findings, start one more
  review on the fixed segments. At most two review rounds; whatever is still open goes in the pull
  request body.

## 5. Commit and pull request

- Commit subject `i18n: sync <code list> <YYYY-MM-DD>`, under 50 characters, plain ASCII. End the
  message with:
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`
  `Co-Authored-By: wackerow <54227730+wackerow@users.noreply.github.com>`
- Commit only `i18n/tm/*.json` (and `i18n/terms.json` if a delegate proposed a term you accepted),
  plus `src/assets/og/PQCardCJK*` when `check` asked for `npm run i18n -- og-font` (a zh share card
  gained a character the font subset lacks; run it, rebuild, and `check` again).
  Never commit `i18n/.work/`.
- One pull request against `main`, as a draft until the review is done, then ready. Body: per
  language, segments added and changed and words, coverage, review findings (fixed and open),
  English that looked broken or ambiguous (for the content task to fix), and the checks run.

## 6. Report

In the task's thread, starting with "Translation sync <d Mon YYYY>": the pull request link and a few
lines (what was translated, review outcome, anything open), or one line when there was nothing to
translate.
