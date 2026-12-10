/* Calendar (Posts → Calendar): what the business has planned to post.
 *
 * Laid out like the Component Library's calendar (src/components/calendar-*:
 * a header with today's date, a date navigator and Month / Week / Agenda
 * views, coloured event badges, "+N more", an Add button on an empty day and
 * dragging an event to another day). Written here in plain JS.
 *
 * Every post shows on its day: the time it is scheduled for, else its Post
 * on date. Colour says where it is (planned, ready, waiting for your OK,
 * scheduled, posted, did not go out). Dragging a post that is not scheduled
 * yet moves its Post on date; a scheduled post moves with Change the time,
 * which keeps the owner's confirm. Also here: Send… for email posts, and
 * Change the time / Cancel for scheduled posts (used by post cards too).
 */
(function () {
  const STATUS = {
    planned: { label: 'Planned', cls: 'cal-gray' },
    ready: { label: 'Ready', cls: 'cal-blue' },
    waiting: { label: 'Waiting for your OK', cls: 'cal-yellow' },
    scheduled: { label: 'Scheduled', cls: 'cal-purple' },
    posted: { label: 'Posted', cls: 'cal-green' },
    failed: { label: 'Did not go out', cls: 'cal-red' },
  };
  const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const pad = (n) => String(n).padStart(2, '0');
  const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const dayOf = (at) => (at ? iso(new Date(at)) : '');
  const timeOf = (at) => (at ? new Date(at).toLocaleTimeString('en-MY', { hour: 'numeric', minute: '2-digit' }) : '');
  const startOfWeek = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - x.getDay()); return x; };
  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };

  function statusOf(p) {
    if (p.done || p.stage === 'done' || p.stage === 'sent') return 'posted';
    if (p.stage === 'scheduled') return 'scheduled';
    if (p.stage === 'failed') return 'failed';
    if (p.stage === 'waiting') return 'waiting';
    if (p.stage === 'ready') return 'ready';
    return 'planned';
  }

  // The apps a post is for, as brand icon ids.
  function appsOf(platform) {
    const s = String(platform || '').toLowerCase();
    const ids = ['instagram', 'facebook', 'whatsapp', 'tiktok', 'linkedin', 'youtube', 'shopee', 'lazada'].filter((k) => s.includes(k));
    if (/email|newsletter|gmail/.test(s)) ids.push('email');
    return ids.length ? ids : ['website'];
  }

  function badgeHtml(p, { time = true } = {}) {
    const st = STATUS[statusOf(p)];
    const draggable = !['scheduled', 'posted'].includes(statusOf(p));
    return `<button type="button" class="cal-ev ${st.cls}" data-post="${escapeHtml(p.id)}"${draggable ? ' draggable="true"' : ''} title="${escapeHtml(`${p.topic} · ${st.label}`)}">
      <span class="cal-ev-dot"></span>
      <span class="cal-ev-apps">${appsOf(p.platform).slice(0, 2).map((a) => brandIcon(a, 14)).join('')}</span>
      <span class="cal-ev-t">${escapeHtml(p.topic)}</span>
      ${time && p.at ? `<span class="cal-ev-time">${escapeHtml(timeOf(p.at))}</span>` : ''}
    </button>`;
  }

  async function renderCalendar(view) {
    const client = state.activeClient;
    const params = new URLSearchParams((location.hash.split('?')[1]) || '');
    const mode = ['month', 'week', 'agenda'].includes(params.get('view')) ? params.get('view') : (state.calView || 'month');
    state.calView = mode;
    const anchor = /^\d{4}-\d{2}-\d{2}$/.test(params.get('d') || '') ? new Date(`${params.get('d')}T00:00`) : new Date();
    const hidden = state.calHidden || (state.calHidden = new Set());

    let first;
    let days;
    if (mode === 'month') {
      first = startOfWeek(new Date(anchor.getFullYear(), anchor.getMonth(), 1));
      const last = new Date(anchor.getFullYear(), anchor.getMonth() + 1, 0);
      days = Math.ceil((last - first) / 86400000 / 7 + 0.0001) * 7;
      if (days < 35) days = 35;
    } else if (mode === 'week') {
      first = startOfWeek(anchor);
      days = 7;
    } else {
      first = new Date(anchor); first.setHours(0, 0, 0, 0);
      days = 30;
    }
    const data = await fetchJson(`/calendar?client=${encodeURIComponent(client)}&from=${iso(first)}&days=${days}`);
    if (state.activeClient !== client) return;
    const posts = data.posts.filter((p) => !hidden.has(statusOf(p)));
    const byDay = {};
    for (const p of posts) if (p.at) (byDay[dayOf(p.at)] = byDay[dayOf(p.at)] || []).push(p);
    Object.values(byDay).forEach((l) => l.sort((a, b) => (a.at < b.at ? -1 : 1)));
    const festive = {};
    for (const f of data.festive || []) (festive[f.date] = festive[f.date] || []).push(f);
    const noDay = posts.filter((p) => !p.at && statusOf(p) !== 'posted');
    const today = iso(new Date());
    const counts = {};
    for (const p of data.posts) counts[statusOf(p)] = (counts[statusOf(p)] || 0) + 1;

    const step = mode === 'month' ? (n) => new Date(anchor.getFullYear(), anchor.getMonth() + n, 1) : (n) => addDays(anchor, n * (mode === 'week' ? 7 : 30));
    const link = (d, v = mode) => `#/calendar?view=${v}&d=${iso(d)}`;
    const title = mode === 'month'
      ? anchor.toLocaleDateString('en-MY', { month: 'long', year: 'numeric' })
      : `${first.toLocaleDateString('en-MY', { day: 'numeric', month: 'short' })} – ${addDays(first, days - 1).toLocaleDateString('en-MY', { day: 'numeric', month: 'short', year: 'numeric' })}`;
    const inView = data.posts.filter((p) => p.at && dayOf(p.at) >= iso(first) && dayOf(p.at) <= iso(addDays(first, days - 1))).length;
    const now = new Date();

    let body;
    if (mode === 'month') {
      const cells = [];
      for (let i = 0; i < days; i += 1) {
        const d = addDays(first, i);
        const key = iso(d);
        const list = byDay[key] || [];
        const out = d.getMonth() !== anchor.getMonth();
        cells.push(`<div class="cal-cell${out ? ' is-out' : ''}${key === today ? ' is-today' : ''}${key < today ? ' is-past' : ''}" data-day="${key}">
          <div class="cal-cell-top"><span class="cal-num">${d.getDate()}</span>${(festive[key] || []).map((f) => `<span class="cal-fest" title="${escapeHtml(f.name + (f.confirm ? ' (date to confirm)' : ''))}">${licon('party-popper', 11)} ${escapeHtml(f.name)}</span>`).join('')}</div>
          <div class="cal-evs">${list.slice(0, 3).map((p) => badgeHtml(p)).join('')}</div>
          ${list.length > 3 ? `<button type="button" class="cal-more" data-more="${key}">+${list.length - 3} more</button>` : ''}
          ${key >= today ? `<button type="button" class="cal-add" data-add="${key}" aria-label="New post on ${escapeHtml(d.toLocaleDateString('en-MY', { day: 'numeric', month: 'long' }))}">${licon('plus', 14)}<span>Add</span></button>` : ''}
        </div>`);
      }
      body = `<div class="cal-month"><div class="cal-dow">${DAYS.map((d) => `<span>${d}</span>`).join('')}</div><div class="cal-grid">${cells.join('')}</div></div>`;
    } else if (mode === 'week') {
      body = `<div class="cal-week">${Array.from({ length: 7 }, (_, i) => {
        const d = addDays(first, i);
        const key = iso(d);
        const list = byDay[key] || [];
        return `<div class="cal-wcol${key === today ? ' is-today' : ''}${key < today ? ' is-past' : ''}" data-day="${key}">
          <div class="cal-whead"><span>${DAYS[d.getDay()]}</span><b class="cal-num">${d.getDate()}</b></div>
          ${(festive[key] || []).map((f) => `<span class="cal-fest">${licon('party-popper', 11)} ${escapeHtml(f.name)}</span>`).join('')}
          <div class="cal-evs">${list.map((p) => badgeHtml(p)).join('') || '<span class="cal-free">Free</span>'}</div>
          ${key >= today ? `<button type="button" class="cal-add" data-add="${key}" aria-label="New post">${licon('plus', 14)}<span>Add</span></button>` : ''}
        </div>`;
      }).join('')}</div>`;
    } else {
      const keys = [];
      for (let i = 0; i < days; i += 1) {
        const key = iso(addDays(first, i));
        if ((byDay[key] || []).length || (festive[key] || []).length) keys.push(key);
      }
      body = keys.length ? `<div class="cal-agenda">${keys.map((key) => {
        const d = new Date(`${key}T00:00`);
        return `<section class="cal-aday${key === today ? ' is-today' : ''}">
          <h3><span class="cal-num">${d.getDate()}</span> ${escapeHtml(d.toLocaleDateString('en-MY', { weekday: 'long', month: 'long' }))}${(festive[key] || []).map((f) => ` <span class="cal-fest">${licon('party-popper', 11)} ${escapeHtml(f.name)}</span>`).join('')}</h3>
          <div class="cal-alist">${(byDay[key] || []).map((p) => `<div class="cal-arow">${badgeHtml(p)}<span class="cal-astatus">${escapeHtml(STATUS[statusOf(p)].label)}</span></div>`).join('')}</div>
        </section>`;
      }).join('')}</div>` : '<div class="cal-empty">Nothing planned in these 30 days.</div>';
    }

    view.innerHTML = `
      <div class="page-head">
        <div>
          <h1 class="page-title">Calendar</h1>
        </div>
        <button type="button" class="run-btn" id="cal-new">${licon('plus', 18)} New post</button>
      </div>
      <div class="cal-card">
        <div class="cal-head">
          <div class="cal-today-box" aria-hidden="true"><span>${escapeHtml(now.toLocaleDateString('en-MY', { month: 'short' }).toUpperCase())}</span><b>${now.getDate()}</b></div>
          <div class="cal-head-t">
            <h2>${escapeHtml(title)} <span class="cal-count">${inView} post${inView === 1 ? '' : 's'}</span></h2>
            <div class="cal-nav">
              <a class="icon-btn" href="${link(step(-1))}" aria-label="Back">${licon('chevron-left', 18)}</a>
              <a class="chip-btn" href="${link(new Date())}">Today</a>
              <a class="icon-btn" href="${link(step(1))}" aria-label="Next">${licon('chevron-right', 18)}</a>
            </div>
          </div>
          <div class="seg cal-views" role="tablist">
            <a class="seg-btn${mode === 'month' ? ' on' : ''}" href="${link(anchor, 'month')}">${licon('grid-3x3', 15)} Month</a>
            <a class="seg-btn${mode === 'week' ? ' on' : ''}" href="${link(anchor, 'week')}">${licon('calendar-range', 15)} Week</a>
            <a class="seg-btn${mode === 'agenda' ? ' on' : ''}" href="${link(anchor, 'agenda')}">${licon('list', 15)} Agenda</a>
          </div>
        </div>
        <div class="cal-legend">${Object.entries(STATUS).map(([k, s]) => `<button type="button" class="cal-leg ${s.cls}${hidden.has(k) ? ' is-off' : ''}" data-leg="${k}" aria-pressed="${!hidden.has(k)}"><span class="cal-ev-dot"></span>${escapeHtml(s.label)}${counts[k] ? ` <b>${counts[k]}</b>` : ''}</button>`).join('')}</div>
        ${body}
      </div>
      ${noDay.length ? `<div class="cal-noday"><h3>${licon('calendar-clock', 16)} No day yet <span class="cal-count">${noDay.length}</span></h3><div class="cal-evs cal-noday-list">${noDay.map((p) => badgeHtml(p, { time: false })).join('')}</div></div>` : ''}`;

    const rerender = () => renderCalendar(view);
    const byId = (id) => data.posts.find((p) => p.id === id);
    view.querySelector('#cal-new').addEventListener('click', () => openNewPost());
    view.querySelectorAll('[data-add]').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); openNewPost({ postOn: b.dataset.add }); }));
    view.querySelectorAll('[data-leg]').forEach((b) => b.addEventListener('click', () => {
      if (hidden.has(b.dataset.leg)) hidden.delete(b.dataset.leg); else hidden.add(b.dataset.leg);
      rerender();
    }));
    view.querySelectorAll('[data-more]').forEach((b) => b.addEventListener('click', () => {
      const key = b.dataset.more;
      const m = openModal({ title: new Date(`${key}T00:00`).toLocaleDateString('en-MY', { weekday: 'long', day: 'numeric', month: 'long' }), size: 'sm', html: `<div class="cal-evs cal-day-list">${(byDay[key] || []).map((p) => badgeHtml(p)).join('')}</div>` });
      m.body.querySelectorAll('[data-post]').forEach((el) => el.addEventListener('click', () => { m.close(); openPostDetails(byId(el.dataset.post), client, rerender); }));
    }));
    view.querySelectorAll('.cal-card [data-post], .cal-noday [data-post]').forEach((el) => {
      el.addEventListener('click', () => openPostDetails(byId(el.dataset.post), client, rerender));
      el.addEventListener('dragstart', (e) => { e.dataTransfer.setData('text/plain', el.dataset.post); el.classList.add('is-drag'); });
      el.addEventListener('dragend', () => el.classList.remove('is-drag'));
    });
    // Drop on a day: a post that is not scheduled gets that day as its Post
    // on date, keeping its time (9 am when it had none).
    view.querySelectorAll('[data-day]').forEach((cell) => {
      cell.addEventListener('dragover', (e) => { if (cell.dataset.day >= today) { e.preventDefault(); cell.classList.add('is-drop'); } });
      cell.addEventListener('dragleave', () => cell.classList.remove('is-drop'));
      cell.addEventListener('drop', async (e) => {
        e.preventDefault();
        cell.classList.remove('is-drop');
        const p = byId(e.dataTransfer.getData('text/plain'));
        if (!p || ['scheduled', 'posted'].includes(statusOf(p))) return;
        const old = p.at ? new Date(p.at) : null;
        const when = new Date(`${cell.dataset.day}T${old ? `${pad(old.getHours())}:${pad(old.getMinutes())}` : '09:00'}`);
        try {
          await planFetch(`/plan/tasks/${encodeURIComponent(p.id)}`, 'PATCH', { clientName: client, postAt: when.toISOString() });
          showToast(`Moved to ${when.toLocaleDateString('en-MY', { weekday: 'short', day: 'numeric', month: 'short' })}.`, 'success');
          rerender();
        } catch (err) { showToast(err.message, 'error'); }
      });
    });
  }

  function openPostDetails(p, client, done) {
    if (!p) return;
    const s = statusOf(p);
    const out = p.out;
    const when = p.at ? new Date(p.at).toLocaleString('en-MY', { weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' }) : 'No day yet';
    const canMove = out && (out.connector === 'meta-post' || out.scheduledAt) && ['scheduled', 'failed'].includes(out.status);
    const m = openModal({
      eyebrow: STATUS[s].label,
      title: p.topic,
      size: 'sm',
      html: `
        <div class="cal-detail">
          ${p.picture ? `<img class="cal-detail-pic" src="${escapeHtml(p.picture)}" alt="">` : ''}
          <p class="cal-detail-row">${appsOf(p.platform).map((a) => brandIcon(a, 20)).join('')} <span>${escapeHtml(p.platform || 'No app picked')}</span></p>
          <p class="cal-detail-row">${licon('clock', 16)} <span>${escapeHtml(when)}</span></p>
          ${p.campaign ? `<p class="cal-detail-row">${licon('tag', 16)} <span>${escapeHtml(p.campaign)}</span></p>` : ''}
          ${out && out.result && ['failed', 'published', 'done'].includes(out.status) ? `<p class="post-hint">${escapeHtml(out.result)}</p>` : ''}
          ${out && out.links && out.links.length ? `<p>${out.links.map((u) => `<a class="chip-btn" href="${escapeHtml(u)}" target="_blank" rel="noopener">${licon('external-link', 14)} ${/instagram/.test(u) ? 'Instagram' : 'Facebook'}</a>`).join(' ')}</p>` : ''}
          ${!['scheduled', 'posted'].includes(s) ? `<label class="cal-detail-when">Post on<input type="datetime-local" id="cal-when" value="${p.at ? escapeHtml(toLocalInput(Date.parse(p.at))) : ''}"></label>` : ''}
          <div class="cal-detail-actions">
            <button type="button" class="run-btn" id="cal-open">${licon('pencil', 16)} Open the post</button>
            ${canMove ? `<button type="button" class="secondary-btn" id="cal-move">${licon('calendar-clock', 16)} ${out.status === 'failed' ? 'Try again at a new time' : 'Change the time'}</button>` : ''}
            ${out && out.status === 'scheduled' ? `<button type="button" class="secondary-btn cal-danger" id="cal-cancel">${licon('x', 16)} Cancel it</button>` : ''}
          </div>
        </div>`,
    });
    const $ = (sel) => m.body.querySelector(sel);
    $('#cal-open').addEventListener('click', () => {
      m.close();
      state.focusPostId = p.id;
      location.hash = '#/posts';
    });
    if ($('#cal-when')) {
      $('#cal-when').addEventListener('change', async (e) => {
        try {
          await planFetch(`/plan/tasks/${encodeURIComponent(p.id)}`, 'PATCH', { clientName: client, postAt: e.target.value ? new Date(e.target.value).toISOString() : '' });
          showToast(e.target.value ? 'Date saved.' : 'Date taken off.', 'success');
          done();
        } catch (err) { showToast(err.message, 'error'); }
      });
    }
    if ($('#cal-move')) $('#cal-move').addEventListener('click', () => { m.close(); openMoveScheduled(out, done); });
    if ($('#cal-cancel')) $('#cal-cancel').addEventListener('click', () => { m.close(); cancelScheduled(out, done); });
  }

  // A scheduled post's new time; for a failed post, trying again.
  function openMoveScheduled(out, done) {
    if (!out) return;
    const start = Math.max(Date.parse(out.scheduledAt || '') || 0, Date.now() + 15 * 60 * 1000);
    const m = openModal({
      eyebrow: out.status === 'failed' ? 'Try again' : 'Change the time',
      title: 'When should it go out?',
      size: 'sm',
      html: `<label class="cal-detail-when">New time<input type="datetime-local" id="mv-when" value="${escapeHtml(toLocalInput(start))}"></label>
        <p class="post-hint">The text and photo you approved stay the same.${out.status === 'failed' ? ' Apps it already went out on are not posted again.' : ''}</p>
        <div class="cal-detail-actions"><button type="button" class="run-btn" id="mv-go">${licon('calendar-check', 16)} Save the new time</button></div>`,
    });
    m.body.querySelector('#mv-go').addEventListener('click', async () => {
      const v = m.body.querySelector('#mv-when').value;
      if (!v) { fieldError(m.body.querySelector('#mv-when'), 'Pick a date and time.'); return; }
      try {
        await postDashboard(`/actions/${encodeURIComponent(out.id)}/reschedule`, { scheduledAt: new Date(v).toISOString(), confirm: true });
        showToast(`Will post on ${new Date(v).toLocaleString('en-MY', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}.`, 'success');
        m.close();
        state.history = null;
        done();
      } catch (err) { showToast(err.message, 'error'); }
    });
  }

  function cancelScheduled(out, done) {
    if (!out) return;
    const m = openModal({
      eyebrow: 'Cancel',
      title: 'Take this post off the schedule?',
      size: 'sm',
      html: `<p>Nothing will be posted. You can schedule it again from the post.</p>
        <div class="cal-detail-actions"><button type="button" class="run-btn cal-danger" id="cx-go">Yes, cancel it</button><button type="button" class="secondary-btn" id="cx-no">Keep it</button></div>`,
    });
    m.body.querySelector('#cx-no').addEventListener('click', () => m.close());
    m.body.querySelector('#cx-go').addEventListener('click', async () => {
      try {
        await postDashboard(`/actions/${encodeURIComponent(out.id)}/cancel`, { confirm: true });
        showToast('Cancelled. Nothing will be posted.', 'success');
        m.close();
        state.history = null;
        done();
      } catch (err) { showToast(err.message, 'error'); }
    });
  }

  // Send on an email post: subject, words and who gets it (the customers
  // who agreed to updates, or one group), then the brand check and one OK.
  function openEmailSendForm(draft, body, { topic = '', email = {}, tag = '', at = '', auto = false, done } = {}) {
    const text = broadcastText(body);
    const subjectLine = (String(body || '').match(/^\s*\**\s*Subject(?: line)?\s*\**\s*:\s*(.+)$/im) || [])[1] || topic;
    const cleanText = text.replace(/^\s*\**\s*Subject(?: line)?\s*\**\s*:.*$/im, '').trim();
    let actionId = '';
    const discard = async () => {
      if (!actionId) return;
      const id = actionId;
      actionId = '';
      try { await postDashboard(`/actions/${encodeURIComponent(id)}/decide`, { decision: 'reject', confirm: true }); } catch (err) { /* already gone */ }
    };
    const m = openModal({
      eyebrow: `Email from ${email.from || 'your Gmail'}`,
      title: 'Send this email',
      size: 'md',
      onClose: () => { discard(); },
      html: `
        <div id="em-edit" class="em-form">
          <label class="brief-label">Subject<input class="brief-input" id="em-subject" maxlength="200" value="${escapeHtml(subjectLine.trim())}"></label>
          <label class="brief-label">Email<textarea class="brief-input" id="em-text" rows="10">${escapeHtml(cleanText)}</textarea></label>
          <label class="brief-label">Send to
            <select id="em-tag"><option value="">Everyone (${email.count || 0})</option>${(email.tags || []).map((t) => `<option value="${escapeHtml(t.tag)}"${t.tag === tag ? ' selected' : ''}>${escapeHtml(t.tag)} (${t.count})</option>`).join('')}</select>
          </label>
          <label class="brief-label">When
            <input type="datetime-local" id="em-when" value="${at ? escapeHtml(toLocalInput(Date.parse(at))) : ''}" aria-label="When (empty: now)">
          </label>
          <div class="cal-detail-actions"><button type="button" class="run-btn" id="em-check">${licon('shield-check', 16)} Check</button></div>
        </div>
        <div id="em-confirm" hidden></div>`,
    });
    const $ = (sel) => m.body.querySelector(sel);
    $('#em-check').addEventListener('click', async () => {
      const btn = $('#em-check');
      btn.disabled = true;
      try {
        const out = await postDashboard('/email-post/prepare', { clientName: state.activeClient, draft: draft || '', subject: $('#em-subject').value, text: $('#em-text').value, tag: $('#em-tag').value, scheduledAt: $('#em-when').value ? new Date($('#em-when').value).toISOString() : '' });
        actionId = out.action.id;
        const a = out.action;
        const warnings = a.warnings || [];
        $('#em-edit').hidden = true;
        const box = $('#em-confirm');
        box.hidden = false;
        box.innerHTML = `
          <div class="sched-summary">${escapeHtml(a.summary)}</div>
          <ul class="sched-results">${warnings.length ? warnings.map((w) => `<li class="warn">! ${escapeHtml(w)}</li>`).join('') : '<li class="good">✓ Brand check: nothing flagged</li>'}</ul>
          <div class="approval-preview-label">Exactly what will go out</div>
          <pre class="approval-preview">${escapeHtml(a.preview || '')}</pre>
          ${warnings.length ? '<label class="approval-ack"><input type="checkbox" id="em-ack"> I\'ve read the brand check and still want to send this.</label>' : ''}
          ${a.signOff ? `<label class="approval-ack signoff-ack"><input type="checkbox" id="em-sign"> ${escapeHtml(a.signOff)}</label>` : ''}
          <div class="cal-detail-actions"><button type="button" class="confirm-btn" id="em-go">${licon('send', 16)} ${$('#em-when').value ? 'Schedule it' : 'Send now'}</button><button type="button" class="secondary-btn" id="em-back">Back to edit</button></div>`;
        $('#em-back').addEventListener('click', async () => { await discard(); box.hidden = true; $('#em-edit').hidden = false; });
        $('#em-go').addEventListener('click', async () => {
          const ack = $('#em-ack');
          const sign = $('#em-sign');
          if (ack && !ack.checked) { fieldError(ack, 'Tick the box to confirm you read the brand check.'); return; }
          if (sign && !sign.checked) { fieldError(sign, 'Tick the sign-off box first.'); return; }
          $('#em-go').disabled = true;
          try {
            const res = await postDashboard(`/actions/${encodeURIComponent(actionId)}/decide`, { decision: 'approve', confirm: true, acknowledgeWarnings: Boolean(ack && ack.checked), signedOff: Boolean(sign && sign.checked) });
            actionId = '';
            m.close();
            state.history = null;
            if (res.action.status === 'done') showToast(res.action.result || 'Sent.', 'success');
            else if (res.action.status === 'scheduled') showToast('Scheduled. It goes out at its time.', 'success', { label: 'See the calendar', ms: 6000, onClick: () => { location.hash = '#/calendar'; } });
            else showToast(`Not sent: ${res.action.result || res.action.status}`, 'error');
            if (done) done();
          } catch (err) { $('#em-go').disabled = false; showToast(err.message, 'error'); }
        });
      } catch (err) {
        showToast(err.message, 'error');
      } finally { btn.disabled = false; m.box && m.box.classList.remove('is-auto'); }
    });
    // From a post with its words, group and time picked: straight to the check.
    if (auto && $('#em-subject').value.trim() && cleanText) $('#em-check').click();
  }

  window.renderCalendar = renderCalendar;
  window.openMoveScheduled = openMoveScheduled;
  window.cancelScheduled = cancelScheduled;
  window.openEmailSendForm = openEmailSendForm;
}());
