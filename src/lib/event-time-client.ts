// Recomputes the time-based state of scheduled items in the browser, on load, with the same rules as
// the build (src/lib/event-time.ts). Markup: an item carries data-when-start (and data-when-base,
// data-when-outcome, data-when-outcome-label); its state text sits in [data-when-state]. Items inside a
// [data-when-group="next"] container also get "Next" for the earliest one still to come.
import { timeState, nextIndex, type Timed, type TimeState } from './event-time';
import { ui } from './ui-text';

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/** The state cell's HTML: "Held" with a link to the outcome, or plain text. The words come from the
 *  page (ui-text.ts), so they are in the page's language. */
export function stateHtml(state: TimeState, label: string, item: Timed) {
  if (state === 'held' && item.outcome) return `${esc(ui('held'))}: <a href="${esc(item.outcome.url)}" target="_blank" rel="noopener">${esc(item.outcome.label)}</a>`;
  return esc(label);
}

function read(el: HTMLElement): Timed {
  const d = el.dataset;
  return { start: d.whenStart, outcome: d.whenOutcome ? { url: d.whenOutcome, label: d.tWhenOutcomeLabel ?? ui('outcome') } : undefined };
}

export function applyEventTime(now = Date.now(), root: ParentNode = document) {
  const items = [...root.querySelectorAll<HTMLElement>('[data-when-start]')];
  const groups = new Map<Element | null, HTMLElement[]>();
  for (const el of items) {
    const g = el.closest('[data-when-group="next"]');
    groups.set(g, [...(groups.get(g) ?? []), el]);
  }
  for (const [g, els] of groups) {
    const timed = els.map(read);
    const next = g ? nextIndex(timed, now) : -1;
    els.forEach((el, i) => {
      const state = timeState(timed[i], now);
      const label = state === 'held' ? ui('held') : state === 'passed' ? ui('passed') : i === next ? ui('next') : el.dataset.tWhenBase ?? '';
      el.dataset.whenNow = state;
      const cell = el.querySelector<HTMLElement>('[data-when-state]');
      if (cell) {
        const html = stateHtml(state, label, timed[i]);
        if (cell.innerHTML !== html) cell.innerHTML = html;
      }
    });
  }
  document.dispatchEvent(new CustomEvent('when:applied'));
}
