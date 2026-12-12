// Other ways to sign in, beside the email and password (team.js):
//
// - A fingerprint or face (a passkey), with SimpleWebAuthn (MIT,
//   github.com/MasterKale/SimpleWebAuthn), as the DLMI spare-parts system
//   does: offered once after a password sign-in, then picked from the email
//   field's suggestions (or its fingerprint button) next time. Browsers only
//   allow it on a name such as localhost, never on 127.0.0.1.
// - Google or GitHub, the usual OAuth code flow (a state check, and PKCE for
//   Google). The email they give must belong to someone already on the team;
//   nobody is ever added this way. Keys go in .env:
//   GOOGLE_SIGNIN_CLIENT_ID / _SECRET and GITHUB_SIGNIN_CLIENT_ID / _SECRET.
//
// Nothing here posts, sends or spends; it only starts a session.
const crypto = require('crypto');

const CHALLENGE_MS = 5 * 60000;
const OAUTH_COOKIE = 'mos_oauth';
const PROVIDERS = {
  google: {
    label: 'Google',
    auth: 'https://accounts.google.com/o/oauth2/v2/auth',
    token: 'https://oauth2.googleapis.com/token',
    scope: 'openid email',
    pkce: true,
  },
  github: {
    label: 'GitHub',
    auth: 'https://github.com/login/oauth/authorize',
    token: 'https://github.com/login/oauth/access_token',
    scope: 'user:email',
    pkce: false,
  },
};
// Fixed words for each way it can go wrong (the page never repeats a query).
const OAUTH_ERRORS = {
  'google-off': 'Google sign-in is not set up on this Marketing OS yet. Ask the owner.',
  'github-off': 'GitHub sign-in is not set up on this Marketing OS yet. Ask the owner.',
  'google-nobody': 'Nobody on the team uses that Google email. Sign in with your password, or ask the owner to invite that email.',
  'github-nobody': 'Nobody on the team uses an email from that GitHub account. Sign in with your password, or ask the owner to invite that email.',
  cancel: 'Sign-in was cancelled.',
  failed: 'That did not work. Try again.',
};

const isIp = (host) => /^[\d.]+$/.test(host) || host.includes(':') || host.startsWith('[');
const b64url = (buf) => Buffer.from(buf).toString('base64url');

function createTeamLogin({ team, env = process.env, fetchImpl = (...a) => fetch(...a), now = () => Date.now(), webauthn = require('@simplewebauthn/server') }) {
  /* ---------- Where the page is (passkeys are tied to the site's name) ---------- */
  // The page's own origin, only when it matches the host the request came to.
  function where(req) {
    const origin = String(req.get('origin') || '');
    let u;
    try { u = new URL(origin); } catch (err) { return { error: 'Open Marketing OS in the browser to do this.' }; }
    const host = String(req.get('x-forwarded-host') || req.get('host') || '').split(',')[0].trim();
    if (u.host !== host) return { error: 'Open Marketing OS in the browser to do this.' };
    if (isIp(u.hostname)) return { error: `Fingerprint sign-in needs a name, not a number: open http://localhost${u.port ? `:${u.port}` : ''} instead.` };
    return { origin: u.origin, rpID: u.hostname };
  }

  const challenges = new Map();
  function keep(entry) {
    const t = now();
    for (const [k, v] of challenges) if (v.until <= t) challenges.delete(k);
    if (challenges.size > 500) challenges.delete(challenges.keys().next().value);
    const id = crypto.randomBytes(16).toString('hex');
    challenges.set(id, { ...entry, until: t + CHALLENGE_MS });
    return id;
  }
  function take(id) {
    const c = challenges.get(String(id || ''));
    challenges.delete(String(id || ''));
    return c && c.until > now() ? c : null;
  }

  /* ---------- Passkeys: set one up (signed in) ---------- */
  async function registerOptions(req, member) {
    const w = where(req);
    if (w.error) return w;
    const optionsJSON = await webauthn.generateRegistrationOptions({
      rpName: 'Marketing OS',
      rpID: w.rpID,
      userName: member.email,
      userDisplayName: member.name,
      userID: Buffer.from(member.id, 'utf8'),
      attestationType: 'none',
      excludeCredentials: team.passkeysOf(member.id).map((k) => ({ id: k.id, transports: k.transports })),
      authenticatorSelection: { residentKey: 'required', userVerification: 'required', authenticatorAttachment: 'platform' },
    });
    return { id: keep({ challenge: optionsJSON.challenge, member: member.id, rpID: w.rpID, origin: w.origin }), optionsJSON };
  }
  async function registerFinish(req, member, { id, response } = {}) {
    const c = take(id);
    if (!c || c.member !== member.id) return { error: 'That took too long. Try again.' };
    let out;
    try {
      out = await webauthn.verifyRegistrationResponse({ response, expectedChallenge: c.challenge, expectedOrigin: c.origin, expectedRPID: c.rpID, requireUserVerification: true });
    } catch (err) { return { error: 'This device could not set up a fingerprint. Use your password.' }; }
    if (!out || !out.verified) return { error: 'This device could not set up a fingerprint. Use your password.' };
    const cred = out.registrationInfo.credential;
    return team.addPasskey(member.id, { id: cred.id, publicKey: b64url(cred.publicKey), counter: cred.counter || 0, transports: cred.transports || [], rpID: c.rpID });
  }

  /* ---------- Passkeys: sign in (not signed in yet) ---------- */
  async function signinOptions(req) {
    const w = where(req);
    if (w.error) return w;
    // No list of keys: the device offers its own, so the page names nobody.
    const optionsJSON = await webauthn.generateAuthenticationOptions({ rpID: w.rpID, userVerification: 'required', allowCredentials: [] });
    return { id: keep({ challenge: optionsJSON.challenge, rpID: w.rpID, origin: w.origin }), optionsJSON };
  }
  async function signinFinish(req, { id, response } = {}) {
    const c = take(id);
    if (!c) return { error: 'That took too long. Try again.' };
    const found = response && typeof response.id === 'string' ? team.passkeyOwner(response.id) : null;
    if (!found || (found.key.rpID && found.key.rpID !== c.rpID)) return { error: 'This fingerprint is not set up for Marketing OS. Sign in with your password first.' };
    let out;
    try {
      out = await webauthn.verifyAuthenticationResponse({
        response,
        expectedChallenge: c.challenge,
        expectedOrigin: c.origin,
        expectedRPID: c.rpID,
        requireUserVerification: true,
        credential: { id: found.key.id, publicKey: Buffer.from(found.key.publicKey, 'base64url'), counter: found.key.counter || 0, transports: found.key.transports },
      });
    } catch (err) { return { error: 'That fingerprint did not match. Try again or use your password.' }; }
    if (!out || !out.verified) return { error: 'That fingerprint did not match. Try again or use your password.' };
    return team.passkeySession(found.member.id, found.key.id, out.authenticationInfo.newCounter);
  }

  /* ---------- Google and GitHub ---------- */
  const keyName = (p) => p.toUpperCase();
  const ready = (p) => Boolean(PROVIDERS[p] && env[`${keyName(p)}_SIGNIN_CLIENT_ID`] && env[`${keyName(p)}_SIGNIN_CLIENT_SECRET`]);
  const base = (req) => String(env.PUBLIC_URL || `${req.protocol}://${req.get('host')}`).replace(/\/+$/, '');
  const backUrl = (req, p) => `${base(req)}/team/oauth/${p}/back`;
  const oauthCookie = (value, secure) => `${OAUTH_COOKIE}=${value}; Path=/team/oauth; HttpOnly; SameSite=Lax; Max-Age=${value ? 600 : 0}${secure ? '; Secure' : ''}`;

  // Where to send the person, and the cookie that proves the answer is theirs.
  function oauthStart(req, p, secure) {
    if (!PROVIDERS[p]) return { error: 'failed' };
    if (!ready(p)) return { error: `${p}-off` };
    const conf = PROVIDERS[p];
    const state = crypto.randomBytes(16).toString('hex');
    const verifier = conf.pkce ? crypto.randomBytes(32).toString('base64url') : '';
    const q = new URLSearchParams({ client_id: env[`${keyName(p)}_SIGNIN_CLIENT_ID`], redirect_uri: backUrl(req, p), scope: conf.scope, state });
    if (p === 'google') q.set('response_type', 'code');
    if (p === 'github') q.set('allow_signup', 'false');
    if (conf.pkce) {
      q.set('code_challenge', crypto.createHash('sha256').update(verifier).digest('base64url'));
      q.set('code_challenge_method', 'S256');
    }
    return { url: `${conf.auth}?${q}`, cookie: oauthCookie(`${p}.${state}.${verifier}`, secure) };
  }

  const cookieOf = (req) => {
    const m = String(req.get('cookie') || '').match(new RegExp(`(?:^|;\\s*)${OAUTH_COOKIE}=([a-z]+\\.[a-f0-9]{32}\\.[A-Za-z0-9_-]*)(?:;|$)`));
    return m ? m[1].split('.') : null;
  };

  // The verified emails the provider vouches for, or an error code.
  async function oauthBack(req, p) {
    if (!PROVIDERS[p] || !ready(p)) return { error: `${PROVIDERS[p] ? p : 'google'}-off` };
    if (req.query.error) return { error: 'cancel' };
    const saved = cookieOf(req);
    const code = String(req.query.code || '');
    const state = String(req.query.state || '');
    if (!saved || saved[0] !== p || !code || !state || state.length !== saved[1].length
      || !crypto.timingSafeEqual(Buffer.from(state), Buffer.from(saved[1]))) return { error: 'failed' };
    try {
      const form = new URLSearchParams({
        client_id: env[`${keyName(p)}_SIGNIN_CLIENT_ID`],
        client_secret: env[`${keyName(p)}_SIGNIN_CLIENT_SECRET`],
        code,
        redirect_uri: backUrl(req, p),
      });
      if (p === 'google') { form.set('grant_type', 'authorization_code'); form.set('code_verifier', saved[2]); }
      const tok = await fetchImpl(PROVIDERS[p].token, { method: 'POST', headers: { Accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded' }, body: form.toString() });
      const t = await tok.json();
      if (!tok.ok || !t.access_token) return { error: 'failed' };
      const auth = { Authorization: `Bearer ${t.access_token}`, Accept: 'application/json', 'User-Agent': 'Marketing-OS' };
      if (p === 'google') {
        const r = await fetchImpl('https://openidconnect.googleapis.com/v1/userinfo', { headers: auth });
        const u = await r.json();
        return r.ok && u.email && u.email_verified === true ? { emails: [String(u.email)] } : { error: 'google-nobody' };
      }
      const r = await fetchImpl('https://api.github.com/user/emails', { headers: auth });
      const list = await r.json();
      const emails = r.ok && Array.isArray(list) ? list.filter((e) => e && e.verified && e.email).sort((a, b) => Number(b.primary) - Number(a.primary)).map((e) => String(e.email)) : [];
      return emails.length ? { emails } : { error: 'github-nobody' };
    } catch (err) { return { error: 'failed' }; }
  }

  // A session for the first of those emails that is on the team.
  function oauthSession(p, emails) {
    for (const e of emails || []) {
      const out = team.sessionForEmail(e);
      if (!out.error) return out;
    }
    return { error: `${p}-nobody` };
  }

  return { where, registerOptions, registerFinish, signinOptions, signinFinish, ready, oauthStart, oauthBack, oauthSession, oauthCookie };
}

const oauthMessage = (code) => OAUTH_ERRORS[code] || '';

module.exports = { createTeamLogin, oauthMessage, PROVIDERS, OAUTH_ERRORS };
