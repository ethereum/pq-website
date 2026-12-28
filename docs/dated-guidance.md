# Dated guidance

An entry on `/for-you/` can end on a date: `until` in `src/content/pqai/personas.json` is the last day
(UTC) it shows. While it runs, `/updates/` links it. Builds after that day show its `after` text at the
same address, or leave it out if it has none.

The site is static, so the change needs a deploy on the day after `until`. On 8 January 2027 and
28 January 2027, trigger a deploy in Netlify (Deploys, Trigger deploy, Deploy site), or merge any PR to
main that day. Then check `/for-you/#operators-7-jan` (8 January) and that `#operators-26-jan` is gone
(28 January).
