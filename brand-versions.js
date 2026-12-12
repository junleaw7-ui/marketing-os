// Brand profile versions (12 Dec 2026), after DLMI Spare Parts' procedures
// library: every saved change gets a version number; a writer's change waits
// as a draft until a manager or admin approves it, and drafts keep using the
// last approved BRAND.md meanwhile. A manager's or admin's own save (or the
// owner's, with sign-in off) goes live at once and is recorded as approved.
// One waiting version at a time: a writer's newer save replaces it.
//
// Kept per business next to BRAND.md, in brand-versions.json, newest first:
// { id, version, status: live|waiting|approved|rejected|replaced, text, by,
//   at, decidedBy, decidedAt }. The text of the last 30 is kept.
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { writeSafe } = require('./safe-write');

const KEEP = 30;
const STATUSES = ['live', 'waiting', 'approved', 'rejected', 'replaced'];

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
    try { const d = JSON.parse(fs.readFileSync(f, 'utf8')); return Array.isArray(d) ? d.filter((v) => STATUSES.includes(v.status)) : []; } catch (err) { return []; }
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

  // A save. live: true for a manager, admin or the owner; false for a writer.
  function propose(business, { text, by = '', live }) {
    const clean = String(text || '').trim();
    if (!clean) return { error: 'Brand profile is empty.' };
    const list = seeded(business);
    const current = list.find((v) => v.status === 'live');
    if (current && current.text === clean) return { error: 'Nothing changed.' };
    const at = now();
    for (const v of list) if (v.status === 'waiting') v.status = 'replaced';
    const entry = { id: crypto.randomBytes(6).toString('hex'), version: nextVersion(list), status: live ? 'live' : 'waiting', text: clean, by, at };
    if (live) {
      for (const v of list) if (v.status === 'live') v.status = 'approved';
      Object.assign(entry, { decidedBy: by, decidedAt: at });
      writeLive(business, clean);
    }
    save(business, [entry, ...list]);
    return { version: entry };
  }

  // A manager's or admin's answer to a waiting version.
  function decide(business, id, { approve, by = '' }) {
    const list = seeded(business);
    const v = list.find((x) => x.id === id);
    if (!v) return { error: 'That version is not here any more.' };
    if (v.status !== 'waiting') return { error: 'That version is not waiting for an OK.' };
    const at = now();
    if (approve) {
      for (const x of list) if (x.status === 'live') x.status = 'approved';
      v.status = 'live';
      writeLive(business, v.text);
    } else {
      v.status = 'rejected';
    }
    Object.assign(v, { decidedBy: by, decidedAt: at });
    save(business, list);
    return { version: v };
  }

  // For the page and the bell: newest first. 'live' reads as approved there.
  const list = (business) => load(business).map((v) => ({ ...v, status: v.status === 'live' ? 'approved' : v.status, live: v.status === 'live' }));
  const waiting = (business) => load(business).find((v) => v.status === 'waiting') || null;
  return { propose, decide, list, waiting };
}

module.exports = { createBrandVersions };
