// Checks competitor checks and trend finding (scout.js): what survives from
// the assistant's reply (every point must match a page, a caption or a link
// the search really returned), Instagram numbers counted here, and "new
// since the last check".
// Run: npm run test:scout
const fs = require('fs');
const os = require('os');
const path = require('path');
const S = require('../scout');

let pass = 0;
let fail = 0;
const eq = (name, got, want) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (ok) pass += 1; else { fail += 1; console.log(`FAIL ${name}\n  got  ${JSON.stringify(got)}\n  want ${JSON.stringify(want)}`); }
};

// 1. Pages: handles and links.
eq('ig from link', S.igHandle('https://www.instagram.com/Kopi.Corner/?hl=en'), 'kopi.corner');
eq('ig from @', S.igHandle('@kopi_corner'), 'kopi_corner');
eq('ig post link is not a handle', S.igHandle('https://instagram.com/p/abc123'), '');
eq('fb link', S.fbLink('https://www.facebook.com/kopicorner'), 'https://www.facebook.com/kopicorner');
eq('website is not facebook', S.webLink('https://facebook.com/x'), '');
eq('norm url', S.normUrl('https://www.Kopi.my/menu/?utm=1#top'), 'kopi.my/menu');

// 2. Links the search really returned.
const outputs = [{ tool: 'WebSearch', text: 'Web search results for query: "x"\n\nLinks: [{"title":"Kopi Corner","url":"https://www.facebook.com/kopicorner/posts/123"},{"title":"Review","url":"https://says.com/my/kopi-corner-review"}]' }];
const links = S.linksFromOutputs(outputs);
eq('links found', [...links.keys()], ['facebook.com/kopicorner/posts/123', 'says.com/my/kopi-corner-review']);

// 3. Instagram counted here; hidden likes stay null.
const now = Date.parse('2026-12-09T08:00:00Z');
const bd = {
  username: 'kopi.corner', name: 'Kopi Corner', followers_count: 4210, media_count: 312,
  media: { data: [
    { permalink: 'https://www.instagram.com/p/A/', caption: 'Breakfast set RM15, weekdays 7-11am', like_count: 120, comments_count: 8, timestamp: '2026-12-05T02:00:00+0000', media_type: 'IMAGE' },
    { permalink: 'https://www.instagram.com/p/B/', caption: 'New kaya toast', like_count: 80, comments_count: 4, timestamp: '2026-11-20T02:00:00+0000', media_type: 'VIDEO' },
    { permalink: 'https://www.instagram.com/p/C/', caption: 'Old post', comments_count: 1, timestamp: '2026-09-01T02:00:00+0000', media_type: 'IMAGE' },
  ] },
};
const ig = S.countInstagram(bd, now);
eq('ig counts', [ig.followers, ig.posts, ig.last30, ig.avgLikes, ig.avgComments, ig.avgBasis], [4210, 312, 2, 100, 6, 'last 30 days']);
eq('ig top post', ig.top.url, 'https://www.instagram.com/p/A/');
eq('ig hidden likes are null', ig.recent[2].likes, null);

// 4. A check: points must match the site, a caption or a search link.
const pages = [{ url: 'https://kopi.my/menu', text: 'Kopi Corner menu\nNasi lemak special RM9.90 every Friday\nOpen 7am' }];
const reply = JSON.stringify({
  summary: 'They push a RM15 breakfast set and a Friday nasi lemak special.',
  seen: [
    { kind: 'promo', text: 'Breakfast set RM15 on weekdays', where: 'Instagram', url: 'https://instagram.com/p/A', quote: 'Breakfast set RM15', date: '' },
    { kind: 'price', text: 'Nasi lemak special RM9.90 on Fridays', where: 'Website', url: 'https://kopi.my', quote: 'Nasi lemak special RM9.90 every Friday' },
    { kind: 'price', text: 'Kopi RM2', where: 'Website', url: 'https://kopi.my', quote: 'Kopi O RM2 hot' }, // not on the page
    { kind: 'review', text: 'A review praises the kaya', where: 'Web', url: 'https://says.com/my/kopi-corner-review' },
    { kind: 'post', text: 'Facebook post about Raya hours', where: 'Facebook', url: 'https://www.facebook.com/kopicorner/posts/999' }, // not in results
  ],
  meaning: [{ text: 'Customers may compare breakfast prices', confidence: 'medium' }, { text: 'They get 3x your likes', confidence: 'high' }],
  ideas: ['Remind customers what your breakfast set includes'],
});
const got = S.parseCheck(reply, { pages, ig, searchLinks: links });
eq('kept points', got.seen.map((x) => `${x.where}:${x.kind}`), ['Instagram:promo', 'Website:price', 'Web:review']);
eq('instagram date from the post', got.seen[0].date, '2026-12-05');
eq('website url is the page', got.seen[1].url, 'https://kopi.my/menu');
eq('a made-up number is dropped', got.meaning.map((x) => x.text), ['Customers may compare breakfast prices']);
eq('summary kept (its numbers are in kept points)', Boolean(got.summary), true);
eq('dropped', got.dropped, 3);
eq('a reply that is not JSON keeps nothing', S.parseCheck('Sorry, I could not search.', { pages }).seen, []);

// 5. New since the last check.
const first = S.markNew({ seen: [{ text: 'A' }, { text: 'B' }] }, null);
eq('first check marks nothing new', [first.firstCheck, first.newCount], [true, 0]);
const second = S.markNew({ seen: [{ text: 'A' }, { text: 'C' }] }, first);
eq('second check marks C new', second.seen.map((x) => x.isNew), [false, true]);

// 6. Trends: each needs a source link from the results.
const trendLinks = S.linksFromOutputs([{ text: 'Links: [{"title":"POV trend","url":"https://www.tiktok.com/discover/pov-rm10-set"}]' }]);
const trends = S.parseTrends(JSON.stringify({ trends: [
  { name: 'POV: you ordered the RM10 set', platforms: ['TikTok', 'Instagram', 'Myspace'], evidence: 'many accounts', sources: [{ url: 'https://tiktok.com/discover/pov-rm10-set', title: 'POV' }], scores: { brand: { score: 'yes', why: 'calm reveal' }, customers: { score: 'Yes' }, easy: { score: 'Partly' }, timing: { score: 'maybe' } }, verdict: 'use it', timing: 'act this week', format: 'video', postIdea: 'POV: our RM9.90 set' },
  { name: 'Made-up trend', sources: [{ url: 'https://example.com/fake' }], verdict: 'Use it' },
  { name: 'No verdict', sources: [{ url: 'https://tiktok.com/discover/pov-rm10-set' }] },
] }), trendLinks);
eq('one trend kept', trends.trends.map((t) => t.name), ['POV: you ordered the RM10 set']);
eq('trend fields cleaned', [trends.trends[0].platforms, trends.trends[0].verdict, trends.trends[0].scores.timing.score, trends.trends[0].scores.brand.score], [['TikTok', 'Instagram'], 'Use it', 'Partly', 'Yes']);
eq('trends dropped', trends.dropped, 2);

// 7. Suggestions keep only links from the results.
const sugLinks = S.linksFromOutputs([{ text: '"url":"https://www.instagram.com/kopi.corner/" "url":"https://kopicorner.my"' }]);
eq('suggestions', S.parseSuggest(JSON.stringify({ competitors: [
  { name: 'Kopi Corner', instagram: 'https://instagram.com/kopi.corner', website: 'https://kopicorner.my/', facebook: 'https://facebook.com/guess' },
  { name: 'Guessed Cafe', instagram: 'https://instagram.com/guessed' },
] }), sugLinks), [{ name: 'Kopi Corner', why: '', instagram: 'kopi.corner', facebook: '', website: 'https://kopicorner.my' }]);

// 8. Storage: checks per competitor, newest first, and trend runs.
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'scout-'));
fs.mkdirSync(path.join(tmp, 'clients', 'shop'), { recursive: true });
const store = S.createScout({ root: tmp, clientsDir: path.join(tmp, 'clients') });
store.addScan('shop', 'c1', { seen: [{ text: 'A' }] });
const s2 = store.addScan('shop', 'c1', { seen: [{ text: 'A' }, { text: 'B' }] });
eq('second scan counts new', s2.newCount, 1);
eq('latest has prevAt', Boolean(store.latest('shop').c1.prevAt), true);
store.dropScans('shop', 'c1');
eq('dropped scans', store.latest('shop'), {});
store.addRun('shop', { trends: [] });
eq('runs kept', store.runs('shop').length, 1);
fs.rmSync(tmp, { recursive: true, force: true });

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
