// Meaning search for memory (memory.mode "hybrid", 20 Dec 2026).
//
// Word matching (BM25 in memory.js) misses a past note that says the same
// thing in other words: every miss in the offline memory test was such a
// paraphrase. This module turns text into a list of 384 numbers (an
// embedding) with a small multilingual model that runs on this computer
// (paraphrase-multilingual-MiniLM-L12-v2 through transformers.js; English,
// Bahasa Melayu and Chinese), so "slow delivery" finds "the parcel arrived
// late". memory.js merges this list with the word list (Reciprocal Rank
// Fusion, as in Supabase's and Neon's hybrid search guides).
//
// Free and private: no key, no paid service, nothing leaves the computer.
// The model (about 120 MB) is downloaded once to ~/.marketing-os/models,
// outside OneDrive, like the cut-out model. Each note's numbers are kept in
// the business's index.db (local-index.js), keyed by the note's words, so a
// note is read once. If the model can't load or takes too long, the caller
// gets null and memory uses word matching alone: a draft never waits on it
// for more than `waitMs`.
const crypto = require('crypto');
const os = require('os');
const path = require('path');

const MODEL = 'Xenova/paraphrase-multilingual-MiniLM-L12-v2';
const CACHE_DIR = path.join(os.homedir(), '.marketing-os', 'models');

const keyOf = (model, text) => crypto.createHash('sha1').update(`${model}\n${text}`).digest('hex');
const toBlob = (v) => Buffer.from(Float32Array.from(v).buffer);
const fromBlob = (b) => new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
function cosine(a, b) {
  let dot = 0; let na = 0; let nb = 0;
  for (let i = 0; i < a.length; i++) { dot += a[i] * b[i]; na += a[i] * a[i]; nb += b[i] * b[i]; }
  return na && nb ? dot / Math.sqrt(na * nb) : 0;
}

// load: () => Promise<(texts) => Promise<number[][]>>, for tests; the real
// one loads the model with transformers.js.
function createMeaning({ model = MODEL, cacheDir = CACHE_DIR, load, log = () => {} } = {}) {
  let embedder = null;
  let loading = null;
  let failed = '';

  function realLoad() {
    return import('@huggingface/transformers').then(async ({ pipeline, env }) => {
      env.cacheDir = cacheDir;
      const extract = await pipeline('feature-extraction', model, { dtype: 'q8' });
      return async (texts) => (await extract(texts, { pooling: 'mean', normalize: true })).tolist();
    });
  }

  function ready() {
    if (embedder) return Promise.resolve(embedder);
    if (!loading) {
      const t0 = Date.now();
      loading = (load || realLoad)().then((fn) => {
        embedder = fn;
        log(`meaning model ready in ${Date.now() - t0} ms`);
        return fn;
      }, (err) => {
        failed = String((err && err.message) || err).slice(0, 200);
        log(`meaning model failed: ${failed}`);
        loading = null;
        throw err;
      });
    }
    return loading;
  }

  // Numbers for each text, from db where kept, the rest made now and kept.
  async function vectors(db, texts) {
    const fn = await ready();
    if (db) db.exec('CREATE TABLE IF NOT EXISTS vectors (key TEXT PRIMARY KEY, model TEXT NOT NULL, vec BLOB NOT NULL)');
    const get = db ? db.prepare('SELECT vec FROM vectors WHERE key = ?') : null;
    const out = new Array(texts.length);
    const missing = [];
    texts.forEach((t, i) => {
      const row = get ? get.get(keyOf(model, t)) : null;
      if (row) out[i] = fromBlob(row.vec);
      else missing.push(i);
    });
    for (let s = 0; s < missing.length; s += 32) {
      const part = missing.slice(s, s + 32);
      const made = await fn(part.map((i) => texts[i]));
      const put = db ? db.prepare('INSERT OR REPLACE INTO vectors (key, model, vec) VALUES (?, ?, ?)') : null;
      part.forEach((i, k) => {
        out[i] = Float32Array.from(made[k]);
        if (put) put.run(keyOf(model, texts[i]), model, toBlob(out[i]));
      });
    }
    return out;
  }

  // How close each text is to the query in meaning (-1 to 1), or null when
  // the model is not ready within waitMs or fails.
  async function scores({ db = null, texts = [], query = '', waitMs = 15000 } = {}) {
    if (!texts.length || !String(query).trim()) return null;
    let timer;
    const timeout = new Promise((resolve) => { timer = setTimeout(() => resolve(null), waitMs); });
    const work = (async () => {
      const [q, ...rest] = await vectors(db, [String(query), ...texts]);
      return rest.map((v) => cosine(q, v));
    })().catch((err) => { log(`meaning scores failed: ${String((err && err.message) || err).slice(0, 200)}`); return null; });
    const out = await Promise.race([work, timeout]);
    clearTimeout(timer);
    if (out === null) log('meaning not ready in time: word matching only for this run');
    return out;
  }

  // Load the model in the background (at start), so the first draft is quick.
  function warm() { ready().catch(() => {}); }

  return { scores, warm, status: () => ({ model, ready: Boolean(embedder), failed }) };
}

module.exports = { createMeaning, cosine, MODEL };
