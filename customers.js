// The business's customer list: who may get a WhatsApp broadcast or email.
//
// Follows listmonk's import (github.com/knadh/listmonk, subimporter): each
// contact carries whether they agreed to get updates, an import can update
// existing contacts (same phone or email) or leave them, and anyone who
// opts out goes on a do-not-send list that later imports never undo.
// The server never sends to this list: it only splits it into WhatsApp
// broadcast lists the owner saves on their phone (256 a list) and sends
// from the WhatsApp Business app.
//
// Personal data: kept per business on this computer only
// (memory/customers.json, clients/<name>/customers.json; git-ignored).
const fs = require('fs');
const path = require('path');
const { writeSafe } = require('./safe-write');
const { stageOf, foundOf } = require('./funnel');

const MAX = 5000;
const LIST_SIZE = 256; // WhatsApp Business app: contacts per broadcast list
const clean = (v, max) => String(v == null ? '' : v).replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);

// Malaysian numbers to one form: digits with the country code (60...).
function normalisePhone(raw) {
  let d = String(raw || '').replace(/[^\d+]/g, '');
  if (!d) return '';
  if (d.startsWith('+')) d = d.slice(1);
  else if (d.startsWith('00')) d = d.slice(2);
  else if (d.startsWith('0')) d = `60${d.slice(1)}`;
  else if (/^1\d{8,9}$/.test(d)) d = `60${d}`;
  return /^\d{8,15}$/.test(d) ? d : '';
}
const normaliseEmail = (raw) => {
  const e = String(raw || '').trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) && e.length <= 200 ? e : '';
};
function parseAgreed(raw) {
  const v = String(raw == null ? '' : raw).trim().toLowerCase();
  if (/^(y|yes|ya|true|1|agreed|setuju|是|同意)$/.test(v)) return 'yes';
  if (/^(n|no|tidak|false|0|不)$/.test(v)) return 'no';
  return 'unknown';
}
const tagsOf = (raw) => [...new Set(String(raw || '').split(/[,;/|]/).map((t) => clean(t, 40).toLowerCase()).filter(Boolean))].slice(0, 10);

function normaliseContact(c) {
  if (!c || typeof c !== 'object') return null;
  const phone = normalisePhone(c.phone);
  const email = normaliseEmail(c.email);
  if (!phone && !email) return null;
  return {
    name: clean(c.name, 100),
    phone,
    email,
    tags: Array.isArray(c.tags) ? tagsOf(c.tags.join(',')) : tagsOf(c.tags),
    agreed: ['yes', 'no', 'unknown'].includes(c.agreed) ? c.agreed : parseAgreed(c.agreed),
    stopped: c.stopped ? clean(c.stopped, 30) || new Date().toISOString() : '',
    addedAt: clean(c.addedAt, 30) || new Date().toISOString(),
    // How far they got and where they found the business (funnel.js).
    stage: stageOf(c.stage),
    stageAt: stageOf(c.stage) ? clean(c.stageAt, 30) : '',
    found: foundOf(c.found),
  };
}
const sameContact = (a, b) => (a.phone && a.phone === b.phone) || (a.email && a.email === b.email);

// Whether a broadcast may go to this contact: agreed, not stopped, and has
// a number (WhatsApp) or email.
const canGet = (c, channel = 'whatsapp') => c.agreed === 'yes' && !c.stopped && (channel === 'email' ? !!c.email : !!c.phone);

// A customer message that only says stop (any language we serve).
const isStop = (text) => /^\s*(stop|unsubscribe|berhenti|henti|stop all|停止|取消订阅)\s*[.!]*\s*$/i.test(String(text || ''));

function createCustomers({ root, clientsDir }) {
  function fileFor(business) {
    if (!business) return path.join(root, 'memory', 'customers.json');
    if (!/^[a-z0-9-]+$/.test(business)) throw new Error('Unknown business.');
    return path.join(clientsDir, business, 'customers.json');
  }
  function list(business) {
    try {
      const raw = JSON.parse(fs.readFileSync(fileFor(business), 'utf8'));
      return (Array.isArray(raw.contacts) ? raw.contacts : []).map(normaliseContact).filter(Boolean);
    } catch (e) { return []; }
  }
  function write(business, contacts) {
    const file = fileFor(business);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    writeSafe(file, `${JSON.stringify({ contacts, updatedAt: new Date().toISOString() }, null, 2)}\n`);
  }

  // Many contacts at once. overwrite: name, tags and agreed of an existing
  // contact (same phone or email) are updated; otherwise left alone.
  // A stopped contact stays stopped whatever the file says.
  function importMany(business, items, { overwrite = false, allAgreed = false } = {}) {
    const all = list(business);
    const out = { added: 0, updated: 0, unchanged: 0, skipped: 0, full: 0 };
    for (const raw of Array.isArray(items) ? items : []) {
      const c = normaliseContact({ ...raw, agreed: allAgreed && parseAgreed(raw.agreed) !== 'no' ? 'yes' : raw.agreed, stopped: '' });
      if (!c) { out.skipped += 1; continue; }
      const i = all.findIndex((x) => sameContact(x, c));
      if (i >= 0) {
        if (!overwrite) { out.unchanged += 1; continue; }
        const old = all[i];
        all[i] = { ...old, name: c.name || old.name, phone: old.phone || c.phone, email: old.email || c.email, tags: [...new Set([...old.tags, ...c.tags])].slice(0, 10), agreed: c.agreed === 'unknown' ? old.agreed : c.agreed };
        out.updated += 1;
      } else if (all.length >= MAX) out.full += 1;
      else { all.push(c); out.added += 1; }
    }
    write(business, all);
    return out;
  }

  function update(business, key, changes) {
    const all = list(business);
    const i = all.findIndex((c) => c.phone === key || c.email === key);
    if (i < 0) return { error: 'No such customer.' };
    const c = all[i];
    if (changes.agreed && ['yes', 'no', 'unknown'].includes(changes.agreed)) c.agreed = changes.agreed;
    if ('stopped' in changes) c.stopped = changes.stopped ? new Date().toISOString() : '';
    if ('tags' in changes) c.tags = tagsOf(Array.isArray(changes.tags) ? changes.tags.join(',') : changes.tags);
    if ('name' in changes) c.name = clean(changes.name, 100);
    if ('stage' in changes) {
      const st = stageOf(changes.stage);
      if (changes.stage && !st) return { error: 'Unknown stage.' };
      if (st !== c.stage) c.stageAt = st ? new Date().toISOString() : '';
      c.stage = st;
    }
    if ('found' in changes) {
      const f = foundOf(changes.found);
      if (changes.found && !f) return { error: 'Pick where they found you.' };
      c.found = f;
    }
    write(business, all);
    return { contact: c };
  }

  function remove(business, key) {
    const all = list(business);
    const left = all.filter((c) => c.phone !== key && c.email !== key);
    if (left.length === all.length) return { error: 'No such customer.' };
    write(business, left);
    return { ok: true };
  }

  // A "STOP" message from a number or email: on the do-not-send list.
  function stopFrom(business, { phone, email }) {
    const p = normalisePhone(phone);
    const e = normaliseEmail(email);
    const all = list(business);
    const hit = all.filter((c) => (p && c.phone === p) || (e && c.email === e));
    for (const c of hit) if (!c.stopped) c.stopped = new Date().toISOString();
    if (hit.length) write(business, all);
    return hit.length;
  }

  function summary(business) {
    const all = list(business);
    const tags = {};
    for (const c of all) for (const t of c.tags) tags[t] = (tags[t] || 0) + 1;
    return {
      total: all.length,
      agreed: all.filter((c) => c.agreed === 'yes' && !c.stopped).length,
      unknown: all.filter((c) => c.agreed === 'unknown' && !c.stopped).length,
      stopped: all.filter((c) => c.stopped).length,
      whatsapp: all.filter((c) => canGet(c, 'whatsapp')).length,
      email: all.filter((c) => canGet(c, 'email')).length,
      tags: Object.entries(tags).sort((a, b) => b[1] - a[1]).map(([tag, count]) => ({ tag, count })),
    };
  }

  // Who a broadcast may go to, split into WhatsApp broadcast lists.
  function broadcastLists(business, { tag = '', channel = 'whatsapp' } = {}) {
    const all = list(business);
    const people = all.filter((c) => canGet(c, channel) && (!tag || c.tags.includes(tag)));
    const lists = [];
    for (let i = 0; i < people.length; i += LIST_SIZE) lists.push(people.slice(i, i + LIST_SIZE));
    return {
      channel,
      tag,
      count: people.length,
      left: {
        notAgreed: all.filter((c) => (!tag || c.tags.includes(tag)) && !c.stopped && c.agreed !== 'yes').length,
        stopped: all.filter((c) => (!tag || c.tags.includes(tag)) && c.stopped).length,
      },
      lists: channel === 'whatsapp' ? lists : [people],
    };
  }

  // The customer a message came from (its email or number), as update's key; '' if none.
  function keyFor(business, { from = '', replyTo = '' } = {}) {
    const all = list(business);
    for (const raw of [replyTo, from]) {
      const e = normaliseEmail((String(raw || '').match(/[^\s<>"]+@[^\s<>"]+/) || [''])[0]);
      const p = normalisePhone(String(raw || '').replace(/[^\d+\s-]/g, ''));
      const hit = all.find((c) => (e && c.email === e) || (p && c.phone === p));
      if (hit) return hit.phone || hit.email;
    }
    return '';
  }

  return { list, importMany, update, remove, stopFrom, summary, broadcastLists, fileFor, keyFor };
}

// One list as a contacts file (vCard 3.0) the owner imports on their
// phone, so the broadcast list can be made from saved contacts.
function toVcf(contacts, label = '') {
  const esc = (s) => String(s || '').replace(/\\/g, '\\\\').replace(/([,;])/g, '\\$1');
  return contacts.map((c) => [
    'BEGIN:VCARD', 'VERSION:3.0',
    `FN:${esc(c.name || `+${c.phone}`)}`,
    c.phone ? `TEL;TYPE=CELL:+${c.phone}` : '',
    c.email ? `EMAIL:${esc(c.email)}` : '',
    label ? `NOTE:${esc(label)}` : '',
    'END:VCARD',
  ].filter(Boolean).join('\r\n')).join('\r\n') + '\r\n';
}

module.exports = { createCustomers, normalisePhone, normaliseEmail, parseAgreed, isStop, canGet, toVcf, LIST_SIZE };
