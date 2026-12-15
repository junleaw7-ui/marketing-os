// Other ways to sign in, beside the email and password (team.js):
//
// Fingerprint sign-in was removed (15 Dec 2026, the owner's choice).
// - Google or GitHub, the usual OAuth code flow (a state check, and PKCE for
//   Google). The email they give must belong to someone already on the team;
//   nobody is ever added this way. Keys go in .env:
//   GOOGLE_SIGNIN_CLIENT_ID / _SECRET and GITHUB_SIGNIN_CLIENT_ID / _SECRET.
//
// Nothing here posts, sends or spends; it only starts a session.
const crypto = require('crypto');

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

function createTeamLogin({ team, env = process.env, fetchImpl = (...a) => fetch(...a), now = () => Date.now() }) {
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

  return { ready, oauthStart, oauthBack, oauthSession, oauthCookie };
}

const oauthMessage = (code) => OAUTH_ERRORS[code] || '';

module.exports = { createTeamLogin, oauthMessage, PROVIDERS, OAUTH_ERRORS };
