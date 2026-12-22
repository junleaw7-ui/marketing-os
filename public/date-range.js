/* One date control for every page with numbers (15 Dec 2026): the quick
 * choices with the real dates always showing beside them. The dates open a
 * calendar: click the first day, then the last, or type them. Used by Inbox
 * overview, Insights and Ads.
 *
 * 23 Dec 2026 (the owner's choice: "30 days, this month and last month are
 * almost the same"): the bar has only Last 7, 30 and 90 days. This month,
 * Last month and the quarters are shortcuts inside the dates button, which
 * lights up and names the one picked ("Last month · 1–30 Nov 2026").
 *
 * Calendar after the Component Library's Date Picker (the same one as
 * date-picker.js), with two months and a range. The quick choices are worked
 * out here only to show their dates; the numbers always use the server's own
 * (ranges.js), by the same rules.
 *
 * q is the page's own query: { period, since, until, compare, cSince, cUntil }. */
(function () {
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const LABEL = { last_7: 'Last 7 days', last_30: 'Last 30 days', last_90: 'Last 90 days', this_month: 'This month', last_month: 'Last month', this_quarter: 'This quarter', last_quarter: 'Last quarter' };
  const pad = (n) => String(n).padStart(2, '0');
  const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const day = (s) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; };
  const plus = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const days = (a, b) => Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 86400000) + 1;
  const today = () => { const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate()); };

  function rangeOf(q) {
    const t = today();
    const qs = new Date(t.getFullYear(), t.getMonth() - (t.getMonth() % 3), 1);
    const [a, b] = {
      last_7: [plus(t, -6), t], last_30: [plus(t, -29), t], last_90: [plus(t, -89), t],
      this_month: [new Date(t.getFullYear(), t.getMonth(), 1), t],
      last_month: [new Date(t.getFullYear(), t.getMonth() - 1, 1), new Date(t.getFullYear(), t.getMonth(), 0)],
      this_quarter: [qs, t],
      last_quarter: [new Date(qs.getFullYear(), qs.getMonth() - 3, 1), new Date(qs.getFullYear(), qs.getMonth(), 0)],
    }[q.period] || [day(q.since), day(q.until)];
    return { a, b };
  }
  function label(a, b) {
    if (!a || !b) return 'Pick dates';
    const dm = (d) => `${d.getDate()} ${MON[d.getMonth()]}`;
    if (iso(a) === iso(b)) return `${dm(a)} ${a.getFullYear()}`;
    if (a.getFullYear() !== b.getFullYear()) return `${dm(a)} ${a.getFullYear()} – ${dm(b)} ${b.getFullYear()}`;
    return a.getMonth() === b.getMonth() ? `${a.getDate()}–${dm(b)} ${b.getFullYear()}` : `${dm(a)} – ${dm(b)} ${b.getFullYear()}`;
  }
  const QUICK = ['last_7', 'last_30', 'last_90'];
  const SHORTCUTS = ['this_month', 'last_month', 'this_quarter', 'last_quarter'];
  const button = (which, a, b, on, { named = '', shortcuts = [] } = {}) => `<span class="rg-wrap"><button type="button" class="rg-btn${on ? ' on' : ''}" data-rg="${which}"${shortcuts.length ? ` data-rg-short="${shortcuts.join(',')}"` : ''} aria-haspopup="dialog" aria-expanded="false" title="Pick dates">${licon('calendar-range', 16)}<span>${named ? `<b>${named}</b> · ` : ''}${label(a, b)}</span>${licon('chevron-down', 14)}</button></span>`;

  // periods: the shortcuts this page offers inside the dates button (the
  // three quick choices are on every page).
  function html(q, { periods = ['this_month', 'last_month', 'this_quarter', 'last_quarter'], compare = false } = {}) {
    const r = rangeOf(q);
    const shortcuts = periods.filter((p) => SHORTCUTS.includes(p));
    const quick = QUICK.includes(q.period);
    return `
      <div class="results-bar rg-bar">
        <div class="rg-main">
          <div class="filter-tabs" role="group" aria-label="Quick dates">${QUICK.map((p) => `<button type="button" class="filter-tab${q.period === p ? ' active' : ''}" data-rg-p="${p}" aria-pressed="${q.period === p}">${LABEL[p]}</button>`).join('')}</div>
          ${button('main', r.a, r.b, !quick, { named: LABEL[q.period] && !quick ? LABEL[q.period] : '', shortcuts })}
        </div>
        ${compare ? `<div class="rg-cmp"><label class="range-compare">Compare with
          <select data-rg-cmp>
            <option value="previous"${q.compare === 'previous' ? ' selected' : ''}>Previous period</option>
            <option value="custom"${q.compare === 'custom' ? ' selected' : ''}>Custom range</option>
            <option value="none"${q.compare === 'none' ? ' selected' : ''}>No comparison</option>
          </select></label>${q.compare === 'custom' ? button('cmp', day(q.cSince), day(q.cUntil), true) : ''}</div>` : ''}
      </div>`;
  }

  let shut = null; // closes the open calendar
  function openCal(btn, from, to, onUse, { shortcuts = [], current = '', onPeriod = null } = {}) {
    if (shut) shut();
    const max = today();
    let a = from; let b = to; let hover = null;
    // The month on the right is the one the range ends in.
    let view = new Date((b || max).getFullYear(), (b || max).getMonth() - 1, 1);
    const pop = document.createElement('div');
    pop.className = 'rg-pop';
    pop.setAttribute('role', 'dialog');
    pop.setAttribute('aria-label', 'Pick dates');
    pop.innerHTML = `
      ${shortcuts.length && onPeriod ? `<div class="rg-short" role="group" aria-label="Shortcuts">${shortcuts.map((p) => {
    const r = rangeOf({ period: p });
    return `<button type="button" class="rg-chip${current === p ? ' on' : ''}" data-rg-sc="${p}" aria-pressed="${current === p}"><b>${LABEL[p]}</b><small>${label(r.a, r.b)}</small></button>`;
  }).join('')}</div>` : ''}
      <div class="rg-typed"><label>From <input type="date" data-rg-a max="${iso(max)}"></label><label>To <input type="date" data-rg-b max="${iso(max)}"></label></div>
      <div class="rg-months"></div>
      <footer class="rg-foot"><span class="rg-count" aria-live="polite"></span><button type="button" class="run-btn" data-rg-use>Show these dates</button></footer>`;
    btn.parentElement.appendChild(pop);
    btn.setAttribute('aria-expanded', 'true');
    const months = pop.querySelector('.rg-months');
    const inA = pop.querySelector('[data-rg-a]');
    const inB = pop.querySelector('[data-rg-b]');
    const use = pop.querySelector('[data-rg-use]');

    const paint = () => {
      const end = b || (a && hover) || a;
      const [lo, hi] = a && end ? (a <= end ? [a, end] : [end, a]) : [null, null];
      months.querySelectorAll('.dtp-day[data-d]').forEach((el) => {
        const d = day(el.dataset.d);
        const edge = lo && (+d === +lo || +d === +hi);
        el.classList.toggle('is-sel', Boolean(edge));
        el.classList.toggle('is-in', Boolean(lo && d > lo && d < hi));
        el.setAttribute('aria-pressed', String(Boolean(edge)));
      });
      pop.querySelector('.rg-count').textContent = a && b ? `${days(a, b)} day${days(a, b) === 1 ? '' : 's'}` : a ? 'Now pick the last day' : 'Pick the first day';
      use.disabled = !(a && b);
    };
    const typed = () => { inA.value = a ? iso(a) : ''; inB.value = b ? iso(b) : ''; };
    const month = (m, side) => {
      const first = (m.getDay() + 6) % 7; // weeks start on Monday
      const n = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate();
      const last = m.getFullYear() === max.getFullYear() && m.getMonth() === max.getMonth();
      return `<div class="rg-month is-${side}">
        <div class="dtp-cal-nav">
          <button type="button" class="dtp-nav-btn rg-prev" data-rg-nav="-1" aria-label="Month before">${licon('chevron-left', 16)}</button>
          <span class="dtp-cal-title">${MON[m.getMonth()]} ${m.getFullYear()}</span>
          <button type="button" class="dtp-nav-btn rg-next" data-rg-nav="1" aria-label="Month after"${last ? ' disabled' : ''}>${licon('chevron-right', 16)}</button>
        </div>
        <div class="dtp-wdays">${['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((w) => `<span>${w}</span>`).join('')}</div>
        <div class="dtp-days">${'<span></span>'.repeat(first)}${Array.from({ length: n }, (_, i) => {
    const d = new Date(m.getFullYear(), m.getMonth(), i + 1);
    return `<button type="button" class="dtp-day${+d === +max ? ' is-today' : ''}" data-d="${iso(d)}"${d > max ? ' disabled' : ''}>${i + 1}</button>`;
  }).join('')}</div>
      </div>`;
    };
    const draw = () => {
      months.innerHTML = month(view, 'left') + month(new Date(view.getFullYear(), view.getMonth() + 1, 1), 'right');
      paint();
    };
    const close = (back) => {
      if (shut !== closeMe) return;
      shut = null;
      document.removeEventListener('mousedown', outside);
      document.removeEventListener('keydown', key, true);
      pop.remove();
      if (btn.isConnected) { btn.setAttribute('aria-expanded', 'false'); if (back) btn.focus(); }
    };
    const closeMe = () => close(false);
    const outside = (e) => { if (!btn.parentElement || !btn.parentElement.contains(e.target)) close(false); };
    const key = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(true); } };
    shut = closeMe;
    document.addEventListener('mousedown', outside);
    document.addEventListener('keydown', key, true);

    months.addEventListener('click', (e) => {
      const nav = e.target.closest('[data-rg-nav]');
      if (nav) {
        view = new Date(view.getFullYear(), view.getMonth() + Number(nav.dataset.rgNav), 1);
        draw();
        const again = months.querySelector(`.rg-month:not([hidden]) [data-rg-nav="${nav.dataset.rgNav}"]:not([disabled])`);
        if (again && again.offsetParent) again.focus();
        return;
      }
      const el = e.target.closest('[data-d]');
      if (!el) return;
      const d = day(el.dataset.d);
      // First click starts again; the second closes the range, either way round.
      if (!a || b) { a = d; b = null; } else if (d < a) { b = a; a = d; } else b = d;
      hover = null;
      typed();
      paint();
    });
    months.addEventListener('mouseover', (e) => {
      const el = e.target.closest('[data-d]');
      if (!el || !a || b) return;
      hover = day(el.dataset.d);
      paint();
    });
    const fromTyped = () => {
      a = day(inA.value); b = day(inB.value);
      if (a && a > max) a = null;
      if (b && b > max) b = null;
      if (a && b && a > b) [a, b] = [b, a];
      if (b) view = new Date(b.getFullYear(), b.getMonth() - 1, 1);
      draw();
    };
    inA.addEventListener('change', fromTyped);
    inB.addEventListener('change', fromTyped);
    use.addEventListener('click', () => { if (a && b) { const s = iso(a); const u = iso(b); close(false); onUse(s, u); } });
    pop.querySelectorAll('[data-rg-sc]').forEach((c) => c.addEventListener('click', () => { close(false); onPeriod(c.dataset.rgSc); }));
    typed();
    draw();
    // Keep it on the screen when the button sits at the right.
    const over = pop.getBoundingClientRect().right - (document.documentElement.clientWidth - 12);
    if (over > 0) pop.style.left = `${-over}px`;
    inA.focus({ preventScroll: true });
  }

  function bind(root, q, rerender) {
    const bar = root.querySelector('.rg-bar');
    if (!bar) return;
    bar.querySelectorAll('[data-rg-p]').forEach((b) => b.addEventListener('click', () => { q.period = b.dataset.rgP; rerender(); }));
    const main = bar.querySelector('[data-rg="main"]');
    const toggle = (btn, go) => btn.addEventListener('click', () => { if (btn.getAttribute('aria-expanded') === 'true') shut(); else go(); });
    toggle(main, () => {
      const r = rangeOf(q);
      const shortcuts = (main.dataset.rgShort || '').split(',').filter(Boolean);
      openCal(main, r.a, r.b, (s, u) => { q.period = 'custom'; q.since = s; q.until = u; rerender(); },
        { shortcuts, current: q.period, onPeriod: (p) => { q.period = p; rerender(); } });
    });
    const cmp = bar.querySelector('[data-rg-cmp]');
    if (cmp) cmp.addEventListener('change', () => {
      q.compare = cmp.value;
      // Starts from the same number of days just before, to change from there.
      if (q.compare === 'custom' && !(q.cSince && q.cUntil)) {
        const r = rangeOf(q);
        if (r.a && r.b) { q.cUntil = iso(plus(r.a, -1)); q.cSince = iso(plus(r.a, -days(r.a, r.b))); }
      }
      rerender();
    });
    const c = bar.querySelector('[data-rg="cmp"]');
    if (c) toggle(c, () => openCal(c, day(q.cSince), day(q.cUntil), (s, u) => { q.cSince = s; q.cUntil = u; rerender(); }));
  }

  window.DATE_RANGE = { html, bind, rangeOf, label };
}());
