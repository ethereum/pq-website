// "Refresh agenda" button: asks the refresh-agenda Netlify Function to rebuild the site from the
// Google Sheet, waits for the new build, then offers to show it (refreshing the offline copy too).
const POLL_EVERY_MS = 10_000;
const GIVE_UP_AFTER_MS = 4 * 60_000;

export function initAgendaRefresh() {
  const button = document.getElementById('agRefresh') as HTMLButtonElement | null;
  const status = document.getElementById('agRefreshStatus');
  const reload = document.getElementById('agRefreshReload') as HTMLButtonElement | null;
  const builtAt = document.getElementById('agenda')?.dataset.builtAt;
  if (!button || !status || !reload) return;

  const say = (text: string) => { status.textContent = text; };
  const syncOnline = () => {
    if (button.classList.contains('is-busy')) return;
    button.disabled = !navigator.onLine;
    button.title = navigator.onLine ? '' : 'Needs a connection';
  };
  window.addEventListener('online', syncOnline);
  window.addEventListener('offline', syncOnline);
  syncOnline();

  const busy = (on: boolean) => {
    button.classList.toggle('is-busy', on);
    button.disabled = on || !navigator.onLine;
  };

  async function waitForNewBuild() {
    const started = Date.now();
    while (Date.now() - started < GIVE_UP_AFTER_MS) {
      await new Promise((r) => setTimeout(r, POLL_EVERY_MS));
      try {
        const res = await fetch('/agenda-source.json', { cache: 'no-store' });
        const info = await res.json();
        if (info.builtAt && info.builtAt !== builtAt) return true;
      } catch { /* keep waiting */ }
    }
    return false;
  }

  button.addEventListener('click', async () => {
    busy(true);
    reload.hidden = true;
    say('Checking the sheet…');
    try {
      const res = await fetch('/api/refresh-agenda', { method: 'POST' });
      const body = await res.json().catch(() => null);
      if (!body) {
        // No refresh function here (e.g. a local build): it only runs on the Netlify site.
        say(res.status === 404 ? 'Refreshing only works on pq.ethereum.org.' : "Couldn't refresh the agenda. Please try again.");
        return;
      }
      say(body.message ?? "Couldn't refresh the agenda. Please try again.");
      if (body.status === 'triggered' || body.status === 'already-triggered') {
        if (await waitForNewBuild()) {
          say('The agenda has been updated.');
          reload.hidden = false;
        } else {
          say('Still updating. Reload the page in a minute.');
        }
      }
    } catch {
      say("Couldn't reach the server. Check your connection and try again.");
    } finally {
      busy(false);
    }
  });

  reload.addEventListener('click', async () => {
    // The offline copy is served stale-while-revalidate, so store the fresh page before reloading.
    try {
      const key = location.pathname.endsWith('/') ? location.pathname : `${location.pathname}/`;
      const fresh = await fetch(key, { cache: 'no-store' });
      if (fresh.ok && 'caches' in window) {
        const names = (await caches.keys()).filter((n) => n.startsWith('pq-pages-'));
        await Promise.all(names.map(async (n) => (await caches.open(n)).put(key, fresh.clone())));
      }
    } catch { /* reload anyway */ }
    location.reload();
  });
}
