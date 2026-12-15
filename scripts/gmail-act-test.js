// Tests for the Inbox's Gmail actions (connectors/gmail/act.js), against a
// stand-in mailbox: nothing reaches Gmail. Run: node scripts/gmail-act-test.js
const assert = require('assert');
const { gmailAct, cleanLabel } = require('../connectors/gmail/act');

const tests = [];
const test = (name, fn) => tests.push([name, fn]);

// A stand-in for ImapFlow that records what was asked.
function fakeClient(found = [41]) {
  const calls = [];
  return {
    calls,
    make: () => ({
      connect: async () => calls.push(['connect']),
      list: async () => [{ path: 'INBOX', specialUse: '\\Inbox' }, { path: '[Gmail]/Semua Mel', specialUse: '\\All' }],
      mailboxOpen: async (box) => calls.push(['open', box]),
      search: async (q) => { calls.push(['search', q.header['message-id']]); return found; },
      messageFlagsAdd: async (r, f, o) => calls.push(['add', r, f, Boolean(o.useLabels)]),
      messageFlagsRemove: async (r, f, o) => calls.push(['remove', r, f, Boolean(o.useLabels)]),
      logout: async () => calls.push(['logout']),
    }),
  };
}
const base = { user: 'shop@gmail.com', pass: 'abcd', messageId: '<m1@mail.gmail.com>' };

test('star, read, archive and labels change the right flags, then sign out', async () => {
  for (const [action, expect] of [
    ['star', ['add', '41', ['\\Flagged'], false]],
    ['unread', ['remove', '41', ['\\Seen'], false]],
    ['archive', ['remove', '41', ['\\Inbox'], true]],
    ['inbox', ['add', '41', ['\\Inbox'], true]],
  ]) {
    const f = fakeClient();
    const out = await gmailAct({ ...base, action, makeClient: f.make });
    assert.ok(out.ok);
    assert.deepStrictEqual(f.calls[1], ['open', '[Gmail]/Semua Mel'], 'All Mail found by its use, in any language');
    assert.deepStrictEqual(f.calls[2], ['search', base.messageId]);
    assert.deepStrictEqual(f.calls[3], expect, action);
    assert.deepStrictEqual(f.calls[f.calls.length - 1], ['logout']);
  }
  const f = fakeClient();
  await gmailAct({ ...base, action: 'label', label: 'Orders <script>', makeClient: f.make });
  assert.deepStrictEqual(f.calls[3], ['add', '41', ['Orders script'], true]);
});

test('refused: not set up, unknown action, no label, email gone, and still signs out', async () => {
  await assert.rejects(gmailAct({ ...base, user: '', action: 'star' }), /not set up/);
  await assert.rejects(gmailAct({ ...base, action: 'delete', makeClient: fakeClient().make }), /Unknown/);
  await assert.rejects(gmailAct({ ...base, action: 'label', label: '  ', makeClient: fakeClient().make }), /label/);
  await assert.rejects(gmailAct({ ...base, messageId: 'uid:4', action: 'star', makeClient: fakeClient().make }), /cannot be found/);
  const f = fakeClient([]);
  await assert.rejects(gmailAct({ ...base, action: 'star', makeClient: f.make }), /cannot be found/);
  assert.deepStrictEqual(f.calls[f.calls.length - 1], ['logout']);
  assert.strictEqual(cleanLabel('  Repeat   buyers '), 'Repeat buyers');
});

(async () => {
  let failed = 0;
  for (const [name, fn] of tests) {
    try { await fn(); console.log(`PASS ${name}`); } catch (err) { failed += 1; console.log(`FAIL ${name}\n  ${err.stack.split('\n').slice(0, 3).join('\n  ')}`); }
  }
  console.log(`\n${tests.length - failed}/${tests.length} passed`);
  process.exit(failed ? 1 : 0);
})();
