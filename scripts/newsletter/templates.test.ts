import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { plan, type Wanted } from './templates.ts';

const tx: Wanted = { name: 'pq.ethereum.org confirmation', type: 'tx', subject: 'Confirm', body: '<p>hi</p>' };
const campaign: Wanted = { name: 'pq.ethereum.org update', type: 'campaign', subject: '', body: '{{ template "content" . }}' };

test('plan: a missing template is made', () => {
  assert.equal(plan(undefined, tx).do, 'create');
});

test('plan: the same body (and, for a transactional template, subject) is left alone', () => {
  assert.equal(plan({ id: 3, name: 'x', type: 'tx', subject: 'Confirm', body: '<p>hi</p>\n' }, tx).do, 'keep');
  assert.equal(plan({ id: 8, name: 'x', type: 'campaign', subject: '', body: campaign.body }, campaign).do, 'keep');
});

test('plan: a changed body or subject is updated, under listmonk\'s name for it', () => {
  assert.deepEqual(plan({ id: 3, name: 'Renamed', type: 'tx', subject: 'Old', body: '<p>hi</p>' }, tx), { do: 'update', id: 3, want: { ...tx, name: 'Renamed' } });
  assert.equal(plan({ id: 8, name: 'x', type: 'campaign', body: 'old {{ template "content" . }}' }, campaign).do, 'update');
});

test('the templates link to this site\'s confirm and unsubscribe pages, and track no one', () => {
  const issue = readFileSync(new URL('./campaign-template.html', import.meta.url), 'utf8');
  const confirm = readFileSync(new URL('./confirm-template.html', import.meta.url), 'utf8');
  assert.match(issue, /https:\/\/pq\.ethereum\.org\/email\/unsubscribe\/\?c=\{\{ \.Campaign\.UUID \}\}&amp;s=\{\{ \.Subscriber\.UUID \}\}/);
  assert.match(confirm, /https:\/\/pq\.ethereum\.org\/email\/confirm\/\?s=\{\{ \.Subscriber\.UUID \}\}/);
  for (const t of [issue, confirm]) assert.doesNotMatch(t, /Track(View|Link)/);
  // listmonk runs template tags anywhere in the body, comments included: only the intended ones.
  assert.deepEqual([...new Set(confirm.match(/\{\{[^}]*\}\}/g))], ['{{ .Subscriber.UUID }}']);
});
