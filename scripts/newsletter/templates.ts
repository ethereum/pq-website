// Keeps our two listmonk templates the same as the repository's, so a design change ships with a
// merge and needs no one with a listmonk login:
//   - the issue template (campaign-template.html), id NEWSLETTER_TEMPLATE_ID;
//   - the confirmation email (confirm-template.html), a transactional template found by its name,
//     made if it is missing. Its id goes in Netlify as NEWSLETTER_CONFIRM_TEMPLATE_ID, which switches
//     sign-up from listmonk's confirmation email to ours (netlify/lib/subscribe.ts).
// It only ever writes these two templates. It needs the API user to have templates:manage; without
// it, it reports what differs and changes nothing (the run still passes).
//
//   node scripts/newsletter/templates.ts [--dry-run]
//
// Environment: LISTMONK_URL, LISTMONK_API_USER, LISTMONK_API_TOKEN, NEWSLETTER_TEMPLATE_ID. Run by
// the "Update email" workflow before each build, and on its own with "sync templates".
import { readFileSync, appendFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Listmonk } from './listmonk.ts';

export const CONFIRM = { name: 'pq.ethereum.org confirmation', subject: 'Confirm your subscription to the weekly update' };

export type Template = { id: number; name: string; type: string; subject?: string; body?: string };
export type Wanted = { name: string; type: 'campaign' | 'tx'; subject: string; body: string };
export type Step = { do: 'keep' | 'update' | 'create'; id?: number; want: Wanted };

/** What to do for one template: `have` is listmonk's copy (undefined when there is none). Only the
 *  body and, for a transactional template, the subject are compared; the name is kept as it is. */
export function plan(have: Template | undefined, want: Wanted): Step {
  if (!have) return { do: 'create', want };
  const same = (have.body ?? '').trim() === want.body.trim() && (want.type !== 'tx' || (have.subject ?? '') === want.subject);
  return { do: same ? 'keep' : 'update', id: have.id, want: { ...want, name: have.name } };
}

/** listmonk refused for lack of a permission. */
const denied = (e: unknown) => /HTTP 403/.test(String(e));

async function main() {
  const dry = process.argv.includes('--dry-run');
  const env = process.env;
  const need = (k: string) => {
    const v = env[k]?.trim();
    if (!v) throw new Error(`${k} is not set`);
    return v;
  };
  const lm = new Listmonk(env.LISTMONK_URL?.trim() || 'https://listmonk.ethereum.org', need('LISTMONK_API_USER'), need('LISTMONK_API_TOKEN'));
  const campaignId = Number(need('NEWSLETTER_TEMPLATE_ID'));
  const file = (name: string) => readFileSync(fileURLToPath(new URL(name, import.meta.url)), 'utf8');
  const lines: string[] = [];
  const say = (s: string) => {
    console.log(`[templates] ${s}`);
    lines.push(`- ${s}`);
  };

  const all = await lm.request<Template[]>('GET', '/api/templates?no_body=false');
  const steps: Step[] = [
    plan(all.find((t) => t.id === campaignId), { name: 'pq.ethereum.org update', type: 'campaign', subject: '', body: file('campaign-template.html') }),
    plan(all.find((t) => t.type === 'tx' && t.name === CONFIRM.name), { ...CONFIRM, type: 'tx', body: file('confirm-template.html') }),
  ];
  // The issue template must exist already: its id is a setting, not something to make here.
  if (steps[0].do === 'create') throw new Error(`template ${campaignId} (NEWSLETTER_TEMPLATE_ID) is not in listmonk`);

  let blocked = false;
  for (const s of steps) {
    const what = s.want.type === 'tx' ? 'confirmation email' : 'issue template';
    if (s.do === 'keep') {
      say(`${what} (id ${s.id}) is up to date`);
      continue;
    }
    if (dry || blocked) {
      say(`${what}${s.id ? ` (id ${s.id})` : ''} differs from the repository: not changed (${dry ? 'dry run' : 'no permission'})`);
      continue;
    }
    try {
      const out = s.do === 'create'
        ? await lm.request<Template>('POST', '/api/templates', s.want)
        : await lm.request<Template>('PUT', `/api/templates/${s.id}`, s.want);
      say(`${what} ${s.do === 'create' ? 'made' : 'updated'} (id ${out?.id ?? s.id})`);
    } catch (e) {
      if (!denied(e)) throw e;
      blocked = true;
      say(`${what}${s.id ? ` (id ${s.id})` : ''} differs from the repository, but the API user can't change templates (it needs templates:manage): not changed`);
    }
  }
  const confirm = (await lm.request<Template[]>('GET', '/api/templates?no_body=true')).find((t) => t.type === 'tx' && t.name === CONFIRM.name);
  if (confirm) say(`for our confirmation email, set NEWSLETTER_CONFIRM_TEMPLATE_ID=${confirm.id} in Netlify (and give the sign-up API user tx:send)`);
  if (env.GITHUB_STEP_SUMMARY) appendFileSync(env.GITHUB_STEP_SUMMARY, `### Templates\n\n${lines.join('\n')}\n\n`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main().catch((e) => {
    console.error(`[templates] ${e instanceof Error ? e.message : e}`);
    process.exit(1);
  });
}
