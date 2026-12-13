// Ad campaigns: a group of ads with its own money, dates and goal; numbers
// added up from the apps; Keep / Stop / Add money by fixed rules.
// Temporary folder; nothing leaves this computer. Run: npm run test:ad-campaigns
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createAdCampaigns } = require('../ad-campaigns');

let passed = 0;
function test(name, fn) {
  try { fn(); passed += 1; console.log(`ok   ${name}`); } catch (err) { console.log(`FAIL ${name}\n     ${err.stack}`); process.exitCode = 1; }
}
const NOW = Date.UTC(2026, 11, 13, 4);
const fresh = () => createAdCampaigns({ root: fs.mkdtempSync(path.join(os.tmpdir(), 'mos-camp-')), now: () => NOW });
const ad = (action, extra) => ({ id: `ad-${action}`, action, app: 'meta', state: 'running', total: 50, spent: 0, reach: null, clicks: null, messages: null, ...extra });

test('making one: name, goal, money and an end day are checked', () => {
  const c = fresh();
  assert.ok(c.create('', { name: 'x', goal: 'see', total: 100, end: '2026-12-20' }).error);
  assert.ok(c.create('', { name: 'Year end', goal: 'sales', total: 100, end: '2026-12-20' }).error); // not a goal an app reports
  assert.ok(c.create('', { name: 'Year end', goal: 'see', total: 0, end: '2026-12-20' }).error);
  assert.ok(c.create('', { name: 'Year end', goal: 'see', total: 100, end: '2026-12-01' }).error); // passed
  const ok = c.create('', { name: 'Year end', goal: 'messages', total: 'RM 150', end: '2026-12-31' }, 'Aisyah');
  assert.strictEqual(ok.campaign.totalSen, 15000);
  assert.strictEqual(ok.campaign.start, '2026-12-13');
  assert.ok(c.create('', { name: 'year END', goal: 'see', total: 50, end: '2026-12-31' }).error); // same name
  assert.strictEqual(c.list('idex').length, 0); // each business its own
});

test('money: ads waiting or running hold their budget; no ad may need more than is left', () => {
  const c = fresh();
  const id = c.create('', { name: 'Raya', goal: 'see', total: 100, end: '2026-12-31' }).campaign.id;
  c.attach('', id, 'a1');
  c.attach('', id, 'a2');
  const actions = [{ id: 'a2', status: 'pending', payload: { totalSen: 3000 } }];
  const ads = [ad('a1', { total: 50, spent: 10 })];
  assert.strictEqual(c.room('', id, 2000, ads, actions), ''); // 100 - 50 - 30 = 20 left
  assert.ok(/RM 20.00 left/.test(c.room('', id, 2100, ads, actions)));
  assert.strictEqual(c.room('', id, 5000, ads, actions, 'a2'), ''); // approving a2 itself: its own hold does not count
  // A stopped ad holds only what it spent.
  assert.strictEqual(c.room('', id, 5000, [ad('a1', { state: 'stopped', spent: 10 })], actions), '');
  assert.ok(c.addMoney('', id, 0).error);
  c.addMoney('', id, 50);
  assert.strictEqual(c.room('', id, 7000, ads, actions), '');
  c.markStopped('', id);
  assert.ok(/stopped/.test(c.room('', id, 100, ads, actions)));
  assert.ok(/Pick a campaign/.test(c.room('', 'nope', 100, ads, actions)));
});

test('numbers: added up from the apps; a number no app gave stays unknown', () => {
  const c = fresh();
  const id = c.create('', { name: 'Serum', goal: 'messages', total: 200, end: '2026-12-31' }).campaign.id;
  c.attach('', id, 'a1'); c.attach('', id, 'a2');
  const [r] = c.summarize('', [ad('a1', { spent: 30, reach: 1000, messages: 6 }), ad('a2', { app: 'tiktok', spent: 20, reach: 500 })], []);
  assert.deepStrictEqual([r.spent, r.reach, r.clicks, r.messages, r.result, r.costPerResult], [50, 1500, null, 6, 6, 8.33]);
  assert.deepStrictEqual(r.apps.sort(), ['meta', 'tiktok']);
  assert.strictEqual(r.left, 100);
});

test('what to do: too early, stop, add money, keep, by fixed rules', () => {
  const c = fresh();
  const mk = (name, goal, total) => c.create('', { name, goal, total, end: '2026-12-31' }).campaign.id;
  const early = mk('Early', 'see', 100);
  const bad = mk('Bad', 'messages', 100); c.attach('', bad, 'b1');
  const good = mk('Good', 'messages', 100); c.attach('', good, 'g1');
  const ok = mk('Ok', 'messages', 100); c.attach('', ok, 'o1');
  const ads = [ad('b1', { total: 100, spent: 60, messages: 0 }), ad('g1', { total: 90, spent: 80, messages: 20 }), ad('o1', { total: 40, spent: 30, messages: 3 })];
  const by = Object.fromEntries(c.summarize('', ads, []).map((r) => [r.name, r.next.kind]));
  assert.deepStrictEqual(by, { Early: 'wait', Bad: 'stop', Good: 'add', Ok: 'keep' });
});

console.log(`\n${passed} passed`);
