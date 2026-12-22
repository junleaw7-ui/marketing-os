// npm run test:runs — a run's answer is kept when the page that asked for it
// is gone (runs.js).
const assert = require('assert');
const express = require('express');
const { createRuns, stopped, STOPPED } = require('../runs');

// Waits for a state instead of a fixed time, so a busy computer still passes.
const until = async (check) => {
  for (let i = 0; i < 200; i += 1) { if (check()) return; await wait(25); } // eslint-disable-line no-await-in-loop
  throw new Error('It never got there.');
};
const wait = (ms) => new Promise((r) => { setTimeout(r, ms); });

(async () => {
  let clock = 1000;
  const runs = createRuns({ keepMs: 5000, now: () => clock });
  const app = express();
  app.use(express.json());
  app.use(runs.middleware);
  let ran = 0;
  app.post('/slow', (req, res) => { ran += 1; setTimeout(() => res.json({ ok: req.body.n }), 800); });
  app.post('/steps', async (req, res) => { runs.step('Read your brand profile'); await wait(30); const step = runs.stepper(); step('Writing'); step('Writing'); await wait(400); res.json({ ok: 1 }); });
  // Work in steps that asks before each one, and a program ended on Stop.
  let made = 0; let killed = 0;
  app.post('/steps-paid', async (req, res) => {
    runs.watcher().onCancel(() => { killed += 1; });
    for (let i = 0; i < 20; i += 1) { if (stopped()) break; made += 1; await wait(40); } // eslint-disable-line no-await-in-loop
    res.json({ made });
  });
  app.post('/bad', (req, res) => res.status(400).json({ error: 'No.' }));
  app.post('/crash', () => { throw new Error('boom'); });
  app.use((err, req, res, next) => { res.status(500).send('error page'); }); // eslint-disable-line no-unused-vars
  const server = app.listen(0, '127.0.0.1');
  await new Promise((r) => { server.once('listening', r); });
  const base = `http://127.0.0.1:${server.address().port}`;
  const post = (path, id, extra = {}) => fetch(base + path, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(id ? { 'X-Run-Id': id } : {}) }, body: '{"n":7}', ...extra });

  // What a run is doing shows while it works, and only for that run.
  const s = 'dddddddd-dddd-dddd-dddd-dddddddddddd';
  const working = post('/steps', s);
  await until(() => runs.get(s) && (runs.get(s).steps || []).length === 2);
  assert.deepStrictEqual(runs.get(s), { state: 'running', steps: ['Read your brand profile', 'Writing'] });
  await working;
  runs.step('Outside any run');
  assert.ok(!runs.get(s).steps);

  // The page goes away in the middle of a run: it finishes, the answer is kept.
  const a = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
  const gone = new AbortController();
  const asked = post('/slow', a, { signal: gone.signal }).catch(() => 'left');
  await until(() => runs.get(a));
  assert.deepStrictEqual(runs.get(a), { state: 'running' });
  gone.abort();
  assert.strictEqual(await asked, 'left');
  await until(() => runs.get(a).state === 'done');
  assert.deepStrictEqual(runs.get(a), { state: 'done', status: 200, body: { ok: 7 } });

  // The same run is never started twice.
  assert.strictEqual((await post('/slow', a)).status, 409);
  assert.strictEqual(ran, 1);

  // A refusal and a crash are kept as such.
  const b = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
  await post('/bad', b);
  assert.deepStrictEqual(runs.get(b), { state: 'done', status: 400, body: { error: 'No.' } });
  const c = 'cccccccc-cccc-cccc-cccc-cccccccccccc';
  await (await post('/crash', c)).text();
  await until(() => runs.get(c).state === 'done');
  assert.strictEqual(runs.get(c).status, 500);
  assert.ok(runs.get(c).body.error);

  // No id, or an odd one: an ordinary request, nothing kept.
  assert.deepStrictEqual(await (await post('/slow')).json(), { ok: 7 });
  await post('/bad', '../x');
  assert.strictEqual(runs.get('../x'), null);

  // Stop: the run ends at once for the page, its program is ended, and work
  // in steps goes no further (22 Dec 2026).
  const x = 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee';
  const going = post('/steps-paid', x);
  await until(() => made >= 2);
  assert.deepStrictEqual(runs.cancel(x), { ok: true });
  assert.strictEqual(killed, 1);
  assert.deepStrictEqual(runs.get(x), { state: 'done', status: 499, body: { error: STOPPED, stopped: true } });
  const late = await (await going).json();
  assert.ok(late.made < 20 && late.made === made, 'no step after Stop');
  assert.deepStrictEqual(runs.get(x).body, { error: STOPPED, stopped: true }, 'the late answer does not replace Stopped');
  assert.ok(runs.cancel('ffffffff-ffff-ffff-ffff-ffffffffffff').error);

  // Old answers go.
  clock += 6000;
  assert.strictEqual(runs.get(a), null);

  server.close();
  console.log('runs: all checks passed');
})().catch((err) => { console.error(err); process.exit(1); });
