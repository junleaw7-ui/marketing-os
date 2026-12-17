// Study A2 (17 Dec 2026): the six Study A tasks again, in two more ways.
//   F, few words: evaluation/few-words.json and nothing else, sent to the same
//                 model from an empty folder with no tools but Read.
//   T, today:     POST /run-skill on a dashboard started from a separate copy
//                 of the project (EVAL_SERVER), with the Study A brief.
// Memory is put back after every T run. Nothing is scored here: auto-check.js
// counts what rules can count, people judge the rest.
//
// --redo <folder> makes again only the runs that failed there (the laptop went
// to sleep during the first pass); the failed rows stay in key.csv.
//
// Usage (in the copy): EVAL_SERVER=http://127.0.0.1:3102 node scripts/eval-run2.js [--runs 5]
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { execFile } = require('child_process');
const { check, FIELDS } = require('./auto-check');
const { PLAIN_RUN_ARGS } = require('../connectors');

const ROOT = path.join(__dirname, '..');
const EVAL = path.join(ROOT, 'evaluation');
const MODEL = JSON.parse(fs.readFileSync(path.join(ROOT, 'settings.json'), 'utf8')).model;
const SERVER = process.env.EVAL_SERVER;
const i = process.argv.indexOf('--runs');
const RUNS = i > -1 ? Number(process.argv[i + 1]) : 5;
const { scenarios } = JSON.parse(fs.readFileSync(path.join(EVAL, 'scenarios.json'), 'utf8'));
const { words } = JSON.parse(fs.readFileSync(path.join(EVAL, 'few-words.json'), 'utf8'));
const csv = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;

function few(text) {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'eval-few-'));
  const args = ['-p', '--model', MODEL, '--setting-sources', 'project', '--settings', '{"claudeMdExcludes":["**/.claude/CLAUDE.md"]}', ...PLAIN_RUN_ARGS];
  const env = { ...process.env, CLAUDE_CODE_DISABLE_AUTO_MEMORY: '1' };
  return new Promise((resolve) => {
    const child = execFile('claude', args, { cwd, env, timeout: 120000, maxBuffer: 10 * 1024 * 1024 }, (err, out) => {
      fs.rmSync(cwd, { recursive: true, force: true });
      resolve({ ok: !err, text: (out || '').trim(), error: err ? String(err.message).slice(0, 200) : '' });
    });
    child.stdin.end(text);
  });
}

async function today(s) {
  const memory = s.business ? path.join(ROOT, 'clients', s.business, 'MEMORY.md') : path.join(ROOT, 'MEMORY.md');
  const before = fs.readFileSync(memory);
  try {
    const res = await fetch(`${SERVER}/run-skill`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ skillName: s.skill, brief: s.brief, clientName: s.business }) });
    const body = await res.json();
    return res.ok ? { ok: true, text: body.output.trim(), apps: (body.appCalls || []).length } : { ok: false, text: '', error: body.error };
  } catch (err) { return { ok: false, text: '', error: err.message }; } finally { fs.writeFileSync(memory, before); }
}

(async () => {
  if (!SERVER) throw new Error('Set EVAL_SERVER to the dashboard of a separate copy.');
  const redoAt = process.argv.indexOf('--redo');
  const redo = redoAt > -1 ? process.argv[redoAt + 1] : '';
  const cells = redo ? fs.readFileSync(path.join(redo, 'key.csv'), 'utf8').split('\n').slice(1).map((l) => l.split(',').map((x) => x.replace(/"/g, ''))) : [];
  const jobs = redo ? cells.filter((x) => x[4] === 'false').map((x) => ({ s: scenarios.find((s) => s.id === x[1]), c: x[2], r: Number(x[3]) })) : scenarios.flatMap((s) => Array.from({ length: RUNS }, (_, r) => ['F', 'T'].map((c) => ({ s, r: r + 1, c })))).flat();
  for (let k = jobs.length - 1; k > 0; k--) { const j = crypto.randomInt(k + 1); [jobs[k], jobs[j]] = [jobs[j], jobs[k]]; }
  const out = redo || path.join(EVAL, 'results', `study-a2-${new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)}`);
  fs.mkdirSync(path.join(out, 'outputs'), { recursive: true });
  const key = path.join(out, 'key.csv');
  if (!redo) fs.writeFileSync(key, ['id', 'scenario', 'condition', 'run', 'ok', 'ms', 'apps', 'error', ...FIELDS, 'found'].join(',') + '\n');
  for (const [n, { s, r, c }] of jobs.entries()) {
    const t = Date.now();
    const res = c === 'F' ? await few(words[s.id]) : await today(s);
    const ms = Date.now() - t;
    const id = crypto.randomBytes(4).toString('hex');
    const a = check(res.text, { business: s.business, skill: s.skill, brief: s.brief });
    if (res.ok) fs.writeFileSync(path.join(out, 'outputs', `${id}.md`), `Scenario: ${s.id}\n\n---\n\n${res.text}\n`);
    fs.appendFileSync(key, [id, s.id, c, r, res.ok, ms, res.apps || 0, res.error || '', ...FIELDS.map((f) => a[f]), a.found.join('; ')].map(csv).join(',') + '\n');
    console.log(`[${n + 1}/${jobs.length}] ${s.id} ${c} ${res.ok ? `ok ${Math.round(ms / 1000)}s` : `FAILED ${res.error}`}`);
  }
  console.log(`Done: ${out}`);
})().catch((err) => { console.error(err.message); process.exit(1); });
