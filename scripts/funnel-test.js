// Goal, funnel, customer stages and where customers found the business
// (funnel.js), and what reads them: Inbox, Customers, What to do next and
// Needs you. Run: npm run test:funnel
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const F = require('../funnel');
const { createInbox } = require('../inbox');
const { createCustomers } = require('../customers');
const { nextSteps } = require('../nextsteps');
const { buildNeeds } = require('../needs');

let passed = 0;
function test(name, fn) {
  try { fn(); passed += 1; console.log(`ok   ${name}`); } catch (err) { console.log(`FAIL ${name}\n     ${err.message}`); process.exitCode = 1; }
}
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'mos-funnel-'));
const step = (f, key) => f.steps.find((s) => s.key === key);

test('a funnel with no records says no numbers yet, never 0', () => {
  const f = F.buildFunnel({});
  assert.strictEqual(step(f, 'seen').value, null);
  assert.strictEqual(step(f, 'reacted').value, null);
  assert.strictEqual(step(f, 'bought').value, null);
  assert.strictEqual(step(f, 'rm').value, null);
  assert.strictEqual(step(f, 'asked').value, 0); // the Inbox is a record: 0 messages is real
  assert.strictEqual(f.closed, null);
});

test('each step is counted from posts, messages, typed orders and money sheets', () => {
  const f = F.buildFunnel({
    posts: [
      { results: { views: 1000, likes: 40, comments: 5, orders: 2 } },
      { results: { views: 500, likes: null, comments: null } },
      { results: null },
    ],
    asked: [{ stage: 'bought', found: 'instagram' }, { stage: 'talking', found: 'instagram' }, { stage: 'repeat', found: 'tiktok' }, { stage: '', found: '' }],
    enquiries: 3,
    marked: true,
    money: [{ label: 'Sales (RM)', now: 1250 }, { label: 'Empty', now: null }],
  });
  assert.strictEqual(step(f, 'seen').value, 1500);
  assert.strictEqual(step(f, 'reacted').value, 45);
  assert.strictEqual(step(f, 'asked').value, 7);
  assert.strictEqual(step(f, 'bought').value, 4); // 2 marked + 2 typed orders
  assert.strictEqual(step(f, 'rm').value, 1250);
  assert.deepStrictEqual(f.closed, { bought: 2, asked: 4 });
  assert.deepStrictEqual(f.byFound.map((x) => [x.key, x.asked, x.bought]), [['instagram', 2, 1], ['tiktok', 1, 1]]);
  assert.strictEqual(f.foundMarked, 3);
  assert.strictEqual(f.boughtMarked, 2);
});

test('bought is no numbers yet until a message is marked or an order typed', () => {
  assert.strictEqual(step(F.buildFunnel({ asked: [{ stage: '' }] }), 'bought').value, null);
  assert.strictEqual(step(F.buildFunnel({ asked: [{ stage: '' }], marked: true }), 'bought').value, 0);
  assert.strictEqual(step(F.buildFunnel({ posts: [{ results: { orders: 0 } }] }), 'bought').value, 0);
});

test('customer stages are counted; follow-ups are Talking for 3 days or more', () => {
  assert.deepStrictEqual(F.stageCounts([{ stage: 'bought' }, { stage: 'bought' }, { stage: 'lost' }, { stage: 'x' }, {}]), { new: 0, talking: 0, bought: 2, repeat: 0, lost: 1 });
  const now = Date.parse('2026-12-13T10:00:00Z');
  const ago = (d) => new Date(now - d * 864e5).toISOString();
  const n = F.followUps({ now, messages: [{ stage: 'talking', stageAt: ago(3) }, { stage: 'talking', stageAt: ago(1) }, { stage: 'bought', stageAt: ago(9) }], contacts: [{ stage: 'talking', stageAt: ago(5) }] });
  assert.strictEqual(n, 2);
});

test('an Inbox message keeps its stage, when it changed, and where they found you', () => {
  const dir = tmp();
  const inbox = createInbox({ root: dir, clientsDir: path.join(dir, 'clients') });
  const { message } = inbox.add('', { text: 'Ada stok?', from: 'Aisyah' });
  let m = inbox.update('', message.id, { stage: 'talking', found: 'tiktok' });
  assert.strictEqual(m.stage, 'talking');
  assert.strictEqual(m.found, 'tiktok');
  assert.ok(m.stageAt);
  assert.throws(() => inbox.update('', message.id, { stage: 'won' }), /Unknown stage/);
  assert.throws(() => inbox.update('', message.id, { found: 'tv' }), /Pick where/);
  m = inbox.update('', message.id, { stage: '' });
  assert.strictEqual(m.stage, '');
});

test('a customer keeps a stage and source; a message finds its customer by email or number', () => {
  const dir = tmp();
  const cust = createCustomers({ root: dir, clientsDir: path.join(dir, 'clients') });
  cust.importMany('', [{ name: 'Mei', phone: '012-345 6789', agreed: 'yes' }, { name: 'Raj', email: 'raj@example.com' }]);
  assert.strictEqual(cust.keyFor('', { from: 'Mei 012-3456789' }), '60123456789');
  assert.strictEqual(cust.keyFor('', { from: 'Raj', replyTo: 'Raj <RAJ@example.com>' }), 'raj@example.com');
  assert.strictEqual(cust.keyFor('', { from: 'Someone new' }), '');
  const out = cust.update('', '60123456789', { stage: 'repeat', found: 'friend' });
  assert.strictEqual(out.contact.stage, 'repeat');
  assert.strictEqual(out.contact.found, 'friend');
  assert.ok(out.contact.stageAt);
  assert.match(cust.update('', '60123456789', { stage: 'vip' }).error, /Unknown stage/);
  // A re-import does not wipe the stage.
  cust.importMany('', [{ name: 'Mei L.', phone: '0123456789' }], { overwrite: true });
  assert.strictEqual(cust.list('').find((c) => c.phone === '60123456789').stage, 'repeat');
});

// The Overview view the rules read (as dashboards.numbers gives it).
const view = (over = {}) => ({
  range: { label: 'last 7 days', until: '2026-12-13' }, compare: null,
  posts: { out: { now: 5, before: null }, measured: 4, views: { now: 4000, before: null }, top: [{ topic: 'Scalp serum', platform: 'Instagram', views: 2500 }] },
  byPlatform: [{ name: 'Instagram', measured: 2, avgViews: 1500 }, { name: 'Facebook', measured: 2, avgViews: 500 }],
  messages: { now: 6, before: null }, hasEnquiries: false, enquiries: { now: 0 },
  goal: '', funnel: F.buildFunnel({}), ...over,
});

test('with no goal, the views rules stand as before, each with why it matters', () => {
  const r = nextSteps('numbers', view());
  const platform = r.next.find((c) => c.key === 'platform');
  assert.strictEqual(platform.title, 'Do more on Instagram');
  assert.ok(r.next.every((c) => c.matters && !/\d/.test(c.matters)));
});

test('goal enquiries: views alone are not a success; too few sources asks to mark them', () => {
  const r = nextSteps('numbers', view({ goal: 'enquiries' }));
  assert.ok(r.next.some((c) => c.key === 'found-few' && /Open Messages/.test(c.action.label)));
  const views = r.next.find((c) => c.key === 'views-not-sales');
  assert.ok(views && views.kind === 'try' && /^Most views on Instagram/.test(views.title));
  assert.match(r.headline, /^Your goal: more enquiries\./);
});

test('goal enquiries with sources marked: do more where customers found you', () => {
  const asked = [{ found: 'tiktok' }, { found: 'tiktok' }, { found: 'tiktok' }, { found: 'instagram' }];
  const r = nextSteps('numbers', view({ goal: 'enquiries', funnel: F.buildFunnel({ asked }) }));
  const card = r.next.find((c) => c.key === 'found');
  assert.strictEqual(card.title, 'Do more on TikTok');
  assert.match(card.why, /^3 of the 4 customers who asked in this range found you on TikTok; next, Instagram \(1\)\.$/);
  assert.ok(!r.next.some((c) => c.key === 'views-not-sales' || c.key === 'platform'));
});

test('goal sales counts only buyers; goal repeat looks at who bought', () => {
  const asked = [{ found: 'shopee', stage: 'bought' }, { found: 'shopee', stage: 'repeat' }, { found: 'instagram', stage: 'talking' }];
  const few = nextSteps('numbers', view({ goal: 'sales', funnel: F.buildFunnel({ asked, marked: true }) }));
  assert.ok(few.next.some((c) => c.key === 'found-few' && c.title === 'Mark where buyers found you'));
  const fn = F.buildFunnel({});
  fn.customers = { new: 0, talking: 1, bought: 4, repeat: 1, lost: 0 };
  const rep = nextSteps('numbers', view({ goal: 'repeat', funnel: fn }));
  const card = rep.next.find((c) => c.key === 'repeat');
  assert.match(card.why, /^4 customers bought once and 1 bought again\.$/);
  fn.customers = { bought: 1, repeat: 0 };
  assert.ok(nextSteps('numbers', view({ goal: 'repeat', funnel: fn })).next.some((c) => c.key === 'mark-bought'));
});

test('Needs you: follow-ups and a 90-day price check', () => {
  const now = Date.parse('2026-12-13T10:00:00Z');
  const r = buildNeeds({ now, followUps: 2, library: { items: 5, checkedAt: '2026-08-01T00:00:00Z' } });
  const fu = r.items.find((i) => i.kind === 'followup');
  assert.strictEqual(fu.title, 'Follow up 2 customers you were talking to');
  assert.strictEqual(fu.go.href, '#/inbox?stage=talking');
  assert.match(r.items.find((i) => i.kind === 'library').detail, /^Last checked 1 Aug 2026\.$/);
  const fresh = buildNeeds({ now, library: { items: 5, checkedAt: '2026-11-30T00:00:00Z' } });
  assert.ok(!fresh.items.some((i) => i.kind === 'library'));
  assert.ok(!buildNeeds({ now, library: { items: 0, checkedAt: null } }).items.some((i) => i.kind === 'library'));
});

test('bought counts customers with a purchase in the range when purchases are recorded (19 Dec 2026)', () => {
  const f = F.buildFunnel({ asked: [{ stage: '' }], marked: false, buyers: 3 });
  assert.strictEqual(step(f, 'bought').value, 3);
  assert.match(step(f, 'bought').from, /customers with a purchase/);
  assert.strictEqual(step(F.buildFunnel({ asked: [{ stage: 'bought' }], marked: true, buyers: 0 }), 'bought').value, 0, 'none bought in these days is a real 0');
  assert.strictEqual(step(F.buildFunnel({ asked: [{ stage: 'bought' }], marked: true, buyers: null }), 'bought').value, 1, 'no purchases recorded: messages marked Bought, as before');
});

console.log(`\n${passed} passed`);
