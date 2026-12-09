// Evaluation measure: does the business library stop drafts having to ask?
// For each business, week by week: drafts written, [NEED: ...] gaps per
// draft, and library saves (items the owner added, imported or answered).
// Counted from the drafts on disk and logs/invocations.log; nothing typed.
// Run: npm run measure:library   (optionally: -- <business-folder>)
const fs = require('fs');
const path = require('path');
const { needsIn } = require('../library');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'memory', 'obsidian-vault', 'output');
const FILE_RE = /^(?:([a-z0-9-]+)__)?([a-z0-9-]+)-(\d+)\.md$/;
const only = process.argv[2] || null;

const weekOf = (ms) => {
  const d = new Date(ms);
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
};

const rows = {};
const row = (biz, week) => {
  rows[biz] = rows[biz] || {};
  rows[biz][week] = rows[biz][week] || { drafts: 0, gaps: 0, saves: 0 };
  return rows[biz][week];
};

for (const f of fs.existsSync(OUT) ? fs.readdirSync(OUT) : []) {
  const m = f.match(FILE_RE);
  if (!m) continue;
  const biz = m[1] || 'marketing-os';
  if (only && biz !== only) continue;
  const r = row(biz, weekOf(Number(m[3])));
  r.drafts += 1;
  r.gaps += needsIn(fs.readFileSync(path.join(OUT, f), 'utf8')).length;
}

const log = path.join(ROOT, 'logs', 'invocations.log');
for (const line of fs.existsSync(log) ? fs.readFileSync(log, 'utf8').split('\n') : []) {
  const m = line.match(/^(\S+) (library-add|library-save|library-import-products|library-website-save) (\S+)(.*)$/);
  if (!m || / FAIL/.test(m[4])) continue;
  const biz = m[3] === 'root' ? 'marketing-os' : m[3];
  if (only && biz !== only) continue;
  const added = Number((m[4].match(/added=(\d+)/) || [])[1] || 0) + Number((m[4].match(/updated=(\d+)/) || [])[1] || 0);
  row(biz, weekOf(Date.parse(m[1]))).saves += m[2] === 'library-add' || m[2] === 'library-save' ? 1 : added;
}

for (const [biz, weeks] of Object.entries(rows).sort()) {
  console.log(`\n${biz}`);
  console.log('week of      drafts  gaps  gaps/draft  library saves');
  for (const [w, r] of Object.entries(weeks).sort()) {
    console.log(`${w}  ${String(r.drafts).padStart(6)}  ${String(r.gaps).padStart(4)}  ${(r.drafts ? (r.gaps / r.drafts).toFixed(2) : '-').padStart(10)}  ${String(r.saves).padStart(13)}`);
  }
}
