// Acts on an issue release.ts made, so it can be reviewed and sent without a listmonk login. Run by
// .github/workflows/newsletter.yml, with the campaign number from the run that made the issue: the
// number is the confirmation that the issue acted on is the one that was reviewed.
//
//   node scripts/newsletter/draft.ts send|stop|delete <campaign id>
//
//   send    a draft: send it to the list now
//   stop    a scheduled issue (NEWSLETTER_AUTO_SEND): back to a draft, so it doesn't go out; then
//           send or delete it
//   delete  a draft or a scheduled issue; the next run makes a new one
//
// It acts only on a campaign tagged pqai-updates on NEWSLETTER_LIST_ID, and refuses anything else.
// Settings: LISTMONK_URL, LISTMONK_API_USER, LISTMONK_API_TOKEN, NEWSLETTER_LIST_ID (as release.ts).
import { appendFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { Listmonk, TAG, type Campaign } from './listmonk.ts';

export type Action = 'send' | 'stop' | 'delete';

/** The status each action starts from. */
const FROM: Record<Action, Campaign['status'][]> = { send: ['draft'], stop: ['scheduled'], delete: ['draft', 'scheduled'] };
type Client = Pick<Listmonk, 'campaign' | 'status' | 'deleteCampaign'>;

/** Checks the campaign is one of this list's issues in a state the action applies to, then acts.
 *  Returns what was done; throws when the campaign is not one to act on. */
export async function handleDraft(lm: Client, action: Action, id: number, listId: number): Promise<string> {
  let c: Campaign;
  try {
    c = await lm.campaign(id);
  } catch (err) {
    throw new Error(`campaign ${id} not found: ${(err as Error).message}`);
  }
  if (!c.tags?.includes(TAG)) throw new Error(`campaign ${id} ("${c.name}") is not an update email (no ${TAG} tag)`);
  if (!c.lists?.some((l) => l.id === listId)) throw new Error(`campaign ${id} ("${c.name}") is not for list ${listId}`);
  if (!FROM[action].includes(c.status)) throw new Error(`campaign ${id} ("${c.name}") is ${c.status}: "${action}" needs ${FROM[action].map((s) => `a ${s === 'draft' ? 'draft' : 'scheduled issue'}`).join(' or ')}`);
  const name = `"${c.subject ?? c.name}" (campaign ${id})`;
  if (action === 'send') {
    await lm.status(id, 'running');
    return `${name} is sending now`;
  }
  if (action === 'stop') {
    await lm.status(id, 'draft');
    return `${name} is stopped and back to a draft: send it or delete it`;
  }
  await lm.deleteCampaign(id);
  return `${name} is deleted; the next run makes a new issue`;
}

async function main() {
  const [action, rawId] = process.argv.slice(2);
  if (action !== 'send' && action !== 'stop' && action !== 'delete') throw new Error('usage: draft.ts send|stop|delete <campaign id>');
  const id = Number(rawId?.trim());
  if (!Number.isInteger(id) || id <= 0) throw new Error(`a campaign number is needed (got "${rawId ?? ''}"): it is in the summary of the run that made the issue`);
  const { LISTMONK_API_USER: user, LISTMONK_API_TOKEN: token, NEWSLETTER_LIST_ID: list } = process.env;
  if (!user?.trim() || !token?.trim()) throw new Error('LISTMONK_API_USER and LISTMONK_API_TOKEN are needed');
  const listId = Number(list);
  if (!Number.isInteger(listId) || listId <= 0) throw new Error('NEWSLETTER_LIST_ID is not set');
  const lm = new Listmonk(process.env.LISTMONK_URL || 'https://listmonk.ethereum.org', user.trim(), token.trim());
  const done = await handleDraft(lm, action, id, listId);
  console.log(`[newsletter] ${done}`);
  if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, `**${done}**\n`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch(async (err) => {
    console.error(`[newsletter] ${(err as Error).message}`);
    if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, `**Failed:** ${(err as Error).message}\n`);
    process.exit(1);
  });
}
