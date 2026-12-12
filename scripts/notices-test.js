// The bell (notices.js).
// Run: npm run test:notices
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { buildNotices, createNoticeReads, nameOf } = require('../notices');

let passed = 0;
async function test(name, fn) {
  try { await fn(); passed += 1; console.log(`ok   ${name}`); } catch (err) { console.log(`FAIL ${name}\n     ${err.message}`); process.exitCode = 1; }
}
const now = Date.parse('2026-12-12T10:00:00Z');
const t = (h) => new Date(now + h * 3600000).toISOString();
const entries = [
  { time: t(-5), event: 'proposed', id: 'a1', summary: 'Facebook post, Friday' },
  { time: t(-5), event: 'prepared', id: 'a1', summary: 'Facebook post, Friday', by: 'Aina (Worker)' },
  { time: t(-2), event: 'approved', id: 'a1', summary: 'Facebook post, Friday', by: 'Aina (Worker)' },
  { time: t(-1), event: 'published', id: 'a1', summary: 'Facebook post, Friday', by: 'Marketing OS' },
  { time: t(-3), event: 'prepared', id: 'a2', summary: 'Email to customers', by: 'Sam (Owner)' },
  { time: t(-0.5), event: 'failed', id: 'a2', summary: 'Email to customers', by: 'Marketing OS' },
];
const aina = { name: 'Aina', role: 'worker', solo: false };
const sam = { name: 'Sam', role: 'admin', solo: false };

(async () => {
  await test('names are read from the log', () => {
    assert.strictEqual(nameOf('Aina (Worker)'), 'Aina');
    assert.strictEqual(nameOf('Sam (Owner), signed off'), 'Sam');
    assert.strictEqual(nameOf('owner (dashboard)'), '');
  });

  await test('the owner hears what went out or did not, from anyone', () => {
    const r = buildNotices({ entries, me: sam, now });
    assert.deepStrictEqual(r.items.map((n) => n.text), ['Did not go out: Email to customers', 'Posted: Facebook post, Friday']);
    assert.strictEqual(r.items[0].icon, 'circle-alert');
  });

  await test('a worker hears only about what they prepared', () => {
    const r = buildNotices({ entries, me: aina, now });
    assert.deepStrictEqual(r.items.map((n) => n.text), ['Posted: Facebook post, Friday']);
    assert.strictEqual(r.items[0].href, '#/activity?open=a1');
    assert.strictEqual(r.unread, 1);
  });

  await test('read alerts stop counting', () => {
    const r = buildNotices({ entries, me: sam, now, readAt: t(-0.75) });
    assert.strictEqual(r.unread, 1);
    assert.strictEqual(r.items.find((n) => /Posted/.test(n.text)).unread, false);
  });

  await test('with sign-in off the owner hears everything that went out or did not', () => {
    const r = buildNotices({ entries, me: { role: 'admin', solo: true, name: '' }, now });
    assert.strictEqual(r.items.length, 2);
  });

  await test('alerts older than 30 days are left out', () => {
    const old = [{ time: t(-24 * 31), event: 'failed', id: 'x', summary: 'Old' }];
    assert.strictEqual(buildNotices({ entries: old, me: sam, now }).items.length, 0);
  });

  await test('the owner hears when a worker changed the brand profile', () => {
    const brand = [
      { id: 'v3', version: 3, status: 'live', by: 'Aina (Worker)', at: t(-1) },
      { id: 'v2', version: 2, status: 'replaced', by: 'Sam (Owner)', at: t(-30) },
    ];
    assert.deepStrictEqual(buildNotices({ brand, me: sam, now }).items.map((n) => n.text), ['Aina changed the brand profile (version 3)']);
    assert.strictEqual(buildNotices({ brand, me: aina, now }).items.length, 0);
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
