// Gmail: only the new part of an email is kept, automatic mail is skipped,
// and the sender refuses a bad payload before touching SMTP.
// Run: npm run test:gmail
const assert = require('assert');
const { newText, isAutomated } = require('../connectors/gmail/read');
const gmail = require('../connectors/gmail/execute');

let passed = 0;
async function test(name, fn) {
  try { await fn(); passed += 1; console.log(`ok   ${name}`); } catch (err) { console.log(`FAIL ${name}\n     ${err.message}`); process.exitCode = 1; }
}
const headers = (h = {}) => new Map(Object.entries(h));
const mail = (address, h) => ({ from: { value: [{ address }] }, headers: headers(h) });

(async () => {
  await test('quoted earlier messages and signatures are dropped', () => {
    const t = 'Can you supply 200 units?\nThanks\n\n--\nAina\n\nOn Tue, 1 Dec 2026 at 10:00, IDEX <a@b.com> wrote:\n> old text';
    assert.strictEqual(newText(t), 'Can you supply 200 units?\nThanks');
    assert.strictEqual(newText('Hi\n> quoted\nStill mine'), 'Hi\nStill mine');
  });

  await test('newsletters, no-reply senders and own mail are automatic', () => {
    assert.ok(isAutomated(mail('news@shop.com', { 'list-unsubscribe': '<x>' }), 'me@gmail.com'));
    assert.ok(isAutomated(mail('no-reply@bank.com'), 'me@gmail.com'));
    assert.ok(isAutomated(mail('me@gmail.com'), 'me@gmail.com'));
    assert.ok(isAutomated(mail('a@b.com', { 'auto-submitted': 'auto-replied' }), 'me@gmail.com'));
    assert.ok(!isAutomated(mail('salon@ayu.my'), 'me@gmail.com'));
  });

  await test('the sender only runs send_reply and send_email_post', () => {
    assert.deepStrictEqual(gmail.actions, ['send_reply', 'send_email_post']);
  });

  await test('an email post goes to each customer on their own, with a STOP line', async () => {
    process.env.GMAIL_USER = 'shop@gmail.com';
    process.env.GMAIL_APP_PASSWORD = 'x';
    const sent = [];
    const transportFactory = () => ({ sendMail: async (m) => { sent.push(m); return {}; }, close() {} });
    const out = await gmail.run({ action: 'send_email_post', payload: { to: ['a@b.com', 'A@b.com', 'c@d.com'], subject: 'Raya hours', text: 'We open at 10.' } }, { transportFactory });
    assert.strictEqual(sent.length, 2);
    assert.ok(sent.every((m) => typeof m.to === 'string' && !m.bcc && !m.cc));
    assert.ok(/Reply STOP/.test(sent[0].text));
    assert.ok(/2 of 2/.test(out));
  });

  await test('an email post with a gap, no subject or too many people is refused', async () => {
    const transportFactory = () => { throw new Error('must not connect'); };
    await assert.rejects(gmail.run({ action: 'send_email_post', payload: { to: ['a@b.com'], subject: 'Hi', text: 'Price [NEED: price]' } }, { transportFactory }), /gap/);
    await assert.rejects(gmail.run({ action: 'send_email_post', payload: { to: ['a@b.com'], subject: ' ', text: 'Hi' } }, { transportFactory }), /subject/);
    const many = Array.from({ length: 301 }, (_, i) => `p${i}@x.com`);
    await assert.rejects(gmail.run({ action: 'send_email_post', payload: { to: many, subject: 'Hi', text: 'Hi' } }, { transportFactory }), /at most 300/);
  });

  await test('no line to Gmail stops after the first try and says why (Railway blocks SMTP, 23 Dec 2026)', async () => {
    let tries = 0;
    const transportFactory = () => ({ sendMail: async () => { tries += 1; throw Object.assign(new Error('Connection timeout'), { code: 'ETIMEDOUT' }); }, close() {} });
    const was = process.env.ONLINE;
    process.env.ONLINE = '1';
    try {
      await assert.rejects(gmail.run({ action: 'send_email_post', payload: { to: ['a@b.com', 'c@d.com', 'e@f.com'], subject: 'Hi', text: 'Hello' } }, { transportFactory }), /Pro plan/);
    } finally { if (was === undefined) delete process.env.ONLINE; else process.env.ONLINE = was; }
    assert.strictEqual(tries, 1);
    assert.ok(/Check the internet/.test(gmail.plainSendError(Object.assign(new Error('x'), { code: 'ECONNREFUSED' }), {}).message));
    const wrongPassword = Object.assign(new Error('Invalid login'), { code: 'EAUTH', responseCode: 535 });
    assert.strictEqual(gmail.plainSendError(wrongPassword), wrongPassword);
  });

  await test('a bad address, an empty reply or a [NEED] gap is refused before sending', async () => {
    await assert.rejects(gmail.run({ action: 'send_reply', payload: { to: 'not-an-address', text: 'hi' } }), /valid address/);
    await assert.rejects(gmail.run({ action: 'send_reply', payload: { to: 'a@b.com', text: '  ' } }), /missing/);
    await assert.rejects(gmail.run({ action: 'send_reply', payload: { to: 'a@b.com', text: 'Price is [NEED: price]' } }), /gap/);
    await assert.rejects(gmail.run({ action: 'delete_all', payload: {} }), /can't run/);
  });

  // Email posts with a time (email-posts.js), in a throwaway folder.
  const fs = require('fs');
  const os = require('os');
  const path = require('path');
  const { createActions } = require('../actions');
  const { createEmailPosts } = require('../email-posts');
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'mos-email-'));
  const acts = createActions(root);
  let clock = Date.parse('2026-12-11T01:00:00Z');
  let paused = false;
  let allowed = ['a@b.com', 'c@d.com'];
  const went = [];
  const posts = createEmailPosts({ actions: acts, now: () => clock, paused: () => paused, allowed: () => allowed, run: async (a) => { went.push(a.payload.to); return `Email sent to ${a.payload.to.length}.`; } });
  const at = '2026-12-11T03:00:00.000Z';
  const plan = async (scheduledAt) => {
    const a = acts.propose({ business: 'x', connector: 'gmail', action: 'send_email_post', preview: 'p', payload: { to: ['a@b.com', 'c@d.com'], subject: 's', text: 't', ...(scheduledAt ? { scheduledAt } : {}) } });
    return (await acts.decide(a.id, 'approve', posts.approved, 'owner')).action;
  };

  await test('an email post with a time waits, and goes out once when it is due', async () => {
    const a = await plan(at);
    assert.strictEqual(a.status, 'scheduled');
    await posts.tick();
    assert.strictEqual(went.length, 0);
    clock = Date.parse(at) + 1000;
    paused = true; await posts.tick(); assert.strictEqual(went.length, 0);
    paused = false; await posts.tick(); await posts.tick();
    assert.deepStrictEqual(went, [['a@b.com', 'c@d.com']]);
    assert.strictEqual(acts.read(a.id).status, 'published');
  });

  await test('an email post without a time goes out on approval', async () => {
    went.length = 0;
    assert.strictEqual((await plan()).status, 'done');
    assert.strictEqual(went.length, 1);
  });

  await test('Send now: someone who said STOP after it was prepared is left out', async () => {
    went.length = 0;
    const make = () => acts.propose({ business: 'x', connector: 'gmail', action: 'send_email_post', preview: 'p', payload: { to: ['a@b.com', 'c@d.com'], subject: 's', text: 't' } });
    const a = make();
    allowed = ['c@d.com'];
    assert.strictEqual((await acts.decide(a.id, 'approve', posts.approved, 'owner')).action.status, 'done');
    assert.deepStrictEqual(went, [['c@d.com']]);
    const b = make();
    allowed = [];
    assert.strictEqual((await acts.decide(b.id, 'approve', posts.approved, 'owner')).action.status, 'failed');
    assert.strictEqual(went.length, 1);
    allowed = ['a@b.com', 'c@d.com'];
  });

  await test('someone who said STOP after the approval is left out', async () => {
    went.length = 0;
    clock = Date.parse('2026-12-11T01:00:00Z');
    const a = await plan(at);
    allowed = ['c@d.com'];
    clock = Date.parse(at) + 1000;
    await posts.tick();
    assert.deepStrictEqual(went, [['c@d.com']]);
    assert.strictEqual(acts.read(a.id).status, 'published');
  });

  await test('a late email post is not sent; it can be moved or cancelled', async () => {
    went.length = 0;
    clock = Date.parse('2026-12-11T01:00:00Z');
    const a = await plan(at);
    clock = Date.parse(at) + 7 * 3600 * 1000;
    await posts.tick();
    assert.strictEqual(went.length, 0);
    assert.strictEqual(acts.read(a.id).status, 'failed');
    assert.ok(posts.reschedule(acts.read(a.id), '2026-12-11T01:00:00Z', 'owner').error);
    assert.strictEqual(posts.reschedule(acts.read(a.id), '2026-12-12T01:00:00Z', 'owner').action.status, 'scheduled');
    assert.strictEqual(posts.cancel(acts.read(a.id), 'owner').action.status, 'cancelled');
    fs.rmSync(root, { recursive: true, force: true });
  });

  console.log(`\n${passed} passed`);
})();
