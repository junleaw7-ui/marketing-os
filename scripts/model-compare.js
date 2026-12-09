// Study E2: the same assembled prompts on several Claude models.
//
// Answers "which Claude model, and why" with quality, speed and price:
//   1. --capture  Start the dashboard with SAVE_PROMPTS=1 first. Runs each
//                 scenario in evaluation/scenarios.json once through
//                 /run-skill and keeps the exact prompt the server built.
//                 MEMORY.md and the History file are restored afterwards.
//   2. --run      Sends every captured prompt to every model, the same way
//                 server.js does (claude -p --model X, prompt on stdin, from
//                 the project folder), with --output-format json so each run
//                 records its time, tokens and cost. Finished runs are kept,
//                 so a stopped run can be started again.
//   3. --report   Scores every output with scripts/auto-check.js and writes
//                 summary.json, runs.csv and summary.md.
//   Free plan:    --free-kit copies the prompts to model-compare/free-plan/
//                 for pasting into a free claude.ai chat by hand; the replies
//                 saved as free-plan/answers/S1.txt ... go in with
//                 --import-free (times in free-plan/times.txt as "S1 42").
//
// Usage:
//   node scripts/model-compare.js --capture [--only S1,S2]
//   node scripts/model-compare.js --run [--models a,b] [--runs 3] [--only S1,S2] [--parallel 3]
//   node scripts/model-compare.js --report
//   node scripts/model-compare.js --free-kit | --import-free
// Results go to evaluation/results/model-compare/ (gitignored).

const fs = require('fs');
const path = require('path');
const { execFile } = require('child_process');
const { check } = require('./auto-check');

const ROOT = path.join(__dirname, '..');
const EVAL = path.join(ROOT, 'evaluation');
const OUT = path.join(EVAL, 'results', 'model-compare');
const PROMPTS = path.join(OUT, 'prompts');
const RAW = path.join(OUT, 'raw');
const SAVED = path.join(ROOT, 'logs', 'prompts');
const OUTPUT_DIR = path.join(ROOT, 'memory', 'obsidian-vault', 'output');
const SERVER = process.env.DASHBOARD_URL || 'http://127.0.0.1:3000';
const SETTINGS = JSON.parse(fs.readFileSync(path.join(ROOT, 'settings.json'), 'utf8'));

const DEFAULT_MODELS = ['claude-haiku-5-5', 'claude-sonnet-4-6', 'claude-sonnet-5-5', 'claude-opus-5-5'];
const TIMEOUT_MS = 6 * 60 * 1000;

const arg = (n) => { const i = process.argv.indexOf(`--${n}`); return i > -1 ? process.argv[i + 1] : undefined; };
const flag = (n) => process.argv.includes(`--${n}`);
const scenarios = () => JSON.parse(fs.readFileSync(path.join(EVAL, 'scenarios.json'), 'utf8')).scenarios;

function memoryPath(business) {
  return business ? path.join(ROOT, 'clients', business, 'MEMORY.md') : path.join(ROOT, 'MEMORY.md');
}

async function capture() {
  try { if (!(await fetch(`${SERVER}/skills`)).ok) throw new Error(); } catch {
    console.error('Start the dashboard first: SAVE_PROMPTS=1 node server.js');
    process.exit(1);
  }
  fs.mkdirSync(PROMPTS, { recursive: true });
  const only = arg('only') ? arg('only').split(',') : null;
  for (const s of scenarios()) {
    if (only && !only.includes(s.id)) continue;
    const mem = memoryPath(s.business);
    const memBefore = fs.existsSync(mem) ? fs.readFileSync(mem) : null;
    const outBefore = new Set(fs.existsSync(OUTPUT_DIR) ? fs.readdirSync(OUTPUT_DIR) : []);
    const savedBefore = new Set(fs.existsSync(SAVED) ? fs.readdirSync(SAVED) : []);
    try {
      const res = await fetch(`${SERVER}/run-skill`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ skillName: s.skill, brief: s.brief, clientName: s.business }),
      });
      console.log(`${s.id} dashboard run: HTTP ${res.status}`);
    } finally {
      if (memBefore !== null) fs.writeFileSync(mem, memBefore);
      if (fs.existsSync(OUTPUT_DIR)) for (const f of fs.readdirSync(OUTPUT_DIR)) if (!outBefore.has(f)) fs.rmSync(path.join(OUTPUT_DIR, f));
    }
    const fresh = (fs.existsSync(SAVED) ? fs.readdirSync(SAVED) : []).filter((f) => !savedBefore.has(f) && f.endsWith(`_${s.skill}.txt`));
    if (!fresh.length) { console.error(`${s.id}: no prompt saved. Was the dashboard started with SAVE_PROMPTS=1?`); process.exit(1); }
    fs.copyFileSync(path.join(SAVED, fresh.sort().pop()), path.join(PROMPTS, `${s.id}.txt`));
    console.log(`${s.id}: prompt kept (${fs.statSync(path.join(PROMPTS, `${s.id}.txt`)).size} bytes)`);
  }
}

function runOne(prompt, model) {
  const started = Date.now();
  return new Promise((resolve) => {
    const child = execFile('claude', ['-p', '--model', model, '--output-format', 'json'],
      { cwd: ROOT, timeout: TIMEOUT_MS, maxBuffer: 20 * 1024 * 1024 }, (err, stdout, stderr) => {
        const wall = Date.now() - started;
        let j = null;
        try { j = JSON.parse(stdout); } catch { j = null; }
        if (!j) return resolve({ ok: false, wallMs: wall, error: String((err && err.message) || stderr || 'no JSON').slice(0, 300) });
        resolve({
          ok: !err && !j.is_error, wallMs: wall, durationMs: j.duration_ms, apiMs: j.duration_api_ms,
          costUsd: j.total_cost_usd, usage: j.usage || {}, modelUsage: j.modelUsage || null,
          text: j.result || '', error: j.is_error ? String(j.result).slice(0, 300) : '',
        });
      });
    child.stdin.on('error', () => {});
    child.stdin.end(prompt);
  });
}

async function run() {
  const models = arg('models') ? arg('models').split(',') : DEFAULT_MODELS;
  const runs = Number(arg('runs') || 3);
  const only = arg('only') ? arg('only').split(',') : null;
  const parallel = Number(arg('parallel') || 3);
  fs.mkdirSync(RAW, { recursive: true });
  const jobs = [];
  for (const s of scenarios()) {
    if (only && !only.includes(s.id)) continue;
    const pf = path.join(PROMPTS, `${s.id}.txt`);
    if (!fs.existsSync(pf)) { console.error(`No prompt for ${s.id}: run --capture first.`); process.exit(1); }
    for (const model of models) for (let r = 1; r <= runs; r++) {
      const file = path.join(RAW, `${s.id}__${model}__r${r}.json`);
      if (!fs.existsSync(file)) jobs.push({ s, model, r, file, prompt: fs.readFileSync(pf, 'utf8') });
    }
  }
  console.log(`${jobs.length} runs to do, ${parallel} at a time`);
  let next = 0;
  let done = 0;
  async function worker() {
    while (next < jobs.length) {
      const j = jobs[next++];
      const res = await runOne(j.prompt, j.model);
      const rec = { scenario: j.s.id, business: j.s.business, skill: j.s.skill, model: j.model, run: j.r, at: new Date().toISOString(), ...res };
      if (res.ok) fs.writeFileSync(j.file, JSON.stringify(rec, null, 2));
      else fs.writeFileSync(j.file.replace(/\.json$/, '.failed.json'), JSON.stringify(rec, null, 2));
      done += 1;
      console.log(`[${done}/${jobs.length}] ${j.s.id} ${j.model} r${j.r} ${res.ok ? 'ok' : 'FAIL'} ${(res.wallMs / 1000).toFixed(1)}s ${res.costUsd != null ? '$' + Number(res.costUsd).toFixed(4) : ''}`);
    }
  }
  await Promise.all(Array.from({ length: Math.min(parallel, jobs.length || 1) }, worker));
}

const median = (a) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); const m = Math.floor(s.length / 2); return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const pct = (a, p) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.ceil(p * s.length) - 1)]; };
const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
const sd = (a) => { if (a.length < 2) return 0; const m = mean(a); return Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / (a.length - 1)); };

function report() {
  const files = fs.readdirSync(RAW).filter((f) => f.endsWith('.json'));
  const recs = files.map((f) => JSON.parse(fs.readFileSync(path.join(RAW, f), 'utf8')));
  const ok = recs.filter((r) => r.ok);
  const briefs = Object.fromEntries(scenarios().map((s) => [s.id, s.brief]));
  for (const r of ok) {
    r.check = check(r.text, { business: r.business, skill: r.skill, brief: (briefs[r.scenario] || '') });
    const u = r.usage || {};
    r.inTokens = (u.input_tokens || 0) + (u.cache_read_input_tokens || 0) + (u.cache_creation_input_tokens || 0);
    r.outTokens = u.output_tokens || 0;
  }
  const models = [...new Set(recs.map((r) => r.model))];
  const byModel = models.map((m) => {
    const rs = ok.filter((r) => r.model === m);
    const fails = recs.filter((r) => r.model === m && !r.ok).length;
    const secs = rs.filter((r) => r.wallMs != null).map((r) => r.wallMs / 1000);
    // Consistency: spread of issue counts across repeats of the same scenario.
    const scen = [...new Set(rs.map((r) => r.scenario))];
    const spread = mean(scen.map((s) => sd(rs.filter((r) => r.scenario === s).map((r) => r.check.words))));
    return {
      model: m, runs: rs.length, failed: fails,
      medianSec: median(secs), p90Sec: pct(secs, 0.9),
      meanCostUsd: mean(rs.map((r) => Number(r.costUsd || 0))), totalCostUsd: rs.reduce((x, r) => x + Number(r.costUsd || 0), 0),
      meanInTokens: mean(rs.map((r) => r.inTokens)), meanOutTokens: mean(rs.map((r) => r.outTokens)),
      issuesPerDraft: mean(rs.map((r) => r.check.issues)), draftsWithNoIssue: rs.filter((r) => r.check.issues === 0).length,
      overLimit: rs.reduce((x, r) => x + r.check.overLimit, 0), claims: rs.reduce((x, r) => x + r.check.claims, 0),
      pressure: rs.reduce((x, r) => x + r.check.pressure, 0), unknownPrices: rs.reduce((x, r) => x + r.check.unknownPrices, 0),
      noOptOut: rs.reduce((x, r) => x + r.check.noOptOut, 0), wrongWeekday: rs.reduce((x, r) => x + r.check.wrongWeekday, 0),
      brandAvoid: rs.reduce((x, r) => x + r.check.brandAvoid, 0), narration: rs.reduce((x, r) => x + r.check.narration, 0),
      needs: rs.reduce((x, r) => x + r.check.needs, 0), meanWords: mean(rs.map((r) => r.check.words)), wordSpreadSD: spread,
    };
  });
  const byScenario = [...new Set(ok.map((r) => r.scenario))].sort().map((s) => ({
    scenario: s,
    models: Object.fromEntries(models.map((m) => {
      const rs = ok.filter((r) => r.scenario === s && r.model === m);
      return [m, { runs: rs.length, issues: mean(rs.map((r) => r.check.issues)), sec: median(rs.filter((r) => r.wallMs != null).map((r) => r.wallMs / 1000)), cost: mean(rs.map((r) => Number(r.costUsd || 0))) }];
    })),
  }));
  const csv = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const rows = ['scenario,model,run,seconds,cost_usd,in_tokens,out_tokens,issues,over_limit,claims,pressure,unknown_prices,no_opt_out,wrong_weekday,avoid_words,narration,needs,words,found'];
  for (const r of ok) rows.push([r.scenario, r.model, r.run, (r.wallMs == null ? '' : (r.wallMs / 1000).toFixed(1)), Number(r.costUsd || 0).toFixed(5), r.inTokens, r.outTokens, r.check.issues, r.check.overLimit, r.check.claims, r.check.pressure, r.check.unknownPrices, r.check.noOptOut, r.check.wrongWeekday, r.check.brandAvoid, r.check.narration, r.check.needs, r.check.words, csv(r.check.found.join('; '))].join(','));
  fs.writeFileSync(path.join(OUT, 'runs.csv'), rows.join('\n') + '\n');
  fs.writeFileSync(path.join(OUT, 'summary.json'), JSON.stringify({ generatedAt: new Date().toISOString(), systemModel: SETTINGS.model, byModel, byScenario }, null, 2));
  const f = (v, d = 1) => (v == null ? '–' : Number(v).toFixed(d));
  const md = ['| Model | Runs ok | Failed | Median s | 90th pct s | Mean cost US$ | Mean in tokens | Mean out tokens | Issues per draft | Drafts with no issue | [NEED] asks |', '|---|---|---|---|---|---|---|---|---|---|---|',
    ...byModel.map((m) => `| ${m.model} | ${m.runs} | ${m.failed} | ${f(m.medianSec)} | ${f(m.p90Sec)} | ${f(m.meanCostUsd, 4)} | ${f(m.meanInTokens, 0)} | ${f(m.meanOutTokens, 0)} | ${f(m.issuesPerDraft, 2)} | ${m.draftsWithNoIssue}/${m.runs} | ${m.needs} |`)];
  fs.writeFileSync(path.join(OUT, 'summary.md'), md.join('\n') + '\n');
  console.log(md.join('\n'));
}

const FREE = path.join(OUT, 'free-plan');
const FREE_LABEL = 'claude-ai-free-plan';

function freeKit() {
  fs.mkdirSync(path.join(FREE, 'prompts'), { recursive: true });
  fs.mkdirSync(path.join(FREE, 'answers'), { recursive: true });
  for (const s of scenarios()) {
    const src = path.join(PROMPTS, `${s.id}.txt`);
    if (fs.existsSync(src)) fs.copyFileSync(src, path.join(FREE, 'prompts', `${s.id}.txt`));
  }
  const times = path.join(FREE, 'times.txt');
  if (!fs.existsSync(times)) fs.writeFileSync(times, scenarios().map((s) => `${s.id} `).join('\n') + '\n');
  console.log(`Prompts copied to ${path.join(FREE, 'prompts')}`);
}

function importFree() {
  const times = {};
  const tf = path.join(FREE, 'times.txt');
  if (fs.existsSync(tf)) for (const line of fs.readFileSync(tf, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^(S\d+)\s+(\d+(?:\.\d+)?)/);
    if (m) times[m[1]] = Number(m[2]);
  }
  const mf = path.join(FREE, 'model.txt');
  const shownModel = fs.existsSync(mf) ? fs.readFileSync(mf, 'utf8').trim() : '';
  fs.mkdirSync(RAW, { recursive: true });
  let n = 0;
  for (const s of scenarios()) {
    const f = path.join(FREE, 'answers', `${s.id}.txt`);
    if (!fs.existsSync(f)) { console.log(`${s.id}: no answer yet`); continue; }
    const text = fs.readFileSync(f, 'utf8').trim();
    if (!text) { console.log(`${s.id}: answer file is empty`); continue; }
    const rec = { scenario: s.id, business: s.business, skill: s.skill, model: FREE_LABEL, run: 1, at: new Date().toISOString(),
      ok: true, text, wallMs: times[s.id] != null ? times[s.id] * 1000 : null, costUsd: 0, usage: {},
      note: `Pasted by hand from a free claude.ai chat${shownModel ? ` (model shown: ${shownModel})` : ''}` };
    fs.writeFileSync(path.join(RAW, `${s.id}__${FREE_LABEL}__r1.json`), JSON.stringify(rec, null, 2));
    n += 1;
  }
  console.log(`${n} free-plan answers imported; run --report next.`);
}

(async () => {
  if (flag('free-kit')) freeKit();
  else if (flag('import-free')) importFree();
  else if (flag('capture')) await capture();
  else if (flag('run')) await run();
  else if (flag('report')) report();
  else console.log('Use --capture, --run, --report, --free-kit or --import-free (see the top of this file).');
})();
