// npm run test:safety — safe saving, the daily backup, sends cut off by a
// stop, and the Activity list. Works in a temporary folder only.
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { writeSafe } = require('../safe-write');
const { createBackups } = require('../backup');
const { createActions } = require('../actions');
const { buildActivity } = require('../activity');
const { PLAIN_RUN_ARGS } = require('../connectors');

let passed = 0;
async function test(name, fn) {
  try { await fn(); passed += 1; console.log(`ok   ${name}`); } catch (err) { console.log(`FAIL ${name}\n     ${err.message}`); process.exitCode = 1; }
}
const temp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'mos-safety-'));
const put = (root, rel, text) => { const f = path.join(root, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, text); return f; };

(async () => {
  await test('a save replaces the file whole and leaves nothing beside it', () => {
    const root = temp();
    const f = put(root, 'a.json', '{"n":1}');
    writeSafe(f, '{"n":2}');
    assert.strictEqual(fs.readFileSync(f, 'utf8'), '{"n":2}');
    assert.deepStrictEqual(fs.readdirSync(root), ['a.json']);
  });
  await test('a file that was cut off earlier is kept aside, not lost', () => {
    const root = temp();
    const f = put(root, 'a.json', '{"customers":[{"name":"Aisy');
    writeSafe(f, '{}');
    const kept = fs.readdirSync(root).find((n) => n.startsWith('a.json.damaged-'));
    assert.ok(kept && fs.readFileSync(path.join(root, kept), 'utf8').includes('Aisy'));
  });

  let clock = Date.parse('2026-12-01T04:00:00Z');
  const root = temp();
  const dir = path.join(temp(), 'backups');
  const b = createBackups({ root, dir, now: () => clock, keep: 3 });
  await test('one backup a day, with customers and photos but never the keys', async () => {
    put(root, '.env', 'SECRET=1');
    put(root, 'clients/shop/customers.json', '{"contacts":[]}');
    put(root, 'memory/media/p.png', 'PHOTO');
    put(root, 'actions/a.json', '{}');
    await b.daily();
    assert.strictEqual(await b.daily(), null);
    const day = path.join(dir, b.list()[0].day);
    assert.ok(fs.existsSync(path.join(day, 'clients/shop/customers.json')) && fs.existsSync(path.join(day, 'memory/media/p.png')));
    assert.ok(!fs.existsSync(path.join(day, '.env')));
    assert.strictEqual(b.list()[0].files, 3);
  });
  await test('an unchanged photo is stored once; only the newest days stay', async () => {
    const first = b.list()[0].day;
    put(root, 'clients/shop/customers.json', '{"contacts":[1]}');
    for (let i = 0; i < 4; i += 1) { clock += 24 * 3600 * 1000; await b.daily(); } // eslint-disable-line no-await-in-loop
    const days = b.list().map((x) => x.day);
    assert.strictEqual(days.length, 3);
    assert.ok(!days.includes(first));
    const ino = (d) => fs.statSync(path.join(dir, d, 'memory/media/p.png'), { bigint: true }).ino;
    assert.strictEqual(ino(days[0]), ino(days[1]));
  });
  await test('restore puts a day back and saves what it replaces', async () => {
    const day = b.list()[0].day;
    put(root, 'clients/shop/customers.json', 'BROKEN');
    put(root, 'clients/shop/new.json', '{}');
    const out = await b.restore(day);
    assert.strictEqual(fs.readFileSync(path.join(root, 'clients/shop/customers.json'), 'utf8'), '{"contacts":[1]}');
    assert.ok(fs.existsSync(path.join(root, 'clients/shop/new.json')));
    assert.strictEqual(fs.readFileSync(path.join(out.aside, 'clients/shop/customers.json'), 'utf8'), 'BROKEN');
    await assert.rejects(() => b.restore('../x'));
  });
  await test('a failed backup says so and keeps the last good one', async () => {
    const before = b.list().length;
    const bad = createBackups({ root: path.join(root, 'nothing-here'), dir, now: () => clock + 24 * 3600 * 1000 });
    await assert.rejects(() => bad.run());
    assert.ok(bad.status().error);
    assert.strictEqual(b.list().length, before);
  });

  await test('a send cut off by a stop is marked, never sent again by itself', () => {
    const r = temp();
    const actions = createActions(r);
    const make = (connector, payload) => actions.propose({ connector, action: 'x', summary: 's', preview: 'p', payload });
    const email = make('gmail', { to: 'a@b.c' });
    const post = make('meta-post', { platforms: ['facebook', 'instagram'], posted: { facebook: { id: '1' } }, sending: 'now' });
    const waiting = make('meta-post', { platforms: ['facebook'] });
    const set = (item, status) => { const f = path.join(r, 'actions', `${item.id}.json`); const x = JSON.parse(fs.readFileSync(f, 'utf8')); x.status = status; fs.writeFileSync(f, JSON.stringify(x)); };
    set(email, 'running'); set(post, 'scheduled'); set(waiting, 'scheduled');
    assert.strictEqual(actions.recover(), 2);
    assert.ok(/Gmail Sent/.test(actions.read(email.id).result));
    const p = actions.read(post.id);
    assert.strictEqual(p.status, 'failed');
    assert.ok(/did go out on facebook/.test(p.result) && !p.payload.sending);
    assert.strictEqual(actions.read(waiting.id).status, 'scheduled');
    assert.strictEqual(actions.recover(), 0);
  });

  await test('Activity: one line per send with who approved it, newest first', () => {
    const e = (event, time, extra = {}) => ({ id: 'a1', event, time, summary: 'Facebook post', connector: 'meta-post', ...extra });
    const items = buildActivity({
      entries: [e('proposed', '2026-12-01T01:00:00Z'), e('approved', '2026-12-01T01:01:00Z', { by: 'owner (dashboard)' }), e('published', '2026-12-01T01:02:00Z', { result: 'Posted.' }),
        { event: 'paused', time: '2026-12-02T00:00:00Z', business: 'all' }],
      actions: [{ id: 'a1', status: 'published', result: 'Posted.', preview: 'Hello', draft: 'd.md', payload: { platforms: ['facebook'], posted: { facebook: { url: 'https://x' } } } }],
      replies: [{ id: 'm1', from: 'Mei', channel: 'Shopee chat', at: '2026-12-03T00:00:00Z' }],
      postOf: (d) => (d === 'd.md' ? 't1' : ''),
    });
    assert.deepStrictEqual(items.map((x) => x.status), ['hand', 'paused', 'published']);
    assert.deepStrictEqual([items[2].group, items[2].approvedBy, items[2].post, items[2].links[0], items[2].steps.length], ['sent', 'owner (dashboard)', 't1', 'https://x', 3]);
    assert.ok(!JSON.stringify(items).includes('payload'));
  });

  await test('a run with no app may only read attached files, and sees no online apps', () => {
    assert.deepStrictEqual(PLAIN_RUN_ARGS, ['--tools', 'Read', '--strict-mcp-config']);
    const server = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
    assert.ok(server.includes('connectorRun ? connectorRun.args : ONLINE ? [] : PLAIN_RUN_ARGS'));
    assert.strictEqual((server.match(/execFile\('claude'/g) || []).length, 1, 'every run starts in one place');
  });

  console.log(`\n${passed} passed`);
})();
