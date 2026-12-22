// Business library and Shop: routes moved out of server.js on 20 Dec 2026, one file per
// area (an express.Router mounted where they were, so their order is the same).
// Shared state comes in `d`, read when a request arrives.
const express = require('express');
const LIBIMPORT = require('../library-import');
const SHOPLIB = require('../shop-catalogue');
const crypto = require('crypto');
const { libraryGaps } = require('../library-gaps');

module.exports = function libraryShopRoutes(d) {
  const router = express.Router();

  /* ---------- Business library ---------- */
  // Facts, products, contacts and standard answers the owner checked once
  // (library.js). Every skill run for the business reads them.
  router.get('/library', (req, res) => {
    const business = typeof req.query.client === 'string' ? req.query.client : '';
    if (!d.isKnownBusiness(business)) return res.status(400).json({ error: 'Unknown business.' });
    res.json(d.LIBRARY.get(business));
  });

  router.put('/library', (req, res) => {
    const { clientName, library } = req.body || {};
    const business = typeof clientName === 'string' ? clientName : '';
    if (!d.isKnownBusiness(business)) return res.status(400).json({ error: 'Unknown business.' });
    if (!library || typeof library !== 'object') return res.status(400).json({ error: 'Nothing to save.' });
    // The page does not send the website line back: keep it.
    const before = d.LIBRARY.get(business);
    // The Brand profile page does not send products (the Shop owns them): keep them.
    const saved = d.LIBRARY.save(business, {
      ...library,
      products: Array.isArray(library.products) ? library.products : before.products,
      website: library.website || before.website,
      dismissed: library.dismissed || before.dismissed,
    });
    d.logLine('invocations.log', `${new Date().toISOString()} library-save ${business || 'root'} SUCCESS`);
    res.json(saved);
  });

  /* ---------- What the library is missing (library-gaps.js) ---------- */
  router.get('/library/gaps', d.mediaRoute((business) => {
    const lib = d.LIBRARY.get(business);
    const counts = Object.fromEntries(d.LIBRARY.SECTIONS.map((s) => [s, lib[s].length]));
    return { counts, website: lib.website, gaps: libraryGaps({ outputDir: d.OUTPUT_DIR, business, lib }) };
  }, { write: false }));

  router.post('/library/gaps/dismiss', d.mediaRoute((business, body) => {
    const text = String(body.text || '').trim().slice(0, 200);
    if (!text) return { error: 'Nothing to dismiss.' };
    const lib = d.LIBRARY.get(business);
    d.LIBRARY.save(business, { ...lib, dismissed: [...(lib.dismissed || []), text] });
    return { ok: true };
  }));

  /* ---------- Library import: price list and website (library-import.js) ---------- */
  // Step 1 of the price list import: read the file and guess the heading row
  // and columns. Nothing is saved until the owner checks the rows.
  router.post('/library/import/sheet', d.mediaRoute((business, body) => {
    const buf = Buffer.from(String(body.data || '').replace(/^data:[^,]*,/, ''), 'base64');
    if (!buf.length) return { error: 'Pick a file first.' };
    if (buf.length > 10 * 1024 * 1024) return { error: 'That file is over 10 MB.' };
    let sheets;
    try { sheets = LIBIMPORT.readSheets(buf, body.name); } catch (err) { return { error: err.message }; }
    if (!sheets.length) return { error: 'That file has no rows.' };
    return {
      sheets: sheets.map((sh) => {
        const header = LIBIMPORT.guessHeader(sh.rows);
        return { name: sh.name, rows: sh.rows.slice(0, 400), truncated: sh.truncated, header, columns: LIBIMPORT.guessColumns(sh.rows[header] || []) };
      }),
      existing: d.LIBRARY.get(business).products.map((p) => p.name),
    };
  }));

  // Check step: the rows as products, with what is wrong with each.
  router.post('/library/import/preview', d.mediaRoute((business, body) => {
    const rows = Array.isArray(body.rows) ? body.rows.slice(0, 400).map((r) => (Array.isArray(r) ? r.slice(0, 30).map((c) => String(c == null ? '' : c)) : [])) : [];
    const map = body.map || {};
    const col = (k) => (Number.isInteger(map[k]) ? map[k] : -1);
    if (col('name') < 0) return { error: 'Pick the column with the product names.' };
    const header = Number.isInteger(body.header) ? body.header : 0;
    return { rows: LIBIMPORT.toProducts(rows, header, { name: col('name'), price: col('price'), for: col('for'), link: col('link'), category: col('category') }, { ringgit: body.ringgit !== false, existing: d.LIBRARY.get(business).products }) };
  }));

  // Last step: the rows the owner checked go in as products.
  router.post('/library/import/products', d.mediaRoute((business, body) => {
    const items = Array.isArray(body.items) ? body.items : [];
    if (!items.length) return { error: 'No rows to import.' };
    const out = d.LIBRARY.addMany(business, 'products', items, { overwrite: body.overwrite !== false });
    // Rows the check step could not use (no name): kept in Rows to fix.
    const problems = (Array.isArray(body.problems) ? body.problems : []).slice(0, 400).filter((r) => r && r.item && /No name/i.test(String(r.problem || '')));
    const kept = d.ISSUES.add(business, 'products', problems.map((r) => ({ row: r.row, values: { for: r.item.for, price: r.item.price, link: r.item.link, category: r.item.category }, problem: 'No product name' })), { file: String(body.fileName || '') });
    out.toFix = kept.added || 0;
    d.logLine('invocations.log', `${new Date().toISOString()} library-import-products ${business || 'root'} added=${out.added} updated=${out.updated} unchanged=${out.unchanged} full=${out.full}`);
    return out;
  }));

  // Website: read up to 5 pages, the assistant suggests items, and only those
  // quoting words really on the pages are shown for the owner to tick.
  const SITE_READING = new Set();
  router.post('/library/import/website/read', d.mediaRoute(async (business, body) => {
    if (SITE_READING.has(business)) return { error: 'Already reading the website. Wait a moment.' };
    SITE_READING.add(business);
    try {
      let pages;
      try { pages = await LIBIMPORT.readSite(String(body.url || '')); } catch (err) { return { error: err.message || 'Could not read that website.' }; }
      if (!pages.length) return { error: 'No text found on that page.' };
      const label = (d.resolveProfilePaths(business) || {}).label;
      const out = await d.askClaude(LIBIMPORT.sitePrompt(label, pages), 'library-website', business, { timeoutMs: d.READ_TIMEOUT_MS });
      const found = LIBIMPORT.parseSuggestions(out, pages);
      d.logLine('invocations.log', `${new Date().toISOString()} library-website-read ${business || 'root'} pages=${pages.length} facts=${found.facts.length} products=${found.products.length} contacts=${found.contacts.length} dropped=${found.dropped}`);
      return { url: pages[0].url, pages: pages.map((p) => p.url), ...found };
    } finally {
      SITE_READING.delete(business);
    }
  }));

  // The suggestions the owner ticked.
  router.post('/library/import/website/save', d.mediaRoute((business, body) => {
    let url = '';
    try { url = new URL(String(body.url || '')).href; } catch (e) { return { error: 'Read the website first.' }; }
    const website = { url, readAt: new Date().toISOString() };
    const totals = { added: 0, updated: 0 };
    for (const section of ['facts', 'products', 'contacts']) {
      const items = Array.isArray(body[section]) ? body[section] : [];
      const r = d.LIBRARY.addMany(business, section, items, { overwrite: true, website });
      totals.added += r.added; totals.updated += r.updated;
    }
    d.logLine('invocations.log', `${new Date().toISOString()} library-website-save ${business || 'root'} added=${totals.added} updated=${totals.updated}`);
    return totals;
  }));

  /* ---------- Shop: the products as a catalogue, and their sales (shop-catalogue.js) ---------- */
  const shopItemId = (name) => crypto.createHash('sha1').update(String(name || '').toLowerCase()).digest('hex').slice(0, 10);

  router.get('/shop', d.mediaRoute((b) => {
    const lib = d.LIBRARY.get(b);
    const sold = d.SHOP.unitsByItem(b);
    const items = lib.products.map((p) => ({ ...p, id: shopItemId(p.name), sold: sold[p.name] || null }));
    const categories = [...new Set(items.map((i) => i.category).filter(Boolean))].sort((x, y) => x.localeCompare(y));
    return { items, categories, checkedAt: lib.updatedAt || null };
  }, { write: false }));

  // "All still right": the owner looked over the prices and facts; the date
  // it shows (and Needs you's 90-day reminder) starts again.
  router.post('/library/checked', d.mediaRoute((b) => ({ checkedAt: d.LIBRARY.save(b, d.LIBRARY.get(b)).updatedAt })));

  // Add or change one item. `original` is its name before the edit.
  router.post('/shop/item', d.mediaRoute((b, body) => {
    const item = body.item && typeof body.item === 'object' ? body.item : null;
    if (!item || !String(item.name || '').trim()) return { error: 'Give the item a name.' };
    if (item.image && !d.MEDIA.isId(item.image)) return { error: 'That photo is not in Photos & videos.' };
    const lib = d.LIBRARY.get(b);
    const original = String(body.original || '').toLowerCase();
    const at = original ? lib.products.findIndex((p) => p.name.toLowerCase() === original) : -1;
    const clash = lib.products.findIndex((p) => p.name.toLowerCase() === String(item.name).trim().toLowerCase());
    if (clash >= 0 && clash !== at) return { error: 'Another item already has that name.' };
    if (at >= 0) lib.products[at] = { ...lib.products[at], ...item };
    else lib.products.push(item);
    const saved = d.LIBRARY.save(b, lib);
    d.logLine('invocations.log', `${new Date().toISOString()} shop-item ${b || 'root'} ${at >= 0 ? 'update' : 'add'}`);
    return { item: saved.products.find((p) => p.name.toLowerCase() === String(item.name).trim().toLowerCase()) };
  }));

  router.post('/shop/item/delete', d.mediaRoute((b, body) => {
    const lib = d.LIBRARY.get(b);
    const name = String(body.name || '').toLowerCase();
    const before = lib.products.length;
    lib.products = lib.products.filter((p) => p.name.toLowerCase() !== name);
    if (lib.products.length === before) return { error: 'That item is not in your shop.' };
    d.LIBRARY.save(b, lib);
    return { ok: true };
  }));

  // Photos, screenshots and PDFs the owner uploaded (files.js ids): the
  // assistant lists the items it can read, each with the words it read them
  // from. Nothing is saved here; the owner ticks what to keep.
  const SHOP_READING = new Set();
  router.post('/shop/read', d.mediaRoute(async (b, body) => {
    const ids = Array.isArray(body.files) ? body.files.map(String).slice(0, 8) : [];
    if (!ids.length) return { error: 'Add a photo, screenshot or file first.' };
    if (SHOP_READING.has(b)) return { error: 'Already reading your files. Wait a moment.' };
    const attached = d.FILES.forRun(b, ids);
    if (!attached.block) return { error: 'Those files are no longer here. Add them again.' };
    SHOP_READING.add(b);
    try {
      const label = (d.resolveProfilePaths(b) || {}).label;
      const cats = [...new Set(d.LIBRARY.get(b).products.map((p) => p.category).filter(Boolean))];
      const out = await d.askClaude(SHOPLIB.itemsPrompt(label, attached.block, cats), 'shop-read', b, { timeoutMs: d.READ_TIMEOUT_MS });
      const found = SHOPLIB.parseItems(out);
      const have = new Set(d.LIBRARY.get(b).products.map((p) => p.name.toLowerCase()));
      d.logLine('invocations.log', `${new Date().toISOString()} shop-read ${b || 'root'} files=${attached.names.length} items=${found.items.length} dropped=${found.dropped}`);
      return { items: found.items.map((i) => ({ ...i, inShop: have.has(i.name.toLowerCase()) })), dropped: found.dropped, files: attached.names };
    } finally {
      SHOP_READING.delete(b);
    }
  }));

  router.post('/shop/items/save', d.mediaRoute(async (b, body) => {
    const { items, photos, failed } = await d.shopItemsWithPhotos(b, Array.isArray(body.items) ? body.items : []);
    if (!items.length) return { error: 'Tick at least one item.' };
    return { ...d.LIBRARY.addMany(b, 'products', items, { overwrite: body.overwrite !== false }), photos, photosFailed: failed };
  }));

  // Sales reports: read the file, guess the heading row, the columns and
  // where it is from. Nothing is saved until the owner checks the rows.
  router.post('/shop/sales/sheet', d.mediaRoute((b, body) => {
    const buf = Buffer.from(String(body.data || '').replace(/^data:[^,]*,/, ''), 'base64');
    if (!buf.length) return { error: 'Pick a file first.' };
    if (buf.length > 15 * 1024 * 1024) return { error: 'That file is over 15 MB.' };
    let sheets;
    try { sheets = LIBIMPORT.readSheets(buf, body.name); } catch (err) { return { error: 'Pick the Excel (.xlsx) or CSV report you downloaded from Shopee, Lazada or your website.' }; }
    if (!sheets.length) return { error: 'That file has no rows.' };
    return {
      sheets: sheets.map((sh) => {
        const header = LIBIMPORT.guessHeader(sh.rows);
        const heads = sh.rows[header] || [];
        return { name: sh.name, rows: sh.rows.slice(0, 3000), truncated: sh.truncated || sh.rows.length > 3000, header, columns: SHOPLIB.guessSalesColumns(heads), channel: SHOPLIB.guessChannel(heads, body.name) };
      }),
    };
  }));

  router.post('/shop/sales/preview', d.mediaRoute((b, body) => {
    const rows = Array.isArray(body.rows) ? body.rows.slice(0, 3000).map((r) => (Array.isArray(r) ? r.slice(0, 60).map((c) => String(c == null ? '' : c)) : [])) : [];
    const map = body.map || {};
    const col = (k) => (Number.isInteger(map[k]) ? map[k] : -1);
    if (col('item') < 0) return { error: 'Pick the column with the item names.' };
    if (col('date') < 0) return { error: 'Pick the column with the order date.' };
    const header = Number.isInteger(body.header) ? body.header : 0;
    const channel = SHOPLIB.CHANNELS[body.channel] ? body.channel : 'other';
    const keys = ['date', 'item', 'variant', 'qty', 'amount', 'status', 'order'];
    return { lines: SHOPLIB.toSales(rows, header, Object.fromEntries(keys.map((k) => [k, col(k)])), channel) };
  }));

  router.post('/shop/sales/import', d.mediaRoute((b, body) => {
    const out = d.SHOP.importSales(b, { channel: body.channel, lines: body.lines, fileName: body.fileName });
    // Lines with no item, date or quantity: kept in Rows to fix (not the ones
    // whose status says they were not sold).
    if (!out.error) {
      const bad = (Array.isArray(body.lines) ? body.lines : []).filter((l) => l && l.skip && !l.notSold);
      const kept = d.ISSUES.add(b, 'sales', bad.map((l) => ({ row: l.row, values: { channel: body.channel, date: l.date, item: l.item, variant: l.variant, qty: l.qty || '', amount: l.amount == null ? '' : l.amount, order: l.order }, problem: l.problem })), { file: String(body.fileName || '') });
      out.toFix = kept.added || 0;
    }
    if (!out.error) d.logLine('invocations.log', `${new Date().toISOString()} shop-sales-import ${b || 'root'} ${body.channel} added=${out.added} repeated=${out.repeated}`);
    return out;
  }));

  router.post('/shop/sales/remove', d.mediaRoute((b, body) => d.SHOP.removeChannel(b, String(body.channel || ''))));

  router.get('/shop/sales', d.mediaRoute((b, body, req) => {
    const day = (v) => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : '');
    return d.SHOP.summary(b, { since: day(req.query.since), until: day(req.query.until) });
  }, { write: false }));

  // Facts to keep, read from the owner's brief after a draft (fact-extract.js).
  // They wait on the post card; Keep puts one in the library, No drops it.
  router.get('/library/suggested', d.mediaRoute((b, body, req) => ({
    items: d.FACTS.waiting(b, { taskId: typeof req.query.task === 'string' ? req.query.task.slice(0, 80) : '' })
      .map((x) => ({ id: x.id, text: x.text, at: x.at, taskId: x.taskId })),
  }), { write: false }));
  router.post('/library/suggested/:id', d.mediaRoute((b, body, req) => {
    const out = d.FACTS.decide(b, String(req.params.id).slice(0, 40), { keep: body.keep === true, text: typeof body.text === 'string' ? body.text : '' });
    if (!out.error) d.logLine('invocations.log', `${new Date().toISOString()} fact-${out.status} ${b || 'root'}`);
    return out;
  }));

  // One item, e.g. a [NEED: ...] the owner just filled in under a draft.
  router.post('/library/add', (req, res) => {
    const { clientName, section, item } = req.body || {};
    const business = typeof clientName === 'string' ? clientName : '';
    if (!d.isKnownBusiness(business)) return res.status(400).json({ error: 'Unknown business.' });
    try {
      const saved = d.LIBRARY.add(business, section, item);
      d.logLine('invocations.log', `${new Date().toISOString()} library-add ${business || 'root'} ${section} SUCCESS`);
      res.json(saved);
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  });

  return router;
};
