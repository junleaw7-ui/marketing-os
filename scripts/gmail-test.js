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

  await test('the sender only runs send_reply', () => {
    assert.deepStrictEqual(gmail.actions, ['send_reply']);
  });

  await test('a bad address, an empty reply or a [NEED] gap is refused before sending', async () => {
    await assert.rejects(gmail.run({ action: 'send_reply', payload: { to: 'not-an-address', text: 'hi' } }), /valid address/);
    await assert.rejects(gmail.run({ action: 'send_reply', payload: { to: 'a@b.com', text: '  ' } }), /missing/);
    await assert.rejects(gmail.run({ action: 'send_reply', payload: { to: 'a@b.com', text: 'Price is [NEED: price]' } }), /gap/);
    await assert.rejects(gmail.run({ action: 'delete_all', payload: {} }), /can't run/);
  });

  console.log(`\n${passed} passed`);
})();
