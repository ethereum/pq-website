import { defineCollection, z } from 'astro:content';
import { FAQ_GROUP_IDS } from './config/faq-groups';
import { file, glob } from 'astro/loaders';

const blog = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/blog' }),
  schema: z.object({
    title: z.string(),
    date: z.string(),
    excerpt: z.string(),
    tags: z.array(z.string()),
    draft: z.boolean().optional().default(false),
  }),
});

// ---------------------------------------------------------------------------
// Mission PQAI content. Each collection is one JSON file in src/content/pqai/.
// Edit the data there; components only lay it out.
// ---------------------------------------------------------------------------

const PQAI = './src/content/pqai';
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD');
const claimId = z.enum(['live', 'decision', 'proposal', 'prototype', 'specified', 'session', 'position', 'target', 'checkpoint', 'declined', 'reference']);
const laneId = z.enum(['accounts', 'consensus', 'data', 'security', 'governance']);
const optionalUrl = z.union([z.string().url(), z.literal('')]);

/** Explainers (/learn/): MDX, one file per topic. Prose is the author's; figures are components.
 *  `announce` lists keywords that match a PQAI post on the EF blog to show as "Related announcement". */
const explainers = defineCollection({
  loader: glob({ pattern: '*.mdx', base: './src/content/explainers' }),
  schema: z.object({
    order: z.number(),
    title: z.string(),
    /** Short name for the index and nav. */
    short: z.string(),
    statement: z.string(),
    need: z.string(),
    learn: z.string(),
    /** Minutes, shown on the index. */
    minutes: z.number().int(),
    /** Isometric header figure (src/components/explainer/iso/). */
    figure: z.enum(['frames', 'leanvm', 'protocol', 'tree', 'gates']),
    status: z.string().default('Draft, under review'),
    author: z.string().optional(),
    date: isoDate,
    noindex: z.boolean().default(true),
    briefs: z.array(z.string()).default([]),
    announce: z.array(z.string()).default([]),
    caveat: z.string().optional(),
  }),
});

/** The date the PQAI research was last checked. Stays put until someone rechecks. */
const research = defineCollection({
  loader: file(`${PQAI}/research.json`),
  schema: z.object({ checked: isoDate }),
});

/** Claim types: the marks that say what kind of claim an entry is. */
const claims = defineCollection({
  loader: file(`${PQAI}/claims.json`),
  schema: z.object({ order: z.number(), label: z.string(), desc: z.string() }),
});

/** Lanes of work, used by the lane map and the index filters. */
const layers = defineCollection({
  loader: file(`${PQAI}/layers.json`),
  schema: z.object({ order: z.number(), name: z.string(), lock: z.string() }),
});

/** The resource briefs. */
const resources = defineCollection({
  loader: file(`${PQAI}/resources.json`),
  schema: z.object({
    kind: z.string(),
    layer: laneId,
    title: z.string(),
    short: z.string(),
    summary: z.string(),
    detail: z.string(),
    status: z.string(),
    /** The document's own status (Draft, Final...), separate from any fork decision. */
    document: z.string(),
    claim: claimId,
    date: isoDate,
    author: z.string(),
    url: z.string().url(),
    discussion: optionalUrl,
    evidence: optionalUrl,
    /** A tool readers can use on this brief's subject, listed after its other links. */
    tool: z.object({ label: z.string(), href: z.string().url() }).optional(),
    next: z.string(),
    caveat: z.string(),
    /** A correction or change made after the source was published, shown as its own section in the brief. */
    update: z.string().optional(),
    /** The explainer on /learn/ that shows how this works, if there is one. */
    learn: z.string().optional(),
    /** A badge for a brief that no longer describes live work: replaced by another proposal, no
     *  longer pursued, or taken out of the fork it was in. `flagLink` points to what replaced it. */
    flag: z.enum(['Superseded', 'Obsolete', 'Removed from fork']).optional(),
    flagLink: z.object({ label: z.string(), href: z.string() }).optional(),
  }),
});

/** The record: dated entries from 7 September 2026. Past entries only: /updates/ is what has happened
 *  and when. Something scheduled goes in dates.json or events.json, and gets an entry here once it has
 *  taken place. */
const chronology = defineCollection({
  loader: file(`${PQAI}/chronology.json`),
  schema: z.object({
    order: z.number(),
    date: isoDate,
    label: z.string(),
    claim: claimId,
    /** Which of the feed's filters on /updates/ the entry is under. */
    category: z.enum(['research', 'announcements', 'ecosystem']),
    title: z.string(),
    /** Short label: the entry is drawn and labeled on the homepage timeline. Others are unlabeled ticks. */
    key: z.string().optional(),
    text: z.string(),
    refs: z.array(z.string()),
    /** PQ-CL and PQTS calls in this entry: the call's Forkcast page and its agenda thread. */
    calls: z.array(z.object({ label: z.string(), forkcast: z.string().url(), agenda: z.string().url() })).optional().default([]),
    future: z.boolean().optional().default(false),
    /** Shown in place of the claim type's label, keeping its mark (PQAI #1: "EF research recommendation"). */
    tag: z.string().optional(),
    /** When a scheduled item starts: an ISO timestamp with a time zone, or a bare date (day-level, for
     *  approximate dates too). Once it passes, the item shows "Held" with its outcome, or "Time passed;
     *  outcome not yet confirmed" (src/lib/event-time.ts). */
    start: z.string().regex(/^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}(:\d{2})?(Z|[+-]\d{2}:\d{2}))?$/).optional(),
    /** What the item produced (agenda, notes or recording), once it has taken place. */
    outcome: z.object({ label: z.string(), url: z.string().url() }).optional(),
  }),
});

/** Lane map: where each lane's work stands. */
const map = defineCollection({
  loader: file(`${PQAI}/map.json`),
  schema: z.object({
    order: z.number(),
    lane: laneId,
    from: z.string(),
    to: z.string(),
    /** Where the lane's specification lives, shown beside Now and Aim. */
    spec: z.array(z.string()).optional().default([]),
    /** Link to the explainer for this lane's main piece. */
    learn: z.object({ label: z.string(), href: z.string() }).optional(),
    live: z.array(z.string()),
    scope: z.array(z.string()),
    draft: z.array(z.string()),
    proto: z.array(z.string()),
    declined: z.array(z.string()),
  }),
});

const personaActions = z.array(z.union([z.string(), z.object({ lead: z.string(), points: z.array(z.string()).min(1) })])).min(1);
/** "What to do" page (/for-you/): what the transition means for each kind of reader. `briefs` must be brief ids.
 *  A link in `actions` or `changes` is written as in Markdown: [label](url). */
const personas = defineCollection({
  loader: file(`${PQAI}/personas.json`),
  schema: z.object({
    order: z.number(),
    /** For guidance tied to a date: the last day it shows (UTC). Builds after that show `after` in its place, or leave
     *  it out if there is none (`ordered` in src/lib/pqai.ts). A new date needs a deploy the day after it:
     *  see docs/dated-guidance.md. */
    until: isoDate.optional(),
    /** The entry in dates.json this guidance is about: /api/guidance.json gives its time as the deadline. */
    deadline: z.string().optional(),
    /** What the entry says after `until`: it keeps its id, so links to it still land on it. */
    after: z.object({ name: z.string(), changes: z.string(), actions: personaActions }).optional(),
    group: z.enum(['use', 'build', 'run', 'keys', 'study', 'follow']),
    /** How soon this reader has work to do. Act now: work you can start today. Prepare: plan before a
     *  fork is scheduled. Watch: nothing to do yet. A judgment for the PQ team to confirm. */
    urgency: z.enum(['act', 'prepare', 'watch']),
    name: z.string(),
    who: z.string(),
    changes: z.string(),
    /** A point is a sentence or two. One that needs more is a `lead` (shown in bold) with its `points` nested under it. */
    actions: personaActions,
    /** In the "What to do now" box, under a line after the points: a tool this reader can use today, as a title, a sentence and one link. */
    check: z.object({ title: z.string(), text: z.string(), link: z.object({ label: z.string(), href: z.string() }) }).optional(),
    /** "How it works": explainers on /learn/ that matter for this reader. */
    learn: z.array(z.object({ label: z.string(), href: z.string() })).optional().default([]),
    links: z.array(z.object({ label: z.string(), href: z.string() })),
    briefs: z.array(z.string()),
  }),
});

/** Attributed positions in the open debate. `when` is a day, e.g. "9 Nov": in 2026 unless it carries
 *  its year ("5 Jan 2027"). /plan/ shows them a month to a tab (src/components/pqai/Positions.astro). */
const positions = defineCollection({
  loader: file(`${PQAI}/positions.json`),
  /** `also`: further briefs the view relies on, shown as chips after the source. */
  schema: z.object({ order: z.number(), who: z.string(), when: z.string(), head: z.string(), text: z.string(), ref: z.string(), also: z.array(z.string()).default([]) }),
});

/** What was rechecked at the last research check. */
const log = defineCollection({
  loader: file(`${PQAI}/log.json`),
  schema: z.object({
    order: z.number(),
    /** The claim, in a few words. */
    what: z.string(),
    /** Where it comes from. */
    source: z.string(),
    /** When it was last checked against that source. */
    checked: isoDate,
    state: z.enum(['confirmed', 'new', 'unverified']),
    /** One short phrase, only where it adds something (an unverified claim says so here). */
    note: z.string().optional(),
    url: z.string().url(),
  }),
});

/** Ways to get involved. */
const routes = defineCollection({
  loader: file(`${PQAI}/routes.json`),
  schema: z.object({
    order: z.number(),
    title: z.string(),
    text: z.string(),
    /** The matching role on /for-you/, linked as "What it means for you". */
    role: z.string().optional(),
    links: z.array(z.object({ label: z.string(), url: z.string().url() })),
  }),
});

/** The fork sequence (the existing roadmap table). */
const forks = defineCollection({
  loader: file(`${PQAI}/forks.json`),
  /** `mainnet`: the confirmed Mainnet activation date, or null while it is open. Never a target. */
  schema: z.object({ order: z.number(), fork: z.string(), milestone: z.string(), layer: z.string(), mainnet: isoDate.nullable() }),
});

/** Events and calls. */
const events = defineCollection({
  loader: file(`${PQAI}/events.json`),
  schema: z.object({
    order: z.number(),
    when: z.string(),
    state: z.string(),
    title: z.string(),
    /** Short label for the homepage timeline, where a dated event appears under "Ahead" until it passes. */
    short: z.string().optional(),
    text: z.string(),
    url: z.string().url(),
    /** The call's page on Forkcast, where there is one. The title links there; `url` (the agenda)
     *  becomes a chip. */
    forkcast: z.string().url().optional(),
    ref: z.string(),
    /** When a scheduled item starts: an ISO timestamp with a time zone, or a bare date (day-level, for
     *  approximate dates too). Once it passes, the item shows "Held" with its outcome, or "Time passed;
     *  outcome not yet confirmed" (src/lib/event-time.ts). */
    start: z.string().regex(/^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}(:\d{2})?(Z|[+-]\d{2}:\d{2}))?$/).optional(),
    /** What the item produced (agenda, notes or recording), once it has taken place. */
    outcome: z.object({ label: z.string(), url: z.string().url() }).optional(),
  }),
});

/** The dates we know. H1 2027 is the target; the homepage timeline ends on it. */
const dates = defineCollection({
  loader: file(`${PQAI}/dates.json`),
  schema: z.object({
    order: z.number(),
    when: z.string(),
    state: z.enum(['Done', 'Scheduled', 'Target', 'Deadline']),
    claim: claimId,
    text: z.string(),
    /** Short label for the homepage timeline (the target and the deadline). */
    key: z.string().optional(),
    /** A milestone on the homepage timeline, which shows milestones only (no calls, no client
     *  deadlines): the date it sits at, the date and label it shows, and its mark. */
    hero: z.object({ date: isoDate, when: z.string(), label: z.string(), claim: claimId.optional() }).optional(),
    ref: z.string(),
    /** The entry in events.json that this is, where its text does not open with the call's name
     *  and number: the calendar then shows it once (src/lib/same-event.ts). */
    event: z.string().optional(),
    /** When a scheduled item starts: an ISO timestamp with a time zone, or a bare date (day-level, for
     *  approximate dates too). Once it passes, the item shows "Held" with its outcome, or "Time passed;
     *  outcome not yet confirmed" (src/lib/event-time.ts). */
    start: z.string().regex(/^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}(:\d{2})?(Z|[+-]\d{2}:\d{2}))?$/).optional(),
    /** What the item produced (agenda, notes or recording), once it has taken place. */
    outcome: z.object({ label: z.string(), url: z.string().url() }).optional(),
  }),
});

// ---- Page copy that repeats as lists ----

/** "Four things have to change": one row per primitive. */
const locks = defineCollection({
  loader: file(`${PQAI}/locks.json`),
  schema: z.object({
    order: z.number(),
    name: z.string(),
    lane: z.string(),
    illustration: z.enum(['key', 'merge', 'grid', 'proof', 'wave', 'spark', 'swap']),
    guards: z.string(),
    risk: z.string(),
    replacement: z.string(),
    refs: z.array(z.string()),
  }),
});

/** The three cards under the Overview on /transition/. */
const threats = defineCollection({
  loader: file(`${PQAI}/threats.json`),
  schema: z.object({
    order: z.number(),
    illustration: z.enum(['key', 'merge', 'grid', 'proof', 'wave', 'spark', 'swap']),
    title: z.string(),
    text: z.string(),
  }),
});

/** Homepage TL;DR. */
const tldr = defineCollection({
  loader: file(`${PQAI}/tldr.json`),
  schema: z.object({
    order: z.number(),
    heading: z.string(),
    statement: z.string(),
    text: z.string(),
    linkLabel: z.string(),
    href: z.string(),
    /** The source brief for the statement, shown as a chip. */
    ref: z.string().optional(),
  }),
});

/** Page headers: label, title, one-sentence statement and a line drawing. Keyed by page. */
const headers = defineCollection({
  loader: file(`${PQAI}/headers.json`),
  schema: z.object({
    label: z.string(),
    title: z.string(),
    statement: z.string(),
    illustration: z.enum(['key', 'merge', 'grid', 'proof']),
    /** An isometric figure that replaces the line drawing (src/components/explainer/iso/). */
    iso: z.enum(['frames', 'leanvm', 'protocol', 'tree', 'groups', 'hdr-roadmap', 'hdr-learn', 'hdr-updates', 'hdr-events', 'hdr-videos', 'hdr-library', 'hdr-faq']).optional(),
  }),
});

/** Homepage "Why now": three reasons, each a statement and one short paragraph. */
const why = defineCollection({
  loader: file(`${PQAI}/why.json`),
  schema: z.object({ order: z.number(), title: z.string(), text: z.string() }),
});

/** The target block on /plan/: the H1 2027 target. Each
 *  fact carries its source briefs. */
const target = defineCollection({
  loader: file(`${PQAI}/target.json`),
  schema: z.object({ order: z.number(), term: z.string(), text: z.string(), refs: z.array(z.string()).default([]) }),
});

/** New PQAI FAQ entries. The fourteen existing answers stay in src/data/faq.ts, unchanged. */
const faq = defineCollection({
  loader: file(`${PQAI}/faq.json`),
  /** `refs`: source briefs shown as chips under the answer. */
  /** `was`: the question as first worded; its link (#q-…) is still made from this, so old links keep working. */
  /** `aliases`: other questions this entry was published under; a link made from one opens this answer. */
  /** `group`: where the entry sits on the page (src/config/faq-groups.ts); an unknown group fails the build. */
  schema: z.object({ order: z.number(), group: z.enum(FAQ_GROUP_IDS).optional(), question: z.string(), was: z.string().optional(), aliases: z.array(z.string()).default([]), answer: z.string(), refs: z.array(z.string()).default([]) }),
});

/** The glossary (/glossary/): one entry per term, in reading order. `refs` must be brief ids; `see`
 *  is the page on this site that says more. */
const glossary = defineCollection({
  loader: file(`${PQAI}/glossary.json`),
  schema: z.object({
    order: z.number(),
    term: z.string(),
    text: z.string(),
    see: z.object({ label: z.string(), href: z.string() }).optional(),
    refs: z.array(z.string()).default([]),
  }),
});

export const collections = {
  blog, explainers,
  research, claims, layers, resources, chronology, map, positions, log, routes, forks, events, dates,
  locks, threats, tldr, target, faq, headers, why, personas, glossary,
};
