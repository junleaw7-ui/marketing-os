// Competitors' Instagram posts (competitor-posts.js): kept once a day with
// their pictures on this computer. A pretend Instagram; nothing reaches the
// internet. Run: npm run test:competitor-posts
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createCompetitorPosts, pictureUrl, MAX_POSTS } = require('../competitor-posts');

const tests = [];
const test = (name, fn) => tests.push([name, fn]);
const jpg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.alloc(20)]);
const post = (n, likes = 1) => ({ url: `https://www.instagram.com/p/a${n}/`, caption: `Post ${n}`, likes, comments: 0, day: `2026-12-${String(n).padStart(2, '0')}`, at: `2026-12-${String(n).padStart(2, '0')}T01:00:00Z`, type: 'photo', image: 'https://scontent.cdninstagram.com/x.jpg' });

function make() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'cposts-'));
  const files = {};
  const w = { time: Date.parse('2026-12-16T00:00:00Z'), reply: { posts: [post(1), post(2)] }, reads: 0, pictures: 0 };
  const store = createCompetitorPosts({
    root, clientsDir: path.join(root, 'clients'), now: () => w.time,
    load: (b, f, d) => (files[b + f] ? JSON.parse(files[b + f]) : d), save: (b, f, d) => { files[b + f] = JSON.stringify(d); },
    read: async () => { w.reads += 1; return w.reply; }, fetchImage: async () => { w.pictures += 1; return jpg; },
  });
  return { store, w, root };
}
const c = { id: 'c1', name: 'Shop', instagram: 'shop' };

test('only Instagram\'s own picture addresses are fetched', () => {
  assert.ok(pictureUrl('https://scontent-kul2.cdninstagram.com/a.jpg'));
  assert.ok(pictureUrl('https://x.fbcdn.net/a.jpg'));
  for (const u of ['http://scontent.cdninstagram.com/a', 'https://cdninstagram.com.evil.example/a', 'https://127.0.0.1/a', '']) assert.strictEqual(pictureUrl(u), '');
});
test('read once a day, newest first, each picture fetched once', async () => {
  const { store, w } = make();
  await store.daily('', [c]);
  await store.daily('', [c]);
  assert.strictEqual(w.reads, 1);
  const { posts } = store.list('', [c]);
  assert.deepStrictEqual(posts.map((p) => p.caption), ['Post 2', 'Post 1']);
  assert.ok(posts[0].picture.startsWith('/competitor-posts/picture/'));
  assert.strictEqual(store.pictureOf('', posts[0].key).mime, 'image/jpeg');
  w.time += 24 * 3600 * 1000;
  w.reply = { posts: [post(3), post(2, 9)] };
  await store.daily('', [c]);
  assert.strictEqual(w.reads, 2);
  assert.strictEqual(w.pictures, 3);
  const later = store.list('', [c]).posts;
  assert.deepStrictEqual(later.map((p) => [p.caption, p.likes]), [['Post 3', 1], ['Post 2', 9], ['Post 1', 1]]);
});
test('a failed read keeps the posts and says why', async () => {
  const { store, w } = make();
  await store.refresh('', c);
  w.reply = { error: 'Instagram could not be reached just now.' };
  await store.refresh('', c);
  const l = store.list('', [c]);
  assert.strictEqual(l.posts.length, 2);
  assert.strictEqual(l.read.c1.error, 'Instagram could not be reached just now.');
});
test('another Instagram name starts again; no name reads nothing', async () => {
  const { store, w } = make();
  await store.refresh('', c);
  const other = { ...c, instagram: 'shop2' };
  assert.strictEqual(store.due('', [other]).length, 1);
  w.reply = { posts: [post(5)] };
  await store.refresh('', other);
  assert.strictEqual(store.list('', [other]).posts.length, 1);
  assert.strictEqual(store.due('', [{ id: 'c2', name: 'x', instagram: '' }]).length, 0);
});
test('at most 30 posts are kept, and stopping takes them and their pictures', async () => {
  const { store, w, root } = make();
  w.reply = { posts: Array.from({ length: 36 }, (_, i) => ({ ...post(1), url: `https://www.instagram.com/p/z${i}/`, at: new Date(w.time - i * 1000).toISOString() })) };
  await store.refresh('', c);
  const dir = path.join(root, 'memory', 'media', 'competitors');
  assert.strictEqual(store.list('', [c]).posts.length, MAX_POSTS);
  assert.strictEqual(fs.readdirSync(dir).length, MAX_POSTS);
  store.drop('', 'c1');
  assert.strictEqual(fs.readdirSync(dir).length, 0);
  assert.strictEqual(store.list('', [c]).posts.length, 0);
});
test('a picture address is only a key, never a path', () => {
  const { store } = make();
  assert.strictEqual(store.pictureOf('', '../../../.env'), null);
});

(async () => {
  for (const [name, fn] of tests) { await fn(); console.log(`ok   ${name}`); } // eslint-disable-line no-await-in-loop
  console.log(`\n${tests.length} passed`);
})().catch((err) => { console.error(err); process.exit(1); });
