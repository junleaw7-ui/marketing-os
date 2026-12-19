/* ---------- Settings (moved out of app.js on 19 Dec 2026) ----------
 * Four tabs instead of one long page: Business, Messages, Ads and videos,
 * Apps and team. The tab is in the address (#/settings?tab=messages), and a
 * link that opens one card (state.settingsFocus, e.g. Change on Messages'
 * reply standard) opens the tab it is on.
 *
 * Built after the Component Library: the tabs are its Tabs with a sliding
 * pill (the same switch as Insights → Overview, .ov-seg), and saving follows
 * its Form Validation: a switch or a pick saves at once; a card with typed
 * boxes has one Save changes button that wakes up only once something
 * changed, says Saving…, and goes quiet again once it is saved.
 */
const SETTINGS_TABS = [['business', 'Business'], ['messages', 'Messages'], ['ads', 'Ads and videos'], ['apps', 'Apps and team']];
const SETTINGS_TAB_OF = {
  'settings-goal': 'business', 'settings-instagram': 'business', 'settings-backup': 'business',
  'settings-sla': 'messages', 'settings-auto': 'messages',
  'settings-ads': 'ads', 'settings-films': 'ads',
  'settings-sending': 'apps', 'settings-apps': 'apps', 'settings-ai': 'apps', 'settings-chrome': 'apps', 'settings-team': 'apps',
};

async function renderSettingsPage(view) {
  view.innerHTML = `<div class="empty-state">Loading settings...</div>`;
  const q = encodeURIComponent(state.activeClient || '');
  const [settings, skills, history] = await Promise.all([fetchJson(`/settings?client=${q}`), loadSkills().catch(() => []), loadHistory().catch(() => [])]);
  state.settings = settings;
  const asked = new URLSearchParams(location.hash.split('?')[1] || '').get('tab');
  const focus = state.settingsFocus;
  let tab = (focus && SETTINGS_TAB_OF[focus]) || (SETTINGS_TABS.some(([k]) => k === asked) ? asked : '') || state.settingsTab || 'business';
  const pane = (id, html) => `<div class="settings-grid settings-pane" id="set-p-${id}" role="tabpanel" aria-labelledby="set-t-${id}"${id === tab ? '' : ' hidden'}>${html}</div>`;
  view.innerHTML = `
    <div class="hero">
      <h1>Settings</h1>
    </div>
    <div class="ov-top">
      <div class="ov-seg set-tabs" role="tablist" aria-label="Settings">
        <i class="ov-pill" aria-hidden="true"></i>
        ${SETTINGS_TABS.map(([k, l]) => `<button type="button" role="tab" id="set-t-${k}" data-tab="${k}" aria-controls="set-p-${k}">${l}</button>`).join('')}
      </div>
    </div>
    ${pane('business', `
      <div class="settings-card">
        <h2>This business</h2>
        <p><b>${escapeHtml(settings.businessName || 'Not available')}</b></p>
        <p>${escapeHtml(settings.brandVoiceSummary || 'No voice written yet.')}</p>
        <p><a href="#/profile">Change how it sounds in Brand profile</a></p>
        <div id="settings-instagram"></div>
      </div>
      <div class="settings-card" id="settings-goal"><h2>Main goal</h2><p>Loading…</p></div>
      <div class="settings-card">
        <h2>Language</h2>
        ${langPickerHtml()}
      </div>
      <div class="settings-card" id="settings-backup"><h2>Daily backup</h2><p>Loading…</p></div>`)}
    ${pane('messages', `
      <div class="settings-card" id="settings-sla"><h2>Reply standard</h2><p>Loading…</p></div>
      <div class="settings-card" id="settings-auto"></div>`)}
    ${pane('ads', `
      <div class="settings-card" id="settings-ads"><h2>Ads</h2><p>Loading…</p></div>
      <div class="settings-card" id="settings-films"></div>`)}
    ${pane('apps', `
      <div class="settings-card" id="settings-apps"><h2>Connected apps</h2><p>Loading…</p></div>
      <div class="settings-card" id="settings-ai"></div>
      <div class="settings-card" id="settings-sending"><h2>Sending and posting</h2><p>Loading…</p></div>
      <div class="settings-card" id="settings-team"><h2>Team</h2><p>Loading…</p></div>
      <div class="settings-card" id="settings-chrome"></div>
      <details class="settings-tech settings-wide">
        <summary>About this system</summary>
        <div class="settings-grid" style="margin-top:16px">
          <div class="settings-card">
            <h2>System status</h2>
            <p>Tools (skills) loaded: ${settings.skillCount}</p>
            <p>Stages: ${settings.domainCount}</p>
            <p>Last run, any business: ${settings.lastInvocation ? formatTimestamp(settings.lastInvocation) : 'No runs yet'}</p>
          </div>
          <div class="settings-card">
            <h2>Source code</h2>
            <p><a href="https://github.com/junleaw7-ui/marketing-os" target="_blank" rel="noopener">github.com/junleaw7-ui/marketing-os</a></p>
          </div>
        </div>
        <div id="settings-usage" style="margin-top:28px"></div>
      </details>`)}
  `;

  // The tabs: click or arrow keys; the pill slides to the one picked.
  const tabs = [...view.querySelectorAll('.set-tabs [role="tab"]')];
  const pill = view.querySelector('.set-tabs .ov-pill');
  const place = () => {
    if (!document.body.contains(pill)) { window.removeEventListener('resize', place); return; }
    const on = tabs.find((t) => t.dataset.tab === tab);
    if (!on || !on.offsetWidth) return;
    pill.style.width = `${on.offsetWidth}px`;
    pill.style.transform = `translateX(${on.offsetLeft}px)`;
  };
  const show = (next, focusTab) => {
    tab = next;
    state.settingsTab = next;
    tabs.forEach((t) => {
      const on = t.dataset.tab === next;
      t.setAttribute('aria-selected', on);
      t.tabIndex = on ? 0 : -1;
    });
    view.querySelectorAll('.settings-pane').forEach((p) => { p.hidden = p.id !== `set-p-${next}`; });
    window.history.replaceState(null, '', `#/settings?tab=${next}`);
    place();
    const on = tabs.find((t) => t.dataset.tab === next);
    if (on.parentElement.scrollWidth > on.parentElement.clientWidth) on.parentElement.scrollTo({ left: Math.max(0, on.offsetLeft - 24) });
    if (focusTab) on.focus();
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => show(t.dataset.tab));
    t.addEventListener('keydown', (e) => {
      const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (!step) return;
      e.preventDefault();
      show(tabs[(i + step + tabs.length) % tabs.length].dataset.tab, true);
    });
  });
  show(tab);
  requestAnimationFrame(place);
  window.addEventListener('resize', place, { passive: true });
  view.settingsShow = show;

  settingsSaveStyle(view);
  wireLangPicker();
  renderCommandCenters(document.getElementById('settings-usage'), history, Object.fromEntries(skills.map((s) => [s.skillName, s])));
  renderAutoReplyCard(document.getElementById('settings-auto'));
  renderSendingCard(document.getElementById('settings-sending'));
  renderAdsCard(document.getElementById('settings-ads'));
  if (typeof renderFilmLimitCard === 'function') renderFilmLimitCard(document.getElementById('settings-films'));
  renderBackupCard(document.getElementById('settings-backup'));
  renderTeamCard(document.getElementById('settings-team'));
  renderAppsCard(document.getElementById('settings-apps'));
  renderAiKeysCard(document.getElementById('settings-ai'));
  renderChromeCard(document.getElementById('settings-chrome'));
  if (focus) {
    const card = document.getElementById(focus);
    state.settingsFocus = '';
    if (card) requestAnimationFrame(() => card.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }
  loadBusinessType().then((t) => {
    const box = document.getElementById('settings-goal');
    if (!box) return;
    box.innerHTML = goalSettingsHtml(t.goal || '', typeof isOwner !== 'function' || isOwner());
    bindGoalSettings(box, state.activeClient);
    const slaBox = document.getElementById('settings-sla');
    if (slaBox) renderSlaCard(slaBox, t.sla, typeof isOwner !== 'function' || isOwner());
    const ig = document.getElementById('settings-instagram');
    if (ig) { ig.innerHTML = instagramSettingsHtml(t.instagram || '', typeof isOwner !== 'function' || isOwner()); bindInstagramSettings(ig, state.activeClient); }
  });
}

// One save style for every card with typed boxes: its Save button reads
// Save changes and stays quiet until something in its form changed; on
// Save it says Saving…, and a success message puts it back to quiet (an
// error leaves it awake, so nothing typed is lost). Cards draw themselves
// later, so new forms are picked up as they appear.
function settingsSaveStyle(root) {
  const tidy = () => root.querySelectorAll('form').forEach((f) => {
    const btn = f.querySelector('button[type="submit"]');
    if (!btn || btn.dataset.saveStyle || f.classList.contains('app-keys')) return;
    btn.dataset.saveStyle = '1';
    btn.textContent = 'Save changes';
    btn.disabled = true;
    const wake = () => { if (btn.textContent !== 'Saving…') btn.disabled = false; };
    f.addEventListener('input', wake);
    f.addEventListener('change', wake);
    f.addEventListener('click', (e) => { if (e.target.closest('button[type="button"]')) wake(); });
    f.addEventListener('submit', () => {
      btn.textContent = 'Saving…';
      btn.disabled = true;
      const done = (e) => {
        clearTimeout(late);
        document.removeEventListener('mos:toast', done);
        btn.textContent = 'Save changes';
        btn.disabled = !(e && e.detail.type === 'error');
      };
      // A save that ends with no message at all goes quiet after a while.
      const late = setTimeout(() => done(null), 8000);
      document.addEventListener('mos:toast', done);
    });
  });
  tidy();
  const watch = new MutationObserver(() => { if (!document.body.contains(root)) watch.disconnect(); else tidy(); });
  watch.observe(root, { childList: true, subtree: true });
}

// The service standard Inbox overview is counted against (sla.js): one
// "reply within" time, counted only in opening hours. The owner's to change.
function renderSlaCard(box, sla, owner) {
  const s = sla || { minutes: 60, days: [1, 2, 3, 4, 5, 6], start: '09:00', end: '18:00' };
  const MINS = [[15, '15 minutes'], [30, '30 minutes'], [60, '1 hour'], [120, '2 hours'], [240, '4 hours'], [480, '8 hours'], [1440, '1 day']];
  if (!MINS.some(([m]) => m === s.minutes)) MINS.push([s.minutes, `${s.minutes} minutes`]);
  const DAYS = [[1, 'Mon'], [2, 'Tue'], [3, 'Wed'], [4, 'Thu'], [5, 'Fri'], [6, 'Sat'], [0, 'Sun']];
  const dis = owner ? '' : ' disabled';
  box.innerHTML = `
    <h2>Reply standard</h2>
    <form class="sla-form">
      <label class="brief-label"><span>Reply within</span><select name="minutes"${dis}>${MINS.map(([m, l]) => `<option value="${m}"${m === s.minutes ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
      <fieldset class="sla-days"><legend>Open on</legend>${DAYS.map(([d, l]) => `<label><input type="checkbox" name="day" value="${d}"${s.days.includes(d) ? ' checked' : ''}${dis}> ${l}</label>`).join('')}</fieldset>
      <div class="sla-hours"><label class="brief-label"><span>From</span><input type="time" name="start" value="${escapeHtml(s.start)}"${dis}></label><label class="brief-label"><span>To</span><input type="time" name="end" value="${escapeHtml(s.end)}"${dis}></label></div>
      ${owner ? '<button type="submit" class="secondary-btn">Save</button>' : '<p class="ic-note">Only the owner can change this.</p>'}
    </form>`;
  if (!owner) return;
  box.querySelector('form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.currentTarget;
    const days = [...f.querySelectorAll('[name=day]:checked')].map((x) => Number(x.value));
    if (!days.length) { showToast('Pick at least one day.', 'error'); return; }
    if (f.start.value >= f.end.value) { showToast('The closing time must be after the opening time.', 'error'); return; }
    try {
      await putDashboard('/business-sla', { clientName: state.activeClient, sla: { minutes: Number(f.minutes.value), days, start: f.start.value, end: f.end.value } });
      showToast('Reply standard saved.', 'success');
    } catch (err) { showToast(err.message, 'error'); }
  });
}

// AI auto-reply (19 Dec 2026, auto-reply.js): one switch per app, the
// owner's. An app whose messages are not switched on yet has a button that
// switches them on right here (PUT /connectors/:id); if the app has no keys
// yet, it opens Apps and team at that app's Connect.
const AUTO_APPS = [
  ['whatsapp', 'WhatsApp', 'whatsapp', 'whatsapp', 'WhatsApp messages'],
  ['instagram', 'Instagram', 'instagram', 'meta-dm', 'Instagram and Messenger messages'],
  ['messenger', 'Messenger', 'messenger', 'meta-dm', 'Instagram and Messenger messages'],
  ['gmail', 'Gmail', 'gmail', 'gmail', 'Gmail'],
];
async function renderAutoReplyCard(box) {
  if (!box) return;
  const client = state.activeClient;
  let st;
  try { st = await fetchJson(`/auto-reply?client=${encodeURIComponent(client || '')}`); } catch (err) { box.innerHTML = '<h2>Auto-reply</h2><p>Could not load.</p>'; return; }
  if (!box.isConnected) return;
  const owner = typeof isOwner !== 'function' || isOwner();
  box.innerHTML = `
    <h2>Auto-reply</h2>
    <div class="app-rows">${AUTO_APPS.map(([id, name, icon, app, needs]) => `
      <div class="app-row${st.ready[id] ? '' : ' is-off'}">
        ${brandIcon(icon, 28)}
        <span class="app-row-name">${escapeHtml(name)}${st.ready[id] ? '' : `<small class="ic-note"> Its messages are not switched on yet</small>`}</span>
        ${st.ready[id] || !owner
    ? `<input type="checkbox" role="switch" aria-label="${escapeHtml(`Auto-reply on ${name}`)}" data-auto="${id}" ${st.apps[id] ? 'checked' : ''}${owner && st.ready[id] ? '' : ' disabled'}>`
    : `<button type="button" class="secondary-btn auto-link" data-link="${app}">Switch it on</button>`}
      </div>`).join('')}</div>
    ${st.paused ? '<p class="ic-note">Sending is paused, so AI sends nothing now.</p>' : ''}
    ${owner ? '' : '<p class="ic-note">Only the owner can change this.</p>'}
    <p><a href="#/test-chat">Try it in the test chat</a></p>`;
  box.querySelectorAll('[data-auto]').forEach((sw) => sw.addEventListener('change', async () => {
    try {
      await putDashboard('/business-auto-reply', { clientName: client, app: sw.dataset.auto, on: sw.checked });
      showToast(sw.checked ? 'AI now answers customers here when every fact is in your Library or Shop.' : 'Auto-reply is off here. A person answers every message.', 'success');
    } catch (err) { sw.checked = !sw.checked; showToast(err.message, 'error'); }
  }));
  box.querySelectorAll('[data-link]').forEach((b) => b.addEventListener('click', async () => {
    b.disabled = true;
    b.textContent = 'Switching on…';
    try {
      await putDashboard(`/connectors/${encodeURIComponent(b.dataset.link)}`, { clientName: client, linked: true });
      state.scheduleStatus = null;
      showToast('Switched on. Now pick which apps the AI answers.', 'success');
      renderAutoReplyCard(box);
      const apps = document.getElementById('settings-apps');
      if (apps) renderAppsCard(apps);
    } catch (err) {
      b.disabled = false;
      b.textContent = 'Switch it on';
      // Not connected yet: open its Connect box on Apps and team.
      const view = document.getElementById('view');
      if (/Connect/.test(err.message) && view && view.settingsShow) {
        view.settingsShow('apps');
        openAppKeys(b.dataset.link);
      }
      showToast(err.message, 'error');
    }
  }));
}

// What Marketing OS can send or post for this business, and the one switch
// that stops all of it (scheduled posts wait; nothing is sent).
async function renderSendingCard(box) {
  const client = state.activeClient;
  const q = encodeURIComponent(client || '');
  const [acts, st] = await Promise.all([fetchJson(`/actions?client=${q}`), fetchJson(`/schedule/status?client=${q}`)]);
  if (!box.isConnected) return;
  const blocks = Object.values(st.blockers || {}).filter(Boolean);
  const perms = blocks.map((b) => (b.match(/"([a-z_]+)" permission/) || [])[1]).filter(Boolean);
  const meta = !st.allowed ? st.reason
    : perms.length === blocks.length && perms.length ? `Can't post yet: the Page token needs ${perms.join(' and ')}. The steps are in docs/APP_SETUP.md.`
      : blocks.length ? blocks.join(' ') : `Posts to your Page${st.instagram ? ' and Instagram' : ''} after you approve each post.`;
  const line = (ok, icon, name, text) => `<li class="send-row${ok ? '' : ' is-off'}">${licon(ok ? 'circle-check' : 'circle-alert', 16)}<span>${icon}<b>${escapeHtml(name)}</b> ${escapeHtml(text)}</span></li>`;
  const metaOk = st.allowed && !Object.values(st.blockers || {}).some(Boolean);
  box.innerHTML = `
    <h2>Sending and posting</h2>
    <ul class="send-list">
      ${line(metaOk, `${brandIcon('facebook', 18)}${brandIcon('instagram', 18)}`, 'Facebook and Instagram:', meta)}
      ${line(st.email && st.email.ready, brandIcon('gmail', 18), 'Email posts and replies:', st.email && st.email.ready ? `Sent from ${st.email.from} after you approve. ${st.email.count} customer${st.email.count === 1 ? '' : 's'} agreed to emails.` : (st.email && st.email.reason) || '')}
      ${line(false, brandIcon('whatsapp', 18), 'WhatsApp posts:', 'You send them from the WhatsApp Business app with your broadcast lists (Customers).')}
    </ul>
    <label class="send-pause"><input type="checkbox" id="send-pause"${acts.paused ? ' checked' : ''}> <span><b>Pause all sending</b></span></label>`;
  box.querySelector('#send-pause').addEventListener('change', async (e) => {
    try {
      const out = await postDashboard('/actions/pause', { paused: e.target.checked });
      if (out.ads && out.ads.failed) showToast('Paused, but an ad could not be stopped. Stop it in Ads Manager now.', 'error');
      else showToast(out.paused ? 'Paused. Nothing will be sent or posted.' : 'Sending is back on.', 'success');
    } catch (err) { e.target.checked = !e.target.checked; showToast(err.message, 'error'); }
  });
}

// The daily copy of everything on this computer (backup.js).
async function renderBackupCard(box) {
  const st = await fetchJson('/backups').catch(() => null);
  if (!box || !box.isConnected || !st) return;
  if (st.off) { box.hidden = true; return; }
  const size = st.last ? `${(st.last.bytes / 1048576).toFixed(st.last.bytes < 10485760 ? 1 : 0)} MB` : '';
  box.innerHTML = `
    <h2>Daily backup</h2>
    <ul class="send-list">
      <li class="send-row${st.error ? ' is-off' : ''}">${licon(st.error ? 'circle-alert' : 'circle-check', 16)}<span><b>Last backup:</b> ${st.last ? `${escapeHtml(formatTimestamp(Date.parse(st.last.at)))} · ${st.last.files} files, ${size}` : 'None yet'}</span></li>
      ${st.error ? `<li class="send-row is-off">${licon('circle-alert', 16)}<span>${escapeHtml(st.error)}</span></li>` : ''}
      <li class="send-row">${licon('history', 16)}<span><b>Days kept:</b> ${st.count} of ${st.keep}</span></li>
      <li class="send-row">${licon('folder-open', 16)}<span class="backup-dir">${escapeHtml(st.dir)}</span></li>
    </ul>
    <button type="button" class="secondary-btn" id="backup-now">Back up now</button>`;
  box.querySelector('#backup-now').addEventListener('click', async (e) => {
    e.target.disabled = true;
    e.target.textContent = 'Backing up…';
    try {
      await postDashboard('/backups/run', {});
      showToast('Backed up.', 'success');
    } catch (err) { showToast(err.message, 'error'); }
    renderBackupCard(box);
  });
}

/* ---------- Settings → Connected apps ---------- */

// Each app's badge: its own logo where there is a free one, else a letter
// or a plain icon on its colour (icons.js).
const APP_BADGE = {
  'sample-data': 'records', 'google-sheets': 'sheets', meta: 'meta', canva: 'canva',
  'web-search': 'websearch', 'web-page': 'website', 'meta-post': 'facebook', gmail: 'gmail',
  whatsapp: 'whatsapp', 'tiktok-post': 'tiktok', 'youtube-post': 'youtube', 'meta-dm': 'messenger', gemini: 'gemini',
};

// One row per app: its badge, name and on/off switch. An app that takes
// keys has Connect (or Change keys once it is set up) for the owner, which
// opens a small form under the row (Component Library's Form Validation:
// one error under the box it is about, the button says what it is doing).
function appRowsHtml(apps) {
  const owner = typeof isOwner !== 'function' || isOwner();
  return `<div class="app-rows">${apps.map((a) => `
    <div class="app-item" data-app="${escapeHtml(a.id)}">
      <div class="app-row${a.status === 'ready' ? '' : ' is-off'}">
        ${brandIcon(APP_BADGE[a.id] || 'website', 28)}
        <label class="app-row-name" for="app-sw-${escapeHtml(a.id)}">${escapeHtml(a.name)}${a.status === 'ready' ? '' : '<small class="ic-note"> Not connected</small>'}</label>
        ${owner && a.keys ? `<button type="button" class="link-btn app-connect" aria-expanded="false">${a.status === 'ready' ? 'Change keys' : 'Connect'}</button>` : ''}
        ${a.noSwitch ? '' : `<input type="checkbox" role="switch" id="app-sw-${escapeHtml(a.id)}" data-app-switch="${escapeHtml(a.id)}" ${a.linked ? 'checked' : ''}>`}
      </div>
      <form class="app-keys" hidden novalidate></form>
    </div>`).join('')}</div>`;
}

// Settings → Connected apps (15 Dec 2026: moved out of the menu).
async function renderAppsCard(box) {
  if (!box) return;
  const client = state.activeClient;
  try {
    const apps = await loadConnectors();
    if (!box.isConnected || state.activeClient !== client) return;
    box.innerHTML = `<h2>Connected apps</h2>${appRowsHtml(apps)}`;
    wireAppRows(box);
  } catch (err) {
    box.innerHTML = `<h2>Connected apps</h2><p>${escapeHtml(err.message || 'Could not load your apps.')}</p>`;
  }
}

// Settings → AI keys: the keys that are not a connected app (Gemini makes
// the AI photos and voices and watches saved ads). The owner's only.
async function renderAiKeysCard(box) {
  if (!box) return;
  if (typeof isOwner === 'function' && !isOwner()) { box.hidden = true; return; }
  let list;
  try { list = await fetchJson(`/ai-keys?client=${encodeURIComponent(state.activeClient || '')}`); } catch (err) { box.hidden = true; return; }
  if (!box.isConnected) return;
  box.innerHTML = `<h2>AI keys</h2>${appRowsHtml(list.map((a) => ({ ...a, linked: a.status === 'ready', noSwitch: true })))}`;
  box.querySelectorAll('.app-connect').forEach((btn) => btn.addEventListener('click', () => {
    const item = btn.closest('.app-item');
    const form = item.querySelector('.app-keys');
    const open = btn.getAttribute('aria-expanded') === 'true';
    btn.setAttribute('aria-expanded', String(!open));
    form.hidden = open;
    if (!open) drawAppKeys(item, form, () => renderAiKeysCard(box));
  }));
}

// Open one app's Connect form (from Auto-reply's Switch it on).
function openAppKeys(id) {
  const item = document.querySelector(`#settings-apps .app-item[data-app="${CSS.escape(id)}"]`);
  const btn = item && item.querySelector('.app-connect');
  if (!btn) return;
  if (btn.getAttribute('aria-expanded') !== 'true') btn.click();
  item.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

// An app that is not set up cannot go on: the server says why and the
// switch goes back.
function wireAppRows(root) {
  const client = state.activeClient;
  const business = clientLabel(client);
  root.querySelectorAll('[data-app-switch]').forEach((box) => {
    box.addEventListener('change', async () => {
      const on = box.checked;
      const name = box.closest('.app-item').querySelector('.app-row-name').firstChild.textContent;
      box.disabled = true;
      try {
        const res = await fetch(`/connectors/${encodeURIComponent(box.dataset.appSwitch)}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ clientName: client, linked: on }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Could not change this app.');
        state.scheduleStatus = null;
        showToast(`${name} is ${on ? 'on' : 'off'} for ${business}.`, 'success');
      } catch (err) {
        box.checked = !on;
        showToast(err.message, 'error');
        if (/Connect/.test(err.message)) openAppKeys(box.dataset.appSwitch);
      } finally {
        box.disabled = false;
        // Disabling drops the focus; put it back for keyboard users.
        if (document.activeElement === document.body && box.isConnected) box.focus({ preventScroll: true });
      }
    });
  });
  root.querySelectorAll('.app-connect').forEach((btn) => btn.addEventListener('click', () => {
    const item = btn.closest('.app-item');
    const form = item.querySelector('.app-keys');
    const open = btn.getAttribute('aria-expanded') === 'true';
    btn.setAttribute('aria-expanded', String(!open));
    form.hidden = open;
    if (!open) drawAppKeys(item, form);
  }));
}

// The keys an app needs: each box says if it is already set (its value is
// never shown). Save checks it with the app where that is quick (Gmail).
async function drawAppKeys(item, form, after = null) {
  const id = item.dataset.app;
  const client = state.activeClient;
  form.innerHTML = '<p class="ic-note">Loading…</p>';
  let fields;
  try { ({ fields } = await fetchJson(`/connectors/${encodeURIComponent(id)}/keys?client=${encodeURIComponent(client || '')}`)); } catch (err) { form.innerHTML = `<p class="field-error">${escapeHtml(err.message)}</p>`; return; }
  const name = item.querySelector('.app-row-name').firstChild.textContent;
  form.innerHTML = `
    ${fields.map((f) => `
      <label class="brief-label app-key">
        <span>${escapeHtml(f.label)}${f.optional ? ' <small>(if you have one)</small>' : ''}${f.set ? ` <small class="app-key-set">${licon('circle-check', 13)} saved</small>` : ''}</span>
        <input type="${f.secret ? 'password' : 'text'}" name="${escapeHtml(f.key)}" autocomplete="off" spellcheck="false" placeholder="${f.set ? 'Leave empty to keep it' : 'Paste it here'}">
      </label>`).join('')}
    <p class="field-error" hidden></p>
    <div class="app-keys-foot">
      <button type="submit" class="run-btn">Save and check</button>
      <a class="link-btn" href="https://github.com/junleaw7-ui/marketing-os/blob/master/docs/APP_SETUP.md" target="_blank" rel="noopener">Where do I find these?</a>
    </div>`;
  const err = form.querySelector('.field-error');
  form.onsubmit = async (e) => {
    e.preventDefault();
    err.hidden = true;
    const values = {};
    form.querySelectorAll('input[name]').forEach((i) => { if (i.value.trim()) values[i.name] = i.value.trim(); });
    if (!Object.keys(values).length) {
      err.textContent = 'Paste at least one key first.';
      err.hidden = false;
      const first = form.querySelector('input[name]');
      if (first) first.focus();
      return;
    }
    const go = form.querySelector('button[type="submit"]');
    go.disabled = true;
    go.textContent = 'Saving…';
    try {
      const out = await postDashboard(`/connectors/${encodeURIComponent(id)}/keys`, { clientName: client, values });
      let note = out.status === 'ready' ? `${name} is connected.` : `Saved. Still needed: ${fields.filter((f) => !f.optional && !(out.fields.find((x) => x.key === f.key) || {}).set).map((f) => f.label).join(', ') || 'one more step in the guide'}.`;
      if (out.status === 'ready' && id === 'gmail') {
        go.textContent = 'Checking…';
        try {
          const t = await postDashboard('/connectors/gmail/test', {});
          note = t.summary || note;
        } catch (e2) { throw new Error(e2.message); }
      }
      showToast(note, 'success');
      if (after) { after(); return; }
      const card = document.getElementById('settings-apps');
      if (card) await renderAppsCard(card);
      const auto = document.getElementById('settings-auto');
      if (auto) renderAutoReplyCard(auto);
    } catch (e2) {
      err.textContent = e2.message;
      err.hidden = false;
      go.disabled = false;
      go.textContent = 'Save and check';
    }
  };
  const first = form.querySelector('input[name]');
  if (first) first.focus();
}
