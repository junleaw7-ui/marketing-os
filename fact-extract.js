// Facts to keep, from the owner's own brief (22 Dec 2026, the owner's choice
// after comparing open-source agent memory: mem0 pulls the lasting facts out
// when something is saved; Letta keeps standing knowledge always in the
// prompt instead of searching for it).
//
// After a draft is written, a small model (taskModels "fact-extract",
// Haiku 5.5) reads the brief once and lists facts about the business that
// stay true for later posts: opening hours, a regular workshop, where to
// park, delivery areas, how to order. Fixed rules then drop anything that is
// not the owner's own words, holds a number not in the brief, is a price or
// a one-time offer, promises a result, or is already in the library. What is
// left waits on the post card; only a person's Keep puts it in the Business
// library, which every draft reads as written (no search needed). Nothing is
// kept by itself.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { writeSafe } = require('./safe-write');

const MAX_FACTS = 3;
const MIN_BRIEF = 30;
const KEEP_DAYS = 30;

// A one-time offer must not become a standing fact (the past-offer rule of
// 18 Dec 2026): prices live in the Shop, offers in their own brief.
const OFFER = /(\brm\s?\d|\d\s?%|\bdiscount|\bdiskaun|\bpromo|\bsale\b|\boffer\b|\btawaran|\bvoucher|\bbaucar|\bcode\b|\bkod\b|free gift|hadiah percuma|优惠|折扣|促销|打折|买一送一|特价)/i;
const PROMISE = /(\bcure|\bguarantee|\b100\s?%|\bsembuh|\bjamin|保证|治愈|根治|\bpermanent)/i;

const digitsOf = (s) => (String(s).match(/\d+(?:[.,:]\d+)*/g) || []).map((n) => n.replace(/[.,:]/g, ''));
// Words for the overlap check: Latin words of 3+ letters, and each Chinese
// character on its own.
function tokens(s) {
  const t = String(s).toLowerCase();
  return [...(t.match(/[a-z\u00c0-\u024f]{3,}/g) || []), ...(t.match(/[\u4e00-\u9fff]/g) || [])];
}
const STOP = new Set(['the', 'and', 'for', 'our', 'you', 'your', 'are', 'with', 'that', 'this', 'from', 'has', 'have', 'dan', 'yang', 'untuk', 'kami', 'ini', 'itu', 'dengan', 'kita']);

function buildAsk({ brief, known = [] }) {
  return [
    'You read a short brief that a small business owner wrote for one marketing post.',
    'List facts about the business itself that will stay true for later posts: opening hours (holiday hours too), a regular event and when it runs, where customers can park, delivery areas, how to order, a policy, an account name, or a rule the owner sets for every post (a line that must be shown, something never to say).',
    'Do NOT list: anything only about this one post, prices, discounts, offers, vouchers or a one-time date, product claims or results, or anything the brief does not say.',
    "Write each fact as one short sentence in the brief's own language, using the brief's own words. Do not translate and do not add anything.",
    `At most ${MAX_FACTS} facts. If there is none, reply [].`,
    'Reply with ONLY a JSON array of strings.',
    ...(known.length ? ['', 'Already known (do not repeat):', ...known.slice(0, 40).map((k) => `- ${k}`)] : []),
    '',
    '--- BRIEF ---',
    String(brief || '').slice(0, 2000),
    '--- END BRIEF ---',
  ].join('\n');
}

function jsonArray(text) {
  const m = String(text || '').match(/\[[\s\S]*\]/);
  if (!m) return [];
  try { const v = JSON.parse(m[0]); return Array.isArray(v) ? v : []; } catch (err) { return []; }
}

// The fixed rules. Returns [{ text }], at most MAX_FACTS.
function readFacts(text, { brief = '', known = [] } = {}) {
  const briefDigits = new Set(digitsOf(brief));
  const briefWords = new Set(tokens(brief));
  const have = known.map((k) => String(k).toLowerCase().replace(/\s+/g, ' ').trim());
  const out = [];
  for (const raw of jsonArray(text)) {
    const fact = String(typeof raw === 'string' ? raw : (raw && (raw.fact || raw.text)) || '').replace(/\s+/g, ' ').trim();
    if (fact.length < 8 || fact.length > 200) continue;
    if (OFFER.test(fact) || PROMISE.test(fact)) continue;
    if (digitsOf(fact).some((n) => !briefDigits.has(n))) continue;
    // Mostly the owner's own words: at least half of the fact's words are in the brief.
    const words = tokens(fact).filter((w) => !STOP.has(w));
    if (!words.length || words.filter((w) => briefWords.has(w)).length / words.length < 0.5) continue;
    const low = fact.toLowerCase();
    if (have.some((k) => k && (k.includes(low) || low.includes(k)))) continue;
    if (out.some((f) => f.text.toLowerCase() === low)) continue;
    out.push({ text: fact });
    if (out.length >= MAX_FACTS) break;
  }
  return out;
}

// Waiting suggestions, one file per business beside its library.json.
function createFactSuggestions({ root, clientsDir, library, now = () => new Date() }) {
  function fileFor(business) {
    if (!business) return path.join(root, 'memory', 'fact-suggestions.json');
    if (!/^[a-z0-9-]+$/.test(business)) throw new Error('Unknown business.');
    return path.join(clientsDir, business, 'fact-suggestions.json');
  }
  function load(business) {
    try { const d = JSON.parse(fs.readFileSync(fileFor(business), 'utf8')); return Array.isArray(d.items) ? d : { items: [], briefs: [] }; } catch (err) { return { items: [], briefs: [] }; }
  }
  function save(business, d) {
    const cut = now().getTime() - KEEP_DAYS * 86400000;
    const items = d.items.filter((x) => x.status === 'waiting' || Date.parse(x.at) > cut);
    const file = fileFor(business);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    writeSafe(file, `${JSON.stringify({ items, briefs: (d.briefs || []).slice(-200) }, null, 2)}\n`);
  }
  const hashOf = (brief) => crypto.createHash('sha256').update(String(brief).trim().toLowerCase()).digest('hex').slice(0, 16);
  const known = (business) => library.get(business).facts.map((f) => f.text);

  // Whether a brief is worth one small run: long enough, and not read before.
  function wants(business, brief) {
    if (String(brief || '').trim().length < MIN_BRIEF) return false;
    return !(load(business).briefs || []).includes(hashOf(brief));
  }

  // ask(prompt) -> the model's text. Returns the suggestions kept.
  async function extract(business, { brief, taskId = '' }, ask) {
    if (!wants(business, brief)) return [];
    const k = known(business);
    const facts = readFacts(await ask(buildAsk({ brief, known: k })), { brief, known: k });
    const d = load(business);
    d.briefs = [...(d.briefs || []), hashOf(brief)];
    const at = now().toISOString();
    const added = facts
      .filter((f) => !d.items.some((x) => x.status === 'waiting' && x.text.toLowerCase() === f.text.toLowerCase()))
      .map((f) => ({ id: crypto.randomBytes(6).toString('hex'), text: f.text, taskId: String(taskId || '').slice(0, 80), brief: String(brief).slice(0, 300), at, status: 'waiting' }));
    d.items.push(...added);
    save(business, d);
    return added;
  }

  function waiting(business, { taskId = '' } = {}) {
    return load(business).items.filter((x) => x.status === 'waiting' && (!taskId || x.taskId === taskId));
  }

  // keep: put it in the library (the person may have edited the words first).
  function decide(business, id, { keep, text } = {}) {
    const d = load(business);
    const item = d.items.find((x) => x.id === id && x.status === 'waiting');
    if (!item) return { error: 'This suggestion is no longer waiting.' };
    if (keep) {
      const words = String(text || item.text).replace(/\s+/g, ' ').trim().slice(0, 300);
      if (!words) return { error: 'Type the fact first.' };
      library.add(business, 'facts', { text: words, source: `Owner's brief, ${item.at.slice(0, 10)}` });
      item.text = words;
    }
    item.status = keep ? 'kept' : 'skipped';
    item.decidedAt = now().toISOString();
    save(business, d);
    return { ok: true, status: item.status };
  }

  return { wants, extract, waiting, decide, hashOf };
}

module.exports = { buildAsk, readFacts, createFactSuggestions, MAX_FACTS, MIN_BRIEF };
