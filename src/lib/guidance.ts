// /api/guidance.json: what /for-you/ tells each kind of reader, from the same entries (personas.json), with
// where a dated entry stands at build time. The client releases, dates and steps are the entries' own;
// this file adds none.
import { getCollection } from 'astro:content';
import { GROUPS, URGENCY } from './reader-groups';
import { ordered, BUILD_NOW, BUILD_TODAY } from './pqai';
import { timeState } from './event-time';
import { precisionOf } from './when';
import { sourceOf } from './plan-status';
import { SITE } from './seo';

const DAY = 86_400_000;
const nextDay = (iso: string) => new Date(Date.parse(`${iso}T00:00:00Z`) + DAY).toISOString().slice(0, 10);
const abs = (h: string) => (/^https?:/.test(h) ? h : `${SITE}${h}`);

export async function guidance() {
  // As the page shows them today: `ordered` has already put an ended entry's `after` text in its place.
  const shown = await ordered('personas');
  const written = new Map((await getCollection('personas')).map((p) => [p.id, p.data]));
  const dates = await ordered('dates');

  const deadlineOf = (id: string) => {
    const ref = written.get(id)?.deadline;
    if (!ref) return null;
    const d = dates.find((x) => x.id === ref);
    if (!d) throw new Error(`personas.json: "${id}" names an unknown date, ${ref}`);
    return { date_id: d.id, when: d.data.when, ...(d.data.start ? { start: d.data.start } : {}), precision: precisionOf(d.data), status: timeState(d.data, BUILD_NOW) };
  };

  const roles = await Promise.all(shown.map(async (p) => {
    const d = p.data;
    const until = written.get(p.id)?.until;
    const dated = until ? { phase: until >= BUILD_TODAY ? 'before' : 'after', until, changes_on: nextDay(until), then: written.get(p.id)?.after ? 'replaced' : 'removed' } : null;
    return {
      id: p.id,
      url: `${SITE}/for-you/#${p.id}`,
      group: d.group,
      name: d.name,
      eligibility: d.who,
      urgency: { id: d.urgency, label: URGENCY[d.urgency].label, note: URGENCY[d.urgency].note },
      dated,
      deadline: deadlineOf(p.id),
      actions: d.actions.map((a) => (typeof a === 'string' ? { text: a } : { text: a.lead, points: a.points })),
      changes: d.changes,
      ...(d.check ? { check: { title: d.check.title, text: d.check.text, link: { label: d.check.link.label, url: abs(d.check.link.href) } } } : {}),
      links: d.links.map((l) => ({ label: l.label, url: abs(l.href) })),
      sources: await Promise.all(d.briefs.map(sourceOf)),
    };
  }));
  return {
    groups: GROUPS.map((g) => ({ id: g.id, title: g.title, desc: g.desc, url: `${SITE}/for-you/#h-${g.id}`, roles: roles.filter((r) => r.group === g.id).map((r) => r.id) })),
    roles,
    /** Entries whose last day has passed and that have nothing to say after it. */
    ended: [...written].filter(([id]) => !shown.some((p) => p.id === id)).map(([id, d]) => ({ id, until: d.until })),
  };
}
