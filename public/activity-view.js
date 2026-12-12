/* ---------- Activity: everything that went out, or tried to ----------
 * Read from what the server already records (activity.js): sends and posts
 * with who approved them, replies sent in another app and posts ticked as
 * posted. Nothing here sends anything.
 *
 * Built after the Component Library: Data Table (filter tabs with counts, a
 * search, a row that opens for the detail) and its Calendar's agenda (one
 * heading per day).
 */
(function () {
  const esc = (s) => escapeHtml(String(s == null ? '' : s));
  const TABS = [['all', 'All'], ['sent', 'Sent'], ['waiting', 'Waiting'], ['failed', 'Did not go out'], ['stopped', 'Stopped']];
  const STATUS = {
    published: ['Posted', 'good'], done: ['Sent', 'good'], hand: ['Sent by you', 'good'], scheduled: ['Scheduled', 'set'], pending: ['Waiting for your OK', 'todo'],
    running: ['Going out now', 'busy'], failed: ['Did not go out', 'bad'], cancelled: ['Cancelled', 'off'], rejected: ['Not approved', 'off'], expired: ['Ran out of time', 'off'],
    paused: ['Paused', 'off'], resumed: ['Back on', 'good'],
  };
  const STEP = {
    proposed: 'Prepared', prepared: 'Prepared by', approved: 'Approved', scheduled: 'Put on the calendar', rescheduled: 'Time changed', posting: 'Going out', sending: 'Going out',
    published: 'Posted', done: 'Sent', failed: 'Did not go out', cancelled: 'Cancelled', rejected: 'Not approved', expired: 'Ran out of time',
    'ad stopped': 'Ad stopped', 'ad continued': 'Ad continued', 'ad rejected': 'Meta did not allow it', 'ad finished': 'Ad finished',
  };
  const isAd = (x) => /^(Test ad|Ad): /.test(x.title); // boosts.js names them
  const time = (at) => new Date(at).toLocaleTimeString('en-MY', { hour: 'numeric', minute: '2-digit' });
  const full = (at) => new Date(at).toLocaleString('en-MY', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
  const dayKey = (at) => toLocalInput(Date.parse(at)).slice(0, 10);
  const who = (by) => (/owner/i.test(by || '') ? 'You' : by || '');
  function dayName(key) {
    const today = dayKey(new Date().toISOString());
    const before = dayKey(new Date(Date.now() - 864e5).toISOString());
    if (key === today) return 'Today';
    if (key === before) return 'Yesterday';
    const d = new Date(`${key}T00:00:00`);
    return d.toLocaleDateString('en-MY', { weekday: 'long', day: 'numeric', month: 'long', ...(d.getFullYear() === new Date().getFullYear() ? {} : { year: 'numeric' }) });
  }
  const appIcons = (x) => {
    if (x.kind === 'switch') return `<span class="act-ico">${licon(x.status === 'paused' ? 'pause' : 'play', 16)}</span>`;
    return [...new Set(x.apps.flatMap((a) => (a === 'gmail' ? ['gmail'] : postApps(/chat/i.test(a || '') ? String(a).replace(/ chat/i, '') : a))))].slice(0, 2).map((a) => brandIcon(a, 26)).join('');
  };

  function detailHtml(x) {
    const step = (s) => `<li><b>${esc(s.event === 'done' && isAd(x) ? 'Ad made' : STEP[s.event] || s.event)}</b><span>${esc(full(s.at))}</span>${['approved', 'prepared'].includes(s.event) && s.by ? `<em>${esc(who(s.by))}</em>` : ''}</li>`;
    const go = [
      ...x.links.map((u) => `<a class="secondary-btn" href="${esc(u)}" target="_blank" rel="noopener">${/instagram/.test(u) ? 'Open on Instagram' : 'Open on Facebook'}</a>`),
      x.post ? `<a class="secondary-btn" href="#/posts?open=${encodeURIComponent(x.post)}">Open the post</a>` : '',
      x.message ? '<a class="secondary-btn" href="#/inbox">Open Messages</a>' : '',
    ].filter(Boolean).join('');
    return `
      <div class="act-detail">
        ${x.scheduledAt ? `<p class="act-when">${licon('calendar-clock', 16)} <span>${esc(full(x.scheduledAt))}</span></p>` : ''}
        ${x.result && x.group !== 'waiting' ? `<p class="${x.group === 'failed' ? 'post-bad' : ''}">${esc(x.result)}</p>` : ''}
        ${x.preview ? `<pre class="act-text" data-no-i18n>${esc(x.preview)}</pre>` : ''}
        ${x.steps.length ? `<ol class="act-steps">${x.steps.map(step).join('')}</ol>` : ''}
        ${x.status === 'pending' && x.kind === 'send' ? `<div class="act-approve" data-action="${esc(x.id)}"><p class="ic-note">Loading the check…</p></div>` : ''}
        ${go ? `<div class="studio-row">${go}</div>` : ''}
      </div>`;
  }

  async function renderActivity(view) {
    const params = new URLSearchParams(location.hash.split('?')[1] || '');
    const client = state.activeClient;
    view.innerHTML = '<div class="hero hero-wide"><h1>Activity</h1></div><div class="empty-state">Loading...</div>';
    const { items } = await fetchJson(`/activity?client=${encodeURIComponent(client)}`);
    if (state.activeClient !== client || currentRoute() !== '/activity') return;
    const rows = items.map((x) => ({ links: [], steps: [], ...x }));
    let show = TABS.some(([k]) => k === params.get('show')) ? params.get('show') : 'all';
    let open = params.get('open') || '';
    let q = '';

    if (!rows.length) {
      view.innerHTML = `<div class="hero hero-wide"><h1>Activity</h1></div><div class="empty-big">${licon('send', 40)}<h3>Nothing has gone out yet</h3><a class="run-btn" href="#/posts">Go to Posts</a></div>`;
      return;
    }
    const n = (k) => (k === 'all' ? rows.length : rows.filter((x) => x.group === k).length);
    if (!n(show)) show = 'all';
    view.innerHTML = `
      <div class="hero hero-wide"><h1>Activity</h1></div>
      <div class="act-tools">
        <div class="ar-tabs" role="group" aria-label="Show">${TABS.filter(([k]) => n(k)).map(([k, label]) => `<button type="button" class="ar-tab" data-show="${k}"><span>${label}</span> <b>${n(k)}</b></button>`).join('')}</div>
        <label class="act-search">${licon('search', 17)}<input type="search" data-no-mic autocomplete="off" placeholder="Search" aria-label="Search activity"></label>
      </div>
      <div class="act-list"></div>`;
    const list = view.querySelector('.act-list');

    const rowHtml = (x, i) => {
      const [label, tone] = x.status === 'done' && isAd(x) ? ['Ad made', 'good'] : STATUS[x.status] || [x.status, 'off'];
      const isOpen = x.id === open;
      const more = Boolean(x.preview || x.result || x.steps.length || x.links.length || x.post || x.message);
      const by = x.approvedBy ? `<small><span>Approved by</span> <span>${esc(who(x.approvedBy))}</span></small>` : x.apps.length && x.kind === 'hand' ? `<small>${esc(x.apps.join(', '))}</small>` : '';
      return `
        <li class="act-row${isOpen ? ' is-open' : ''}${more ? '' : ' is-flat'}" data-id="${esc(x.id)}" style="--i:${i}">
          <button type="button" class="act-head" aria-expanded="${isOpen}"${more ? '' : ' disabled'}>
            <span class="post-apps">${appIcons(x)}</span>
            <span class="post-name"><b>${esc(x.title)}</b>${by}</span>
            <span class="post-state is-${tone}">${esc(label)}</span>
            <time>${esc(time(x.at))}</time>
            ${more ? licon('chevron-down', 18, 'post-chev') : '<span class="post-chev"></span>'}
          </button>
          ${isOpen ? detailHtml(x) : ''}
        </li>`;
    };
    let paint = function paint(animate) {
      view.querySelectorAll('[data-show]').forEach((b) => { const on = b.dataset.show === show; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
      const words = q.toLowerCase().split(/\s+/).filter(Boolean);
      const found = rows.filter((x) => (show === 'all' || x.group === show) && words.every((w) => `${x.title} ${x.apps.join(' ')} ${x.preview || ''}`.toLowerCase().includes(w)));
      const days = new Map();
      found.forEach((x) => { const k = dayKey(x.at); days.set(k, [...(days.get(k) || []), x]); });
      let i = 0;
      list.classList.toggle('is-in', Boolean(animate));
      list.innerHTML = [...days].map(([k, xs]) => `<section><h2 class="act-day">${esc(dayName(k))}</h2><ul>${xs.map((x) => rowHtml(x, i++)).join('')}</ul></section>`).join('')
        || '<div class="empty-state">Nothing found</div>';
    }
    // A waiting send, opened: its brand check and, for a manager or admin,
    // Approve or Not this time (a writer prepared it; a manager decides).
    async function fillApprove() {
      const box = list.querySelector('.act-approve');
      if (!box) return;
      let a;
      try { a = ((await fetchJson(`/actions?client=${encodeURIComponent(client)}`)).actions || []).find((y) => y.id === box.dataset.action); } catch (err) { a = null; }
      if (!a || a.status !== 'pending') { box.innerHTML = '<p class="ic-note">This is no longer waiting.</p>'; return; }
      const warn = (a.warnings || []).map((w) => `<li class="warn">! ${esc(w)}</li>`).join('');
      box.innerHTML = `
        ${a.proposedBy ? `<p class="ins-report-meta">Prepared by ${esc(a.proposedBy)}</p>` : ''}
        <ul class="sched-results">${warn || '<li class="good">✓ Brand check: nothing flagged</li>'}</ul>
        ${canApprove() ? `
          ${warn ? '<label class="approval-ack"><input type="checkbox" class="aa-ack"> I\'ve read the brand check and still want this to go out.</label>' : ''}
          ${a.signOff ? `<label class="approval-ack signoff-ack"><input type="checkbox" class="aa-sign"> ${esc(a.signOff)}</label>` : ''}
          <div class="approval-actions"><button type="button" class="confirm-btn aa-yes">Approve</button><button type="button" class="secondary-btn aa-no">Not this time</button></div>`
          : '<p class="ins-report-meta">Waiting for a manager to approve it.</p>'}`;
      const yes = box.querySelector('.aa-yes');
      if (!yes) return;
      const decide = async (decision) => {
        const ack = box.querySelector('.aa-ack'); const sign = box.querySelector('.aa-sign');
        if (decision === 'approve' && ack && !ack.checked) { showToast('Tick that you read the brand check.', 'error'); return; }
        if (decision === 'approve' && sign && !sign.checked) { showToast('Tick the sign-off box first.', 'error'); return; }
        yes.disabled = true;
        try {
          const out = await postDashboard(`/actions/${encodeURIComponent(a.id)}/decide`, { decision, confirm: true, acknowledgeWarnings: Boolean(ack && ack.checked), signedOff: Boolean(sign && sign.checked) });
          showToast(decision === 'reject' ? 'Not sent.' : (out.action.result || (out.action.status === 'scheduled' ? 'Approved. It goes out at its time.' : 'Approved.')), ['failed'].includes(out.action.status) ? 'error' : 'success');
          refreshApprovalsCount();
          renderActivity(view);
        } catch (err) { showToast(err.message, 'error'); yes.disabled = false; }
      };
      yes.addEventListener('click', () => decide('approve'));
      box.querySelector('.aa-no').addEventListener('click', () => decide('reject'));
    }
    const paintOld = paint;
    paint = (animate) => { paintOld(animate); fillApprove(); };
    paint(true);
    view.querySelector('.ar-tabs').addEventListener('click', (e) => { const b = e.target.closest('[data-show]'); if (b) { show = b.dataset.show; paint(true); } });
    view.querySelector('.act-search input').addEventListener('input', (e) => { q = e.target.value.trim(); paint(); });
    list.addEventListener('click', (e) => {
      const head = e.target.closest('.act-head');
      if (!head) return;
      const { id } = head.closest('.act-row').dataset;
      open = open === id ? '' : id;
      paint();
      const again = list.querySelector(`.act-row[data-id="${CSS.escape(id)}"] .act-head`);
      if (again) again.focus({ preventScroll: true });
    });
    const at = open && list.querySelector(`.act-row[data-id="${CSS.escape(open)}"]`);
    if (at) at.scrollIntoView({ block: 'center' });
  }

  window.renderActivity = renderActivity;
})();
