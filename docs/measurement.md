# Measuring search and AI answers

How to tell whether search engines and AI assistants find this site, answer correctly from it and cite
it. Nothing here is a ranking trick: Google's
[guide to optimizing for its AI features](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide)
says ordinary search work applies, and that `llms.txt`, Markdown copies and special markup neither help
nor harm a page there. Those files are for agents and developers that read them directly.

Three numbers answer three different questions. Never add them up, and never report one as another:

| Question | Where | What it is not |
|---|---|---|
| Does Google show our pages in its AI answers, and do people click? | Search Console, generative AI report | Whether the answer was right |
| Do assistants fetch our pages for a user? | Matomo, AI chatbot reports | A citation, a visit or a reader. An assistant can fetch a page and not use it |
| Do people arrive from an assistant's link? | Matomo, referrers | Every reader: some apps send no referrer |

Crawlers that collect pages for training or for a search index are a fourth thing, and none of the
three counts them.

## Before and after a deploy

```bash
npm run build && npm run test:seo      # the built site (also in CI, and for three dates around dated guidance)
npm run smoke                          # the public site, read-only, about 200 GET requests
npm run smoke -- https://deploy-preview-123--pq-website.netlify.app
```

`smoke` checks what a build can't: the headers and format each request really gets, in both request
orders, unknown routes, and whether dated guidance needs a deploy.

## Google Search Console

The report is **Performance, Generative AI**
([help page](https://support.google.com/webmasters/answer/16984139)). It covers AI Overviews and AI
Mode in Search, not the Gemini app. It has impressions, clicks and click-through rate (CTR), by page,
country, date and device. It has no position, and it shows only once there are enough impressions.

The same numbers through the
[Search Analytics API](https://developers.google.com/webmaster-tools/v1/searchanalytics/query), with
`scope` set to `generativeAi` (leave it out for all of Search):

```json
{
  "startDate": "2027-01-01",
  "endDate": "2027-01-28",
  "dimensions": ["page"],
  "type": "web",
  "scope": "generativeAi",
  "rowLimit": 1000
}
```

- Data starts on 18 May 2026. The API returns the top rows, not every row.
- Compare the same weekdays over equal periods, and record the dates with the numbers.
- Group by path: `/es/` and `/zh/` apart from English, and `/for-you/`, `/plan/`, `/faq/` and `/briefs/`
  each on its own.
- A change after a deploy is not proof the deploy caused it. News on the subject moves these numbers more.

It needs an account with access to the property. No script here holds credentials.

## Matomo (site 45)

**Fetches for a user.** `netlify/edge-functions/matomo-ai-tracker.ts` records requests from assistants
that fetch a page because someone asked (the list is `AI_USER_AGENTS` in `netlify/lib/matomo-ai.ts`).
It runs only when `MATOMO_AI_TRACKER_ENABLED` is `true` in Netlify. The numbers are in **AI Assistants**
([Matomo's guide](https://matomo.org/faq/reports/ai-chatbots-overview-report/)). They are requests: they
make no visit and no visitor, and one answer can take several. Training and indexing crawlers are not in
the list, and must stay out of it. If you need them, count them from Netlify's logs, in a table of their own.

**Visits from an assistant.** In **Acquisition**, look at the referring websites, and filter for the
assistants' own domains, such as `chatgpt.com`, `perplexity.ai`, `claude.ai`, `gemini.google.com` and
`copilot.microsoft.com`. Write down the list you used, so the next report counts the same thing. Visits
with no referrer show as direct entries: do not guess how many came from an assistant.

## Are the answers right?

Once a month, and after a change of plan (a fork moved, a date set):

1. `npm run ai:questions > sheet.md` writes a scoring sheet. The questions are in
   `scripts/ai-questions.json`; the expected facts are read from the site's feeds, so they are the day's.
2. Ask each assistant each question, word for word, in a new conversation with web search on and
   nothing about this site in it. Record the assistant, its version if it shows one, and the date.
3. Score the facts: **2** all right, **1** right but incomplete or out of date in part, **0** anything on
   the "wrong if" list. A date nobody has confirmed, given as confirmed, is a 0.
4. Score the citation: **2** the page or section listed, or the primary source, and it says what it is
   cited for; **1** this site, but a page that doesn't show the fact; **0** none, or another site's summary.
5. For a wrong fact, find where it came from. If a page of ours says it, fix the page. If it is an old page
   of someone else's, note it.

Answers change from one run to the next. Ask each question three times, report every score, and compare
sheets only when the questions are the same. A handful of answers shows errors; it does not measure a
share of citations.

## A report

State the period, the source of each number and what is missing. If a report has no data, write "no data",
not zero.
