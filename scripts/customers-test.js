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
  const now = Date.parse('2026-10-20T00:00:00Z');
  cu.syncFromInbox('', inbox, { now });
  let view = cu.detailed('', inbox, { topicOf: (id) => (id === 'm1' ? 'Price' : ''), now });
  const wa = view.find((c) => c.phone);
  assert.deepStrictEqual([wa.stage, wa.count, wa.topics, wa.lostHint, wa.lastText], ['talking', 1, ['Price'], false, 'Price for 400ml?']);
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

test('status by itself: paid in a chat, Lost after 30 days, a person\'s pick is kept', () => {
  const cu = fresh();
  const wa = (id, text, at, extra = {}) => msg({ id, source: 'whatsapp', channel: 'WhatsApp', from: 'Aisyah', replyTo: '60123456789', text, receivedAt: at, ...extra });
  let inbox = [wa('p1', 'Hi, do you have the scalp serum?', '2026-11-01T03:00:00.000Z', { status: 'replied', repliedAt: '2026-11-01T04:00:00.000Z' })];
  cu.syncFromInbox('', inbox, { now: Date.parse('2026-11-02T00:00:00Z') });
  assert.strictEqual(cu.list('')[0].stage, 'talking');
  assert.strictEqual(cu.list('')[0].stageBy, 'reply');
  inbox = [...inbox, wa('p2', 'Ok I have paid, receipt attached', '2026-11-03T03:00:00.000Z')];
  cu.syncFromInbox('', inbox, { now: Date.parse('2026-11-04T00:00:00Z') });
  let c = cu.list('')[0];
  assert.deepStrictEqual([c.stage, c.stageBy], ['bought', 'chat']);
  assert.match(c.stageWhy, /paid/);
  // The person puts it back: the same old message does not move it again.
  cu.update('', '60123456789', { stage: 'talking' });
  cu.syncFromInbox('', inbox, { now: Date.parse('2026-11-05T00:00:00Z') });
  c = cu.list('')[0];
  assert.deepStrictEqual([c.stage, c.stageBy], ['talking', 'person']);
  // 30 quiet days after that: Lost by itself.
  cu.syncFromInbox('', inbox, { now: Date.now() + 40 * 86400000 });
  c = cu.list('')[0];
  assert.deepStrictEqual([c.stage, c.stageBy], ['lost', 'quiet']);
  // Malay and Chinese too.
  for (const t of ['Saya dah bayar ya', '已付款了']) assert.ok(C.PAID_RE.test(t), t);
  for (const t of ['How do I pay?', 'Is the price paid in RM?']) assert.ok(!C.PAID_RE.test(t), t);
});

test('status by itself: Bought from a sales sheet by phone or email; a name alone is only suggested', () => {
  const cu = fresh();
  cu.importMany('', [{ name: 'Salon Ayu', phone: '0123456789' }, { name: 'Mei Ling', email: 'mei@x.com' }, { name: 'Kak Ros', phone: '0199999999' }]);
  cu.syncFromSales('', [
    { who: '012-345 6789', day: '2026-12-01', sheet: 'Shopee orders' },
    { who: 'MEI@x.com', day: '2026-12-02', sheet: 'Shopee orders' },
    { who: 'Kak Ros', day: '2026-12-03', sheet: 'Shopee orders' },
    { who: 'Nobody Here', day: '2026-12-03', sheet: 'Shopee orders' },
  ]);
  const by = (n) => cu.list('').find((c) => c.name === n);
  assert.deepStrictEqual([by('Salon Ayu').stage, by('Salon Ayu').stageBy], ['bought', 'sales']);
  assert.strictEqual(by('Mei Ling').stage, 'bought');
  assert.strictEqual(by('Kak Ros').stage, '', 'a name only never sets Bought');
  assert.match(by('Kak Ros').boughtHint, /Kak Ros/);
  // A later order: Bought again. The same rows again change nothing.
  cu.syncFromSales('', [{ who: '0123456789', day: '2026-12-09', sheet: 'Shopee orders' }]);
  assert.strictEqual(by('Salon Ayu').stage, 'repeat');
  assert.strictEqual(cu.syncFromSales('', [{ who: '0123456789', day: '2026-12-09' }]).changed, 0);
  // Picking a status by hand clears the suggestion.
  cu.update('', '60199999999', { stage: 'talking' });
  assert.strictEqual(by('Kak Ros').boughtHint, '');
});

// Purchases (19 Dec 2026): one order is one purchase, the real total, chat
// purchases, purchases added by hand, money, due to buy again, shop names.
const NOW = Date.parse('2026-12-19T04:00:00Z');
test('purchases: lines of one order count once (amounts added up); no order number = one a day', () => {
  const c = { phone: '60123456789', email: '', handle: '', buys: [] };
  const b = C.purchasesOf(c, { now: NOW, sales: [
    { who: '0123456789', day: '2026-12-01', sheet: 'Website', order: 'AP1', amount: 48 },
    { who: '0123456789', day: '2026-12-01', sheet: 'Website', order: 'AP1', amount: 90 },
    { who: '0123456789', day: '2026-12-01', sheet: 'Website', order: 'AP2', amount: 10 },
    { who: '0123456789', day: '2026-12-05', sheet: 'Cash book' },
    { who: '0123456789', day: '2026-12-05', sheet: 'Cash book' },
    { who: '0199999999', day: '2026-12-05', sheet: 'Cash book', amount: 999 },
  ] });
  assert.strictEqual(b.count, 3, 'AP1 + AP2 + one for 5 Dec');
  assert.strictEqual(b.total, 148);
  assert.strictEqual(b.priced, 2);
  assert.strictEqual(b.last, '2026-12-05');
  assert.strictEqual(b.list.find((p) => p.order === 'AP1').amount, 138);
});

test('purchases: the real total, the list keeps the newest 20 and says how many more', () => {
  const c = { phone: '60123456789', email: '', handle: '', buys: [] };
  const sales = Array.from({ length: 26 }, (_, i) => ({ who: '0123456789', day: `2026-11-${String(i + 1).padStart(2, '0')}`, sheet: 'Shop' }));
  const b = C.purchasesOf(c, { sales, now: NOW });
  assert.strictEqual(b.count, 26);
  assert.strictEqual(b.list.length, 20);
  assert.strictEqual(b.more, 6);
  assert.strictEqual(b.list[0].day, '2026-11-26');
  assert.strictEqual(b.total, null, 'no amount anywhere: no money shown, never 0');
});

test('purchases: a "paid" message counts from chat, unless a sheet order is within 2 days', () => {
  const c = { phone: '60123456789', email: '', handle: '', buys: [] };
  const msg = (text, at) => ({ id: at, source: 'whatsapp', from: 'Ayu', replyTo: '60123456789', text, receivedAt: at });
  const b = C.purchasesOf(c, { now: NOW,
    sales: [{ who: '0123456789', day: '2026-12-10', sheet: 'Shop' }],
    messages: [msg('dah bayar ya', '2026-12-09T03:00:00Z'), msg('paid already, thanks', '2026-11-20T03:00:00Z'), msg('I have paid', '2026-11-21T03:00:00Z'), msg('how much?', '2026-11-01T03:00:00Z'), { ...msg('paid already', '2026-11-25T03:00:00Z'), source: 'comment' }],
  });
  assert.deepStrictEqual(b.list.map((p) => [p.day, p.from]), [['2026-12-10', 'sheet'], ['2026-11-20', 'chat']], 'the 9 Dec chat is the sheet order; 20 and 21 Nov are one; a comment does not count');
});

test('purchases added by hand: count, money, stage, taken away again', () => {
  const cu = fresh();
  cu.importMany('', [{ name: 'Salon Ayu', phone: '0123456789' }]);
  assert.match(cu.addPurchase('', '60123456789', { day: 'soon' }, { now: NOW }).error, /day/);
  assert.match(cu.addPurchase('', '60123456789', { day: '2026-12-25' }, { now: NOW }).error, /not come/);
  assert.match(cu.addPurchase('', '60123456789', { day: '2026-12-01', amount: 'lots' }, { now: NOW }).error, /number/);
  const one = cu.addPurchase('', '60123456789', { day: '2026-12-01', amount: 'RM 1,045.50', note: 'paid cash', by: 'Jun' }, { now: NOW });
  assert.deepStrictEqual([one.contact.stage, one.contact.stageBy, one.purchase.amount], ['bought', 'person', 1045.5]);
  assert.strictEqual(cu.addPurchase('', '60123456789', { day: '2026-12-10' }, { now: NOW }).contact.stage, 'repeat');
  const [c] = cu.detailed('', [], { now: NOW });
  assert.deepStrictEqual([c.bought.count, c.bought.total, c.bought.priced], [2, 1045.5, 1]);
  assert.strictEqual(c.purchases[1].from, 'person');
  assert.ok(cu.removePurchase('', '60123456789', one.purchase.id).contact);
  assert.strictEqual(cu.list('')[0].buys.length, 1);
  assert.match(cu.removePurchase('', '60123456789', 'nothing1').error, /not here/);
});

test('due to buy again: usual gap from 2+ purchases, due at 1.5 times it; not stopped, not short gaps', () => {
  const cu = fresh();
  cu.importMany('', [{ name: 'Ali', phone: '0111111111' }, { name: 'Mei', phone: '0122222222' }, { name: 'Ros', phone: '0133333333' }, { name: 'Tan', phone: '0144444444' }]);
  const sales = [
    // Ali: every 30 days, last 45 days ago -> due.
    { who: '0111111111', day: '2026-09-05' }, { who: '0111111111', day: '2026-10-05' }, { who: '0111111111', day: '2026-11-04' },
    // Mei: every 30 days, last 20 days ago -> not yet.
    { who: '0122222222', day: '2026-10-30' }, { who: '0122222222', day: '2026-11-29' },
    // Ros: once only -> no usual gap.
    { who: '0133333333', day: '2026-06-01' },
    // Tan: two days apart -> gap under 7 days, never due.
    { who: '0144444444', day: '2026-09-01' }, { who: '0144444444', day: '2026-09-03' },
  ].map((r) => ({ ...r, sheet: 'Shop' }));
  const due = cu.dueAgain('', { sales, now: NOW });
  assert.deepStrictEqual(due.map((d) => [d.name, d.usual, d.sinceLast]), [['Ali', 30, 45]]);
  cu.update('', '60111111111', { stopped: true });
  assert.strictEqual(cu.dueAgain('', { sales, now: NOW }).length, 0, 'not to someone who said STOP');
});

test('two purchases counted moves Bought to Bought again; a person\'s pick stays', () => {
  const cu = fresh();
  cu.importMany('', [{ name: 'Ahmad', phone: '0139982034' }, { name: 'Priya', phone: '0128401176' }]);
  const sales = [{ who: '0139982034', day: '2026-11-20', sheet: 'Shop' }, { who: '0128401176', day: '2026-11-20', sheet: 'Shop' }];
  const msg = (to, at) => ({ id: to + at, source: 'whatsapp', from: '', replyTo: to, text: 'already transferred', receivedAt: at });
  const messages = [msg('60139982034', '2026-12-14T02:00:00Z'), msg('60128401176', '2026-12-05T02:00:00Z')];
  cu.syncFromInbox('', messages, { now: NOW });
  cu.update('', '60128401176', { stage: 'bought' });
  assert.strictEqual(cu.syncCounts('', { sales, messages, now: NOW }).changed, 1);
  const by = (n) => cu.list('').find((c) => c.name === n);
  assert.deepStrictEqual([by('Ahmad').stage, by('Ahmad').stageWhy], ['repeat', '2 purchases counted, last on 2026-12-14']);
  assert.strictEqual(by('Priya').stage, 'bought', 'picked by a person');
  assert.strictEqual(cu.syncCounts('', { sales, messages, now: NOW }).changed, 0);
});

test('every purchase as one list for Insights, past the 20 shown', () => {
  const cu = fresh();
  cu.importMany('', [{ name: 'Ayu', phone: '0123456789' }, { name: 'Ros', phone: '0133333333' }]);
  const sales = Array.from({ length: 25 }, (_, i) => ({ who: '0123456789', day: `2026-11-${String(i + 1).padStart(2, '0')}`, sheet: 'Shop' }));
  const all = cu.allPurchases('', { sales, now: NOW });
  assert.strictEqual(all.length, 25);
  assert.deepStrictEqual([...new Set(all.map((p) => p.key))], ['60123456789']);
});

test('Shopee and Lazada sheets: a buyer name matches that app\'s customer, never another app\'s', () => {
  const cu = fresh();
  cu.importMany('', [{ name: 'mei_hair', handle: 'shopee:mei_hair' }, { name: 'mei_hair', handle: 'instagram:mei_hair' }]);
  cu.syncFromSales('', [{ who: 'Mei_Hair', day: '2026-12-01', sheet: 'Shopee orders', app: 'shopee', order: '2412A', amount: 59 }]);
  const shop = cu.list('').find((c) => c.handle === 'shopee:mei_hair');
  const ig = cu.list('').find((c) => c.handle === 'instagram:mei_hair');
  assert.deepStrictEqual([shop.stage, shop.stageBy], ['bought', 'sales']);
  assert.strictEqual(ig.stage, '');
  const rows = [{ who: 'Mei_Hair', day: '2026-12-01', sheet: 'Shopee orders', app: 'shopee', order: '2412A', amount: 59 }];
  const shown = cu.detailed('', [], { sales: rows, now: NOW });
  assert.deepStrictEqual(shown.map((c) => c.bought.count), [1, 0]);
  // A sheet not marked as from an app: a name is still only a suggestion.
  assert.strictEqual(C.rowBuyer({ who: 'Mei_Hair' }).handle, '');
});

(async () => {
  let failed = 0;
  for (const [name, fn] of tests) {
    try { await fn(); console.log(`PASS ${name}`); } catch (err) { failed += 1; console.log(`FAIL ${name}\n  ${err.stack.split('\n').slice(0, 3).join('\n  ')}`); }
  }
  console.log(`\n${tests.length - failed}/${tests.length} passed`);
  process.exit(failed ? 1 : 0);
})();
