// Business library: saved items are cleaned, the prompt block carries them,
// [NEED: ...] markers are found, and prices outside the library are flagged.
// Run: npm run test:library
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createLibrary, normalise, needsIn } = require('../library');

let passed = 0;
function test(name, fn) {
  try { fn(); passed += 1; console.log(`ok   ${name}`); } catch (err) { console.log(`FAIL ${name}\n     ${err.message}`); process.exitCode = 1; }
}
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'lib-'));
const clientsDir = path.join(root, 'clients');
fs.mkdirSync(path.join(clientsDir, 'idex'), { recursive: true });
const LIB = createLibrary({ root, clientsDir });

test('an empty library tells the model to mark gaps as [NEED: ...]', () => {
  const block = LIB.promptBlock('idex');
  assert.match(block, /Empty\./);
  assert.match(block, /\[NEED: what is missing\]/);
});

test('normalise drops unknown fields and items without their main field', () => {
  const lib = normalise({ facts: [{ text: '  Based in\nIpoh ', source: 'owner', extra: 'x' }, { source: 'no text' }], products: [{ price: 'RM10' }], hack: [1] });
  assert.deepStrictEqual(lib.facts, [{ text: 'Based in Ipoh', source: 'owner' }]);
  assert.strictEqual(lib.products.length, 0);
  assert.strictEqual(lib.hack, undefined);
});

test('save and get keep the library per business', () => {
  LIB.save('idex', { products: [{ name: 'Frizz-care kit', for: 'frizzy hair', price: 'RM89' }] });
  assert.strictEqual(LIB.get('idex').products[0].price, 'RM89');
  assert.strictEqual(LIB.get('').products.length, 0);
  assert.ok(fs.existsSync(path.join(clientsDir, 'idex', 'library.json')));
});

test('add updates an item with the same name instead of repeating it', () => {
  LIB.add('idex', 'products', { name: 'frizz-care KIT', price: 'RM95' });
  LIB.add('idex', 'contacts', { label: 'Order WhatsApp', value: '+60 12-345 6789' });
  const lib = LIB.get('idex');
  assert.strictEqual(lib.products.length, 1);
  assert.strictEqual(lib.products[0].price, 'RM95');
  assert.strictEqual(lib.contacts.length, 1);
});

test('add refuses an unknown section or an empty item', () => {
  assert.throws(() => LIB.add('idex', 'secrets', { text: 'x' }), /Unknown library section/);
  assert.throws(() => LIB.add('idex', 'facts', { source: 'x' }), /Nothing to save/);
});

test('the prompt block lists every section the owner filled', () => {
  LIB.add('idex', 'facts', { text: 'Associated with AP Hair & Beauty Supplier Sdn. Bhd.', source: 'company website' });
  LIB.add('idex', 'answers', { question: 'Do you sell to salons?', answer: 'Yes, WhatsApp us for salon prices.' });
  const block = LIB.promptBlock('idex');
  assert.match(block, /Frizz-care KIT: price RM95/i);
  assert.match(block, /Order WhatsApp: \+60 12-345 6789/);
  assert.match(block, /source: company website/);
  assert.match(block, /Q: Do you sell to salons\?/);
});

test('unknownPrices flags a price the library does not hold', () => {
  assert.deepStrictEqual(LIB.unknownPrices('idex', 'Kit now RM95, bundle RM59'), ['RM59']);
  assert.deepStrictEqual(LIB.unknownPrices('idex', 'Only RM 95.00 this week'), []);
});

test('unknownPrices says nothing when the library has no prices', () => {
  assert.deepStrictEqual(LIB.unknownPrices('', 'Package RM1,200'), []);
});

test('needsIn finds each [NEED: ...] once', () => {
  assert.deepStrictEqual(needsIn('Call [NEED: order WhatsApp number] or [need: shop link]. [NEED: order WhatsApp number]'), ['order WhatsApp number', 'shop link']);
});

test('a business name with a path in it is refused', () => {
  assert.throws(() => LIB.save('../x', {}), /Unknown business/);
});

fs.rmSync(root, { recursive: true, force: true });
console.log(`\n${passed} passed`);
