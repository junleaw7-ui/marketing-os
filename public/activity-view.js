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

  const PERIODS = [['all', 'All'], ['this-month', 'This month'], ['last-month', 'Last month'], ['last-7', 'Last 7 days'], ['last-30', 'Last 30 days']];
  function periodRange(k) {
    const now = new Date();
    if (k === 'this-month') return [new Date(now.getFullYear(), now.getMonth(), 1).getTime(), Infinity];
    if (k === 'last-month') return [new Date(now.getFullYear(), now.getMonth() - 1, 1).getTime(), new Date(now.getFullYear(), now.getMonth(), 1).getTime()];
    if (k === 'last-7') return [Date.now() - 7 * 864e5, Infinity];
    if (k === 'last-30') return [Date.now() - 30 * 864e5, Infinity];
    return [0, 0];
  }
  const preparedBy = (x) => { const s = x.steps.find((st) => st.event === 'prepared'); return s && s.by ? who(s.by) : ''; };

  /* ---- The printable report ----
   * After DLMI Spare Parts' audit report: a summary, every row on screen,
   * and lines to sign. Opened in its own window and printed (or saved as a
   * PDF) from the browser. Only what was recorded is in it. */
  function printReport(found, periodLabel) {
    const biz = (document.getElementById('profile-name') || {}).textContent || 'Marketing OS';
    const count = (g) => found.filter((x) => x.group === g).length;
    const made = new Date().toLocaleString('en-MY', { day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit' });
    const me = state.team && state.team.me && !state.team.me.solo ? state.team.me.name : '';
    const range = found.length ? `${new Date(found[found.length - 1].at).toLocaleDateString('en-MY', { day: 'numeric', month: 'short', year: 'numeric' })} – ${new Date(found[0].at).toLocaleDateString('en-MY', { day: 'numeric', month: 'short', year: 'numeric' })}` : '';
    const doc = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Activity report · ${esc(biz)}</title>
      <style>
        body{font:13px/1.45 system-ui,-apple-system,"Segoe UI",sans-serif;color:#161514;margin:32px}
        h1{font-size:22px;margin:0 0 2px}p.meta{margin:0 0 18px;color:#6b665e}
        .sum{display:flex;gap:10px;margin:0 0 18px}.sum div{flex:1;border:1px solid #e3ddd0;border-radius:8px;padding:8px 10px}.sum b{display:block;font-size:20px}
        table{width:100%;border-collapse:collapse}th,td{text-align:left;vertical-align:top;padding:6px 8px;border-bottom:1px solid #e3ddd0}th{font-size:11px;text-transform:uppercase;letter-spacing:.04em;color:#6b665e}
        td.st{white-space:nowrap}tr{break-inside:avoid}
        .sign{display:flex;gap:40px;margin-top:40px}.sign div{flex:1;border-top:1px solid #161514;padding-top:6px;color:#6b665e}
        @media print{body{margin:12mm}button{display:none}}
      </style></head><body>
      <h1>Activity report · ${esc(biz)}</h1>
      <p class="meta">${esc(periodLabel)}${range ? ` · ${esc(range)}` : ''} · made ${esc(made)}${me ? ` by ${esc(me)}` : ''} · from Marketing OS's own records</p>
      <div class="sum"><div><b>${count('sent')}</b>Sent or posted</div><div><b>${count('waiting')}</b>Waiting</div><div><b>${count('failed')}</b>Did not go out</div><div><b>${count('stopped')}</b>Stopped</div></div>
      <table><thead><tr><th>Date</th><th>What</th><th>Apps</th><th>Status</th><th>Prepared by</th><th>Approved by</th></tr></thead><tbody>
      ${found.map((x) => `<tr><td>${esc(full(x.at))}</td><td>${esc(x.title)}${x.result && x.group === 'failed' ? `<br><small>${esc(x.result)}</small>` : ''}</td><td>${esc(x.apps.join(', '))}</td><td class="st">${esc((STATUS[x.status] || [x.status])[0])}</td><td>${esc(preparedBy(x))}</td><td>${esc(x.approvedBy ? who(x.approvedBy) : '')}</td></tr>`).join('')}
      </tbody></table>
      <div class="sign"><div>Checked by</div><div>Signature</div><div>Date</div></div>
      <script>window.onload=function(){window.print()}<\/script></body></html>`;
    const w = window.open('', '_blank');
    if (!w) { showToast('Allow pop-ups for Marketing OS to print the report.', 'error'); return; }
    w.document.open();
    w.document.write(doc);
    w.document.close();
  }

  // A waiting send: its brand check, then Approve or Not this time. Used on
  // its Activity line and over Home (whole: with the words that go out).
  async function mountApprove(box, id, client, done, { whole = false } = {}) {
    let a;
    try { a = ((await fetchJson(`/actions?client=${encodeURIComponent(client)}`)).actions || []).find((y) => y.id === id); } catch (err) { a = null; }
    if (!a || a.status !== 'pending') { box.innerHTML = '<p class="ic-note">This is no longer waiting.</p>'; return; }
    const warn = (a.warnings || []).map((w) => `<li class="warn">! ${esc(w)}</li>`).join('');
    const what = whole ? `<div class="sched-summary">${esc(a.summary || '')}</div>${a.preview ? `<div class="approval-preview-label">Exactly what will go out</div><pre class="approval-preview" data-no-i18n>${esc(a.preview)}</pre>` : ''}` : '';
    box.innerHTML = `
      ${what}
      ${a.proposedBy ? `<p class="ins-report-meta">Prepared by ${esc(a.proposedBy)}</p>` : ''}
      <ul class="sched-results">${warn || '<li class="good">✓ Brand check: nothing flagged</li>'}</ul>
      ${warn ? '<label class="approval-ack"><input type="checkbox" class="aa-ack"> I\'ve read the brand check and still want this to go out.</label>' : ''}
      ${a.signOff ? `<label class="approval-ack signoff-ack"><input type="checkbox" class="aa-sign"> ${esc(a.signOff)}</label>` : ''}
      <div class="approval-actions"><button type="button" class="confirm-btn aa-yes">${workerAsks(a) ? (a.askedOwner ? 'Waiting for the owner' : 'Ask the owner') : 'Approve'}</button>${workerAsks(a) && a.askedOwner ? '' : '<button type="button" class="secondary-btn aa-no">Not this time</button>'}</div>
      <div class="aa-back" hidden><label class="field-label" for="aa-why-${esc(a.id)}">Why? ${esc(String(a.proposedBy || '').replace(/\s*\([^)]*\)$/, ''))} sees this and can change it and ask again.</label><textarea id="aa-why-${esc(a.id)}" class="aa-why" rows="2" maxlength="300"></textarea><div class="approval-actions"><button type="button" class="confirm-btn aa-send-back">Send back</button></div></div>`;
    const yes = box.querySelector('.aa-yes');
    const sentBackTo = a.ownerApproves && a.proposedBy && !/^owner\b/i.test(a.proposedBy) && !workerAsks(a) ? String(a.proposedBy).replace(/\s*\([^)]*\)$/, '') : '';
    // A worker's post or ad goes to the owner (19 Dec 2026).
    if (workerAsks(a)) {
      if (a.askedOwner) { yes.disabled = true; return; }
      yes.addEventListener('click', async () => {
        yes.disabled = true;
        try { await askOwnerFor(a.id); done(); } catch (err) { showToast(err.message, 'error'); yes.disabled = false; }
      });
      const no = box.querySelector('.aa-no');
      if (no) no.addEventListener('click', () => decide('reject'));
    }
    const decide = async (decision) => {
      const ack = box.querySelector('.aa-ack'); const sign = box.querySelector('.aa-sign');
      if (decision === 'approve' && ack && !ack.checked) { showToast('Tick that you read the brand check.', 'error'); return; }
      if (decision === 'approve' && sign && !sign.checked) { showToast('Tick the sign-off box first.', 'error'); return; }
      yes.disabled = true;
      try {
        const reason = (box.querySelector('.aa-why') || {}).value || '';
        const out = await postDashboard(`/actions/${encodeURIComponent(a.id)}/decide`, { decision, confirm: true, reason, acknowledgeWarnings: Boolean(ack && ack.checked), signedOff: Boolean(sign && sign.checked) });
        showToast(decision === 'reject' ? (sentBackTo ? `Sent back to ${sentBackTo}.` : 'Not sent.') : (out.action.result || (out.action.status === 'scheduled' ? 'Approved. It goes out at its time.' : 'Approved.')), ['failed'].includes(out.action.status) ? 'error' : 'success');
        refreshMenuCounts();
        done();
      } catch (err) { showToast(err.message, 'error'); yes.disabled = false; }
    };
    if (workerAsks(a)) return;
    yes.addEventListener('click', () => decide('approve'));
    // The owner says no to a worker's post: it goes back with a reason.
    box.querySelector('.aa-no').addEventListener('click', () => {
      if (!sentBackTo) { decide('reject'); return; }
      const back = box.querySelector('.aa-back');
      back.hidden = false;
      back.querySelector('.aa-why').focus();
    });
    box.querySelector('.aa-send-back').addEventListener('click', () => decide('reject'));
  }
  // The same, over the page it was opened from (Home).
  function openApproval(id, done) {
    const m = openModal({ title: 'Look and approve', size: 'md', html: '<div class="act-approve"><p class="ic-note">Loading the check…</p></div>' });
    mountApprove(m.body.querySelector('.act-approve'), id, state.activeClient, () => { m.close(); done(); }, { whole: true });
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
    let period = 'all';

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
        <select class="act-period" aria-label="When">${PERIODS.map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select>
        <button type="button" class="icon-btn act-csv" aria-label="Download as CSV" title="Download as CSV">${licon('download', 17)}</button>
        <button type="button" class="secondary-btn act-print">${licon('file-text', 16)} Print report</button>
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
            <span class="post-name"><b>${esc(x.title)}</b>${x.about ? `<small class="act-about" data-no-i18n>${esc(x.about)}</small>` : ''}${by}</span>
            <span class="post-state is-${tone}">${esc(label)}</span>
            <time>${esc(time(x.at))}</time>
            ${more ? licon('chevron-down', 18, 'post-chev') : '<span class="post-chev"></span>'}
          </button>
          ${isOpen ? detailHtml(x) : ''}
        </li>`;
    };
    // What is on screen: the tab, the search and the period.
    const shown = () => {
      const words = q.toLowerCase().split(/\s+/).filter(Boolean);
      const [from, to] = periodRange(period);
      return rows.filter((x) => (show === 'all' || x.group === show) && words.every((w) => `${x.title} ${x.apps.join(' ')} ${x.preview || ''}`.toLowerCase().includes(w))
        && (!from || (Date.parse(x.at) >= from && Date.parse(x.at) < to)));
    };
    let paint = function paint(animate) {
      view.querySelectorAll('[data-show]').forEach((b) => { const on = b.dataset.show === show; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
      const found = shown();
      const days = new Map();
      found.forEach((x) => { const k = dayKey(x.at); days.set(k, [...(days.get(k) || []), x]); });
      let i = 0;
      list.classList.toggle('is-in', Boolean(animate));
      list.innerHTML = [...days].map(([k, xs]) => `<section><h2 class="act-day">${esc(dayName(k))}</h2><ul>${xs.map((x) => rowHtml(x, i++)).join('')}</ul></section>`).join('')
        || '<div class="empty-state">Nothing found</div>';
    }
    const fillApprove = () => {
      const box = list.querySelector('.act-approve');
      if (box) mountApprove(box, box.dataset.action, client, () => renderActivity(view));
    };
    const paintOld = paint;
    paint = (animate) => { paintOld(animate); fillApprove(); };
    paint(true);
    view.querySelector('.ar-tabs').addEventListener('click', (e) => { const b = e.target.closest('[data-show]'); if (b) { show = b.dataset.show; paint(true); } });
    view.querySelector('.act-search input').addEventListener('input', (e) => { q = e.target.value.trim(); paint(); });
    view.querySelector('.act-period').addEventListener('change', (e) => { period = e.target.value; paint(true); });
    view.querySelector('.act-csv').addEventListener('click', () => {
      const found = shown();
      if (!found.length) { showToast('Nothing to download.', 'error'); return; }
      downloadCsv(`activity ${PERIODS.find(([k]) => k === period)[1]}`, ['Date and time', 'What', 'Apps', 'Status', 'Prepared by', 'Approved by', 'Result'],
        found.map((x) => [full(x.at), x.title, x.apps.join(', '), (STATUS[x.status] || [x.status])[0], preparedBy(x), x.approvedBy ? who(x.approvedBy) : '', x.result || '']));
    });
    view.querySelector('.act-print').addEventListener('click', () => {
      const found = shown();
      if (!found.length) { showToast('Nothing to print.', 'error'); return; }
      printReport(found, PERIODS.find(([k]) => k === period)[1]);
    });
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

  window.openApproval = openApproval;
  window.renderActivity = renderActivity;
})();
