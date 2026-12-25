import { test } from 'node:test';
import assert from 'node:assert/strict';
import { handleDraft } from './draft.ts';
import type { Campaign } from './listmonk.ts';

const DRAFT: Campaign = { id: 5, status: 'draft', created_at: '', name: 'Post-quantum and AI-era Ethereum update, 2026-12-17', subject: 'Update, 17 Dec', tags: ['pqai-updates'], lists: [{ id: 21, name: 'Ethereum Post-Quantum and AI updates' }] };
const SCHEDULED: Campaign = { ...DRAFT, status: 'scheduled', send_at: '2026-12-25T15:29:00Z' };

/** A stand-in for listmonk that behaves as v6.2 does: starting a campaign with a send time only
 *  schedules it, and clearing the send time of a scheduled campaign makes it a draft. `stuck` keeps
 *  every change from taking effect, as a listmonk that ignores the call would. */
function fake(c: Campaign | undefined, opts: { stuck?: boolean } = {}) {
  const calls: string[] = [];
  let cur = c && { ...c };
  const lm = {
    campaign: async (id: number) => {
      if (!cur || cur.id !== id) throw new Error('HTTP 404');
      return { ...cur };
    },
    unschedule: async (x: Campaign) => {
      calls.push(`unschedule ${x.id} lists ${(x.lists ?? []).map((l) => l.id).join(',')}`);
      if (cur && !opts.stuck) cur = { ...cur, send_at: null, status: cur.status === 'scheduled' ? 'draft' : cur.status };
      return cur!;
    },
    status: async (id: number, s: 'scheduled' | 'running' | 'draft') => {
      calls.push(`status ${id} ${s}`);
      if (cur && !opts.stuck) cur = { ...cur, status: s === 'running' && cur.send_at ? 'scheduled' : s };
    },
    deleteCampaign: async (id: number) => void calls.push(`delete ${id}`),
  };
  return { calls, lm, now: () => cur };
}

test('stop: clears the send time, so the draft has none left', async () => {
  const a = fake(SCHEDULED);
  assert.match(await handleDraft(a.lm, 'stop', 5, 21), /back to a draft/);
  assert.deepEqual(a.calls, ['unschedule 5 lists 21']);
  assert.equal(a.now()?.status, 'draft');
  assert.equal(a.now()?.send_at, null);
  await assert.rejects(handleDraft(fake(DRAFT).lm, 'stop', 5, 21), /is draft: "stop" needs a scheduled issue/);
});

test('send: a scheduled issue goes out now, not at its send time', async () => {
  const a = fake(SCHEDULED);
  assert.match(await handleDraft(a.lm, 'send', 5, 21), /sending now/);
  assert.deepEqual(a.calls, ['unschedule 5 lists 21', 'status 5 running']);
  assert.equal(a.now()?.status, 'running');
});

test('send: a draft left with a send time by an earlier stop goes out now', async () => {
  const a = fake({ ...DRAFT, send_at: '2026-12-25T15:29:00Z' });
  assert.match(await handleDraft(a.lm, 'send', 5, 21), /sending now/);
  assert.deepEqual(a.calls, ['unschedule 5 lists 21', 'status 5 running']);
  assert.equal(a.now()?.status, 'running');
});

test('send: a plain draft is started with no other change', async () => {
  const a = fake(DRAFT);
  assert.match(await handleDraft(a.lm, 'send', 5, 21), /sending now/);
  assert.deepEqual(a.calls, ['status 5 running']);
});

test('send and stop report what listmonk did, not what was asked', async () => {
  await assert.rejects(handleDraft(fake(SCHEDULED, { stuck: true }).lm, 'send', 5, 21), /is not sending: listmonk has it scheduled, sending at 2026-12-25 15:29 UTC/);
  await assert.rejects(handleDraft(fake(SCHEDULED, { stuck: true }).lm, 'stop', 5, 21), /did not stop: listmonk has it scheduled, sending at 2026-12-25 15:29 UTC/);
  await assert.rejects(handleDraft(fake(DRAFT, { stuck: true }).lm, 'send', 5, 21), /is not sending: listmonk has it draft/);
});

test('delete: a draft or a scheduled issue', async () => {
  for (const c of [DRAFT, SCHEDULED]) {
    const a = fake(c);
    assert.match(await handleDraft(a.lm, 'delete', 5, 21), /deleted/);
    assert.deepEqual(a.calls, ['delete 5']);
  }
});

test('refuses anything but an update email on the list, in a state the action applies to', async () => {
  const cases: [Campaign | undefined, number, RegExp][] = [
    [undefined, 5, /not found/],
    [{ ...DRAFT, tags: ['blog'] }, 5, /not an update email/],
    [{ ...DRAFT, lists: [{ id: 3, name: 'Blog' }] }, 5, /not for list 21/],
    [{ ...DRAFT, status: 'finished' }, 5, /is finished: "send" needs a draft or a scheduled issue/],
    [{ ...DRAFT, status: 'running' }, 5, /is running: "send" needs a draft or a scheduled issue/],
    [DRAFT, 6, /not found/],
  ];
  for (const [c, id, why] of cases) {
    const f = fake(c);
    await assert.rejects(handleDraft(f.lm, 'send', id, 21), why);
    assert.deepEqual(f.calls, [], 'nothing is changed');
  }
});
