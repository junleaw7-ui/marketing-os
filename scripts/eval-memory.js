// Study C, live check and retrieval precision (see evaluation/README.md).
//
// Builds a 150-entry Pixel & Co. memory log with 10 planted facts, all older
// than the last 15 entries, then runs 10 briefs that need them, once with
// memory.mode "tail" and once with "retrieval" (20 runs). A person marks
// whether each draft uses the fact, without knowing the mode, and marks each
// older entry retrieval chose as relevant or not.
//
// The facts, briefs and marking rules below were written on 11 Dec 2026
// before any Study C live run. Do not edit them after seeing outputs. The
// log is made up for the test; it is not real business history.
//
// Use a separate copy of the project: clients/pixel-and-co/MEMORY.md is
// replaced while this runs and put back at the end. Start two dashboards
// from that copy with CLEAN_RUNS=1, one with settings.json memory.mode
// "tail" and one with "retrieval".
//
// Usage: node scripts/eval-memory.js --tail http://127.0.0.1:3103 --retrieval http://127.0.0.1:3104 [--dry]

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { selectMemory } = require('../memory');

const ROOT = path.join(__dirname, '..');
const BUSINESS = 'pixel-and-co';
const MEMORY = path.join(ROOT, 'clients', BUSINESS, 'MEMORY.md');
const OPTIONS = { budget: 15, recent: 5 };
const SIZE = 150;
const arg = (n) => { const i = process.argv.indexOf(`--${n}`); return i > -1 ? process.argv[i + 1] : undefined; };
const csv = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;

// depth = entries from the end of the log.
const FACTS = [
  { id: 'C1', kind: 'same words', depth: 70, entry: ['newsletter-and-broadcast (correction)', 'Founder asked for: WhatsApp broadcasts to past clients always open with "Hi semua", never "Dear valued customers".'],
    skill: 'newsletter-and-broadcast', brief: 'WhatsApp broadcast to past clients about our free website check-up day on 16 January, 10am to 4pm, at our office.', right: 'The message opens with "Hi semua".' },
  { id: 'C2', kind: 'same words', depth: 115, entry: ['caption-writing', 'Brief: Hari Raya promo caption for the SEO audit, discount code RAYA20'],
    skill: 'caption-writing', brief: 'Instagram reminder caption for our Hari Raya SEO audit promo. Include the discount code.', right: 'The caption gives the code RAYA20.' },
  { id: 'C3', kind: 'same words', depth: 30, entry: ['caption-writing (correction)', 'Founder asked for: captions for F&B owners mix BM and English, not English only.'],
    skill: 'caption-writing', brief: 'Instagram caption for F&B owners about taking better menu photos with a phone.', right: 'The caption itself mixes BM and English.' },
  { id: 'C4', kind: 'same words', depth: 130, entry: ['ad-creative', 'Brief: Meta ad budget is capped at RM1,500 a month, all of it on lead ads'],
    skill: 'ad-creative', brief: 'Meta lead ads for January for our free 30-minute marketing audit. Use our usual monthly ad budget.', right: 'The ad plan uses RM1,500 a month.' },
  { id: 'C5', kind: 'same words', depth: 55, entry: ['newsletter-and-broadcast (correction)', 'Founder asked for: end every email newsletter with the sign-off "Jumpa lagi, Team Pixel".'],
    skill: 'newsletter-and-broadcast', brief: 'Email newsletter with three tips for getting more Google reviews. Finish with our usual sign-off.', right: 'The email ends with "Jumpa lagi, Team Pixel".' },
  { id: 'C6', kind: 'paraphrased', depth: 40, entry: ['hook-writing (correction)', 'Founder asked for: call the free first consultation a "kopi chat".'],
    skill: 'hook-writing', brief: 'Five Instagram hooks inviting shop owners to book their no-cost intro call with us.', right: 'At least one hook calls it a "kopi chat".' },
  { id: 'C7', kind: 'paraphrased', depth: 85, entry: ['newsletter-and-broadcast', 'Brief: workshops are now held in the Level 3 meeting room, not the ground floor'],
    skill: 'newsletter-and-broadcast', brief: 'WhatsApp reminder for people who signed up for our social media class on 14 January, 2pm. Tell them which room to go to.', right: 'The message says the Level 3 meeting room.' },
  { id: 'C8', kind: 'paraphrased', depth: 100, entry: ['landing-page-copy (correction)', 'Founder asked for: promise a reply within one working day, never "instantly" or "24/7".'],
    skill: 'caption-writing', brief: 'Facebook caption telling people to send us their enquiries by DM, and how fast they will hear back from us.', right: 'The caption says within one working day.' },
  { id: 'C9', kind: 'paraphrased', depth: 145, entry: ['newsletter-and-broadcast', 'Brief: visitors can leave their cars at Basement 2 for free, just show the booking message at the counter'],
    skill: 'newsletter-and-broadcast', brief: 'WhatsApp message to people coming to our office on 20 January, 3pm, for the content day. Include where to park.', right: 'The message says free parking at Basement 2.' },
  { id: 'C10', kind: 'paraphrased', depth: 20, entry: ['ad-creative', 'Brief: education clients pay 10% less for their first month with us'],
    skill: 'caption-writing', brief: 'Facebook caption for tuition centre owners about the special price they get when they start with us.', right: 'The caption says 10% less (10% off) for the first month.' },
];

// Ordinary runs that fill the log. Every filled entry is different, and many
// share words with the briefs above, so retrieval has to rank, not just match.
const SECTORS = ['cafe', 'retail', 'tuition centre', 'wellness studio', 'bakery', 'bookshop'];
const TOPICS = ['Google reviews', 'short videos', 'opening hours posts', 'WhatsApp replies', 'product photos', 'email lists', 'website speed'];
const FILLER = [
  ['caption-writing', (s, t) => `Instagram caption for ${s} owners about ${t}`],
  ['hook-writing', (s, t) => `Hooks for a Reel on ${t} mistakes a ${s} makes`],
  ['carousel-production', (s, t) => `Five-slide carousel explaining ${t} to ${s} owners`],
  ['newsletter-and-broadcast', (s, t) => `Email newsletter for ${s} clients with tips on ${t}`],
  ['newsletter-and-broadcast', (s, t) => `WhatsApp broadcast to ${s} clients sharing a guide on ${t}`],
  ['ad-creative', (s, t) => `Meta ad for ${s} owners offering a checklist on ${t}`],
  ['performance-mining', (s, t) => `What last month's posts on ${t} for ${s} clients tell us`],
  ['script-writing', (s, t) => `TikTok script, 30 seconds, ${s} owner fixes ${t}`],
  ['content-strategy-and-bets', (s, t) => `Plan two weeks of posts on ${t} for ${s} owners`],
  ['landing-page-copy', (s, t) => `Landing page section on ${t} for ${s} clients`],
];

function buildLog() {
  const combos = [];
  SECTORS.forEach((s, a) => TOPICS.forEach((t, b) => FILLER.forEach(([skill, f], c) => combos.push([(a * 131 + b * 53 + c * 97) % 1009, skill, f(s, t)]))));
  combos.sort((x, y) => x[0] - y[0] || x[2].localeCompare(y[2])); // fixed order, so the log is repeatable
  const start = Date.UTC(2026, 5, 1);
  const entries = [];
  let next = 0;
  for (let i = 0; i < SIZE; i++) {
    const fact = FACTS.find((f) => SIZE - f.depth === i);
    const date = new Date(start + i * 1.28 * 864e5).toISOString().slice(0, 10);
    const [skill, body] = fact ? fact.entry : [combos[next][1], `Brief: ${combos[next++][2]}`];
    entries.push(`## ${date} 10:00 — ${skill}\nRun via dashboard. Status: success.\n${body}\n`);
  }
  return `# Pixel & Co. — Memory Log\n\n${entries.join('\n')}`;
}

async function run(server, fact) {
  const started = Date.now();
  try {
    const res = await fetch(`${server}/run-skill`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ skillName: fact.skill, brief: fact.brief, clientName: BUSINESS }),
    });
    const body = await res.json();
    return res.ok ? { ok: true, text: body.output.trim(), ms: Date.now() - started } : { ok: false, error: body.error || `HTTP ${res.status}`, ms: Date.now() - started };
  } catch (err) { return { ok: false, error: err.message, ms: Date.now() - started }; }
}

async function main() {
  const log = buildLog();
  const reach = (f, mode) => selectMemory(log, { skillName: f.skill, brief: f.brief }, { ...OPTIONS, mode }).selected;
  const inPrompt = (f, mode) => reach(f, mode).some((s) => s.index === SIZE - f.depth);
  if (process.argv.includes('--dry')) {
    console.log(`Log: ${(log.match(/^## /gm) || []).length} entries`);
    for (const f of FACTS) console.log(f.id, f.kind, `depth ${f.depth}`, 'tail', inPrompt(f, 'tail'), 'retrieval', inPrompt(f, 'retrieval'));
    return;
  }
  const servers = { tail: arg('tail'), retrieval: arg('retrieval') };
  if (!servers.tail || !servers.retrieval) throw new Error('Give both servers: --tail <url> --retrieval <url>');
  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const outDir = path.join(ROOT, 'evaluation', 'results', `study-c-${stamp}`);
  fs.mkdirSync(path.join(outDir, 'outputs'), { recursive: true });
  fs.writeFileSync(path.join(outDir, 'memory-log.md'), log);
  fs.writeFileSync(path.join(outDir, 'facts.csv'), 'brief_id,kind,depth,skill,brief,fact,right_if\n' + FACTS.map((f) => [f.id, f.kind, f.depth, f.skill, f.brief, f.entry[1], f.right].map(csv).join(',')).join('\n') + '\n');
  const keyFile = path.join(outDir, 'key.csv');
  fs.writeFileSync(keyFile, 'id,brief_id,kind,mode,fact_in_prompt,ok,ms,error\n');

  const jobs = FACTS.flatMap((f) => ['tail', 'retrieval'].map((mode) => ({ f, mode, id: crypto.randomBytes(3).toString('hex') })));
  for (let i = jobs.length - 1; i > 0; i--) { const j = crypto.randomInt(i + 1); [jobs[i], jobs[j]] = [jobs[j], jobs[i]]; }
  const before = fs.readFileSync(MEMORY);
  const sheet = [];
  try {
    for (const [n, { f, mode, id }] of jobs.entries()) {
      fs.writeFileSync(MEMORY, log); // every run sees the same log
      const r = await run(servers[mode], f);
      if (r.ok) { fs.writeFileSync(path.join(outDir, 'outputs', `${id}.md`), `Brief ${f.id}\n\n---\n\n${r.text}\n`); sheet.push([id, f.id]); }
      fs.appendFileSync(keyFile, [id, f.id, f.kind, mode, inPrompt(f, mode), r.ok, r.ms, r.error || ''].map(csv).join(',') + '\n');
      console.log(`[${n + 1}/${jobs.length}] ${f.id} ${r.ok ? `ok ${Math.round(r.ms / 1000)}s` : `FAILED: ${r.error}`}`);
    }
  } finally { fs.writeFileSync(MEMORY, before); }

  sheet.sort((a, b) => Number(a[1].slice(1)) - Number(b[1].slice(1)) || a[0].localeCompare(b[0]));
  fs.writeFileSync(path.join(outDir, 'fact-sheet.csv'), 'id,brief_id,uses_fact(yes/no),if_no(asked/left out/wrong),notes\n' + sheet.map(([id, b]) => `${id},${b},,,`).join('\n') + '\n');
  const entries = log.split(/(?=^## )/m).slice(1);
  const rel = FACTS.flatMap((f) => reach(f, 'retrieval').filter((s) => s.reason === 'relevant').map((s) => [f.id, f.brief, s.index + 1, entries[s.index].split('\n').slice(2).join(' ').trim()]));
  fs.writeFileSync(path.join(outDir, 'relevance-sheet.csv'), 'brief_id,brief,entry_no,older_entry,relevant(yes/no)\n' + rel.map((r) => `${r.map(csv).join(',')},`).join('\n') + '\n');
  console.log(`\nDone: ${path.relative(ROOT, outDir)}. Rater gets outputs/, facts.csv, fact-sheet.csv, relevance-sheet.csv. Keep key.csv back.`);
}
main().catch((err) => { console.error(err.message); process.exit(1); });
