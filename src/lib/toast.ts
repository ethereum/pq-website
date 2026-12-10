// A short message shown in the page's toast (#pqToast), then hidden again.
let toastTimer: number | undefined;
export function toast(message: string) {
  const el = document.getElementById('pqToast');
  if (!el) return;
  el.textContent = message;
  el.hidden = false;
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => (el.hidden = true), 2200);
}
