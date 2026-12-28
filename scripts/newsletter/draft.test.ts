import { test } from 'node:test';
import assert from 'node:assert/strict';
import { handleDraft } from './draft.ts';
import { Listmonk, type Campaign } from './listmonk.ts';

const DRAFT: Campaign = { id: 5, status: 'draft', created_at: '', name: 'Post-quantum and AI-era Ethereum update, 2026-12-17', subject: 'Update, 17 Dec', tags: ['pqai-updates'], lists: [{ id: 21, name: 'Ethereum Post-Quantum and AI updates' }] };
const AT = '2026-12-25T15:29:00Z';
const SCHEDULED: Campaign = { ...DRAFT, status: 'scheduled', send_at: AT };
const BEFORE = () => Date.parse('2026-12-25T14:00:00Z');
const http400 = (m: string) => new Error(`listmonk PUT: HTTP 400: ${m}`);

/** A stand-in for listmonk that follows v6.2's rules (internal/core/campaigns.go UpdateCampaignStatus,
 *  queries/campaigns.sql update-campaign and update-campaign-status):
 *  - "running" only from a draft or paused; with a send time it becomes "scheduled";
 *  - "draft" only from scheduled, and the send time stays;
 *  - the campaign update works on a draft, scheduled or paused campaign; clearing the send time of
 *    a scheduled one makes it a draft, and other statuses stay as they are.
 *  - "scheduled" only from a draft or paused campaign that has a send time.
 *  `after` changes the campaign once the first read is done, and `afterWrite` once the first change
 *  is made (the scheduler or a person acting in between); `ignore` makes the update and status calls
 *  no-ops; `keepSendAt` makes the update save everything but the cleared send time. */
function fake(c: Campaign | undefined, opts: { after?: Partial<Campaign>; afterWrite?: Partial<Campaign>; ignore?: boolean; keepSendAt?: boolean } = {}) {
  const calls: string[] = [];
  let cur = c && { ...c };
  let reads = 0;
  const wrote = () => {
    if (opts.afterWrite && cur) cur = { ...cur, ...opts.afterWrite };
    opts.afterWrite = undefined;
  };
  const lm = {
    campaign: async (id: number) => {
      if (!cur || cur.id !== id) throw new Error('HTTP 404');
      if (reads++ === 0) {
        const first = { ...cur };
        if (opts.after) cur = { ...cur, ...opts.after };
        return first;
      }
      return { ...cur };
    },
    unschedule: async (x: Campaign) => {
      calls.push(`unschedule ${x.id}`);
      if (!cur || !['draft', 'scheduled', 'paused'].includes(cur.status)) throw http400("campaign can't be updated");
      if (!opts.ignore) cur = { ...cur, send_at: opts.keepSendAt ? cur.send_at : null, status: cur.status === 'scheduled' ? 'draft' : cur.status };
      const saved = { ...cur };
      wrote();
      return saved;
    },
    status: async (id: number, s: 'scheduled' | 'running' | 'draft') => {
      calls.push(`status ${id} ${s}`);
      if (!cur) throw new Error('HTTP 404');
      if (s === 'running' && !['draft', 'paused'].includes(cur.status)) throw http400('only paused or draft campaigns can be started');
      if (s === 'draft' && cur.status !== 'scheduled') throw http400('only scheduled campaigns can be made drafts');
      if (s === 'scheduled' && (!['draft', 'paused'].includes(cur.status) || !cur.send_at)) throw http400('only drafts or paused campaigns with a send time can be scheduled');
      if (!opts.ignore) cur = { ...cur, status: s === 'running' && cur.send_at ? 'scheduled' : s };
      wrote();
    },
    deleteCampaign: async (id: number) => void calls.push(`delete ${id}`),
  };
  return { calls, lm, now: () => cur };
}

test('unschedule sends the lists, the attribs and a null send time, and returns the saved campaign', async () => {
  const sent: { method?: string; url: string; body: unknown }[] = [];
  const real = globalThis.fetch;
  globalThis.fetch = (async (url: string, init: RequestInit) => {
    sent.push({ method: init.method, url, body: JSON.parse(String(init.body)) });
    return new Response(JSON.stringify({ data: { ...DRAFT, send_at: null } }), { status: 200 });
  }) as typeof fetch;
  try {
    const lm = new Listmonk('https://lm.example/', 'u', 't');
    const saved = await lm.unschedule({ ...SCHEDULED, attribs: { a: 1 } });
    assert.equal(saved.status, 'draft');
    assert.deepEqual(sent, [{ method: 'PUT', url: 'https://lm.example/api/campaigns/5', body: { lists: [21], attribs: { a: 1 }, send_at: null } }]);
    await lm.unschedule(SCHEDULED);
    assert.deepEqual((sent[1].body as { attribs: unknown }).attribs, {}, 'attribs are never sent as null');
  } finally {
    globalThis.fetch = real;
  }
});

test('stop: clears the send time, so the draft has none left', async () => {
  const a = fake(SCHEDULED);
  assert.match(await handleDraft(a.lm, 'stop', 5, 21, BEFORE), /is stopped and back to a draft/);
  assert.deepEqual(a.calls, ['unschedule 5']);
  assert.equal(a.now()?.status, 'draft');
  assert.equal(a.now()?.send_at, null);
  await assert.rejects(handleDraft(fake(DRAFT).lm, 'stop', 5, 21), /is draft: "stop" needs a scheduled issue/);
});

test('stop: past the send time, says the issue may already be sending', async () => {
  const a = fake(SCHEDULED);
  assert.match(await handleDraft(a.lm, 'stop', 5, 21, () => Date.parse(AT) + 1000), /send time \(2026-12-25 15:29 UTC\) had passed, so it may already be sending/);
});

test('send: a scheduled issue goes out now, not at its send time', async () => {
  const a = fake(SCHEDULED);
  assert.match(await handleDraft(a.lm, 'send', 5, 21), /sending now/);
  assert.deepEqual(a.calls, ['unschedule 5', 'status 5 running']);
  assert.equal(a.now()?.status, 'running');
});

test('send: a draft left with a send time goes out now, not rescheduled', async () => {
  const a = fake({ ...DRAFT, send_at: AT });
  assert.match(await handleDraft(a.lm, 'send', 5, 21), /sending now/);
  assert.deepEqual(a.calls, ['unschedule 5', 'status 5 running']);
  assert.equal(a.now()?.status, 'running');
});

test('send: a plain draft is started with no other change', async () => {
  const a = fake(DRAFT);
  assert.match(await handleDraft(a.lm, 'send', 5, 21), /sending now/);
  assert.deepEqual(a.calls, ['status 5 running']);
});

test('send: an issue that finishes before the read-back counts as sent', async () => {
  const a = fake(DRAFT);
  const lm = { ...a.lm, campaign: async (id: number) => ({ ...(await a.lm.campaign(id)), ...(a.calls.length ? { status: 'finished' as const } : {}) }) };
  assert.match(await handleDraft(lm, 'send', 5, 21), /sending now/);
});

test('send: never resumes an issue that was started and paused in the meantime', async () => {
  const a = fake(SCHEDULED, { after: { status: 'paused' } });
  await assert.rejects(handleDraft(a.lm, 'send', 5, 21), /is not a draft with no send time after the update: listmonk has it paused. Nothing else was done/);
  assert.deepEqual(a.calls, ['unschedule 5'], 'no "running"');
});

test('send and stop: when the scheduler has started it, say so', async () => {
  const a = fake(SCHEDULED, { after: { status: 'running' } });
  await assert.rejects(handleDraft(a.lm, 'send', 5, 21), /listmonk refused to clear the send time \(.*HTTP 400.*\); listmonk has it running/);
  const b = fake(SCHEDULED, { after: { status: 'running' } });
  await assert.rejects(handleDraft(b.lm, 'stop', 5, 21), /listmonk refused to clear the send time .*listmonk has it running/);
  const c = fake(DRAFT, { after: { status: 'running' } });
  await assert.rejects(handleDraft(c.lm, 'send', 5, 21), /listmonk refused to start sending .*listmonk has it running/);
});

test('send and stop report what listmonk did, not what was asked', async () => {
  await assert.rejects(handleDraft(fake(SCHEDULED, { ignore: true }).lm, 'send', 5, 21), /is not a draft with no send time after the update: listmonk has it scheduled, sending at 2026-12-25 15:29 UTC/);
  await assert.rejects(handleDraft(fake(SCHEDULED, { ignore: true }).lm, 'stop', 5, 21), /is not a draft with no send time after the update/);
  await assert.rejects(handleDraft(fake(DRAFT, { ignore: true }).lm, 'send', 5, 21), /is not sending: listmonk has it draft/);
});

test('delete: a draft at once; a scheduled issue once it is a draft with no send time', async () => {
  const a = fake(DRAFT);
  assert.match(await handleDraft(a.lm, 'delete', 5, 21), /deleted/);
  assert.deepEqual(a.calls, ['delete 5']);
  const b = fake(SCHEDULED);
  assert.match(await handleDraft(b.lm, 'delete', 5, 21, BEFORE), /deleted/);
  assert.deepEqual(b.calls, ['unschedule 5', 'delete 5']);
});

test('delete: a draft left with a past send time is deleted (the scheduler never takes a draft)', async () => {
  const a = fake({ ...DRAFT, send_at: AT });
  assert.match(await handleDraft(a.lm, 'delete', 5, 21, () => Date.parse(AT) + 60_000), /deleted/);
  assert.deepEqual(a.calls, ['unschedule 5', 'delete 5']);
});

test('delete: never deletes a scheduled issue past its send time, or one the scheduler started', async () => {
  const a = fake(SCHEDULED);
  await assert.rejects(handleDraft(a.lm, 'delete', 5, 21, () => Date.parse(AT) + 1000), /was not deleted: its send time \(2026-12-25 15:29 UTC\) had passed, so it may already be sending/);
  assert.deepEqual(a.calls, ['unschedule 5'], 'no delete');
  assert.equal(a.now()?.status, 'draft');
  const b = fake(SCHEDULED, { after: { status: 'running' } });
  await assert.rejects(handleDraft(b.lm, 'delete', 5, 21, BEFORE), /listmonk refused to clear the send time .*listmonk has it running, send time 2026-12-25 15:29 UTC/);
  assert.deepEqual(b.calls, ['unschedule 5'], 'no delete');
  const c = fake(SCHEDULED, { afterWrite: { status: 'running' } });
  await assert.rejects(handleDraft(c.lm, 'delete', 5, 21, BEFORE), /did not become a draft before deleting: listmonk has it running/);
  assert.deepEqual(c.calls, ['unschedule 5'], 'no delete');
});

test('send: refuses when the update kept the send time', async () => {
  const a = fake(SCHEDULED, { keepSendAt: true });
  await assert.rejects(handleDraft(a.lm, 'send', 5, 21), /is not a draft with no send time after the update: listmonk has it draft, send time 2026-12-25 15:29 UTC. Nothing else was done/);
  assert.deepEqual(a.calls, ['unschedule 5'], 'no "running"');
});

test('stop: fails when the scheduler starts the issue after the update', async () => {
  const a = fake(SCHEDULED, { afterWrite: { status: 'running' } });
  await assert.rejects(handleDraft(a.lm, 'stop', 5, 21, BEFORE), /did not stop: listmonk has it running/);
});

test('send: fails when the issue is paused, or rescheduled, instead of sending', async () => {
  const a = fake(DRAFT, { afterWrite: { status: 'paused' } });
  await assert.rejects(handleDraft(a.lm, 'send', 5, 21), /is not sending: listmonk has it paused/);
  // A send time set on the draft after it was read: listmonk schedules it instead of sending.
  const b = fake(DRAFT, { after: { send_at: AT } });
  await assert.rejects(handleDraft(b.lm, 'send', 5, 21), /is not sending: listmonk has it scheduled, sending at 2026-12-25 15:29 UTC/);
  assert.deepEqual(b.calls, ['status 5 running']);
});

test('refuses anything but an update email for the list alone, in a state the action applies to', async () => {
  const cases: [Campaign | undefined, number, RegExp][] = [
    [undefined, 5, /not found/],
    [{ ...DRAFT, tags: ['blog'] }, 5, /not an update email/],
    [{ ...DRAFT, lists: [{ id: 3, name: 'Blog' }] }, 5, /not for list 21 alone \(lists: 3\)/],
    [{ ...SCHEDULED, lists: [{ id: 21, name: 'PQ' }, { id: 23, name: 'Other' }] }, 5, /not for list 21 alone \(lists: 21, 23\)/],
    [{ ...DRAFT, lists: [] }, 5, /not for list 21 alone \(lists: none\)/],
    [{ ...DRAFT, status: 'finished' }, 5, /is finished: "send" needs a draft or a scheduled issue/],
    [{ ...DRAFT, status: 'running' }, 5, /is running: "send" needs a draft or a scheduled issue/],
    [{ ...DRAFT, status: 'paused' }, 5, /is paused: "send" needs a draft or a scheduled issue/],
    [DRAFT, 6, /not found/],
  ];
  for (const action of ['send', 'stop', 'delete'] as const) {
    for (const [c, id, why] of cases) {
      const f = fake(c);
      await assert.rejects(handleDraft(f.lm, action, id, 21), action === 'send' ? why : Error);
      assert.deepEqual(f.calls, [], `${action}: nothing is changed`);
    }
  }
});
