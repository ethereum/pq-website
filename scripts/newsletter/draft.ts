// Sends or deletes the issue waiting as a draft (made by release.ts), so it can be reviewed and sent
// without a listmonk login. Run by .github/workflows/newsletter.yml ("send the draft" or "delete the
// draft"), with the campaign number from the run that made it: the number is the confirmation that
// the draft sent is the one that was reviewed.
//
//   node scripts/newsletter/draft.ts send|delete <campaign id>
//
// It acts only on a draft tagged pqai-updates on NEWSLETTER_LIST_ID, and refuses anything else.
// Settings: LISTMONK_URL, LISTMONK_API_USER, LISTMONK_API_TOKEN, NEWSLETTER_LIST_ID (as release.ts).
import { appendFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { Listmonk, TAG, type Campaign } from './listmonk.ts';

export type Action = 'send' | 'delete';
type Client = Pick<Listmonk, 'campaign' | 'status' | 'deleteCampaign'>;

/** Checks the campaign is this list's waiting issue, then sends or deletes it. Returns what was done;
 *  throws when the campaign is not one to act on. */
export async function handleDraft(lm: Client, action: Action, id: number, listId: number): Promise<string> {
  let c: Campaign;
  try {
    c = await lm.campaign(id);
  } catch (err) {
    throw new Error(`campaign ${id} not found: ${(err as Error).message}`);
  }
  if (!c.tags?.includes(TAG)) throw new Error(`campaign ${id} ("${c.name}") is not an update email (no ${TAG} tag)`);
  if (!c.lists?.some((l) => l.id === listId)) throw new Error(`campaign ${id} ("${c.name}") is not for list ${listId}`);
  if (c.status !== 'draft') throw new Error(`campaign ${id} ("${c.name}") is ${c.status}, not a draft`);
  if (action === 'send') {
    await lm.status(id, 'running');
    return `"${c.subject ?? c.name}" (campaign ${id}) is sending now`;
  }
  await lm.deleteCampaign(id);
  return `"${c.subject ?? c.name}" (campaign ${id}) is deleted; the next run makes a new issue`;
}

async function main() {
  const [action, rawId] = process.argv.slice(2);
  if (action !== 'send' && action !== 'delete') throw new Error('usage: draft.ts send|delete <campaign id>');
  const id = Number(rawId?.trim());
  if (!Number.isInteger(id) || id <= 0) throw new Error(`a campaign number is needed (got "${rawId ?? ''}"): it is in the summary of the run that made the draft`);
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
