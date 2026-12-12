// The bell: what happened that this person should know about, newest first
// (12 Dec 2026). The flow follows DLMI Spare Parts' notifications
// (github.com/ZenBen5173/dutchlady-dlmi-spare-parts): a restock alert goes to
// whoever acts next. Here:
// - something sent for approval → managers and admins;
// - approved, not approved, ran out of time, posted, did not go out → the
//   person who prepared it (with sign-in off: the owner, for posted / failed);
// - a brand profile change waiting → managers and admins; its answer → the
//   writer.
// Built only from what is already recorded (logs/actions.log, brand versions);
// nothing is stored here but when each person last opened the bell.
const fs = require('fs');
const path = require('path');
const { writeSafe } = require('./safe-write');

const DAYS = 30;
const MAX = 30;
const DAY = 864e5;

// "Aina (Writer)" → "Aina"; "owner (dashboard)" → "".
const nameOf = (by) => {
  const s = String(by || '');
  if (/^owner\b/i.test(s) || /^marketing os$/i.test(s)) return '';
  return s.replace(/,\s*signed off$/i, '').replace(/\s*\([^)]*\)\s*$/, '').trim();
};

const DONE = {
  approved: ['approved', 'good'],
  rejected: ['did not approve', 'bad'],
  expired: ['', 'bad'],
  published: ['', 'good'],
  done: ['', 'good'],
  failed: ['', 'bad'],
};

// entries: parsed actions.log lines, oldest first. me: { name, role, solo }.
// brand: [{ id, version, status, by, at, decidedBy, decidedAt }].
function buildNotices({ entries = [], brand = [], me = { role: 'admin', solo: true, name: '' }, readAt = '', now = Date.now() }) {
  const approver = me.role === 'manager' || me.role === 'admin';
  const mine = (by) => !me.solo && nameOf(by) && nameOf(by) === me.name;
  const since = now - DAYS * DAY;
  const preparedBy = new Map();
  const out = [];
  for (const e of entries) {
    if (!e || !e.id) continue;
    const at = Date.parse(e.time) || 0;
    if (e.event === 'prepared') {
      preparedBy.set(e.id, e.by || '');
      if (at >= since && approver && !me.solo && !mine(e.by)) {
        out.push({ id: `${e.id}-prepared`, at: e.time, tone: 'todo', icon: 'send',
          text: `${nameOf(e.by) || 'Someone'} sent ${quote(e.summary)} for approval`,
          href: `#/activity?show=waiting&open=${e.id}` });
      }
      continue;
    }
    if (at < since || !DONE[e.event]) continue;
    const prep = preparedBy.get(e.id) || '';
    const forMe = me.solo ? ['published', 'done', 'failed', 'expired'].includes(e.event) : mine(prep);
    if (!forMe) continue;
    if (['approved', 'rejected'].includes(e.event) && mine(e.by)) continue; // their own decision
    const who = nameOf(e.by) || 'The owner';
    const text = {
      approved: `${who} approved ${quote(e.summary)}`,
      rejected: `${who} did not approve ${quote(e.summary)}`,
      expired: `${cap(quote(e.summary))} ran out of time without an answer`,
      published: `Posted: ${e.summary || 'a post'}`,
      done: `Sent: ${e.summary || 'a message'}`,
      failed: `Did not go out: ${e.summary || 'a post'}`,
    }[e.event];
    out.push({ id: `${e.id}-${e.event}-${at}`, at: e.time, tone: DONE[e.event][1], icon: DONE[e.event][1] === 'bad' ? 'circle-alert' : 'check', text, href: `#/activity?open=${e.id}` });
  }
  for (const v of brand) {
    const at = Date.parse(v.at) || 0;
    if (v.status === 'waiting' && approver && !mine(v.by) && at >= since) {
      out.push({ id: `brand-${v.id}`, at: v.at, tone: 'todo', icon: 'pen-line', text: `${nameOf(v.by) || 'Someone'} changed the brand profile (version ${v.version}): it waits for your OK`, href: '#/profile?versions=1' });
    }
    if (['approved', 'rejected'].includes(v.status) && mine(v.by) && !mine(v.decidedBy) && v.decidedAt && Date.parse(v.decidedAt) >= since) {
      out.push({ id: `brand-${v.id}-${v.status}`, at: v.decidedAt, tone: v.status === 'approved' ? 'good' : 'bad', icon: 'pen-line', text: `${nameOf(v.decidedBy) || 'A manager'} ${v.status === 'approved' ? 'approved' : 'did not approve'} your brand profile change (version ${v.version})`, href: '#/profile?versions=1' });
    }
  }
  out.sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
  const read = Date.parse(readAt) || 0;
  const items = out.slice(0, MAX).map((n) => ({ ...n, unread: Date.parse(n.at) > read }));
  return { unread: items.filter((n) => n.unread).length, items };
}

function quote(summary) { return summary ? `“${String(summary).slice(0, 90)}”` : 'a post'; }
function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

// When each person last opened the bell: { [memberId]: iso }.
function createNoticeReads(file) {
  const load = () => { try { return JSON.parse(fs.readFileSync(file, 'utf8')) || {}; } catch (err) { return {}; } };
  return {
    get: (memberId) => load()[memberId] || '',
    mark(memberId, at = new Date().toISOString()) {
      const d = load();
      d[memberId] = at;
      fs.mkdirSync(path.dirname(file), { recursive: true });
      writeSafe(file, `${JSON.stringify(d, null, 2)}\n`);
      return at;
    },
  };
}

module.exports = { buildNotices, createNoticeReads, nameOf };
