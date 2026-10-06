// Progressive enhancement for the Cambridge agenda. The page is complete without this file;
// it adds the day tabs, room filter, search, "now"/"up next" state, deep links and copy-link buttons.
// Initial day/room/event state is already set on <html> by the inline script in the page head.
import { EVENT_WINDOW } from '../config/cambridge';

type RoomFilter = 'all' | 'elena' | 'sibilla';
const ROOM_FILTERS: RoomFilter[] = ['all', 'elena', 'sibilla'];
const ROOM_NAMES: Record<string, string> = { elena: 'Elena Hall', sibilla: 'Sibilla Room' };
const ROOM_STORAGE_KEY = 'pq-cambridge-room';
const TIMEZONE = 'Europe/London';

const html = document.documentElement;
const $ = <T extends Element>(sel: string, root: ParentNode = document) => root.querySelector<T>(sel);
const $$ = <T extends Element>(sel: string, root: ParentNode = document) => [...root.querySelectorAll<T>(sel)];

/** Current date (YYYY-MM-DD) and minutes since midnight in Cambridge, whatever the viewer's timezone. */
function londonNow(now = new Date()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: TIMEZONE, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    }).formatToParts(now).map((p) => [p.type, p.value]),
  );
  return { date: `${parts.year}-${parts.month}-${parts.day}`, minutes: Number(parts.hour) * 60 + Number(parts.minute) };
}

export function eventState(now = Date.now()): 'upcoming' | 'live' | 'over' {
  if (now > Date.parse(EVENT_WINDOW.end)) return 'over';
  if (now >= Date.parse(EVENT_WINDOW.start)) return 'live';
  return 'upcoming';
}

/**
 * Lower-cases, strips accents and folds styled letters (e.g. "𝔹itℤ" → "bitz"),
 * keeping a map back to the original indices for highlighting.
 */
function fold(text: string) {
  let out = '';
  const map: number[] = [];
  let i = 0;
  for (const char of text) {
    const folded = char.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    for (const ch of folded) { out += ch; map.push(i); }
    i += char.length;
  }
  return { out, map };
}

function highlight(el: HTMLElement, query: string): boolean {
  const original = el.dataset.text ?? (el.dataset.text = el.textContent ?? '');
  el.textContent = '';
  if (!query) { el.textContent = original; return false; }
  const { out, map } = fold(original);
  let from = 0;
  let cursor = 0;
  let found = false;
  while ((from = out.indexOf(query, from)) !== -1) {
    const start = map[from];
    const lastChar = map[from + query.length - 1];
    const end = lastChar + (original.codePointAt(lastChar)! > 0xffff ? 2 : 1);
    el.append(original.slice(cursor, start));
    const mark = document.createElement('mark');
    mark.className = 'ag-hl';
    mark.textContent = original.slice(start, end);
    el.append(mark);
    cursor = end;
    from += query.length;
    found = true;
  }
  el.append(original.slice(cursor));
  return found;
}

export function initAgenda() {
  const tabs = $$<HTMLButtonElement>('.ag-tab');
  const panels = $$<HTMLElement>('.ag-day');
  if (!tabs.length || !panels.length) return;

  const live = $<HTMLElement>('#agLive')!;
  const search = $<HTMLInputElement>('#agSearch')!;
  const clear = $<HTMLButtonElement>('#agSearchClear')!;
  const empty = $<HTMLElement>('#agEmpty')!;
  const jump = $<HTMLButtonElement>('#agJumpNow')!;
  const roomButtons = $$<HTMLButtonElement>('[data-room-filter]');

  const dayLabel = (id: string) => {
    const panel = document.getElementById(id);
    return panel?.querySelector('.ag-day-heading')?.textContent?.replace(/\s+/g, ' ').trim() ?? id;
  };
  const currentDay = () => html.dataset.agendaDay ?? panels[0].id;
  const currentRoom = () => (html.dataset.agendaRoom as RoomFilter) ?? 'all';
  const announce = (message: string) => { live.textContent = ''; window.setTimeout(() => { live.textContent = message; }, 50); };

  // ARIA wiring for the panels (they are plain sections when JavaScript is off).
  panels.forEach((panel) => {
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', `tab-${panel.id}`);
  });

  function writeUrl() {
    const url = new URL(location.href);
    url.searchParams.set('day', currentDay());
    if (currentRoom() === 'all') url.searchParams.delete('room');
    else url.searchParams.set('room', currentRoom());
    // Drop a deep link that points into a different day.
    if (url.hash && !url.hash.startsWith(`#${currentDay()}`) && url.hash !== '#agenda') url.hash = '';
    history.replaceState(history.state, '', url);
  }

  function visibleSessions(dayId = currentDay()) {
    return $$<HTMLElement>('.ag-session', document.getElementById(dayId)!).filter((el) => getComputedStyle(el).display !== 'none');
  }

  function syncTabs() {
    const day = currentDay();
    tabs.forEach((tab) => {
      const selected = tab.dataset.day === day;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
    });
    roomButtons.forEach((btn) => btn.setAttribute('aria-pressed', String(btn.dataset.roomFilter === currentRoom())));
  }

  function selectDay(id: string, { announceIt = true, focus = false } = {}) {
    if (!panels.some((p) => p.id === id)) return;
    html.dataset.agendaDay = id;
    syncTabs();
    writeUrl();
    updateEmptyState();
    if (focus) document.getElementById(`tab-${id}`)?.focus();
    if (announceIt) {
      const roomText = currentRoom() === 'all' ? '' : ` in ${ROOM_NAMES[currentRoom()]}`;
      announce(`Showing ${dayLabel(id)}: ${visibleSessions(id).length} sessions${roomText}.`);
    }
  }

  function selectRoom(room: RoomFilter) {
    html.dataset.agendaRoom = room;
    try { localStorage.setItem(ROOM_STORAGE_KEY, room); } catch { /* storage unavailable */ }
    syncTabs();
    writeUrl();
    updateEmptyState();
    const label = room === 'all' ? 'both rooms' : ROOM_NAMES[room];
    announce(`Showing ${label}: ${visibleSessions().length} sessions on ${dayLabel(currentDay())}.`);
  }

  // ---------- Tabs (with arrow-key navigation) ----------
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => selectDay(tab.dataset.day!));
    tab.addEventListener('keydown', (e) => {
      const keys: Record<string, number> = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 };
      if (!(e.key in keys)) return;
      e.preventDefault();
      const next = tabs[(keys[e.key] + tabs.length) % tabs.length];
      selectDay(next.dataset.day!, { focus: true });
    });
  });

  roomButtons.forEach((btn) => btn.addEventListener('click', () => selectRoom(btn.dataset.roomFilter as RoomFilter)));

  // ---------- Search ----------
  let searchTimer: number | undefined;
  function updateEmptyState() {
    const query = search.value.trim();
    empty.hidden = !query || visibleSessions().length > 0;
  }

  function runSearch(announceIt = true) {
    const query = fold(search.value.trim()).out;
    clear.hidden = !query;
    const counts = new Map<string, number>();
    $$<HTMLElement>('.ag-session').forEach((session) => {
      const fields = $$<HTMLElement>('[data-hl]', session);
      const matched = fields.map((f) => highlight(f, query)).some(Boolean);
      session.classList.toggle('is-filtered-out', Boolean(query) && !matched);
      if (matched) {
        const day = session.closest('.ag-day')!.id;
        counts.set(day, (counts.get(day) ?? 0) + 1);
      }
    });
    // Breaks always stay visible; just highlight dinner keynotes.
    $$<HTMLElement>('.ag-break [data-hl]').forEach((f) => highlight(f, query));
    tabs.forEach((tab) => {
      const badge = $<HTMLElement>('[data-count]', tab)!;
      badge.hidden = !query;
      badge.textContent = query ? String(counts.get(tab.dataset.day!) ?? 0) : '';
    });
    updateEmptyState();
    if (!announceIt) return;
    if (!query) { announce('Search cleared. Showing all sessions.'); return; }
    const here = visibleSessions().length;
    const total = [...counts.values()].reduce((a, b) => a + b, 0);
    announce(`${here} ${here === 1 ? 'session matches' : 'sessions match'} "${search.value.trim()}" on ${dayLabel(currentDay())}; ${total} across all days.`);
  }

  search.addEventListener('input', () => {
    window.clearTimeout(searchTimer);
    runSearch(false);
    searchTimer = window.setTimeout(() => runSearch(true), 400);
  });
  search.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && search.value) { search.value = ''; runSearch(); }
  });
  clear.addEventListener('click', () => { search.value = ''; runSearch(); search.focus(); });

  // ---------- Deep links ----------
  function revealHash(smooth: boolean) {
    const id = decodeURIComponent(location.hash.slice(1));
    const dayMatch = id.match(/^day-\d+/);
    if (!dayMatch) return;
    const target = document.getElementById(id);
    if (!target) return;
    if (dayMatch[0] !== currentDay()) selectDay(dayMatch[0], { announceIt: false });
    // A hidden session (room filter or search) should still be reachable from a shared link.
    if (target.classList.contains('ag-session')) {
      target.classList.remove('is-filtered-out');
      const room = target.dataset.room;
      if (currentRoom() !== 'all' && room !== currentRoom() && !target.hasAttribute('data-plenary')) selectRoom('all');
    }
    $$('.is-target').forEach((el) => el.classList.remove('is-target'));
    target.classList.add('is-target');
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({ behavior: smooth && !reduce ? 'smooth' : 'auto', block: 'start' });
  }
  window.addEventListener('hashchange', () => revealHash(true));

  // Copy-link buttons: copy the full URL; without clipboard access they still work as anchors.
  $$<HTMLAnchorElement>('.ag-link').forEach((link) => {
    link.addEventListener('click', async (e) => {
      const url = new URL(location.href);
      url.hash = link.hash;
      try {
        await navigator.clipboard.writeText(url.toString());
        e.preventDefault();
        history.replaceState(history.state, '', url);
        $$('.is-target').forEach((el) => el.classList.remove('is-target'));
        link.closest('.ag-item')?.classList.add('is-target');
        announce('Link copied.');
        link.setAttribute('title', 'Link copied');
        window.setTimeout(() => link.setAttribute('title', 'Copy link to this session'), 2000);
      } catch {
        /* fall through to normal anchor navigation */
      }
    });
  });

  // ---------- Now / up next (Europe/London, refreshed every minute) ----------
  function clearNow() {
    $$<HTMLElement>('.is-now, .is-next').forEach((el) => {
      el.classList.remove('is-now', 'is-next');
      const status = $<HTMLElement>('[data-status]', el);
      if (status) status.textContent = '';
    });
    jump.hidden = true;
  }

  function updateNow() {
    const state = eventState();
    html.dataset.event = state;
    clearNow();
    if (state !== 'live') return;

    const { date, minutes } = londonNow();
    const todayIndex = panels.findIndex((p) => p.dataset.date === date);
    if (todayIndex === -1) return;

    const items = $$<HTMLElement>('.ag-item', panels[todayIndex]);
    const current = items.filter((el) => Number(el.dataset.start) <= minutes && minutes < Number(el.dataset.end));
    current.forEach((el) => {
      el.classList.add('is-now');
      $<HTMLElement>('[data-status]', el)!.textContent = 'Happening now';
    });

    // Up next: the earliest sessions starting later today, or first thing on the next day.
    let next: HTMLElement[] = [];
    for (let i = todayIndex; i < panels.length && !next.length; i++) {
      const sessions = $$<HTMLElement>('.ag-session', panels[i]).filter((el) => i > todayIndex || Number(el.dataset.start) > minutes);
      const earliest = Math.min(...sessions.map((el) => Number(el.dataset.start)));
      next = sessions.filter((el) => Number(el.dataset.start) === earliest);
    }
    next.forEach((el) => {
      el.classList.add('is-next');
      $<HTMLElement>('[data-status]', el)!.textContent = 'Up next';
    });

    jump.hidden = !(current.length || next.length);
  }

  jump.addEventListener('click', () => {
    const target = $<HTMLElement>('.ag-item.is-now') ?? $<HTMLElement>('.ag-session.is-next');
    if (!target) return;
    const day = target.closest('.ag-day')!.id;
    if (day !== currentDay()) selectDay(day, { announceIt: false });
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    const focusTarget = $<HTMLElement>('.ag-link', target) ?? target;
    focusTarget.focus({ preventScroll: true });
  });

  function scheduleTick() {
    // Align updates to the start of each minute.
    window.setTimeout(() => { updateNow(); scheduleTick(); }, 60_000 - (Date.now() % 60_000) + 50);
  }

  // ---------- Boot ----------
  if (!ROOM_FILTERS.includes(currentRoom())) html.dataset.agendaRoom = 'all';
  syncTabs();
  updateNow();
  scheduleTick();
  if (location.hash) revealHash(false);
  // Only rewrite the URL once the visitor interacts, so the canonical address stays clean on first load.
}
