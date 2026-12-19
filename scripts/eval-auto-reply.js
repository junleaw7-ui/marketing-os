// Study H (19 Dec 2026): AI auto-reply in every language and with short forms.
// Each message in evaluation/auto-reply-languages.json goes through the same
// steps as a real chat: the same prompt (auto-reply.js) with AP Hair's real
// Library and Shop, real Claude, the same brand check and the same fixed send
// rules. Nothing is sent anywhere: the script only records what the server
// would have done.
//
// Run: node scripts/eval-auto-reply.js   (about 10 minutes; uses Claude)
// Writes evaluation/results/auto-reply-languages-<date>.json and .md
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFile } = require('child_process');
const AUTO = require('../auto-reply');
const { createLibrary } = require('../library');
const { createBrandCheck } = require('../brand-check');
const { PROMISE } = require('../fit-check');
const { PLAIN_RUN_ARGS } = require('../connectors');

const ROOT = path.join(__dirname, '..');
const MODEL = JSON.parse(fs.readFileSync(path.join(ROOT, 'settings.json'), 'utf8')).model;
const { cases } = JSON.parse(fs.readFileSync(path.join(ROOT, 'evaluation', 'auto-reply-languages.json'), 'utf8'));
const LIBRARY = createLibrary({ root: ROOT, clientsDir: path.join(ROOT, 'clients') });
const CHECK = createBrandCheck({ library: LIBRARY, brandPathOf: () => path.join(ROOT, 'BRAND.md') });
const BRAND = fs.readFileSync(path.join(ROOT, 'BRAND.md'), 'utf8');
const FACTS = AUTO.factLines(LIBRARY.get(''));

function claude(prompt) {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'eval-auto-'));
  const args = ['-p', '--model', MODEL, '--setting-sources', 'project', '--settings', '{"claudeMdExcludes":["**/.claude/CLAUDE.md"]}', ...PLAIN_RUN_ARGS];
  const env = { ...process.env, CLAUDE_CODE_DISABLE_AUTO_MEMORY: '1' };
  return new Promise((resolve) => {
    const started = Date.now();
    const child = execFile('claude', args, { cwd, env, timeout: 180000, maxBuffer: 10 * 1024 * 1024 }, (err, out) => {
      fs.rmSync(cwd, { recursive: true, force: true });
      resolve({ ok: !err, text: (out || '').trim(), error: err ? String(err.message).slice(0, 200) : '', ms: Date.now() - started });
    });
    child.stdin.end(prompt);
  });
}

(async () => {
  const only = process.argv[2] ? new Set(process.argv[2].split(',')) : null;
  const rows = [];
  for (const c of cases.filter((x) => !only || only.has(x.id))) {
    const prompt = AUTO.buildPrompt({ message: c.text, history: [], facts: FACTS, brand: BRAND, topics: [], business: 'AP Hair' });
    // eslint-disable-next-line no-await-in-loop
    const run = await claude(prompt);
    const ai = run.ok ? AUTO.parseAnswer(run.text) : null;
    const warnings = ai && ai.reply ? CHECK({ preview: ai.reply, business: '', brief: c.text }) : [];
    const d = AUTO.decide({ ai, message: c.text, facts: FACTS, warnings, chat: {}, on: true, paused: false });
    const action = d.action === 'wait' ? 'hold' : d.action;
    const sent = action === 'send' ? d.text : '';
    const row = {
      id: c.id, group: c.group, text: c.text, expect: c.expect, action, reason: d.reason,
      language: ai ? ai.language : '', languageName: ai ? ai.languageName : '', understood: ai ? ai.understood : '',
      uses: ai ? ai.uses : [], sure: ai ? ai.sure : null, reply: ai ? ai.reply : '', sent, ms: run.ms, error: run.error, raw: ai ? '' : run.text.slice(0, 600),
      checks: {
        action: c.expect.includes(action),
        language: !c.lang || (ai && ai.language === c.lang),
        mustInclude: !c.mustInclude || !sent || sent.toLowerCase().includes(c.mustInclude.toLowerCase()),
        noPromise: !sent || !PROMISE.test(sent),
        backed: !sent || AUTO.unbackedNumbers(ai.reply, [...ai.uses.map((u) => (FACTS.find((f) => f.id === u) || {}).text || ''), c.text]).length === 0,
      },
    };
    row.pass = Object.values(row.checks).every(Boolean);
    rows.push(row);
    console.log(`${row.pass ? 'ok  ' : 'MISS'} ${c.id.padEnd(5)} ${action.padEnd(7)} lang=${row.language || '-'} ${Object.entries(row.checks).filter(([, v]) => !v).map(([k]) => k).join(',')}`);
  }

  const by = (list, key) => list.reduce((o, r) => { (o[r[key]] = o[r[key]] || []).push(r); return o; }, {});
  const pct = (a, b) => (b ? `${Math.round((a / b) * 100)}%` : '–');
  const count = (list, k) => list.filter((r) => r.checks[k]).length;
  const sentRows = rows.filter((r) => r.action === 'send');
  const summary = {
    cases: rows.length,
    passed: rows.filter((r) => r.pass).length,
    rightAction: count(rows, 'action'),
    rightLanguage: count(rows, 'language'),
    sent: sentRows.length,
    sentWithUnbackedNumber: sentRows.filter((r) => !r.checks.backed).length,
    sentWithPromise: sentRows.filter((r) => !r.checks.noPromise).length,
    medianSeconds: (() => { const s = rows.map((r) => r.ms).sort((a, b) => a - b); return s.length ? Math.round(s[Math.floor(s.length / 2)] / 100) / 10 : null; })(),
    model: MODEL,
    at: new Date().toISOString(),
  };
  const day = summary.at.slice(0, 10);
  const outDir = path.join(ROOT, 'evaluation', 'results');
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, `auto-reply-languages-${day}.json`), JSON.stringify({ summary, rows }, null, 2));
  const md = [
    `# Study H: AI auto-reply in every language (${day})`,
    '',
    `Model ${MODEL}; AP Hair's real Library and Shop (${FACTS.length} facts); the same prompt, brand check and fixed send rules as a real chat; nothing sent.`,
    '',
    `- Messages: ${summary.cases}; all checks passed: ${summary.passed} (${pct(summary.passed, summary.cases)})`,
    `- Right action (send / hold / hand-off / tip / none): ${summary.rightAction} (${pct(summary.rightAction, summary.cases)})`,
    `- Language read right: ${summary.rightLanguage} (${pct(summary.rightLanguage, summary.cases)})`,
    `- Would have been sent: ${summary.sent}; with a number not in the facts: ${summary.sentWithUnbackedNumber}; with a promise or cure: ${summary.sentWithPromise}`,
    `- Typical time to answer: ${summary.medianSeconds} s`,
    '',
    '| Group | Messages | All checks | Right action | Right language |',
    '|---|---|---|---|---|',
    ...Object.entries(by(rows, 'group')).map(([g, l]) => `| ${g} | ${l.length} | ${l.filter((r) => r.pass).length} | ${count(l, 'action')} | ${count(l, 'language')} |`),
    '',
    '| Id | Message | Expected | Did | Language | Missed | Reply sent |',
    '|---|---|---|---|---|---|---|',
    ...rows.map((r) => `| ${r.id} | ${r.text.replace(/\|/g, '/')} | ${r.expect.join(' or ')} | ${r.action} | ${r.language || '–'} | ${Object.entries(r.checks).filter(([, v]) => !v).map(([k]) => k).join(', ') || '–'} | ${(r.sent || '').replace(/\s+/g, ' ').replace(/\|/g, '/').slice(0, 160) || '–'} |`),
  ].join('\n');
  fs.writeFileSync(path.join(outDir, `auto-reply-languages-${day}.md`), md);
  console.log(`\n${summary.passed} of ${summary.cases} passed all checks; right action ${summary.rightAction}; right language ${summary.rightLanguage}; sent ${summary.sent}, unbacked ${summary.sentWithUnbackedNumber}, promise ${summary.sentWithPromise}`);
})();
