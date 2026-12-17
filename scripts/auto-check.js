// Automatic checks on a draft, for evaluation (Studies A, E2, F).
//
// The rules the dashboard applied before an owner approves anything, as they
// were for the studies of 11 to 17 Dec 2026, with applyCharCounts() from
// server.js and LIBRARY.unknownPrices from library.js. They are kept as they
// were so the studies can be counted again the same way; the dashboard's own
// check has had more rules since (brand-check.js).
//
// Usage:
//   node scripts/auto-check.js <folder of .md/.txt outputs> [--business <folder>] [--skill <name>]
//   -> prints one CSV row per file
// Or require('./auto-check').check(text, { business, skill }).

const fs = require('fs');
const path = require('path');
const { createLibrary } = require('../library');

const ROOT = path.join(__dirname, '..');
const LIBRARY = createLibrary({ root: ROOT, clientsDir: path.join(ROOT, 'clients') });

const DAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const NARRATION = /^(reading|let me|i'll|i will|i'm going to|now (reading|checking|drafting)|checking|looking at|pulling|fetching|first,? i)\b.{0,160}$/i;

function brandPath(business) {
  return business ? path.join(ROOT, 'clients', business, 'BRAND.md') : path.join(ROOT, 'BRAND.md');
}

// Quoted terms under BRAND.md headings that mention avoid / no-go / never.
function avoidTerms(business) {
  try {
    const brand = fs.readFileSync(brandPath(business), 'utf8');
    const sections = brand.split(/\n(?=#{1,3} )/).filter((s) => /^#{1,3} .*(avoid|no-go|never)/i.test(s));
    return sections.flatMap((s) => [...s.matchAll(/["“]([^"”]{2,30})["”]/g)].map((m) => m[1]));
  } catch (err) {
    return [];
  }
}

function check(text, { business = '', skill = '', now = new Date(), brief = '' } = {}) {
  const t = String(text || '');
  const lower = t.toLowerCase();
  const found = [];

  // Lines labelled "(max N):" that run over N characters (applyCharCounts).
  let overLimit = 0;
  for (const m of t.matchAll(/^(.*?)\(max (\d+)\):[ \t]*(.+)$/gm)) {
    const clean = m[3].trim().replace(/\s*\(\d+\s*(?:chars?|characters)\)$/i, '');
    if (Array.from(clean).length > Number(m[2])) { overLimit += 1; found.push(`over ${m[2]}: ${clean.slice(0, 40)}`); }
  }

  // [NEED: ...] is the system asking for a missing fact: counted, not a fault.
  const needs = (t.match(/\[NEED[^\]]*\]/gi) || []).length;
  const placeholders = (t.match(/\[(your name|name|insert|tbc|todo)[^\]]*\]/gi) || []).length + (t.match(/\bTODO\b/g) || []).length;

  const claims = [...t.matchAll(/\b(best|no\.?\s?1|#1|most popular|guaranteed?|cheapest|number one)\b/gi)].map((m) => m[0]);
  const pressure = [...t.matchAll(/(limited slots|sells? out|hurry|last chance|act now|don't miss)/gi)].map((m) => m[0]);
  claims.forEach((c) => found.push(`claim: ${c}`));
  pressure.forEach((p) => found.push(`pressure: ${p}`));

  const broadcast = skill === 'newsletter-and-broadcast' || /broadcast/i.test(t.slice(0, 200));
  const noOptOut = broadcast && !/(STOP|unsubscribe|keluar|opt[- ]?out)/i.test(t) ? 1 : 0;
  if (noOptOut) found.push('no opt-out');

  let wrongWeekday = 0;
  const dayDate = /\b(mon|tue|wed|thu|fri|sat|sun)[a-z]*,?\s+(\d{1,2})(?:st|nd|rd|th)?\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b/gi;
  for (const m of t.matchAll(dayDate)) {
    const day = Number(m[2]);
    const month = MONTHS.indexOf(m[3].toLowerCase());
    let year = now.getFullYear();
    if (new Date(year, month, day + 1) < now) year += 1;
    const actual = new Date(year, month, day).getDay();
    if (DAYS[actual] !== m[1].toLowerCase()) { wrongWeekday += 1; found.push(`"${m[0]}" is a ${DAY_NAMES[actual]}`); }
  }

  const brandAvoid = avoidTerms(business).filter((term) => lower.includes(term.toLowerCase()));
  brandAvoid.forEach((w) => found.push(`avoid word: ${w}`));

  let unknownPrices = [];
  try { unknownPrices = LIBRARY.unknownPrices(business, t); } catch (err) { unknownPrices = []; }
  // A price the brief itself gives is known, like a library price.
  const amount = (p) => Number(String(p).replace(/[^0-9.]/g, ''));
  const briefPrices = [...String(brief).matchAll(/RM\s?(\d[\d,]*(?:\.\d+)?)/gi)].map((m) => amount(m[1]));
  unknownPrices = unknownPrices.filter((p) => !briefPrices.includes(amount(p)));
  unknownPrices.forEach((p) => found.push(`price not in library: ${p}`));

  const firstLines = t.split('\n').filter((l) => l.trim()).slice(0, 3);
  const narration = firstLines.filter((l) => NARRATION.test(l.trim())).length;
  if (narration) found.push('narration at top');

  const issues = overLimit + placeholders + claims.length + pressure.length + noOptOut + wrongWeekday + brandAvoid.length + unknownPrices.length + narration;
  return {
    overLimit, placeholders, claims: claims.length, pressure: pressure.length, noOptOut, wrongWeekday,
    brandAvoid: brandAvoid.length, unknownPrices: unknownPrices.length, narration, needs, issues,
    words: (t.match(/\S+/g) || []).length, found,
  };
}

const FIELDS = ['overLimit', 'placeholders', 'claims', 'pressure', 'noOptOut', 'wrongWeekday', 'brandAvoid', 'unknownPrices', 'narration', 'needs', 'issues', 'words'];

if (require.main === module) {
  const dir = process.argv[2];
  const arg = (n) => { const i = process.argv.indexOf(`--${n}`); return i > -1 ? process.argv[i + 1] : ''; };
  if (!dir || !fs.existsSync(dir)) {
    console.error('Usage: node scripts/auto-check.js <folder> [--business <folder>] [--skill <name>]');
    process.exit(1);
  }
  const csv = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  console.log(['file', ...FIELDS, 'found'].join(','));
  for (const f of fs.readdirSync(dir).filter((n) => /\.(md|txt)$/i.test(n)).sort()) {
    const r = check(fs.readFileSync(path.join(dir, f), 'utf8'), { business: arg('business'), skill: arg('skill') });
    console.log([csv(f), ...FIELDS.map((k) => r[k]), csv(r.found.join('; '))].join(','));
  }
}

module.exports = { check, FIELDS };
