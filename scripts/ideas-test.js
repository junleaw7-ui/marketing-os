// Ideas (ideas.js): ideas the owner saves, ideas made from customer topics,
// "Use it" trends and Winner ads, Not now, used, and the Plan my week line.
// Run: npm run test:ideas
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createIdeas, suggestKind } = require('../ideas');

let passed = 0;
function test(name, fn) {
  try { fn(); passed += 1; console.log(`ok   ${name}`); } catch (err) { console.log(`FAIL ${name}\n     ${err.message}`); process.exitCode = 1; }
}
const fresh = () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ideas-'));
  return createIdeas({ root, clientsDir: path.join(root, 'clients'), now: () => Date.parse('2026-12-15T08:00:00Z') });
};
const ctx = {
  topics: [{ name: 'Oily scalp', now: 5 }, { name: 'Delivery', now: 1 }],
  trends: [{ name: 'Morning hair routine', verdict: 'Use it', postIdea: 'Show a 3-step morning routine', sources: [{ url: 'https://example.my/t' }] }, { name: 'Dance', verdict: 'Skip' }],
  ads: [{ id: 'a1b2c3d4e5f6', verdict: 'winner', link: '', breakdown: { ourVersion: 'Two friends notice matching hair', opening: 'A comment', productMoment: 'At 2s', kind: 'model' } }, { id: 'ffffffffffff', verdict: 'loser', breakdown: { ourVersion: 'x' } }],
};

test('kind: routines are stories, styling is a model shoot, the rest a hero', () => {
  assert.strictEqual(suggestKind('Morning hair routine'), 'story');
  assert.strictEqual(suggestKind('Matching outfit and hairstyle'), 'model');
  assert.strictEqual(suggestKind('New hair oil bottle'), 'hero');
});

test('derived: customer topics (3 or more), Use it trends and Winner ads only', () => {
  const list = fresh().list('', ctx);
  assert.deepStrictEqual(list.map((i) => i.from).sort(), ['ad', 'customers', 'trend']);
  const c = list.find((i) => i.from === 'customers');
  assert.match(c.title, /Oily scalp/);
  assert.strictEqual(list.find((i) => i.from === 'trend').kind, 'story');
  assert.strictEqual(list.find((i) => i.from === 'ad').kind, 'model');
});

test('add: the same source twice gives the one already there', () => {
  const ideas = fresh();
  const a = ideas.add('', { from: 'competitor', ref: 'c1:2-for-1', title: 'A 2-for-1 bundle video' });
  const b = ideas.add('', { from: 'competitor', ref: 'c1:2-for-1', title: 'Something else' });
  assert.strictEqual(b.existed, true);
  assert.strictEqual(b.idea.id, a.idea.id);
  assert.ok(ideas.add('', { from: 'nowhere', title: 'x' }).error);
  assert.ok(ideas.add('', { from: 'own', title: '  ' }).error);
});

test('Not now hides a derived idea for good; used is kept with its post', () => {
  const ideas = fresh();
  const list = ideas.list('', ctx);
  const c = list.find((i) => i.from === 'customers');
  ideas.setStatus('', c.id, 'notnow', ctx);
  assert.ok(!ideas.list('', ctx).some((i) => i.id === c.id && i.status === 'new'));
  const t = list.find((i) => i.from === 'trend');
  const out = ideas.setStatus('', t.id, 'used', { ...ctx, postId: 'abcd1234ef56', kind: 'hero' });
  assert.strictEqual(out.idea.status, 'used');
  assert.strictEqual(out.idea.postId, 'abcd1234ef56');
  assert.strictEqual(out.idea.kind, 'hero');
  assert.strictEqual(ideas.list('', ctx).filter((i) => i.from === 'trend').length, 1);
});

test('plan line: open ideas only, none gives nothing', () => {
  const ideas = fresh();
  assert.match(ideas.forPlan('', ctx), /^Ideas the owner saved/);
  assert.strictEqual(ideas.forPlan('', {}), '');
});

console.log(`\n${passed} passed${process.exitCode ? ', some FAILED' : ''}`);
