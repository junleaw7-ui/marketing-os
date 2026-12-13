// The owner and the few people who help them: who may use Marketing OS and
// what each may do. Marketing OS is for a small business without a proper
// marketing team (13 Dec 2026, the owner's choice), so there are two roles;
// each person signs in and the server checks every change against their role.
//
// - Owner (admin): everything, including the money and the set-up: ad
//   limits, Test or Real ads, ad targets, the team, connected apps, backups
//   and the kind of business.
// - Worker: everything else. A worker writes, makes photos and videos,
//   answers messages and approves what goes out themselves, and can start an
//   ad within the limits the owner set.
//
// Older team files with Manager, Writer or Viewer read as Worker.
//
// With nobody on the team, sign-in is off and Marketing OS works as before
// (one person, the owner). The owner turns it on in Settings.
// Passwords are kept as scrypt hashes, sign-ins as SHA-256 hashes of a
// random token in an HttpOnly cookie; invite links work once, for 7 days.
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { writeSafe } = require('./safe-write');

const ROLES = ['admin', 'worker'];
const ROLE_LABEL = { admin: 'Owner', worker: 'Worker' };
const roleOf = (r) => (r === 'admin' ? 'admin' : 'worker');
const COOKIE = 'mos_team';
const SESSION_DAYS = 14;
const INVITE_DAYS = 7;
const MIN_PASSWORD = 10;
const OWNER = Object.freeze({ id: 'owner', name: 'owner (dashboard)', email: '', role: 'admin', solo: true });

// What only the owner may change: money limits and the set-up. Anything
// else is open to a worker.
const ADMIN = [
  /^\/boosts\/limits$/, /^\/ad-budget$/, /^\/ads\/targets$/,
  /^\/connectors\//, /^\/clients$/, /^\/backups\//, /^\/business-type$/, /^\/business-goal$/, /^\/team\/(invite|members)/,
];
// Open without signing in: the sign-in itself (password, fingerprint,
// Google, GitHub) and webhooks (signed by Meta).
const OPEN = [/^\/team\/(signin|join|status|signout)$/, /^\/team\/passkey\/(options|signin)$/, /^\/team\/oauth\/(google|github)(\/back)?$/, /^\/signin$/, /^\/join$/, /^\/webhooks\//];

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

// Which role a request needs: 'worker' for reads and most changes, else 'admin'.
function needs(method, url) {
  const p = String(url || '').split('?')[0];
  if (method === 'GET' || method === 'HEAD') return 'worker';
  return ADMIN.some((r) => r.test(p)) ? 'admin' : 'worker';
}
const rank = (role) => ({ worker: 1, admin: 2 }[role] ?? -1);
const may = (role, need) => rank(role) >= rank(need);

function createTeam({ file, now = () => Date.now() }) {
  function load() {
    try {
      const d = JSON.parse(fs.readFileSync(file, 'utf8'));
      const members = (Array.isArray(d.members) ? d.members : []).map((m) => ({ ...m, role: roleOf(m.role) }));
      return { members, sessions: Array.isArray(d.sessions) ? d.sessions : [] };
    } catch (err) { return { members: [], sessions: [] }; }
  }
  function save(d) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const t = now();
    writeSafe(file, `${JSON.stringify({ members: d.members, sessions: d.sessions.filter((s) => s.until > t) }, null, 2)}\n`);
  }
  const view = (m) => ({ id: m.id, name: m.name, email: m.email, role: m.role, roleLabel: ROLE_LABEL[m.role], joined: Boolean(m.hash), invitedAt: m.invitedAt || '', at: m.at || '', passkeys: Array.isArray(m.passkeys) ? m.passkeys.length : 0 });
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
    if (d.members.some((m) => m.hash)) return { error: 'Sign-in is already on. Ask the owner to invite you.' };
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
    if (!m) return { error: 'This invite link has expired or was used. Ask the owner for a new one.' };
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
    if (m.role === 'admin' && role !== 'admin' && admins(d).length === 1 && m.hash) return { error: 'The team needs at least one owner.' };
    m.role = role;
    save(d);
    return { member: view(m) };
  }

  function remove(id) {
    const d = load();
    const m = d.members.find((x) => x.id === id);
    if (!m) return { error: 'That person is not on the team.' };
    if (m.role === 'admin' && m.hash && admins(d).length === 1) return { error: 'The team needs at least one owner.' };
    d.members = d.members.filter((x) => x.id !== id);
    d.sessions = d.sessions.filter((s) => s.member !== id);
    save(d);
    return { ok: true };
  }

  // Other ways in (team-login.js): a fingerprint or face (a passkey) kept on
  // the member, or Google or GitHub for an email already on the team. They
  // never add anyone: only people who joined with a password can use them.
  const joinedBy = (d, id) => d.members.find((x) => x.id === id && x.hash);
  function sessionForEmail(email) {
    const d = load();
    const m = d.members.find((x) => x.email === clean(email, 120).toLowerCase() && x.hash);
    if (!m) return { error: 'nobody' };
    const token = newSession(d, m);
    save(d);
    return { member: view(m), token };
  }
  function passkeysOf(id) {
    const m = joinedBy(load(), id);
    return m && Array.isArray(m.passkeys) ? m.passkeys : [];
  }
  function addPasskey(id, key) {
    const d = load();
    const m = joinedBy(d, id);
    if (!m) return { error: 'That person is not on the team.' };
    m.passkeys = [...(Array.isArray(m.passkeys) ? m.passkeys : []).filter((k) => k.id !== key.id), { ...key, at: new Date(now()).toISOString() }].slice(-10);
    save(d);
    return { member: view(m) };
  }
  // The member a passkey belongs to, and their saved key.
  function passkeyOwner(keyId) {
    const d = load();
    for (const m of d.members) {
      const k = m.hash && Array.isArray(m.passkeys) && m.passkeys.find((x) => x.id === keyId);
      if (k) return { member: view(m), key: k };
    }
    return null;
  }
  // After a passkey sign-in: its new counter, then a session.
  function passkeySession(memberId, keyId, counter) {
    const d = load();
    const m = joinedBy(d, memberId);
    const k = m && Array.isArray(m.passkeys) && m.passkeys.find((x) => x.id === keyId);
    if (!k) return { error: 'That fingerprint is not on this team any more.' };
    k.counter = counter;
    k.used = new Date(now()).toISOString();
    const token = newSession(d, m);
    save(d);
    return { member: view(m), token };
  }
  function removePasskeys(id) {
    const d = load();
    const m = joinedBy(d, id);
    if (!m) return { error: 'That person is not on the team.' };
    delete m.passkeys;
    save(d);
    return { member: view(m) };
  }

  const list = () => load().members.map(view);
  const tokenOf = (req) => {
    const m = String((req.get && req.get('cookie')) || '').match(new RegExp(`(?:^|;\\s*)${COOKIE}=([a-f0-9]{64})(?:;|$)`));
    return m ? m[1] : '';
  };
  const cookie = (token, secure) => `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${token ? SESSION_DAYS * 86400 : 0}${secure ? '; Secure' : ''}`;

  return { on, setup, signIn, signOut, whoFor, invite, inviteFor, join, setRole, remove, list, tokenOf, cookie, sessionForEmail, passkeysOf, addPasskey, passkeyOwner, passkeySession, removePasskeys };
}

// The sign-in, join and expired pages (team-pages.js).
const PAGES = require('./team-pages');
const signinPage = (message = '', email = '', providers = {}) => PAGES.signinPage(message, email, providers);
const joinPage = (invite, token, message = '') => PAGES.joinPage(invite, token, message, ROLE_LABEL[invite.role], MIN_PASSWORD);
const expiredPage = () => PAGES.expiredPage();

module.exports = { signinPage, joinPage, expiredPage, createTeam, needs, may, rank, ROLES, ROLE_LABEL, OWNER, OPEN, MIN_PASSWORD };
