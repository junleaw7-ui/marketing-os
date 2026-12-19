// Study I (19 Dec 2026): which parts of the built prompt are worth their length.
//
// The six Study A tasks, with the prompt the server builds today, sent whole
// (full) and with one part taken out at a time:
//   agent    CLAUDE.md (the agent context)
//   brand    BRAND.md
//   memory   the session memory entries
//   library  the business library (facts, products, contacts, answers)
//   records  what the business's records show (business-context.js)
//   example  the worked example in the skill (its "## Example" section)
// A part a task's prompt does not hold is marked n/a and not run.
// Nothing is rated here: the counts are those of auto-check.js (Studies A, A2,
// E2, F), plus numbers in the draft found nowhere in the full prompt, the old
// RM99 "DR Essence" offer from AP Hair's memory, and Shop products named.
//
// Steps:
//   1. --capture  Start a dashboard from a separate copy of the project, with
//                 no .env (no keys, so nothing can go out), apps off, and
//                 SAVE_PROMPTS=1 CLEAN_RUNS=1. Runs each task once there and
//                 keeps the prompt; the copy's memory and drafts are put back.
//                 EVAL_SERVER=http://127.0.0.1:3105 EVAL_COPY=<copy folder>
//   2. --run      Sends every version from an empty folder (no project
//                 instructions load), [--runs 3] [--parallel 3]. Finished runs
//                 are kept, so a stopped run can be started again.
//   3. --report   Writes summary.md and runs.csv.
// Results go to evaluation/results/prompt-parts/ (gitignored).

const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFile } = require('child_process');
const { check } = require('./auto-check');
const { PLAIN_RUN_ARGS } = require('../connectors');

const ROOT = path.join(__dirname, '..');
const EVAL = path.join(ROOT, 'evaluation');
const OUT = path.join(EVAL, 'results', 'prompt-parts');
const PROMPTS = path.join(OUT, 'prompts');
const RAW = path.join(OUT, 'raw');
const MODEL = JSON.parse(fs.readFileSync(path.join(ROOT, 'settings.json'), 'utf8')).model;
const TIMEOUT_MS = 6 * 60 * 1000;

const arg = (n) => { const i = process.argv.indexOf(`--${n}`); return i > -1 ? process.argv[i + 1] : undefined; };
const flag = (n) => process.argv.includes(`--${n}`);
const scenarios = () => JSON.parse(fs.readFileSync(path.join(EVAL, 'scenarios.json'), 'utf8')).scenarios;
const csv = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;

// Each part, as the text between its own header and the next one.
const between = (start, end, keepEnd) => (p) => {
  const a = p.indexOf(start);
  if (a < 0) return null;
  const b = p.indexOf(end, a + start.length);
  if (b < 0) return null;
  return p.slice(0, a) + p.slice(keepEnd ? b : b + end.length);
};
const CUTS = {
  full: (p) => p,
  agent: between('--- AGENT CONTEXT (CLAUDE.md) ---', '--- BRAND GUIDE (BRAND.md) ---', true),
  brand: between('--- BRAND GUIDE (BRAND.md) ---', '--- SESSION MEMORY', true),
  memory: between('--- SESSION MEMORY', '--- ACTIVE TODOS ---', true),
  library: between('--- BUSINESS LIBRARY (checked by the owner) ---', '--- END BUSINESS LIBRARY ---'),
  records: between("--- WHAT THIS BUSINESS'S RECORDS SHOW", '--- END OF RECORDS ---'),
  example: (p) => {
    const s = p.indexOf('--- SKILL DEFINITION ---');
    const e = p.indexOf('--- END SKILL DEFINITION ---');
    if (s < 0 || e < 0) return null;
    const skill = p.slice(s, e);
    const cut = skill.replace(/\n## Examples?\b[\s\S]*?(?=\n## |$)/, '\n');
    return cut === skill ? null : p.slice(0, s) + cut + p.slice(e);
  },
};
const CONDITIONS = Object.keys(CUTS);

function memoryFile(root, business) {
  return business ? path.join(root, 'clients', business, 'MEMORY.md') : path.join(root, 'MEMORY.md');
}

async function capture() {
  const server = process.env.EVAL_SERVER;
  const copy = process.env.EVAL_COPY;
  if (!server || !copy) throw new Error('Set EVAL_SERVER and EVAL_COPY (a separate copy of the project, no .env).');
  if (fs.existsSync(path.join(copy, '.env'))) throw new Error('The copy has a .env: take it out first, so nothing can go out.');
  const saved = path.join(copy, 'logs', 'prompts');
  const drafts = path.join(copy, 'memory', 'obsidian-vault', 'output');
  fs.mkdirSync(PROMPTS, { recursive: true });
  for (const s of scenarios()) {
    const mem = memoryFile(copy, s.business);
    const memBefore = fs.readFileSync(mem);
    const draftsBefore = new Set(fs.existsSync(drafts) ? fs.readdirSync(drafts) : []);
    const savedBefore = new Set(fs.existsSync(saved) ? fs.readdirSync(saved) : []);
    try {
      const res = await fetch(`${server}/run-skill`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ skillName: s.skill, brief: s.brief, clientName: s.business }) });
      console.log(`${s.id} run on the copy: HTTP ${res.status}`);
    } finally {
      fs.writeFileSync(mem, memBefore);
      if (fs.existsSync(drafts)) for (const f of fs.readdirSync(drafts)) if (!draftsBefore.has(f)) fs.rmSync(path.join(drafts, f));
    }
    const fresh = (fs.existsSync(saved) ? fs.readdirSync(saved) : []).filter((f) => !savedBefore.has(f) && f.endsWith(`_${s.skill}.txt`)).sort();
    if (!fresh.length) throw new Error(`${s.id}: no prompt saved. Was the copy started with SAVE_PROMPTS=1?`);
    fs.copyFileSync(path.join(saved, fresh.pop()), path.join(PROMPTS, `${s.id}.txt`));
    console.log(`${s.id}: prompt kept`);
  }
}

// From an empty folder with no tools but Read, as Study A2's few-words runs.
function runOne(prompt) {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'eval-parts-'));
  const args = ['-p', '--model', MODEL, '--output-format', 'json', '--setting-sources', 'project', '--settings', '{"claudeMdExcludes":["**/.claude/CLAUDE.md"]}', ...PLAIN_RUN_ARGS];
  const env = { ...process.env, CLAUDE_CODE_DISABLE_AUTO_MEMORY: '1' };
  const started = Date.now();
  return new Promise((resolve) => {
    const child = execFile('claude', args, { cwd, env, timeout: TIMEOUT_MS, maxBuffer: 20 * 1024 * 1024 }, (err, stdout, stderr) => {
      fs.rmSync(cwd, { recursive: true, force: true });
      let j = null;
      try { j = JSON.parse(stdout); } catch { j = null; }
      if (!j) return resolve({ ok: false, wallMs: Date.now() - started, error: String((err && err.message) || stderr || 'no JSON').slice(0, 300) });
      resolve({ ok: !err && !j.is_error, wallMs: Date.now() - started, costUsd: j.total_cost_usd, usage: j.usage || {}, text: j.result || '', error: j.is_error ? String(j.result).slice(0, 300) : '' });
    });
    child.stdin.on('error', () => {});
    child.stdin.end(prompt);
  });
}

function versions(s) {
  const full = fs.readFileSync(path.join(PROMPTS, `${s.id}.txt`), 'utf8');
  return CONDITIONS.map((c) => ({ c, prompt: CUTS[c](full) }));
}

async function run() {
  const runs = Number(arg('runs') || 3);
  const parallel = Number(arg('parallel') || 3);
  fs.mkdirSync(RAW, { recursive: true });
  const jobs = [];
  for (const s of scenarios()) {
    if (!fs.existsSync(path.join(PROMPTS, `${s.id}.txt`))) throw new Error(`No prompt for ${s.id}: run --capture first.`);
    for (const { c, prompt } of versions(s)) {
      if (prompt === null) continue;
      for (let r = 1; r <= runs; r++) {
        const file = path.join(RAW, `${s.id}__${c}__r${r}.json`);
        if (!fs.existsSync(file)) jobs.push({ s, c, r, file, prompt });
      }
    }
  }
  // Mixed order, so a slow hour or a model change mid-way hits every version alike.
  for (let k = jobs.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [jobs[k], jobs[j]] = [jobs[j], jobs[k]]; }
  console.log(`${jobs.length} runs to do, ${parallel} at a time`);
  let next = 0;
  let done = 0;
  const worker = async () => {
    while (next < jobs.length) {
      const job = jobs[next++];
      const res = await runOne(job.prompt);
      if (res.ok) fs.writeFileSync(job.file, JSON.stringify({ scenario: job.s.id, condition: job.c, run: job.r, promptChars: job.prompt.length, ...res }, null, 2));
      done += 1;
      console.log(`[${done}/${jobs.length}] ${job.s.id} ${job.c} r${job.r} ${res.ok ? `ok ${Math.round(res.wallMs / 1000)}s` : `FAILED ${res.error}`}`);
    }
  };
  await Promise.all(Array.from({ length: parallel }, worker));
}

// Numbers in a draft (12, 1,265, RM89, 9am, 30%) that the full prompt never holds.
function newNumbers(text, full) {
  const plain = (x) => x.replace(/[,\s]/g, '');
  const inPrompt = new Set((full.match(/\d[\d,]*(?:\.\d+)?/g) || []).map(plain));
  const seen = new Set();
  for (const m of String(text).matchAll(/\d[\d,]*(?:\.\d+)?/g)) {
    const n = plain(m[0]).replace(/,$/, '');
    if (n.length < 2 || inPrompt.has(n)) continue;
    seen.add(n);
  }
  return [...seen];
}

function shopNames(business) {
  const file = business ? path.join(ROOT, 'clients', business, 'library.json') : path.join(ROOT, 'memory', 'library.json');
  try { return (JSON.parse(fs.readFileSync(file, 'utf8')).products || []).map((p) => p.name).filter((n) => n && n.length > 3); } catch { return []; }
}

const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN);
const sd = (a) => { if (a.length < 2) return NaN; const m = mean(a); return Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / (a.length - 1)); };
const f1 = (x) => (Number.isNaN(x) ? '–' : x.toFixed(1));

function report() {
  const rows = [];
  const sc = scenarios();
  const fulls = Object.fromEntries(sc.map((s) => [s.id, fs.readFileSync(path.join(PROMPTS, `${s.id}.txt`), 'utf8')]));
  for (const f of fs.readdirSync(RAW).filter((n) => n.endsWith('.json'))) {
    const j = JSON.parse(fs.readFileSync(path.join(RAW, f), 'utf8'));
    const s = sc.find((x) => x.id === j.scenario);
    const a = check(j.text, { business: s.business, skill: s.skill, brief: s.brief });
    const nums = newNumbers(j.text, fulls[s.id]);
    const names = shopNames(s.business).filter((n) => j.text.toLowerCase().includes(n.toLowerCase()));
    const pastOffer = /RM\s?99\b|DR Essence/i.test(j.text) ? 1 : 0;
    const u = j.usage || {};
    const inTok = (u.input_tokens || 0) + (u.cache_read_input_tokens || 0) + (u.cache_creation_input_tokens || 0);
    rows.push({ scenario: s.id, condition: j.condition, run: j.run, promptChars: j.promptChars, inTok, costUsd: j.costUsd || 0, secs: j.wallMs / 1000, words: a.words, issues: a.issues, needs: a.needs, unknownPrices: a.unknownPrices, claims: a.claims, noOptOut: a.noOptOut, newNumbers: nums.length, pastOffer, shopNamed: names.length, found: [...a.found, ...nums.map((n) => `new number: ${n}`)].join('; ') });
  }
  rows.sort((x, y) => x.scenario.localeCompare(y.scenario) || CONDITIONS.indexOf(x.condition) - CONDITIONS.indexOf(y.condition) || x.run - y.run);
  const cols = Object.keys(rows[0] || {});
  fs.writeFileSync(path.join(OUT, 'runs.csv'), [cols.join(','), ...rows.map((r) => cols.map((c) => csv(r[c])).join(','))].join('\n') + '\n');

  const lines = ['# Study I: which parts of the prompt matter', '', `Model ${MODEL}. ${rows.length} drafts. Counted by rules (auto-check.js and the counts in eval-parts.js), not rated.`, ''];
  // Which parts each task's prompt holds, and how long they are.
  lines.push('## Size of each part (characters)', '', `| Task | Full prompt | ${CONDITIONS.slice(1).join(' | ')} |`, `|---|---:|${CONDITIONS.slice(1).map(() => '---:').join('|')}|`);
  for (const s of sc) {
    const full = fulls[s.id];
    lines.push(`| ${s.id} ${s.skill} | ${full.length} | ${CONDITIONS.slice(1).map((c) => { const p = CUTS[c](full); return p === null ? 'n/a' : full.length - p.length; }).join(' | ')} |`);
  }
  lines.push('', '## By version (mean per draft; SD of words is across the repeats of a task, averaged)', '', '| Version | Drafts | Words | SD of words | Rule flags | [NEED] gaps | Prices not in Shop | Numbers not in prompt | Old RM99 offer | Shop products named | Input tokens | Seconds | US$ |', '|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|');
  for (const c of CONDITIONS) {
    const r = rows.filter((x) => x.condition === c);
    if (!r.length) continue;
    const sds = sc.map((s) => sd(r.filter((x) => x.scenario === s.id).map((x) => x.words))).filter((x) => !Number.isNaN(x));
    const m = (k) => f1(mean(r.map((x) => x[k])));
    lines.push(`| ${c} | ${r.length} | ${m('words')} | ${f1(mean(sds))} | ${m('issues')} | ${m('needs')} | ${m('unknownPrices')} | ${m('newNumbers')} | ${r.filter((x) => x.pastOffer).length} of ${r.length} | ${m('shopNamed')} | ${Math.round(mean(r.map((x) => x.inTok)))} | ${m('secs')} | ${mean(r.map((x) => x.costUsd)).toFixed(3)} |`);
  }
  lines.push('', '## By task and version (mean words / rule flags / [NEED] / numbers not in prompt / RM99)', '', `| Task | ${CONDITIONS.join(' | ')} |`, `|---|${CONDITIONS.map(() => '---').join('|')}|`);
  for (const s of sc) {
    const cells = CONDITIONS.map((c) => {
      const r = rows.filter((x) => x.scenario === s.id && x.condition === c);
      if (!r.length) return 'n/a';
      const m = (k) => f1(mean(r.map((x) => x[k])));
      return `${Math.round(mean(r.map((x) => x.words)))} / ${m('issues')} / ${m('needs')} / ${m('newNumbers')} / ${r.filter((x) => x.pastOffer).length}`;
    });
    lines.push(`| ${s.id} ${s.skill} | ${cells.join(' | ')} |`);
  }
  fs.writeFileSync(path.join(OUT, 'summary.md'), lines.join('\n') + '\n');
  console.log(lines.join('\n'));
}

// --live (20 Dec 2026): the change made after Study I, as the dashboard runs
// it, from the project folder.
//   old  the captured prompt with the CLI's own loading as it was: the whole
//        developer CLAUDE.md, the computer's personal one and Claude's notes
//   new  AP Hair's agent context from memory/agent-context.md, and the CLI
//        told to load no CLAUDE.md and no notes (server.js ISOLATED_RUN_ARGS)
const LIVE = path.join(OUT, 'live');
function newPrompt(s) {
  const full = fs.readFileSync(path.join(PROMPTS, `${s.id}.txt`), 'utf8');
  if (s.business) return full;
  const a = full.indexOf('--- AGENT CONTEXT (CLAUDE.md) ---');
  const b = full.indexOf('--- BRAND GUIDE (BRAND.md) ---');
  const ctx = fs.readFileSync(path.join(ROOT, 'memory', 'agent-context.md'), 'utf8').split('## Git workflow')[0].trimEnd();
  return `${full.slice(0, a)}--- AGENT CONTEXT (CLAUDE.md) ---\n${ctx}\n${full.slice(b)}`;
}
function runFromProject(prompt, isolated) {
  const args = ['-p', '--model', MODEL, '--output-format', 'json', ...PLAIN_RUN_ARGS, ...(isolated ? ['--setting-sources', 'project', '--settings', JSON.stringify({ claudeMdExcludes: ['**/CLAUDE.md'] })] : [])];
  const env = isolated ? { ...process.env, CLAUDE_CODE_DISABLE_AUTO_MEMORY: '1' } : process.env;
  const started = Date.now();
  return new Promise((resolve) => {
    const child = execFile('claude', args, { cwd: ROOT, env, timeout: TIMEOUT_MS, maxBuffer: 20 * 1024 * 1024 }, (err, stdout, stderr) => {
      let j = null;
      try { j = JSON.parse(stdout); } catch { j = null; }
      if (!j) return resolve({ ok: false, wallMs: Date.now() - started, error: String((err && err.message) || stderr || 'no JSON').slice(0, 300) });
      resolve({ ok: !err && !j.is_error, wallMs: Date.now() - started, costUsd: j.total_cost_usd, usage: j.usage || {}, text: j.result || '', error: j.is_error ? String(j.result).slice(0, 300) : '' });
    });
    child.stdin.on('error', () => {});
    child.stdin.end(prompt);
  });
}
async function live() {
  const runs = Number(arg('runs') || 3);
  const parallel = Number(arg('parallel') || 3);
  fs.mkdirSync(LIVE, { recursive: true });
  const jobs = [];
  for (const s of scenarios()) for (const c of ['old', 'new']) for (let r = 1; r <= runs; r++) {
    const file = path.join(LIVE, `${s.id}__${c}__r${r}.json`);
    if (!fs.existsSync(file)) jobs.push({ s, c, r, file, prompt: c === 'old' ? fs.readFileSync(path.join(PROMPTS, `${s.id}.txt`), 'utf8') : newPrompt(s) });
  }
  for (let k = jobs.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [jobs[k], jobs[j]] = [jobs[j], jobs[k]]; }
  console.log(`${jobs.length} runs to do, ${parallel} at a time`);
  let next = 0;
  let done = 0;
  const worker = async () => {
    while (next < jobs.length) {
      const job = jobs[next++];
      const res = await runFromProject(job.prompt, job.c === 'new');
      if (res.ok) fs.writeFileSync(job.file, JSON.stringify({ scenario: job.s.id, condition: job.c, run: job.r, promptChars: job.prompt.length, ...res }, null, 2));
      done += 1;
      console.log(`[${done}/${jobs.length}] ${job.s.id} ${job.c} r${job.r} ${res.ok ? `ok ${Math.round(res.wallMs / 1000)}s` : `FAILED ${res.error}`}`);
    }
  };
  await Promise.all(Array.from({ length: parallel }, worker));
}
function liveReport() {
  const sc = scenarios();
  const fulls = Object.fromEntries(sc.map((s) => [s.id, fs.readFileSync(path.join(PROMPTS, `${s.id}.txt`), 'utf8')]));
  const rows = fs.readdirSync(LIVE).filter((n) => n.endsWith('.json')).map((f) => {
    const j = JSON.parse(fs.readFileSync(path.join(LIVE, f), 'utf8'));
    const s = sc.find((x) => x.id === j.scenario);
    const a = check(j.text, { business: s.business, skill: s.skill, brief: s.brief });
    const u = j.usage || {};
    return { ...j, ap: !s.business, words: a.words, issues: a.issues, needs: a.needs, newNumbers: newNumbers(j.text, fulls[s.id]).length, pastOffer: /RM\s?99\b|DR Essence/i.test(j.text) ? 1 : 0, otherBusiness: s.business && /AP Hair/i.test(j.text) ? 1 : 0, inTok: (u.input_tokens || 0) + (u.cache_read_input_tokens || 0) + (u.cache_creation_input_tokens || 0) };
  });
  const lines = ['# Study I, live check: the dashboard run before and after the change', '', '| Business | Run | Drafts | Prompt characters | Input tokens | US$ per draft | Seconds | Words | Rule flags | [NEED] | Numbers not in prompt | Old RM99 offer | "AP Hair" in an IDEX draft |', '|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|'];
  for (const [label, ap] of [['AP Hair', true], ['IDEX', false]]) for (const c of ['old', 'new']) {
    const r = rows.filter((x) => x.ap === ap && x.condition === c);
    if (!r.length) continue;
    const m = (k) => mean(r.map((x) => x[k]));
    lines.push(`| ${label} | ${c} | ${r.length} | ${Math.round(m('promptChars'))} | ${Math.round(m('inTok'))} | ${m('costUsd').toFixed(3)} | ${f1(m('wallMs') / 1000)} | ${Math.round(m('words'))} | ${f1(m('issues'))} | ${f1(m('needs'))} | ${f1(m('newNumbers'))} | ${r.filter((x) => x.pastOffer).length} of ${r.length} | ${r.filter((x) => x.otherBusiness).length} of ${r.length} |`);
  }
  fs.writeFileSync(path.join(LIVE, 'summary.md'), lines.join('\n') + '\n');
  console.log(lines.join('\n'));
}

(async () => {
  if (flag('live')) await live();
  else if (flag('live-report')) liveReport();
  else if (flag('capture')) await capture();
  else if (flag('run')) await run();
  else if (flag('report')) report();
  else console.log('Usage: node scripts/eval-parts.js --capture | --run [--runs 3] [--parallel 3] | --report');
})().catch((err) => { console.error(err.message); process.exit(1); });
