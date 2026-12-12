// Rows to fix (import-issues.js): rows an import could not use are kept.
// Run: npm run test:import-issues
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createImportIssues } = require('../import-issues');

let passed = 0;
function test(name, fn) {
  try { fn(); passed += 1; console.log(`ok   ${name}`); } catch (err) { console.log(`FAIL ${name}\n     ${err.message}`); process.exitCode = 1; }
}
const setup = () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'mos-issues-'));
  let t = Date.parse('2026-12-12T00:00:00Z');
  return { root, ii: createImportIssues({ root, clientsDir: path.join(root, 'clients'), now: () => t }), later: (days) => { t += days * 864e5; } };
};

test('kept rows show their cells and problem, newest first', () => {
  const { ii } = setup();
  const out = ii.add('', 'customers', [
    { row: 4, values: { name: 'Mei', phone: '12', email: '' }, problem: 'The phone or email could not be read' },
    { row: 7, values: { name: 'Raj' }, problem: 'No phone or email: skipped' },
  ], { file: 'list.xlsx' });
  assert.strictEqual(out.added, 2);
  const list = ii.list('');
  assert.deepStrictEqual(list.map((i) => [i.row, i.problem, i.file]), [[7, 'No phone or email', 'list.xlsx'], [4, 'The phone or email could not be read', 'list.xlsx']]);
  assert.deepStrictEqual(list[0].values, { name: 'Raj' }, 'empty cells are not kept');
  assert.ok(!('key' in list[0]));
});

test('the same row imported twice is kept once', () => {
  const { ii } = setup();
  const rows = [{ row: 2, values: { item: 'Serum' }, problem: 'No date that could be read: skipped' }];
  ii.add('', 'sales', rows);
  assert.strictEqual(ii.add('', 'sales', rows).added, 0);
  assert.deepStrictEqual(ii.counts(''), { sales: 1 });
});

test('fixed and left-out rows leave the list; old ones are cleared after 30 days', () => {
  const { ii, root, later } = setup();
  ii.add('', 'products', [{ row: 3, values: { price: 'RM 39' }, problem: 'No product name' }, { row: 5, values: { price: 'RM 9' }, problem: 'No product name' }]);
  const [a, b] = ii.list('', 'products');
  assert.ok(ii.done('', a.id, { fixed: true, by: 'Aina (Writer)' }).ok);
  assert.ok(ii.done('', a.id).error, 'only once');
  assert.deepStrictEqual(ii.doneAll('', 'products'), { done: 1 });
  assert.strictEqual(ii.list('').length, 0);
  const file = path.join(root, 'memory', 'import-issues.json');
  assert.strictEqual(JSON.parse(fs.readFileSync(file, 'utf8')).issues.length, 2);
  later(31);
  ii.add('', 'products', [{ row: 9, values: { price: 'RM 1' }, problem: 'No product name' }]);
  assert.strictEqual(JSON.parse(fs.readFileSync(file, 'utf8')).issues.length, 1);
  assert.ok(b);
});

test('a business keeps its own list; unknown imports and names are refused', () => {
  const { ii, root } = setup();
  ii.add('idex', 'customers', [{ row: 2, values: { name: 'A' }, problem: 'No phone or email' }]);
  assert.ok(fs.existsSync(path.join(root, 'clients', 'idex', 'import-issues.json')));
  assert.strictEqual(ii.list('').length, 0);
  assert.ok(ii.add('', 'orders', []).error);
  assert.deepStrictEqual(ii.list('../x'), [], 'a bad name reads nothing');
  assert.throws(() => ii.add('../x', 'customers', [{ values: { a: 'b' }, problem: 'x' }]));
});

console.log(`\n${passed} passed`);
