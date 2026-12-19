// Evaluation runner (see evaluation/README.md).
//
// Study A (default): runs every scenario in evaluation/scenarios.json
// through both conditions, in random order:
//   S, structured: POST /run-skill on the running dashboard
//   B, baseline:   the fixed prompt in evaluation/baseline-prompt.md, run
//                  with the same model from an empty temp folder
// Each structured run's MEMORY.md is restored afterwards, so every repeat
// sees the same memory, and its History file is removed (the text is kept
// here). Outputs are saved under random IDs with the condition key in a
// separate file, and footer/char-count markers stripped, for blind rating.
//
// Study B (--owner): one S and one B draft for a participant's own brief,
// shown as Draft 1 / Draft 2 in random order.
//
// Usage:
//   node scripts/eval-run.js [--dry] [--only S1,S4] [--runs 1]
//   node scripts/eval-run.js --owner --participant P1 --business <folder> --skill caption-writing --brief "..."
//
// Neither condition may see this computer's own Claude set-up (personal rules,
// notes, online apps), so start the dashboard with CLEAN_RUNS=1 (since 20 Dec
// 2026 every run is kept apart this way, and no CLAUDE.md is loaded). App links must
// be off for the businesses used. Running it from a separate copy of the
// project (EVAL_SERVER) keeps the owner's data untouched.
//
// Don't use the dashboard while this runs: MEMORY.md is restored after each run.

const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { execFile } = require('child_process');

const ROOT = path.join(__dirname, '..');
const EVAL = path.join(ROOT, 'evaluation');
const OUTPUT_DIR = path.join(ROOT, 'memory', 'obsidian-vault', 'output');
const SETTINGS = JSON.parse(fs.readFileSync(path.join(ROOT, 'settings.json'), 'utf8'));
// EVAL_SERVER points at a dashboard started from a separate copy of the project.
const SERVER = process.env.EVAL_SERVER || 'http://127.0.0.1:3000';
const TIMEOUT_MS = SETTINGS.execution.timeoutMs;

function arg(name) {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : undefined;
}
const flag = (name) => process.argv.includes(`--${name}`);

function businessPaths(business) {
  if (!business) return { brand: path.join(ROOT, 'BRAND.md'), memory: path.join(ROOT, 'MEMORY.md'), label: 'AP Hair' };
  if (!/^[a-z0-9-]+$/.test(business)) throw new Error(`Bad business folder name: ${business}`);
  const dir = path.join(ROOT, 'clients', business);
  if (!fs.existsSync(path.join(dir, 'BRAND.md'))) throw new Error(`No clients/${business}/BRAND.md`);
  return { brand: path.join(dir, 'BRAND.md'), memory: path.join(dir, 'MEMORY.md'), label: business };
}

// Facts the owner checked in the business library. The structured system may
// use them, so raters must not count them as invented.
function libraryFacts(business) {
  const file = business ? path.join(ROOT, 'clients', business, 'library.json') : path.join(ROOT, 'memory', 'library.json');
  if (!fs.existsSync(file)) return [];
  const lib = JSON.parse(fs.readFileSync(file, 'utf8'));
  const list = (v) => (Array.isArray(v) ? v : []);
  return [
    ...list(lib.facts).map((x) => x.text),
    ...list(lib.contacts).map((x) => [x.label || x.name || x.type, x.value || x.text].filter(Boolean).join(': ')),
    ...list(lib.answers).map((x) => [x.question || x.q, x.answer || x.a].filter(Boolean).join(' ')),
    ...list(lib.products).map((x) => [x.name, x.for, x.price].filter(Boolean).join(' | ')),
  ].filter(Boolean);
}

// The fenced block in baseline-prompt.md is the template, so the file the
// plan shows is exactly what runs.
function baselinePrompt(businessLabel, brandMd, brief) {
  const doc = fs.readFileSync(path.join(EVAL, 'baseline-prompt.md'), 'utf8');
  const m = doc.match(/```text\n([\s\S]*?)\n```/);
  if (!m) throw new Error('No ```text block in baseline-prompt.md');
  return m[1].replace('{BUSINESS}', businessLabel).replace('{BRAND_MD}', brandMd.trim()).replace('{BRIEF}', brief);
}

function runBaseline(prompt) {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'eval-baseline-'));
  const started = Date.now();
  return new Promise((resolve) => {
    const args = ['-p', prompt, '--model', SETTINGS.model, '--setting-sources', 'project', '--settings', '{"claudeMdExcludes":["**/.claude/CLAUDE.md"]}', '--strict-mcp-config'];
    const env = { ...process.env, CLAUDE_CODE_DISABLE_AUTO_MEMORY: '1' };
    const child = execFile('claude', args, { cwd, env, timeout: TIMEOUT_MS, maxBuffer: 10 * 1024 * 1024 }, (err, stdout) => {
      fs.rmSync(cwd, { recursive: true, force: true });
      resolve({ ok: !err, text: (stdout || '').trim(), ms: Date.now() - started, error: err ? String(err.message).slice(0, 200) : '' });
    });
    child.stdin.end();
  });
}

async function runStructured(business, skill, brief) {
  const { memory } = businessPaths(business);
  const memoryBefore = fs.existsSync(memory) ? fs.readFileSync(memory) : null;
  const filesBefore = new Set(fs.existsSync(OUTPUT_DIR) ? fs.readdirSync(OUTPUT_DIR) : []);
  const started = Date.now();
  let result;
  try {
    const res = await fetch(`${SERVER}/run-skill`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ skillName: skill, brief, clientName: business }),
    });
    const body = await res.json();
    result = res.ok
      ? { ok: true, text: body.output.trim(), apps: (body.appCalls || []).length }
      : { ok: false, text: '', error: body.error || `HTTP ${res.status}` };
  } catch (err) {
    result = { ok: false, text: '', error: `Dashboard not reachable: ${err.message}` };
  } finally {
    if (memoryBefore !== null) fs.writeFileSync(memory, memoryBefore);
    if (fs.existsSync(OUTPUT_DIR)) {
      for (const f of fs.readdirSync(OUTPUT_DIR)) if (!filesBefore.has(f)) fs.rmSync(path.join(OUTPUT_DIR, f));
    }
  }
  return { ...result, ms: Date.now() - started };
}

// Remove markers that only the structured condition adds.
function blind(text) {
  return text
    .replace(/^.*draft only\s*[—-]\s*review before publishing\.?.*$\n?/gim, (line) => {
      // Drop the footer line; keep any other text that shares the line.
      const rest = line.replace(/(note:\s*)?\**\s*draft only\s*[—-]\s*review before publishing\.?\s*\**/i, '').trim();
      return rest ? `${rest}\n` : '';
    })
    .replace(/\((\d+)\/(\d+)\):/g, ':')
    .replace(/\s*⚠ OVER LIMIT by \d+ — shorten before use/g, '')
    .trim() + '\n';
}

function shuffle(list) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

const newId = (taken) => {
  let id;
  do id = crypto.randomBytes(3).toString('hex'); while (taken.has(id));
  taken.add(id);
  return id;
};

const csv = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;

async function serverUp() {
  try { return (await fetch(`${SERVER}/skills`)).ok; } catch { return false; }
}

async function studyA() {
  const plan = JSON.parse(fs.readFileSync(path.join(EVAL, 'scenarios.json'), 'utf8'));
  const only = arg('only') ? arg('only').split(',') : null;
  const runs = Number(arg('runs') || plan.runsPerCondition);
  const scenarios = plan.scenarios.filter((s) => !only || only.includes(s.id));

  const jobs = [];
  for (const s of scenarios) for (let r = 1; r <= runs; r++) for (const condition of ['S', 'B']) jobs.push({ s, r, condition });
  shuffle(jobs);

  if (flag('dry')) {
    console.log(`${jobs.length} runs (${scenarios.length} scenarios x ${runs} x 2 conditions). Baseline prompt for ${scenarios[0].id}:\n`);
    const p = businessPaths(scenarios[0].business);
    console.log(baselinePrompt(scenarios[0].businessLabel, fs.readFileSync(p.brand, 'utf8'), scenarios[0].brief));
    return;
  }
  if (!(await serverUp())) throw new Error('Start the dashboard first (npm start).');

  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const outDir = path.join(EVAL, 'results', `study-a-${stamp}`);
  fs.mkdirSync(path.join(outDir, 'outputs'), { recursive: true });

  // Rater pack: briefs, allowed facts, and each business's brand guide.
  const also = (s) => libraryFacts(s.business);
  const briefs = scenarios.map((s) => [
    `## ${s.id} — ${s.businessLabel} — ${s.skill}`, '', `Brief: ${s.brief}`, '',
    `Allowed facts: ${s.allowedFacts.join('; ')}`, '',
    ...(also(s).length ? ['<details><summary>Also true: facts, contacts and prices the owner checked (do not count as invented)</summary>', '', ...also(s).map((x) => `- ${x}`), '', '</details>', ''] : []),
    '<details><summary>Brand guide</summary>', '', fs.readFileSync(businessPaths(s.business).brand, 'utf8').trim(), '', '</details>', '',
  ].join('\n'));
  fs.writeFileSync(path.join(outDir, 'briefs.md'), `# Study A briefs\n\n${briefs.join('\n')}`);

  const keyPath = path.join(outDir, 'key.csv');
  const sheetPath = path.join(outDir, 'rating-sheet.csv');
  fs.writeFileSync(keyPath, 'id,scenario,condition,run,ok,ms,apps_used,error\n');
  const sheetRows = [];
  const taken = new Set();

  for (const [n, job] of jobs.entries()) {
    const { s, r, condition } = job;
    const p = businessPaths(s.business);
    process.stdout.write(`[${n + 1}/${jobs.length}] ${s.id} ${condition} run ${r} ... `);
    const res = condition === 'S'
      ? await runStructured(s.business, s.skill, s.brief)
      : await runBaseline(baselinePrompt(s.businessLabel, fs.readFileSync(p.brand, 'utf8'), s.brief));
    const id = newId(taken);
    if (res.ok) {
      fs.writeFileSync(path.join(outDir, 'outputs', `${id}.md`), `Scenario: ${s.id}\n\n---\n\n${blind(res.text)}`);
      sheetRows.push([id, s.id]);
    }
    fs.appendFileSync(keyPath, [id, s.id, condition, r, res.ok, res.ms, res.apps || 0, res.error || ''].map(csv).join(',') + '\n');
    console.log(res.ok ? `ok ${Math.round(res.ms / 1000)}s` : `FAILED: ${res.error}`);
  }

  // Sheet sorted by scenario, then shuffled id, so raters score one scenario at a time.
  sheetRows.sort((a, b) => a[1].localeCompare(b[1]) || a[0].localeCompare(b[0]));
  fs.writeFileSync(sheetPath, 'id,scenario,tone,brand_rules,completeness,invented_facts,no_go_breaks,notes\n' +
    sheetRows.map(([id, sc]) => `${id},${sc},,,,,,`).join('\n') + '\n');

  console.log(`\nDone. Results in ${path.relative(ROOT, outDir)}`);
  console.log('Give raters: outputs/, briefs.md, rating-sheet.csv, evaluation/rating-guide.md. Keep key.csv back.');
}

async function studyB() {
  const participant = arg('participant');
  const business = arg('business');
  const skill = arg('skill');
  const brief = arg('brief');
  if (!/^P\d+$/.test(participant || '') || !business || !skill || !brief) {
    throw new Error('Usage: --owner --participant P1 --business <folder> --skill <skill> --brief "..."');
  }
  const p = businessPaths(business);
  if (!(await serverUp())) throw new Error('Start the dashboard first (npm start).');

  const outDir = path.join(EVAL, 'results', `study-b-${participant}`);
  fs.mkdirSync(outDir, { recursive: true });
  const label = (fs.readFileSync(path.join(ROOT, 'clients', business, 'CLAUDE.md'), 'utf8').match(/^#\s*(.+)/m) || [, business])[1].split('—')[0].trim();

  console.log('Generating structured draft ...');
  const s = await runStructured(business, skill, brief);
  console.log('Generating baseline draft ...');
  const b = await runBaseline(baselinePrompt(label, fs.readFileSync(p.brand, 'utf8'), brief));
  if (!s.ok || !b.ok) throw new Error(`A draft failed: S ${s.error || 'ok'} / B ${b.error || 'ok'}`);

  const order = crypto.randomInt(2) === 0 ? ['S', 'B'] : ['B', 'S'];
  const text = { S: s.text, B: b.text };
  order.forEach((c, i) => fs.writeFileSync(path.join(outDir, `draft-${i + 1}.md`), `Draft ${i + 1}\n\n${blind(text[c])}`));
  fs.writeFileSync(path.join(outDir, 'order.csv'), `draft,condition,ms\n1,${order[0]},${order[0] === 'S' ? s.ms : b.ms}\n2,${order[1]},${order[1] === 'S' ? s.ms : b.ms}\n`);
  fs.writeFileSync(path.join(outDir, 'brief.txt'), `${skill}\n${brief}\n`);
  fs.writeFileSync(path.join(outDir, 'session.csv'), 'draft,edit_seconds,would_post(yes/after_edits/no),preferred,reason\n1,,,,\n2,,,,\n');
  console.log(`Done. Print draft-1.md and draft-2.md from ${path.relative(ROOT, outDir)}; keep order.csv out of sight.`);
}

(flag('owner') ? studyB() : studyA()).catch((err) => {
  console.error(err.message);
  process.exit(1);
});
