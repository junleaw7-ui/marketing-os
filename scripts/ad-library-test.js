// Competitor ad library (ad-library.js): saving ads, what Gemini's watch and
// Claude's breakdown may keep, verdicts and the hook bank. A pretend Gemini
// and a pretend Claude; nothing reaches the internet.
// Run: npm run test:ad-library
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createAdLibrary, readLink, readWatch, readBreakdown } = require('../ad-library');

let passed = 0;
const tests = [];
const test = (name, fn) => tests.push([name, fn]);

const SEEN = {
  seconds: 15, product: 'Pup Caps dog hat', productFirst: 2, people: 'a man and his dog', music: 'upbeat pop',
  shots: [
    { start: 0, end: 2, shows: 'A man looks at his phone in a park', text: 'You two match!', spoken: '' },
    { start: 2, end: 6, shows: 'The dog wears a green cap', text: '', spoken: 'Oh I get it now' },
  ],
};
const mp4 = Buffer.concat([Buffer.from([0, 0, 0, 0x18]), Buffer.from('ftypmp42'), Buffer.alloc(40)]);
const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(40)]);

function lib(opts = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'adlib-'));
  fs.mkdirSync(path.join(root, 'clients'));
  const calls = [];
  const fetchFn = async (url, init) => {
    calls.push({ url, body: JSON.parse(init.body) });
    return { ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify(opts.seen || SEEN) }] } }] }) };
  };
  const ask = async () => JSON.stringify(opts.reply || {
    hook: 'You two match!', opening: 'A surprised owner reads a comment.', productMoment: 'At 2 seconds on the dog.',
    whyWatch: ['The comment makes you curious.', 'The dog is funny.'], structure: [{ role: 'hook', seconds: 2, what: 'A comment on screen' }, { role: 'show', seconds: 4, what: 'The matching cap' }],
    pace: 'fast', kind: 'story', ourVersion: 'A customer and a friend notice their matching hair, then the product.',
  });
  const l = createAdLibrary({ root, clientsDir: path.join(root, 'clients'), env: { GEMINI_API_KEY: 'k' }, fetchFn, ask, shrink: async (a, b) => fs.copyFileSync(a, b), now: () => 1000 });
  return { l, root, calls };
}

test('links: YouTube can be watched; Ad Library and TikTok are only kept', () => {
  assert.strictEqual(readLink('https://www.youtube.com/watch?v=x').watchable, true);
  assert.strictEqual(readLink('https://www.facebook.com/ads/library/?id=1').where, 'Meta Ad Library');
  assert.strictEqual(readLink('https://www.tiktok.com/@a/video/1').watchable, false);
  assert.ok(readLink('ftp://x').error);
  assert.ok(readLink('not a link').error);
});

test('watch reply: shots kept, empty ones dropped, not JSON gives nothing', () => {
  const w = readWatch(JSON.stringify({ seconds: 9, shots: [{ start: 0, end: 3, shows: 'A bottle', text: 'Hi' }, { start: 3, end: 4 }], productFirst: -1 }));
  assert.strictEqual(w.shots.length, 1);
  assert.strictEqual(w.productFirst, null);
  assert.strictEqual(readWatch('no'), null);
});

test('breakdown: a plain product word stays in our version; its own name does not', () => {
  const say = JSON.stringify({ opening: 'x', ourVersion: 'Our hair serum on a wet stone' });
  assert.ok(readBreakdown(say, { ...SEEN, product: 'hair serum' }, 'Shop X').ourVersion);
  assert.strictEqual(readBreakdown(JSON.stringify({ opening: 'x', ourVersion: 'Our Silky Drop serum' }), { ...SEEN, product: 'Silky Drop' }, 'Shop X').ourVersion, '');
});

test('reading starts by itself, finds whose ad it is, and a failure can be tried again', async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'adlib-'));
  let fail = true;
  const cuts = [];
  const l = createAdLibrary({
    root, clientsDir: path.join(root, 'clients'), env: { GEMINI_API_KEY: 'k' }, competitorsOf: () => [{ id: 'c9', name: 'Pup Caps (pupcaps.example)' }],
    crop: async (a, b, box) => { cuts.push(box); fs.copyFileSync(a, b); }, shrink: async (a, b) => fs.copyFileSync(a, b),
    fetchFn: async () => (fail ? { ok: false, status: 429, json: async () => ({}) } : { ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify({ ...SEEN, brand: 'Pup Caps Malaysia' }) }] } }] }) }),
    ask: async () => JSON.stringify({ hook: 'You two match!', opening: 'x' }),
  });
  const { ad } = l.add('', { video: { base64: mp4.toString('base64') }, adId: '1870301420659429', words: 'Two lines' });
  await l.watchSoon('', ad.id, { box: { x: 0.2, y: 0.1, w: 0.5, h: 0.5 } }).done;
  assert.deepStrictEqual(cuts, [{ x: 0.2, y: 0.1, w: 0.5, h: 0.5 }]);
  assert.match(l.get('', ad.id).watchError, /busy/);
  fail = false;
  const run = l.watchSoon('', ad.id);
  assert.strictEqual(l.get('', ad.id).working, true);
  await run.done;
  const now = l.get('', ad.id);
  assert.deepStrictEqual([now.working, now.watchError, now.competitorId, now.brand, now.breakdown.hook], [false, '', 'c9', 'Pup Caps (pupcaps.example)', 'You two match!']);
  assert.strictEqual(l.byAdId('', '1870301420659429').id, ad.id);
  assert.deepStrictEqual(l.matchOf('', 'Someone Else'), {});
});

test('breakdown: a hook not in the ad is emptied; ourVersion naming the competitor is dropped', () => {
  const b = readBreakdown(JSON.stringify({ hook: 'Best hats in Malaysia', opening: 'x', ourVersion: 'Copy Pup Caps dog hat style' }), SEEN, 'Doggo Drip');
  assert.strictEqual(b.hook, '');
  assert.strictEqual(b.ourVersion, '');
  const c = readBreakdown(JSON.stringify({ hook: '“You two match!”', opening: 'x', ourVersion: 'Our own matching moment', kind: 'model' }), SEEN, 'Doggo Drip');
  assert.strictEqual(c.hook, 'You two match!');
  assert.strictEqual(c.kind, 'model');
});

test('breakdown: reasons with result numbers are left out', () => {
  const b = readBreakdown(JSON.stringify({ opening: 'x', whyWatch: ['It got 2M views', 'The dog is funny'] }), SEEN);
  assert.deepStrictEqual(b.whyWatch, ['The dog is funny']);
});

test('add: a recording is saved; nothing at all is refused; a bad file is refused', () => {
  const { l } = lib();
  assert.ok(l.add('', {}).error);
  assert.ok(l.add('', { video: { base64: Buffer.from('hello').toString('base64') } }).error);
  const a = l.add('', { competitorName: 'Doggo Drip', video: { base64: mp4.toString('base64') } }).ad;
  assert.strictEqual(a.verdict, 'unsure');
  assert.strictEqual(a.fileUrl, `/ad-library/file/${a.id}`);
  assert.strictEqual(l.list('').length, 1);
});

test('add: a TikTok link alone waits for a recording', () => {
  const { l } = lib();
  const a = l.add('', { link: 'https://www.tiktok.com/@a/video/1' }).ad;
  assert.strictEqual(a.state, 'needs-file');
});

test('watch: Gemini gets the video, Claude writes the breakdown, verdict untouched', async () => {
  const { l, calls } = lib();
  const a = l.add('', { competitorName: 'Doggo Drip', video: { base64: mp4.toString('base64') } }).ad;
  l.setVerdict('', a.id, 'winner');
  const out = await l.watch('', a.id);
  assert.ok(!out.error, out.error);
  assert.strictEqual(calls[0].body.contents[0].parts[0].inlineData.mimeType, 'video/mp4');
  assert.strictEqual(out.ad.breakdown.hook, 'You two match!');
  assert.strictEqual(out.ad.verdict, 'winner');
  assert.strictEqual(out.ad.state, 'done');
});

test('watch: screenshots go as pictures; a TikTok link alone is refused', async () => {
  const { l, calls } = lib();
  const a = l.add('', { images: [{ base64: png.toString('base64') }] }).ad;
  await l.watch('', a.id);
  assert.strictEqual(calls[0].body.contents[0].parts[0].inlineData.mimeType, 'image/png');
  const b = l.add('', { link: 'https://www.tiktok.com/@a/video/1' }).ad;
  assert.match((await l.watch('', b.id)).error, /can't be opened/);
});

test('hook bank: only watched ads with a hook, filtered by verdict', async () => {
  const { l } = lib();
  const a = l.add('', { video: { base64: mp4.toString('base64') } }).ad;
  await l.watch('', a.id);
  l.add('', { video: { base64: mp4.toString('base64') } });
  assert.strictEqual(l.hooks('').length, 1);
  assert.strictEqual(l.hooks('', { verdict: 'loser' }).length, 0);
  l.setVerdict('', a.id, 'loser');
  assert.strictEqual(l.hooks('', { verdict: 'loser' })[0].hook, 'You two match!');
  assert.ok(l.setVerdict('', a.id, 'great').error);
});

test('delete removes the files too', () => {
  const { l, root } = lib();
  const a = l.add('', { video: { base64: mp4.toString('base64') } }).ad;
  const file = path.join(root, 'memory', 'media', 'ads', `${a.id}.mp4`);
  assert.ok(fs.existsSync(file));
  l.remove('', a.id);
  assert.ok(!fs.existsSync(file));
});

(async () => {
  for (const [name, fn] of tests) {
    try { await fn(); passed += 1; console.log(`ok   ${name}`); } catch (err) { console.log(`FAIL ${name}\n     ${err.message}`); process.exitCode = 1; }
  }
  console.log(`\n${passed} passed${process.exitCode ? ', some FAILED' : ''}`);
})();
