// Brand profile versions (brand-versions.js): a writer's change waits for a
// manager; BRAND.md changes only when a version is approved.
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

test("a writer's change waits; BRAND.md is unchanged", () => {
  const { bv, read } = setup();
  const out = bv.propose('shop', { text: 'Voice: warm.', by: 'Aina (Writer)', live: false });
  assert.strictEqual(out.version.version, 2);
  assert.strictEqual(out.version.status, 'waiting');
  assert.strictEqual(read(), 'Voice: friendly.\n');
  const list = bv.list('shop');
  assert.deepStrictEqual(list.map((v) => [v.version, v.status, v.live]), [[2, 'waiting', false], [1, 'approved', true]]);
});

test('approving writes BRAND.md and keeps the old one', () => {
  const { bv, brandMdPath, read } = setup();
  const { version } = bv.propose('shop', { text: 'Voice: warm.', by: 'Aina (Writer)', live: false });
  const out = bv.decide('shop', version.id, { approve: true, by: 'Lee (Manager)' });
  assert.strictEqual(out.version.decidedBy, 'Lee (Manager)');
  assert.strictEqual(read(), 'Voice: warm.\n');
  assert.strictEqual(fs.readFileSync(path.join(path.dirname(brandMdPath), 'BRAND.previous.md'), 'utf8'), 'Voice: friendly.\n');
  assert.deepStrictEqual(bv.list('shop').map((v) => [v.version, v.live]), [[2, true], [1, false]]);
  assert.ok(bv.decide('shop', version.id, { approve: true }).error, 'cannot decide twice');
});

test('not approving leaves BRAND.md as it was', () => {
  const { bv, read } = setup();
  const { version } = bv.propose('shop', { text: 'Voice: shouty!!!', by: 'Aina (Writer)', live: false });
  bv.decide('shop', version.id, { approve: false, by: 'Lee (Manager)' });
  assert.strictEqual(read(), 'Voice: friendly.\n');
  assert.strictEqual(bv.list('shop')[0].status, 'rejected');
});

test('a manager saves live at once; a newer writer change replaces the waiting one', () => {
  const { bv, read } = setup();
  bv.propose('shop', { text: 'A', by: 'Aina (Writer)', live: false });
  bv.propose('shop', { text: 'B', by: 'Aina (Writer)', live: false });
  assert.deepStrictEqual(bv.list('shop').map((v) => v.status), ['waiting', 'replaced', 'approved']);
  assert.strictEqual(bv.waiting('shop').text, 'B');
  bv.propose('shop', { text: 'C', by: 'Lee (Manager)', live: true });
  assert.strictEqual(read(), 'C\n');
  assert.strictEqual(bv.list('shop')[0].version, 4);
  assert.strictEqual(bv.list('shop')[0].live, true);
});

test('empty text, the same text and an unknown business are refused', () => {
  const { bv } = setup();
  assert.ok(bv.propose('shop', { text: '  ', live: true }).error);
  assert.ok(bv.propose('shop', { text: 'Voice: friendly.', live: true }).error);
  assert.deepStrictEqual(bv.list('nope'), []);
});

console.log(`\n${passed} passed`);
