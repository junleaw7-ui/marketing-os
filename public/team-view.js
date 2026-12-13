/* ---------- The team (team.js on the server) ----------
 * Who is signed in, what they may do, and Settings → Team: who is on the
 * team, who signed up and waits to be let in (the owner picks Owner or
 * Worker, or says no), and changing what each may do. Two roles for a small business: Owner and Worker. The server checks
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
      <p>Nobody has signed up yet, so only you use Marketing OS here.</p>
      ${t.signup ? '<p><a class="run-btn" href="/signup">Sign up as the owner</a></p>' : ''}`;
    return;
  }
  const me = t.me;
  if (me.role !== 'admin') {
    box.innerHTML = `<h2>Team</h2><p>You are signed in as <b>${escapeHtml(me.name)}</b> (${escapeHtml(ROLE_NAME[me.role])}).</p><p class="ins-report-meta">${escapeHtml((TEAM_ROLES.find(([k]) => k === me.role) || [])[2] || '')}. The owner changes who may do what.</p>${fingerHtml(me)}`;
    bindFinger(box, me);
    return;
  }
  const opts = (sel) => TEAM_ROLES.map(([k, l]) => `<option value="${k}"${k === sel ? ' selected' : ''}>${l}</option>`).join('');
  const waiting = t.members.filter((m) => m.waiting);
  const joined = t.members.filter((m) => !m.waiting);
  const signupLink = `${location.origin}/signup`;
  box.innerHTML = `
    <h2>Team</h2>
    ${waiting.length ? `<h3>Waiting to join</h3>
    <ul class="team-list team-waiting">${waiting.map((m) => `
      <li data-id="${escapeHtml(m.id)}">
        <span class="team-who"><b>${escapeHtml(m.name)}</b><small>${escapeHtml(m.email)}${m.askedAt ? ` · signed up ${escapeHtml(new Date(m.askedAt).toLocaleDateString('en-MY', { day: 'numeric', month: 'short' }))}` : ''}</small></span>
        <select class="team-let-role" aria-label="What ${escapeHtml(m.name)} may do">${opts('worker')}</select>
        <button type="button" class="run-btn team-let">Let in</button>
        <button type="button" class="link-btn team-no">Say no</button>
      </li>`).join('')}</ul>` : ''}
    <ul class="team-list">${joined.map((m) => `
      <li data-id="${escapeHtml(m.id)}">
        <span class="team-who"><b>${escapeHtml(m.name)}</b><small>${escapeHtml(m.email)}</small></span>
        <select class="team-role" aria-label="What ${escapeHtml(m.name)} may do"${m.id === me.id ? ' disabled' : ''}>${opts(m.role)}</select>
        ${m.id === me.id ? '<span class="ins-report-meta">You</span>' : `<button type="button" class="link-btn team-del">Remove</button>`}
      </li>`).join('')}</ul>
    <div class="team-link">
      <p>People who help you sign up here, then wait for you to let them in.</p>
      <div class="team-copy"><input readonly value="${escapeHtml(signupLink)}" aria-label="Sign-up page"><button type="button" class="secondary-btn">Copy</button></div>
    </div>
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
  box.querySelectorAll('.team-let').forEach((b) => b.addEventListener('click', async () => {
    const li = b.closest('li');
    const role = li.querySelector('.team-let-role').value;
    b.disabled = true;
    try { await postDashboard(`/team/members/${encodeURIComponent(li.dataset.id)}/approve`, { role }); showToast(`${li.querySelector('b').textContent} can sign in now, as ${ROLE_NAME[role]}.`, 'success'); renderTeamCard(box); } catch (err) { b.disabled = false; showToast(err.message, 'error'); }
  }));
  box.querySelectorAll('.team-no').forEach((b) => b.addEventListener('click', async () => {
    const li = b.closest('li');
    const name = li.querySelector('b').textContent;
    if (!(await confirmDelete({ title: `Say no to ${name}?`, confirmLabel: 'Say no', warnings: ['They cannot sign in. They can sign up again later.'] }))) return;
    try { await postDashboard(`/team/members/${encodeURIComponent(li.dataset.id)}/decline`, {}); showToast('Done.', 'success'); renderTeamCard(box); } catch (err) { showToast(err.message, 'error'); }
  }));
  const copy = box.querySelector('.team-copy button');
  copy.addEventListener('click', () => { navigator.clipboard.writeText(signupLink).then(() => showToast('Copied.', 'success')).catch(() => box.querySelector('.team-copy input').select()); });
  if (/[?&]team=1\b/.test(location.hash)) box.scrollIntoView({ block: 'start', behavior: 'smooth' });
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
