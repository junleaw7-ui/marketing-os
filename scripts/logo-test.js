// Checks the business's logo taken from its website (logo.js): what is found
// on the page, what is refused, and the two files kept. No internet.
// Run: npm run test:logo
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const sharp = require('sharp');
const G = require('../logo');

const tests = [];
const test = (name, fn) => tests.push([name, fn]);
const pic = (w, h, color, o = {}) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
  .composite([{ input: { create: { width: w - 10, height: h - 10, channels: 4, background: color } }, left: 5, top: 5 }])[o.as || 'png']().toBuffer();
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'mos-logo-'));

test('finds the logo and the icons, biggest first; not payment or app logos', () => {
  const f = G.findLogos(`
    <script type="application/ld+json">{"@type":"Organization","logo":{"@type":"ImageObject","url":"https:\\/\\/x.my\\/ld.png"}}</script>
    <link rel="shortcut icon" href="/fav.png"><link rel="apple-touch-icon" href="/apple.png"><link rel="stylesheet" href="/a.css">
    <meta property="og:image" content="/banner.jpg"><meta property="og:image" content="/shop-logo.jpg">
    <img class="pay-logo" src="/visa.png"><img alt="Logo" src="data:image/png;base64,AA" data-src="/real.png?a=1&amp;b=2">
    <img alt="logo" srcset="/s.png 1x, /l.png 2x"><img src="/hero.jpg"><img alt="logo" src="javascript:alert(1)">`, 'https://x.my/');
  assert.deepStrictEqual(f.logos, ['https://x.my/ld.png', 'https://x.my/real.png?a=1&b=2', 'https://x.my/l.png', 'https://x.my/shop-logo.jpg']);
  assert.deepStrictEqual(f.icons, ['https://x.my/apple.png', 'https://x.my/fav.png']);
});

test('the wide logo is kept for videos, the square icon for the profile picture', async () => {
  const dir = tmp();
  fs.writeFileSync(path.join(dir, 'logo.jpg'), 'old');
  const files = { wide: await pic(600, 150, '#5a1a80', { as: 'webp' }), icon: await pic(180, 180, '#90cc20') };
  assert.strictEqual(await G.saveLogo(dir, { logos: ['wide'], icons: ['icon'] }, { fetchImage: async (u) => files[u] }), true);
  assert.ok(!fs.existsSync(path.join(dir, 'logo.jpg')), 'the old logo is replaced');
  const logo = await sharp(G.logoFile(dir)).metadata();
  assert.ok(logo.format === 'png' && logo.width > 3 * logo.height);
  const { data, info } = await sharp(G.markFile(dir)).raw().toBuffer({ resolveWithObject: true });
  assert.ok(info.width === 192 && info.height === 192);
  const mid = (96 * 192 + 96) * info.channels;
  assert.deepStrictEqual([...data.subarray(mid, mid + 3)], [0x90, 0xcc, 0x20], 'the icon, not the wide logo');
  assert.deepStrictEqual([...data.subarray(0, 3)], [255, 255, 255]);
});

test('an SVG works; a white logo and a broken picture are passed over', async () => {
  const dir = tmp();
  const files = {
    white: await pic(400, 200, '#ffffff'),
    broken: Buffer.from('<html>no</html>'),
    svg: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="40" height="20"><rect width="40" height="20" fill="#c00"/></svg>'),
  };
  assert.strictEqual(await G.saveLogo(dir, { logos: ['white', 'broken', 'svg'], icons: [] }, { fetchImage: async (u) => files[u] }), true);
  assert.ok((await sharp(G.logoFile(dir)).metadata()).width >= 400, 'an SVG is drawn large');
});

test('nothing usable: the logo already there stays', async () => {
  const dir = tmp();
  fs.writeFileSync(path.join(dir, 'logo.jpg'), 'old');
  assert.strictEqual(await G.saveLogo(dir, { logos: ['x'], icons: [] }, { fetchImage: async () => { throw new Error('404'); } }), false);
  assert.strictEqual(G.markFile(dir), path.join(dir, 'logo.jpg'));
});

(async () => {
  for (const [name, fn] of tests) { await fn(); console.log(`ok - ${name}`); }
  console.log(`${tests.length} logo checks passed`);
})().catch((err) => { console.error(err); process.exit(1); });
