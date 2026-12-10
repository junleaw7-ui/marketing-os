// Business library: the facts a business has checked once, so the owner
// doesn't retype them in every brief and drafts don't guess them.
//
// Four sections:
//   facts     — things we can say, each with where it comes from
//   products  — name, who or what it is for, price, link, category, and
//               the media id of its photo (the Shop page shows these as a
//               catalogue)
//   contacts  — how to reach us (order WhatsApp, shop link, procurement,
//               investor relations ...)
//   answers   — standard answers to questions people often ask
//
// Kept per business: memory/library.json for the root profile (AP Hair),
// clients/<name>/library.json for each business (git-ignored with clients/*).
// Every item is the owner's own words: the server never writes one unless
// the owner typed or confirmed it on the dashboard.
const fs = require('fs');
const path = require('path');
const { writeSafe } = require('./safe-write');

// Products: a whole price list can be imported, so up to 300.
const LIMITS = { facts: 60, products: 300, contacts: 20, answers: 60 };
const FIELDS = {
  facts: { text: 300, source: 120 },
  products: { name: 120, for: 200, price: 60, link: 300, category: 60, image: 12 },
  contacts: { label: 80, value: 200 },
  answers: { question: 200, answer: 600 },
};
// The field an item cannot be saved without.
const REQUIRED = { facts: 'text', products: 'name', contacts: 'value', answers: 'answer' };
const SECTIONS = Object.keys(LIMITS);

const clean = (v, max) => String(v == null ? '' : v).replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);

function empty() {
  return { facts: [], products: [], contacts: [], answers: [], website: null, dismissed: [], updatedAt: null };
}

// Keeps only known sections and fields, trims every value, drops items
// missing their main field, and caps each list.
function normalise(input) {
  const out = empty();
  const src = input && typeof input === 'object' ? input : {};
  for (const section of SECTIONS) {
    const list = Array.isArray(src[section]) ? src[section] : [];
    for (const raw of list) {
      if (!raw || typeof raw !== 'object') continue;
      const item = {};
      for (const [field, max] of Object.entries(FIELDS[section])) item[field] = clean(raw[field], max);
      // A product photo is a Photos & videos id, nothing else.
      if (section === 'products' && !/^[a-f0-9]{12}$/.test(item.image)) item.image = '';
      if (!item[REQUIRED[section]]) continue;
      if (out[section].length < LIMITS[section]) out[section].push(item);
    }
  }
  if (input && typeof input.updatedAt === 'string') out.updatedAt = input.updatedAt;
  // Gaps the owner said need no answer (library-gaps.js).
  if (input && Array.isArray(input.dismissed)) out.dismissed = input.dismissed.map((d) => clean(d, 200)).filter(Boolean).slice(-200);
  // The website it was filled from, and when it was last read.
  const w = input && input.website;
  if (w && typeof w === 'object' && /^https?:\/\//i.test(String(w.url || ''))) {
    out.website = { url: clean(w.url, 300), readAt: typeof w.readAt === 'string' ? w.readAt.slice(0, 30) : null };
  }
  return out;
}

function createLibrary({ root, clientsDir }) {
  function fileFor(business) {
    if (!business) return path.join(root, 'memory', 'library.json');
    if (!/^[a-z0-9-]+$/.test(business)) throw new Error('Unknown business.');
    return path.join(clientsDir, business, 'library.json');
  }

  function get(business) {
    try {
      return normalise(JSON.parse(fs.readFileSync(fileFor(business), 'utf8')));
    } catch (err) {
      return empty();
    }
  }

  function save(business, input) {
    const lib = normalise(input);
    lib.updatedAt = new Date().toISOString();
    const file = fileFor(business);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    writeSafe(file, `${JSON.stringify(lib, null, 2)}\n`);
    return lib;
  }

  // Adds one item (e.g. from a [NEED: ...] the owner just filled in).
  // An item whose main field is already there is updated, not repeated.
  function add(business, section, item) {
    if (!SECTIONS.includes(section)) throw new Error('Unknown library section.');
    const lib = get(business);
    const [one] = normalise({ [section]: [item] })[section];
    if (!one) throw new Error('Nothing to save.');
    const keyOf = (x) => ({ facts: x.text, products: x.name, contacts: x.label || x.value, answers: x.question || x.answer }[section] || '').toLowerCase();
    const same = lib[section].findIndex((x) => keyOf(x) === keyOf(one));
    if (same >= 0) lib[section][same] = one;
    else if (lib[section].length >= LIMITS[section]) throw new Error(`The library holds at most ${LIMITS[section]} ${section}.`);
    else lib[section].push(one);
    return save(business, lib);
  }

  // Many items at once (a price list, website suggestions the owner ticked).
  // overwrite: an item with the same main field replaces the old one;
  // otherwise it is left as it was. Returns what happened to each.
  function addMany(business, section, items, { overwrite = true, website = null } = {}) {
    if (!SECTIONS.includes(section)) throw new Error('Unknown library section.');
    const lib = get(business);
    const keyOf = (x) => ({ facts: x.text, products: x.name, contacts: x.label || x.value, answers: x.question || x.answer }[section] || '').toLowerCase();
    const result = { added: 0, updated: 0, unchanged: 0, full: 0 };
    for (const one of normalise({ [section]: Array.isArray(items) ? items : [] })[section]) {
      const same = lib[section].findIndex((x) => keyOf(x) === keyOf(one));
      if (same >= 0) {
        if (overwrite) { lib[section][same] = one; result.updated += 1; } else result.unchanged += 1;
      } else if (lib[section].length >= LIMITS[section]) result.full += 1;
      else { lib[section].push(one); result.added += 1; }
    }
    if (website) lib.website = website;
    save(business, lib);
    return result;
  }

  function count(lib) {
    return SECTIONS.reduce((n, s) => n + lib[s].length, 0);
  }

  // The block added to every skill prompt for this business. Empty library:
  // a short line, so the model still knows where missing facts should go.
  function promptBlock(business) {
    const lib = get(business);
    const head = '--- BUSINESS LIBRARY (checked by the owner) ---';
    const tail = '--- END BUSINESS LIBRARY ---';
    if (!count(lib)) {
      return [head, 'Empty. Anything the brief and BRAND.md do not give (prices, links, contacts, product details) must be written as [NEED: what is missing] (exactly this form, not [name] or similar), never guessed.', tail].join('\n');
    }
    const lines = [
      head,
      'The owner checked everything below. You may use it without the brief repeating it, word for word for prices, links and contacts.',
      'Use only what the task needs; do not list the whole library in a draft. Anything needed that is not here, in the brief or in BRAND.md must be written as [NEED: what is missing] (exactly this form, not [name] or similar), never guessed.',
    ];
    if (lib.facts.length) {
      lines.push('', 'Facts we can say:');
      for (const f of lib.facts) lines.push(`- ${f.text}${f.source ? ` (source: ${f.source})` : ''}`);
    }
    if (lib.products.length) {
      lines.push('', 'Products and services:');
      for (const p of lib.products) {
        const bits = [p.category && `category ${p.category}`, p.for && `for ${p.for}`, p.price && `price ${p.price}`, p.link && `link ${p.link}`].filter(Boolean);
        lines.push(`- ${p.name}${bits.length ? `: ${bits.join('; ')}` : ''}`);
      }
    }
    if (lib.contacts.length) {
      lines.push('', 'How to reach us:');
      for (const c of lib.contacts) lines.push(`- ${c.label ? `${c.label}: ` : ''}${c.value}`);
    }
    if (lib.answers.length) {
      lines.push('', 'Standard answers:');
      for (const a of lib.answers) lines.push(`- Q: ${a.question || '(any)'}\n  A: ${a.answer}`);
    }
    lines.push(tail);
    return lines.join('\n');
  }

  // Prices in a draft ("RM59", "RM 1,200.00") that the library does not
  // hold. Only checked when the library lists prices at all; a brief can
  // still give a new price, so this is a warning for the owner, not a block.
  function unknownPrices(business, text) {
    const lib = get(business);
    const norm = (s) => s.replace(/[\s,]/g, '').replace(/\.00$/, '').toLowerCase();
    const known = new Set();
    for (const p of lib.products) for (const m of p.price.matchAll(/rm\s?[\d,]+(?:\.\d{1,2})?/gi)) known.add(norm(m[0]));
    for (const f of lib.facts) for (const m of f.text.matchAll(/rm\s?[\d,]+(?:\.\d{1,2})?/gi)) known.add(norm(m[0]));
    if (!known.size) return [];
    // \b: "rm" must start a word, so "confirm 012..." is not read as a price.
    const found = [...String(text || '').matchAll(/\brm\s?[\d,]*\d(?:\.\d{1,2})?/gi)].map((m) => m[0].trim());
    return [...new Set(found.filter((p) => !known.has(norm(p))))];
  }

  return { get, save, add, addMany, promptBlock, unknownPrices, SECTIONS, LIMITS };
}

// "[NEED: the order WhatsApp number]" → ["the order WhatsApp number"].
function needsIn(text) {
  return [...new Set([...String(text || '').matchAll(/\[NEED:\s*([^\]]{1,200})\]/gi)].map((m) => m[1].trim()))];
}

module.exports = { createLibrary, normalise, needsIn };
