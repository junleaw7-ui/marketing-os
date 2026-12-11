// Video topics (video-ideas.js): what saved finds reach the ask, and which
// topics and hooks from Claude's reply are kept. No server, no model.
// Run: npm run test:video-ideas
const assert = require('assert');
const { savedFinds, buildIdeasAsk, readIdeas, briefFor, STALE_DAYS } = require('../video-ideas');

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

const NOW = new Date('2026-12-12T08:00:00Z').getTime();
const daysAgo = (n) => new Date(NOW - n * 86400000).toISOString();
const scout = ({ trendAt = daysAgo(2), checkAt = daysAgo(3), trends = true, checks = true } = {}) => ({
  runs: () => (trends ? [{ at: trendAt, trends: [{ name: 'Scalp-as-skincare routine', what: 'Step-by-step scalp care', why: 'Easy to follow', scores: { brand: { score: 'Yes' } }, sources: [{ url: 'https://example.my/scalp-trend' }] }] }] : []),
  latest: () => (checks ? { c1: { at: checkAt, name: 'Hairizon', summary: 'A distributor of salon brands.', seen: [{ text: 'Sells salon brands', url: 'https://example.my/hairizon' }], meaning: [{ text: 'No scalp content' }] } } : {}),
});
const finds = savedFinds(scout(), '', NOW);
const hooks = (kinds) => kinds.map((k, i) => ({ kind: k, line: `Does your scalp feel oily by lunchtime ${i}?` }));
const reply = (topics) => JSON.stringify({ topics });

test('saved finds: newest trend run and competitor checks, with their age', () => {
  assert.strictEqual(finds.trends.length, 1);
  assert.deepStrictEqual(finds.trends[0].urls, ['https://example.my/scalp-trend']);
  assert.strictEqual(finds.competitors[0].name, 'Hairizon');
  assert.deepStrictEqual(finds.data.trends, { at: daysAgo(2), days: 2, count: 1, stale: false });
  assert.strictEqual(finds.data.competitors.stale, false);
});

test('saved finds: old or missing finds are marked stale', () => {
  const old = savedFinds(scout({ trendAt: daysAgo(STALE_DAYS + 1), checks: false }), '', NOW);
  assert.strictEqual(old.data.trends.stale, true);
  assert.strictEqual(old.data.competitors.stale, true);
  assert.strictEqual(old.data.competitors.days, null);
});

test('ask: brand, product and saved finds go in, marked as information', () => {
  const ask = buildIdeasAsk({ product: 'Ginseng Active Shampoo', about: 'for oily scalp', brand: 'IDEX brand guide', finds, today: '2026-12-12' });
  assert.match(ask, /Ginseng Active Shampoo \(for oily scalp\)/);
  assert.match(ask, /IDEX brand guide/);
  assert.match(ask, /https:\/\/example\.my\/scalp-trend/);
  assert.match(ask, /Never name, mock or compare with a competitor/);
  assert.match(ask, /Use no tools/);
  assert.match(ask, /Never give the product a use it is not described for/);
  assert.doesNotMatch(ask, /\bfear \(|\bresult \(|\bauthority \(/, 'hook kinds that break the no-go list are not offered');
});

test('ask: with nothing saved, the competitor and trend angles are switched off', () => {
  const none = savedFinds(scout({ trends: false, checks: false }), '', NOW);
  const ask = buildIdeasAsk({ product: 'Shampoo', finds: none });
  assert.match(ask, /no competitor checks are saved/);
  assert.match(ask, /no trend finds are saved/);
  assert.doesNotMatch(ask, /SAVED TREND FINDS|SAVED COMPETITOR CHECKS/);
});

test('reply: three good topics are kept with their hooks', () => {
  const out = readIdeas(reply([
    { title: 'Oily scalp by lunchtime', angle: 'brand', why: 'It is what the shampoo is for.', source: '', hooks: hooks(['question', 'relatable', 'callout']) },
    { title: 'Scalp care as a routine', angle: 'trend', why: 'People follow step-by-step scalp care.', source: 'https://example.my/scalp-trend', hooks: hooks(['howto', 'list', 'question']) },
    { title: 'Scalp care for salon clients', angle: 'competitor', why: 'Salon brands sell little scalp care.', source: 'https://example.my/hairizon', hooks: hooks(['curiosity', 'question']) },
  ]), finds);
  assert.strictEqual(out.length, 3);
  assert.deepStrictEqual(out.map((t) => t.angle), ['brand', 'trend', 'competitor']);
  assert.strictEqual(out[0].hooks.length, 3);
  assert.strictEqual(out[0].source, '');
});

test('reply: a trend or competitor topic with a link not in the saved finds is dropped', () => {
  const out = readIdeas(reply([
    { title: 'Scalp care as a routine', angle: 'trend', why: 'Popular now.', source: 'https://made-up.example/trend', hooks: hooks(['howto', 'list']) },
  ]), finds);
  assert.strictEqual(out.length, 0);
});

test('reply: hooks that promise, are too long, repeat a kind or name a competitor are dropped', () => {
  const out = readIdeas(reply([{
    title: 'Oily scalp by lunchtime', angle: 'brand', why: 'It is what it is for.', source: '',
    hooks: [
      { kind: 'question', line: 'Oily scalp gone in 7 days?' },
      { kind: 'relatable', line: 'This shampoo is guaranteed to fix your scalp' },
      { kind: 'callout', line: 'Oily scalp people, this one is for you, and here is why it really works so well' },
      { kind: 'curiosity', line: 'Hairizon will not tell you this' },
      { kind: 'fear', line: 'Your scalp is in danger' },
      { kind: 'list', line: 'Two easy steps for a fresher scalp' },
      { kind: 'list', line: 'Three easy steps for a fresher scalp' },
      { kind: 'howto', line: 'How to wash an oily scalp properly' },
    ],
  }]), finds);
  assert.strictEqual(out.length, 1);
  assert.deepStrictEqual(out[0].hooks.map((h) => h.kind), ['list', 'howto']);
});

test('reply: a topic with fewer than 2 good hooks, a number in its why, or a competitor name is dropped', () => {
  const out = readIdeas(reply([
    { title: 'One hook only', angle: 'brand', why: 'Fits.', source: '', hooks: hooks(['question']) },
    { title: 'Numbers in why', angle: 'brand', why: '80% of people have oily scalp.', source: '', hooks: hooks(['question', 'list']) },
    { title: 'Better than Hairizon', angle: 'brand', why: 'Fits.', source: '', hooks: hooks(['question', 'list']) },
  ]), finds);
  assert.strictEqual(out.length, 0);
});

test('reply: not JSON gives no topics', () => {
  assert.deepStrictEqual(readIdeas('Sorry, I cannot help.', finds), []);
});

test('brief: the topic, why and hook go into the post brief', () => {
  const b = briefFor({ title: 'Oily scalp by lunchtime', why: 'It is what it is for.', hook: 'Does your scalp feel oily by lunchtime?' });
  assert.match(b, /^Topic: Oily scalp by lunchtime\./);
  assert.match(b, /Open with this hook, word for word.*"Does your scalp feel oily by lunchtime\?"/);
  assert.strictEqual(briefFor({}), '');
});

console.log(`\n${passed} passed${process.exitCode ? ', some FAILED' : ''}`);
