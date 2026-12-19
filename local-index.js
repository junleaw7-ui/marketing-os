// One SQLite file per business (index.db, in the same folder as its
// MEMORY.md), made with node:sqlite, which is built into Node 24: nothing to
// install and no server to run.
//
// The business's own files stay the truth. Everything in index.db is made
// from them and can be made again: delete the file and nothing is lost (the
// pattern of Basic Memory, github.com/basicmachines-co/basic-memory, where
// Markdown files are the source and SQLite is a rebuildable index; ideas
// only, AGPL). Tables are added by the modules that use them.
//
// The default journal mode is kept (no -wal/-shm files beside it), because
// project folders often sit in OneDrive.
const fs = require('fs');
const path = require('path');

let DatabaseSync = null;
try { ({ DatabaseSync } = require('node:sqlite')); } catch (err) { DatabaseSync = null; }

const FILE = 'index.db';
const open = new Map();

// The database of the folder `dir`, opened once and kept open. Returns null
// when this Node has no node:sqlite (callers then work from the files).
function openIndex(dir) {
  if (!DatabaseSync || !dir) return null;
  const file = path.join(dir, FILE);
  if (open.has(file)) return open.get(file);
  fs.mkdirSync(dir, { recursive: true });
  const db = new DatabaseSync(file);
  db.exec('PRAGMA busy_timeout = 3000');
  open.set(file, db);
  return db;
}

function closeAll() {
  for (const db of open.values()) { try { db.close(); } catch (err) { /* already closed */ } }
  open.clear();
}

module.exports = { openIndex, closeAll, FILE, available: () => Boolean(DatabaseSync) };
