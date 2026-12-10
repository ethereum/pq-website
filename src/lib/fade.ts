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
}
