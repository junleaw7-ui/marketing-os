/* ---------- Light and dark theme ----------
 * From the Component Library's theme toggle (src/lib/theme-wipe.ts): the new
 * theme is revealed as a circle growing out of the button, with the View
 * Transitions API, 0.5 s on the library's expressive curve. It is a switch:
 * the knob slides between sun and moon, and its icon turns as it lands. Browsers without View Transitions, and reduced
 * motion, just switch. The choice is kept in this browser.
 */
(function () {
  const root = document.documentElement;
  const isDark = () => root.classList.contains('dark');
  const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function paintButton(btn) {
    const dark = isDark();
    const ico = btn.querySelector('.theme-ico');
    ico.innerHTML = licon(dark ? 'moon' : 'sun', 13);
    btn.setAttribute('aria-checked', String(dark));
    ico.classList.remove('is-swap');
    void ico.offsetWidth;
    ico.classList.add('is-swap');
  }

  function setTheme(dark) {
    root.classList.toggle('dark', dark);
    try { localStorage.setItem('theme', dark ? 'dark' : 'light'); } catch (err) { /* private mode */ }
  }

  function wipe(btn, commit) {
    if (!document.startViewTransition || reduced()) { commit(); return; }
    const box = btn.getBoundingClientRect();
    const x = box.left + box.width / 2;
    const y = box.top + box.height / 2;
    const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    root.dataset.vtWipe = '';
    const t = document.startViewTransition(commit);
    t.finished.finally(() => { delete root.dataset.vtWipe; });
    t.ready.then(() => {
      root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
        { duration: 500, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', pseudoElement: '::view-transition-new(root)' },
      );
    }).catch(() => {});
  }

  document.addEventListener('DOMContentLoaded', () => {
    // One in the menu, one in the bar shown while the menu is hidden.
    const btns = [...document.querySelectorAll('.theme-btn')];
    btns.forEach(paintButton);
    btns.forEach((btn) => btn.addEventListener('click', () => {
      const next = !isDark();
      wipe(btn, () => { setTheme(next); btns.forEach(paintButton); });
    }));
  });
})();
