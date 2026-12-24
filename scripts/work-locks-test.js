// Many people at once: the AI waiting line, one person on a post, and only
// the owner approving posts and ads (19 Dec 2026). Nothing leaves this computer.
// Run: npm run test:work-locks
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { createQueue, createLocks } = require('../work-locks');
const { buildNotices } = require('../notices');
const { buildNeeds } = require('../needs');

let passed = 0;
const queue = [];
function test(name, fn) { queue.push([name, fn]); }

test('waiting line: at most max at once, the rest in order, nothing dropped', async () => {
  const line = createQueue({ max: 3 });
  let now = 0; let most = 0; const order = []; const waits = [];
  const jobs = Array.from({ length: 10 }, (_, i) => new Promise((resolve) => {
    line.run((release) => {
      now += 1; most = Math.max(most, now); order.push(i);
      setTimeout(() => { now -= 1; release(); resolve(i); }, 5);
    }, { onWait: (n) => waits.push([i, n]) });
  }));
  const done = await Promise.all(jobs);
  assert.strictEqual(done.length, 10);
  assert.strictEqual(most, 3);
  assert.deepStrictEqual(order, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
  assert.deepStrictEqual(waits[0], [3, 1]); // the 4th waits behind one, the 10th behind seven
  assert.deepStrictEqual(waits[waits.length - 1], [9, 7]);
  assert.deepStrictEqual(line.stats(), { running: 0, waiting: 0, max: 3 });
});

test('waiting line: a job that throws or releases twice never blocks the line', async () => {
  const line = createQueue({ max: 1 });
  line.run(() => { throw new Error('spawn failed'); });
  line.run((release) => { release(); release(); });
  const last = await new Promise((resolve) => line.run((release) => { release(); resolve('ran'); }));
  assert.strictEqual(last, 'ran');
  assert.strictEqual(line.stats().running, 0);
});

test('one person on a post: first holds it, others see the name, it frees on close or after 2 minutes', () => {
  let t = 0;
  const locks = createLocks({ now: () => t });
  assert.deepStrictEqual(locks.take('', 'p1', 'aina', 'Aina'), { ok: true });
  const other = locks.take('', 'p1', 'ben', 'Ben');
  assert.strictEqual(other.ok, false);
  assert.strictEqual(other.name, 'Aina');
  assert.strictEqual(locks.holder('', 'p1', 'ben'), 'Aina');
  assert.strictEqual(locks.holder('', 'p1', 'aina'), ''); // never locked out of your own
  assert.strictEqual(locks.holder('IDEX', 'p1', 'ben'), ''); // another business's post is its own
  t += 90 * 1000; locks.take('', 'p1', 'aina', 'Aina'); // still there: kept
  t += 90 * 1000;
  assert.strictEqual(locks.holder('', 'p1', 'ben'), 'Aina');
  t += 121 * 1000; // gone quiet for over 2 minutes
  assert.strictEqual(locks.holder('', 'p1', 'ben'), '');
  assert.ok(locks.take('', 'p1', 'ben', 'Ben').ok);
  locks.free('', 'p1', 'aina'); // only the holder can free it
  assert.strictEqual(locks.holder('', 'p1', 'aina'), 'Ben');
  locks.free('', 'p1', 'ben');
  assert.strictEqual(locks.holder('', 'p1', 'aina'), '');
});

test('bell: the owner hears a worker ask about a post; the worker hears it was sent back, with why', () => {
  const entries = [
    { time: '2026-12-19T01:00:00Z', event: 'prepared', id: 'a1', connector: 'meta-post', summary: 'Scalp tonic post', by: 'Aina (Worker)' },
    { time: '2026-12-19T01:01:00Z', event: 'asked the owner', id: 'a1', connector: 'meta-post', summary: 'Scalp tonic post', by: 'Aina (Worker)' },
    { time: '2026-12-19T02:00:00Z', event: 'sent back', id: 'a1', connector: 'meta-post', summary: 'Scalp tonic post', by: 'Jun (Owner)', result: 'Use the new price' },
  ];
  const now = Date.parse('2026-12-19T03:00:00Z');
  const owner = buildNotices({ entries, me: { role: 'admin', name: 'Jun' }, now });
  assert.ok(owner.items.some((n) => /Aina asks you to approve a post: Scalp tonic post/.test(n.text)));
  assert.ok(!owner.items.some((n) => /Sent back/.test(n.text)));
  const aina = buildNotices({ entries, me: { role: 'worker', name: 'Aina' }, now });
  assert.ok(aina.items.some((n) => n.text === 'Sent back: Scalp tonic post. Use the new price'));
  const ben = buildNotices({ entries, me: { role: 'worker', name: 'Ben' }, now });
  assert.ok(!ben.items.some((n) => /Sent back/.test(n.text)));
});

test('Needs you: a post waiting for the owner is not on a worker\'s list, but is on the owner\'s', () => {
  const actions = [{ id: 'a1', status: 'pending', summary: 'Scalp tonic post', createdAt: '2026-12-19T01:00:00Z', expiresAt: '2026-12-22T01:00:00Z', askedOwner: { by: 'Aina (Worker)' } }];
  const now = Date.parse('2026-12-19T03:00:00Z');
  assert.ok(buildNeeds({ actions, role: 'admin', now }).items.some((i) => /Waiting for your OK/.test(i.title)));
  assert.ok(!buildNeeds({ actions, role: 'worker', now }).items.some((i) => /Waiting for your OK/.test(i.title)));
});

test('server: posts and ads need the owner; replies do not; changes to a held post are refused; runs wait in line', () => {
  const server = require('./server-source').serverSource();
  assert.match(server, /const isPostOrAd = \(item\) => .*SCHEDULER\.CONNECTOR.*EMAIL_POSTS\.isEmailPost.*APP_POSTS\.isAppPost.*BOOSTS\.isBoost.*APP_ADS\.isAppAd/);
  assert.match(server, /decision === 'approve' && isPostOrAd\(item\) && shownRole\(req\) !== 'admin'/);
  // A worker takes away only what they prepared (24 Dec 2026).
  assert.match(server, /decision === 'reject' && isPostOrAd\(item\) && shownRole\(req\) !== 'admin' && item\.proposedBy !== who\(req\)/);
  assert.doesNotMatch(server, /isPostOrAd = [^\n]*send_reply/);
  assert.match(server, /is editing this post\. You can change it once they close it\./);
  // A run stopped while it waited in line never starts (22 Dec 2026).
  assert.match(server, /CLAUDE_LINE\.run\(\(release\) => \{\s*\/\/ Stopped while it waited in line: never started\.\s*if \(stop\.cancelled\(\)\) \{ release\(\);[^\n]*\s*let child;/);
});

(async () => {
  for (const [name, fn] of queue) {
    try { await fn(); passed += 1; console.log(`ok   ${name}`); } catch (err) { console.log(`FAIL ${name}\n${err.stack}`); process.exitCode = 1; }
  }
  console.log(`\n${passed} of ${queue.length} passed`);
})();
