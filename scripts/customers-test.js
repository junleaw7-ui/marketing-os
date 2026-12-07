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

(async () => {
  let failed = 0;
  for (const [name, fn] of tests) {
    try { await fn(); console.log(`PASS ${name}`); } catch (err) { failed += 1; console.log(`FAIL ${name}\n  ${err.stack.split('\n').slice(0, 3).join('\n  ')}`); }
  }
  console.log(`\n${tests.length - failed}/${tests.length} passed`);
  process.exit(failed ? 1 : 0);
})();
