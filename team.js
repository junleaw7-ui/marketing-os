// The marketing team: who may use Marketing OS and what each may do
// (12 Dec 2026). Roles follow Movents (github.com/ZenBen5173/movents) and
// BrightBean Studio: one person signs in, and the server checks every
// change against their role.
//
// - Admin: everything, plus the team, connected apps, backups and ads:
//   setting an ad's budget, the ad limits and approving an ad (money).
// - Manager: approves what goes out (posts, emails, replies, ads), customers.
// - Writer: plans, drafts and prepares posts; sends them for approval.
// - Viewer: reads only.
//
// With nobody on the team, sign-in is off and Marketing OS works as before
// (one person, who is the admin). The first admin turns it on in Settings.
// Passwords are kept as scrypt hashes, sign-ins as SHA-256 hashes of a
// random token in an HttpOnly cookie; invite links work once, for 7 days.
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { writeSafe } = require('./safe-write');

const ROLES = ['admin', 'manager', 'writer', 'viewer'];
const ROLE_LABEL = { admin: 'Admin', manager: 'Manager', writer: 'Writer', viewer: 'Viewer' };
const COOKIE = 'mos_team';
const SESSION_DAYS = 14;
const INVITE_DAYS = 7;
const MIN_PASSWORD = 10;
const OWNER = Object.freeze({ id: 'owner', name: 'owner (dashboard)', email: '', role: 'admin', solo: true });

// What needs more than a writer. Anything else that changes something is
// open to writers; viewers may only read. Writers may prepare a post, an
// email or a reply (a waiting action); approving it is a manager's.
const MANAGER = [
  /^\/actions\/[^/]+\/(decide|cancel|reschedule)$/, /^\/actions\/pause$/,
  /^\/ads\/approve/, /^\/boosts\/[^/]+\/(stop|resume)$/, /^\/customers\/(delete|import)/,
  /^\/profile\/versions\/[^/]+\/decide$/,
];
const ADMIN = [
  /^\/connectors\//, /^\/boosts\/(limits|prepare)$/, /^\/ads\/targets$/, /^\/clients$/, /^\/backups\//, /^\/business-type$/, /^\/team\/(invite|members|alerts)/,
];
// Changes anyone signed in may make: marking their own alerts as read.
const VIEWER = [/^\/notices\/read$/];
// Open without signing in: the sign-in itself and webhooks (signed by Meta).
const OPEN = [/^\/team\/(signin|join|status|signout)$/, /^\/signin$/, /^\/join$/, /^\/webhooks\//];

const hashToken = (t) => crypto.createHash('sha256').update(String(t)).digest('hex');
const clean = (v, max) => String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
const emailOk = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);

function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  return { salt, hash: crypto.scryptSync(String(password), salt, 32).toString('hex') };
}
function passwordMatches(password, m) {
  if (!m.hash || !m.salt) return false;
  const got = Buffer.from(hashPassword(password, m.salt).hash, 'hex');
  const want = Buffer.from(m.hash, 'hex');
  return got.length === want.length && crypto.timingSafeEqual(got, want);
}

// Which role a request needs: 'viewer' for reads, else writer, manager or admin.
function needs(method, url) {
  const p = String(url || '').split('?')[0];
  if (method === 'GET' || method === 'HEAD') return 'viewer';
  if (VIEWER.some((r) => r.test(p))) return 'viewer';
  if (ADMIN.some((r) => r.test(p))) return 'admin';
  if (MANAGER.some((r) => r.test(p))) return 'manager';
  return 'writer';
}
const rank = (role) => ({ viewer: 0, writer: 1, manager: 2, admin: 3 }[role] ?? -1);
const may = (role, need) => rank(role) >= rank(need);

function createTeam({ file, now = () => Date.now() }) {
  function load() {
    try {
      const d = JSON.parse(fs.readFileSync(file, 'utf8'));
      return { members: Array.isArray(d.members) ? d.members : [], sessions: Array.isArray(d.sessions) ? d.sessions : [] };
    } catch (err) { return { members: [], sessions: [] }; }
  }
  function save(d) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const t = now();
    writeSafe(file, `${JSON.stringify({ members: d.members, sessions: d.sessions.filter((s) => s.until > t) }, null, 2)}\n`);
  }
  const view = (m) => ({ id: m.id, name: m.name, email: m.email, role: m.role, roleLabel: ROLE_LABEL[m.role], joined: Boolean(m.hash), invitedAt: m.invitedAt || '', at: m.at || '' });
  const on = () => load().members.some((m) => m.hash);
  const admins = (d) => d.members.filter((m) => m.hash && m.role === 'admin');

  function newSession(d, member) {
    const token = crypto.randomBytes(32).toString('hex');
    d.sessions.push({ hash: hashToken(token), member: member.id, until: now() + SESSION_DAYS * 86400000 });
    return token;
  }

  // The first admin: only while nobody is on the team.
  function setup({ name, email, password } = {}) {
    const d = load();
    if (d.members.some((m) => m.hash)) return { error: 'Sign-in is already on. Ask an admin to invite you.' };
    const n = clean(name, 60); const e = clean(email, 120).toLowerCase();
    if (!n) return { error: 'Type your name.' };
    if (!emailOk(e)) return { error: 'Type your email address.' };
    if (String(password || '').length < MIN_PASSWORD) return { error: `Use a password of at least ${MIN_PASSWORD} characters.` };
    const m = { id: crypto.randomBytes(6).toString('hex'), name: n, email: e, role: 'admin', ...hashPassword(password), at: new Date(now()).toISOString() };
    d.members = [m];
    const token = newSession(d, m);
    save(d);
    return { member: view(m), token };
  }

  // Wrong passwords, counted per email: 10 in 15 minutes waits.
  const wrong = new Map();
  function signIn({ email, password } = {}) {
    const e = clean(email, 120).toLowerCase();
    const tries = (wrong.get(e) || []).filter((t) => now() - t < 15 * 60000);
    if (tries.length >= 10) return { error: 'Too many tries. Wait 15 minutes, then try again.' };
    const d = load();
    const m = d.members.find((x) => x.email === e && x.hash);
    if (!m || !passwordMatches(password, m)) {
      wrong.set(e, [...tries, now()]);
      return { error: 'That email and password do not match.' };
    }
    wrong.delete(e);
    const token = newSession(d, m);
    save(d);
    return { member: view(m), token };
  }

  function signOut(token) {
    if (!token) return;
    const d = load();
    const h = hashToken(token);
    d.sessions = d.sessions.filter((s) => s.hash !== h);
    save(d);
  }

  // The signed-in member for a cookie token, or null.
  function whoFor(token) {
    if (!token) return null;
    const d = load();
    const h = hashToken(token);
    const s = d.sessions.find((x) => x.hash === h && x.until > now());
    const m = s && d.members.find((x) => x.id === s.member && x.hash);
    return m ? view(m) : null;
  }

  // An invite: a link the admin copies to the person (nothing is emailed).
  function invite({ name, email, role } = {}, by) {
    const d = load();
    const n = clean(name, 60); const e = clean(email, 120).toLowerCase();
    if (!n) return { error: 'Type their name.' };
    if (!emailOk(e)) return { error: 'Type their email address.' };
    if (!ROLES.includes(role)) return { error: 'Pick what they may do.' };
    if (d.members.some((m) => m.email === e && m.hash)) return { error: 'That person is already on the team.' };
    const token = crypto.randomBytes(24).toString('hex');
    d.members = d.members.filter((m) => m.email !== e);
    const m = { id: crypto.randomBytes(6).toString('hex'), name: n, email: e, role, invite: { hash: hashToken(token), until: now() + INVITE_DAYS * 86400000 }, invitedAt: new Date(now()).toISOString(), invitedBy: by || '' };
    d.members.push(m);
    save(d);
    return { member: view(m), token };
  }

  function inviteFor(token) {
    const h = hashToken(token || '');
    const m = load().members.find((x) => x.invite && x.invite.hash === h && x.invite.until > now() && !x.hash);
    return m ? view(m) : null;
  }

  function join({ token, password } = {}) {
    const d = load();
    const h = hashToken(token || '');
    const m = d.members.find((x) => x.invite && x.invite.hash === h && x.invite.until > now() && !x.hash);
    if (!m) return { error: 'This invite link has expired or was used. Ask an admin for a new one.' };
    if (String(password || '').length < MIN_PASSWORD) return { error: `Use a password of at least ${MIN_PASSWORD} characters.` };
    Object.assign(m, hashPassword(password), { at: new Date(now()).toISOString() });
    delete m.invite;
    const tokenOut = newSession(d, m);
    save(d);
    return { member: view(m), token: tokenOut };
  }

  function setRole(id, role) {
    const d = load();
    const m = d.members.find((x) => x.id === id);
    if (!m) return { error: 'That person is not on the team.' };
    if (!ROLES.includes(role)) return { error: 'Pick what they may do.' };
    if (m.role === 'admin' && role !== 'admin' && admins(d).length === 1 && m.hash) return { error: 'The team needs at least one admin.' };
    m.role = role;
    save(d);
    return { member: view(m) };
  }

  function remove(id) {
    const d = load();
    const m = d.members.find((x) => x.id === id);
    if (!m) return { error: 'That person is not on the team.' };
    if (m.role === 'admin' && m.hash && admins(d).length === 1) return { error: 'The team needs at least one admin.' };
    d.members = d.members.filter((x) => x.id !== id);
    d.sessions = d.sessions.filter((s) => s.member !== id);
    save(d);
    return { ok: true };
  }

  const list = () => load().members.map(view);
  const tokenOf = (req) => {
    const m = String((req.get && req.get('cookie')) || '').match(new RegExp(`(?:^|;\\s*)${COOKIE}=([a-f0-9]{64})(?:;|$)`));
    return m ? m[1] : '';
  };
  const cookie = (token, secure) => `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${token ? SESSION_DAYS * 86400 : 0}${secure ? '; Secure' : ''}`;

  return { on, setup, signIn, signOut, whoFor, invite, inviteFor, join, setRole, remove, list, tokenOf, cookie };
}

// The sign-in and join pages, served by the server before the dashboard
// (plain HTML, the same look as the online copy's access code page).
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function page(title, fields, { message = '', action, intro = '', button } = {}) {
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex"><title>${esc(title)} · Marketing OS</title>
<style>
:root{color-scheme:light dark;--bg:#f7f5ef;--card:#fff;--ink:#21201c;--soft:#63635e;--line:#8d8d86;--btn:#21201c;--on:#fff;--bad:#b3261e}
@media (prefers-color-scheme:dark){:root{--bg:#191918;--card:#222221;--ink:#eeeeec;--soft:#b5b3ad;--line:#7c7b74;--btn:#eeeeec;--on:#191918;--bad:#ff9592}}
*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;padding:16px;background:var(--bg);color:var(--ink);font:16px/1.5 "Instrument Sans",system-ui,sans-serif}
form{width:100%;max-width:380px;background:var(--card);border-radius:16px;padding:24px}
h1{font-size:22px;margin:0 0 6px}.intro{color:var(--soft);margin:0 0 18px}label{display:block;font-weight:600;margin:12px 0 6px}
input,button{width:100%;min-height:44px;font:inherit;border-radius:10px;padding:8px 12px}
input{border:1px solid var(--line);background:transparent;color:inherit}button{margin-top:20px;border:0;background:var(--btn);color:var(--on);font-weight:600;cursor:pointer}
:focus-visible{outline:3px solid #0090ff;outline-offset:2px}.err{margin:12px 0 0;color:var(--bad)}
</style></head><body><form method="post" action="${esc(action)}"><h1>${esc(title)}</h1>${intro ? `<p class="intro">${esc(intro)}</p>` : ''}
${fields}
${message ? `<p class="err" role="alert">${esc(message)}</p>` : ''}<button>${esc(button)}</button></form></body></html>`;
}
const signinPage = (message = '', email = '') => page('Sign in', `
<label for="email">Email</label><input id="email" name="email" type="email" autocomplete="username" required autofocus value="${esc(email)}">
<label for="password">Password</label><input id="password" name="password" type="password" autocomplete="current-password" required>`, { message, action: '/team/signin', button: 'Sign in' });
const joinPage = (invite, token, message = '') => page(`Welcome, ${invite.name}`, `
<input type="hidden" name="token" value="${esc(token)}">
<label for="password">Choose a password</label><input id="password" name="password" type="password" autocomplete="new-password" minlength="${MIN_PASSWORD}" required autofocus>`, {
  message, action: '/team/join', button: 'Join the team', intro: `You are joining as ${ROLE_LABEL[invite.role]} (${invite.email}). Use at least ${MIN_PASSWORD} characters.`,
});
const expiredPage = () => page('This link has expired', '', { action: '/signin', button: 'Go to sign in', intro: 'Invite links work once, for 7 days. Ask an admin for a new one.' }).replace('method="post"', 'method="get"');

module.exports = { signinPage, joinPage, expiredPage, createTeam, needs, may, rank, ROLES, ROLE_LABEL, OWNER, OPEN, MIN_PASSWORD };
