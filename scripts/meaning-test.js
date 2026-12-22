// Meaning search for memory (meaning.js, memory.js "hybrid", local-index.js).
// Uses a stand-in model (a few hand-made vectors), so it needs no download
// and no internet. The real model is measured by memory-retrieval-test.js
// --hybrid (offline).
//
// Run: npm run test:meaning
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { selectMemory, meaningText, fuse, RRF_K, parseMemory } = require('../memory');
const { createMeaning, cosine } = require('../meaning');
const LOCAL_INDEX = require('../local-index');

let passed = 0;
const ok = (name, fn) => Promise.resolve().then(fn).then(() => { passed += 1; console.log(`ok   ${name}`); });

// Stand-in model: a word decides the direction, so "late" and "slow" mean
// the same thing, as the real model would say.
const TOPICS = [['late', 'slow', 'delay', 'lambat', '迟'], ['raya', 'festive', 'greeting'], ['price', 'discount']];
function fakeVector(text) {
  const t = String(text).toLowerCase();
  return TOPICS.map((words) => (words.some((w) => t.includes(w)) ? 1 : 0)).concat([0.05]);
}
const fakeLoad = (calls) => async () => async (texts) => { calls.push(texts.length); return texts.map(fakeVector); };

function log(entries) {
  return `# Test — Memory Log\n\n${entries.map(([skill, body], i) => `## 2026-01-${String(1 + (i % 28)).padStart(2, '0')} 10:00 — ${skill}\nRun via dashboard. Status: success.\nBrief: ${body}\nOutput: memory/obsidian-vault/output/x.md\n`).join('\n')}`;
}

(async () => {
  await ok('meaningText keeps the brief and drops the lines every entry shares', () => {
    const t = meaningText('## 2026-01-01 10:00 — caption-writing\nRun via dashboard. Status: success.\nBrief: Raya caption\nOutput: memory/x.md\nApps used: sheets\n');
    assert.strictEqual(t, 'Brief: Raya caption');
  });

  await ok('fuse merges places, not scores: an entry high in both lists wins', () => {
    const out = fuse([[{ i: 1 }, { i: 2 }], [{ i: 2 }, { i: 3 }]]);
    assert.deepStrictEqual(out.map((r) => r.i), [2, 1, 3]);
    assert.ok(Math.abs(out[0].score - (1 / (RRF_K + 2) + 1 / (RRF_K + 1))) < 1e-12);
  });

  // 40 entries: a paraphrased fact at index 5, filler that shares no words.
  const entries = Array.from({ length: 40 }, (_, i) => ['caption-writing', `Behind the scenes photo number ${i}`]);
  entries[5] = ['reply-and-route', 'Customer complained the parcel arrived late'];
  entries[9] = ['caption-writing', 'Hari Raya festive greeting post'];
  const text = log(entries);
  const query = { skillName: 'caption-writing', brief: 'Post saying sorry for slow delivery this week' };
  const meaning = parseMemory(text).entries.map((e) => cosine(fakeVector(query.brief), fakeVector(meaningText(e))));

  await ok('words alone miss a fact said in other words', () => {
    const r = selectMemory(text, query, { mode: 'retrieval', budget: 15, recent: 5 });
    assert.ok(!r.selected.some((s) => s.index === 5));
  });

  await ok('hybrid finds it by meaning, keeps the 5 most recent and the budget of 15', () => {
    const r = selectMemory(text, query, { mode: 'hybrid', budget: 15, recent: 5, meaning });
    assert.ok(r.selected.some((s) => s.index === 5 && s.reason === 'relevant'));
    for (let i = 35; i < 40; i++) assert.ok(r.selected.some((s) => s.index === i));
    assert.strictEqual(r.selected.length, 15);
    assert.ok(r.usedMeaning && /by words and meaning/.test(r.label));
  });

  await ok('hybrid without meaning (model not ready) is exactly word matching', () => {
    const a = selectMemory(text, query, { mode: 'retrieval', budget: 15, recent: 5 });
    const b = selectMemory(text, query, { mode: 'hybrid', budget: 15, recent: 5, meaning: null });
    assert.deepStrictEqual(b.selected, a.selected);
    assert.ok(!b.usedMeaning);
  });

  await ok('meaning scores of the wrong length are ignored', () => {
    const r = selectMemory(text, query, { mode: 'hybrid', budget: 15, recent: 5, meaning: [1, 2, 3] });
    assert.ok(!r.usedMeaning);
  });

  await ok('a word match and a meaning match both get a place', () => {
    const q2 = { skillName: 'caption-writing', brief: 'Raya post, and sorry the parcels were slow' };
    const m2 = parseMemory(text).entries.map((e) => cosine(fakeVector(q2.brief), fakeVector(meaningText(e))));
    const r = selectMemory(text, q2, { mode: 'hybrid', budget: 15, recent: 5, meaning: m2 });
    assert.ok(r.selected.some((s) => s.index === 5) && r.selected.some((s) => s.index === 9));
  });

  // Layered (21 Dec 2026): an owner's correction that neither list ranks
  // high still gets in; then word matches; then meaning.
  const busy = Array.from({ length: 60 }, (_, i) => ['newsletter-and-broadcast', `WhatsApp broadcast to customers about hair mask number ${i}`]);
  busy[3] = ['newsletter-and-broadcast (correction)', 'Original draft (x.md):\nHi there\n\nFounder asked for:\nEnd with Terima kasih\n\nFounder\'s final version:\nHi there, Terima kasih'];
  busy[8] = ['reply-and-route', 'Customer complained the parcel arrived late'];
  const busyText = log(busy);
  const bq = { skillName: 'newsletter-and-broadcast', brief: 'WhatsApp broadcast to customers about new hair mask stock, and sorry for slow delivery' };
  const bm = parseMemory(busyText).entries.map((e) => cosine(fakeVector(bq.brief), fakeVector(meaningText(e))));

  await ok('layered: an owner correction gets a place even when word matches fill the list', () => {
    const r = selectMemory(busyText, bq, { mode: 'layered', budget: 15, recent: 5, meaning: bm });
    assert.ok(r.selected.some((s) => s.index === 3 && s.reason === 'relevant'));
    assert.strictEqual(r.selected.length, 15);
    for (let i = 55; i < 60; i++) assert.ok(r.selected.some((s) => s.index === i));
  });

  await ok('layered: meaning still fills a place after the word matches', () => {
    const r = selectMemory(busyText, bq, { mode: 'layered', budget: 15, recent: 5, meaning: bm });
    assert.ok(r.selected.some((s) => s.index === 8));
  });

  await ok('layered without meaning: corrections first, then words', () => {
    const r = selectMemory(busyText, bq, { mode: 'layered', budget: 15, recent: 5, meaning: null });
    assert.ok(r.selected.some((s) => s.index === 3));
    assert.ok(!r.usedMeaning);
  });

  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mos-meaning-'));
  try {
    await ok('notes are read once: the second call takes their numbers from index.db', async () => {
      const calls = [];
      const m = createMeaning({ load: fakeLoad(calls) });
      const db = LOCAL_INDEX.openIndex(dir);
      const texts = ['parcel arrived late', 'Raya greeting', 'price list'];
      const s1 = await m.scores({ db, texts, query: 'slow delivery' });
      const s2 = await m.scores({ db, texts, query: 'slow delivery' });
      assert.deepStrictEqual(calls, [4]);
      assert.deepStrictEqual(s1.map((x) => x.toFixed(4)), s2.map((x) => x.toFixed(4)));
      assert.ok(s1[0] > s1[1] && s1[0] > s1[2]);
      assert.ok(fs.existsSync(path.join(dir, LOCAL_INDEX.FILE)));
    });

    await ok('a model that fails to load gives null (word matching), not an error', async () => {
      const m = createMeaning({ load: () => Promise.reject(new Error('no internet')) });
      assert.strictEqual(await m.scores({ texts: ['a'], query: 'b' }), null);
      assert.match(m.status().failed, /no internet/);
    });

    await ok('a model slower than waitMs gives null for this run', async () => {
      const m = createMeaning({ load: () => new Promise((r) => setTimeout(() => r(async (t) => t.map(fakeVector)), 300)) });
      assert.strictEqual(await m.scores({ texts: ['late'], query: 'slow', waitMs: 20 }), null);
    });

    await ok('runSkill works out meaning first only in hybrid mode and passes it to the memory choice', () => {
      const server = require('./server-source').serverSource();
      assert.ok(/function runSkill\(args, done\) \{\r?\n  if \(!USES_MEANING/.test(server));
    assert.ok(/const USES_MEANING = MEMORY_SETTINGS\.mode === 'hybrid' \|\| MEMORY_SETTINGS\.mode === 'layered'/.test(server));
      assert.ok(/selectMemory\(fs\.readFileSync\(memoryPath, 'utf8'\), \{ skillName, brief \}, \{ \.\.\.MEMORY_SETTINGS, meaning \}\)/.test(server));
      assert.ok(/index\.db/.test(fs.readFileSync(path.join(__dirname, '..', '.gitignore'), 'utf8')), 'index.db stays out of Git');
    });
  } finally {
    LOCAL_INDEX.closeAll();
    fs.rmSync(dir, { recursive: true, force: true });
  }
  console.log(`\n${passed} passed`);
})().catch((err) => { console.error(err); process.exitCode = 1; });
