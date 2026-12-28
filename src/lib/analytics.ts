// Matomo events for the browser (site 45), on top of the page view, link tracking and heartbeat set
// in BaseLayout. Every call goes through track(), which does nothing when the Matomo snippet is not
// on the page (previews, local builds, noindex pages other than the arcade), so this file is safe to load everywhere.
// Events carry no personal data: paths and fragments only, never query strings or typed text.
//
//   category  action               name
//   click     <section id> | nav | footer | page   link: pathname + hash; [data-track] button: its value
//   faq       open                 the item's id (q-<slug>), or its question (80 characters)
//   scroll    section              the homepage section's id, once per section per page view
//   newsletter subscribe           the form and the page's path ("prompt /updates/"), when a sign-up
//                                  form's request is accepted (Subscribe.astro; an address already on
//                                  the list counts too). Forms: footer, banner, card, prompt
//   newsletter prompt shown        the page's path, the first time the corner prompt shows in a page view
//   newsletter prompt closed       the page's path, when the reader closes it (SubscribePrompt.astro)
//   arcade    open                 the game's id (towers = Q-Day, relock, defender), each time its dialog opens
//                                  from the cabinet (arcade.astro). An open, not a run: "How to play" can come
//                                  first, and Play again inside a game is not counted

type Paq = unknown[][];
declare global {
  interface Window { _paq?: Paq }
}

export function track(category: string, action: string, name?: string) {
  const paq = window._paq;
  if (!paq) return;
  paq.push(name === undefined ? ['trackEvent', category, action] : ['trackEvent', category, action, name]);
}

/** Where on the page an element sits: its section's id, or the nav or footer. */
function area(el: Element): string {
  const section = el.closest('section[id]');
  if (section) return section.id;
  if (el.closest('nav, header')) return 'nav';
  if (el.closest('footer')) return 'footer';
  return 'page';
}

function onClick(e: MouseEvent) {
  const target = e.target as Element | null;
  if (!target) return;

  const faq = target.closest<HTMLButtonElement>('.faq-question');
  if (faq && location.pathname.startsWith('/faq')) {
    // Read before the page's own handler toggles it (this listener runs in the capture phase).
    if (faq.getAttribute('aria-expanded') !== 'true') {
      const item = faq.closest<HTMLElement>('.faq-item');
      track('faq', 'open', item?.id || (faq.textContent ?? '').trim().slice(0, 80));
    }
    return;
  }

  const button = target.closest<HTMLElement>('[data-track]');
  if (button) {
    track('click', area(button), button.dataset.track || undefined);
    return;
  }

  const link = target.closest<HTMLAnchorElement>('a[href]');
  if (!link) return;
  let url: URL;
  try {
    url = new URL(link.href, location.href);
  } catch {
    return;
  }
  // Outlinks and downloads are Matomo's own link tracking (enableLinkTracking).
  if (url.origin !== location.origin) return;
  track('click', area(link), url.pathname + url.hash);
}

/** Homepage scroll depth: a section counts once its top passes the middle of the screen. */
function watchSections() {
  if (location.pathname !== '/' || !('IntersectionObserver' in window)) return;
  const seen = new Set<string>();
  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const id = (entry.target as HTMLElement).id;
        if (!entry.isIntersecting || seen.has(id)) continue;
        seen.add(id);
        io.unobserve(entry.target);
        track('scroll', 'section', id);
      }
    },
    { rootMargin: '0px 0px -50% 0px' },
  );
  document.querySelectorAll('section[id]').forEach((s) => io.observe(s));
}

document.addEventListener('click', onClick, { capture: true });
watchSections();
