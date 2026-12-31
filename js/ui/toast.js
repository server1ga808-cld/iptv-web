// ─────────────────────────────────────────────────────────────────────────
// Toast notifications
// ─────────────────────────────────────────────────────────────────────────

let toastTimer = null;

/**
 * Show a toast message at the bottom of the screen.
 * @param {string} msg
 * @param {''|'error'|'success'} type
 * @param {number} durationMs
 */
export function showToast(msg, type = '', durationMs = 3000) {
  const el = document.getElementById('toast');
  if (!el) return;

  if (toastTimer) clearTimeout(toastTimer);

  el.className = 'toast';
  if (type) el.classList.add(type);
  el.textContent = msg;

  // Force reflow so the `show` transition always fires
  void el.offsetWidth;
  el.classList.add('show');

  toastTimer = setTimeout(() => {
    el.classList.remove('show');
    toastTimer = null;
  }, durationMs);
}
