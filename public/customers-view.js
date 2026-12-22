/* ---------- Customers: who may get a broadcast (customers.js) ---------- */
// listmonk-style list: each contact says whether they agreed to updates;
// STOP puts them on a do-not-send list. Nothing is sent from here: the
// list is split into WhatsApp broadcast lists of 256 to save on the phone.
const AGREED_LABEL = { yes: 'Agreed', no: 'Said no', unknown: 'Not asked yet' };
async function renderCustomers(view) {
  view.innerHTML = '<div class="empty-state">Loading customers...</div>';
  const client = state.activeClient;
  const data = await fetchJson(`/customers?client=${encodeURIComponent(client)}`);
  // The table follows the Component Library's Data Table (15 Dec 2026): the
  // title with Import and Add on its right, then a toolbar of icons (search
  // that grows into a box, filter, sort, download), each opening its own
  // drop-down; what is applied shows as chips under it. The heading row
  // stays on top inside the table's own scroll box, above every cell.
  const ui = state.cuTable = state.cuTable && state.cuTable.client === client ? state.cuTable
    : { client, q: '', status: [], apps: [], updates: [], hint: '', sort: 'last', dir: -1, page: 0 };
  // Needs you's "may be ready to buy again" opens the list on them.
  if (new URLSearchParams(location.hash.split('?')[1] || '').get('due')) { ui.hint = 'due'; ui.page = 0; }
  const PAGE = 25;
  const UPDATES = { yes: 'Agreed', unknown: 'Not asked yet', no: 'Said no', stop: 'Do not send' };
  const HINTS = { quiet: 'No reply for 30 days', twins: 'Same person?', due: 'Due to buy again' };
  const hintOf = (c, k) => (k === 'quiet' ? c.lostHint : k === 'due' ? c.bought && c.bought.due : c.mergeWith);
  const SORTS = { last: 'Recent', top: 'Top customers', name: 'Name', status: 'Status', added: 'Date added' };
  view.innerHTML = `
    <div class="hero hero-wide hero-actions">
      <h1>Customers</h1>
      <div class="hero-btns">
        <button type="button" class="secondary-btn" id="cu-imp">${licon('upload', 16)} Import</button>
        <button type="button" class="run-btn" id="cu-add-open">${licon('user-plus', 16)} Add customer</button>
      </div>
    </div>
    <div id="cu-fix" hidden></div>
    <section class="dt" aria-label="Customers">
      <div class="dt-bar">
        <div class="dt-search${ui.q ? ' is-open' : ''}">
          <button type="button" class="dt-icon" id="cu-q-btn" aria-label="Search">${licon('search', 17)}</button>
          <input type="search" id="cu-search" placeholder="Name, number, group or words they wrote" value="${escapeHtml(ui.q)}" aria-label="Search customers">
        </div>
        <span class="dt-count" id="cu-count"></span>
        <div class="dt-tools">
          <div class="dt-menu"><button type="button" class="dt-icon" data-pop="filter" aria-expanded="false" aria-label="Filter" title="Filter">${licon('filter', 17)}<span class="dt-dot" hidden></span></button><div class="dt-pop" data-pop-box="filter" hidden></div></div>
          <div class="dt-menu"><button type="button" class="dt-icon" data-pop="sort" aria-expanded="false" aria-label="Sort" title="Sort">${licon('arrow-up-down', 17)}</button><div class="dt-pop" data-pop-box="sort" hidden></div></div>
          <button type="button" class="dt-icon" id="cu-csv" aria-label="Download as CSV" title="Download as CSV">${licon('download', 17)}</button>
        </div>
      </div>
      <div class="dt-chips" id="cu-chips"></div>
      <div class="dt-scroll">
        <table class="dt-table cu-list">
          <thead><tr><th scope="col">Customer</th><th scope="col">Apps</th><th scope="col">Status</th><th scope="col">What they want</th><th scope="col">Groups</th><th scope="col">Updates</th></tr></thead>
          <tbody id="cu-body"></tbody>
        </table>
      </div>
      <div class="dt-foot" id="cu-pager"></div>
    </section>
    <div class="cu-sheet" id="cu-sheet" hidden>
      <div class="cu-sheet-scrim" data-close></div>
      <aside class="cu-sheet-panel" role="dialog" aria-modal="true" aria-labelledby="cu-sheet-name" tabindex="-1"></aside>
    </div>`;
  mountIssues(document.getElementById('cu-fix'), { client, source: 'customers', onFixed: () => renderCustomers(view) });
  const body = document.getElementById('cu-body');
  const byKey = (k) => data.contacts.find((c) => c.key === k);
  const day = (iso) => (iso ? new Date(iso).toLocaleDateString('en-MY', { day: 'numeric', month: 'short' }) : '');
  const appIcons = (c, size = 22) => c.apps.map((a) => brandIcon(a === 'email' ? 'gmail' : a, size, { label: LEAD_FOUND[a] || a })).join('');
  const who = (c) => c.name || (c.phone ? `+${c.phone}` : c.email) || 'Customer';
  const contactLine = (c) => [c.phone ? `+${c.phone}` : '', c.email].filter(Boolean).join(' · ');
  // What they want, read by AI from their messages (19 Dec 2026): the
  // product and their problem in the table, everything in the side sheet.
  const NEED_NAME = { product: 'Wants', problem: 'Problem', budget: 'Budget', question: 'Still asking', when: 'When' };
  const wantHtml = (c) => {
    const n = c.needs || {};
    const bits = [n.product && n.product.text, n.problem && n.problem.text].filter(Boolean);
    if (bits.length) return `<span data-no-i18n>${escapeHtml(bits.join(' · '))}</span>${n.question ? `<small class="cu-open">${licon('circle-help', 11)} ${escapeHtml(n.question.text)}</small>` : ''}`;
    // No AI read yet (it comes with auto-reply): what their messages were
    // about, from the topics they are already sorted into (22 Dec 2026).
    const topics = Array.isArray(c.topics) ? c.topics.filter(Boolean) : [];
    return topics.length ? `<span class="cu-topics" data-no-i18n>${escapeHtml(topics.slice(0, 2).join(' · '))}</span>` : '<small class="cu-none">–</small>';
  };
  // Purchases are counted by the server (one per order, money only from an
  // amount on a sheet or typed in). The table does not show the count (19 Dec
  // 2026, the owner's choice): it is used by Top customers, Due to buy again
  // and Needs you, and shown in the side sheet. A row only says Due to buy again.
  const rm = (n) => `RM${Number(n).toLocaleString('en-MY', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;
  const FROM = { chat: 'from chat', person: 'added by hand' };
  const updatesKey = (c) => (c.stopped ? 'stop' : c.agreed);
  const updatesText = (c) => UPDATES[updatesKey(c)] || '';
  const allApps = [...new Set(data.contacts.flatMap((c) => c.apps))];
  const STAGE_ORDER = Object.keys(LEAD_STAGES);
  const collator = new Intl.Collator('en', { sensitivity: 'base', numeric: true });

  const kept = () => {
    const f = ui.q.toLowerCase();
    return data.contacts.filter((c) => (!ui.status.length || ui.status.includes(c.stage || ''))
      && (!ui.apps.length || c.apps.some((a) => ui.apps.includes(a)))
      && (!ui.updates.length || ui.updates.includes(updatesKey(c)))
      && (!ui.hint || hintOf(c, ui.hint))
      && (!f || (ui.saidKeys && ui.saidQ === ui.q && ui.saidKeys.has(c.key))
        || [c.name, c.phone, c.email, c.tags.join(' '), c.topics.join(' '), ...Object.values(c.needs || {}).map((n) => n.text)].join(' ').toLowerCase().includes(f)));
  };
  const sorted = (rows) => {
    const by = {
      last: (a, b) => String(a.lastAt || a.addedAt).localeCompare(String(b.lastAt || b.addedAt)),
      added: (a, b) => String(a.addedAt || '').localeCompare(String(b.addedAt || '')),
      // Top customers: money spent, then how many purchases, then the latest.
      top: (a, b) => ((a.bought || {}).total || 0) - ((b.bought || {}).total || 0) || ((a.bought || {}).count || 0) - ((b.bought || {}).count || 0) || String((a.bought || {}).last || '').localeCompare(String((b.bought || {}).last || '')),
      name: (a, b) => collator.compare(who(a), who(b)),
      status: (a, b) => STAGE_ORDER.indexOf(a.stage) - STAGE_ORDER.indexOf(b.stage),
    }[ui.sort];
    return rows.slice().sort((a, b) => by(a, b) * ui.dir);
  };

  // The filter drop-down: Status, App, Updates, and the two hints.
  const checks = (group, entries) => entries.map(([k, label, n]) => `<label class="dt-opt"><input type="checkbox" data-f="${group}" value="${escapeHtml(k)}"${ui[group].includes(k) ? ' checked' : ''}><span>${group === 'status' && k ? `<span class="lead-dot tp-${escapeHtml(k)}" aria-hidden="true"></span>` : ''}${escapeHtml(label)}</span><b>${n}</b></label>`).join('');
  const count = (fn) => data.contacts.filter(fn).length;
  const filterHtml = () => `
    <div class="dt-pop-sec"><h4>Status</h4>${checks('status', Object.entries(LEAD_STAGES).map(([k, l]) => [k, l, count((c) => c.stage === k)]))}</div>
    ${allApps.length ? `<div class="dt-pop-sec"><h4>App</h4>${checks('apps', allApps.map((a) => [a, LEAD_FOUND[a] || a, count((c) => c.apps.includes(a))]))}</div>` : ''}
    <div class="dt-pop-sec"><h4>Updates</h4>${checks('updates', Object.entries(UPDATES).map(([k, l]) => [k, l, count((c) => updatesKey(c) === k)]))}</div>
    <div class="dt-pop-sec"><h4>Needs a look</h4>${Object.entries(HINTS).map(([k, l]) => `<label class="dt-opt"><input type="radio" name="cu-hint" data-f="hint" value="${k}"${ui.hint === k ? ' checked' : ''}><span>${escapeHtml(l)}</span><b>${count((c) => hintOf(c, k))}</b></label>`).join('')}</div>
    <button type="button" class="link-btn dt-clear" data-clear>Clear all</button>`;
  const sortHtml = () => `${Object.entries(SORTS).map(([k, l]) => `<button type="button" class="dt-opt dt-sort${ui.sort === k ? ' on' : ''}" data-sort="${k}">${escapeHtml(l)}${ui.sort === k ? licon(ui.dir < 0 ? 'arrow-down' : 'arrow-up', 15) : ''}</button>`).join('')}`;

  const drawChips = () => {
    const chips = [
      ...ui.status.map((k) => ['status', k, LEAD_STAGES[k]]),
      ...ui.apps.map((k) => ['apps', k, LEAD_FOUND[k] || k]),
      ...ui.updates.map((k) => ['updates', k, UPDATES[k]]),
      ...(ui.hint ? [['hint', ui.hint, HINTS[ui.hint]]] : []),
    ];
    document.getElementById('cu-chips').innerHTML = chips.map(([g, k, l]) => `<button type="button" class="dt-chip" data-chip="${g}" data-v="${escapeHtml(k)}" aria-label="Remove filter ${escapeHtml(l)}">${escapeHtml(l)} ${licon('x', 13)}</button>`).join('');
    view.querySelector('[data-pop="filter"] .dt-dot').hidden = !chips.length;
  };
  const draw = () => {
    drawChips();
    const rows = sorted(kept());
    const pages = Math.max(1, Math.ceil(rows.length / PAGE));
    ui.page = Math.min(ui.page, pages - 1);
    const shown = rows.slice(ui.page * PAGE, ui.page * PAGE + PAGE);
    document.getElementById('cu-count').textContent = `${rows.length} of ${data.contacts.length}`;
    body.innerHTML = shown.map((c, i) => `
      <tr data-key="${escapeHtml(c.key)}" class="cu-row${c.stopped ? ' is-skip' : ''}" style="--i:${Math.min(i, 12)}" tabindex="0">
        <td><b class="cu-who">${escapeHtml(who(c))}</b>${contactLine(c) && c.name ? `<small class="cu-sub">${escapeHtml(contactLine(c))}</small>` : ''}
          ${c.lostHint ? '<span class="cu-hint">No reply for 30 days <button type="button" class="link-btn cu-lost">Mark Lost</button></span>' : ''}
          ${c.mergeWith ? `<span class="cu-hint">Same as ${escapeHtml(who(byKey(c.mergeWith) || {}))}? <button type="button" class="link-btn cu-merge">Merge</button></span>` : ''}
          ${c.boughtHint ? `<span class="cu-hint">${escapeHtml(c.boughtHint)} <button type="button" class="link-btn cu-bought">Mark Bought</button></span>` : ''}
          ${c.bought && c.bought.due ? `<small class="cu-due">${licon('clock', 11)} Due to buy again</small>` : ''}</td>
        <td><span class="cu-apps">${appIcons(c)}</span></td>
        <td>${leadPickHtml('stage', c.stage || '', c.name)}${c.stageBy && c.stageBy !== 'person' ? `<small class="cu-auto" title="${escapeHtml(c.stageWhy || '')}">${licon('sparkle', 11)} by itself</small>` : ''}</td>
        <td class="cu-want">${wantHtml(c)}</td>
        <td>${c.tags.length ? c.tags.map((t) => `<span class="dt-tag">${escapeHtml(t)}</span>`).join('') : '<small class="cu-none">–</small>'}</td>
        <td><span class="cu-upd is-${c.stopped ? 'stop' : c.agreed}">${escapeHtml(updatesText(c))}</span></td>
      </tr>`).join('') || `<tr><td colspan="6" class="dt-empty">${data.contacts.length ? 'Nobody matches.' : 'No customers yet. They appear here when someone messages you in the Inbox, or import your list.'}</td></tr>`;
    document.getElementById('cu-pager').innerHTML = rows.length > PAGE ? `
      <span>${ui.page * PAGE + 1}–${Math.min(rows.length, ui.page * PAGE + PAGE)} of ${rows.length}</span>
      <button type="button" class="dt-icon" data-page="-1" aria-label="Previous page"${ui.page ? '' : ' disabled'}>${licon('chevron-left', 16)}</button>
      <button type="button" class="dt-icon" data-page="1" aria-label="Next page"${ui.page < pages - 1 ? '' : ' disabled'}>${licon('chevron-right', 16)}</button>` : '';
  };
  draw();

  const save = async (key, changes, msg = 'Saved.') => {
    try {
      const out = await postDashboard('/customers/update', { clientName: client, key, changes });
      const c = byKey(key);
      if (c && out.contact) Object.assign(c, out.contact, { lostHint: out.contact.stage === 'talking' && c.lostHint && !('stage' in changes) });
      if (msg) showToast(msg, 'success');
      return true;
    } catch (err) { showToast(err.message, 'error'); return false; }
  };
  const reload = () => renderCustomers(view);

  /* ---- The side sheet: one customer (Component Library's Sheet, right side) ---- */
  const sheet = document.getElementById('cu-sheet');
  const panel = sheet.querySelector('.cu-sheet-panel');
  let lastFocus = null;
  const closeSheet = () => {
    sheet.classList.remove('open');
    setTimeout(() => { sheet.hidden = true; }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 300);
    document.removeEventListener('keydown', onKey);
    if (lastFocus) lastFocus.focus();
  };
  const onKey = (e) => { if (e.key === 'Escape') closeSheet(); };
  // Bought in the side sheet: the count, money, usual gap, each purchase
  // with where it came from, and Add a purchase (a date, an optional amount).
  const buysHtml = (c) => {
    const b = c.bought || {};
    const list = c.purchases || [];
    const facts = [
      b.total !== null && b.total !== undefined ? `${rm(b.total)} spent${b.priced < b.count ? ` (${b.priced} of ${b.count} with an amount)` : ''}` : '',
      b.last ? `last ${day(`${b.last}T00:00:00Z`)}` : '',
      b.usual ? `usually every ${b.usual} days` : '',
    ].filter(Boolean);
    return `<h3 class="cu-sheet-sub">Bought <b>${b.count || 0}</b></h3>
      ${facts.length ? `<p class="cu-buy-facts">${escapeHtml(facts.join(' · '))}${b.due ? ` <span class="cu-due">${licon('clock', 11)} Due to buy again</span>` : ''}</p>` : ''}
      ${list.length ? `<ul class="cu-buys">${list.map((p) => `<li><span>${escapeHtml(day(`${p.day}T00:00:00Z`))}${p.amount !== null && p.amount !== undefined ? ` · ${escapeHtml(rm(p.amount))}` : ''}</span>
        <small>${escapeHtml([p.from === 'sheet' ? p.sheet : FROM[p.from], p.order ? `order ${p.order}` : '', p.note || '', p.from === 'chat' && p.text ? `"${p.text}"` : ''].filter(Boolean).join(' · '))}</small>
        ${p.from === 'person' ? `<button type="button" class="link-btn cu-buy-del" data-buy="${escapeHtml(p.id)}" aria-label="Take this purchase away">${licon('x', 13)}</button>` : ''}</li>`).join('')}</ul>` : ''}
      ${b.more ? `<p class="ic-note">and ${b.more} more before these</p>` : ''}
      <details class="cu-buy-add"><summary>${licon('plus', 14)} Add a purchase</summary>
        <div class="cu-buy-form">
          <label class="brief-label">Day<input type="date" class="brief-input cu-buy-day" value="${new Date().toISOString().slice(0, 10)}" max="${new Date().toISOString().slice(0, 10)}"></label>
          <label class="brief-label">Amount (RM, optional)<input type="text" inputmode="decimal" class="brief-input cu-buy-amt" placeholder="e.g. 45.90"></label>
          <label class="brief-label">What (optional)<input type="text" class="brief-input cu-buy-note" maxlength="120" placeholder="e.g. 2 shampoos, paid cash"></label>
          <button type="button" class="secondary-btn cu-buy-save">Add</button>
        </div>
      </details>`;
  };
  const openSheet = (key) => {
    const c = byKey(key);
    if (!c) return;
    lastFocus = document.activeElement;
    panel.innerHTML = `
      <button type="button" class="panel-close" data-close aria-label="Close">×</button>
      <header class="cu-sheet-head">
        <h2 id="cu-sheet-name">${escapeHtml(who(c))}</h2>
        <p class="cu-sub">${escapeHtml(contactLine(c) || (c.handle ? `${LEAD_FOUND[c.handle.split(':')[0]] || 'Message'} name only` : ''))}</p>
        <span class="cu-apps">${appIcons(c, 24)}</span>
      </header>
      <div class="cu-sheet-grid">
        <label class="brief-label">Status${leadPickHtml('stage', c.stage || '', c.name)}</label>
        <label class="brief-label">Found us on${leadPickHtml('found', c.found || '', c.name)}</label>
        <label class="brief-label">Updates
          ${c.stopped ? '<span class="cu-upd is-stop">Do not send (said STOP)</span>' : `<select class="cu-agreed">${Object.entries(AGREED_LABEL).map(([k, v]) => `<option value="${k}"${c.agreed === k ? ' selected' : ''}>${v}</option>`).join('')}</select>`}</label>
        <label class="brief-label">Groups<input type="text" class="brief-input cu-tags" value="${escapeHtml(c.tags.join(', '))}" placeholder="e.g. salon, ipoh"></label>
      </div>
      ${c.topics.length ? `<div class="cu-topics">${c.topics.map((t) => `<span class="chip-btn is-static">${escapeHtml(t)}</span>`).join('')}</div>` : ''}
      ${Object.keys(c.needs || {}).length ? `<h3 class="cu-sheet-sub">What they want</h3><dl class="cu-needs">${Object.entries(c.needs).map(([k, v]) => `<dt>${escapeHtml(NEED_NAME[k] || k)}</dt><dd data-no-i18n>${escapeHtml(v.text)} <small>${escapeHtml(day(v.at))}</small></dd>`).join('')}</dl><p class="ic-note">Read by AI from their messages.</p>` : ''}
      ${buysHtml(c)}
      ${(c.comments || []).length ? `<h3 class="cu-sheet-sub">Comments <b>${c.comments.length}</b></h3><ul class="cu-msgs">${c.comments.map((m) => `<li><small>${escapeHtml(day(m.at))}${m.useful ? ` · ${escapeHtml({ question: 'Question', buying: 'Wants to buy', complaint: 'Complaint' }[m.useful] || '')}` : ''}${m.link ? ` · <a href="${escapeHtml(m.link)}" target="_blank" rel="noopener">the post</a>` : ''}</small><p data-no-i18n>${escapeHtml(m.text)}</p></li>`).join('')}</ul>` : ''}
      <label class="brief-label">Note<textarea class="brief-input cu-note" rows="2" maxlength="500" placeholder="e.g. prefers the 400 ml bottle">${escapeHtml(c.note || '')}</textarea></label>
      <h3 class="cu-sheet-sub">Messages <b>${c.count}</b></h3>
      ${c.messages.length ? `<ol class="cu-msgs">${c.messages.map((m) => `<li><small>${escapeHtml(day(m.at))} · ${escapeHtml(m.channel || '')}${m.topic ? ` · ${escapeHtml(m.topic)}` : ''}${m.status === 'replied' ? ' · Replied' : ''}</small><p>${escapeHtml(m.text)}</p></li>`).join('')}</ol>
        <a class="secondary-btn" href="#/inbox">Open the Inbox</a>` : '<p class="ins-report-meta">No messages yet.</p>'}
      <footer class="cu-sheet-foot">
        ${c.stopped ? '<button type="button" class="link-btn cu-unstop">They asked again</button>' : '<button type="button" class="link-btn cu-stop">Do not send</button>'}
        <button type="button" class="link-btn cu-del">Delete</button>
      </footer>`;
    sheet.hidden = false;
    requestAnimationFrame(() => { sheet.classList.add('open'); panel.focus(); });
    document.addEventListener('keydown', onKey);
    panel.dataset.key = key;
  };
  sheet.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) closeSheet(); });
  panel.addEventListener('change', async (e) => {
    const key = panel.dataset.key;
    const lead = e.target.closest('[data-lead]');
    if (lead) { leadPickPaint(lead); if (await save(key, { [lead.dataset.lead]: lead.value })) draw(); return; }
    if (e.target.closest('.cu-agreed')) { if (await save(key, { agreed: e.target.value })) draw(); return; }
    if (e.target.closest('.cu-tags')) { if (await save(key, { tags: e.target.value })) draw(); return; }
    if (e.target.closest('.cu-note')) save(key, { note: e.target.value });
  });
  panel.addEventListener('click', async (e) => {
    const key = panel.dataset.key;
    if (e.target.closest('.cu-buy-save')) {
      const v = (sel) => panel.querySelector(sel).value.trim();
      try {
        await postDashboard('/customers/purchase', { clientName: client, key, day: v('.cu-buy-day'), amount: v('.cu-buy-amt'), note: v('.cu-buy-note') });
        showToast('Purchase added.', 'success');
        closeSheet();
        reload();
      } catch (err) { showToast(err.message, 'error'); }
      return;
    }
    const del = e.target.closest('.cu-buy-del');
    if (del) {
      if (!(await confirmDelete({ title: 'Take this purchase away?', confirmLabel: 'Delete' }))) return;
      try { await postDashboard('/customers/purchase/delete', { clientName: client, key, id: del.dataset.buy }); showToast('Taken away.', 'success'); closeSheet(); reload(); } catch (err) { showToast(err.message, 'error'); }
      return;
    }
    if (e.target.closest('.cu-stop')) { if (await save(key, { stopped: true }, 'On the do-not-send list.')) { closeSheet(); reload(); } }
    else if (e.target.closest('.cu-unstop')) { if (await save(key, { stopped: false, agreed: 'yes' }, 'They get updates again.')) { closeSheet(); reload(); } }
    else if (e.target.closest('.cu-del')) {
      const c = byKey(key);
      const ok = await confirmDelete({
        title: 'Delete this customer?', confirmLabel: 'Delete', fields: [{ expect: confirmWord(who(c)) }],
        warnings: ['If they said STOP, deleting them also forgets that. Use Do not send instead to keep them off every broadcast.'],
      });
      if (!ok) return;
      try { await postDashboard('/customers/delete', { clientName: client, key }); showToast('Deleted.', 'success'); closeSheet(); reload(); } catch (err) { showToast(err.message, 'error'); }
    }
  });

  /* ---- The toolbar: search grows from its icon; filter and sort drop down ---- */
  const searchBox = view.querySelector('.dt-search');
  const searchIn = document.getElementById('cu-search');
  document.getElementById('cu-q-btn').addEventListener('click', () => { searchBox.classList.add('is-open'); searchIn.focus(); });
  // The server also finds who wrote these words in a message (records-index.js);
  // those people join the list once its answer is back for the same words.
  let saidTimer = null;
  const askSaid = () => {
    const q = ui.q.trim();
    if (!q) { ui.saidKeys = null; ui.saidQ = ''; return; }
    clearTimeout(saidTimer);
    saidTimer = setTimeout(async () => {
      try {
        const out = await fetchJson(`/customers/search?client=${encodeURIComponent(client)}&q=${encodeURIComponent(q)}`);
        if (ui.q.trim() !== q || !view.isConnected) return;
        ui.saidKeys = new Set(out.keys || []); ui.saidQ = ui.q; draw();
      } catch (err) { /* the name, number and group search still works */ }
    }, 250);
  };
  searchIn.addEventListener('input', () => { ui.q = searchIn.value; ui.page = 0; draw(); askSaid(); });
  if (ui.q.trim()) askSaid();
  searchIn.addEventListener('blur', () => { if (!searchIn.value) searchBox.classList.remove('is-open'); });
  const pops = [...view.querySelectorAll('[data-pop]')];
  const closePops = (except) => pops.forEach((b) => {
    if (b === except) return;
    b.setAttribute('aria-expanded', 'false');
    b.nextElementSibling.hidden = true;
  });
  pops.forEach((b) => b.addEventListener('click', (e) => {
    e.stopPropagation();
    const box = b.nextElementSibling;
    const open = box.hidden;
    closePops(b);
    if (open) box.innerHTML = b.dataset.pop === 'filter' ? filterHtml() : sortHtml();
    box.hidden = !open;
    b.setAttribute('aria-expanded', String(open));
    if (open) { const first = box.querySelector('input, button'); if (first) first.focus(); }
  }));
  const outside = (e) => { if (!document.body.contains(body)) { document.removeEventListener('click', outside); return; } if (!e.target.closest('.dt-menu')) closePops(); };
  document.addEventListener('click', outside);
  view.addEventListener('keydown', (e) => { if (e.key === 'Escape' && pops.some((b) => b.getAttribute('aria-expanded') === 'true')) { closePops(); e.stopPropagation(); } });
  view.querySelector('[data-pop-box="filter"]').addEventListener('change', (e) => {
    const g = e.target.dataset.f;
    if (!g) return;
    if (g === 'hint') ui.hint = e.target.value;
    else ui[g] = [...view.querySelectorAll(`[data-pop-box="filter"] input[data-f="${g}"]:checked`)].map((x) => x.value);
    ui.page = 0;
    draw();
  });
  view.querySelector('[data-pop-box="filter"]').addEventListener('click', (e) => {
    if (!e.target.closest('[data-clear]')) return;
    Object.assign(ui, { status: [], apps: [], updates: [], hint: '', page: 0 });
    e.currentTarget.innerHTML = filterHtml();
    draw();
  });
  view.querySelector('[data-pop-box="sort"]').addEventListener('click', (e) => {
    const b = e.target.closest('[data-sort]');
    if (!b) return;
    if (ui.sort === b.dataset.sort) ui.dir = -ui.dir;
    else { ui.sort = b.dataset.sort; ui.dir = b.dataset.sort === 'name' || b.dataset.sort === 'status' ? 1 : -1; }
    e.currentTarget.innerHTML = sortHtml();
    draw();
  });
  document.getElementById('cu-chips').addEventListener('click', (e) => {
    const b = e.target.closest('[data-chip]');
    if (!b) return;
    const g = b.dataset.chip;
    if (g === 'hint') ui.hint = ''; else ui[g] = ui[g].filter((k) => k !== b.dataset.v);
    ui.page = 0;
    draw();
  });
  document.getElementById('cu-pager').addEventListener('click', (e) => {
    const b = e.target.closest('[data-page]');
    if (!b) return;
    ui.page += Number(b.dataset.page);
    draw();
    view.querySelector('.dt-scroll').scrollTop = 0;
  });
  // Download what is on screen (after the filters), as CSV. A cell that
  // starts like a formula is quoted so a spreadsheet does not run it.
  document.getElementById('cu-csv').addEventListener('click', () => {
    const cell = (v) => { let s = String(v == null ? '' : v); if (/^[=+\-@]/.test(s)) s = `'${s}`; return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
    const rows = sorted(kept()).map((c) => [c.name, c.phone ? `+${c.phone}` : '', c.email, c.apps.map((a) => LEAD_FOUND[a] || a).join(' '), LEAD_STAGES[c.stage] || '', (c.bought || {}).count || 0, (c.bought || {}).total ?? '', (c.bought || {}).last || '', c.tags.join(', '), c.lastAt ? c.lastAt.slice(0, 10) : '', updatesText(c)]);
    const csv = [['Name', 'Phone', 'Email', 'Apps', 'Status', 'Purchases', 'Spent (RM)', 'Last bought', 'Groups', 'Last message', 'Updates'], ...rows].map((r) => r.map(cell).join(',')).join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([`﻿${csv}`], { type: 'text/csv' }));
    a.download = `customers-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });

  /* ---- The rows ---- */
  body.addEventListener('change', async (e) => {
    const lead = e.target.closest('[data-lead]');
    if (!lead) return;
    leadPickPaint(lead);
    if (await save(lead.closest('tr').dataset.key, { stage: lead.value })) draw();
  });
  body.addEventListener('click', async (e) => {
    const tr = e.target.closest('tr[data-key]');
    if (!tr) return;
    const key = tr.dataset.key;
    if (e.target.closest('.cu-lost')) { if (await save(key, { stage: 'lost' }, 'Marked Lost.')) { byKey(key).lostHint = false; draw(); } return; }
    if (e.target.closest('.cu-bought')) { if (await save(key, { stage: 'bought' }, 'Marked Bought.')) { byKey(key).boughtHint = ''; draw(); } return; }
    if (e.target.closest('.cu-merge')) {
      const c = byKey(key);
      try {
        await postDashboard('/customers/merge', { clientName: client, keep: c.mergeWith, other: key });
        showToast('Merged into one customer.', 'success');
        reload();
      } catch (err) { showToast(err.message, 'error'); }
      return;
    }
    if (e.target.closest('select, button, a, input')) return;
    openSheet(key);
  });
  body.addEventListener('keydown', (e) => {
    const tr = e.target.closest('tr[data-key]');
    if (tr && e.target === tr && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openSheet(tr.dataset.key); }
  });

  /* ---- Add and Import open over the page ---- */
  document.getElementById('cu-add-open').addEventListener('click', () => {
    const mdl = openModal({
      title: 'Add customer', size: 'md',
      html: `<form id="cu-add" class="cu-add-form">
        <label class="brief-label">Name<input type="text" class="brief-input" id="cu-name" maxlength="100" autocomplete="off"></label>
        <label class="brief-label">Phone<input type="tel" class="brief-input" id="cu-phone" placeholder="e.g. 012-345 6789"></label>
        <label class="brief-label">Email<input type="email" class="brief-input" id="cu-email"></label>
        <label class="brief-label">Groups<input type="text" class="brief-input" id="cu-tags" placeholder="e.g. salon, ipoh"></label>
        <label class="app-toggle"><input type="checkbox" id="cu-agreed"> <span>They agreed to get updates from us</span></label>
        <div class="modal-acts"><button type="submit" class="run-btn">Add</button></div>
      </form>`,
    });
    const form = mdl.body.querySelector('#cu-add');
    mdl.body.querySelector('#cu-name').focus();
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const v = (id) => mdl.body.querySelector(`#${id}`).value.trim();
      try {
        await postDashboard('/customers/add', { clientName: client, contact: { name: v('cu-name'), phone: v('cu-phone'), email: v('cu-email'), tags: v('cu-tags'), agreed: mdl.body.querySelector('#cu-agreed').checked ? 'yes' : 'unknown' } });
        showToast('Added.', 'success');
        mdl.close();
        reload();
      } catch (err) { showToast(err.message, 'error'); }
    });
  });
  document.getElementById('cu-imp').addEventListener('click', () => {
    const mdl = openModal({ title: 'Import customers', size: 'lg', html: '<div id="cu-imp-panel"></div>' });
    customerImport(mdl.body.querySelector('#cu-imp-panel'), client, () => { mdl.close(); reload(); });
  });
}

// Customer list import: file, heading row and columns, check, import.
function customerImport(panel, client, reload) {
  panel.hidden = false;
  panel.innerHTML = `
    <div class="lib-imp">
      <h3>Import a customer list</h3>
      <p class="onboard-hint"><b>1.</b> Pick your Excel (.xlsx) or CSV file, for example contacts exported from your phone or a sheet of salon customers. It stays on this computer. Nothing is saved until you check it.</p>
      <input type="file" id="cu-file" accept=".xlsx,.csv">
      <div id="cu-steps"></div>
    </div>`;
  const steps = panel.querySelector('#cu-steps');
  panel.querySelector('#cu-file').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    steps.innerHTML = '<p class="onboard-hint">Reading the file…</p>';
    let read;
    try { read = await postDashboard('/customers/import/sheet', { clientName: client, name: file.name, data: await readFileBase64(file) }); } catch (err) { steps.innerHTML = `<p class="inbox-note">${escapeHtml(err.message)}</p>`; return; }
    let sheet = read.sheets[0];
    let header = sheet.header;
    let map = { ...sheet.columns };
    const opts = (sel) => `<option value="-1">(none)</option>${(sheet.rows[header] || []).map((h, i) => `<option value="${i}"${sel === i ? ' selected' : ''}>${escapeHtml(String(h || `Column ${i + 1}`))}</option>`).join('')}`;
    const drawMatch = () => {
      steps.innerHTML = `
        ${read.sheets.length > 1 ? `<label class="brief-label">Which sheet? <select id="cu-sh">${read.sheets.map((sh, i) => `<option value="${i}"${sh === sheet ? ' selected' : ''}>${escapeHtml(sh.name)}</option>`).join('')}</select></label>` : ''}
        <label class="brief-label"><b>2.</b> Which row has the headings?
          <select id="cu-hd">${sheet.rows.slice(0, 10).map((r, i) => `<option value="${i}"${i === header ? ' selected' : ''}>Row ${i + 1}: ${escapeHtml(r.filter(Boolean).slice(0, 5).join(' · ').slice(0, 80) || '(empty)')}</option>`).join('')}</select></label>
        <p class="onboard-hint"><b>3.</b> Which column is which? A phone or an email is needed for each customer.</p>
        <div class="lib-match">
          <label class="brief-label">Name<select data-k="name">${opts(map.name)}</select></label>
          <label class="brief-label">Phone<select data-k="phone">${opts(map.phone)}</select></label>
          <label class="brief-label">Email<select data-k="email">${opts(map.email)}</select></label>
          <label class="brief-label">Groups<select data-k="tags">${opts(map.tags)}</select></label>
          <label class="brief-label">Agreed to updates (yes/no)<select data-k="agreed">${opts(map.agreed)}</select></label>
        </div>
        <label class="app-toggle"><input type="checkbox" id="cu-all"> <span>Everyone in this file agreed to get updates from us (unless their row says no)</span></label>
        <label class="app-toggle"><input type="checkbox" id="cu-over"> <span>Update customers already in the list (same phone or email)</span></label>
        <button type="button" class="run-btn" id="cu-check">Check the list</button>
        <div id="cu-pre"></div>`;
      const sh = steps.querySelector('#cu-sh');
      if (sh) sh.addEventListener('change', () => { sheet = read.sheets[Number(sh.value)]; header = sheet.header; map = { ...sheet.columns }; drawMatch(); });
      steps.querySelector('#cu-hd').addEventListener('change', (ev) => { header = Number(ev.target.value); drawMatch(); });
      steps.querySelectorAll('.lib-match select').forEach((sel) => sel.addEventListener('change', () => { map[sel.dataset.k] = Number(sel.value); }));
      steps.querySelector('#cu-check').addEventListener('click', check);
    };
    const opt = () => ({ clientName: client, fileName: file.name, rows: sheet.rows, header, map, allAgreed: steps.querySelector('#cu-all').checked, overwrite: steps.querySelector('#cu-over').checked });
    const check = async () => {
      const out = steps.querySelector('#cu-pre');
      let p;
      try { p = await postDashboard('/customers/import/preview', opt()); } catch (err) { out.innerHTML = `<p class="inbox-note">${escapeHtml(err.message)}</p>`; return; }
      out.innerHTML = `
        <p class="onboard-hint"><b>4.</b> ${p.total} rows: ${p.added} new, ${p.existing} already in your list${p.stopped ? ` (${p.stopped} on the do-not-send list stay there)` : ''}, ${p.skipped} skipped with no phone or email. ${p.agreed} agreed to updates.${p.agreed ? '' : ' <b>Nobody here can get a broadcast yet</b>: tick "Everyone in this file agreed" only if they really did.'}</p>
        <div class="lib-rows-wrap"><table class="lib-rows"><thead><tr><th>Name</th><th>Phone</th><th>Email</th><th>Updates</th><th></th></tr></thead>
        <tbody>${p.sample.map((r) => `<tr class="${/skipped/.test(r.status) ? 'is-skip' : ''}"><td>${escapeHtml(r.name)}</td><td>${escapeHtml(r.phone)}</td><td>${escapeHtml(r.email)}</td><td>${escapeHtml(AGREED_LABEL[r.agreed])}</td><td>${escapeHtml(r.status)}</td></tr>`).join('')}</tbody></table></div>
        ${p.total > 100 ? `<p class="onboard-hint">Showing the first 100 of ${p.total}.</p>` : ''}
        <button type="button" class="run-btn" id="cu-go" ${p.added || (p.existing && opt().overwrite) ? '' : 'disabled'}>Import</button>`;
      out.querySelector('#cu-go').addEventListener('click', async () => {
        try {
          const r = await postDashboard('/customers/import', opt());
          showToast(`Imported: ${r.added} new, ${r.updated} updated${r.toFix ? `; ${r.toFix} with no phone or email kept in Rows to fix` : r.skipped ? `, ${r.skipped} skipped` : ''}.`, 'success');
          reload();
        } catch (err) { showToast(err.message, 'error'); }
      });
    };
    drawMatch();
  });
}
