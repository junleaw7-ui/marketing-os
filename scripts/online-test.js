// npm run test:online — the online copy's access code, switched-off parts,
// daily cap, what the Claude program is given, and data kept across updates.
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const express = require('express');
const { createOnline } = require('../online');
const { linkData, FILES: KEPT_FILES } = require('./online-start');
const { appFiles } = require('./try-online');

(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mos-online-'));
  const site = 'https://friends.example';
  const env = { ONLINE: '1', ACCESS_CODE: 'kopi-ais-2026', PUBLIC_URL: `${site}/`, DAILY_RUNS: '2', DATA_DIR: '/data', PATH: 'p', ANTHROPIC_API_KEY: 'a', GEMINI_API_KEY: 'g' };
  assert.strictEqual(createOnline({ env: {}, root: tmp }), null, 'off on the owner\'s computer');
  assert.throws(() => createOnline({ env: { ...env, ACCESS_CODE: 'short' }, root: tmp }), /ACCESS_CODE/);
  assert.throws(() => createOnline({ env: { ...env, PUBLIC_URL: '' }, root: tmp }), /PUBLIC_URL/);

  let clock = Date.parse('2026-12-10T04:00:00Z');
  const online = createOnline({ env, root: tmp, now: () => clock });
  const app = express();
  app.use(online.router);
  app.use((req, res) => res.json({ in: true }));
  const server = app.listen(0, '127.0.0.1');
  await new Promise((r) => { server.once('listening', r); });
  const base = `http://127.0.0.1:${server.address().port}`;
  const get = (p, headers = {}) => fetch(base + p, { headers, redirect: 'manual' });
  const post = (p, headers = {}, method = 'POST') => fetch(base + p, { method, headers: { origin: site, ...headers } });
  const login = (code) => fetch(`${base}/login`, { method: 'POST', body: new URLSearchParams({ code }), redirect: 'manual' });

  assert.strictEqual((await get('/healthz')).status, 200);
  assert.strictEqual((await get('/customers')).status, 401);
  assert.match(await (await get('/', { accept: 'text/html' })).text(), /Access code/);
  assert.strictEqual((await login('wrong')).status, 401);
  const ok = await login('kopi-ais-2026');
  assert.strictEqual(ok.status, 303);
  assert.match(ok.headers.get('set-cookie'), /HttpOnly; Secure; SameSite=Lax/);
  const cookie = ok.headers.get('set-cookie').split(';')[0];
  assert.strictEqual((await get('/customers', { cookie })).status, 200);
  assert.strictEqual((await get('/customers', { cookie: cookie.replace(/.$/, (c) => (c === '0' ? '1' : '0')) })).status, 401, 'changed cookie');

  assert.strictEqual((await post('/run-skill', { cookie })).status, 200);
  assert.strictEqual((await post('/run-skill', { cookie, origin: 'https://other.example' })).status, 403);
  for (const p of ['/schedule/prepare', '/email-post/prepare', '/actions/abc/decide', '/inbox/a/send', '/canva/make', '/media/video', '/media/clip', '/media/join', '/Schedule/Prepare', '/webhooks/whatsapp']) {
    assert.strictEqual((await post(p, { cookie })).status, 403, p); // eslint-disable-line no-await-in-loop
  }
  assert.strictEqual((await post('/connectors/gmail', { cookie }, 'PUT')).status, 403);

  assert(online.takeRun() && online.takeRun() && !online.takeRun(), 'two a day');
  const run = { cookie, 'x-run-id': 'a'.repeat(20) };
  assert.strictEqual((await post('/run-skill', run)).status, 429);
  assert.strictEqual((await post('/media/images', run)).status, 200, 'photos have their own cap');
  clock += 24 * 3600 * 1000;
  assert.strictEqual(online.used(), 0, 'a new day');

  // A team that signed in: no access code, and posting and sending pass on
  // to the server (which checks each person's role there), but only on a
  // copy set to post (POSTING=1, 22 Dec 2026).
  assert.throws(() => createOnline({ env: { ...env, POSTING: '1', OPEN: '1' }, root: tmp }), /POSTING=1 cannot be used with OPEN=1/);
  {
    const noPost = createOnline({ env, root: tmp, now: () => clock, teamOn: () => true });
    const a3 = express();
    a3.use(noPost.router);
    a3.use((req, res) => res.json({ in: true }));
    const s3 = a3.listen(0, '127.0.0.1');
    await new Promise((r) => { s3.once('listening', r); });
    const b3 = `http://127.0.0.1:${s3.address().port}`;
    assert.strictEqual(noPost.posting, false);
    assert.strictEqual((await fetch(`${b3}/schedule/prepare`, { method: 'POST', headers: { origin: site } })).status, 403, 'a team alone does not switch posting on');
    assert.strictEqual((await fetch(`${b3}/webhooks/meta`, { method: 'POST' })).status, 403, 'nor Meta\'s webhook');
    s3.close();
  }
  let team = false;
  const teamCopy = createOnline({ env: { ...env, POSTING: '1' }, root: tmp, now: () => clock, teamOn: () => team });
  assert.strictEqual(teamCopy.posting, true);
  const openApp = express();
  openApp.use(teamCopy.router);
  openApp.use((req, res) => res.json({ in: true }));
  const server2 = openApp.listen(0, '127.0.0.1');
  await new Promise((r) => { server2.once('listening', r); });
  const base2 = `http://127.0.0.1:${server2.address().port}`;
  const post2 = (p) => fetch(base2 + p, { method: 'POST', headers: { origin: site } });
  assert.strictEqual((await post2('/schedule/prepare')).status, 401, 'no team yet: the code first');
  team = true;
  assert.strictEqual((await fetch(`${base2}/customers`)).status, 200, 'the team signs in instead of the code');
  assert.strictEqual((await fetch(`${base2}/webhooks/whatsapp`, { method: 'POST' })).status, 200, 'Meta\'s webhook has no page address');
  for (const p of ['/schedule/prepare', '/actions/abc/decide', '/inbox/a/send']) {
    assert.strictEqual((await post2(p)).status, 200, p); // eslint-disable-line no-await-in-loop
  }
  assert.strictEqual((await fetch(`${base2}/actions/abc/decide`, { method: 'POST', headers: { origin: 'https://other.example' } })).status, 403, 'still only from our own page');
  server2.close();

  assert.deepStrictEqual(Object.keys(online.childEnv()).sort(), ['ANTHROPIC_API_KEY', 'PATH']);
  for (let i = 0; i < 20; i += 1) await login('nope'); // eslint-disable-line no-await-in-loop
  assert.strictEqual((await login('kopi-ais-2026')).status, 429);
  clock += 31 * 24 * 3600 * 1000;
  assert.strictEqual((await get('/customers', { cookie })).status, 401, 'signed out after 30 days');
  server.close();

  // An update brings a fresh app folder; what people made is still there.
  const data = path.join(tmp, 'data');
  const fresh = (name) => { const d = path.join(tmp, name); fs.mkdirSync(path.join(d, 'memory'), { recursive: true }); fs.writeFileSync(path.join(d, 'memory', 'business.json'), '{}'); return d; };
  const one = fresh('one');
  linkData(one, data, { files: {} });
  fs.writeFileSync(path.join(one, 'memory', 'library.json'), 'mine');
  const two = fresh('two');
  linkData(two, data, { files: {} });
  linkData(two, data, { files: {} });
  assert.strictEqual(fs.readFileSync(path.join(two, 'memory', 'library.json'), 'utf8'), 'mine');
  // The Connected apps switches live on the host's disk too: an update had
  // switched Facebook and Instagram posting off (23 Dec 2026).
  assert('connectors.local.json' in KEPT_FILES, 'connected apps kept across updates');

  // A try from the owner's computer copies no private records.
  const copied = appFiles(path.join(__dirname, '..'));
  assert(copied.includes('server.js') && copied.includes('BRAND.md'));
  assert.deepStrictEqual(copied.filter((f) => /^(MEMORY|logs\/|clients\/|actions\/|\.env|memory\/(?!active-todos|business))/.test(f)), []);

  {
  // Open copy (OPEN=1): no code, no cap unless DAILY_RUNS is set.
  const openEnv = { ONLINE: '1', OPEN: '1', PUBLIC_URL: 'https://mos.example.com,https://mos-2.example.com' };
  const opened = createOnline({ env: openEnv, root: tmp });
  assert(opened.open);
  assert.deepStrictEqual(opened.origins, ['https://mos.example.com', 'https://mos-2.example.com']);
  for (let i = 0; i < 100; i += 1) assert(opened.takeRun(), 'no cap');
  const capped = createOnline({ env: { ...openEnv, DAILY_RUNS: '1' }, root: fs.mkdtempSync(path.join(os.tmpdir(), 'mos-cap-')) });
  assert(capped.takeRun() && !capped.takeRun());
  const openApp = express();
  openApp.use(opened.router);
  openApp.use((req, res) => res.json({ in: true }));
  const openServer = openApp.listen(0, '127.0.0.1');
  await new Promise((r) => { openServer.once('listening', r); });
  const openBase = `http://127.0.0.1:${openServer.address().port}`;
  assert.deepStrictEqual(await (await fetch(`${openBase}/anything`)).json(), { in: true }, 'no access code asked');
  const off = await fetch(`${openBase}/media/make-video`, { method: 'POST', headers: { origin: 'https://mos.example.com' } });
  assert.strictEqual(off.status, 403);
  assert.match((await off.json()).error, /installed on your own computer/);
  openServer.close();
  }
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log('online: all checks passed');
})().catch((err) => { console.error(err); process.exit(1); });
