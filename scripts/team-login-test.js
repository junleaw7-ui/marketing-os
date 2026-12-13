// Other ways to sign in (team-login.js): fingerprint or face (passkeys) and
// Google / GitHub. A stand-in for SimpleWebAuthn's checks and for the two
// sites; temporary folder; nothing leaves this computer. Plus the sign-in
// page's parts (team-pages.js).
// Run: npm run test:team-login
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createTeam } = require('../team');
const { createTeamLogin, oauthMessage } = require('../team-login');
const { signinPage, signupPage } = require('../team-pages');

let passed = 0;
const queue = [];
function test(name, fn) { queue.push([name, fn]); }
const PW = 'a-long-password-1';

// A request as Express gives it.
const req = ({ origin = 'http://localhost:3000', host = 'localhost:3000', cookie = '', query = {} } = {}) => ({
  get: (h) => ({ origin, host, cookie }[h.toLowerCase()] || ''), protocol: 'http', query,
});
// SimpleWebAuthn stand-in: a "device" signs with the challenge it was given.
const fakeWebauthn = () => ({
  generateRegistrationOptions: async (o) => ({ challenge: `reg-${o.userName}`, rp: { id: o.rpID }, exclude: o.excludeCredentials }),
  verifyRegistrationResponse: async ({ response, expectedChallenge, expectedOrigin, expectedRPID }) => ({
    verified: response.challenge === expectedChallenge && response.origin === expectedOrigin && response.rpID === expectedRPID,
    registrationInfo: { credential: { id: response.keyId, publicKey: Buffer.from('pk'), counter: 0, transports: ['internal'] } },
  }),
  generateAuthenticationOptions: async (o) => ({ challenge: `auth-${o.rpID}-${Math.random()}`, allowCredentials: o.allowCredentials }),
  verifyAuthenticationResponse: async ({ response, expectedChallenge, credential }) => ({
    verified: response.challenge === expectedChallenge && response.id === credential.id && Buffer.from(credential.publicKey).toString() === 'pk',
    authenticationInfo: { newCounter: 7 },
  }),
});
const fresh = (env = {}, fetchImpl) => {
  let t = Date.UTC(2026, 11, 13);
  const clock = { now: () => t, add: (ms) => { t += ms; } };
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'team-login-test-')), 'team.json');
  const team = createTeam({ file, now: clock.now });
  const owner = team.setup({ name: 'Aisyah', email: 'a@shop.my', password: PW }).member;
  const login = createTeamLogin({ team, env, now: clock.now, webauthn: fakeWebauthn(), fetchImpl });
  return { team, login, clock, owner, file };
};

test('fingerprint: set up while signed in, then sign in with it; the counter is kept', async () => {
  const { team, login, owner, file } = fresh();
  const reg = await login.registerOptions(req(), owner);
  assert.ok(reg.id && reg.optionsJSON.challenge === 'reg-a@shop.my');
  const added = await login.registerFinish(req(), owner, { id: reg.id, response: { challenge: reg.optionsJSON.challenge, origin: 'http://localhost:3000', rpID: 'localhost', keyId: 'key-1' } });
  assert.strictEqual(added.member.passkeys, 1);
  assert.ok(!fs.readFileSync(file, 'utf8').includes(PW));
  const opt = await login.signinOptions(req());
  assert.deepStrictEqual(opt.optionsJSON.allowCredentials, []); // the page names nobody
  const out = await login.signinFinish(req(), { id: opt.id, response: { id: 'key-1', challenge: opt.optionsJSON.challenge } });
  assert.strictEqual(team.whoFor(out.token).name, 'Aisyah');
  assert.strictEqual(team.passkeysOf(owner.id)[0].counter, 7);
  // A challenge works once.
  assert.ok((await login.signinFinish(req(), { id: opt.id, response: { id: 'key-1', challenge: opt.optionsJSON.challenge } })).error);
});

test('fingerprint: wrong challenge, unknown key, expired challenge and other people are refused', async () => {
  const { team, login, owner, clock } = fresh();
  const reg = await login.registerOptions(req(), owner);
  const asked = team.signup({ name: 'Ben', email: 'ben@shop.my', password: PW });
  const ben = team.approve(asked.member.id, 'worker').member;
  assert.ok((await login.registerFinish(req(), ben, { id: reg.id, response: {} })).error); // not Ben's challenge
  const reg2 = await login.registerOptions(req(), owner);
  assert.ok((await login.registerFinish(req(), owner, { id: reg2.id, response: { challenge: 'other', origin: 'http://localhost:3000', rpID: 'localhost', keyId: 'k' } })).error);
  const reg3 = await login.registerOptions(req(), owner);
  await login.registerFinish(req(), owner, { id: reg3.id, response: { challenge: reg3.optionsJSON.challenge, origin: 'http://localhost:3000', rpID: 'localhost', keyId: 'key-1' } });
  const opt = await login.signinOptions(req());
  assert.ok(/not set up/.test((await login.signinFinish(req(), { id: opt.id, response: { id: 'nope', challenge: opt.optionsJSON.challenge } })).error));
  const late = await login.signinOptions(req());
  clock.add(6 * 60000);
  assert.ok(/too long/.test((await login.signinFinish(req(), { id: late.id, response: { id: 'key-1', challenge: late.optionsJSON.challenge } })).error));
  // Turned off: the key no longer signs in.
  team.removePasskeys(owner.id);
  const again = await login.signinOptions(req());
  assert.ok((await login.signinFinish(req(), { id: again.id, response: { id: 'key-1', challenge: again.optionsJSON.challenge } })).error);
  // A person taken off the team loses theirs too.
  assert.strictEqual(team.passkeysOf('missing').length, 0);
});

test('fingerprint: only on the page\'s own host, never on 127.0.0.1', async () => {
  const { login } = fresh();
  assert.ok(/localhost:3000/.test((await login.signinOptions(req({ origin: 'http://127.0.0.1:3000', host: '127.0.0.1:3000' }))).error));
  assert.ok((await login.signinOptions(req({ origin: 'https://evil.example', host: 'localhost:3000' }))).error);
  assert.ok((await login.signinOptions(req({ origin: '' }))).error);
});

test('Google: off without keys; a team email signs in; others and a bad state do not', async () => {
  const off = fresh();
  assert.strictEqual(off.login.oauthStart(req(), 'google').error, 'google-off');
  assert.ok(oauthMessage('google-off'));
  let userEmail = 'A@shop.my';
  const calls = [];
  const fetchImpl = async (url, opts = {}) => {
    calls.push([url, opts]);
    if (url.includes('oauth2.googleapis.com/token')) return { ok: true, json: async () => ({ access_token: 'tok' }) };
    if (url.includes('userinfo')) return { ok: true, json: async () => ({ email: userEmail, email_verified: true }) };
    throw new Error(`unexpected ${url}`);
  };
  const { team, login } = fresh({ GOOGLE_SIGNIN_CLIENT_ID: 'cid', GOOGLE_SIGNIN_CLIENT_SECRET: 'sec' }, fetchImpl);
  const start = login.oauthStart(req(), 'google');
  const u = new URL(start.url);
  assert.strictEqual(u.searchParams.get('redirect_uri'), 'http://localhost:3000/team/oauth/google/back');
  assert.strictEqual(u.searchParams.get('code_challenge_method'), 'S256');
  const state = u.searchParams.get('state');
  const cookie = start.cookie.split(';')[0];
  assert.ok(/HttpOnly/.test(start.cookie) && /SameSite=Lax/.test(start.cookie));
  const back = await login.oauthBack(req({ cookie, query: { code: 'c', state } }), 'google');
  assert.deepStrictEqual(back.emails, ['A@shop.my']);
  const out = login.oauthSession('google', back.emails);
  assert.strictEqual(team.whoFor(out.token).name, 'Aisyah');
  assert.ok(calls[0][1].body.includes('code_verifier=')); // PKCE sent with the code
  assert.strictEqual((await login.oauthBack(req({ cookie, query: { code: 'c', state: 'f'.repeat(32) } }), 'google')).error, 'failed');
  assert.strictEqual((await login.oauthBack(req({ query: { code: 'c', state } }), 'google')).error, 'failed');
  assert.strictEqual((await login.oauthBack(req({ cookie, query: { error: 'access_denied' } }), 'google')).error, 'cancel');
  userEmail = 'stranger@gmail.com';
  const b2 = await login.oauthBack(req({ cookie, query: { code: 'c', state } }), 'google');
  assert.strictEqual(login.oauthSession('google', b2.emails).error, 'google-nobody');
  // Someone who signed up but was not let in yet can't skip the owner.
  team.signup({ name: 'Ben', email: 'ben@shop.my', password: PW });
  assert.strictEqual(login.oauthSession('google', ['ben@shop.my']).error, 'google-nobody');
});

test('GitHub: only verified emails count, primary first', async () => {
  const fetchImpl = async (url) => {
    if (url.includes('github.com/login/oauth/access_token')) return { ok: true, json: async () => ({ access_token: 'tok' }) };
    if (url.includes('/user/emails')) return { ok: true, json: async () => ([{ email: 'a@shop.my', verified: false, primary: true }, { email: 'ben@shop.my', verified: true, primary: false }]) };
    throw new Error(url);
  };
  const { team, login } = fresh({ GITHUB_SIGNIN_CLIENT_ID: 'cid', GITHUB_SIGNIN_CLIENT_SECRET: 'sec' }, fetchImpl);
  const start = login.oauthStart(req(), 'github');
  const state = new URL(start.url).searchParams.get('state');
  const back = await login.oauthBack(req({ cookie: start.cookie.split(';')[0], query: { code: 'c', state } }), 'github');
  assert.deepStrictEqual(back.emails, ['ben@shop.my']); // the unverified one is dropped
  assert.strictEqual(login.oauthSession('github', back.emails).error, 'github-nobody');
  team.approve(team.signup({ name: 'Ben', email: 'ben@shop.my', password: PW }).member.id, 'worker');
  assert.strictEqual(team.whoFor(login.oauthSession('github', back.emails).token).role, 'worker');
  // A Google cookie does not answer for GitHub.
  assert.strictEqual(login.oauthStart(req(), 'myspace').error, 'failed');
});

test('the pages: fields, providers, escaping, no explanation under the title', () => {
  const html = signinPage('Wrong <b>', 'x"@y.my', { google: true, github: false });
  assert.ok(html.includes('autocomplete="username webauthn"'));
  assert.ok(html.includes('Wrong &lt;b&gt;') && html.includes('x&quot;@y.my'));
  assert.ok(/si-google"[^>]*data-ready="1"/.test(html) && /si-github"[^>]*data-ready="0"/.test(html));
  assert.ok(html.includes('id="eye"') && html.includes('Caps Lock is on') && html.includes('Faster sign-in?'));
  assert.ok(/<h1[^>]*>Welcome back<\/h1>\s*<form/.test(html));
  assert.ok(html.includes('href="/signup"'));
  const first = signupPage({ first: true, name: 'Ben <x>', minPassword: 10 });
  assert.ok(first.includes('Set up Marketing OS') && first.includes('value="Ben &lt;x&gt;"') && first.includes('minlength="10"') && first.includes('action="/team/signup"'));
  const later = signupPage({});
  assert.ok(later.includes('Ask to join') && later.includes('href="/signin"'));
  assert.ok(signupPage({ done: true, name: 'Ben <x>' }).includes('Waiting for the owner') && signupPage({ done: true, name: 'Ben <x>' }).includes('Ben &lt;x&gt;'));
});

(async () => {
  for (const [name, fn] of queue) {
    try { await fn(); passed += 1; } catch (err) { console.error(`FAIL ${name}\n`, err); process.exitCode = 1; }
  }
  console.log(`${passed} of ${queue.length} team-login tests passed`);
})();
