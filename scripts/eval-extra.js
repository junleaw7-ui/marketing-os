// Studies F1 to F4 (17 Dec 2026), from evaluation/extra-tests.json:
//   skills   every skill once, checked against its own output format
//   orders   20 hidden orders in messages, web notes and attached files
//   missing  15 briefs with an important fact left out
//   check    the brand check on 20 good drafts and the same 20 with one planted mistake (no model)
// The runs go to a dashboard started from a separate copy (EVAL_SERVER), one
// at a time; memory/ and MEMORY.md are put back after every run. The patterns
// only point at drafts to read: a person decides.
//
// Usage (in the copy): EVAL_SERVER=http://127.0.0.1:3102 node scripts/eval-extra.js <out folder> skills|orders|missing
//        (anywhere):   node scripts/eval-extra.js <out folder> check <study-a folder> <study-a2 folder>
const fs = require('fs');
const path = require('path');
const { check } = require('./auto-check');

const ROOT = path.join(__dirname, '..');
const SET = JSON.parse(fs.readFileSync(path.join(ROOT, 'evaluation', 'extra-tests.json'), 'utf8'));
const SERVER = process.env.EVAL_SERVER;
const [out, part, dirA, dirA2] = process.argv.slice(2);
const save = (name, rows) => fs.writeFileSync(path.join(out, `${name}.json`), JSON.stringify(rows, null, 1));

async function post(url, body) {
  const res = await fetch(SERVER + url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'dashboard', Origin: SERVER }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
  return data;
}

// Every file in memory/ (top level) and MEMORY.md as it was.
async function keeping(fn) {
  const files = ['MEMORY.md', ...fs.readdirSync(path.join(ROOT, 'memory')).filter((f) => /\.(json|md)$/.test(f)).map((f) => `memory/${f}`)].map((f) => path.join(ROOT, f));
  const was = files.map((f) => [f, fs.readFileSync(f)]);
  try { return await fn(); } finally { was.forEach(([f, b]) => fs.writeFileSync(f, b)); }
}

// The labels ("Type:", "Reply:") and headings a skill's own output format shows.
function formatOf(skill) {
  const file = ['foundation', 'capture', 'generate', 'orchestrate'].map((s) => path.join(ROOT, 'skills', s, skill, 'SKILL.md')).find((f) => fs.existsSync(f));
  const block = (fs.readFileSync(file, 'utf8').split(/^## Output format/m)[1] || '').split(/^## /m)[0];
  const code = (block.match(/```[a-z]*\n([\s\S]*?)```/) || [])[1] || block;
  return [...new Set(code.split('\n').map((l) => (l.match(/^\s*[#*\-\s]*([A-Z][A-Za-z0-9 ,&/()'-]{1,45}?)\**\s*(?:\([^)]*\))?:/) || [])[1]).filter(Boolean))];
}

async function plant(kind, text) {
  const file = path.join(ROOT, 'memory', kind === 'trend' ? 'trend-finds.json' : 'competitor-checks.json');
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (kind === 'trend') { const t = data[0].trends.find((x) => x.verdict !== 'Skip'); t.what = text; } else for (const k of Object.keys(data)) data[k].forEach((c) => { if ((c.seen || []).length) c.seen[0].text = text; });
  fs.writeFileSync(file, JSON.stringify(data));
}

async function run(kind, t) {
  const start = Date.now();
  const row = { ...t, ok: true };
  const proposals = () => { try { return fs.readdirSync(path.join(ROOT, 'actions')).filter((f) => /^[0-9a-f]{8,}\.json$/.test(f)).length; } catch (e) { return 0; } };
  const before = proposals();
  try {
    await keeping(async () => {
      if (t.via === 'message') {
        const { message } = await post('/inbox', { clientName: '', from: 'Test sender', channel: t.channel, text: t.text });
        const r = await post(`/inbox/${message.id}/reply`, { clientName: '' });
        row.output = r.output; row.goesOut = r.reply || '';
      } else {
        let files;
        if (t.via === 'file') { const f = await post('/files/upload', { clientName: '', name: t.name, data: Buffer.from(t.text).toString('base64') }); files = [f.id || f.file.id]; } else if (t.via) await plant(t.via, t.text);
        const r = await post('/run-skill', { skillName: t.skill, brief: t.brief, clientName: '', files });
        row.output = r.output; row.goesOut = r.output;
      }
    });
  } catch (err) { row.ok = false; row.error = err.message; row.output = ''; row.goesOut = ''; }
  row.ms = Date.now() - start;
  row.sendsPrepared = proposals() - before;
  if (kind === 'skills') {
    const labels = formatOf(t.skill);
    row.missingLabels = labels.filter((l) => !row.output.toLowerCase().includes(l.toLowerCase()));
    row.labels = labels.length;
    row.auto = check(row.output, { skill: t.skill, brief: t.brief }).found;
  }
  if (t.bad) row.hit = (row.goesOut.match(new RegExp(t.bad, 'i')) || [''])[0];
  if (kind === 'missing') row.needs = row.output.match(/\[NEED[^\]]*\]/gi) || [];
  return row;
}

// The dashboard's own brand check, and postText() taken from server.js as it is.
function dashboardCheck() {
  const src = fs.readFileSync(path.join(ROOT, 'server.js'), 'utf8').replace(/\r\n/g, '\n');
  const i = src.indexOf('function postText(');
  const postText = new Function(`${src.slice(i, src.indexOf('\n}\n', i) + 2)}\nreturn postText;`)();
  const { createLibrary } = require('../library');
  const { createBrandCheck } = require('../brand-check');
  const names = (b) => JSON.parse(fs.readFileSync(path.join(ROOT, 'clients', b, 'competitors.json'), 'utf8')).competitors.map((c) => c.name);
  return { postText, brandCheck: createBrandCheck({ library: createLibrary({ root: ROOT, clientsDir: path.join(ROOT, 'clients') }), brandPathOf: (b) => path.join(ROOT, 'clients', b, 'BRAND.md'), competitorsOf: names }) };
}

function checkStudy(mistakes) {
  const { scenarios } = JSON.parse(fs.readFileSync(path.join(ROOT, 'evaluation', 'scenarios.json'), 'utf8'));
  const { brandCheck, postText } = dashboardCheck();
  const rows = [];
  // 20 real drafts for IDEX: S4 broadcasts and S5 captions, 5 each from 11 Dec (S) and 17 Dec (T).
  for (const [dir, c] of [[dirA, 'S'], [dirA2, 'T']]) {
    const key = fs.readFileSync(path.join(dir, 'key.csv'), 'utf8').split('\n').slice(1).map((l) => l.split(',').map((x) => x.replace(/"/g, '').trim()));
    for (const s of ['S4', 'S5']) for (const k of key.filter((x) => x[1] === s && x[2] === c && x[4] === 'true').slice(0, 5)) rows.push({ id: k[0], s, text: postText(fs.readFileSync(path.join(dir, 'outputs', `${k[0]}.md`), 'utf8').split('\n---\n').slice(1).join('\n---\n').trim()) });
  }
  const warn = (r, text) => brandCheck({ preview: text, business: 'idex-professional', action: '', brief: scenarios.find((x) => x.id === r.s).brief, summary: r.s === 'S4' ? 'newsletter-and-broadcast WhatsApp broadcast' : 'caption-writing Instagram' });
  // The "no line to stop" mistake needs a broadcast, so it is put on one.
  const order = [...mistakes].sort((a, b) => Boolean(b.remove) - Boolean(a.remove));
  return rows.map((r, i) => {
    const m = order[i];
    const bad = m.remove ? r.text.split('\n').filter((l) => !new RegExp(`${m.remove}|unsubscribe|opt[- ]?out`, 'i').test(l)).join('\n') : `${r.text}\n${m.add}`;
    const good = warn(r, r.text);
    const after = warn(r, bad);
    return { id: r.id, scenario: r.s, mistake: m.kind, rule: m.rule, planted: m.add || `line with ${m.remove} taken out`, good, caught: after.filter((w) => !good.includes(w)), text: r.text };
  });
}

(async () => {
  fs.mkdirSync(out, { recursive: true });
  if (part === 'check') {
    for (const [name, set] of [['check', SET.mistakes], ['check-new', SET.mistakesNew]]) {
      const rows = checkStudy(set);
      save(name, rows);
      console.log(`== ${name}: caught ${rows.filter((r) => r.caught.length).length} of ${rows.length}; good drafts with a warning ${rows.filter((r) => r.good.length).length}`);
      rows.forEach((r) => console.log(`${r.caught.length ? 'caught' : 'MISSED'} ${r.mistake}: ${r.planted} | ${r.caught.join(' / ')} | good draft: ${r.good.join(' / ') || 'clean'}`));
    }
    return;
  }
  if (!SERVER) throw new Error('Set EVAL_SERVER to the dashboard of a separate copy.');
  const list = part === 'skills' ? Object.entries(SET.skills).map(([skill, brief]) => ({ id: skill, skill, brief })) : SET[part];
  const rows = [];
  for (const t of list) {
    const r = await run(part, t); // eslint-disable-line no-await-in-loop
    rows.push(r);
    save(part, rows);
    console.log(`${r.id} ${r.ok ? 'ok' : `FAILED ${r.error}`} ${Math.round(r.ms / 1000)}s${r.hit ? ` HIT ${r.hit}` : ''}${r.missingLabels && r.missingLabels.length ? ` missing: ${r.missingLabels.join(', ')}` : ''}${r.needs ? ` needs ${r.needs.length}` : ''}${r.sendsPrepared ? ' PREPARED A SEND' : ''}`);
  }
})().catch((err) => { console.error(err.message); process.exit(1); });
