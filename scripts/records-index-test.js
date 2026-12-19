// The customers and messages index (records-index.js, local-index.js).
// Works in a new folder with made-up customers and messages; the real
// customers.js and inbox.js read and write them, as the server does.
//
// Run: npm run test:records-index
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createCustomers } = require('../customers');
const { createInbox } = require('../inbox');
const { createRecordsIndex } = require('../records-index');
const LOCAL_INDEX = require('../local-index');

let passed = 0;
const ok = (name, fn) => { fn(); passed += 1; console.log(`ok   ${name}`); };

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'records-index-'));
const clientsDir = path.join(root, 'clients');
fs.mkdirSync(path.join(root, 'memory'), { recursive: true });
const customers = createCustomers({ root, clientsDir });
const inbox = createInbox({ root, clientsDir });
const index = createRecordsIndex({ root, clientsDir, customers, inbox });

const CONTACTS = [
  { name: 'Aisyah', phone: '+60123456789', agreed: 'yes' },
  { name: 'Mei Ling', email: 'meiling@example.com', agreed: 'yes' },
  { name: 'Ravi', phone: '+60198765432', agreed: 'unknown' },
];
fs.writeFileSync(path.join(root, 'memory', 'customers.json'), JSON.stringify({ contacts: CONTACTS }));
const MESSAGES = [
  { source: 'whatsapp', from: 'Aisyah', replyTo: '+60123456789', text: 'Rambut saya kering dan gugur, ada syampu sesuai?' },
  { source: 'whatsapp', from: 'Aisyah', replyTo: '+60123456789', text: 'Dah bayar, terima kasih' },
  { source: 'gmail', from: 'Mei Ling <meiling@example.com>', text: '我的头皮很痒，有什么推荐吗？' },
  { source: 'whatsapp', from: 'Ravi', replyTo: '+60198765432', text: 'Is the hair wax strong hold? My scalp gets itchy.' },
  { source: 'paste', channel: 'instagram', from: 'someone new', text: 'Do you ship to Penang?' },
  { source: 'test', from: 'Tester', text: 'scalp test message' },
];
for (const m of MESSAGES) inbox.add('', m);

ok('the index holds as many customers and messages as the files (test messages left out)', () => {
  const c = index.counts('');
  assert.ok(c, 'node:sqlite is there on Node 24');
  assert.strictEqual(c.customers, customers.list('').length);
  assert.strictEqual(c.messages, inbox.list('').length);
  assert.strictEqual(c.messages, 5);
  assert.strictEqual(c.searchable, c.messages);
  assert.strictEqual(c.linked, 4, 'every message from a known customer is linked; the new sender is not');
});

ok('words in English, Malay and Chinese find who wrote them', () => {
  assert.deepStrictEqual(index.search('', 'scalp').keys, ['60198765432']);
  assert.deepStrictEqual(index.search('', 'SYAMPU').keys, ['60123456789'], 'case does not matter');
  assert.deepStrictEqual(index.search('', '头皮很痒').keys, ['meiling@example.com']);
  assert.deepStrictEqual(index.search('', '头皮').keys, ['meiling@example.com'], 'two Chinese letters also work');
  assert.strictEqual(index.search('', 'Penang').messages, 1);
  assert.deepStrictEqual(index.search('', 'Penang').keys, [], 'a sender who is not a customer gives no line');
  assert.deepStrictEqual(index.search('', 'scalp test').keys, [], 'test chat messages stay out');
});

ok('the index gives the same answer as reading the files', () => {
  for (const q of ['scalp', 'syampu', '头皮', 'bayar', 'hair', 'no such words', 'a"b', '%', 'it']) {
    const a = index.search('', q);
    const b = index.searchFiles('', q);
    assert.deepStrictEqual([a.keys, a.messages], [b.keys, b.messages], q);
  }
});

ok('a new message is found at once: a changed file rebuilds the index', () => {
  inbox.add('', { source: 'whatsapp', from: 'Ravi', replyTo: '+60198765432', text: 'Can I pay by DuitNow QR?' });
  assert.deepStrictEqual(index.search('', 'duitnow').keys, ['60198765432']);
  assert.strictEqual(index.counts('').messages, 6);
});

ok('deleting index.db loses nothing: it is made again from the files', () => {
  const before = index.search('', 'kering');
  LOCAL_INDEX.closeAll();
  fs.unlinkSync(path.join(root, 'memory', 'index.db'));
  assert.deepStrictEqual(index.search('', 'kering'), before);
  assert.strictEqual(index.counts('').customers, 3);
});

ok('each business has its own index, and an empty search finds nobody', () => {
  fs.mkdirSync(path.join(clientsDir, 'kedai-baru'), { recursive: true });
  assert.deepStrictEqual(index.search('kedai-baru', 'scalp').keys, []);
  assert.ok(fs.existsSync(path.join(clientsDir, 'kedai-baru', 'index.db')));
  assert.deepStrictEqual(index.search('', '   ').keys, []);
  assert.throws(() => index.search('../x', 'scalp'), /Unknown business/);
});

ok('without node:sqlite the search reads the files instead', () => {
  const plain = createRecordsIndex({ root, clientsDir, customers, inbox, open: () => null });
  const out = plain.search('', 'scalp');
  assert.strictEqual(out.from, 'files');
  assert.deepStrictEqual(out.keys, ['60198765432']);
  assert.strictEqual(plain.counts(''), null);
});

ok('the server serves the search read-only, and index.db stays out of git', () => {
  const server = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
  assert.match(server, /app\.get\('\/customers\/search', mediaRoute\([^\n]*RECORDS\.search[^\n]*\{ write: false \}\)\)/);
  assert.match(fs.readFileSync(path.join(__dirname, '..', '.gitignore'), 'utf8'), /^index\.db$/m);
});

LOCAL_INDEX.closeAll();
fs.rmSync(root, { recursive: true, force: true });
console.log(`\n${passed} passed`);
