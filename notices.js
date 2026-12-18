// The bell: what happened that this person should know about, newest first
// (12 Dec 2026, kept simple for a small business on 13 Dec). The flow follows
// DLMI Spare Parts' notifications
// (github.com/ZenBen5173/dutchlady-dlmi-spare-parts): an alert goes to
// whoever needs to know. Here:
// - posted, sent, did not go out, ran out of time → the owner, and the
//   worker who prepared it;
// - a worker changed the brand profile → the owner;
// - a worker started an ad within the limits, or asks the owner to approve
//   one over a limit (13 Dec 2026) → the owner.
// Built only from what is already recorded (logs/actions.log, brand versions);
// nothing is stored here but when each person last opened the bell.
const fs = require('fs');
const path = require('path');
const { writeSafe } = require('./safe-write');

const DAYS = 30;
const MAX = 30;
const DAY = 864e5;

// "Aina (Worker)" → "Aina"; "owner (dashboard)" → "".
const nameOf = (by) => {
  const s = String(by || '');
  if (/^owner\b/i.test(s) || /^marketing os$/i.test(s)) return '';
  return s.replace(/,\s*signed off$/i, '').replace(/\s*\([^)]*\)\s*$/, '').trim();
};

const AD = new Set(['meta-ads', 'app-ads']);
const DONE = {
  expired: 'bad',
  published: 'good',
  done: 'good',
  failed: 'bad',
};

// entries: parsed actions.log lines, oldest first. me: { name, role, solo }.
// brand: [{ id, version, status, by, at, decidedBy, decidedAt }].
function buildNotices({ entries = [], brand = [], joining = [], me = { role: 'admin', solo: true, name: '' }, readAt = '', now = Date.now() }) {
  const owner = me.solo || me.role === 'admin';
  const mine = (by) => !me.solo && nameOf(by) && nameOf(by) === me.name;
  const since = now - DAYS * DAY;
  const preparedBy = new Map();
  const out = [];
  for (const e of entries) {
    if (!e || !e.id) continue;
    const at = Date.parse(e.time) || 0;
    if (e.event === 'prepared') { preparedBy.set(e.id, e.by || ''); continue; }
    if (e.event === 'asked the owner') {
      const ad = AD.has(e.connector);
      const over = ad && /limit|cap|most/i.test(e.result || '');
      if (owner && at >= since && !mine(e.by)) out.push({ id: `${e.id}-ask-${at}`, at: e.time, tone: 'todo', icon: ad ? 'wallet' : 'send', text: `${nameOf(e.by) || 'Someone'} asks you to approve ${over ? 'an ad over a limit' : ad ? 'an ad' : 'a post'}: ${e.summary || (ad ? 'an ad' : 'a post')}`, href: `#/activity?show=waiting&open=${e.id}` });
      continue;
    }
    // The owner sent back what a worker made (19 Dec 2026): that worker hears why.
    if (e.event === 'sent back') {
      if (at >= since && !owner && mine(preparedBy.get(e.id) || '')) out.push({ id: `${e.id}-back-${at}`, at: e.time, tone: 'bad', icon: 'undo-2', text: `Sent back: ${e.summary || 'a post'}${e.result && e.result !== 'No reason given.' ? `. ${e.result}` : ''}`, href: '#/posts' });
      continue;
    }
    if (at < since || !DONE[e.event]) continue;
    if (!owner && !mine(preparedBy.get(e.id) || '')) continue;
    const ad = AD.has(e.connector);
    const text = ad && e.event === 'done' ? `Ad started${nameOf(e.by) ? ` by ${nameOf(e.by)}` : ''}: ${e.summary || 'an ad'}` : ad && e.event === 'failed' ? `Ad did not start: ${e.summary || 'an ad'}` : {
      expired: `${cap(quote(e.summary))} ran out of time without an answer`,
      published: `Posted: ${e.summary || 'a post'}`,
      done: `Sent: ${e.summary || 'a message'}`,
      failed: `Did not go out: ${e.summary || 'a post'}`,
    }[e.event];
    out.push({ id: `${e.id}-${e.event}-${at}`, at: e.time, tone: DONE[e.event], icon: DONE[e.event] === 'bad' ? 'circle-alert' : 'check', text, href: `#/activity?open=${e.id}` });
  }
  // The owner hears when someone signs up and waits to be let in.
  for (const j of joining) {
    if (owner && !me.solo && j && j.id) out.push({ id: `join-${j.id}`, at: j.askedAt || new Date(now).toISOString(), tone: 'todo', icon: 'user-plus', text: `${j.name} asks to join the team`, href: '#/settings?team=1' });
  }
  // The owner hears when someone else changed the brand profile.
  for (const v of brand) {
    const at = Date.parse(v.at) || 0;
    if (owner && !me.solo && at >= since && v.version > 1 && nameOf(v.by) && !mine(v.by)) {
      out.push({ id: `brand-${v.id}`, at: v.at, tone: 'todo', icon: 'pen-line', text: `${nameOf(v.by)} changed the brand profile (version ${v.version})`, href: '#/profile?versions=1' });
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
