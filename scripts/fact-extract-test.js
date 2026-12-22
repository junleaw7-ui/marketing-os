// Facts to keep from the owner's brief (fact-extract.js): the fixed rules
// drop offers, prices, promises, numbers and words not in the brief and
// facts already known; nothing reaches the library without a person's Keep;
// a brief is read once; the small model is Haiku, after the draft.
// Run: npm run test:fact-extract
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { buildAsk, readFacts, createFactSuggestions, MAX_FACTS } = require('../fact-extract');
const { createLibrary } = require('../library');

let passed = 0;
const tests = [];
const test = (name, fn) => tests.push([name, fn]);

const BRIEF = 'WhatsApp invite to our hair care workshop. It runs every first Saturday of the month at 3pm in our Ipoh shop. Customers can park free in the back lane after 6pm. This month only: 20% off all serums, RM39 masks.';

test('a lasting fact in the owner\'s words is kept', () => {
  const out = readFacts(JSON.stringify(['The hair care workshop runs every first Saturday of the month at 3pm in our Ipoh shop.', 'Customers can park free in the back lane after 6pm.']), { brief: BRIEF });
  assert.strictEqual(out.length, 2);
});

test('offers, prices and promises are dropped (past offers must not become standing facts)', () => {
  const out = readFacts(JSON.stringify(['20% off all serums this month.', 'Masks are RM39.', 'Our serum cures hair fall, guaranteed.', 'Diskaun 20% untuk semua serum.', '洗发水买一送一。']), { brief: `${BRIEF} Diskaun 20% untuk semua serum. 洗发水买一送一。 cures hair fall guaranteed` });
  assert.deepStrictEqual(out, []);
});

test('a number not in the brief, or words that are not the brief\'s, are dropped', () => {
  const out = readFacts(JSON.stringify(['The workshop runs every first Saturday at 4pm.', 'We have served Ipoh families for twenty wonderful years with love.']), { brief: BRIEF });
  assert.deepStrictEqual(out, []);
});

test('Malay and Chinese facts are kept in their own words', () => {
  const ms = 'Jemputan WhatsApp. Bengkel jagaan rambut di kedai diadakan setiap Sabtu pertama bulan, pukul 3 petang.';
  assert.strictEqual(readFacts('["Bengkel jagaan rambut diadakan setiap Sabtu pertama bulan, pukul 3 petang."]', { brief: ms }).length, 1);
  const zh = '写一则脸书贴文。华人新年期间，店铺营业到年初二，年初三休息。';
  assert.strictEqual(readFacts('["华人新年期间，店铺营业到年初二，年初三休息。"]', { brief: zh }).length, 1);
});

test('a fact already in the library, a repeat, junk and more than the limit are left out', () => {
  const known = ['Customers can park free in the back lane after 6pm.'];
  assert.deepStrictEqual(readFacts('["Customers can park free in the back lane after 6pm."]', { brief: BRIEF, known }), []);
  assert.deepStrictEqual(readFacts('not json at all', { brief: BRIEF }), []);
  const many = Array.from({ length: 6 }, (_, i) => `Customers can park free in the back lane after 6pm ${'.'.repeat(i + 1)}`.replace(/ \.+$/, ['', ' always', ' daily', ' nightly', ' too', ' there'][i] + '.'));
  assert.ok(readFacts(JSON.stringify(many), { brief: `${BRIEF} always daily nightly too there` }).length <= MAX_FACTS);
});

test('the ask lists what is known, asks for the brief\'s own language and forbids offers', () => {
  const ask = buildAsk({ brief: BRIEF, known: ['Shop opens 10am to 7pm.'] });
  assert.ok(ask.includes('Shop opens 10am to 7pm.'));
  assert.ok(/own language/.test(ask) && /Do NOT list/.test(ask) && /offers/.test(ask));
  assert.ok(ask.includes(BRIEF));
});

function store() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'facts-'));
  fs.mkdirSync(path.join(dir, 'memory'));
  const library = createLibrary({ root: dir, clientsDir: path.join(dir, 'clients') });
  return { library, facts: createFactSuggestions({ root: dir, clientsDir: path.join(dir, 'clients'), library }) };
}

test('nothing reaches the library until Keep; No drops it; the words can be changed first', async () => {
  const { library, facts } = store();
  const got = await facts.extract('', { brief: BRIEF, taskId: 't1' }, async () => '["Customers can park free in the back lane after 6pm.", "The hair care workshop runs every first Saturday of the month at 3pm."]');
  assert.strictEqual(got.length, 2);
  assert.strictEqual(library.get('').facts.length, 0);
  assert.strictEqual(facts.waiting('', { taskId: 't1' }).length, 2);
  assert.strictEqual(facts.waiting('', { taskId: 'other' }).length, 0);
  assert.deepStrictEqual(facts.decide('', got[0].id, { keep: true, text: 'Free parking in the back lane after 6pm.' }), { ok: true, status: 'kept' });
  assert.deepStrictEqual(library.get('').facts.map((f) => f.text), ['Free parking in the back lane after 6pm.']);
  assert.ok(/^Owner's brief, \d{4}-\d{2}-\d{2}$/.test(library.get('').facts[0].source));
  assert.strictEqual(facts.decide('', got[1].id, { keep: false }).status, 'skipped');
  assert.strictEqual(library.get('').facts.length, 1);
  assert.ok(facts.decide('', got[1].id, { keep: true }).error);
});

test('a brief is read once, and a short one not at all', async () => {
  const { facts } = store();
  let asked = 0;
  const ask = async () => { asked += 1; return '[]'; };
  await facts.extract('', { brief: BRIEF }, ask);
  await facts.extract('', { brief: BRIEF }, ask);
  await facts.extract('', { brief: 'Caption for serum.' }, ask);
  assert.strictEqual(asked, 1);
  assert.strictEqual(facts.wants('', BRIEF), false);
});

test('the server reads the brief after the draft, on Haiku, never in the look-only copy or a shared online demo', () => {
  const src = require('./server-source').serverSource();
  assert.ok(src.includes("appendMemory(memoryPath, skillName, 'success', outputFilename, appsUsed, brief);\n    // Lasting facts"));
  assert.ok(/!PREVIEW && !DEMO && SETTINGS\.factExtraction !== false && FACTS\.wants/.test(src));
  // DEMO: online without POSTING=1. The owner's own online copy keeps facts too (23 Dec 2026).
  assert.ok(src.includes('const DEMO = Boolean(ONLINE && !ONLINE.posting);'));
  assert.ok(src.includes("askClaude(p, 'fact-extract', factBusiness)"));
  assert.ok(src.includes("app.get('/library/suggested'") && src.includes("app.post('/library/suggested/:id'"));
  const s = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'settings.json'), 'utf8'));
  assert.strictEqual(s.taskModels['fact-extract'], 'claude-haiku-5-5');
});

(async () => {
  for (const [name, fn] of tests) {
    try { await fn(); passed += 1; console.log(`ok   ${name}`); } catch (err) { console.log(`FAIL ${name}\n     ${err.message}`); process.exitCode = 1; }
  }
  console.log(`\n${passed} passed`);
})();
