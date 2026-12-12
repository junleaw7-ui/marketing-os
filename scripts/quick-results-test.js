// Quick results (public/quick-results.js): a typed line read by fixed rules.
const assert = require('assert');
const { parseQuickResults, readNumbers } = require('../public/quick-results');

let passed = 0;
const test = (name, fn) => { fn(); passed += 1; console.log(`ok - ${name}`); };

const posts = [
  { id: 'a', topic: 'Repair serum for dry ends', platform: 'Instagram' },
  { id: 'b', topic: 'Repair serum for dry ends', platform: 'Facebook' },
  { id: 'c', topic: 'Gift sets for the holidays', platform: 'Instagram' },
  { id: 'd', topic: 'Where to find us in Ipoh', platform: 'Facebook' },
];

test('reads numbers written either way round', () => {
  assert.deepStrictEqual(readNumbers('1.2k views 40 likes 3 comments').numbers, { views: 1200, likes: 40, comments: 3 });
  assert.deepStrictEqual(readNumbers('views 1.2k likes 40').numbers, { views: 1200, likes: 40 });
  assert.deepStrictEqual(readNumbers('views: 1,250, likes: 40').numbers, { views: 1250, likes: 40 });
  assert.deepStrictEqual(readNumbers('2m plays, 5 orders').numbers, { views: 2000000, orders: 5 });
});

test('Malay count words are read too', () => {
  assert.deepStrictEqual(readNumbers('900 tontonan 30 suka 4 komen').numbers, { views: 900, likes: 30, comments: 4 });
});

test('a number with no word beside it is not kept', () => {
  const r = parseQuickResults('serum 1200', posts);
  assert.deepStrictEqual(r.numbers, {});
  assert.match(r.problem, /Say what each number is/);
});

test('the same count twice with different numbers is refused', () => {
  assert.match(parseQuickResults('serum 100 views 200 views', posts).problem, /Two different numbers for views/);
});

test('the post is found from its topic words, the app narrows it', () => {
  const both = parseQuickResults('serum post 1.2k views 40 likes', posts);
  assert.deepStrictEqual(both.matches.map((p) => p.id), ['a', 'b']);
  const ig = parseQuickResults('serum ig 1.2k views', posts);
  assert.deepStrictEqual(ig.matches.map((p) => p.id), ['a']);
  assert.deepStrictEqual(parseQuickResults('gift 50 likes', posts).matches.map((p) => p.id), ['c']);
  assert.deepStrictEqual(parseQuickResults('ipoh fb 10 comments', posts).matches.map((p) => p.id), ['d']);
});

test('no post words: nothing is picked for the owner', () => {
  const r = parseQuickResults('1.2k views', posts);
  assert.deepStrictEqual(r.matches, []);
  assert.match(r.problem, /Which post/);
  assert.deepStrictEqual(r.numbers, { views: 1200 });
});

console.log(`\n${passed} passed`);
