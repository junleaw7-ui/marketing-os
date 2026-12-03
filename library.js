// Business library: the facts a business has checked once, so the owner
// doesn't retype them in every brief and drafts don't guess them.
//
// Four sections:
//   facts     — things we can say, each with where it comes from
//   products  — name, who or what it is for, price, link
//   contacts  — how to reach us (order WhatsApp, shop link, procurement,
//               investor relations ...)
//   answers   — standard answers to questions people often ask
//
// Kept per business: memory/library.json for Pixel & Co.,
// clients/<name>/library.json for each business (git-ignored with clients/*).
// Every item is the owner's own words: the server never writes one unless
// the owner typed or confirmed it on the dashboard.
const fs = require('fs');
const path = require('path');

const LIMITS = { facts: 60, products: 80, contacts: 20, answers: 40 };
const FIELDS = {
  facts: { text: 300, source: 120 },
  products: { name: 120, for: 200, price: 60, link: 300 },
  contacts: { label: 80, value: 200 },
  answers: { question: 200, answer: 600 },
};
// The field an item cannot be saved without.
const REQUIRED = { facts: 'text', products: 'name', contacts: 'value', answers: 'answer' };
const SECTIONS = Object.keys(LIMITS);

const clean = (v, max) => String(v == null ? '' : v).replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);

function empty() {
  return { facts: [], products: [], contacts: [], answers: [], updatedAt: null };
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
      if (!item[REQUIRED[section]]) continue;
      if (out[section].length < LIMITS[section]) out[section].push(item);
    }
  }
  if (input && typeof input.updatedAt === 'string') out.updatedAt = input.updatedAt;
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
    fs.writeFileSync(file, `${JSON.stringify(lib, null, 2)}\n`);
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
        const bits = [p.for && `for ${p.for}`, p.price && `price ${p.price}`, p.link && `link ${p.link}`].filter(Boolean);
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
    const found = [...String(text || '').matchAll(/rm\s?[\d,]*\d(?:\.\d{1,2})?/gi)].map((m) => m[0].trim());
    return [...new Set(found.filter((p) => !known.has(norm(p))))];
  }

  return { get, save, add, promptBlock, unknownPrices, SECTIONS, LIMITS };
}

// "[NEED: the order WhatsApp number]" → ["the order WhatsApp number"].
function needsIn(text) {
  return [...new Set([...String(text || '').matchAll(/\[NEED:\s*([^\]]{1,200})\]/gi)].map((m) => m[1].trim()))];
}

module.exports = { createLibrary, normalise, needsIn };
