// "What to do next" cards and tab headlines (nextsteps.js): fixed rules over
// counted numbers, "Need more data" when there is too little, no numbers
// that are not in the view. Run: npm run test:nextsteps
const assert = require('assert');
const { nextSteps, overviewSteps } = require('../nextsteps');

let passed = 0;
function test(name, fn) {
  try { fn(); passed += 1; console.log(`ok   ${name}`); } catch (err) { console.log(`FAIL ${name}\n     ${err.message}`); process.exitCode = 1; }
}

const range = { label: '1–7 Dec 2026', since: '2026-12-01', until: '2026-12-07', days: 7 };
const compare = { label: '24–30 Nov 2026', since: '2026-11-24', until: '2026-11-30' };
const numbersView = (o = {}) => ({
  range, compare, hasEnquiries: false,
  messages: { now: 4, before: 2 }, enquiries: { now: 0, before: 0 },
  posts: {
    out: { now: 5, before: 6 }, measured: 5,
    views: { now: 1000, before: 1100 }, likes: { now: 50, before: 40 }, comments: { now: 5, before: 4 },
    top: [{ topic: 'Durian cake', platform: 'Instagram', views: 300 }],
  },
  byPlatform: [],
  ...o,
});
const kinds = (out) => out.next.map((c) => `${c.kind}:${c.key}`);
// Every number in a card must already be a number in the view.
function numbersIn(text) { return (String(text).match(/\d[\d,]*/g) || []).map((n) => Number(n.replace(/,/g, ''))); }

test('numbers: posts without numbers come first as a fix, with the count', () => {
  const out = nextSteps('numbers', numbersView({ posts: { ...numbersView().posts, measured: 3 } }));
  assert.strictEqual(out.next[0].key, 'missing');
  assert.match(out.next[0].title, /2 posts/);
  assert.strictEqual(out.next[0].action.href, '#/insights?tab=posts');
});

test('numbers: fewer than 3 measured posts says Need more data, no comparisons', () => {
  const v = numbersView({ posts: { ...numbersView().posts, measured: 2, out: { now: 2, before: 2 } } });
  const out = nextSteps('numbers', v);
  assert.ok(kinds(out).includes('wait:few'));
  assert.ok(!kinds(out).some((k) => /platform|top|views-down/.test(k)));
});

test('numbers: a clear best platform (1.5x, 2+ posts each) is a keep card', () => {
  const v = numbersView({ byPlatform: [
    { name: 'Instagram', posts: 3, measured: 3, views: 900, avgViews: 300 },
    { name: 'Facebook', posts: 2, measured: 2, views: 200, avgViews: 100 },
  ] });
  const card = nextSteps('numbers', v).next.find((c) => c.key === 'platform');
  assert.ok(card, 'platform card');
  assert.strictEqual(card.kind, 'keep');
  for (const n of numbersIn(card.why)) assert.ok([300, 3, 100, 2].includes(n), `number ${n} is from the view`);
});

test('numbers: close platforms give no platform card', () => {
  const v = numbersView({ byPlatform: [
    { name: 'Instagram', posts: 3, measured: 3, views: 360, avgViews: 120 },
    { name: 'Facebook', posts: 2, measured: 2, views: 200, avgViews: 100 },
  ] });
  assert.ok(!nextSteps('numbers', v).next.some((c) => c.key === 'platform'));
});

test('numbers: views down 20%+ and fewer posts', () => {
  const v = numbersView({ posts: { ...numbersView().posts, out: { now: 3, before: 6 }, measured: 3, views: { now: 500, before: 1000 }, top: [] } });
  const k = kinds(nextSteps('numbers', v));
  assert.ok(k.includes('fix:fewer'));
  assert.ok(k.includes('try:views-down'));
});

test('numbers: at most 3 cards, fixes first', () => {
  const v = numbersView({
    posts: { ...numbersView().posts, out: { now: 8, before: 20 }, measured: 4, views: { now: 400, before: 1000 }, top: [{ topic: 'A', platform: '', views: 300 }] },
    byPlatform: [{ name: 'Instagram', posts: 3, measured: 3, avgViews: 300 }, { name: 'Facebook', posts: 2, measured: 2, avgViews: 50 }],
  });
  const out = nextSteps('numbers', v);
  assert.strictEqual(out.next.length, 3);
  assert.deepStrictEqual(out.next.map((c) => c.kind).slice(0, 2), ['fix', 'fix']);
});

test('numbers headline: counts and change in words', () => {
  const h = nextSteps('numbers', numbersView()).headline;
  assert.match(h, /5 posts went out in 1–7 Dec 2026 and were seen 1,000 times, down 9% on 24–30 Nov 2026\./);
  assert.match(h, /4 customer messages, up 100%/);
});

const customersView = (o = {}) => ({
  range, compare, topics: ['Price', 'Booking', 'Other'], untagged: 0, untaggedNow: 0, filter: {},
  kpis: { messages: { now: 10, before: 5 }, waiting: 2, topTopic: { name: 'Price', now: 4, before: 1 }, topChannel: { name: 'WhatsApp', now: 8 } },
  byTopic: [{ name: 'Price', now: 4, before: 1 }, { name: 'Booking', now: 3, before: 1 }, { name: 'Other', now: 3, before: 3 }],
  ...o,
});

test('customers: unreplied, top topic and a rising topic', () => {
  const out = nextSteps('customers', customersView());
  assert.deepStrictEqual(kinds(out), ['fix:waiting', 'try:topic', 'try:rising']);
  const topic = out.next[1];
  assert.match(topic.action.href, /^#\/\?start=news&what=/);
  assert.strictEqual(topic.action2.href, '#/library');
});

test('customers: fewer than 3 messages is Need more data', () => {
  const out = nextSteps('customers', customersView({ kpis: { messages: { now: 2, before: null }, waiting: 0, topTopic: null, topChannel: null } }));
  assert.deepStrictEqual(kinds(out), ['wait:few']);
});

test('customers: unsorted messages get a Sort button', () => {
  const out = nextSteps('customers', customersView({ untaggedNow: 3 }));
  const card = out.next.find((c) => c.key === 'untagged');
  assert.strictEqual(card.action.run, 'tag');
});

test('competitors: none followed, a stale one, a promo, and posting pace', () => {
  assert.deepStrictEqual(kinds(nextSteps('competitors', { range, compare, competitors: [], timeline: [] })), ['wait:none']);
  const v = {
    range, compare, ownPosts: { now: 2, before: 3 },
    competitors: [
      { id: 'a', name: 'Kedai A', posts: { now: 6, before: null }, lastSeen: '2026-12-05' },
      { id: 'b', name: 'Kedai B', posts: { now: null, before: null }, lastSeen: '2026-10-01' },
    ],
    timeline: [{ competitor: 'a', name: 'Kedai A', day: '2026-12-05', price: 'Set lunch RM12', posts: 6 }],
  };
  const out = nextSteps('competitors', v);
  assert.deepStrictEqual(kinds(out).sort(), ['try:pace', 'try:promo', 'wait:stale']);
  assert.match(out.next.find((c) => c.key === 'stale').why, /1 Oct 2026/);
});

const campaignsView = (campaigns, posts) => ({ range, campaigns, posts, measured: posts.filter((p) => p.results).length });

test('posts: no campaign comparison (13 Dec 2026), only missing numbers', () => {
  const posts = [{ campaign: 'Raya', results: {} }, { campaign: 'CNY', results: {} }];
  const win = nextSteps('campaigns', campaignsView([
    { name: 'Raya', measured: 3, avgViews: 400 }, { name: 'CNY', measured: 2, avgViews: 200 },
  ], posts));
  assert.ok(!kinds(win).some((k) => /best|close|few/.test(k)));
  const missing = nextSteps('campaigns', campaignsView([], [...posts, { results: null }]));
  assert.deepStrictEqual(kinds(missing), ['fix:missing']);
});

test('overview: a waiting customer first, then missing numbers, each once, at most two more', () => {
  const card = (key, kind, extra = {}) => ({ key, kind, ...extra });
  const out = overviewSteps({
    numbers: [card('missing', 'fix'), card('few', 'wait')],
    campaigns: [card('missing', 'fix')],
    customers: [card('untagged', 'fix'), card('waiting', 'fix'), card('topic', 'try')],
  });
  assert.strictEqual(out.first.key, 'waiting');
  assert.deepStrictEqual(out.also.map((c) => c.key), ['missing', 'untagged']);
  const goal = overviewSteps({ numbers: [card('missing', 'fix'), card('found', 'keep', { goal: true })], customers: [card('waiting', 'fix'), card('untagged', 'fix')] });
  assert.deepStrictEqual(goal.also.map((c) => c.key), ['missing', 'found']);
  const only = overviewSteps({ numbers: [card('missing', 'fix')] });
  assert.deepStrictEqual([only.first.key, only.also.length, only.rest], ['missing', 0, null]);
});

test('overview: with only Check later cards nothing is called to do', () => {
  const out = overviewSteps({ numbers: [{ key: 'few', kind: 'wait', why: 'Need more' }] });
  assert.strictEqual(out.first, null);
  assert.strictEqual(out.rest.key, 'few');
});

test('numbers: a drop from fewer than 3 posts with numbers is not called a drop', () => {
  const posts = { ...numbersView().posts, measured: 3, measuredBefore: 1, views: { now: 100, before: 1000 }, top: [] };
  const out = nextSteps('numbers', numbersView({ posts }));
  assert.ok(!out.next.some((c) => c.key === 'views-down'));
  assert.ok(!/down/.test(out.headline.split('.')[0]));
});

test('unknown tab or an error view gives nothing', () => {
  assert.deepStrictEqual(nextSteps('trends', {}), { headline: '', next: [] });
  assert.deepStrictEqual(nextSteps('numbers', { error: 'x' }), { headline: '', next: [] });
});

test('hook test: compared only after the same number of days, and called a clue, not a rule', () => {
  const post = (id, views, postedAt, at, extra = {}) => ({ id, topic: 'Ginseng shampoo', campaign: '', postedAt, results: views === null ? null : { views, at }, ...extra });
  const cards = (posts) => nextSteps('campaigns', campaignsView([], posts)).next.filter((c) => c.key.startsWith('test-'));
  const a = (views, at = '2026-12-05T10:00:00Z') => post('aaaa1111', views, '2026-12-01T10:00:00Z', at);
  const b = (views, at = '2026-12-06T10:00:00Z', posted = '2026-12-02T10:00:00Z') => post('bbbb2222', views, posted, at, { testOf: 'aaaa1111', test: 'hook' });

  let c = cards([a(400), b(null)]);
  assert.strictEqual(c[0].kind, 'wait');
  assert.match(c[0].why, /Add the views for both posts/);
  c = cards([a(400, '2026-12-02T10:00:00Z'), b(900)]); // A read after 1 day
  assert.match(c[0].why, /after the same number of days.*now 1 and 4 days/);
  c = cards([a(400), b(900, '2026-12-08T10:00:00Z')]); // 4 days against 6
  assert.match(c[0].why, /within a day of each other/);
  c = cards([a(400), b(900)]);
  assert.strictEqual(c[0].kind, 'keep');
  assert.strictEqual(c[0].title, 'The new hook did better');
  assert.match(c[0].why, /400 views with the first hook, 900 with the new one, after about 4 days\. One test is a clue, not a rule/);
  c = cards([a(900), b(400)]);
  assert.strictEqual(c[0].title, 'The first hook did better');
  c = cards([a(500), b(600)]);
  assert.strictEqual(c[0].kind, 'wait');
  assert.match(c[0].title, /No clear winner yet: Hook test: Ginseng/);
  for (const card of [c[0]]) for (const n of (card.why.match(/\d[\d,]*/g) || [])) assert.ok(['500', '600'].includes(n), `no new number: ${n}`);
});

test('videos: keep, change the hook, or pause, from posts with views only', () => {
  const p = (video, views, i) => ({ id: `p${i}`, topic: 't', campaign: '', video, results: { views, at: '' } });
  const keyOf = (posts) => nextSteps('campaigns', campaignsView([], posts)).next.map((c) => c.key).find((k) => k.startsWith('video')) || '';
  assert.strictEqual(keyOf([p(true, 900, 1), p(true, 900, 2), p(false, 300, 3), p(false, 300, 4)]), 'video-keep');
  assert.strictEqual(keyOf([p(true, 200, 1), p(true, 200, 2), p(false, 600, 3), p(false, 600, 4)]), 'video-adjust');
  assert.strictEqual(keyOf([1, 2, 3, 4].map((i) => p(true, 200, i)).concat([p(false, 600, 5), p(false, 600, 6)])), 'video-pause');
  assert.strictEqual(keyOf([p(true, 500, 1), p(true, 500, 2), p(false, 600, 3), p(false, 600, 4)]), '', 'close: no video card');
  assert.strictEqual(keyOf([p(true, 900, 1), p(false, 300, 3), p(false, 300, 4)]), '', 'one video is not enough');
});

console.log(`\n${passed} passed`);
