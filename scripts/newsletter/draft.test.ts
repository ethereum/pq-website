import { test } from 'node:test';
import assert from 'node:assert/strict';
import { handleDraft } from './draft.ts';
import type { Campaign } from './listmonk.ts';

const DRAFT: Campaign = { id: 5, status: 'draft', created_at: '', name: 'Post-quantum Ethereum update, 2026-12-17', subject: 'Update, 17 Dec', tags: ['pqai-updates'], lists: [{ id: 21, name: 'PQAI27 updates' }] };

function fake(c: Campaign | undefined) {
  const calls: string[] = [];
  const lm = {
    campaign: async (id: number) => {
      if (!c || c.id !== id) throw new Error('HTTP 404');
      return c;
    },
    status: async (id: number, s: string) => void calls.push(`status ${id} ${s}`),
    deleteCampaign: async (id: number) => void calls.push(`delete ${id}`),
  };
  return { calls, lm };
}

test('handleDraft: sends or deletes the waiting draft', async () => {
  const a = fake(DRAFT);
  assert.match(await handleDraft(a.lm, 'send', 5, 21), /sending now/);
  assert.deepEqual(a.calls, ['status 5 running']);
  const b = fake(DRAFT);
  assert.match(await handleDraft(b.lm, 'delete', 5, 21), /deleted/);
  assert.deepEqual(b.calls, ['delete 5']);
});

test('handleDraft: refuses anything but a draft update email on the list', async () => {
  const cases: [Campaign | undefined, number, RegExp][] = [
    [undefined, 5, /not found/],
    [{ ...DRAFT, tags: ['blog'] }, 5, /not an update email/],
    [{ ...DRAFT, lists: [{ id: 3, name: 'Blog' }] }, 5, /not for list 21/],
    [{ ...DRAFT, status: 'finished' }, 5, /is finished, not a draft/],
    [DRAFT, 6, /not found/],
  ];
  for (const [c, id, why] of cases) {
    const f = fake(c);
    await assert.rejects(handleDraft(f.lm, 'send', id, 21), why);
    assert.deepEqual(f.calls, [], 'nothing is changed');
  }
});
