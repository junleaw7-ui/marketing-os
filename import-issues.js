// Rows to fix (12 Dec 2026), after DLMI Spare Parts' data issues queue: a row
// an import could not use (no phone or email, no product name, no date or
// quantity) is kept here with its problem instead of being dropped, so
// someone can fix it later. Nothing here is guessed: the row's own cells and
// the reason are kept as read. Duplicates and "not sold" lines are not
// problems and are not kept.
//
// Per business: memory/import-issues.json for AP Hair, else
// clients/<business>/import-issues.json. It may hold customers' personal
// data, like customers.json, so it stays on this computer.
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { writeSafe } = require('./safe-write');

const SOURCES = { customers: 'Customers', products: 'Shop items', sales: 'Sales' };
const MAX = 500; // open rows kept per business
const KEEP_DONE_DAYS = 30;

const cut = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n);

function createImportIssues({ root, clientsDir, now = () => Date.now() }) {
  function fileFor(business) {
    if (!business) return path.join(root, 'memory', 'import-issues.json');
    if (!/^[a-z0-9-]+$/.test(business)) throw new Error('Unknown business.');
    return path.join(clientsDir, business, 'import-issues.json');
  }
  function read(business) {
    try { const d = JSON.parse(fs.readFileSync(fileFor(business), 'utf8')); return Array.isArray(d.issues) ? d.issues : []; } catch (err) { return []; }
  }
  function write(business, issues) {
    const file = fileFor(business);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const since = now() - KEEP_DONE_DAYS * 864e5;
    const kept = issues.filter((i) => i.status === 'open' || Date.parse(i.doneAt || i.at) >= since);
    writeSafe(file, `${JSON.stringify({ issues: kept }, null, 2)}\n`);
  }
  const keyOf = (source, values) => crypto.createHash('sha1').update(`${source}|${JSON.stringify(values)}`).digest('hex').slice(0, 16);

  // rows: [{ row, values: { field: text }, problem }]. The same row brought in
  // again (the same file imported twice) is kept once.
  function add(business, source, rows, { file = '' } = {}) {
    if (!SOURCES[source]) return { error: 'Unknown import.' };
    const all = read(business);
    const have = new Set(all.filter((i) => i.status === 'open').map((i) => i.key));
    let added = 0;
    for (const r of Array.isArray(rows) ? rows : []) {
      const values = Object.fromEntries(Object.entries(r.values || {}).slice(0, 12).map(([k, v]) => [cut(k, 30), cut(v, 300)]).filter(([, v]) => v));
      const problem = cut(r.problem, 160).replace(/:\s*skipped$/i, '');
      if (!problem) continue;
      const key = keyOf(source, values);
      if (have.has(key)) continue;
      if (all.filter((i) => i.status === 'open').length >= MAX) break;
      have.add(key);
      all.unshift({ id: crypto.randomBytes(6).toString('hex'), key, source, file: cut(file, 120), row: Number.isInteger(r.row) ? r.row : null, values, problem, status: 'open', at: new Date(now()).toISOString() });
      added += 1;
    }
    if (added) write(business, all);
    return { added };
  }
  function list(business, source = '') {
    return read(business).filter((i) => i.status === 'open' && (!source || i.source === source)).map(({ key, ...rest }) => rest);
  }
  const counts = (business) => list(business).reduce((o, i) => ({ ...o, [i.source]: (o[i.source] || 0) + 1 }), {});
  // Fixed by hand, or not worth fixing: either way it leaves the list.
  function done(business, id, { by = '', fixed = false } = {}) {
    const all = read(business);
    const i = all.find((x) => x.id === id && x.status === 'open');
    if (!i) return { error: 'That row is not on the list any more.' };
    Object.assign(i, { status: fixed ? 'fixed' : 'dismissed', doneAt: new Date(now()).toISOString(), by: cut(by, 80) });
    write(business, all);
    return { ok: true };
  }
  function doneAll(business, source, { by = '' } = {}) {
    const all = read(business);
    let n = 0;
    for (const i of all) if (i.status === 'open' && i.source === source) { Object.assign(i, { status: 'dismissed', doneAt: new Date(now()).toISOString(), by: cut(by, 80) }); n += 1; }
    if (n) write(business, all);
    return { done: n };
  }
  return { add, list, counts, done, doneAll };
}

module.exports = { createImportIssues, SOURCES };
