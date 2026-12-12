// Brand profile versions (12 Dec 2026), after DLMI Spare Parts' procedures
// library: every saved change gets a version number and goes live at once
// (13 Dec 2026: a small business has no one to wait for), and the earlier
// ones stay readable, so a bad change is easy to see and undo.
//
// Kept per business next to BRAND.md, in brand-versions.json, newest first:
// { id, version, status: live|approved|replaced|rejected, text, by, at }.
// 'approved' is a version that was in use before; a change that waited under
// the older team roles reads as 'replaced'. The text of the last 30 is kept.
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { writeSafe } = require('./safe-write');

const KEEP = 30;
const STATUSES = ['live', 'approved', 'rejected', 'replaced'];

// pathsFor(business) → { brandMdPath } or null. fileFor(business, brandMdPath):
// where its versions are kept (default: beside BRAND.md).
function createBrandVersions({ pathsFor, fileFor = (b, brandMdPath) => path.join(path.dirname(brandMdPath), 'brand-versions.json'), now = () => new Date().toISOString() }) {
  const fileOf = (business) => {
    const p = pathsFor(business);
    return p ? fileFor(business, p.brandMdPath) : null;
  };
  function load(business) {
    const f = fileOf(business);
    if (!f) return [];
    try {
      const d = JSON.parse(fs.readFileSync(f, 'utf8'));
      return Array.isArray(d) ? d.map((v) => (v.status === 'waiting' ? { ...v, status: 'replaced' } : v)).filter((v) => STATUSES.includes(v.status)) : [];
    } catch (err) { return []; }
  }
  function save(business, list) {
    const f = fileOf(business);
    fs.mkdirSync(path.dirname(f), { recursive: true });
    writeSafe(f, `${JSON.stringify(list.slice(0, KEEP), null, 2)}\n`);
  }
  // The version that was live before any were recorded: version 1, the file.
  function seeded(business) {
    const list = load(business);
    if (list.length) return list;
    const p = pathsFor(business);
    let text = '';
    try { text = fs.readFileSync(p.brandMdPath, 'utf8').trim(); } catch (err) { return []; }
    return [{ id: crypto.randomBytes(6).toString('hex'), version: 1, status: 'live', text, by: '', at: '' }];
  }
  const nextVersion = (list) => Math.max(0, ...list.map((v) => v.version || 0)) + 1;

  function writeLive(business, text) {
    const p = pathsFor(business);
    // Keep the version being replaced, so one bad save is always recoverable.
    try { fs.copyFileSync(p.brandMdPath, path.join(path.dirname(p.brandMdPath), 'BRAND.previous.md')); } catch (err) { /* first save */ }
    writeSafe(p.brandMdPath, `${text.trim()}\n`);
  }

  // A save: written to BRAND.md at once and kept as the newest version.
  function propose(business, { text, by = '' }) {
    const clean = String(text || '').trim();
    if (!clean) return { error: 'Brand profile is empty.' };
    const list = seeded(business);
    const current = list.find((v) => v.status === 'live');
    if (current && current.text === clean) return { error: 'Nothing changed.' };
    for (const v of list) if (v.status === 'live') v.status = 'approved';
    const entry = { id: crypto.randomBytes(6).toString('hex'), version: nextVersion(list), status: 'live', text: clean, by, at: now() };
    writeLive(business, clean);
    save(business, [entry, ...list]);
    return { version: entry };
  }

  // For the page and the bell: newest first. 'live' reads as approved there.
  const list = (business) => load(business).map((v) => ({ ...v, status: v.status === 'live' ? 'approved' : v.status, live: v.status === 'live' }));
  return { propose, list };
}

module.exports = { createBrandVersions };
