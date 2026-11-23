import { defineCollection, z } from 'astro:content';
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
const claimId = z.enum(['live', 'decision', 'proposal', 'prototype', 'session', 'position', 'target', 'checkpoint', 'declined', 'reference']);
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
    next: z.string(),
    caveat: z.string(),
    /** The explainer on /learn/ that shows how this works, if there is one. */
    learn: z.string().optional(),
  }),
});

/** The record: dated entries from 7 September 2026. */
const chronology = defineCollection({
  loader: file(`${PQAI}/chronology.json`),
  schema: z.object({
    order: z.number(),
    date: isoDate,
    label: z.string(),
    claim: claimId,
    title: z.string(),
    text: z.string(),
    refs: z.array(z.string()),
    future: z.boolean().optional().default(false),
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
    gates: z.array(z.string()),
    fork: z
      .object({ open: z.array(z.string()), dead: z.string(), dead_when: z.string(), ref: z.string() })
      .optional(),
  }),
});

/** The nine gates. Edges are computed from `deps`. */
const gates = defineCollection({
  loader: file(`${PQAI}/gates.json`),
  schema: z.object({
    n: z.number().int(),
    track: z.enum(['consensus', 'accounts', 'data', 'shared']),
    title: z.string(),
    show: z.string(),
    deps: z.array(z.string()),
    refs: z.array(z.string()),
  }),
});

/** The two outcomes the gates lead to. */
const ends = defineCollection({
  loader: file(`${PQAI}/ends.json`),
  schema: z.object({ title: z.string(), text: z.string(), deps: z.array(z.string()) }),
});

/** "For you" page: what the transition means for each kind of reader. `briefs` must be brief ids. */
const personas = defineCollection({
  loader: file(`${PQAI}/personas.json`),
  schema: z.object({
    order: z.number(),
    group: z.enum(['use', 'build', 'run', 'keys', 'study', 'follow']),
    name: z.string(),
    who: z.string(),
    changes: z.string(),
    actions: z.array(z.string()).min(1),
    /** "How it works": explainers on /learn/ that matter for this reader. */
    learn: z.array(z.object({ label: z.string(), href: z.string() })).optional().default([]),
    links: z.array(z.object({ label: z.string(), href: z.string() })),
    briefs: z.array(z.string()),
  }),
});

/** Attributed positions in the open debate. `when` is a day in 2026, e.g. "9 Nov". */
const positions = defineCollection({
  loader: file(`${PQAI}/positions.json`),
  schema: z.object({ order: z.number(), who: z.string(), when: z.string(), head: z.string(), text: z.string(), ref: z.string() }),
});

/** What was rechecked at the last research check. */
const log = defineCollection({
  loader: file(`${PQAI}/log.json`),
  schema: z.object({
    order: z.number(),
    what: z.string(),
    result: z.string(),
    state: z.enum(['confirmed', 'new', 'unverified', 'blocked']),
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
    links: z.array(z.object({ label: z.string(), url: z.string().url() })),
  }),
});

/** The fork sequence (the existing roadmap table). */
const forks = defineCollection({
  loader: file(`${PQAI}/forks.json`),
  schema: z.object({ order: z.number(), fork: z.string(), milestone: z.string(), layer: z.string() }),
});

/** Events and calls. */
const events = defineCollection({
  loader: file(`${PQAI}/events.json`),
  schema: z.object({
    order: z.number(),
    when: z.string(),
    state: z.string(),
    title: z.string(),
    text: z.string(),
    url: z.string().url(),
    ref: z.string(),
  }),
});

/** The dates we know. December 2029 is the only target. */
const dates = defineCollection({
  loader: file(`${PQAI}/dates.json`),
  schema: z.object({
    order: z.number(),
    when: z.string(),
    state: z.enum(['Done', 'Scheduled', 'Target']),
    claim: claimId,
    text: z.string(),
    ref: z.string(),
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
    iso: z.enum(['frames', 'leanvm', 'protocol', 'tree']).optional(),
  }),
});

/** Homepage "Why now". */
const why = defineCollection({
  loader: file(`${PQAI}/why.json`),
  schema: z.object({ order: z.number(), text: z.string() }),
});

/** Homepage "What is already moving". Each link opens a brief; the mark is the first brief's claim. */
const moving = defineCollection({
  loader: file(`${PQAI}/moving.json`),
  schema: z.object({
    order: z.number(),
    status: z.string(),
    links: z.array(z.object({ label: z.string(), ref: z.string() })).min(1),
  }),
});

/** Homepage "Go deeper": one row per nav destination. `{count}` is replaced with the number of briefs. */
const pages = defineCollection({
  loader: file(`${PQAI}/pages.json`),
  schema: z.object({ order: z.number(), label: z.string(), href: z.string(), text: z.string() }),
});

/** The December 2029 target block. */
const target = defineCollection({
  loader: file(`${PQAI}/target.json`),
  schema: z.object({ order: z.number(), term: z.string(), text: z.string() }),
});

/** "What would settle parts of it", linked to gates. */
const settle = defineCollection({
  loader: file(`${PQAI}/settle.json`),
  schema: z.object({ order: z.number(), gate: z.string(), text: z.string() }),
});

/** Hero timeline legend. */
const timeline = defineCollection({
  loader: file(`${PQAI}/timeline.json`),
  schema: z.object({
    order: z.number(),
    /** `key` dates are drawn on the enlarged Sep to Nov 2026 strip under the line. */
    kind: z.enum(['record', 'key', 'today', 'checkpoint', 'note', 'target']),
    /** Position on the line. Only dates already in the content appear here. */
    date: isoDate,
    claim: claimId.optional(),
    /** Label drawn on the line. */
    label: z.string(),
    /** Legend entry, shown under 760px. */
    when: z.string().optional(),
    text: z.string().optional(),
    /** For `key` dates: label above or below the enlarged strip, so close dates don't collide. */
    row: z.enum(['above', 'below']).optional(),
    /** Filled at build time with the first dated event still ahead (events.json); the rest is a placeholder. */
    next: z.boolean().optional(),
  }),
});

/** New PQAI FAQ entries. The fourteen existing answers stay in src/data/faq.ts, unchanged. */
const faq = defineCollection({
  loader: file(`${PQAI}/faq.json`),
  schema: z.object({ order: z.number(), question: z.string(), answer: z.string() }),
});

export const collections = {
  blog, explainers,
  research, claims, layers, resources, chronology, map, gates, ends, positions, log, routes, forks, events, dates,
  locks, threats, tldr, pages, target, settle, timeline, faq, headers, why, moving, personas,
};
