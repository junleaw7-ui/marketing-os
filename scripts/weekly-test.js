// Last week in one look (weekly.js): the right Monday-to-Sunday weeks, numbers
// only from the records ("no numbers yet" is null, never 0), the most seen
// post, and no model anywhere.
// Run: npm run test:weekly
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { weeksBefore, buildWeekly, weeklySummary } = require('../weekly');

let passed = 0;
const tests = [];
const test = (name, fn) => tests.push([name, fn]);

test('a Monday gives the Monday-to-Sunday week before and the week before that', () => {
  const w = weeksBefore(new Date(2026, 11, 21, 9)); // Mon 21 Dec 2026
  assert.deepStrictEqual(w.week, { since: '2026-12-14', until: '2026-12-20', label: '14–20 Dec' });
  assert.deepStrictEqual(w.before, { since: '2026-12-07', until: '2026-12-13' });
});

test('a Sunday still means the last full week, and a week across two months is labelled with both', () => {
  assert.strictEqual(weeksBefore(new Date(2026, 11, 20, 23)).week.since, '2026-12-07');
  assert.strictEqual(weeksBefore(new Date(2026, 11, 7)).week.label, '30 Nov – 6 Dec');
});

const numbers = (steps, table) => ({ funnel: { steps }, table });

test('numbers come from the records; one no record gave stays null, never 0', () => {
  const w = buildWeekly({
    label: '14–20 Dec',
    now: numbers([{ key: 'seen', value: 1200 }, { key: 'reacted', value: null }, { key: 'bought', value: 3 }, { key: 'rm', value: null }],
      [{ id: 'a', topic: 'Dry hair', platform: 'Instagram', day: '2026-12-15', views: 800 }, { id: 'b', topic: 'Oily scalp', platform: 'Facebook', day: '2026-12-17', views: 400 }]),
    before: numbers([{ key: 'seen', value: 900 }], [{ id: 'c', views: null }]),
    customers: { kpis: { messages: { now: 7, before: 5 }, replyHours: 1.5 } },
  });
  const row = (k) => w.rows.find((r) => r.key === k);
  assert.deepStrictEqual([row('out').now, row('out').before], [2, 1]);
  assert.deepStrictEqual([row('seen').now, row('seen').before], [1200, 900]);
  assert.strictEqual(row('reacted').now, null);
  assert.strictEqual(row('rm').now, null);
  assert.strictEqual(row('bought').before, null);
  assert.deepStrictEqual([row('asked').now, row('asked').before], [7, 5]);
  assert.strictEqual(w.replyHours, 1.5);
  assert.strictEqual(w.best.id, 'a');
  assert.strictEqual(w.empty, false);
});

test('no views means no most seen post, and a week with nothing counted is empty', () => {
  const w = buildWeekly({ now: numbers([], [{ id: 'x', views: null }]), before: null, customers: null });
  assert.strictEqual(w.best, null);
  assert.strictEqual(buildWeekly({ now: numbers([], []), before: numbers([], []) }).empty, true);
});

test('the summary reads both weeks as custom ranges, the same way Overview does', async () => {
  const asked = [];
  const dash = {
    numbers: async (b, q) => { asked.push(['numbers', b, q]); return numbers([{ key: 'seen', value: q.since === '2026-12-14' ? 10 : 4 }], []); },
    customers: (b, q) => { asked.push(['customers', b, q]); return { kpis: { messages: { now: 2, before: 1 } } }; },
  };
  const w = await weeklySummary(dash, 'shop', new Date(2026, 11, 21));
  assert.deepStrictEqual(asked[0], ['numbers', 'shop', { period: 'custom', since: '2026-12-14', until: '2026-12-20', compare: 'none' }]);
  assert.deepStrictEqual(asked[1][2], { period: 'custom', since: '2026-12-07', until: '2026-12-13', compare: 'none' });
  assert.deepStrictEqual(asked[2][2], { period: 'custom', since: '2026-12-14', until: '2026-12-20', compare: 'custom', cSince: '2026-12-07', cUntil: '2026-12-13' });
  assert.deepStrictEqual([w.rows[1].now, w.rows[1].before], [10, 4]);
  assert.strictEqual(w.since, '2026-12-14');
});

test('an error from the records is passed on, not turned into numbers', async () => {
  const w = await weeklySummary({ numbers: async () => ({ error: 'bad range' }), customers: () => ({}) }, 'shop');
  assert.deepStrictEqual(w, { error: 'bad range' });
});

test('no model is asked: weekly.js loads nothing that runs Claude or Gemini', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'weekly.js'), 'utf8');
  assert.deepStrictEqual(src.match(/require\(/g), null);
});

test('Home shows it, and "no numbers yet" in place of a missing number', () => {
  const home = fs.readFileSync(path.join(__dirname, '..', 'public', 'home-view.js'), 'utf8');
  assert.ok(home.includes('/weekly?'));
  assert.ok(home.includes('no numbers yet'));
});

(async () => {
  for (const [name, fn] of tests) {
    try { await fn(); passed += 1; console.log(`ok   ${name}`); } catch (err) { console.log(`FAIL ${name}\n     ${err.message}`); process.exitCode = 1; }
  }
  console.log(`\n${passed} passed`);
})();
