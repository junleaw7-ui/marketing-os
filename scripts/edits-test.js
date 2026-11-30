// npm run test:edits — checks the edits-per-draft count (edits.js).
const assert = require('assert');
const { words, wordEdits, editShare } = require('../edits');

assert.strictEqual(wordEdits('a b c', 'a b c'), 0, 'same text');
assert.strictEqual(wordEdits('a b c', 'a  b\r\nc '), 0, 'spacing and line endings are not edits');
assert.strictEqual(wordEdits('a b c', 'a x c'), 1, 'one word replaced');
assert.strictEqual(wordEdits('a b c', 'a c'), 1, 'one word removed');
assert.strictEqual(wordEdits('a b c', 'a b c d e'), 2, 'two words added');
assert.strictEqual(wordEdits('', 'a b'), 2, 'from empty');
assert.strictEqual(wordEdits('a b', ''), 2, 'to empty');
assert.strictEqual(words('x '.repeat(5000)).length, 4000, 'long drafts are capped');
assert.strictEqual(editShare(3, 30), 10);
assert.strictEqual(editShare(50, 30), 100, 'capped at a full rewrite');
assert.strictEqual(editShare(1, 0), null);

const start = Date.now();
wordEdits('w '.repeat(1500), 'v '.repeat(1500));
assert.ok(Date.now() - start < 2000, 'a 1500-word draft is counted quickly');

console.log('edits: all checks passed');
