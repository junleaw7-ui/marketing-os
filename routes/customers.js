// Customers: routes moved out of server.js on 20 Dec 2026, one file per
// area (an express.Router mounted where they were, so their order is the same).
// Shared state comes in `d`, read when a request arrives.
const express = require('express');
const CUST = require('../customers');
const LIBIMPORT = require('../library-import');

module.exports = function customersRoutes(d) {
  const router = express.Router();

  // Bought from the owner's sales sheets (a customer column picked once).
  async function syncCustomerSales(business) {
    if (d.PREVIEW) return;
    try { d.CUSTOMERS.syncFromSales(business, await d.DASH.customerSales(business)); } catch (err) { d.logLine('errors.log', `[${new Date().toISOString()}] [customers from sales] ${err.message}`); }
  }
  router.get('/customers', d.mediaRoute(async (business) => {
    d.syncCustomers(business);
    const sales = await d.salesRows(business, { fresh: true });
    if (!d.PREVIEW) {
      try {
        d.CUSTOMERS.syncFromSales(business, sales);
        d.CUSTOMERS.syncCounts(business, { sales, messages: d.INBOX.list(business) });
      } catch (err) { d.logLine('errors.log', `[${new Date().toISOString()}] [customers from sales] ${err.message}`); }
    }
    const tags = d.DASH.topicsOf(business).tags;
    const contacts = d.CUSTOMERS.detailed(business, d.INBOX.list(business), { topicOf: (id) => tags[`m:${id}`] || '', sales });
    return { summary: { ...d.CUSTOMERS.summary(business), lost: contacts.filter((c) => c.lostHint).length }, contacts };
  }, { write: false }));
  // Customers who wrote these words in a message (the Customers search adds
  // them to the people matched by name, number or group). Read-only.
  router.get('/customers/search', d.mediaRoute((business, body, req) => d.RECORDS.search(business, String(req.query.q || '')), { write: false }));
  router.post('/customers/merge', d.mediaRoute((business, body) => d.CUSTOMERS.merge(business, String(body.keep || ''), String(body.other || ''))));

  const CUSTOMER_HINTS = {
    name: /name|nama|customer|salon|company|shop|姓名|名字|客户/i,
    phone: /phone|mobile|whatsapp|tel|hp|no\.?\s*telefon|电话|手机/i,
    email: /e-?mail|emel|邮箱|電郵/i,
    tags: /tag|group|type|category|kumpulan|jenis|类别|分组/i,
    agreed: /agree|consent|opt|subscribe|setuju|同意/i,
  };
  router.post('/customers/import/sheet', d.mediaRoute((business, body) => {
    const buf = Buffer.from(String(body.data || '').replace(/^data:[^,]*,/, ''), 'base64');
    if (!buf.length) return { error: 'Pick a file first.' };
    if (buf.length > 10 * 1024 * 1024) return { error: 'That file is over 10 MB.' };
    let sheets;
    try { sheets = LIBIMPORT.readSheets(buf, body.name); } catch (err) { return { error: err.message }; }
    if (!sheets.length) return { error: 'That file has no rows.' };
    return {
      sheets: sheets.map((sh) => {
        const header = LIBIMPORT.guessHeader(sh.rows);
        const heads = sh.rows[header] || [];
        const columns = {};
        const taken = new Set();
        for (const k of ['email', 'phone', 'agreed', 'tags', 'name']) {
          const i = heads.findIndex((h, idx) => !taken.has(idx) && CUSTOMER_HINTS[k].test(String(h || '')));
          columns[k] = i;
          if (i >= 0) taken.add(i);
        }
        return { name: sh.name, rows: sh.rows.slice(0, 5001), truncated: sh.truncated, header, columns };
      }),
    };
  }));

  const customerRows = (body) => {
    const rows = Array.isArray(body.rows) ? body.rows.slice(0, 5001) : [];
    const header = Number.isInteger(body.header) ? body.header : 0;
    const map = body.map || {};
    const cell = (r, k) => (Number.isInteger(map[k]) && map[k] >= 0 && Array.isArray(r) ? String(r[map[k]] == null ? '' : r[map[k]]).trim() : '');
    // row: the row number as the owner sees it in the sheet (for Rows to fix).
    return rows.slice(header + 1).map((r, k) => [r, header + 2 + k]).filter(([r]) => Array.isArray(r) && r.some((c) => String(c).trim())).map(([r, row]) => ({ row, name: cell(r, 'name'), phone: cell(r, 'phone'), email: cell(r, 'email'), tags: cell(r, 'tags'), agreed: cell(r, 'agreed') }));
  };

  router.post('/customers/import/preview', d.mediaRoute((business, body) => {
    const items = customerRows(body);
    const have = d.CUSTOMERS.list(business);
    let added = 0; let existing = 0; let skipped = 0; let agreed = 0; let stopped = 0;
    const sample = items.slice(0, 100).map((it) => {
      const phone = CUST.normalisePhone(it.phone);
      const email = CUST.normaliseEmail(it.email);
      const ok = phone || email;
      const old = ok && have.find((c) => (phone && c.phone === phone) || (email && c.email === email));
      const ag = body.allAgreed && CUST.parseAgreed(it.agreed) !== 'no' ? 'yes' : CUST.parseAgreed(it.agreed);
      return { name: it.name, phone: phone ? `+${phone}` : '', email, agreed: ag, status: !ok ? 'No phone or email: skipped' : old ? (old.stopped ? 'Already in, on the do-not-send list: stays there' : 'Already in your list') : 'New' };
    });
    for (const it of items) {
      const phone = CUST.normalisePhone(it.phone);
      const email = CUST.normaliseEmail(it.email);
      if (!phone && !email) { skipped += 1; continue; }
      const old = have.find((c) => (phone && c.phone === phone) || (email && c.email === email));
      if (old) { existing += 1; if (old.stopped) stopped += 1; } else added += 1;
      if ((body.allAgreed && CUST.parseAgreed(it.agreed) !== 'no') || CUST.parseAgreed(it.agreed) === 'yes') agreed += 1;
    }
    return { total: items.length, added, existing, skipped, agreed, stopped, sample };
  }));

  router.post('/customers/import', d.mediaRoute((business, body) => {
    const items = customerRows(body);
    if (!items.length) return { error: 'No rows to import.' };
    const out = d.CUSTOMERS.importMany(business, items, { overwrite: !!body.overwrite, allAgreed: !!body.allAgreed });
    // Rows with no phone or email that could be read: kept in Rows to fix.
    const bad = items.filter((it) => !CUST.normalisePhone(it.phone) && !CUST.normaliseEmail(it.email));
    const kept = d.ISSUES.add(business, 'customers', bad.map((it) => ({ row: it.row, values: { name: it.name, phone: it.phone, email: it.email, tags: it.tags, agreed: it.agreed }, problem: it.phone || it.email ? 'The phone or email could not be read' : 'No phone or email' })), { file: String(body.fileName || '') });
    d.logLine('invocations.log', `${new Date().toISOString()} customers-import ${business || 'root'} added=${out.added} updated=${out.updated} unchanged=${out.unchanged} skipped=${out.skipped}`);
    return { ...out, toFix: kept.added || 0 };
  }));

  /* ---------- Rows to fix (import-issues.js) ---------- */
  router.get('/issues', d.mediaRoute((b, body, req) => ({ issues: d.ISSUES.list(b, String(req.query.source || '')), counts: d.ISSUES.counts(b) }), { write: false }));
  router.post('/issues/:id/done', d.mediaRoute((b, body, req) => d.ISSUES.done(b, req.params.id, { by: d.who(req), fixed: body.fixed === true })));
  router.post('/issues/done-all', d.mediaRoute((b, body, req) => d.ISSUES.doneAll(b, String(body.source || ''), { by: d.who(req) })));

  router.post('/customers/add', d.mediaRoute((business, body) => {
    const out = d.CUSTOMERS.importMany(business, [body.contact || {}], { overwrite: true });
    if (out.skipped) return { error: 'Type a phone number (e.g. 012-345 6789) or an email.' };
    return out;
  }));
  router.post('/customers/update', d.mediaRoute((business, body) => d.CUSTOMERS.update(business, String(body.key || ''), body.changes || {})));
  router.post('/customers/delete', d.mediaRoute((business, body) => d.CUSTOMERS.remove(business, String(body.key || ''))));
  // A purchase added by hand (cash, walk-in, a sale on no sheet), and taking
  // one away. The count, money and usual gap are worked out again on the page.
  router.post('/customers/purchase', d.mediaRoute((business, body, req) => d.CUSTOMERS.addPurchase(business, String(body.key || ''), { day: body.day, amount: body.amount, note: body.note, by: d.memberName(req) })));
  router.post('/customers/purchase/delete', d.mediaRoute((business, body) => d.CUSTOMERS.removePurchase(business, String(body.key || ''), String(body.id || ''))));

  // Broadcast lists: who may get it, in lists of 256 for the WhatsApp
  // Business app. Names and counts only; the numbers go out only as a
  // contacts file the owner downloads.
  router.get('/customers/lists', d.mediaRoute((business, body, req) => {
    const out = d.CUSTOMERS.broadcastLists(business, { tag: String(req.query.tag || ''), channel: req.query.channel === 'email' ? 'email' : 'whatsapp' });
    return { ...out, lists: out.lists.map((l, i) => ({ n: i + 1, size: l.length, names: l.slice(0, 8).map((c) => c.name || `+${c.phone}`) })) };
  }, { write: false }));

  router.get('/customers/lists/:n.vcf', (req, res) => {
    const business = d.mediaBusiness(req.query.client);
    if (business === null) return res.status(400).send('Unknown business.');
    const out = d.CUSTOMERS.broadcastLists(business, { tag: String(req.query.tag || '') });
    const list = out.lists[Number(req.params.n) - 1];
    if (!list) return res.status(404).send('No such list.');
    const label = `${(d.resolveProfilePaths(business) || {}).label || 'Customers'} list ${req.params.n}${out.tag ? ` (${out.tag})` : ''}`;
    d.logLine('invocations.log', `${new Date().toISOString()} customers-vcf ${business || 'root'} list=${req.params.n} size=${list.length}`);
    res.setHeader('Content-Type', 'text/vcard; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="broadcast-list-${Number(req.params.n)}${out.tag ? `-${out.tag.replace(/[^a-z0-9]+/g, '-')}` : ''}.vcf"`);
    res.send(CUST.toVcf(list, label));
  });

  return router;
};
