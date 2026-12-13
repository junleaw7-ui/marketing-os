// Keeps the online copy's files in Supabase (13 Dec 2026, the owner's
// choice: the online copy runs on Vercel alone, which forgets its disk).
//
// The server keeps reading and writing ordinary files, as on the owner's
// computer. On Vercel those files live in /tmp, and this module copies them
// to and from Supabase:
// - text files (JSON, Markdown, CSV, logs) go in the table mos_files,
// - pictures, videos and other files go in the Storage bucket, with a row
//   in mos_files saying so.
// hydrate() fills /tmp when a Vercel instance starts, pull() brings in what
// other instances changed since (before each request), and push() sends what
// this instance changed (after each change). Two people changing the same
// file at the same moment: the later save wins.
//
// Used only when SUPABASE_URL is set (docs/ONLINE.md); on the owner's
// computer nothing here runs.
const fs = require('fs');
const path = require('path');

// What the server writes, relative to its root (server.js ROOT).
const DATA_DIRS = ['memory', 'clients', 'actions', 'logs'];
const DATA_FILES = ['MEMORY.md', 'BRAND.md', 'settings.json', 'connectors.local.json'];
const TEXT = /\.(json|jsonl|md|csv|tsv|txt|log|html|yaml|yml)$/i;
const TABLE = 'mos_files';
const PULL_EVERY_MS = 1500;
const OVERLAP_MS = 5000; // clocks of two instances may differ a little

const rel = (p) => p.split(path.sep).join('/');

function createCloudStore({ root, url, key, bucket = 'marketing-os', client = null, now = Date.now } = {}) {
  let db = client;
  if (!db) {
    const { createClient } = require('@supabase/supabase-js');
    db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  }
  const seen = new Map(); // relative path -> 'mtimeMs:size' as last pushed or pulled
  const mine = new Map(); // relative path -> updated_at of the version this instance has
  let cursor = 0; // the newest updated_at pulled, in ms
  const ms = (t) => Date.parse(t) || 0;
  let lastPull = 0;
  let chain = Promise.resolve();
  const serial = (fn) => { const p = chain.then(fn, fn); chain = p.catch(() => {}); return p; };

  const abs = (p) => path.join(root, ...p.split('/'));
  const stamp = (full) => { try { const s = fs.statSync(full); return `${s.mtimeMs}:${s.size}`; } catch (err) { return ''; } };

  // Every data file on this instance, relative path -> stamp.
  function scan() {
    const out = new Map();
    const walk = (dir) => {
      let entries = [];
      try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch (err) { return; }
      for (const e of entries) {
        const full = path.join(dir, e.name);
        if (e.isDirectory()) walk(full);
        else if (e.isFile() && !/\.\d+\.tmp$|~$/.test(e.name)) out.set(rel(path.relative(root, full)), stamp(full));
      }
    };
    for (const d of DATA_DIRS) walk(path.join(root, d));
    for (const f of DATA_FILES) { const s = stamp(path.join(root, f)); if (s) out.set(f, s); }
    return out;
  }

  async function bring(rows) {
    for (const r of rows) {
      const full = abs(r.path);
      if (!full.startsWith(root)) continue;
      if (r.deleted) {
        try { fs.rmSync(full, { force: true }); } catch (err) { /* already gone */ }
        seen.delete(r.path);
      } else {
        let data;
        if (r.is_binary) {
          // eslint-disable-next-line no-await-in-loop
          const { data: blob, error } = await db.storage.from(bucket).download(r.path);
          if (error) continue; // try again on the next pull
          // eslint-disable-next-line no-await-in-loop
          data = Buffer.from(await blob.arrayBuffer());
        } else data = String(r.body || '');
        fs.mkdirSync(path.dirname(full), { recursive: true });
        fs.writeFileSync(full, data);
        seen.set(r.path, stamp(full));
      }
      mine.set(r.path, ms(r.updated_at));
      if (ms(r.updated_at) > cursor) cursor = ms(r.updated_at);
    }
  }

  async function fetchSince(since) {
    const rows = [];
    for (let from = 0; ; from += 1000) {
      let q = db.from(TABLE).select('path, body, is_binary, deleted, updated_at').order('updated_at', { ascending: true }).range(from, from + 999);
      if (since) q = q.gt('updated_at', since);
      // eslint-disable-next-line no-await-in-loop
      const { data, error } = await q;
      if (error) throw new Error(`Supabase: ${error.message}`);
      rows.push(...data);
      if (data.length < 1000) return rows;
    }
  }

  // A new instance: everything saved so far, on top of what came with the app.
  function hydrate() {
    return serial(async () => {
      const rows = await fetchSince('');
      for (const r of rows) if (ms(r.updated_at) > cursor) cursor = ms(r.updated_at);
      await bring(rows);
      for (const [p, s] of scan()) if (!seen.has(p)) seen.set(p, s); // came with the app: not sent again
      lastPull = now();
      return rows.length;
    });
  }

  // What other instances changed since the last look (at most every 1.5 s).
  function pull({ force = false } = {}) {
    if (!force && now() - lastPull < PULL_EVERY_MS) return Promise.resolve(0);
    lastPull = now();
    return serial(async () => {
      const since = cursor ? new Date(cursor - OVERLAP_MS).toISOString() : '';
      const rows = (await fetchSince(since)).filter((r) => {
        if (mine.get(r.path) === ms(r.updated_at)) return false; // already this version (our own saves come back too)
        const local = stamp(abs(r.path));
        if (r.deleted) return Boolean(local);
        if (!r.is_binary && local) { try { return fs.readFileSync(abs(r.path), 'utf8') !== String(r.body || ''); } catch (err) { return true; } }
        return true;
      });
      await bring(rows);
      return rows.length;
    });
  }

  // What this instance changed: new, changed and removed files.
  function push() {
    return serial(async () => {
      const nowFiles = scan();
      const changed = [...nowFiles].filter(([p, s]) => seen.get(p) !== s).map(([p]) => p);
      const gone = [...seen.keys()].filter((p) => !nowFiles.has(p));
      const at = new Date(now()).toISOString();
      const rows = [];
      for (const p of changed) {
        const full = abs(p);
        let buf;
        try { buf = fs.readFileSync(full); } catch (err) { continue; }
        const binary = !TEXT.test(p);
        if (binary) {
          // eslint-disable-next-line no-await-in-loop
          const { error } = await db.storage.from(bucket).upload(p, buf, { upsert: true, contentType: 'application/octet-stream' });
          if (error) throw new Error(`Supabase Storage: ${error.message}`);
        }
        rows.push({ path: p, body: binary ? null : buf.toString('utf8'), is_binary: binary, size: buf.length, deleted: false, updated_at: at });
        seen.set(p, nowFiles.get(p));
        mine.set(p, ms(at));
      }
      for (const p of gone) {
        rows.push({ path: p, body: null, is_binary: false, size: 0, deleted: true, updated_at: at });
        seen.delete(p);
        mine.set(p, ms(at));
      }
      for (let i = 0; i < rows.length; i += 200) {
        // eslint-disable-next-line no-await-in-loop
        const { error } = await db.from(TABLE).upsert(rows.slice(i, i + 200), { onConflict: 'path' });
        if (error) throw new Error(`Supabase: ${error.message}`);
      }
      const binGone = gone.filter((p) => !TEXT.test(p));
      if (binGone.length) await db.storage.from(bucket).remove(binGone);
      return rows.length;
    });
  }

  return { hydrate, pull, push, scan };
}

// The SQL the owner runs once in Supabase (docs/ONLINE.md).
const SETUP_SQL = `create table if not exists mos_files (
  path text primary key,
  body text,
  is_binary boolean not null default false,
  size bigint not null default 0,
  deleted boolean not null default false,
  updated_at timestamptz not null default now()
);
create index if not exists mos_files_updated on mos_files (updated_at);
alter table mos_files enable row level security;`;

module.exports = { createCloudStore, DATA_DIRS, DATA_FILES, SETUP_SQL };
