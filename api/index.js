// The online copy on Vercel (13 Dec 2026, docs/ONLINE.md): Marketing OS
// runs as one Vercel function, with no other server. Not used on the owner's
// computer.
//
// Vercel's own folder cannot be written to, and each instance forgets its
// files. So on each start this builds a writable copy of the app in /tmp
// (data folders copied, the rest linked), fills it from Supabase
// (cloud-store.js), and only then loads server.js. Before each request it
// brings in what other instances changed; after it, it saves what changed.
const fs = require('fs');
const path = require('path');

const BUNDLE = path.join(__dirname, '..');
const ROOT = path.join(require('os').tmpdir(), 'marketing-os');

function log(err) { console.error(`[online] ${err && err.message ? err.message : err}`); }

// Keeps the function alive after it answers, until the save is done.
function later(promise) {
  try { require('@vercel/functions').waitUntil(promise); } catch (err) { /* not on Vercel */ }
}

function prepare(dataDirs, dataFiles) {
  const data = new Set([...dataDirs, ...dataFiles]);
  fs.mkdirSync(ROOT, { recursive: true });
  for (const name of fs.readdirSync(BUNDLE)) {
    if (name.startsWith('.')) continue;
    const from = path.join(BUNDLE, name);
    const to = path.join(ROOT, name);
    if (fs.existsSync(to)) continue; // this instance's /tmp is still there
    if (data.has(name)) { fs.cpSync(from, to, { recursive: true }); continue; }
    try { fs.symlinkSync(from, to, fs.statSync(from).isDirectory() ? 'junction' : 'file'); } catch (err) { fs.cpSync(from, to, { recursive: true }); }
  }
  for (const d of dataDirs) fs.mkdirSync(path.join(ROOT, d), { recursive: true });
}

async function boot() {
  const { createCloudStore, DATA_DIRS, DATA_FILES } = require('../cloud-store');
  prepare(DATA_DIRS, DATA_FILES);
  Object.assign(process.env, {
    MOS_ROOT: ROOT,
    MOS_SERVERLESS: '1',
    CLAUDE_VIA_API: '1',
    ONLINE: '1',
    TZ: process.env.TZ || 'Asia/Kuala_Lumpur',
  });
  // The owner's choice: anyone with the link may use it, unless a code is set.
  if (!process.env.ACCESS_CODE && !process.env.OPEN) process.env.OPEN = '1';
  const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  let store = null;
  if (process.env.SUPABASE_URL && key) {
    store = createCloudStore({ root: ROOT, url: process.env.SUPABASE_URL, key, bucket: process.env.SUPABASE_BUCKET || 'marketing-os' });
    await store.hydrate();
  } else {
    log('SUPABASE_URL and SUPABASE_SECRET_KEY are not set: what people make is forgotten when this instance stops.');
  }
  const { app } = require('../server');
  return { app, store };
}

let ready = null;
module.exports = async (req, res) => {
  if (!ready) ready = boot().catch((err) => { ready = null; throw err; });
  let got;
  try { got = await ready; } catch (err) {
    log(err);
    res.statusCode = 503;
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    return res.end('Marketing OS could not start. Please try again in a minute.');
  }
  const { app, store } = got;
  if (store) {
    try { await store.pull(); } catch (err) { log(err); }
    // A long run is saved as started at once, so another instance can say so.
    if (req.headers['x-run-id']) setTimeout(() => later(store.push().catch(log)), 300);
    res.on('finish', () => later(store.push().catch(log)));
  }
  return app(req, res);
};
