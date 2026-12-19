// Needs you: only things the owner must act on, urgent first, capped.
// Run: npm run test:needs
const assert = require('assert');
const { buildNeeds, buildHome, MAX } = require('../needs');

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

test('each send opens its own post, message or Activity line, never a page that is gone', () => {
  const items = buildNeeds({ now, postOf: (d) => (d === 'mine.md' ? 'abc123' : ''), paused: true, actions: [
    { id: 'f1', status: 'failed', summary: 'This week', draft: 'mine.md', createdAt: iso(-5) },
    { id: 'f2', status: 'failed', summary: 'Old one', draft: 'old.md', createdAt: iso(-6) },
    { id: 'p1', status: 'pending', action: 'send_reply', summary: 'Reply', createdAt: iso(-1), expiresAt: iso(60) },
    { id: 's1', status: 'scheduled', summary: 'Later', createdAt: iso(-1) },
  ] }).items;
  const href = (text) => items.find((i) => i.title.includes(text)).go.href;
  assert.strictEqual(href('This week'), '#/posts?open=abc123');
  assert.strictEqual(href('Old one'), '#/activity?open=f2');
  assert.strictEqual(href('Reply'), '#/activity?show=waiting&open=p1'); // waiting: approved on Activity
  assert.strictEqual(href('paused'), '#/settings');
  assert.ok(!/approvals|Outbox/i.test(JSON.stringify(items.map((i) => [i.title, i.sub, i.go]))));
});

test('a backup that stopped working for 2 days is urgent; a recent one is not', () => {
  const kinds = (backup) => buildNeeds({ now, backup }).items.map((i) => i.kind);
  assert.deepStrictEqual(kinds({ error: 'Disk full', last: { at: iso(-72) } }), ['backup']);
  assert.deepStrictEqual(kinds({ error: 'Disk full', last: { at: iso(-20) } }), []);
  assert.deepStrictEqual(kinds({ error: '', last: null }), []);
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

test('a worker approves too: a waiting send asks them for their OK', () => {
  const actions = [{ id: 'a1', status: 'pending', summary: 'Facebook post', createdAt: iso(-1), expiresAt: iso(5), proposedBy: 'Aina (Worker)' }];
  const w = buildNeeds({ now, actions, role: 'worker' }).items[0];
  assert.match(w.title, /^Waiting for your OK/);
  assert.strictEqual(w.urgent, true);
  assert.strictEqual(w.go.label, 'Look and approve');
});

test('the backup and the Meta token are shown to the owner only', () => {
  const backup = { error: 'Disk full', last: { at: iso(-72) } };
  const tokens = [{ level: 'bad', label: 'Facebook Page token', text: 'It stopped.' }];
  assert.deepStrictEqual(buildNeeds({ now, backup, tokens, metaLinked: true, role: 'worker' }).items, []);
  assert.strictEqual(buildNeeds({ now, backup, tokens, metaLinked: true, role: 'admin' }).total, 2);
});

test('posts saved for later with no words come back after two days', () => {
  const r = buildNeeds({ now, unfinished: { total: 3, words: 3, picture: 0, when: 0, idle: 2 } });
  const idle = r.items.find((i) => i.kind === 'idle');
  assert.match(idle.title, /^2 saved posts still waiting for words/);
  assert.strictEqual(idle.urgent, false);
  assert.strictEqual(buildNeeds({ now, unfinished: { total: 1, words: 1, picture: 0, when: 0, idle: 0 } }).items.some((i) => i.kind === 'idle'), false);
});

test('Home: one thing first, the rest in boxes, and the counts add up', () => {
  const media = (id, kind) => ({ id, kind, source: 'gemini', check: 'pending', status: 'done', file: 'x', createdAt: now });
  const h = buildHome({ now,
    actions: [{ id: 'p1', status: 'pending', summary: 'Instagram post', createdAt: iso(-1), expiresAt: iso(5) }],
    messages: [{ status: 'new', receivedAt: iso(-2) }, { status: 'new', receivedAt: iso(-1) }],
    followUps: 3, joining: 1,
    media: [media('a', 'photo'), media('b', 'video'), media('c', 'video')],
  });
  assert.strictEqual(h.first.go.approve, 'p1');
  assert.deepStrictEqual(h.groups.map((g) => [g.id, g.count]), [['checks', 3], ['customers', 5], ['setup', 1]]);
  assert.strictEqual(h.total, 1 + 3 + 5 + 1);
  assert.strictEqual(h.waiting, 2);
  assert.deepStrictEqual(h.groups[0].items.map((i) => i.media).sort(), ['photo', 'video', 'video']);
  assert.deepStrictEqual(h.groups[1].items.map((i) => i.kind), ['inbox', 'followup']); // messages before follow-ups
});

test('due to buy again: one line naming the most overdue, in the Customers box', () => {
  const one = buildNeeds({ now, dueAgain: [{ key: '601', name: 'Ali', usual: 30, sinceLast: 45 }] }).items;
  assert.deepStrictEqual([one[0].kind, one[0].title], ['rebuy', 'Ali may be ready to buy again']);
  assert.match(one[0].detail, /usually buys every 30 days; last bought 45 days ago/);
  assert.strictEqual(one[0].go.href, '#/customers?due=1');
  const two = buildHome({ now, dueAgain: [{ name: 'Ali', usual: 30, sinceLast: 45 }, { name: 'Mei', usual: 14, sinceLast: 21 }], role: 'worker' });
  assert.strictEqual(two.first.title, '2 customers may be ready to buy again');
});

test('Home: nothing to do has no first thing and no boxes', () => {
  assert.deepStrictEqual(buildHome({ now }), { total: 0, waiting: 0, first: null, groups: [] });
  // Posts still being made have their own rows, so they are not counted here.
  assert.strictEqual(buildHome({ now, unfinished: { total: 2, words: 2, picture: 0, when: 0, idle: 0 } }).total, 0);
});

test('Home: more than the cap is still counted in full', () => {
  const media = Array.from({ length: 12 }, (_, i) => ({ id: `m${i}`, kind: 'photo', source: 'gemini', check: 'pending', file: 'x.png', createdAt: now - i }));
  const h = buildHome({ now, media });
  assert.strictEqual(h.total, 12);
  assert.strictEqual(h.groups[0].items.length, 11); // the first one is the top card
});

test('Home: a check that is a post\'s next step is asked on the post only', () => {
  const media = [{ id: 'a', kind: 'photo', source: 'gemini', check: 'pending', file: 'x.png', createdAt: now }];
  assert.strictEqual(buildHome({ now, media }).total, 1);
  assert.strictEqual(buildHome({ now, media }, { onPosts: ['a'] }).total, 0);
});

test('Home: a post that failed days ago does not stay first', () => {
  const messages = [{ status: 'new', receivedAt: iso(-1) }];
  const failed = (h) => [{ id: 'f', status: 'failed', summary: 'x', createdAt: iso(h) }];
  assert.strictEqual(buildHome({ now, messages, actions: failed(-5) }).first.kind, 'failed');
  const old = buildHome({ now, messages, actions: failed(-24 * 5) });
  assert.strictEqual(old.first.kind, 'inbox');
  assert.deepStrictEqual(old.groups.map((g) => g.id), ['posts']);
  assert.strictEqual(buildHome({ now, actions: failed(-24 * 5) }).first.kind, 'failed'); // unless it is all there is
});

test('Home: the Set-up box is the owner\'s', () => {
  const input = { now, library: { items: 3, checkedAt: '' }, messages: [{ status: 'new', receivedAt: iso(-1) }] };
  assert.deepStrictEqual(buildHome({ ...input, role: 'admin' }).groups.map((g) => g.id), ['setup']);
  assert.deepStrictEqual(buildHome({ ...input, role: 'worker' }).groups, []);
});

console.log(`\n${passed} passed`);
