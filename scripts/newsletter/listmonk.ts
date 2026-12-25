// A small client for the listmonk API calls the release makes, with an API user's token
// (Settings > Users in listmonk). Only what release.ts needs; setup.ts makes its other calls through
// request().

/** The tag on every issue's campaign: how the release finds earlier issues. */
export const TAG = 'pqai-updates';

export type Campaign = {
  id: number;
  status: 'draft' | 'scheduled' | 'running' | 'paused' | 'finished' | 'cancelled';
  created_at: string;
  name: string;
  subject?: string;
  tags?: string[];
  lists?: { id: number; name: string }[];
  /** When a scheduled campaign goes out; null when it has no send time. */
  send_at?: string | null;
  attribs?: Record<string, unknown>;
  body?: string;
};

export class Listmonk {
  readonly base: string;
  readonly #auth: string;

  constructor(base: string, user: string, token: string) {
    this.base = base.replace(/\/+$/, '');
    this.#auth = `token ${user}:${token}`;
  }

  /** Any API call: the response's `data`. Throws with the HTTP status (and listmonk's message) on failure. */
  async request<T>(method: string, path: string, body?: unknown): Promise<T> {
    const res = await fetch(`${this.base}${path}`, {
      method,
      headers: { Authorization: this.#auth, 'Content-Type': 'application/json', Accept: 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(30_000),
    });
    const text = await res.text();
    let json: { data?: T; message?: string } = {};
    try {
      json = text ? JSON.parse(text) : {};
    } catch {
      // Not JSON (a proxy's error page): reported below with the status.
    }
    if (!res.ok) throw new Error(`listmonk ${method} ${path}: HTTP ${res.status}${json.message ? `: ${json.message}` : ''}`);
    return json.data as T;
  }

  /** Every campaign with the tag, newest first, with their bodies. */
  async campaigns(tag: string): Promise<Campaign[]> {
    const out: Campaign[] = [];
    for (let page = 1; ; page++) {
      const q = new URLSearchParams({ tag, page: String(page), per_page: '100', order_by: 'created_at', order: 'desc' });
      const d = await this.request<{ results: Campaign[] | null; total: number }>('GET', `/api/campaigns?${q}`);
      out.push(...(d.results ?? []));
      if (!d.results?.length || out.length >= d.total) return out;
    }
  }

  campaign(id: number) {
    return this.request<Campaign>('GET', `/api/campaigns/${id}`);
  }

  deleteCampaign(id: number) {
    return this.request<unknown>('DELETE', `/api/campaigns/${id}`);
  }

  template(id: number) {
    return this.request<{ id: number; name: string; body: string }>('GET', `/api/templates/${id}`);
  }

  /** The list's own counts. listmonk caches these ("cache slow queries"), so they can be days old. */
  list(id: number) {
    return this.request<{ id: number; name: string; subscriber_count: number; subscriber_statuses?: Record<string, number> }>('GET', `/api/lists/${id}`);
  }

  /** How many of the list's subscribers have this subscription status, counted now (needs subscribers:get). */
  async count(listId: number, status: 'confirmed' | 'unconfirmed' | 'unsubscribed') {
    const q = new URLSearchParams({ list_id: String(listId), subscription_status: status, per_page: '1' });
    return (await this.request<{ total: number }>('GET', `/api/subscribers?${q}`)).total;
  }

  createCampaign(c: Record<string, unknown>) {
    return this.request<{ id: number; status: string }>('POST', '/api/campaigns', c);
  }

  archive(id: number, a: { archive: boolean; archive_template_id: number; archive_meta: Record<string, unknown>; archive_slug: string }) {
    return this.request<unknown>('PUT', `/api/campaigns/${id}/archive`, a);
  }

  /** Sends the campaign to these addresses now. They must be subscribers in listmonk. */
  test(id: number, c: Record<string, unknown>, emails: string[]) {
    return this.request<boolean>('POST', `/api/campaigns/${id}/test`, { ...c, subscribers: emails });
  }

  /** Clears the campaign's send time; listmonk turns a scheduled campaign back into a draft when it
   *  does. listmonk reads the update over the stored campaign, so the other fields keep their values,
   *  except the lists and attribs, which it needs again (attribs would be saved as JSON null). */
  unschedule(c: Campaign) {
    return this.request<Campaign>('PUT', `/api/campaigns/${c.id}`, { lists: (c.lists ?? []).map((l) => l.id), attribs: c.attribs ?? {}, send_at: null });
  }

  status(id: number, status: 'scheduled' | 'running' | 'draft') {
    return this.request<unknown>('PUT', `/api/campaigns/${id}/status`, { status });
  }
}
