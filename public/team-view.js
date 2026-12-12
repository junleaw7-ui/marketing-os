/* ---------- The team (team.js on the server) ----------
 * Who is signed in, what they may do, and Settings → Team: turn on sign-in
 * (the owner), invite the people who help with a link, change what each may
 * do. Two roles for a small business: Owner and Worker. The server checks
 * every change; the page only hides what a role can't use.
 */
const TEAM_ROLES = [
  ['admin', 'Owner', 'Everything, including ad limits, the team, connected apps and backups'],
  ['worker', 'Worker', 'Everything else: posts, photos, messages, sending, and ads within the owner’s limits'],
];
const ROLE_NAME = Object.fromEntries(TEAM_ROLES.map(([k, l]) => [k, l]));

// Who is signed in: { name, role, solo } (solo: sign-in is off, one person).
async function loadMe() {
  try { state.team = await fetchJson('/team/me'); } catch (err) { state.team = { on: false, me: { role: 'admin', solo: true }, members: [] }; }
  paintMe();
  document.body.dataset.role = myRole();
  sayHello();
  return state.team;
}
// Once, right after signing in: who you are signed in as (the server leaves
// a short mos_hello cookie on every way in).
function sayHello() {
  const t = state.team;
  if (!/(?:^|;\s*)mos_hello=1/.test(document.cookie)) return;
  document.cookie = 'mos_hello=; Path=/; Max-Age=0; SameSite=Strict';
  if (!t || !t.on || !t.me || t.me.solo) return;
  showToast(`Signed in as ${t.me.name} · ${ROLE_NAME[t.me.role] || ''}`, 'success');
}
const myRole = () => (state.team && state.team.me ? state.team.me.role : 'admin');
// Money limits and the set-up are the owner's.
const isOwner = () => myRole() === 'admin';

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
      <p>Only you use Marketing OS now. Turn on sign-in to add the people who help you: each signs in with their own email and password.</p>
      <ul class="team-roles">${TEAM_ROLES.map(([, l, d]) => `<li><b>${l}</b> ${escapeHtml(d)}</li>`).join('')}</ul>
      <form class="team-form" id="team-setup">
        <label>Your name<input name="name" autocomplete="name" required maxlength="60"></label>
        <label>Your email<input name="email" type="email" autocomplete="email" required></label>
        <label>A password (at least 10 characters)<input name="password" type="password" autocomplete="new-password" minlength="10" required></label>
        <button type="submit" class="run-btn">Turn on sign-in</button>
      </form>
      <p class="ins-report-meta">You become the owner. Nobody can open Marketing OS without signing in after this.</p>`;
    box.querySelector('#team-setup').addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = new FormData(e.target);
      try {
        await postDashboard('/team/setup', Object.fromEntries(f));
        showToast('Sign-in is on. You are the owner.', 'success');
        renderTeamCard(box);
      } catch (err) { showToast(err.message, 'error'); }
    });
    return;
  }
  const me = t.me;
  if (me.role !== 'admin') {
    box.innerHTML = `<h2>Team</h2><p>You are signed in as <b>${escapeHtml(me.name)}</b> (${escapeHtml(ROLE_NAME[me.role])}).</p><p class="ins-report-meta">${escapeHtml((TEAM_ROLES.find(([k]) => k === me.role) || [])[2] || '')}. The owner changes who may do what.</p>${fingerHtml(me)}`;
    bindFinger(box, me);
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
      <label>What they may do<select name="role">${opts('worker')}</select></label>
      <button type="submit" class="run-btn">Make an invite link</button>
    </form>
    <div class="team-link" hidden></div>
    ${fingerHtml(me)}`;
  bindFinger(box, me);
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

// Your own fingerprint or face sign-in (passkeys, team-login.js): on or off.
// Browsers only allow it on a name such as localhost, not 127.0.0.1.
function fingerHtml(me) {
  const W = window.SimpleWebAuthnBrowser;
  const here = W && W.browserSupportsWebAuthn && W.browserSupportsWebAuthn() && !/^[\d.]+$/.test(location.hostname);
  const n = me.passkeys || 0;
  if (!n && !here) return '';
  return `<div class="team-finger">
    <span class="team-who"><b>Fingerprint or face sign-in</b><small>${n ? `On for ${n} device${n === 1 ? '' : 's'}` : 'Off'}</small></span>
    ${here ? `<button type="button" class="secondary-btn" data-finger="add">${n ? 'Add this device' : 'Turn on'}</button>` : ''}
    ${n ? '<button type="button" class="link-btn" data-finger="off">Turn off</button>' : ''}
  </div>`;
}
function bindFinger(box, me) {
  const W = window.SimpleWebAuthnBrowser;
  box.querySelectorAll('[data-finger]').forEach((b) => b.addEventListener('click', async () => {
    try {
      if (b.dataset.finger === 'off') {
        if (!(await confirmDelete({ title: 'Turn off fingerprint sign-in?', confirmLabel: 'Turn off', warnings: ['You sign in with your password on every device.'] }))) return;
        await postDashboard('/team/passkey/remove', {});
        showToast('Fingerprint sign-in is off.', 'success');
      } else {
        const opts = await postDashboard('/team/passkey/register-options', {});
        const response = await W.startRegistration({ optionsJSON: opts.optionsJSON });
        await postDashboard('/team/passkey/register', { id: opts.id, response });
        showToast('Fingerprint sign-in is on for this device.', 'success');
      }
      renderTeamCard(box);
    } catch (err) {
      if (err && (err.name === 'NotAllowedError' || err.name === 'AbortError')) return;
      showToast(err.message, 'error');
    }
  }));
}

document.addEventListener('DOMContentLoaded', () => { loadMe(); });
