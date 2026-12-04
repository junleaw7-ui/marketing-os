// Needs you: only things the owner must act on, urgent first, capped.
// Run: npm run test:needs
const assert = require('assert');
const { buildNeeds, MAX } = require('../needs');

let passed = 0;
function test(name, fn) {
  try { fn(); passed += 1; console.log(`ok   ${name}`); } catch (err) { console.log(`FAIL ${name}\n     ${err.message}`); process.exitCode = 1; }
}
const now = Date.parse('2026-12-02T10:00:00Z');
const iso = (h) => new Date(now + h * 3600000).toISOString();

test('nothing to do gives an empty list', () => {
  assert.deepStrictEqual(buildNeeds({ now }), { total: 0, items: [] });
});

test('pending Outbox items, urgent when they expire within 24 h', () => {
  const r = buildNeeds({ now, actions: [
    { status: 'pending', summary: 'WhatsApp to 40 customers', createdAt: iso(-60), expiresAt: iso(12) },
    { status: 'pending', summary: 'Instagram post', createdAt: iso(-1), expiresAt: iso(71) },
    { status: 'done', summary: 'old', createdAt: iso(-100) },
  ] });
  assert.strictEqual(r.total, 2);
  assert.strictEqual(r.items[0].urgent, true);
  assert.match(r.items[0].detail, /Expires in 12 hours/);
  assert.strictEqual(r.items[1].urgent, false);
});

test('recent failed posts come first; old ones are dropped', () => {
  const r = buildNeeds({ now, actions: [
    { status: 'failed', summary: 'Christmas post', result: 'Instagram needs a public media host', createdAt: iso(-5) },
    { status: 'failed', summary: 'Ancient', createdAt: iso(-24 * 30) },
    { status: 'pending', summary: 'x', createdAt: iso(-1), expiresAt: iso(5) },
  ] });
  assert.strictEqual(r.total, 2);
  assert.strictEqual(r.items[0].kind, 'failed');
  assert.match(r.items[0].detail, /public media host/);
});

test('AI photos and finished videos needing a check; not uploads, not videos still making', () => {
  const r = buildNeeds({ now, media: [
    { id: 'a', kind: 'photo', source: 'gemini', check: 'pending', file: 'a.png', url: '/media/file/a', title: 'Window table', createdAt: now },
    { id: 'b', kind: 'photo', source: 'upload', check: 'real', file: 'b.png' },
    { id: 'c', kind: 'video', source: 'higgsfield', check: 'pending', status: 'in_progress', title: 'zoom' },
    { id: 'd', kind: 'video', source: 'higgsfield', check: 'pending', status: 'done', file: 'd.mp4', title: 'orbit' },
    { id: 'e', kind: 'photo', source: 'gemini', check: 'ok', file: 'e.png' },
  ] });
  assert.deepStrictEqual(r.items.map((i) => i.go.id), ['a', 'd']);
  assert.strictEqual(r.items[0].go.type, 'check');
  assert.strictEqual(r.items[0].thumb, '/media/file/a');
  assert.strictEqual(r.items[1].thumb, '');
});

test('Canva designs without a preview, from the last 14 days', () => {
  const r = buildNeeds({ now, designs: [
    { title: 'Boost checks', thumb: '', editUrl: 'https://www.canva.com/design/X/edit', createdAt: now - 3600000 },
    { title: 'Has preview', thumb: '/canva/thumb/x', createdAt: now },
    { title: 'Old', thumb: '', createdAt: now - 20 * 24 * 3600000 },
  ] });
  assert.strictEqual(r.total, 1);
  assert.strictEqual(r.items[0].go.url, 'https://www.canva.com/design/X/edit');
});

test('Meta tokens only for a business with Meta switched on', () => {
  const tokens = [{ label: 'Page token', level: 'bad', text: 'Page token: ended.' }, { label: 'Ads token', level: 'ok', text: 'fine' }];
  assert.strictEqual(buildNeeds({ now, tokens, metaLinked: false }).total, 0);
  const r = buildNeeds({ now, tokens, metaLinked: true });
  assert.strictEqual(r.total, 1);
  assert.match(r.items[0].title, /Page token stopped working/);
});

test('paused sending shows only when posts are scheduled', () => {
  assert.strictEqual(buildNeeds({ now, paused: true, actions: [] }).total, 0);
  assert.strictEqual(buildNeeds({ now, paused: true, actions: [{ status: 'scheduled', createdAt: iso(-1) }] }).items[0].kind, 'paused');
});

test(`capped at ${MAX}, with the full count`, () => {
  const media = Array.from({ length: 12 }, (_, i) => ({ id: `m${i}`, kind: 'photo', source: 'gemini', check: 'pending', file: 'x.png', createdAt: now - i }));
  const r = buildNeeds({ now, media, actions: [{ status: 'failed', summary: 'f', createdAt: iso(-1) }] });
  assert.strictEqual(r.total, 13);
  assert.strictEqual(r.items.length, MAX);
  assert.strictEqual(r.items[0].kind, 'failed');
});

test('unanswered Inbox messages show as one line, urgent if any is', () => {
  const r = buildNeeds({ now, messages: [
    { status: 'new', receivedAt: iso(-2) },
    { status: 'drafted', urgency: 'high', receivedAt: iso(-1) },
    { status: 'done', receivedAt: iso(-1) },
  ] });
  assert.strictEqual(r.total, 1);
  assert.strictEqual(r.items[0].kind, 'inbox');
  assert.strictEqual(r.items[0].urgent, true);
  assert.match(r.items[0].title, /2 messages to answer \(1 urgent\)/);
  assert.strictEqual(r.items[0].go.href, '#/inbox');
});

test('a post planned for today reminds the owner, unless scheduled or done', () => {
  const at = (h) => new Date(now + h * 3600000).toISOString();
  const r = buildNeeds({ now, posts: [
    { topic: 'Weekend hours', platform: 'WhatsApp', postAt: at(-1) },
    { topic: 'Scheduled one', postAt: at(-1), scheduled: true },
    { topic: 'Done one', postAt: at(-1), done: true },
    { topic: 'Next week', postAt: at(24 * 7) },
    { topic: 'Long ago', postAt: at(-24 * 5) },
  ] });
  assert.deepStrictEqual(r.items.map((i) => i.kind), ['post']);
  assert.match(r.items[0].title, /WhatsApp — Weekend hours/);
  assert.strictEqual(r.items[0].go.href, '#/posts');
});

test('a Canva poster asks for a words check, not a product compare', () => {
  const r = buildNeeds({ now, media: [{ id: 'p1', kind: 'photo', source: 'canva', check: 'pending', file: 'p.png', title: 'Poster: closed 25 Dec', createdAt: now }] });
  assert.match(r.items[0].title, /Canva picture/);
  assert.match(r.items[0].detail, /word, price/);
});

console.log(`\n${passed} passed`);
