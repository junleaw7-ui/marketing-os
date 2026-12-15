// node scripts/link-preview-test.js
const assert = require('assert');
const { parsePreview, embedOf, createPreviews } = require('../link-preview');

let passed = 0;
async function test(name, fn) {
  try { await fn(); passed += 1; console.log(`ok - ${name}`); } catch (err) { console.error(`FAIL - ${name}\n${err.stack}`); process.exitCode = 1; }
}

(async () => {
  await test('reads Open Graph picture, title and site', () => {
    const p = parsePreview('<html><head><title>Fallback</title><meta property="og:title" content="Rambut &amp; kulit"><meta property="og:image" content="/img/a.jpg"><meta property="og:site_name" content="Kedai"></head></html>', 'https://shop.example.my/p/1');
    assert.strictEqual(p.title, 'Rambut & kulit');
    assert.strictEqual(p.image, 'https://shop.example.my/img/a.jpg');
    assert.strictEqual(p.site, 'Kedai');
    assert.strictEqual(p.embed, '');
  });

  await test('only real players of the apps are embedded', () => {
    assert.strictEqual(embedOf('https://www.youtube.com/watch?v=abcDEF12345'), 'https://www.youtube.com/embed/abcDEF12345');
    assert.strictEqual(embedOf('https://youtu.be/abcDEF12345'), 'https://www.youtube.com/embed/abcDEF12345');
    assert.strictEqual(embedOf('https://www.instagram.com/reel/Cx1_ab/'), 'https://www.instagram.com/reel/Cx1_ab/embed');
    assert.strictEqual(embedOf('https://www.tiktok.com/@shop/video/7312345678901234567'), 'https://www.tiktok.com/embed/v2/7312345678901234567');
    assert.ok(embedOf('https://www.facebook.com/shop/videos/123/').startsWith('https://www.facebook.com/plugins/video.php?href='));
    assert.strictEqual(embedOf('https://evil.example.com/watch?v=abcDEF12345'), '');
    assert.strictEqual(embedOf('javascript:alert(1)'), '');
  });

  await test('fill reads only new links, keeps failures, never refetches', async () => {
    const store = {};
    let calls = 0;
    const P = createPreviews({
      load: (b, n, f) => store[`${b}/${n}`] || f,
      save: (b, n, d) => { store[`${b}/${n}`] = d; },
      fetchPage: async (url) => { calls += 1; if (url.includes('bad')) throw new Error('That address is not a public website.'); return { url, html: '<meta property="og:image" content="https://cdn.example.com/x.jpg">' }; },
    });
    const a = await P.fill('shop', ['https://a.example.com/', 'https://bad.example.com/', 'not a link']);
    assert.strictEqual(a.read, 2);
    assert.strictEqual(a.previews['https://a.example.com/'].image, 'https://cdn.example.com/x.jpg');
    assert.ok(a.previews['https://bad.example.com/'].error);
    const b = await P.fill('shop', ['https://a.example.com/']);
    assert.strictEqual(b.read, 0);
    assert.strictEqual(calls, 2);
    assert.deepStrictEqual(Object.keys(P.all('other')), []);
  });

  console.log(`\n${passed} of 3 passed`);
})();
