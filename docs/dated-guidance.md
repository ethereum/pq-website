# Dated guidance

An entry on `/for-you/` can end on a date: `until` in `src/content/pqai/personas.json` is the last day
(UTC) it shows. While it runs, `/updates/` links it. Builds after that day show its `after` text at the
same address, or leave it out if it has none.

The site is static, so the change needs a build. `.github/workflows/dated-guidance.yml` asks Netlify for
one on 8 and 28 January 2027, then checks that the live site has a newer build without the ended text.

## Setup, once

Needs an admin of the Netlify project and an admin of the GitHub repository. Do it after the workflow is
on `main`: GitHub runs schedules, and shows the manual button, only from there.

1. **Netlify:** open the site's project configuration, then **Build & deploy**, **Continuous deployment**,
   **Build hooks**, **Add build hook**. Name: `GitHub: dated guidance`. Branch to build: `main`. Copy the URL.
2. **GitHub:** in the repository's **Settings**, **Secrets and variables**, **Actions**, **New repository
   secret**. Name: `NETLIFY_BUILD_HOOK`. Value: the URL. Or run `gh secret set NETLIFY_BUILD_HOOK -R
   ethereum/pq-website` and paste the URL when asked.
3. **Test:** in **Actions**, **Rebuild for dated guidance**, **Run workflow** on `main`. This makes a real
   production deploy of `main`. The run is green only once that build is live.

Anyone with the URL can start builds, so keep it only in the secret: not in a file, an issue or a chat. If
it leaks, delete the hook in Netlify, add a new one and replace the secret.

## When a run fails

| Message | What to do |
|---|---|
| The secret NETLIFY_BUILD_HOOK is not set | Do the setup above |
| Netlify did not accept the build hook | The hook was deleted or changed: make a new one, replace the secret |
| The new build was not live after 20 minutes | Look at the deploy in Netlify; when it is fixed, run the workflow by hand |

GitHub emails a failed scheduled run to whoever last changed the workflow's schedule. On 8 January, look at the run
or at `/for-you/#operators-7-jan`. Any deploy of `main` on or after that day does the same job.

## Adding or removing a date

Add the day after `until` to both `cron` and `RUN_ON` in the workflow. `RUN_ON` has the year: a scheduled
run on any other date stops without doing anything, so nothing repeats the next January. After the last date,
delete the `schedule` block; the manual button keeps working.
