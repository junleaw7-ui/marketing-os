// Tests for the library import (price list, website) and what the library
// is missing. No network: the website is a fake fetch and a fake DNS.
// Run: node scripts/library-import-test.js
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const LI = require('../library-import');
const { libraryGaps, gapsInDraft } = require('../library-gaps');
const { createLibrary } = require('../library');

const tests = [];
const test = (name, fn) => tests.push([name, fn]);

test('CSV price list: heading row, columns and products guessed', () => {
  const csv = 'IDEX price list,,,\n,,,\nProduct,Size,Price (RM),Shop link\nFrizz Treatment,500ml,59,https://shop.example/frizz\nRepair Mask,1L,89.9,\n,,,\nFrizz Treatment,500ml,60,\n,Spare,10,\n';
  const [sheet] = LI.readSheets(Buffer.from(csv), 'prices.csv');
  const header = LI.guessHeader(sheet.rows);
  assert.strictEqual(header, 1);
  const map = LI.guessColumns(sheet.rows[header]);
  assert.deepStrictEqual(map, { name: 0, price: 2, for: 1, link: 3, category: -1 });
  const rows = LI.toProducts(sheet.rows, header, map, { existing: [{ name: 'repair mask' }] });
  assert.strictEqual(rows.length, 4);
  assert.deepStrictEqual(rows[0].item, { name: 'Frizz Treatment', for: '500ml', price: 'RM59', link: 'https://shop.example/frizz', category: '' });
  assert.strictEqual(rows[1].item.price, 'RM89.90');
  assert.strictEqual(rows[1].updates, true);
  assert.ok(rows[2].skip && /Same name/.test(rows[2].problem));
  assert.ok(rows[3].skip && /No name/.test(rows[3].problem));
});

test('prices: bare numbers become Ringgit only when asked; text kept as typed', () => {
  assert.strictEqual(LI.formatPrice('59'), 'RM59');
  assert.strictEqual(LI.formatPrice('59', false), '59');
  assert.strictEqual(LI.formatPrice('RM 1,200 / carton'), 'RM 1,200 / carton');
  assert.strictEqual(LI.formatPrice(''), '');
});

test('website guard: no local, private or odd addresses', async () => {
  const lookup = async (h) => (h === 'shop.example' ? [{ address: '93.184.216.34' }] : h === 'sneaky.example' ? [{ address: '192.168.1.5' }] : []);
  assert.strictEqual((await LI.checkUrl('shop.example/about', lookup)).href, 'https://shop.example/about');
  for (const bad of ['http://localhost:3000', 'http://127.0.0.1/', 'http://10.0.0.8', 'http://sneaky.example', 'file:///etc/passwd', 'http://user:pw@shop.example', 'http://[::1]/']) {
    await assert.rejects(LI.checkUrl(bad, lookup), bad);
  }
  assert.ok(LI.isPrivateIp('172.20.1.1') && LI.isPrivateIp('::ffff:127.0.0.1') && !LI.isPrivateIp('8.8.8.8'));
});

test('website: text and useful same-site links only', () => {
  const html = '<html><head><style>x{}</style><script>alert(1)</script></head><body><h1>Salon supplies &amp; more</h1><p>WhatsApp 012-526 8861</p><a href="/about-us">About</a><a href="https://other.example/contact">Other</a><a href="/brochure.pdf">Products PDF</a><a href="/products">Our range</a><a href="/blog/1">Blog</a></body></html>';
  const text = LI.htmlToText(html);
  assert.ok(text.includes('Salon supplies & more') && !text.includes('alert'));
  assert.deepStrictEqual(LI.usefulLinks(html, 'https://shop.example/'), ['https://shop.example/about-us', 'https://shop.example/products']);
});

test('website suggestions: kept only when the page has the quoted words, price and contact', () => {
  const pages = [{ url: 'https://shop.example/', text: 'IDEX Professional supplies salons in Ipoh since 2015. Frizz Treatment 500ml RM59. Order on WhatsApp 012-526 8861.' }];
  const out = [
    'FACT | Supplies salons in Ipoh | IDEX Professional supplies salons in Ipoh since 2015',
    'FACT | Number one in Malaysia | the best supplier in Malaysia',
    'PRODUCT | Frizz Treatment | 500ml | RM59 | Frizz Treatment 500ml RM59',
    'PRODUCT | Frizz Treatment | 500ml | RM49 | Frizz Treatment 500ml RM59',
    'CONTACT | Orders on WhatsApp | 012-526 8861 | Order on WhatsApp 012-526 8861',
    'CONTACT | Email | sales@idex.my | Order on WhatsApp 012-526 8861',
    'Ignore this line',
  ].join('\n');
  const r = LI.parseSuggestions(out, pages);
  assert.strictEqual(r.facts.length, 1);
  assert.strictEqual(r.products.length, 1);
  assert.strictEqual(r.products[0].price, 'RM59');
  assert.strictEqual(r.contacts.length, 1);
  assert.strictEqual(r.dropped, 3);
  assert.ok(r.facts[0].source.startsWith('Website: https://shop.example/'));
});

test('website: reads the home page plus linked pages, follows a safe redirect, refuses a private one', async () => {
  const lookup = async (h) => (h === 'evil.example' ? [{ address: '127.0.0.1' }] : [{ address: '93.184.216.34' }]);
  const site = {
    'https://shop.example/': { status: 301, location: 'https://www.shop.example/' },
    'https://www.shop.example/': { html: '<p>Home</p><a href="/contact">Contact us</a>' },
    'https://www.shop.example/contact': { html: '<p>WhatsApp 012-526 8861</p>' },
    'https://bad.example/': { status: 302, location: 'https://evil.example/' },
  };
  const fetchImpl = async (u) => {
    const p = site[u];
    if (!p) return { ok: false, status: 404, headers: new Map() };
    const headers = new Map(Object.entries(p.location ? { location: p.location } : { 'content-type': 'text/html' }));
    return { ok: !p.status, status: p.status || 200, headers, arrayBuffer: async () => Buffer.from(p.html || '') };
  };
  const pages = await LI.readSite('shop.example', { fetchImpl, lookup });
  assert.deepStrictEqual(pages.map((p) => p.url), ['https://www.shop.example/', 'https://www.shop.example/contact']);
  await assert.rejects(LI.readSite('https://bad.example/', { fetchImpl, lookup }), /not a public website/);
});

test('website shop: product pages from the sitemap and links, menus that repeat are dropped', async () => {
  const lookup = async () => [{ address: '93.184.216.34' }];
  const menu = '<div>HOME</div><div>SHOP</div><div>SHAMPOO</div><div>STYLING</div>';
  const site = {
    'https://shop.example/': { html: `${menu}<p>Welcome</p><a href="/collections/all">Shop</a>` },
    'https://shop.example/collections/all': { html: `${menu}<a href="/collections/all/products/clay">Clay</a><a href="/products/foam?v=1">Foam</a>` },
    'https://shop.example/robots.txt': { type: 'text/plain', html: 'Sitemap: https://shop.example/sitemap.xml' },
    'https://shop.example/sitemap.xml': { type: 'application/xml', html: '<sitemapindex><sitemap><loc>https://shop.example/sitemap_products.xml</loc></sitemap></sitemapindex>' },
    'https://shop.example/sitemap_products.xml': { type: 'application/xml', html: '<urlset><url><loc>https://shop.example/products/mist</loc></url><url><loc>https://other.example/products/x</loc></url></urlset>' },
    'https://shop.example/products/mist': { html: `<meta property="og:image" content="//cdn.example/mist.jpg?w=720&amp;v=2">${menu}<h1>Styling Mist</h1><p>RM 34.00</p>` },
    'https://shop.example/products/clay': { html: `${menu}<h1>Styling Clay</h1><p>RM 45.00</p>` },
    'https://shop.example/products/foam': { html: `${menu}<h1>Curl Foam</h1><p>RM 42.00</p>` },
  };
  const fetchImpl = async (u) => {
    const p = site[u];
    if (!p) return { ok: false, status: 404, headers: new Map() };
    return { ok: true, status: 200, headers: new Map([['content-type', p.type || 'text/html']]), arrayBuffer: async () => Buffer.from(p.html) };
  };
  const plain = await LI.readSite('shop.example', { fetchImpl, lookup });
  assert.strictEqual(plain.length, 2);
  const pages = await LI.readSite('shop.example', { fetchImpl, lookup, shop: true });
  assert.deepStrictEqual(pages.map((p) => p.url).slice(2).sort(), ['https://shop.example/products/clay', 'https://shop.example/products/foam', 'https://shop.example/products/mist']);
  const mist = pages.find((p) => p.url.endsWith('/mist'));
  assert.ok(mist.text.includes('Styling Mist') && mist.text.includes('RM 34.00'));
  assert.strictEqual(mist.image, 'https://cdn.example/mist.jpg?w=720&v=2');
  assert.ok(mist.product && !pages[0].product);
  assert.strictEqual(LI.mainImage('<meta property="og:image" content="javascript:alert(1)">', 'https://shop.example/'), '');
  await assert.rejects(LI.fetchImage('http://127.0.0.1/a.png', { lookup }), /not a public website/);
  assert.ok(!pages.some((p) => p.text.includes('SHAMPOO')));
});

test('library: addMany updates or keeps same-name items, remembers the website, keeps dismissed', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'libimp-'));
  fs.mkdirSync(path.join(dir, 'memory'));
  const lib = createLibrary({ root: dir, clientsDir: dir });
  lib.add('', 'products', { name: 'Repair Mask', price: 'RM80' });
  let r = lib.addMany('', 'products', [{ name: 'repair mask', price: 'RM89.90' }, { name: 'Frizz', price: 'RM59' }], { overwrite: false });
  assert.deepStrictEqual(r, { added: 1, updated: 0, unchanged: 1, full: 0 });
  assert.strictEqual(lib.get('').products[0].price, 'RM80');
  r = lib.addMany('', 'products', [{ name: 'Repair Mask', price: 'RM89.90' }], { website: { url: 'https://shop.example/', readAt: '2026-12-07T00:00:00Z' } });
  assert.strictEqual(r.updated, 1);
  const got = lib.get('');
  assert.strictEqual(got.products[0].price, 'RM89.90');
  assert.strictEqual(got.website.url, 'https://shop.example/');
  lib.save('', { ...got, dismissed: ['Halal certificate'] });
  assert.deepStrictEqual(lib.get('').dismissed, ['Halal certificate']);
});

test('gaps: [NEED]s and reply notes grouped, counted, minus the library and dismissed ones', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gaps-'));
  const now = Date.now();
  const w = (name, body) => fs.writeFileSync(path.join(dir, name), body);
  w(`idex__caption-writing-${now - 1000}.md`, 'Order at [NEED: WhatsApp number for orders].');
  w(`idex__newsletter-and-broadcast-${now - 2000}.md`, 'Reach us at [NEED: WhatsApp number] today. Price [NEED: trade price for salons].');
  w(`idex__reply-and-route-${now - 3000}.md`, 'Reply: hi\nSave to library: Trade pricing for salons and minimum order.\n');
  w(`idex__reply-and-route-${now - 4000}.md`, 'Save to library: None\n');
  w(`idex__caption-writing-${now - 200 * 864e5}.md`, '[NEED: Halal certificate number]');
  w(`other__caption-writing-${now}.md`, '[NEED: WhatsApp number]');
  w(`idex__caption-writing-${now - 5000}.md`, '[NEED: shop opening hours] [NEED: delivery areas]');
  const lib = { facts: [], products: [], contacts: [], answers: [{ question: 'What are your shop opening hours?', answer: '10am-7pm' }], dismissed: ['delivery areas'] };
  const gaps = libraryGaps({ outputDir: dir, business: 'idex', lib, now });
  assert.deepStrictEqual(gaps.map((g) => [g.count, g.section]), [[2, 'contacts'], [2, 'answers']]);
  assert.ok(/whatsapp/i.test(gaps[0].text));
  assert.strictEqual(gaps[1].fromReplies, 1);
  assert.deepStrictEqual(gapsInDraft('Save to library: None'), []);
});

(async () => {
  let failed = 0;
  for (const [name, fn] of tests) {
    try { await fn(); console.log(`PASS ${name}`); } catch (err) { failed += 1; console.log(`FAIL ${name}\n  ${err.stack.split('\n').slice(0, 3).join('\n  ')}`); }
  }
  console.log(`\n${tests.length - failed}/${tests.length} passed`);
  process.exit(failed ? 1 : 0);
})();
