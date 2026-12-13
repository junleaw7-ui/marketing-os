// The online copy's files in Supabase (cloud-store.js), against a pretend
// Supabase in memory: two Vercel instances share files, a new one starts
// with everything, pictures go to Storage, deletions travel too.
// Nothing leaves this computer. Run: npm run test:cloud-store
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createCloudStore } = require('../cloud-store');

let passed = 0;
async function test(name, fn) {
  try { await fn(); passed += 1; console.log(`ok   ${name}`); } catch (err) { console.log(`FAIL ${name}\n     ${err.stack}`); process.exitCode = 1; }
}

// Supabase's table and Storage, as the client library answers them.
function fakeSupabase() {
  const rows = new Map();
  const blobs = new Map();
  const counts = { downloads: 0, uploads: 0 };
  const query = (st) => ({
    select: () => query(st),
    order: () => query(st),
    range: (a, b) => query({ ...st, a, b }),
    gt: (col, v) => query({ ...st, gt: v }),
    then(ok, bad) {
      let list = [...rows.values()].sort((x, y) => Date.parse(x.updated_at) - Date.parse(y.updated_at));
      if (st.gt) list = list.filter((r) => Date.parse(r.updated_at) > Date.parse(st.gt));
      list = list.slice(st.a || 0, (st.b === undefined ? 999 : st.b) + 1);
      return Promise.resolve({ data: list.map((r) => ({ ...r })), error: null }).then(ok, bad);
    },
  });
  return {
    rows, blobs, counts,
    from: () => ({
      ...query({}),
      // Postgres gives times back as +00:00, not Z.
      upsert: (list) => { for (const r of list) rows.set(r.path, { ...r, updated_at: r.updated_at.replace('Z', '+00:00') }); return Promise.resolve({ error: null }); },
    }),
    storage: {
      from: () => ({
        upload: (p, buf) => { counts.uploads += 1; blobs.set(p, Buffer.from(buf)); return Promise.resolve({ error: null }); },
        download: (p) => { counts.downloads += 1; const b = blobs.get(p); return Promise.resolve(b ? { data: new Blob([b]), error: null } : { data: null, error: { message: 'missing' } }); },
        remove: (ps) => { ps.forEach((p) => blobs.delete(p)); return Promise.resolve({ error: null }); },
      }),
    },
  };
}

function instance(db, clock) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'mos-cloud-'));
  fs.mkdirSync(path.join(root, 'memory'), { recursive: true });
  fs.writeFileSync(path.join(root, 'memory', 'active-todos.md'), '# came with the app\n');
  return { root, store: createCloudStore({ root, client: db, now: () => clock.t }) };
}
const write = (root, p, data) => { fs.mkdirSync(path.dirname(path.join(root, p)), { recursive: true }); fs.writeFileSync(path.join(root, p), data); };
const read = (root, p) => fs.readFileSync(path.join(root, p));

(async () => {
  await test('a file saved on one instance reaches the other; files that came with the app are not sent', async () => {
    const db = fakeSupabase();
    const clock = { t: Date.parse('2026-12-13T04:00:00Z') };
    const a = instance(db, clock);
    const b = instance(db, clock);
    await a.store.hydrate();
    await b.store.hydrate();
    assert.strictEqual(db.rows.size, 0, 'nothing sent yet');
    write(a.root, 'clients/kedai/BRAND.md', '# Kedai\n');
    write(a.root, 'MEMORY.md', '# Memory\n');
    clock.t += 1000;
    assert.strictEqual(await a.store.push(), 2);
    assert.strictEqual(await a.store.push(), 0, 'nothing new the second time');
    clock.t += 2000;
    assert.strictEqual(await b.store.pull(), 2);
    assert.strictEqual(read(b.root, 'clients/kedai/BRAND.md').toString(), '# Kedai\n');
    clock.t += 2000;
    assert.strictEqual(await a.store.pull(), 0, 'its own saves are not brought back');
  });

  await test('a picture goes to Storage and a new instance starts with everything', async () => {
    const db = fakeSupabase();
    const clock = { t: Date.parse('2026-12-13T04:00:00Z') };
    const a = instance(db, clock);
    await a.store.hydrate();
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 1, 2, 3]);
    write(a.root, 'memory/media/abc.png', png);
    write(a.root, 'memory/media.json', '[{"id":"abc"}]');
    clock.t += 1000;
    await a.store.push();
    assert.strictEqual(db.rows.get('memory/media/abc.png').is_binary, true);
    assert.strictEqual(db.rows.get('memory/media/abc.png').body, null);
    assert(db.blobs.has('memory/media/abc.png'));
    const c = instance(db, clock);
    assert.strictEqual(await c.store.hydrate(), 2);
    assert.deepStrictEqual(read(c.root, 'memory/media/abc.png'), png);
    assert.strictEqual(read(c.root, 'memory/media.json').toString(), '[{"id":"abc"}]');
    const before = db.counts.downloads;
    clock.t += 2000;
    await a.store.pull();
    assert.strictEqual(db.counts.downloads, before, 'its own picture is not downloaded again');
  });

  await test('a change and a deletion travel; the temporary file of a safe save is never sent', async () => {
    const db = fakeSupabase();
    const clock = { t: Date.parse('2026-12-13T04:00:00Z') };
    const a = instance(db, clock);
    const b = instance(db, clock);
    await a.store.hydrate();
    await b.store.hydrate();
    write(a.root, 'actions/runs/r1.json', '{"state":"running"}');
    write(a.root, 'actions/x.json.123.tmp', 'half');
    clock.t += 1000;
    await a.store.push();
    assert(!db.rows.has('actions/x.json.123.tmp'));
    clock.t += 2000;
    await b.store.pull();
    write(b.root, 'actions/runs/r1.json', '{"state":"done"}');
    clock.t += 1000;
    await b.store.push();
    clock.t += 2000;
    await a.store.pull();
    assert.strictEqual(read(a.root, 'actions/runs/r1.json').toString(), '{"state":"done"}');
    fs.rmSync(path.join(a.root, 'actions/runs/r1.json'));
    clock.t += 1000;
    await a.store.push();
    assert.strictEqual(db.rows.get('actions/runs/r1.json').deleted, true);
    clock.t += 2000;
    await b.store.pull();
    assert(!fs.existsSync(path.join(b.root, 'actions/runs/r1.json')));
  });

  await test('a file that came with the app and was deleted online stays deleted on a new instance', async () => {
    const db = fakeSupabase();
    const clock = { t: Date.parse('2026-12-13T04:00:00Z') };
    const a = instance(db, clock);
    await a.store.hydrate();
    fs.rmSync(path.join(a.root, 'memory', 'active-todos.md'));
    clock.t += 1000;
    await a.store.push();
    const c = instance(db, clock);
    await c.store.hydrate();
    assert(!fs.existsSync(path.join(c.root, 'memory', 'active-todos.md')));
  });

  console.log(`\n${passed} passed`);
})();
