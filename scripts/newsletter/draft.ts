// Acts on an issue release.ts made, so it can be reviewed and sent without a listmonk login. Run by
// .github/workflows/newsletter.yml, with the campaign number from the run that made the issue: the
// number is the confirmation that the issue acted on is the one that was reviewed.
//
//   node scripts/newsletter/draft.ts send|stop|delete <campaign id>
//
//   send    a draft or a scheduled issue: send it to the list now
//   stop    a scheduled issue (NEWSLETTER_AUTO_SEND): back to a draft, so it doesn't go out; then
//           send or delete it
//   delete  a draft or a scheduled issue; the next run makes a new one
//
// listmonk keeps a campaign's send time when it goes from scheduled back to a draft, and starting a
// campaign that has one only schedules it again (its update-campaign-status query). So "stop" and
// "send" clear the send time first, and each action reads the campaign back afterwards and reports
// the status listmonk actually gives it, not the one asked for.
//
// It acts only on a campaign tagged pqai-updates on NEWSLETTER_LIST_ID, and refuses anything else.
// Settings: LISTMONK_URL, LISTMONK_API_USER, LISTMONK_API_TOKEN, NEWSLETTER_LIST_ID (as release.ts).
import { appendFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { Listmonk, TAG, type Campaign } from './listmonk.ts';

export type Action = 'send' | 'stop' | 'delete';

/** The status each action starts from. */
const FROM: Record<Action, Campaign['status'][]> = { send: ['draft', 'scheduled'], stop: ['scheduled'], delete: ['draft', 'scheduled'] };
const STARTED: Campaign['status'][] = ['running', 'finished'];
type Client = Pick<Listmonk, 'campaign' | 'status' | 'unschedule' | 'deleteCampaign'>;

const utc = (iso: string) => `${new Date(iso).toISOString().slice(0, 16).replace('T', ' ')} UTC`;
/** "scheduled, sending at …", or a status with the send time it was given ("finished, send time …"):
 *  listmonk keeps the send time when its scheduler starts a campaign. */
const describe = (x: Campaign) => `${x.status}${x.send_at ? `, ${x.status === 'scheduled' ? 'sending at' : 'send time'} ${utc(x.send_at)}` : ''}`;

/** Checks the campaign is one of this list's issues in a state the action applies to, then acts.
 *  Returns what was done; throws when the campaign is not one to act on, or when listmonk did not
 *  end up where the action means it to. `now` is for tests. */
export async function handleDraft(lm: Client, action: Action, id: number, listId: number, now = () => Date.now()): Promise<string> {
  let c: Campaign;
  try {
    c = await lm.campaign(id);
  } catch (err) {
    throw new Error(`campaign ${id} not found: ${(err as Error).message}`);
  }
  if (!c.tags?.includes(TAG)) throw new Error(`campaign ${id} ("${c.name}") is not an update email (no ${TAG} tag)`);
  // Exactly the list release.ts makes issues for: one edited to reach other lists too is left alone,
  // as sending it would reach them, and the update below would drop lists this API user can't see.
  if (c.lists?.length !== 1 || c.lists[0].id !== listId) throw new Error(`campaign ${id} ("${c.name}") is not for list ${listId} alone (lists: ${c.lists?.map((l) => l.id).join(', ') || 'none'})`);
  if (!FROM[action].includes(c.status)) throw new Error(`campaign ${id} ("${c.name}") is ${c.status}: "${action}" needs ${FROM[action].map((s) => `a ${s === 'draft' ? 'draft' : 'scheduled issue'}`).join(' or ')}`);
  const name = `"${c.subject ?? c.name}" (campaign ${id})`;
  /** The campaign's state as listmonk has it now, for an error message. */
  const state = async () => {
    try {
      return `listmonk has it ${describe(await lm.campaign(id))}`;
    } catch (err) {
      return `its status could not be read back (${(err as Error).message})`;
    }
  };
  /** Runs a listmonk call; when listmonk refuses it (the scheduler may have started the issue in
   *  the meantime), says where the campaign stands. */
  const call = async <T>(what: string, fn: () => Promise<T>) => {
    try {
      return await fn();
    } catch (err) {
      throw new Error(`${name}: listmonk refused to ${what} (${(err as Error).message}); ${await state()}`);
    }
  };

  // Stop, send and delete all start with no send time: a scheduled campaign becomes a draft, and a
  // draft with a leftover send time loses it. The update returns the campaign as saved; it has to be
  // a draft with no send time before anything else is done. (An issue the scheduler started and
  // someone paused would stay paused through the update, and "running" would resume it.)
  if (c.status === 'scheduled' || c.send_at) {
    const saved = await call('clear the send time', () => lm.unschedule(c));
    if (saved.status !== 'draft' || saved.send_at) throw new Error(`${name} is not a draft with no send time after the update: listmonk has it ${describe(saved)}. Nothing else was done`);
  }
  if (action !== 'send') {
    const after = await lm.campaign(id);
    if (after.status !== 'draft' || after.send_at) throw new Error(`${name} did not ${action === 'stop' ? 'stop' : 'become a draft before deleting'}: ${await state()}`);
    // At its send time, listmonk's scheduler may have picked the issue up just before the update,
    // and start it after this read: a draft now doesn't prove it won't go out. Deleting it then
    // wouldn't stop mail already queued, and the next build would lose the record of what it sent.
    // (Only a scheduled issue: the scheduler never picks up a draft, whatever its send time.)
    const late = c.status === 'scheduled' && !!c.send_at && Date.parse(c.send_at) <= now();
    if (action === 'stop') {
      if (late) return `${name} is back to a draft, but its send time (${utc(c.send_at!)}) had passed, so it may already be sending: check its status in listmonk`;
      return `${name} is stopped and back to a draft: send it or delete it`;
    }
    if (late) throw new Error(`${name} was not deleted: its send time (${utc(c.send_at!)}) had passed, so it may already be sending. It is a draft for now: check its status in listmonk, then delete it again if it did not go out`);
    await lm.deleteCampaign(id);
    return `${name} is deleted; the next run makes a new issue`;
  }
  await call('start sending', () => lm.status(id, 'running'));
  const after = await lm.campaign(id);
  if (STARTED.includes(after.status)) return `${name} is sending now`;
  throw new Error(`${name} is not sending: ${await state()}`);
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
