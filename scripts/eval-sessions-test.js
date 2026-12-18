// npm run test:sessions — scoring of the owner sessions (scripts/eval-sessions.js).
const assert = require('assert');
const { susScore, editDistance, parseCsv, draftBody } = require('./eval-sessions');

let passed = 0;
function test(name, fn) {
  try { fn(); passed += 1; console.log(`ok   ${name}`); } catch (err) { console.log(`FAIL ${name}\n     ${err.message}`); process.exitCode = 1; }
}

test('SUS: best answers give 100, worst give 0, all neutral give 50', () => {
  assert.strictEqual(susScore([5, 1, 5, 1, 5, 1, 5, 1, 5, 1]), 100);
  assert.strictEqual(susScore([1, 5, 1, 5, 1, 5, 1, 5, 1, 5]), 0);
  assert.strictEqual(susScore(Array(10).fill(3)), 50);
});

test('SUS: a worked example from the scoring rule', () => {
  // odd: 4,4,3,4,4 -> 3+3+2+3+3 = 14; even: 2,2,3,1,2 -> 3+3+2+4+3 = 15; (14+15) x 2.5
  assert.strictEqual(susScore([4, 2, 4, 2, 3, 3, 4, 1, 4, 2]), 72.5);
});

test('SUS: missing or out-of-range answers give no score, never a guess', () => {
  assert.strictEqual(susScore([4, 2, 4, 2, 3, 3, 4, 1, 4]), null);
  assert.strictEqual(susScore([4, 2, 4, 2, 3, 3, 4, 1, 4, null]), null);
  assert.strictEqual(susScore([4, 2, 4, 2, 3, 3, 4, 1, 4, 6]), null);
});

test('edit distance counts inserted, deleted and changed characters', () => {
  assert.strictEqual(editDistance('kitten', 'sitting'), 3);
  assert.strictEqual(editDistance('same', 'same'), 0);
  assert.strictEqual(editDistance('', 'abc'), 3);
  assert.strictEqual(editDistance('RM99 only', 'only'), 5);
});

test('the printed "Draft N" title is not counted as an edit', () => {
  assert.strictEqual(draftBody('Draft 2\n\nHello there\r\n'), 'Hello there');
});

test('CSV cells keep commas, quotes and new lines inside quotes', () => {
  const rows = parseCsv('a,b\n"x, y","he said ""hi""\nthen left"\n');
  assert.deepStrictEqual(rows, [{ a: 'x, y', b: 'he said "hi"\nthen left' }]);
});

console.log(`\n${passed} passed`);
