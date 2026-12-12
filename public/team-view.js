/* ---------- The team (team.js on the server) ----------
 * Who is signed in, what they may do, and Settings → Team: turn on sign-in
 * (the first admin), invite people with a link, change what each may do.
 * Roles follow Movents: Admin, Manager, Writer, Viewer. The server checks
 * every change; the page only hides what a role can't use.
 */
const TEAM_ROLES = [
  ['admin', 'Admin', 'Everything, plus the team, connected apps and ad limits'],
  ['manager', 'Manager', 'Approves what goes out: posts, emails, replies, ads'],
  ['writer', 'Writer', 'Plans, writes and prepares posts for approval'],
  ['viewer', 'Viewer', 'Looks only'],
];
const ROLE_NAME = Object.fromEntries(TEAM_ROLES.map(([k, l]) => [k, l]));

// Who is signed in: { name, role, solo } (solo: sign-in is off, one person).
async function loadMe() {
  try { state.team = await fetchJson('/team/me'); } catch (err) { state.team = { on: false, me: { role: 'admin', solo: true }, members: [] }; }
  paintMe();
  paintViewAs();
  return state.team;
}
// The real role, and the one pages are drawn for (View as, admins only).
const realRole = () => (state.team && state.team.me ? state.team.me.role : 'admin');
const myRole = () => (realRole() === 'admin' && state.viewAs ? state.viewAs : realRole());
const canApprove = () => ['admin', 'manager'].includes(myRole());
const canWrite = () => myRole() !== 'viewer';

// The signed-in person, under the business at the bottom of the menu.
function paintMe() {
  document.querySelectorAll('.sb-me').forEach((n) => n.remove());
  const t = state.team;
  if (!t || !t.on || !t.me || t.me.solo) return;
  const foot = document.querySelector('.side-foot');
  if (!foot) return;
  const el = document.createElement('div');
  el.className = 'sb-me';
  el.innerHTML = `<span class="sb-me-name"><b>${escapeHtml(t.me.name)}</b><small>${escapeHtml(ROLE_NAME[t.me.role] || '')}</small></span><button type="button" class="link-btn sb-signout">Sign out</button>`;
  foot.appendChild(el);
  el.querySelector('.sb-signout').addEventListener('click', async () => {
    await fetch('/team/signout', { method: 'POST', headers: { 'X-Requested-With': 'dashboard' } }).catch(() => {});
    location.href = '/signin';
  });
}

/* ---- View as (after DLMI Spare Parts' role preview) ----
 * An admin sees the pages as a manager, writer or viewer would: menus,
 * buttons, Needs you, the bell and the counts follow that role. Only what is
 * drawn changes: the server still checks every change against the admin's
 * real role. A reload goes back. */
function setViewAs(role) {
  state.viewAs = role && role !== 'admin' && realRole() === 'admin' ? role : '';
  paintViewAs();
  refreshMenuCounts();
  router();
}
function paintViewAs() {
  document.body.dataset.role = myRole();
  let bar = document.getElementById('viewas-bar');
  if (!state.viewAs) { if (bar) bar.remove(); return; }
  if (!bar) {
    bar = document.createElement('div');
    bar.id = 'viewas-bar';
    bar.className = 'viewas-bar';
    bar.setAttribute('role', 'status');
    document.querySelector('.page-col').prepend(bar);
  }
  bar.innerHTML = `${licon('eye', 16)}<span>You are looking as a <b>${escapeHtml(ROLE_NAME[state.viewAs])}</b>. Changes still use your admin role.</span><button type="button" class="link-btn">Back to admin</button>`;
  bar.querySelector('button').addEventListener('click', () => setViewAs(''));
}

// Any answer saying "sign in first" (signed out elsewhere, or expired) goes
// to the sign-in page.
(function watchSignIn() {
  const real = window.fetch.bind(window);
  window.fetch = async (...args) => {
    const res = await real(...args);
    if (res.status === 401) {
      const body = await res.clone().json().catch(() => ({}));
      if (body && body.signin) location.href = '/signin';
    }
    return res;
  };
}());

// Settings → Team.
async function renderTeamCard(box) {
  const t = await loadMe();
  if (!box.isConnected) return;
  if (!t.on) {
    box.innerHTML = `
      <h2>Team</h2>
      <p>Only you use Marketing OS now. Turn on sign-in to add your team: each person signs in with their own email and password, and you choose what each may do.</p>
      <ul class="team-roles">${TEAM_ROLES.map(([, l, d]) => `<li><b>${l}</b> ${escapeHtml(d)}</li>`).join('')}</ul>
      <form class="team-form" id="team-setup">
        <label>Your name<input name="name" autocomplete="name" required maxlength="60"></label>
        <label>Your email<input name="email" type="email" autocomplete="email" required></label>
        <label>A password (at least 10 characters)<input name="password" type="password" autocomplete="new-password" minlength="10" required></label>
        <button type="submit" class="run-btn">Turn on sign-in</button>
      </form>
      <p class="ins-report-meta">You become the admin. Nobody can open Marketing OS without signing in after this.</p>
      ${viewAsHtml()}`;
    wireViewAs(box);
    box.querySelector('#team-setup').addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = new FormData(e.target);
      try {
        await postDashboard('/team/setup', Object.fromEntries(f));
        showToast('Sign-in is on. You are the admin.', 'success');
        renderTeamCard(box);
      } catch (err) { showToast(err.message, 'error'); }
    });
    return;
  }
  const me = t.me;
  if (me.role !== 'admin') {
    box.innerHTML = `<h2>Team</h2><p>You are signed in as <b>${escapeHtml(me.name)}</b> (${escapeHtml(ROLE_NAME[me.role])}).</p><p class="ins-report-meta">${escapeHtml((TEAM_ROLES.find(([k]) => k === me.role) || [])[2] || '')}. An admin changes who may do what.</p>`;
    return;
  }
  const opts = (sel) => TEAM_ROLES.map(([k, l]) => `<option value="${k}"${k === sel ? ' selected' : ''}>${l}</option>`).join('');
  box.innerHTML = `
    <h2>Team</h2>
    <ul class="team-list">${t.members.map((m) => `
      <li data-id="${escapeHtml(m.id)}">
        <span class="team-who"><b>${escapeHtml(m.name)}</b><small>${escapeHtml(m.email)}${m.joined ? '' : ' · invited, not joined yet'}</small></span>
        <select class="team-role" aria-label="What ${escapeHtml(m.name)} may do"${m.id === me.id ? ' disabled' : ''}>${opts(m.role)}</select>
        ${m.id === me.id ? '<span class="ins-report-meta">You</span>' : `<button type="button" class="link-btn team-del">Remove</button>`}
      </li>`).join('')}</ul>
    <form class="team-form" id="team-invite">
      <h3>Invite someone</h3>
      <label>Name<input name="name" required maxlength="60"></label>
      <label>Email<input name="email" type="email" required></label>
      <label>What they may do<select name="role">${opts('writer')}</select></label>
      <button type="submit" class="run-btn">Make an invite link</button>
    </form>
    <div class="team-link" hidden></div>
    ${viewAsHtml()}
    <div class="team-alerts" id="team-alerts"></div>`;
  wireViewAs(box);
  renderTeamAlerts(box.querySelector('#team-alerts'));
  box.querySelectorAll('.team-role').forEach((s) => s.addEventListener('change', async () => {
    try { await postDashboard(`/team/members/${encodeURIComponent(s.closest('li').dataset.id)}/role`, { role: s.value }); showToast('Changed.', 'success'); } catch (err) { showToast(err.message, 'error'); renderTeamCard(box); }
  }));
  box.querySelectorAll('.team-del').forEach((b) => b.addEventListener('click', async () => {
    const li = b.closest('li');
    const name = li.querySelector('b').textContent;
    if (!(await confirmDelete({ title: `Take ${name} off the team?`, confirmLabel: 'Remove', fields: [{ expect: name }], warnings: ['They are signed out and can no longer open Marketing OS.'] }))) return;
    try { await postDashboard(`/team/members/${encodeURIComponent(li.dataset.id)}/delete`, {}); showToast('Removed.', 'success'); renderTeamCard(box); } catch (err) { showToast(err.message, 'error'); }
  }));
  box.querySelector('#team-invite').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const out = await postDashboard('/team/invite', Object.fromEntries(new FormData(e.target)));
      const link = `${location.origin}${out.link}`;
      const show = box.querySelector('.team-link');
      show.hidden = false;
      show.innerHTML = `<p>Send this link to <b>${escapeHtml(out.member.name)}</b> yourself (it is not emailed). It works once, for 7 days.</p><div class="team-copy"><input readonly value="${escapeHtml(link)}" aria-label="Invite link"><button type="button" class="secondary-btn">Copy</button></div>`;
      show.querySelector('button').addEventListener('click', () => { navigator.clipboard.writeText(link).then(() => showToast('Copied.', 'success')).catch(() => show.querySelector('input').select()); });
      e.target.reset();
      const list = box.querySelector('.team-list');
      list.insertAdjacentHTML('beforeend', `<li><span class="team-who"><b>${escapeHtml(out.member.name)}</b><small>${escapeHtml(out.member.email)} · invited, not joined yet</small></span><span class="ins-report-meta">${escapeHtml(ROLE_NAME[out.member.role])}</span></li>`);
    } catch (err) { showToast(err.message, 'error'); }
  });
}

function viewAsHtml() {
  return `<div class="team-viewas"><h3>View as</h3><div class="seg" role="radiogroup" aria-label="View as">${TEAM_ROLES.map(([k, l]) => `<button type="button" class="seg-btn${(state.viewAs || 'admin') === k ? ' on' : ''}" role="radio" aria-checked="${(state.viewAs || 'admin') === k}" data-as="${k}">${l}</button>`).join('')}</div></div>`;
}
function wireViewAs(box) {
  box.querySelectorAll('.team-viewas [data-as]').forEach((b) => b.addEventListener('click', () => setViewAs(b.dataset.as)));
}

// Team chat alerts: approvals and posts also go to the team's own chat.
async function renderTeamAlerts(el) {
  if (!el) return;
  let v;
  try { v = await fetchJson('/team/alerts'); } catch (err) { el.innerHTML = ''; return; }
  if (v.disabled) { el.innerHTML = ''; return; }
  const APP = { teams: 'Microsoft Teams', slack: 'Slack', 'google-chat': 'Google Chat', discord: 'Discord' };
  el.innerHTML = `
    <h3>Team chat alerts</h3>
    <label class="switch-row"><input type="checkbox" class="ta-on"${v.on ? ' checked' : ''}> <span>Tell the team's chat when something is sent for approval, approved, posted or did not go out${v.app ? ` (${APP[v.app]})` : ''}</span></label>
    <form class="team-form ta-form">
      <label>Incoming webhook link from Microsoft Teams, Slack, Google Chat or Discord<input name="url" type="url" placeholder="${v.hasUrl ? 'Saved. Paste a new one to change it.' : 'https://…'}" autocomplete="off"></label>
      <label>This Marketing OS address, for the link in each alert<input name="appUrl" type="url" value="${escapeHtml(v.appUrl || location.origin)}"></label>
      <div class="team-copy"><button type="submit" class="secondary-btn">Save</button><button type="button" class="secondary-btn ta-test"${v.on ? '' : ' disabled'}>Send a test</button></div>
    </form>`;
  const save = async (body) => {
    try { const out = await postDashboard('/team/alerts', body); showToast(out.on ? 'Team chat alerts are on.' : 'Saved.', 'success'); renderTeamAlerts(el); } catch (err) { showToast(err.message, 'error'); renderTeamAlerts(el); }
  };
  el.querySelector('.ta-on').addEventListener('change', (e) => save({ on: e.target.checked }));
  el.querySelector('.ta-form').addEventListener('submit', (e) => { e.preventDefault(); save(Object.fromEntries(new FormData(e.target))); });
  el.querySelector('.ta-test').addEventListener('click', async () => {
    try { await postDashboard('/team/alerts/test', {}); showToast('Sent. Check the chat.', 'success'); } catch (err) { showToast(err.message, 'error'); }
  });
}

document.addEventListener('DOMContentLoaded', () => { loadMe(); });
