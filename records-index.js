// The business's customers and their messages, kept in index.db (the
// SQLite file of local-index.js) so the Customers search can find a person
// by words they wrote, in any language, without reading every message file.
//
// customers.json and inbox.json stay the truth: every write still goes to
// them through writeSafe. This index is made from them and made again from
// scratch whenever either file changed (its time and size are kept in the
// index), so it can be deleted at any time and nothing is lost.
//
// Message words are searched with SQLite's full-text search (FTS5) using the
// trigram tokenizer, which matches any 3 letters in a row: it works the same
// for English, Malay and Chinese, which has no spaces between words. Searches
// of 1 or 2 letters (a Chinese word is often 2) use LIKE on the same table.
// Without node:sqlite (an older Node) the same answer comes from the files.
const fs = require('fs');
const path = require('path');
const { openIndex } = require('./local-index');
const { personOf, sameContact, keyOf } = require('./customers');

const SCHEMA = `
CREATE TABLE IF NOT EXISTS records_meta (name TEXT PRIMARY KEY, value TEXT);
CREATE TABLE IF NOT EXISTS customers (key TEXT PRIMARY KEY, name TEXT, phone TEXT, email TEXT, stage TEXT);
CREATE TABLE IF NOT EXISTS messages (id TEXT PRIMARY KEY, received_at TEXT, channel TEXT, text TEXT);
CREATE TABLE IF NOT EXISTS message_customers (message_id TEXT, customer_key TEXT, PRIMARY KEY (message_id, customer_key));
CREATE VIRTUAL TABLE IF NOT EXISTS messages_fts USING fts5(text, id UNINDEXED, tokenize = 'trigram');
`;

// Which customers sent this message (usually one; the same person can be on
// two lines until they are merged, as in customers.js detailed()).
function sendersOf(contacts, m) {
  const p = personOf(m);
  if (!p) return [];
  return contacts.filter((c) => sameContact(c, p)).map(keyOf).filter(Boolean);
}

const clean = (s) => String(s || '').replace(/\s+/g, ' ').trim();

function createRecordsIndex({ root, clientsDir, customers, inbox, open = openIndex }) {
  function dirOf(business) {
    if (!business) return path.join(root, 'memory');
    if (!/^[a-z0-9-]+$/.test(business)) throw new Error('Unknown business.');
    return path.join(clientsDir, business);
  }

  // The two source files' time and size: a change in either means rebuild.
  function stampOf(business) {
    const dir = dirOf(business);
    return ['customers.json', 'inbox.json'].map((f) => {
      try { const s = fs.statSync(path.join(dir, f)); return `${f}:${s.mtimeMs}:${s.size}`; } catch (err) { return `${f}:none`; }
    }).join('|');
  }

  function rebuild(db, business, stamp) {
    const contacts = customers.list(business);
    const messages = inbox.list(business);
    db.exec('BEGIN');
    try {
      for (const t of ['customers', 'messages', 'message_customers', 'messages_fts']) db.exec(`DELETE FROM ${t}`);
      const addC = db.prepare('INSERT OR IGNORE INTO customers (key, name, phone, email, stage) VALUES (?, ?, ?, ?, ?)');
      for (const c of contacts) { const k = keyOf(c); if (k) addC.run(k, c.name || '', c.phone || '', c.email || '', c.stage || ''); }
      const addM = db.prepare('INSERT OR IGNORE INTO messages (id, received_at, channel, text) VALUES (?, ?, ?, ?)');
      const addF = db.prepare('INSERT INTO messages_fts (text, id) VALUES (?, ?)');
      const addL = db.prepare('INSERT OR IGNORE INTO message_customers (message_id, customer_key) VALUES (?, ?)');
      const seen = new Set();
      for (const m of messages) {
        const id = String(m.id || '');
        if (!id || seen.has(id)) continue;
        seen.add(id);
        const text = clean(m.text);
        addM.run(id, String(m.receivedAt || ''), String(m.channel || m.source || ''), text);
        addF.run(text, id);
        for (const k of sendersOf(contacts, m)) addL.run(id, k);
      }
      db.prepare('INSERT OR REPLACE INTO records_meta (name, value) VALUES (?, ?)').run('stamp', stamp);
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  }

  // The open, up-to-date index of this business, or null (no node:sqlite).
  function ready(business) {
    const dir = dirOf(business);
    let db = null;
    try { db = open(dir); } catch (err) { db = null; }
    if (!db) return null;
    db.exec(SCHEMA);
    const stamp = stampOf(business);
    const row = db.prepare("SELECT value FROM records_meta WHERE name = 'stamp'").get();
    if (!row || row.value !== stamp) rebuild(db, business, stamp);
    return db;
  }

  // The same search straight from the files: used without node:sqlite, and
  // by the test to check the index gives the same answer.
  function searchFiles(business, q) {
    const f = clean(q).toLowerCase();
    if (!f) return { keys: [], messages: 0 };
    const contacts = customers.list(business);
    const keys = new Set();
    let count = 0;
    for (const m of inbox.list(business)) {
      if (!clean(m.text).toLowerCase().includes(f)) continue;
      count += 1;
      for (const k of sendersOf(contacts, m)) keys.add(k);
    }
    return { keys: [...keys].sort(), messages: count };
  }

  // Customers who wrote these words in a message, and how many messages
  // hold them. Case does not matter (trigram and LIKE both ignore it).
  function search(business, q) {
    const f = clean(q).slice(0, 200);
    dirOf(business);
    if (!f) return { keys: [], messages: 0, from: 'none' };
    const db = ready(business);
    if (!db) return { ...searchFiles(business, f), from: 'files' };
    let ids;
    if ([...f].length >= 3) {
      ids = db.prepare('SELECT id FROM messages_fts WHERE messages_fts MATCH ?').all(`"${f.replace(/"/g, '""')}"`).map((r) => r.id);
    } else {
      const like = `%${f.replace(/[\\%_]/g, (ch) => `\\${ch}`)}%`;
      ids = db.prepare("SELECT id FROM messages WHERE text LIKE ? ESCAPE '\\'").all(like).map((r) => r.id);
    }
    if (!ids.length) return { keys: [], messages: 0, from: 'index' };
    const keys = new Set();
    const linked = db.prepare('SELECT customer_key FROM message_customers WHERE message_id = ?');
    for (const id of ids) for (const r of linked.all(id)) keys.add(r.customer_key);
    return { keys: [...keys].sort(), messages: ids.length, from: 'index' };
  }

  // How many customers and messages the index holds (the test checks these
  // equal the files).
  function counts(business) {
    const db = ready(business);
    if (!db) return null;
    const n = (sql) => db.prepare(sql).get().n;
    return {
      customers: n('SELECT COUNT(*) AS n FROM customers'),
      messages: n('SELECT COUNT(*) AS n FROM messages'),
      searchable: n('SELECT COUNT(*) AS n FROM messages_fts'),
      linked: n('SELECT COUNT(DISTINCT message_id) AS n FROM message_customers'),
    };
  }

  return { search, searchFiles, counts, ready, dirOf };
}

module.exports = { createRecordsIndex, sendersOf };
