// Tests for the customer list (customers.js). Run: node scripts/customers-test.js
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const C = require('../customers');

const tests = [];
const test = (name, fn) => tests.push([name, fn]);
const fresh = () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cust-'));
  fs.mkdirSync(path.join(dir, 'memory'));
  return C.createCustomers({ root: dir, clientsDir: dir });
};

test('Malaysian numbers, emails and yes/no in one form', () => {
  assert.strictEqual(C.normalisePhone('012-345 6789'), '60123456789');
  assert.strictEqual(C.normalisePhone('+60 12 345 6789'), '60123456789');
  assert.strictEqual(C.normalisePhone('123456789'), '60123456789');
  assert.strictEqual(C.normalisePhone('abc'), '');
  assert.strictEqual(C.normaliseEmail(' Ayu@Salon.MY '), 'ayu@salon.my');
  assert.strictEqual(C.normaliseEmail('not an email'), '');
  assert.deepStrictEqual(['Ya', 'yes', '1', 'Setuju', 'no', 'Tidak', ''].map(C.parseAgreed), ['yes', 'yes', 'yes', 'yes', 'no', 'no', 'unknown']);
});

test('import: new, same phone left or updated, no contact skipped', () => {
  const cu = fresh();
  let r = cu.importMany('', [
    { name: 'Salon Ayu', phone: '012-345 6789', tags: 'salon, ipoh', agreed: 'yes' },
    { name: 'No contact' },
    { name: 'Mei', email: 'mei@example.my', agreed: '' },
  ]);
  assert.deepStrictEqual(r, { added: 2, updated: 0, unchanged: 0, skipped: 1, full: 0 });
  r = cu.importMany('', [{ name: 'Salon Ayu Ipoh', phone: '+60123456789', tags: 'vip' }]);
  assert.strictEqual(r.unchanged, 1);
  assert.strictEqual(cu.list('')[0].name, 'Salon Ayu');
  r = cu.importMany('', [{ name: 'Salon Ayu Ipoh', phone: '+60123456789', tags: 'vip' }], { overwrite: true });
  assert.strictEqual(r.updated, 1);
  const ayu = cu.list('')[0];
  assert.strictEqual(ayu.name, 'Salon Ayu Ipoh');
  assert.deepStrictEqual(ayu.tags, ['salon', 'ipoh', 'vip']);
  assert.strictEqual(ayu.agreed, 'yes', 'a blank agreed column does not undo a yes');
});

test('STOP: do-not-send list, and a later import cannot undo it', () => {
  const cu = fresh();
  cu.importMany('', [{ name: 'Ayu', phone: '0123456789', agreed: 'yes' }]);
  assert.ok(C.isStop('STOP') && C.isStop(' berhenti ') && C.isStop('停止') && !C.isStop('please stop by our shop'));
  assert.strictEqual(cu.stopFrom('', { phone: '60123456789' }), 1);
  cu.importMany('', [{ name: 'Ayu', phone: '0123456789', agreed: 'yes' }], { overwrite: true, allAgreed: true });
  assert.ok(cu.list('')[0].stopped);
  assert.strictEqual(cu.broadcastLists('').count, 0);
  cu.update('', '60123456789', { stopped: false });
  assert.strictEqual(cu.broadcastLists('').count, 1);
});

test('broadcast lists: only agreed, not stopped, with a phone; 256 a list; by group', () => {
  const cu = fresh();
  const many = Array.from({ length: 300 }, (_, i) => ({ name: `C${i}`, phone: `01${String(20000000 + i)}`, tags: i % 2 ? 'salon' : 'retail', agreed: i < 290 ? 'yes' : '' }));
  many.push({ name: 'Email only', email: 'e@x.my', agreed: 'yes' });
  cu.importMany('', many);
  const all = cu.broadcastLists('');
  assert.strictEqual(all.count, 290);
  assert.deepStrictEqual(all.lists.map((l) => l.length), [256, 34]);
  assert.strictEqual(all.left.notAgreed, 10);
  const salon = cu.broadcastLists('', { tag: 'salon' });
  assert.strictEqual(salon.count, 145);
  assert.strictEqual(cu.broadcastLists('', { channel: 'email' }).count, 1);
  const s = cu.summary('');
  assert.strictEqual(s.total, 301);
  assert.strictEqual(s.agreed, 291);
});

test('contacts file: one vCard per person, names escaped', () => {
  const vcf = C.toVcf([{ name: 'Salon, Ayu', phone: '60123456789', email: '' }], 'IDEX list 1');
  assert.ok(vcf.includes('FN:Salon\\, Ayu') && vcf.includes('TEL;TYPE=CELL:+60123456789') && vcf.includes('NOTE:IDEX list 1'));
  assert.strictEqual((vcf.match(/BEGIN:VCARD/g) || []).length, 1);
});

// Inbox messages as inbox.js keeps them.
const msg = (o) => ({ id: o.id || Math.random().toString(16).slice(2, 14), source: 'paste', channel: '', from: '', replyTo: '', text: 'Hi', status: 'new', receivedAt: '2026-12-01T03:00:00.000Z', ...o });

test('from the Inbox: who sent it, by number, email or a name on one app', () => {
  assert.deepStrictEqual(C.personOf(msg({ source: 'whatsapp', channel: 'WhatsApp', from: 'Aisyah', replyTo: '60123456789' })), { name: 'Aisyah', phone: '60123456789', email: '', handle: '', app: 'whatsapp' });
  assert.deepStrictEqual(C.personOf(msg({ source: 'gmail', channel: 'Email', from: 'Lim Mei <mei@x.com>', replyTo: 'mei@x.com' })), { name: 'Lim Mei', phone: '', email: 'mei@x.com', handle: '', app: 'email' });
  assert.strictEqual(C.personOf(msg({ from: 'Kak Ros', channel: 'Instagram DM' })).handle, 'instagram:kak ros');
  assert.strictEqual(C.personOf(msg({ from: 'Ah Kow 012-345 6789', channel: 'Phone call' })).phone, '60123456789');
  assert.strictEqual(C.personOf(msg({ from: '', channel: 'Other' })), null);
});

test('from the Inbox: a new sender is added as New, a reply moves them to Talking, nothing else moves by itself', () => {
  const cu = fresh();
  cu.importMany('', [{ name: 'Salon Ayu', phone: '0123456789', agreed: 'yes' }]);
  const inbox = [
    msg({ id: 'a1', source: 'whatsapp', channel: 'WhatsApp', from: 'Ayu', replyTo: '60123456789' }),
    msg({ id: 'b1', from: 'Kak Ros', channel: 'Instagram DM', receivedAt: '2026-12-02T03:00:00.000Z' }),
    msg({ id: 'b2', from: 'Kak Ros', channel: 'Instagram DM', receivedAt: '2026-12-03T03:00:00.000Z', status: 'replied', repliedAt: '2026-12-03T05:00:00.000Z' }),
  ];
  assert.ok(cu.syncFromInbox('', inbox).changed > 0);
  let all = cu.list('');
  assert.strictEqual(all.length, 2, 'the imported customer is matched, not added again');
  const ayu = all.find((c) => c.phone === '60123456789');
  assert.deepStrictEqual([ayu.name, ayu.found, ayu.stage, ayu.agreed, ayu.apps], ['Salon Ayu', 'whatsapp', 'new', 'yes', ['whatsapp']]);
  const ros = all.find((c) => c.handle === 'instagram:kak ros');
  assert.deepStrictEqual([ros.name, ros.found, ros.stage, ros.auto, ros.agreed], ['Kak Ros', 'instagram', 'talking', true, 'unknown']);
  assert.strictEqual(C.canGet(ros), false, 'a name only never gets a broadcast');
  // Bought by a person stays Bought, whatever comes in later.
  cu.update('', 'instagram:kak ros', { stage: 'bought' });
  assert.strictEqual(cu.syncFromInbox('', inbox).changed, 0, 'nothing new: nothing written');
  assert.strictEqual(cu.list('').find((c) => c.handle).stage, 'bought');
  // The Inbox's stage picker finds them by their name too.
  assert.strictEqual(cu.keyFor('', inbox[1]), 'instagram:kak ros');
});

test('the list as shown: messages, topics, Lost after 30 days with no reply, Same person?', () => {
  const cu = fresh();
  const inbox = [
    msg({ id: 'm1', source: 'whatsapp', channel: 'WhatsApp', from: 'Mei', replyTo: '60111111111', text: 'Price for 400ml?', status: 'replied', repliedAt: '2026-10-01T05:00:00.000Z', receivedAt: '2026-10-01T03:00:00.000Z' }),
    msg({ id: 'm2', source: 'gmail', channel: 'Email', from: 'Mei <mei@x.com>', replyTo: 'mei@x.com', receivedAt: '2026-12-10T03:00:00.000Z' }),
  ];
  cu.syncFromInbox('', inbox);
  const now = Date.parse('2026-12-13T00:00:00Z');
  let view = cu.detailed('', inbox, { topicOf: (id) => (id === 'm1' ? 'Price' : ''), now });
  const wa = view.find((c) => c.phone);
  assert.deepStrictEqual([wa.stage, wa.count, wa.topics, wa.lostHint, wa.lastText], ['talking', 1, ['Price'], true, 'Price for 400ml?']);
  const em = view.find((c) => c.email);
  assert.strictEqual(em.lostHint, false, 'a recent message is not quiet');
  assert.strictEqual(em.mergeWith, wa.key, 'same name on two lines is offered as one person');
  // Merging keeps both ways to reach them, and the further stage.
  const out = cu.merge('', wa.key, em.key);
  assert.ok(!out.error, out.error);
  view = cu.detailed('', inbox, { now });
  assert.strictEqual(view.length, 1);
  assert.deepStrictEqual([view[0].phone, view[0].email, view[0].stage, view[0].apps.sort(), view[0].count], ['60111111111', 'mei@x.com', 'talking', ['email', 'whatsapp'], 2]);
  // Different numbers are never merged.
  cu.importMany('', [{ name: 'Ali', phone: '0122222222' }, { name: 'Ali', phone: '0133333333' }]);
  assert.match(cu.merge('', '60122222222', '60133333333').error, /different numbers/);
  assert.strictEqual(cu.detailed('', [], { now }).filter((c) => c.mergeWith).length, 0);
});

(async () => {
  let failed = 0;
  for (const [name, fn] of tests) {
    try { await fn(); console.log(`PASS ${name}`); } catch (err) { failed += 1; console.log(`FAIL ${name}\n  ${err.stack.split('\n').slice(0, 3).join('\n  ')}`); }
  }
  console.log(`\n${tests.length - failed}/${tests.length} passed`);
  process.exit(failed ? 1 : 0);
})();
