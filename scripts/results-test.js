// Post results by campaign: Meta numbers (live only) or owner-typed numbers.
// Run: npm run test:results
const assert = require('assert');
const { postResults, campaignResults, metaNumbers, matchPagePosts, sameLink } = require('../results');

let passed = 0;
function test(name, fn) {
  try { fn(); passed += 1; console.log(`ok   ${name}`); } catch (err) { console.log(`FAIL ${name}\n     ${err.message}`); process.exitCode = 1; }
}

const task = (id, extra) => ({ id, topic: `Post ${id}`, platform: 'Instagram', campaign: '', draft: '', done: false, ...extra });
const sent = (draft, postId, status = 'published') => ({ connector: 'pendpost', draft, status, payload: { campaign: 'mos-2026-12', postId } });

test('Meta numbers: Instagram and Facebook added up, first metric name that exists', () => {
  const m = metaNumbers([
    { platform: 'instagram', metrics: { views: 900, reach: 700, likes: 40, comments: 3 }, fetchedAt: '2026-12-05T01:00:00Z' },
    { platform: 'facebook', metrics: { post_media_view: 300, post_reactions_by_type_total: 12 }, fetchedAt: '2026-12-05T02:00:00Z' },
  ]);
  assert.deepStrictEqual(m, { views: 1200, likes: 52, comments: 3, at: '2026-12-05T02:00:00Z' });
});

test('a published pendpost post gets its Meta numbers; mock numbers are never used', () => {
  const tasks = [task('a', { draft: 'd1.md' }), task('b', { draft: 'd2.md' })];
  const actions = [sent('d1.md', 'p-1'), sent('d2.md', 'p-2')];
  const insights = [
    { campaign: 'mos-2026-12', postId: 'p-1', platform: 'instagram', metrics: { views: 500 }, mode: 'live' },
    { campaign: 'mos-2026-12', postId: 'p-2', platform: 'instagram', metrics: { views: 99999 }, mode: 'mock' },
  ];
  const r = postResults({ tasks, actions, insights });
  assert.strictEqual(r[0].results.source, 'meta');
  assert.strictEqual(r[0].results.views, 500);
  assert.strictEqual(r[0].posted, true);
  assert.strictEqual(r[1].results, null);
  assert.strictEqual(r[1].postedHere, true);
});

test('a WhatsApp broadcast or email: people sent to are kept apart, never added to views', () => {
  const posts = postResults({ tasks: [
    task('a', { platform: 'WhatsApp', done: true, results: { views: 19, likes: null, comments: null, orders: 6 } }),
    task('b', { done: true, results: { views: 100, likes: 5, comments: 1 } }),
  ] });
  assert.deepStrictEqual([posts[0].results.views, posts[0].results.sent, posts[0].results.orders], [null, 19, 6]);
  assert.strictEqual(posts[1].results.views, 100);
  const c = campaignResults({ tasks: [task('a', { platform: 'Email', done: true, results: { views: 19, likes: null, comments: null } }), task('b', { done: true, results: { views: 100, likes: 5, comments: 1 } })] }).campaigns[0];
  assert.deepStrictEqual([c.views, c.avgViews, c.measured], [100, 100, 2]);
});

test('a post still scheduled is not posted and has no numbers', () => {
  const r = postResults({ tasks: [task('a', { draft: 'd1.md' })], actions: [sent('d1.md', 'p-1', 'scheduled')], insights: [] });
  assert.strictEqual(r[0].posted, false);
  assert.strictEqual(r[0].results, null);
});

test('owner-typed numbers count for a post ticked as posted; Meta wins when both exist', () => {
  const owner = { views: 120, likes: 8, comments: null, link: '', at: '2026-12-05T00:00:00Z' };
  const r = postResults({
    tasks: [task('a', { done: true, results: owner }), task('b', { draft: 'd2.md', results: owner })],
    actions: [sent('d2.md', 'p-2')],
    insights: [{ campaign: 'mos-2026-12', postId: 'p-2', platform: 'instagram', metrics: { views: 700 }, mode: 'live' }],
  });
  assert.strictEqual(r[0].results.source, 'owner');
  assert.strictEqual(r[0].results.views, 120);
  assert.strictEqual(r[1].results.source, 'meta');
  assert.strictEqual(r[1].results.views, 700);
});

test('campaigns: totals, views per post over posts with numbers, best first, No campaign last', () => {
  const nums = (views, likes = null) => ({ views, likes, comments: null, link: '', at: '' });
  const out = campaignResults({ tasks: [
    task('1', { done: true, campaign: 'Christmas', results: nums(100, 5) }),
    task('2', { done: true, campaign: 'Christmas', results: nums(300, 7) }),
    task('3', { done: true, campaign: 'Christmas' }),
    task('4', { done: true, campaign: 'DR Essence', results: nums(900) }),
    task('5', { done: true, results: nums(5000) }),
    task('6', { done: false, campaign: 'Christmas', results: nums(99999) }),
  ] });
  assert.deepStrictEqual(out.campaigns.map((c) => c.name), ['DR Essence', 'Christmas', '']);
  const xmas = out.campaigns[1];
  assert.deepStrictEqual([xmas.posts, xmas.measured, xmas.views, xmas.avgViews, xmas.likes, xmas.comments], [3, 2, 400, 200, 12, null]);
  assert.strictEqual(out.measured, 4);
});

test('no numbers at all: views stay unknown, never 0', () => {
  const out = campaignResults({ tasks: [task('1', { done: true, campaign: 'Christmas' })] });
  assert.strictEqual(out.campaigns[0].views, null);
  assert.strictEqual(out.campaigns[0].avgViews, null);
  assert.strictEqual(out.measured, 0);
});

const WORDS = 'Dry ends after the weekend? Our argan oil serum smooths frizz in seconds. Two drops on damp hair, then style as usual.';
const page = (ref, platform, extra) => ({ page: true, ref, platform, link: '', at: '2026-12-08T09:00:00Z', caption: '', metrics: { likes: 10, views: 200 }, fetchedAt: '2026-12-09T00:00:00Z', mode: 'live', ...extra });

test('links: same post with or without query, www or trailing slash; Instagram by short code', () => {
  assert.ok(sameLink('https://www.instagram.com/reel/AbC_1/?igsh=xyz', 'https://instagram.com/p/AbC_1'));
  assert.ok(sameLink('https://m.facebook.com/apHair/posts/pfbid123/?mibextid=1', 'https://www.facebook.com/apHair/posts/pfbid123'));
  assert.ok(!sameLink('https://instagram.com/p/AbC_1', 'https://instagram.com/p/AbC_2'));
  assert.ok(!sameLink('', ''));
});

test('a phone post is found by its words and day, once, for the right app', () => {
  const tasks = [task('1', { platform: 'Instagram', postAt: '2026-12-07', done: true }), task('2', { platform: 'Facebook', postAt: '2026-12-07', done: true })];
  const items = [
    page('ig1', 'instagram', { caption: `${WORDS} #hair` }),
    page('ig2', 'instagram', { caption: 'Totally different words about our new shop opening hours this Friday morning.' }),
    page('ig3', 'instagram', { caption: WORDS, at: '2026-12-30T09:00:00Z' }), // too late
  ];
  const m = matchPagePosts({ tasks, insights: items, textOf: () => WORDS });
  assert.deepStrictEqual((m.get('1') || []).map((i) => i.ref), ['ig1']);
  assert.ok(!m.has('2')); // a Facebook post is not matched to an Instagram one
  const rows = postResults({ tasks, insights: items, textOf: () => WORDS, withPage: true });
  assert.deepStrictEqual(rows[0].results && [rows[0].results.source, rows[0].results.views, rows[0].results.likes], ['meta', 200, 10]);
  // The Page's posts that are not a post here are listed on their own.
  assert.deepStrictEqual(rows.filter((r) => r.fromPage).map((r) => r.id).sort(), ['page:instagram:ig2', 'page:instagram:ig3']);
  assert.strictEqual(postResults({ tasks, insights: items, textOf: () => WORDS }).length, 2); // only when asked
});

test('a pasted link wins over words; a short or different text never matches', () => {
  const tasks = [task('1', { platform: 'Instagram', postAt: '2026-12-07', link: 'https://www.instagram.com/p/XYZ/' }), task('2', { platform: 'Instagram', postAt: '2026-12-07', done: true })];
  const items = [page('a', 'instagram', { link: 'https://instagram.com/p/XYZ', caption: 'nothing alike at all here' }), page('b', 'instagram', { caption: 'Serum sale' })];
  const m = matchPagePosts({ tasks, insights: items, textOf: (t) => (t.id === '2' ? 'Serum sale' : '') });
  assert.deepStrictEqual((m.get('1') || []).map((i) => i.ref), ['a']);
  assert.ok(!m.has('2')); // under 5 words: too short to tell
  const r = postResults({ tasks, insights: items })[0];
  assert.ok(r.posted && r.results.source === 'meta' && r.results.link === 'https://instagram.com/p/XYZ');
});

console.log(`\n${passed} passed`);
