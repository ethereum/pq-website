// Scroll fade-in with a fallback: content is visible without this script. Only elements below the
// fold get the hidden starting state, and only once this has run; the observer reveals them as they
// scroll in, and everything is revealed after 1.5 s regardless.
export function initFade() {
  const armed: Element[] = [];
  document.querySelectorAll('.fade-in').forEach((el) => {
    if (el.getBoundingClientRect().top > innerHeight) {
      el.classList.add('fade-armed');
      armed.push(el);
    }
  });
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('visible'); io.unobserve(e.target); }
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });
  armed.forEach((el) => io.observe(el));
  setTimeout(() => { armed.forEach((el) => el.classList.add('visible')); io.disconnect(); }, 1500);
  initRise();
}

// Scroll rise: the same fallback (content is visible without this script, and only what is below
// the fold is armed), but each element comes up into place as it scrolls in, and it waits for that:
// nothing reveals it early. A `.rise` is one element; a `.rise-group` is a row or grid whose
// children come in one after another (global.css staggers them). Elements that scroll in together
// come in RISE_STEP apart, in the order they are in the page: a heading, its copy, then the items.
const RISE_STEP = 70; // ms; the same step global.css gives a group's children
function initRise() {
  const armed: HTMLElement[] = [];
  document.querySelectorAll<HTMLElement>('.rise, .rise-group').forEach((el) => {
    if (el.getBoundingClientRect().top > innerHeight) { el.classList.add('rise-armed'); armed.push(el); }
  });
  if (!armed.length) return;
  let free = 0; // when the next element may set off, so one batch follows on from the last
  const show = (els: HTMLElement[], io: IntersectionObserver) => {
    const now = performance.now();
    free = Math.max(free, now);
    els.sort((a, b) => armed.indexOf(a) - armed.indexOf(b)).forEach((el) => {
      el.style.setProperty('--rise-d', `${Math.round(free - now)}ms`);
      el.classList.add('visible');
      io.unobserve(el);
      free += RISE_STEP * (el.classList.contains('rise-group') ? Math.max(1, el.children.length) : 1);
    });
  };
  const io = new IntersectionObserver((entries) => show(entries.filter((e) => e.isIntersecting).map((e) => e.target as HTMLElement), io), { rootMargin: '0px 0px -60px 0px' });
  // A box with [data-rise-all] comes in as one piece: when 30% of it is on screen, the box and
  // then everything armed inside it, in order. (Its contents are not watched on their own: the
  // box would otherwise have come and gone before any of them was seen.)
  const boxes = armed.filter((el) => el.hasAttribute('data-rise-all'));
  const boxed = (el: HTMLElement) => boxes.some((box) => box !== el && box.contains(el));
  const all = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { const box = e.target as HTMLElement; show([box, ...armed.filter((el) => el !== box && box.contains(el))], all); }
  }, { threshold: 0.3 });
  armed.forEach((el) => { if (boxes.includes(el)) all.observe(el); else if (!boxed(el)) io.observe(el); });
}
