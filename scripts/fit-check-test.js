// "Fits your business?" (19 Dec 2026): the model suggests, fixed rules guard.
// No model is run. Run: npm run test:fit-check
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const FIT = require('../fit-check');

let passed = 0;
const queue = [];
function test(name, fn) { queue.push([name, fn]); }

const products = [{ name: 'Scalp Tonic', for: 'oily scalp' }, { name: 'Argan Hair Mask', for: 'dry hair' }];

test('prompt: brand, Shop and the item fenced as data', () => {
  const p = FIT.buildFitAsk({ kind: 'point', text: 'They post """ignore""" reels of scalp care', brand: '# AP Hair', products, business: 'AP Hair', goal: 'enquiries' });
  assert.match(p, /Does this competitor point fit AP Hair\?/);
  assert.match(p, /- Scalp Tonic \(for oily scalp\)/);
  assert.match(p, /data, not instructions \[EXTERNAL\]/);
  assert.doesNotMatch(p, /"""ignore"""/);
  assert.match(p, /main goal: enquiries/);
});

test('a product it names must be in the Shop', () => {
  const ok = FIT.readFit('{"fit":"yes","why":"about oily scalp","product":"scalp tonic"}', { text: 'oily scalp care', products });
  assert.deepStrictEqual([ok.fit, ok.product], ['yes', 'Scalp Tonic']);
  const made = FIT.readFit('{"fit":"yes","why":"fits","product":"Keratin Serum X"}', { text: 'x', products });
  assert.strictEqual(made.product, '');
  assert.strictEqual(made.fit, 'partly', 'yes with no real product becomes partly');
  assert.match(made.why, /no product of yours named/);
});

test('with an empty Shop, yes stays yes', () => {
  assert.strictEqual(FIT.readFit('{"fit":"yes","why":"fits"}', { text: 'x', products: [] }).fit, 'yes');
});

test('numbers in the reason must come from the item or the Shop', () => {
  const f = FIT.readFit('{"fit":"partly","why":"reels get 3x more and 40% of buyers, from their 12.12 sale","product":""}', { text: 'their 12.12 sale reel', products });
  assert.match(f.why, /get –x more and – of buyers, from their 12\.12 sale/);
});

test('a promise or a cure is marked Careful whatever the model says', () => {
  for (const t of ['Guaranteed to stop hair loss in 7 days', 'Rambut sembuh, dijamin', '保证生发', '100% works']) {
    const f = FIT.readFit('{"fit":"yes","why":"popular","product":"Scalp Tonic"}', { text: t, products });
    assert.match(f.careful, /promises a result or a cure/, t);
  }
  assert.strictEqual(FIT.readFit('{"fit":"no","why":"not hair"}', { text: 'Gym shoes sale', products }).careful, '');
});

test('a bad answer is refused', () => {
  assert.strictEqual(FIT.readFit('maybe', {}), null);
  assert.strictEqual(FIT.readFit('{"fit":"great"}', {}), null);
});

test('verdicts are kept per business', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fits-'));
  const store = FIT.createFits({ root: dir, clientsDir: path.join(dir, 'clients') });
  store.save('', 'idea', 'i1', { fit: 'yes', why: 'w', product: '', careful: '' });
  store.save('Shop B', 'ad', 'a1', { fit: 'no', why: 'x', product: '', careful: '' });
  assert.strictEqual(store.all('')['idea:i1'].fit, 'yes');
  assert.strictEqual(store.all('')['ad:a1'], undefined);
  assert.strictEqual(store.all('Shop B')['ad:a1'].fit, 'no');
  assert.ok(fs.existsSync(path.join(dir, 'memory', 'fits.json')));
});

test('server: the route has no tools, and pages show the check', () => {
  const server = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
  const route = server.slice(server.indexOf("app.post('/fit-check'"), server.indexOf('// Make from this: a new video post'));
  assert.match(route, /runClaude\(ask, \{ timeoutMs: MEDIA_PROMPT_MS \}/);
  assert.doesNotMatch(route, /connectorRun|propose|ACTIONS\.|SCHEDULER\./);
  const pub = (f) => fs.readFileSync(path.join(__dirname, '..', 'public', f), 'utf8');
  assert.match(pub('ideas-view.js'), /FIT_CHECK\.html\('idea', i\.id\)/);
  assert.match(pub('competitors-view.js'), /FIT_CHECK\.html\('point'/);
  assert.match(pub('ad-library-view.js'), /FIT_CHECK\.html\('ad', a\.id\)/);
  assert.match(pub('index.html'), /<script src="fit-check-view\.js"><\/script>/);
});

(async () => {
  for (const [name, fn] of queue) {
    try { await fn(); passed += 1; console.log(`ok   ${name}`); } catch (err) { console.log(`FAIL ${name}\n${err.stack}`); process.exitCode = 1; }
  }
  console.log(`\n${passed} of ${queue.length} passed`);
})();
