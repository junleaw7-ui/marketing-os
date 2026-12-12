// The bell (notices.js) and team chat alerts (team-alerts.js).
// Run: npm run test:notices
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { buildNotices, createNoticeReads, nameOf } = require('../notices');
const { createTeamAlerts, messageFor, appOf, bodyFor } = require('../team-alerts');

let passed = 0;
async function test(name, fn) {
  try { await fn(); passed += 1; console.log(`ok   ${name}`); } catch (err) { console.log(`FAIL ${name}\n     ${err.message}`); process.exitCode = 1; }
}
const now = Date.parse('2026-12-12T10:00:00Z');
const t = (h) => new Date(now + h * 3600000).toISOString();
const entries = [
  { time: t(-5), event: 'proposed', id: 'a1', summary: 'Facebook post, Friday' },
  { time: t(-5), event: 'prepared', id: 'a1', summary: 'Facebook post, Friday', by: 'Aina (Writer)' },
  { time: t(-2), event: 'approved', id: 'a1', summary: 'Facebook post, Friday', by: 'Lee (Manager)' },
  { time: t(-1), event: 'published', id: 'a1', summary: 'Facebook post, Friday', by: 'Marketing OS' },
  { time: t(-3), event: 'prepared', id: 'a2', summary: 'Email to customers', by: 'Lee (Manager)' },
  { time: t(-0.5), event: 'rejected', id: 'a2', summary: 'Email to customers', by: 'Sam (Admin)' },
];
const aina = { name: 'Aina', role: 'writer', solo: false };
const lee = { name: 'Lee', role: 'manager', solo: false };

(async () => {
  await test('names are read from the log', () => {
    assert.strictEqual(nameOf('Aina (Writer)'), 'Aina');
    assert.strictEqual(nameOf('Lee (Manager), signed off'), 'Lee');
    assert.strictEqual(nameOf('owner (dashboard)'), '');
  });

  await test('a manager is told what was sent for approval, not their own sends', () => {
    const r = buildNotices({ entries, me: lee, now });
    const texts = r.items.map((n) => n.text);
    assert.ok(texts.some((x) => /Aina sent “Facebook post, Friday” for approval/.test(x)));
    assert.ok(!texts.some((x) => /Lee sent/.test(x)));
    // Lee prepared a2, Sam did not approve it
    assert.ok(texts.some((x) => /Sam did not approve “Email to customers”/.test(x)));
  });

  await test('a writer is told what happened to what they prepared, newest first', () => {
    const r = buildNotices({ entries, me: aina, now });
    assert.deepStrictEqual(r.items.map((n) => n.text), ['Posted: Facebook post, Friday', 'Lee approved “Facebook post, Friday”']);
    assert.strictEqual(r.items[0].href, '#/activity?open=a1');
    assert.strictEqual(r.unread, 2);
  });

  await test('read alerts stop counting', () => {
    const r = buildNotices({ entries, me: aina, now, readAt: t(-1.5) });
    assert.strictEqual(r.unread, 1);
    assert.strictEqual(r.items.find((n) => /approved/.test(n.text)).unread, false);
  });

  await test('with sign-in off the owner hears only posted, sent, failed and expired', () => {
    const r = buildNotices({ entries, me: { role: 'admin', solo: true, name: '' }, now });
    assert.deepStrictEqual(r.items.map((n) => n.text), ['Posted: Facebook post, Friday']);
  });

  await test('alerts older than 30 days are left out', () => {
    const old = [{ time: t(-24 * 31), event: 'prepared', id: 'x', summary: 'Old', by: 'Aina (Writer)' }];
    assert.strictEqual(buildNotices({ entries: old, me: lee, now }).items.length, 0);
  });

  await test('brand profile changes go to managers, and the answer to the writer', () => {
    const brand = [
      { id: 'v3', version: 3, status: 'waiting', by: 'Aina (Writer)', at: t(-1) },
      { id: 'v2', version: 2, status: 'approved', by: 'Aina (Writer)', at: t(-30), decidedBy: 'Lee (Manager)', decidedAt: t(-20) },
    ];
    assert.match(buildNotices({ brand, me: lee, now }).items[0].text, /Aina changed the brand profile \(version 3\)/);
    assert.match(buildNotices({ brand, me: aina, now }).items[0].text, /Lee approved your brand profile change \(version 2\)/);
  });

  await test('only chat webhook hosts are accepted, over https', () => {
    assert.strictEqual(appOf('https://hooks.slack.com/services/T/B/x'), 'slack');
    assert.strictEqual(appOf('https://example.webhook.office.com/webhookb2/x'), 'teams');
    assert.strictEqual(appOf('https://chat.googleapis.com/v1/spaces/x/messages?key=k'), 'google-chat');
    assert.strictEqual(appOf('https://discord.com/api/webhooks/1/x'), 'discord');
    assert.strictEqual(appOf('http://hooks.slack.com/services/x'), '');
    assert.strictEqual(appOf('https://evil.example/hooks.slack.com'), '');
    assert.strictEqual(appOf('https://127.0.0.1/x'), '');
  });

  await test('chat messages say what happened with a link back, and skip other steps', () => {
    assert.strictEqual(messageFor({ event: 'prepared', id: 'a1', summary: 'Facebook post', by: 'Aina (Writer)' }, 'http://127.0.0.1:3000/'),
      'Marketing OS: Aina (Writer) sent “Facebook post” for approval. http://127.0.0.1:3000/#/activity?open=a1');
    assert.strictEqual(messageFor({ event: 'proposed', id: 'a1' }, ''), '');
    assert.deepStrictEqual(bodyFor('discord', 'x'), { content: 'x' });
    assert.deepStrictEqual(bodyFor('google-chat', 'x'), { text: 'x' });
  });

  await test('alerts are posted only when on, and a failing chat never throws', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mos-alerts-'));
    const sent = [];
    const fetchImpl = async (url, opts) => { sent.push([url, JSON.parse(opts.body)]); return { ok: true }; };
    const ta = createTeamAlerts({ file: path.join(dir, 'a.json'), fetchImpl });
    ta.fromLog({ event: 'approved', id: 'a1', summary: 'P', by: 'Lee (Manager)' });
    assert.strictEqual(sent.length, 0);
    assert.ok(ta.save({ url: 'https://evil.example/x' }).error);
    assert.ok(ta.save({ on: true }).error, 'no link yet');
    const v = ta.save({ url: 'https://hooks.slack.com/services/T/B/x', on: true });
    assert.deepStrictEqual([v.on, v.app, 'url' in v], [true, 'slack', false]);
    ta.fromLog({ event: 'approved', id: 'a1', summary: 'P', by: 'Lee (Manager)' });
    await new Promise((r) => setTimeout(r, 10));
    assert.strictEqual(sent.length, 1);
    assert.match(sent[0][1].text, /Lee \(Manager\) approved “P”/);
    const bad = createTeamAlerts({ file: path.join(dir, 'a.json'), fetchImpl: async () => { throw new Error('down'); } });
    let told = '';
    bad.fromLog({ event: 'failed', id: 'a1', summary: 'P' }, (err) => { told = err.message; });
    await new Promise((r) => setTimeout(r, 10));
    assert.strictEqual(told, 'down');
    const off = createTeamAlerts({ file: path.join(dir, 'a.json'), fetchImpl, disabled: true });
    assert.deepStrictEqual(await off.test(), { sent: false });
  });

  await test('the read marker is kept per person', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mos-reads-'));
    const r = createNoticeReads(path.join(dir, 'r.json'));
    assert.strictEqual(r.get('m1'), '');
    r.mark('m1', '2026-12-12T09:00:00.000Z');
    assert.strictEqual(r.get('m1'), '2026-12-12T09:00:00.000Z');
    assert.strictEqual(r.get('m2'), '');
  });

  console.log(`\n${passed} passed`);
})();
