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
// Made from the Inbox (13 Dec 2026, the owner's choice after comparing
// Chatwoot, respond.io and OpenConduit): everyone who messages becomes a
// customer by themselves, with the app they used as where they found the
// business (Chatwoot keeps "the people who have ever messaged you, plus any
// list you upload"). How far they got moves by itself only from New to
// Talking when the business replies (respond.io puts a new contact in a
// default stage). Since 15 Dec 2026 (the owner's choice) the status also
// moves by itself, by fixed rules and never by a model: Bought (or Bought
// again) when the customer writes that they paid or ordered, or when their
// phone or email is on a row of the owner's sales sheet (a name alone is
// only suggested), and Lost after 30 days with no reply. A status only moves
// on something newer than its last change, so a person's own pick is never
// undone by older messages; each move keeps how it was made (stageBy) and
// why (stageWhy), and the person can change it back. The same name on two
// lines is offered as Merge?, never merged by itself.
//
// Personal data: kept per business on this computer only
// (memory/customers.json, clients/<name>/customers.json; git-ignored).
const fs = require('fs');
const path = require('path');
const { writeSafe } = require('./safe-write');
const { stageOf, foundOf, foundFromChannel } = require('./funnel');

const MAX = 5000;
const LIST_SIZE = 256; // WhatsApp Business app: contacts per broadcast list
const LOST_DAYS = 30;
const STAGE_BY = ['person', 'reply', 'chat', 'sales', 'quiet'];
// A customer saying they paid or ordered (English, Malay, Chinese).
const PAID_RE = /\b(i(?:'ve| have)? paid|paid already|already paid|have paid|payment (?:done|made|sent)|transferr?ed|bank(?:ed)? in|receipt attached|here(?:'s| is) the receipt|i(?:'ve| have)? ordered|order placed|placed (?:an|my|the) order|checked out|dah bayar|sudah bayar|telah bayar|dah transfer|sudah transfer|resit)\b|已付款|已经付款|付款了|已转账|转账了|已下单|下单了/i;
const DAY_MS = 86400000;
const DAY = 864e5;
// Someone known only by name on one app (an Instagram DM pasted in): no
// phone or email, so they never get a broadcast.
const HANDLE_RE = /^[a-z-]+:[^\s].{0,99}$/;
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
// A purchase typed in by a person (cash, walk-in, a sale on no sheet).
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
function normaliseBuy(b) {
  if (!b || typeof b !== 'object' || !DAY_RE.test(String(b.day || ''))) return null;
  const amount = b.amount === null || b.amount === undefined || b.amount === '' ? null : Number(b.amount);
  return {
    id: /^[a-z0-9]{6,16}$/.test(String(b.id || '')) ? b.id : Math.random().toString(36).slice(2, 10),
    day: b.day,
    amount: Number.isFinite(amount) && amount >= 0 ? Math.round(amount * 100) / 100 : null,
    note: clean(b.note, 120),
    by: clean(b.by, 60),
    at: clean(b.at, 30),
  };
}
const tagsOf = (raw) => [...new Set(String(raw || '').split(/[,;/|]/).map((t) => clean(t, 40).toLowerCase()).filter(Boolean))].slice(0, 10);

function normaliseContact(c) {
  if (!c || typeof c !== 'object') return null;
  const phone = normalisePhone(c.phone);
  const email = normaliseEmail(c.email);
  const handle = HANDLE_RE.test(String(c.handle || '')) ? clean(c.handle, 110) : '';
  if (!phone && !email && !handle) return null;
  return {
    name: clean(c.name, 100),
    phone,
    email,
    handle,
    apps: Array.isArray(c.apps) ? [...new Set(c.apps.map(foundOf).filter(Boolean))] : [],
    auto: Boolean(c.auto),
    note: clean(c.note, 500),
    tags: Array.isArray(c.tags) ? tagsOf(c.tags.join(',')) : tagsOf(c.tags),
    agreed: ['yes', 'no', 'unknown'].includes(c.agreed) ? c.agreed : parseAgreed(c.agreed),
    stopped: c.stopped ? clean(c.stopped, 30) || new Date().toISOString() : '',
    addedAt: clean(c.addedAt, 30) || new Date().toISOString(),
    // How far they got and where they found the business (funnel.js).
    stage: stageOf(c.stage),
    stageAt: stageOf(c.stage) ? clean(c.stageAt, 30) : '',
    // person | reply | chat | sales | quiet: what moved the status last.
    stageBy: STAGE_BY.includes(c.stageBy) ? c.stageBy : '',
    stageWhy: clean(c.stageWhy, 160),
    // A sales-sheet row with only their name: suggested, never set.
    boughtHint: clean(c.boughtHint, 160),
    found: foundOf(c.found),
    // Purchases added by hand on the customer's panel (19 Dec 2026).
    buys: Array.isArray(c.buys) ? c.buys.map(normaliseBuy).filter(Boolean).slice(-200) : [],
  };
}
const sameContact = (a, b) => (a.phone && a.phone === b.phone) || (a.email && a.email === b.email) || (a.handle && a.handle === b.handle);
const keyOf = (c) => c.phone || c.email || c.handle;
const hasKey = (c, key) => Boolean(key) && (c.phone === key || c.email === key || c.handle === key);

// Who sent an Inbox message: their name, number or email, the app it came
// on, and a handle when there is no number or email. null if nothing is known.
function personOf(m) {
  if (!m) return null;
  const from = String(m.from || '');
  const raw = `${m.replyTo || ''} ${from}`;
  const email = normaliseEmail((raw.match(/[^\s<>"(),;]+@[^\s<>"(),;]+/) || [''])[0]);
  let phone = '';
  if (m.source === 'whatsapp') phone = normalisePhone(m.replyTo || from);
  else if (!email) { const d = (raw.match(/\+?\d[\d\s-]{7,}\d/) || [''])[0]; phone = normalisePhone(d); }
  const app = foundOf(m.found) || foundFromChannel(m.source, m.channel);
  const name = clean(from.replace(/<[^>]*>/g, '').replace(/[^\s<>"(),;]+@[^\s<>"(),;]+/g, '').replace(/\+?\d[\d\s-]{7,}\d/g, '').replace(/["()]/g, '').replace(/^\s*[-,:;·|]+|[-,:;·|]+\s*$/g, ''), 100);
  const handle = !phone && !email && name ? `${app || 'other'}:${name.toLowerCase()}` : '';
  if (!phone && !email && !handle) return null;
  return { name, phone, email, handle, app };
}
const sentBy = (c) => (m) => { const p = personOf(m); return Boolean(p) && sameContact(c, p); };

// A sales-sheet row's buyer: a phone, an email, or (on a sheet marked as
// from Shopee, Lazada or another app, which hide phone numbers) that app's
// buyer name, matched like a pasted message's handle (app:name).
function rowBuyer(r) {
  const raw = String((r && r.who) || '').trim();
  const email = normaliseEmail(raw);
  const phone = email ? '' : normalisePhone(raw);
  const app = foundOf(r && r.app);
  const handle = !phone && !email && app && raw.length >= 2 ? `${app}:${clean(raw, 100).toLowerCase()}` : '';
  return { raw, email, phone, handle };
}
const rowMatches = (c, r) => {
  const b = rowBuyer(r);
  return Boolean((b.phone && c.phone === b.phone) || (b.email && c.email === b.email) || (b.handle && c.handle === b.handle));
};

// One customer's purchases, counted by fixed rules (19 Dec 2026, the owner's
// choice): one order is one purchase, so the lines of one order number on a
// sheet count once (amounts added up); a sheet with no order number counts
// one purchase a day. Purchases added by hand count as they are. A message
// saying they paid or ordered counts too, marked "from chat", unless a sheet
// or hand-added purchase is within 2 days of it. The usual gap is the middle
// one between buying days (2 purchases or more); they are due to buy again
// once 1.5 times that has passed (gaps under 7 days and purchases over a
// year old are left out).
const LIST = 20;
function purchasesOf(c, { sales = [], messages = [], now = Date.now(), all = false } = {}) {
  const groups = new Map();
  for (const r of sales) {
    if (!r || !DAY_RE.test(String(r.day || '')) || !rowMatches(c, r)) continue;
    const sheet = clean(r.sheet || 'your sales sheet', 60);
    const order = clean(r.order, 60);
    const k = order ? `o:${sheet}:${order.toLowerCase()}` : `d:${r.day}`;
    let g = groups.get(k);
    if (!g) { g = { day: r.day, from: 'sheet', sheet, order, amount: null }; groups.set(k, g); }
    else {
      if (r.day < g.day) g.day = r.day;
      if (!g.sheet.split(' · ').includes(sheet)) g.sheet = `${g.sheet} · ${sheet}`.slice(0, 120);
    }
    const amt = typeof r.amount === 'number' && Number.isFinite(r.amount) ? r.amount : null;
    if (amt !== null) g.amount = Math.round(((g.amount || 0) + amt) * 100) / 100;
  }
  const list = [...groups.values()];
  for (const b of c.buys || []) list.push({ id: b.id, day: b.day, from: 'person', amount: b.amount, note: b.note, by: b.by });
  const near = (day) => list.some((p) => Math.abs(Date.parse(p.day) - Date.parse(day)) <= 2 * DAY_MS);
  const paid = messages.filter((m) => m && m.source !== 'comment' && PAID_RE.test(String(m.text || '')) && sentBy(c)(m))
    .map((m) => ({ day: String(m.receivedAt || '').slice(0, 10), text: clean(m.text, 80), id: m.id }))
    .filter((m) => DAY_RE.test(m.day)).sort((a, b) => a.day.localeCompare(b.day));
  for (const m of paid) if (!near(m.day)) list.push({ day: m.day, from: 'chat', amount: null, text: m.text, message: m.id });
  list.sort((a, b) => b.day.localeCompare(a.day));
  const priced = list.filter((p) => p.amount !== null);
  const days = [...new Set(list.map((p) => p.day))].sort();
  const gaps = days.slice(1).map((d, i) => Math.round((Date.parse(d) - Date.parse(days[i])) / DAY_MS)).sort((a, b) => a - b);
  const usual = gaps.length ? gaps[Math.floor((gaps.length - 1) / 2)] : null;
  const last = list.length ? list[0].day : '';
  const sinceLast = last ? Math.floor((now - Date.parse(`${last}T00:00:00Z`)) / DAY_MS) : null;
  return {
    count: list.length,
    total: priced.length ? Math.round(priced.reduce((s, p) => s + p.amount, 0) * 100) / 100 : null,
    priced: priced.length,
    last,
    usual: usual && usual >= 7 ? usual : null,
    sinceLast,
    due: Boolean(usual && usual >= 7 && sinceLast !== null && sinceLast >= Math.ceil(usual * 1.5) && sinceLast <= 365),
    list: all ? list : list.slice(0, LIST),
    more: Math.max(0, list.length - LIST),
  };
}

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
    const i = all.findIndex((c) => hasKey(c, key));
    if (i < 0) return { error: 'No such customer.' };
    const c = all[i];
    if ('note' in changes) c.note = clean(changes.note, 500);
    if (changes.agreed && ['yes', 'no', 'unknown'].includes(changes.agreed)) c.agreed = changes.agreed;
    if ('stopped' in changes) c.stopped = changes.stopped ? new Date().toISOString() : '';
    if ('tags' in changes) c.tags = tagsOf(Array.isArray(changes.tags) ? changes.tags.join(',') : changes.tags);
    if ('name' in changes) c.name = clean(changes.name, 100);
    if ('stage' in changes) {
      const st = stageOf(changes.stage);
      if (changes.stage && !st) return { error: 'Unknown stage.' };
      if (st !== c.stage) c.stageAt = st ? new Date().toISOString() : '';
      c.stage = st;
      c.stageBy = st ? 'person' : '';
      c.stageWhy = '';
      c.boughtHint = '';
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
    const left = all.filter((c) => !hasKey(c, key));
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

  // The customer a message came from, as update's key; '' if none.
  function keyFor(business, message = {}) {
    const p = personOf(message);
    const hit = p && list(business).find((c) => sameContact(c, p));
    return hit ? keyOf(hit) : '';
  }

  // Customers from the Inbox (oldest message first). A new sender is added
  // as New, found on the app they used; a reply sent to someone at New moves
  // them to Talking. Nothing else is changed by itself. Writes only on change.
  function syncFromInbox(business, messages = [], { now = Date.now() } = {}) {
    const all = list(business);
    let changed = 0;
    const msgs = [...messages].sort((a, b) => String(a.receivedAt).localeCompare(String(b.receivedAt)));
    for (const m of msgs) {
      // A comment's writer joins only when they asked, want to buy or
      // complained (19 Dec 2026); praise and noise do not.
      if (m.source === 'comment' && !['question', 'buying', 'complaint'].includes(m.useful)) continue;
      const p = personOf(m);
      if (!p) continue;
      let c = all.find((x) => sameContact(x, p));
      if (!c) {
        if (all.length >= MAX) continue;
        c = normaliseContact({ name: p.name, phone: p.phone, email: p.email, handle: p.handle, apps: p.app ? [p.app] : [], found: p.app, stage: 'new', stageAt: m.receivedAt, agreed: 'unknown', auto: true, addedAt: m.receivedAt });
        if (!c) continue;
        all.push(c);
        changed += 1;
      } else {
        if (p.app && !c.apps.includes(p.app)) { c.apps.push(p.app); changed += 1; }
        if (!c.found && p.app) { c.found = p.app; changed += 1; }
        if (!c.name && p.name) { c.name = p.name; changed += 1; }
        if (!c.stage) { c.stage = 'new'; c.stageAt = m.receivedAt; changed += 1; }
      }
      const after = (iso) => (Date.parse(iso) || 0) > (Date.parse(c.stageAt) || 0) || (c.stage === 'new' && c.stageBy !== 'person');
      if (c.stage === 'new' && m.status === 'replied') { setStage(c, 'talking', m.repliedAt || m.updatedAt || m.receivedAt, 'reply', ''); changed += 1; }
      // They wrote that they paid or ordered: Bought, or Bought again when
      // they had bought before and this is at least a week later.
      if (PAID_RE.test(String(m.text || '')) && after(m.receivedAt)) {
        const again = ['bought', 'repeat'].includes(c.stage);
        if (!again || (Date.parse(m.receivedAt) || 0) - (Date.parse(c.stageAt) || 0) >= 7 * DAY_MS) {
          setStage(c, again ? 'repeat' : 'bought', m.receivedAt, 'chat', `They wrote: "${clean(m.text, 80)}"`);
          changed += 1;
        }
      }
    }
    // Talking with no word either way for 30 days: Lost.
    for (const c of all) {
      if (c.stage !== 'talking') continue;
      const mine = msgs.filter(sentBy(c));
      const quiet = Math.max(Date.parse(c.stageAt) || 0, ...mine.map((m) => Math.max(Date.parse(m.receivedAt) || 0, Date.parse(m.repliedAt) || 0)));
      if (quiet && now - quiet >= LOST_DAYS * DAY_MS) {
        setStage(c, 'lost', new Date(now).toISOString(), 'quiet', `No reply for ${LOST_DAYS} days`);
        changed += 1;
      }
    }
    if (changed) write(business, all);
    return { changed };
  }
  function setStage(c, stage, at, by, why) {
    c.stage = stage;
    c.stageAt = at || new Date().toISOString();
    c.stageBy = by;
    c.stageWhy = why;
    c.boughtHint = '';
  }

  // Rows of the owner's sales sheets that name a customer (the column is
  // picked once on Insights → Sales sheets): [{ who, day }]. A phone number
  // or email on a row newer than the status sets Bought (Bought again if
  // they had bought before, on a later day); a name alone is a suggestion.
  function syncFromSales(business, rows = []) {
    const all = list(business);
    let changed = 0;
    const sorted = [...rows].filter((r) => r && r.who && r.day).sort((a, b) => String(a.day).localeCompare(String(b.day)));
    for (const r of sorted) {
      const { raw, email, phone, handle } = rowBuyer(r);
      const at = `${r.day}T12:00:00.000Z`;
      const sheet = clean(r.sheet || 'your sales sheet', 60);
      const hit = (phone || email || handle) ? all.find((c) => rowMatches(c, r)) : null;
      if (hit) {
        if ((Date.parse(at) || 0) <= (Date.parse(hit.stageAt) || 0)) continue;
        const again = ['bought', 'repeat'].includes(hit.stage);
        setStage(hit, again ? 'repeat' : 'bought', at, 'sales', `On ${sheet}, ${r.day}`);
        changed += 1;
        continue;
      }
      if (phone || email || handle || raw.length < 3) continue;
      const named = all.filter((c) => c.name && c.name.trim().toLowerCase() === raw.toLowerCase());
      if (named.length !== 1) continue;
      const c = named[0];
      if (['bought', 'repeat'].includes(c.stage) || (Date.parse(at) || 0) <= (Date.parse(c.stageAt) || 0)) continue;
      const hint = `"${clean(raw, 40)}" bought on ${r.day} (${sheet})?`;
      if (c.boughtHint !== hint) { c.boughtHint = hint; changed += 1; }
    }
    if (changed) write(business, all);
    return { changed };
  }

  // The list as the Customers page shows it: each customer with their
  // messages, when they last wrote, their message topics (topicOf: message
  // id -> topic), a Lost hint and a Merge? hint.
  // Linked records (19 Dec 2026, a tester's "database" point): each customer
  // with their messages, what they want (needs, read by AI from their
  // messages, newest first per field, each linked to its message), their
  // comments and their purchases from the owner's sales sheets.
  const NEED_KEYS = ['product', 'problem', 'budget', 'question', 'when'];
  function detailed(business, messages = [], { topicOf = () => '', sales = [], now = Date.now() } = {}) {
    const all = list(business);
    const firstByName = {};
    return all.map((c) => {
      const mine = messages.filter(sentBy(c)).sort((a, b) => String(b.receivedAt).localeCompare(String(a.receivedAt)));
      const last = mine[0];
      const replied = mine.map((m) => Date.parse(m.repliedAt) || 0).reduce((a, b) => Math.max(a, b), 0);
      const lastAt = last ? Date.parse(last.receivedAt) || 0 : 0;
      const quiet = Math.max(lastAt, replied, Date.parse(c.stageAt) || 0);
      const topics = [...new Set(mine.map((m) => topicOf(m.id)).filter(Boolean))].slice(0, 5);
      const nameKey = c.name.trim().toLowerCase();
      let mergeWith = '';
      if (nameKey.length >= 3) {
        const other = firstByName[nameKey];
        const clash = other && ((other.phone && c.phone && other.phone !== c.phone) || (other.email && c.email && other.email !== c.email));
        if (other && !clash) mergeWith = keyOf(other);
        else if (!other) firstByName[nameKey] = c;
      }
      const needs = {};
      for (const m of mine) for (const k of NEED_KEYS) if (!needs[k] && m.needs && m.needs[k]) needs[k] = { text: clean(m.needs[k], 200), from: m.id, at: m.receivedAt };
      const { list: purchases, ...bought } = purchasesOf(c, { sales, messages: mine, now });
      return {
        ...c,
        key: keyOf(c),
        needs,
        purchases,
        bought,
        comments: mine.filter((m) => m.source === 'comment').slice(0, 10).map((m) => ({ id: m.id, at: m.receivedAt, text: clean(m.text, 200), useful: m.useful || '', link: (m.post && m.post.link) || '' })),
        lastAt: last ? last.receivedAt : '',
        lastText: last ? clean(last.text, 140) : '',
        count: mine.length,
        topics,
        lostHint: c.stage === 'talking' && quiet > 0 && now - quiet >= LOST_DAYS * DAY,
        mergeWith,
        messages: mine.slice(0, 20).map((m) => ({ id: m.id, at: m.receivedAt, channel: m.channel, text: clean(m.text, 400), status: m.status, topic: topicOf(m.id), understood: m.understood || '', ai: (m.auto && m.auto.state) || '' })),
      };
    });
  }

  // Every customer's purchases as one flat list (Insights' From seen to
  // sold counts the customers who bought in a range): [{ key, day, from }].
  function allPurchases(business, { sales = [], messages = [], now = Date.now() } = {}) {
    const out = [];
    for (const c of list(business)) {
      const mine = messages.filter(sentBy(c));
      const b = purchasesOf(c, { sales, messages: mine, now });
      const full = b.more ? purchasesOf(c, { sales, messages: mine, now, all: true }).list : b.list;
      for (const p of full) out.push({ key: keyOf(c), day: p.day, from: p.from });
    }
    return out;
  }

  // Two or more purchases counted (sheets, chat, by hand) and still at
  // Bought: Bought again. Never over a status a person picked.
  function syncCounts(business, { sales = [], messages = [], now = Date.now() } = {}) {
    const all = list(business);
    let changed = 0;
    for (const c of all) {
      if (c.stage !== 'bought' || c.stageBy === 'person') continue;
      const b = purchasesOf(c, { sales, messages, now });
      if (b.count < 2) continue;
      setStage(c, 'repeat', new Date(now).toISOString(), c.stageBy || 'sales', `${b.count} purchases counted, last on ${b.last}`);
      changed += 1;
    }
    if (changed) write(business, all);
    return { changed };
  }

  // A purchase added by hand (cash, walk-in, a sale on no sheet): it counts
  // like a sheet's, and sets Bought (Bought again if they had bought).
  function addPurchase(business, key, { day, amount, note, by } = {}, { now = Date.now() } = {}) {
    const all = list(business);
    const c = all.find((x) => hasKey(x, key));
    if (!c) return { error: 'No such customer.' };
    const d = String(day || '').slice(0, 10);
    if (!DAY_RE.test(d) || Number.isNaN(Date.parse(d))) return { error: 'Pick the day they bought.' };
    if (Date.parse(d) > now + DAY_MS) return { error: 'That day has not come yet.' };
    if (d < '2000-01-01') return { error: 'Pick the day they bought.' };
    const raw = amount === undefined || amount === null ? '' : String(amount).replace(/^\s*rm\s*/i, '').replace(/,/g, '').trim();
    const amt = raw === '' ? null : Number(raw);
    if (amt !== null && (!Number.isFinite(amt) || amt < 0 || amt > 10000000)) return { error: 'Type the amount as a number, e.g. 45.90, or leave it empty.' };
    if (c.buys.length >= 200) return { error: 'This customer has 200 purchases added by hand already.' };
    const b = normaliseBuy({ day: d, amount: amt, note, by, at: new Date(now).toISOString() });
    c.buys.push(b);
    const again = ['bought', 'repeat'].includes(c.stage);
    c.stage = again ? 'repeat' : 'bought';
    c.stageAt = new Date(now).toISOString();
    c.stageBy = 'person';
    c.stageWhy = `Bought on ${d}, added by hand`;
    c.boughtHint = '';
    write(business, all);
    return { contact: c, purchase: b };
  }
  function removePurchase(business, key, id) {
    const all = list(business);
    const c = all.find((x) => hasKey(x, key));
    if (!c) return { error: 'No such customer.' };
    const left = c.buys.filter((b) => b.id !== id);
    if (left.length === c.buys.length) return { error: 'That purchase is not here.' };
    c.buys = left;
    write(business, all);
    return { contact: c };
  }

  // Customers due to buy again (Needs you): bought 2 or more times, and 1.5
  // times their usual gap has passed. Not those on the do-not-send list.
  function dueAgain(business, { sales = [], messages = [], now = Date.now() } = {}) {
    return list(business).filter((c) => !c.stopped).map((c) => {
      const b = purchasesOf(c, { sales, messages, now });
      return b.due ? { key: keyOf(c), name: c.name || (c.phone ? `+${c.phone}` : c.email) || c.handle.split(':').slice(1).join(':'), usual: b.usual, sinceLast: b.sinceLast, last: b.last } : null;
    }).filter(Boolean).sort((a, b) => (b.sinceLast / b.usual) - (a.sinceLast / a.usual));
  }

  // Two lines that are the same person: one line keeps both numbers,
  // emails, groups and apps. The other line goes.
  const ORDER = ['', 'lost', 'new', 'talking', 'bought', 'repeat'];
  function merge(business, keepKey, otherKey) {
    const all = list(business);
    const a = all.find((c) => hasKey(c, keepKey));
    const b = all.find((c) => hasKey(c, otherKey));
    if (!a || !b || a === b) return { error: 'No such customer.' };
    if ((a.phone && b.phone && a.phone !== b.phone) || (a.email && b.email && a.email !== b.email)) return { error: 'They have different numbers or emails, so they are not merged.' };
    a.name = a.name || b.name;
    a.phone = a.phone || b.phone;
    a.email = a.email || b.email;
    a.handle = a.handle || b.handle;
    a.tags = [...new Set([...a.tags, ...b.tags])].slice(0, 10);
    a.apps = [...new Set([...a.apps, ...b.apps])];
    a.agreed = a.agreed === 'no' || b.agreed === 'no' ? 'no' : a.agreed === 'yes' || b.agreed === 'yes' ? 'yes' : 'unknown';
    a.stopped = a.stopped || b.stopped;
    if (ORDER.indexOf(b.stage) > ORDER.indexOf(a.stage)) { a.stage = b.stage; a.stageAt = b.stageAt; }
    a.found = a.found || b.found;
    a.note = [a.note, b.note].filter(Boolean).join(' · ').slice(0, 500);
    a.addedAt = [a.addedAt, b.addedAt].sort()[0];
    a.buys = [...a.buys, ...b.buys].slice(-200);
    // A known person's handle stays, so their pasted messages still match.
    write(business, all.filter((c) => c !== b));
    return { contact: a };
  }

  return { list, importMany, update, remove, stopFrom, summary, broadcastLists, fileFor, keyFor, syncFromInbox, syncFromSales, detailed, merge, addPurchase, removePurchase, dueAgain, syncCounts, allPurchases };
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

module.exports = { createCustomers, personOf, sameContact, keyOf, purchasesOf, rowBuyer, LOST_DAYS, PAID_RE, normalisePhone, normaliseEmail, parseAgreed, isStop, canGet, toVcf, LIST_SIZE };
