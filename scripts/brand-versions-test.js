// Brand profile versions (brand-versions.js): each save goes live at once
// and the earlier ones are kept.
// Run: npm run test:brand-versions
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createBrandVersions } = require('../brand-versions');

let passed = 0;
function test(name, fn) {
  try { fn(); passed += 1; console.log(`ok   ${name}`); } catch (err) { console.log(`FAIL ${name}\n     ${err.message}`); process.exitCode = 1; }
}
function setup() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mos-brand-'));
  const brandMdPath = path.join(dir, 'BRAND.md');
  fs.writeFileSync(brandMdPath, 'Voice: friendly.\n');
  let t = 0;
  const bv = createBrandVersions({ pathsFor: (b) => (b === 'shop' ? { brandMdPath } : null), now: () => new Date(Date.UTC(2026, 11, 12, 0, t++)).toISOString() });
  return { bv, brandMdPath, read: () => fs.readFileSync(brandMdPath, 'utf8') };
}

test('a save goes live at once, keeps the old file and counts up', () => {
  const { bv, brandMdPath, read } = setup();
  const out = bv.propose('shop', { text: 'Voice: warm.', by: 'Aina (Worker)' });
  assert.strictEqual(out.version.status, 'live');
  assert.strictEqual(out.version.version, 2);
  assert.strictEqual(read(), 'Voice: warm.\n');
  assert.strictEqual(fs.readFileSync(path.join(path.dirname(brandMdPath), 'BRAND.previous.md'), 'utf8'), 'Voice: friendly.\n');
  bv.propose('shop', { text: 'Voice: calm.', by: 'Sam (Owner)' });
  assert.deepStrictEqual(bv.list('shop').map((v) => [v.version, v.status, v.live]), [[3, 'approved', true], [2, 'approved', false], [1, 'approved', false]]);
});

test('a change left waiting under the older roles reads as replaced', () => {
  const { bv, brandMdPath } = setup();
  fs.writeFileSync(path.join(path.dirname(brandMdPath), 'brand-versions.json'), JSON.stringify([{ id: 'w', version: 2, status: 'waiting', text: 'X', by: 'B', at: '' }, { id: 'l', version: 1, status: 'live', text: 'Voice: friendly.', by: '', at: '' }]));
  assert.deepStrictEqual(bv.list('shop').map((v) => v.status), ['replaced', 'approved']);
  assert.strictEqual(bv.propose('shop', { text: 'Y' }).version.version, 3);
});

test('empty text, the same text and an unknown business are refused', () => {
  const { bv } = setup();
  assert.ok(bv.propose('shop', { text: '  ' }).error);
  assert.ok(bv.propose('shop', { text: 'Voice: friendly.' }).error);
  assert.deepStrictEqual(bv.list('nope'), []);
});

console.log(`\n${passed} passed`);
