/* ---------- The bell: alerts for whoever needs to know ----------
 * After the Component Library's Activity Feed (a bell with an unread count,
 * events with times that keep themselves current) and DLMI Spare Parts'
 * notification bell. The list comes from GET /notices (notices.js): posted,
 * sent, did not go out → the owner and the worker who prepared it; a
 * worker's brand profile change → the owner. Opening the bell marks them read.
 * The count itself arrives with the menu counts (refreshMenuCounts).
 */
(function () {
  const esc = (s) => escapeHtml(String(s == null ? '' : s));
  let open = false;
  let last = { unread: 0, items: [] };
  let ticker = null;

  function ago(iso) {
    const s = Math.max(0, (Date.now() - Date.parse(iso)) / 1000);
    if (s < 60) return 'just now';
    if (s < 3600) return `${Math.floor(s / 60)} min ago`;
    if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
    if (s < 7 * 86400) return `${Math.floor(s / 86400)} d ago`;
    return new Date(iso).toLocaleDateString('en-MY', { day: 'numeric', month: 'short' });
  }

  const bellHtml = (where) => `
    <div class="bell" data-bell="${where}">
      <button type="button" class="icon-btn bell-btn" aria-haspopup="dialog" aria-expanded="false" aria-label="Alerts">
        ${licon('bell', where === 'side' ? 18 : 20)}<span class="bell-count" aria-hidden="true" hidden></span>
      </button>
    </div>`;

  function mount() {
    const side = document.querySelector('.side-top .side-toggle');
    if (side && !document.querySelector('[data-bell="side"]')) side.insertAdjacentHTML('beforebegin', bellHtml('side'));
    const bar = document.querySelector('.pagebar .theme-btn');
    if (bar && !document.querySelector('[data-bell="bar"]')) bar.insertAdjacentHTML('beforebegin', bellHtml('bar'));
    document.querySelectorAll('.bell-btn').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); toggle(b.closest('.bell')); }));
    document.addEventListener('click', (e) => { if (open && !e.target.closest('.bell-pop')) close(); });
    document.addEventListener('keydown', (e) => { if (open && e.key === 'Escape') close(true); });
    window.addEventListener('resize', () => { if (open) close(); });
  }

  // The unread count on both bells; pops when it changes.
  function paint(unread) {
    document.querySelectorAll('.bell-count').forEach((el) => {
      const n = Number(unread) || 0;
      if (el.textContent !== String(n)) {
        el.textContent = n > 9 ? '9+' : n;
        el.classList.remove('is-pop');
        void el.offsetWidth;
        el.classList.add('is-pop');
      }
      el.hidden = !n;
    });
    document.querySelectorAll('.bell-btn').forEach((b) => b.setAttribute('aria-label', unread ? `Alerts, ${unread > 9 ? '9+' : unread} new` : 'Alerts'));
  }

  function itemHtml(n, i) {
    return `<li style="--i:${Math.min(i, 8)}">
      <a class="bell-item tone-${esc(n.tone)}${n.unread ? ' is-new' : ''}" href="${esc(n.href)}">
        <span class="bell-ico">${licon(n.icon || 'bell', 16)}</span>
        <span class="bell-text">${esc(n.text)}<time data-at="${esc(n.at)}">${esc(ago(n.at))}</time></span>
        ${n.unread ? '<span class="bell-dot" aria-label="New"></span>' : ''}
      </a></li>`;
  }

  async function toggle(wrap) {
    if (open) { close(); return; }
    open = true;
    const btn = wrap.querySelector('.bell-btn');
    btn.setAttribute('aria-expanded', 'true');
    wrap.insertAdjacentHTML('beforeend', `<div class="bell-pop" role="dialog" aria-label="Alerts"><div class="bell-head"><b>Alerts</b></div><div class="bell-body" aria-busy="true"><p class="bell-empty">Loading…</p></div></div>`);
    // Fixed to the window, so the menu's own scrolling never clips it.
    const pop = wrap.querySelector('.bell-pop');
    const r = btn.getBoundingClientRect();
    const w = Math.min(340, window.innerWidth - 24);
    pop.style.top = `${r.bottom + 8}px`;
    pop.style.left = `${Math.max(12, Math.min(r.left, window.innerWidth - w - 12))}px`;
    const body = wrap.querySelector('.bell-body');
    try {
      last = await fetchJson(`/notices?client=${encodeURIComponent(state.activeClient)}`);
    } catch (err) { last = { unread: 0, items: [], error: true }; }
    if (!open) return;
    body.removeAttribute('aria-busy');
    body.innerHTML = last.error ? '<p class="bell-empty">Could not load the alerts. Try again.</p>'
      : last.items.length ? `<ul class="bell-list">${last.items.map(itemHtml).join('')}</ul>` : '<p class="bell-empty">Nothing new.</p>';
    body.querySelectorAll('.bell-item').forEach((a) => a.addEventListener('click', () => close()));
    // Times stay current while it is open.
    ticker = setInterval(() => body.querySelectorAll('time[data-at]').forEach((t) => { t.textContent = ago(t.dataset.at); }), 30000);
    if (last.unread) {
      postDashboard('/notices/read', {}).catch(() => {});
      paint(0);
    }
  }

  function close(focus) {
    open = false;
    clearInterval(ticker);
    document.querySelectorAll('.bell-pop').forEach((p) => {
      const btn = p.parentElement.querySelector('.bell-btn');
      btn.setAttribute('aria-expanded', 'false');
      if (focus) btn.focus();
      p.remove();
    });
  }

  window.NOTICES = { paint };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
  // New alerts arrive with the menu counts; read them again every minute.
  setInterval(() => { if (!document.hidden && typeof refreshMenuCounts === 'function') refreshMenuCounts(); }, 60000);
})();
