// Step D: what past posts (all time and the last 4 weeks) tell the next plan (learn.js), the "Why"
// on planned posts (plans.js) and the "posts to finish" line in Needs you.
// No server, no model.
// Run: npm run test:learn
const assert = require('assert');
const { learnFacts, kindOf } = require('../learn');
const { parsePlanTasks } = require('../plans');
const { buildNeeds } = require('../needs');

let passed = 0;
function test(name, fn) {
  try {
    fn();
    passed += 1;
    console.log(`ok   ${name}`);
  } catch (err) {
    console.log(`FAIL ${name}\n     ${err.message}`);
    process.exitCode = 1;
  }
}

const task = (id, week, skill, platform, topic) => ({ id, week, skill, platform, topic });
const res = (id, posted, views, likes = null, comments = null) => ({ id, posted, results: views === undefined ? null : { views, likes, comments } });

test('no posts and no messages: no facts, an empty-state line, only the Why request', () => {
  const out = learnFacts({ tasks: [], results: [], topics: [], planningWeek: '2026-12-07' });
  assert.strictEqual(out.facts.length, 0);
  assert.ok(/^After each item/.test(out.block) && !/Facts from/.test(out.block));
  assert.ok(/No posts or customer messages/.test(out.empty));
});

test('the last 4 weeks stay apart from older posts, and this week never counts', () => {
  const tasks = [
    task('a', '2026-11-30', 'caption-writing', 'Instagram', 'Old week in window'),
    task('b', '2026-11-02', 'caption-writing', 'Instagram', 'Too old'),
    task('c', '2026-12-07', 'caption-writing', 'Instagram', 'This week'),
  ];
  const out = learnFacts({ tasks, results: [res('a', true, 100), res('b', true, 9999), res('c', true, 5000)], planningWeek: '2026-12-07' });
  assert.ok(out.facts.find((f) => f.key === 'posted').text.startsWith('1 of 1'));
  assert.ok(/Old week in window/.test(out.facts.find((f) => f.key === 'best').text));
  assert.ok(!JSON.stringify(out.facts).includes('9,999'));
  // The older one is in the all-time part, with its month.
  assert.ok(/“Too old” on Instagram, 9,999 views \(Nov 2026\)/.test(out.all.find((f) => f.key === 'all-best').text));
  assert.ok(!JSON.stringify([out.facts, out.all]).includes('5,000'));
  assert.ok(/follow the last 4 weeks/.test(out.block) && /festive season/.test(out.block));
});

test('no older posts: the all-time part stays out, nothing is said twice', () => {
  const out = learnFacts({ tasks: [task('a', '2026-11-30', 'caption-writing', 'Instagram', 'Promo')], results: [res('a', true, 320)], planningWeek: '2026-12-07' });
  assert.deepStrictEqual(out.all, []);
  assert.ok(!/All posts so far/.test(out.block));
});

test('a kind of post that does much better or worse lately is named, from 2+ posts a side', () => {
  const old = ['o1', 'o2'].map((id) => task(id, '2026-09-07', 'caption-writing', 'Instagram', id));
  const now = ['n1', 'n2'].map((id) => task(id, '2026-11-30', 'caption-writing', 'Instagram', id));
  const results = [res('o1', true, 1000), res('o2', true, 1000), res('n1', true, 200), res('n2', true, 400)];
  const out = learnFacts({ tasks: [...old, ...now], results, planningWeek: '2026-12-07' });
  assert.ok(/photo posts average 300 views now, 1,000 before/.test(out.facts.find((f) => f.key === 'changed').text));
  const same = learnFacts({ tasks: [...old, ...now], results: [res('o1', true, 300), res('o2', true, 300), res('n1', true, 310), res('n2', true, 320)], planningWeek: '2026-12-07' });
  assert.ok(!same.facts.some((f) => f.key === 'changed'));
});

test('a post with no numbers is "no numbers yet", never 0, and few posts are hints', () => {
  const tasks = [task('a', '2026-11-30', 'caption-writing', 'Instagram', 'Promo'), task('b', '2026-11-30', 'caption-writing', 'Facebook', 'News')];
  const out = learnFacts({ tasks, results: [res('a', true, 320), res('b', true)], planningWeek: '2026-12-07' });
  assert.ok(out.facts.some((f) => f.key === 'missing' && /1 post that went out has no numbers yet/.test(f.text)));
  assert.ok(out.hint);
  assert.ok(/treat these as hints, not rules/.test(out.block));
  assert.ok(!/ 0 views/.test(out.block));
});

test('kinds and platforms are compared only with 2+ posts in 2+ groups', () => {
  const tasks = [
    task('a', '2026-11-23', 'caption-writing', 'Instagram', 'P1'),
    task('b', '2026-11-23', 'caption-writing', 'Instagram', 'P2'),
    task('c', '2026-11-30', 'script-writing', 'TikTok', 'V1'),
    task('d', '2026-11-30', 'script-writing', 'TikTok', 'V2'),
    task('e', '2026-11-30', 'newsletter-and-broadcast', 'WhatsApp', 'B1'),
  ];
  const results = [res('a', true, 100), res('b', true, 300), res('c', true, 900), res('d', true, 1100), res('e', true, 50)];
  const out = learnFacts({ tasks, results, planningWeek: '2026-12-07' });
  const kinds = out.facts.find((f) => f.key === 'kinds').text;
  assert.ok(kinds.indexOf('short videos 1,000') < kinds.indexOf('photo posts 200'));
  assert.ok(!/broadcasts/.test(kinds));
  assert.ok(out.facts.find((f) => f.key === 'platforms'));
  assert.ok(!out.hint);
  assert.strictEqual(kindOf('reply-and-route'), 'other posts');
});

test('customer topics: top 3 with counts, "Other" and zero left out', () => {
  const topics = [{ name: 'Other', now: 9 }, { name: 'Delivery', now: 6 }, { name: 'Price list', now: 3 }, { name: 'Halal', now: 2 }, { name: 'Jobs', now: 1 }, { name: 'Gone', now: 0 }];
  const out = learnFacts({ tasks: [], results: [], topics, planningWeek: '2026-12-07' });
  const line = out.facts.find((f) => f.key === 'customers').text;
  assert.strictEqual(line, 'Customers wrote most about: Delivery (6), Price list (3), Halal (2), in the last 30 days.');
  assert.ok(out.block.includes('do not change, round, add to or invent any number'));
});

test('plan items keep a Why with no digits, and drop one with digits', () => {
  const output = [
    'Week 1 (Mon 7 Dec – Sun 13 Dec 2026)',
    '- Instagram — Salon promo set — Skill: caption-writing — Why: short videos were seen most',
    '- Facebook — Delivery areas — Skill: caption-writing — Why: 6 people asked about delivery',
  ].join('\n');
  const { tasks } = parsePlanTasks(output, () => true);
  assert.strictEqual(tasks.length, 2);
  assert.strictEqual(tasks[0].why, 'short videos were seen most');
  assert.strictEqual(tasks[0].topic, 'Salon promo set');
  assert.strictEqual(tasks[1].why, '');
});

test('Needs you: one line for this week\'s unfinished posts, by what they need', () => {
  const out = buildNeeds({ unfinished: { total: 3, words: 1, picture: 2, when: 0 } });
  assert.strictEqual(out.items[0].title, '3 posts this week to finish');
  assert.strictEqual(out.items[0].detail, '1 needs words, 2 need a picture.');
  assert.strictEqual(buildNeeds({ unfinished: { total: 0 } }).total, 0);
});

test('Needs you: more than two waiting for an OK is one line', () => {
  const now = Date.parse('2026-12-05T10:00:00Z');
  const a = (h) => ({ status: 'pending', summary: 'x', createdAt: '2026-12-05T09:00:00Z', expiresAt: new Date(now + h * 3600000).toISOString() });
  const out = buildNeeds({ actions: [a(40), a(30), a(50)], now });
  assert.strictEqual(out.total, 1);
  assert.strictEqual(out.items[0].title, '3 things waiting for your OK');
  assert.ok(/30 hours/.test(out.items[0].detail));
  assert.strictEqual(buildNeeds({ actions: [a(40), a(30)], now }).total, 2);
});

console.log(`\n${passed} passed`);
