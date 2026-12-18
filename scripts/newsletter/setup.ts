// One-time setup of the update emails in listmonk, with an admin's API token. Read-only unless
// --apply is given; safe to run again (what exists already is left as it is, or brought up to date).
//
//   node --env-file=$HOME/.config/pq-website/listmonk.env scripts/newsletter/setup.ts [--apply]
//
// The env file (kept outside the repository, chmod 600) holds the admin's LISTMONK_API_USER and
// LISTMONK_API_TOKEN, and optionally LISTMONK_URL and NEWSLETTER_REVIEWERS. This script never prints
// a token.
//
// Without --apply it reports: the listmonk version, what the admin token may do, and which of the
// pieces below exist. With --apply it makes what is missing:
//   1. The list: public, so listmonk's confirmation email names it (it says "Private list" for a
//      private one) and it is offered on listmonk's shared sign-up page too; double opt-in (listmonk
//      emails each reader a confirmation link, and sends issues only to confirmed readers).
//   2. The campaign template, from campaign-template.html (brought up to date if it differs).
//   3. An API user for the weekly release, allowed only what release.ts does: read, create, test,
//      archive and send campaigns on this list (and see the reviewers' list), and read templates. Its token is shown once by
//      listmonk; it is written to NEW_CREDS (chmod 600) and never printed. Put it in the GitHub
//      "newsletter" environment, then delete the file.
//   4. A private list for the reviewers, which no issue is sent to. listmonk sends a test copy only to
//      subscribers on a list the sender may see, so the release user may see this one too; the
//      reviewers get the test copy, not the issue as well. With NEWSLETTER_REVIEWERS (comma-separated
//      addresses) each is put on it, confirmed. Add more later the same way: add them to the env
//      file and run again (and to the GitHub secret of the same name).
// The release's admin token stays on this machine: GitHub only ever gets the release user's.
//
// Not done here: adding https://pq.ethereum.org/subscribed/ to listmonk's trusted URLs (Settings >
// Security). Changing settings restarts listmonk, which is shared; it is reported, not changed.
import { readFile, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { Listmonk } from './listmonk.ts';

const LIST = {
  name: 'Ethereum Post-Quantum and AI updates',
  type: 'public',
  optin: 'double',
  tags: ['pq-website'],
  description: 'Weekly: what changed in the work on post-quantum and AI-era Ethereum (pq.ethereum.org/updates/), and where the plan stands.',
};
const REVIEW_LIST = {
  name: 'PQAI27 updates: reviewers',
  type: 'private',
  optin: 'single',
  tags: ['pq-website'],
  description: 'Gets the test copy of each PQAI27 update before it is sent. Never sent the issue itself.',
};
const TEMPLATE_NAME = 'pq.ethereum.org update';
const USER = 'pq-website-newsletter';
const USER_ROLE = 'pq-website newsletter';
const LIST_ROLE = 'pq-website newsletter list';
/** What release.ts calls: GET/POST campaigns, archive, test (manage), status (send), GET template. */
const PERMISSIONS = ['campaigns:get', 'campaigns:manage', 'campaigns:send', 'templates:get'];
const LIST_PERMISSIONS = ['list:get', 'list:manage'];
const TRUSTED_URL = 'https://pq.ethereum.org/subscribed/';
const NEW_CREDS = join(homedir(), '.config', 'pq-website', 'listmonk-newsletter.env');
const HERE = fileURLToPath(new URL('.', import.meta.url));

type List = { id: number; uuid: string; name: string; type: string; optin: string; subscriber_count?: number };
type Template = { id: number; name: string; type: string; body: string };
type Role = { id: number; name: string; permissions?: string[]; lists?: { id: number; permissions: string[] }[] };
type User = { id: number; username: string; type: string; status: string; user_role?: { name: string; permissions: string[] }; list_role?: { name: string } | null };
type Subscriber = { id: number; email: string; lists?: { id: number; subscription_status: string }[] };

const { values: args } = parseArgs({ options: { apply: { type: 'boolean', default: false } } });
const apply = args.apply;
const env = process.env;
const log = (s = '') => console.log(s);
const ok = (s: string) => log(`  ok    ${s}`);
const todo = (s: string) => log(`  ${apply ? 'make' : 'todo'}  ${s}`);
const warn = (s: string) => log(`  !!    ${s}`);
/** HTTP 403/404 as "not allowed / not there", for the read-only checks. */
const soft = async <T>(p: Promise<T>): Promise<T | undefined> => {
  try {
    return await p;
  } catch (err) {
    if (/HTTP (403|404)/.test((err as Error).message)) return undefined;
    throw err;
  }
};

async function main() {
  const user = env.LISTMONK_API_USER?.trim();
  const token = env.LISTMONK_API_TOKEN?.trim();
  if (!user || !token) {
    const unset = [!user && 'LISTMONK_API_USER', !token && 'LISTMONK_API_TOKEN'].filter(Boolean).join(' and ');
    throw new Error(`${unset} not set: run with --env-file=<file outside the repository> holding both (NAME=value lines)`);
  }
  const lm = new Listmonk(env.LISTMONK_URL || 'https://listmonk.ethereum.org', user, token);
  const get = <T>(path: string) => lm.request<T>('GET', path);

  log(`listmonk at ${lm.base}${apply ? '' : ' (read-only: add --apply to make what is missing)'}`);
  const config = await soft(get<{ version?: string }>('/api/config'));
  log(`version: ${config?.version ?? 'unknown'}`);

  // What the admin token may do.
  const me = await get<User>('/api/profile');
  const perms = me.user_role?.permissions ?? [];
  log(`signed in as "${me.username}" (${me.type}), role "${me.user_role?.name ?? 'none'}": ${perms.join(', ') || 'no permissions'}`);
  const lr = (me as { list_role?: { name: string; lists?: { name: string; permissions: string[] }[] } | null }).list_role;
  if (lr) log(`list role "${lr.name}": ${(lr.lists ?? []).map((l) => `${l.name} (${l.permissions.join(', ')})`).join('; ') || 'no lists'}`);
  const can = (p: string) => perms.includes(p);
  const needed = ['lists:manage_all', 'templates:manage', 'roles:manage', 'users:manage', ...(env.NEWSLETTER_REVIEWERS ? ['subscribers:manage'] : [])];
  const missing = needed.filter((p) => !can(p));
  if (missing.length) warn(`this token lacks ${missing.join(', ')}: the steps needing them will fail`);
  log();

  // 1. The lists: the subscribers', and the reviewers'.
  const lists = (await get<{ results: List[] }>('/api/lists?per_page=all')).results ?? [];
  const ensureList = async (want: typeof LIST) => {
    let l = lists.find((x) => x.name === want.name);
    if (l) ok(`list "${l.name}" (id ${l.id}, ${l.type}, ${l.optin} opt-in)`);
    else {
      todo(`list "${want.name}" (${want.type}, ${want.optin} opt-in)`);
      if (apply) l = await lm.request<List>('POST', '/api/lists', want);
    }
    if (l && (l.type !== want.type || l.optin !== want.optin)) warn(`"${l.name}" is ${l.type}, ${l.optin} opt-in: it should be ${want.type}, ${want.optin} opt-in`);
    return l;
  };
  const list = await ensureList(LIST);
  const reviewList = await ensureList(REVIEW_LIST);

  // 2. The template.
  const body = await readFile(join(HERE, 'campaign-template.html'), 'utf8');
  const templates = (await soft(get<Template[]>('/api/templates'))) ?? [];
  let template = templates.find((t) => t.name === TEMPLATE_NAME && t.type === 'campaign');
  const tpl = { name: TEMPLATE_NAME, type: 'campaign', subject: '', body };
  if (!can('templates:get') || !can('templates:manage')) warn(`template "${TEMPLATE_NAME}": skipped, this token cannot read and install templates`);
  else if (!template) {
    todo(`campaign template "${TEMPLATE_NAME}"`);
    if (apply) template = await lm.request<Template>('POST', '/api/templates', tpl);
  } else {
    const full = await get<Template>(`/api/templates/${template.id}`);
    if (full.body === body) ok(`template "${TEMPLATE_NAME}" (id ${template.id}), same as campaign-template.html`);
    else {
      todo(`template "${TEMPLATE_NAME}" (id ${template.id}): bring up to date with campaign-template.html`);
      if (apply) await lm.request('PUT', `/api/templates/${template.id}`, tpl);
    }
  }

  // 3. The release's API user, with its two roles.
  const userRoles = await soft(get<Role[]>('/api/roles/users'));
  const listRoles = await soft(get<Role[]>('/api/roles/lists'));
  if (!userRoles || !listRoles) warn('roles not readable (listmonk before v4, or no roles:get): ask an admin for the API user');
  else {
    let userRole = userRoles.find((r) => r.name === USER_ROLE);
    if (userRole) {
      ok(`user role "${USER_ROLE}" (id ${userRole.id})`);
      const extra = (userRole.permissions ?? []).filter((p) => !PERMISSIONS.includes(p));
      const lacking = PERMISSIONS.filter((p) => !(userRole!.permissions ?? []).includes(p));
      if (extra.length || lacking.length) warn(`its permissions differ: ${[...lacking.map((p) => `+${p}`), ...extra.map((p) => `-${p}`)].join(' ')}`);
    } else {
      todo(`user role "${USER_ROLE}": ${PERMISSIONS.join(', ')}`);
      if (apply && can('roles:manage')) userRole = await lm.request<Role>('POST', '/api/roles/users', { name: USER_ROLE, permissions: PERMISSIONS });
    }

    let listRole = listRoles.find((r) => r.name === LIST_ROLE);
    if (listRole) {
      ok(`list role "${LIST_ROLE}" (id ${listRole.id})`);
      for (const l of [list, reviewList]) if (l && !listRole.lists?.some((x) => x.id === l.id)) warn(`it does not cover "${l.name}" (id ${l.id})`);
    } else {
      todo(`list role "${LIST_ROLE}": ${LIST_PERMISSIONS.join(', ')} on both lists`);
      if (apply && list && reviewList && can('roles:manage')) {
        listRole = await lm.request<Role>('POST', '/api/roles/lists', { name: LIST_ROLE, lists: [list, reviewList].map((l) => ({ id: l.id, permissions: LIST_PERMISSIONS })) });
      }
    }

    const users = await soft(get<User[]>('/api/users'));
    const existing = users?.find((u) => u.username === USER);
    if (existing) ok(`API user "${USER}" (id ${existing.id}, ${existing.status}); its token was shown when it was made`);
    else {
      todo(`API user "${USER}"; its token goes to ${NEW_CREDS}`);
      if (apply && userRole && listRole && can('users:manage')) {
        // Refuse before making the user, not after: listmonk shows the token only once.
        if (await readFile(NEW_CREDS).then(() => true, () => false)) throw new Error(`${NEW_CREDS} exists: move it away first`);
        const made = await lm.request<User & { password?: string }>('POST', '/api/users', {
          username: USER, name: 'pq.ethereum.org update emails', type: 'api', status: 'enabled',
          user_role_id: userRole.id, list_role_id: listRole.id,
        });
        if (!made.password) throw new Error(`user ${made.id} made, but listmonk returned no token: make a new one in Settings > Users`);
        await writeFile(NEW_CREDS, `# The release's API user (scripts/newsletter/setup.ts). For the GitHub "newsletter" environment's\n# secrets; delete this file once they are set.\nLISTMONK_API_USER=${USER}\nLISTMONK_API_TOKEN=${made.password}\n`, { mode: 0o600, flag: 'wx' });
        ok(`API user "${USER}" made (id ${made.id}); its token is in ${NEW_CREDS}`);
      }
    }
  }

  // 4. Reviewers, confirmed on their own list (for the test copy).
  const reviewers = (env.NEWSLETTER_REVIEWERS ?? '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
  if (reviewers.length && !can('subscribers:manage')) warn('reviewers: skipped, this token cannot manage subscribers');
  else for (const email of reviewers) {
    // listmonk's plain search, not its SQL query (which needs subscribers:sql_query), then the exact address.
    const found = (await get<{ results: Subscriber[] }>(`/api/subscribers?per_page=50&search=${encodeURIComponent(email)}`)).results ?? [];
    const sub = found.find((f) => f.email.toLowerCase() === email);
    const onList = sub?.lists?.find((l) => l.id === reviewList?.id);
    if (onList && onList.subscription_status === 'confirmed') ok(`reviewer ${email}: confirmed on the reviewers' list`);
    else {
      todo(`reviewer ${email}: ${sub ? "add to the reviewers' list, confirmed" : "new subscriber on the reviewers' list, confirmed"}`);
      if (apply && reviewList) {
        if (sub) await lm.request('PUT', '/api/subscribers/lists', { ids: [sub.id], action: 'add', target_list_ids: [reviewList.id], status: 'confirmed' });
        else await lm.request('POST', '/api/subscribers', { email, name: email.split('@')[0], status: 'enabled', lists: [reviewList.id], preconfirm_subscriptions: true });
      }
    }
  }

  // Trusted URL for the sign-up's redirect: reported only.
  const settings = await soft(get<Record<string, unknown>>('/api/settings'));
  const trusted = settings?.['security.trusted_urls'];
  if (!Array.isArray(trusted)) warn(`could not read the trusted URLs: check that ${TRUSTED_URL} is in Settings > Security`);
  else if (trusted.includes(TRUSTED_URL)) ok(`trusted URL ${TRUSTED_URL}`);
  else warn(`${TRUSTED_URL} is not a trusted URL: add it in Settings > Security (restarts listmonk), or the sign-up ends on listmonk's own page`);

  // What to set where. None of these is a secret.
  log();
  if (list) {
    log('Set:');
    log(`  Netlify  NEWSLETTER_LIST_UUID    ${list.uuid}`);
    log(`  GitHub   NEWSLETTER_LIST_ID      ${list.id}        (environment "newsletter", variable)`);
  }
  if (template) log(`  GitHub   NEWSLETTER_TEMPLATE_ID  ${template.id}        (environment "newsletter", variable)`);
  if (!apply) log('\nNothing was changed.');
}

main().catch((err) => {
  console.error(`[setup] ${(err as Error).message}`);
  process.exit(1);
});
