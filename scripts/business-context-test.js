// What a draft reads from the business's own records (business-context.js):
// goal, past-post facts, customer topics, recent posts, festive dates, and
// competitor checks and trend finds marked [EXTERNAL].
// Run: npm run test:business-context
const assert = require('assert');
const { businessContextBlock } = require('../business-context');

let passed = 0;
function test(name, fn) {
  try { fn(); passed += 1; console.log(`ok   ${name}`); } catch (err) { console.log(`FAIL ${name}\n     ${err.stack}`); process.exitCode = 1; }
}

test('nothing on record gives no block', () => {
  assert.strictEqual(businessContextBlock({}), '');
  assert.strictEqual(businessContextBlock({ topics: [{ name: 'Price', now: 0 }], trends: [{ name: 'x', verdict: 'Skip' }] }), '');
});

test('own records: goal, facts, topics by count, recent posts, festive', () => {
  const b = businessContextBlock({
    goal: 'More enquiries',
    learn: { facts: [{ text: 'Most seen: "Serum tips", 420 views.' }], all: [{ text: 'Reels got more views.' }] },
    topics: [{ name: 'Price', now: 2 }, { name: 'Dry hair', now: 7 }, { name: 'Other', now: 0 }],
    recent: [{ topic: 'Serum for dry ends', platform: 'Instagram', at: '2026-12-10T03:00:00Z' }],
    festive: 'Festive and sales dates in the next 4 weeks: Christmas 25 Dec 2026.',
  });
  assert.ok(b.includes('Main goal the owner picked: More enquiries'));
  assert.ok(b.includes('420 views') && b.includes('Reels got more views.'));
  assert.ok(b.indexOf('Dry hair (7)') < b.indexOf('Price (2)'), 'busiest topic first');
  assert.ok(!b.includes('Other (0)'));
  assert.ok(b.includes('Serum for dry ends (Instagram, 10 Dec)'));
  assert.ok(b.includes('Christmas 25 Dec 2026'));
  assert.ok(!b.includes('[EXTERNAL]'));
});

test('public pages are marked [EXTERNAL] and background only; Skip trends left out', () => {
  const b = businessContextBlock({
    competitors: [{ name: 'Rival Hair', at: '2026-12-12T00:00:00Z', seen: [{ text: 'Sells a scalp kit', where: 'website' }] }, { name: 'No points', seen: [] }],
    trends: [{ name: 'Hair oiling', verdict: 'Use it', what: 'Short oiling routines', how: 'Show the oil in use', timing: 'Now' }, { name: 'Dance', verdict: 'Skip', what: 'x' }],
  });
  assert.ok(b.includes('[EXTERNAL] SEEN ON PUBLIC PAGES'));
  assert.ok(/never name, compare with or knock a competitor/.test(b));
  assert.ok(b.includes('Rival Hair (checked 12 Dec):') && b.includes('- Sells a scalp kit [website]'));
  assert.ok(!b.includes('No points'));
  assert.ok(b.includes('Hair oiling (Use it, Now)') && !b.includes('Dance'));
  assert.ok(b.includes('Nothing counted yet.'));
});

test('lists are capped and long text is cut', () => {
  const topics = Array.from({ length: 9 }, (_, i) => ({ name: `T${i}`, now: i + 1 }));
  const recent = Array.from({ length: 9 }, (_, i) => ({ topic: `Post ${i} ${'word '.repeat(40)}` }));
  const b = businessContextBlock({ topics, recent });
  assert.ok(b.includes('T8 (9)') && !b.includes('T3 (4)'));
  assert.strictEqual((b.match(/^- Post /gm) || []).length, 5);
  assert.ok(b.includes('…'));
});

console.log(`\n${passed} passed`);
