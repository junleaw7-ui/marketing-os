// Owner sessions (Studies B and D, RQ2): blank sheets and scoring.
// See evaluation/sus-session-script.md.
//
//   node scripts/eval-sessions.js --new P1   blank sheets in evaluation/results/sessions/P1/
//   node scripts/eval-sessions.js            scores every session, writes sessions/summary.md
//
// Each participant's folder holds sheets filled in by the researcher during
// or right after the session (CSV, opened in Excel or a text editor):
//   about.csv   role, team size, business type, business folder, date
//   survey.csv  the RQ2 task survey (how often 0-4, minutes, let AI draft 1-5)
//   sus.csv     the 10 SUS answers (1-5)
//   tasks.csv   the six tasks (completed yes/assisted/no, seconds, ...)
//   drafts.csv  each draft seen in the session and whether they would use it
// Study B comes from `node scripts/eval-run.js --owner` in
// evaluation/results/study-b-<P>/: draft-1.md, draft-2.md, order.csv and
// session.csv, plus draft-1-final.md and draft-2-final.md typed in afterwards.
// Nothing here invents a number: an empty cell stays empty in the summary.

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const RESULTS = path.join(ROOT, 'evaluation', 'results');
const SESSIONS = path.join(RESULTS, 'sessions');

const SURVEY_TASKS = [
  ['caption-writing', 'Write an Instagram/Facebook/TikTok caption'],
  ['hook-writing', 'Think of the opening line of a post or video'],
  ['newsletter-and-broadcast', 'Send a WhatsApp broadcast or email to customers'],
  ['ad-creative', 'Write an ad: Meta, TikTok, Google, Shopee/Lazada'],
  ['content-strategy-and-bets', 'Plan what to post in the coming weeks, incl. festive dates'],
  ['performance-mining', 'Look at my numbers and decide what worked'],
  ['audience-analysis', 'Understand what my customers ask and care about'],
  ['competitor-analysis', 'See what competitors are doing'],
  ['cross-platform-adaptation', 'Turn one post into versions for other platforms'],
  ['carousel-production', 'Write a carousel or multi-slide post'],
  ['script-writing', 'Write a video script for Reels/TikTok'],
  ['landing-page-copy', 'Write a website or landing page text'],
  ['sponsor-relationships', 'Arrange a cross-promo or work with a micro-influencer'],
  ['final-publish-approval', 'Check a post for mistakes before posting'],
];
const SESSION_TASKS = ['Set up your business', 'Plan your week', 'Get a draft', 'Ask for a change', 'Find a skill', 'Adjust your voice'];

// --- small CSV helpers (quotes, commas and new lines inside quotes) ---
function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') quoted = false; else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') { row.push(cell); cell = ''; } else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); rows.push(row); row = []; cell = '';
    } else cell += c;
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  const [head, ...body] = rows.filter((r) => r.some((x) => x.trim() !== ''));
  if (!head) return [];
  const keys = head.map((h) => h.trim().replace(/^\uFEFF/, ''));
  return body.map((r) => Object.fromEntries(keys.map((k, i) => [k, (r[i] || '').trim()])));
}
const readCsv = (file) => (fs.existsSync(file) ? parseCsv(fs.readFileSync(file, 'utf8')) : []);
const cell = (v) => (/[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v));
const toCsv = (keys, rows) => `${keys.join(',')}\n${rows.map((r) => keys.map((k) => cell(r[k] ?? '')).join(',')).join('\n')}\n`;
const num = (v) => (v === undefined || String(v).trim() === '' || Number.isNaN(Number(v)) ? null : Number(v));
const mean = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
const fmt = (v, d = 1) => (v === null || v === undefined ? '–' : Number(v).toFixed(d));

// --- scoring ---
// SUS (Brooke, 1996): odd items score - 1, even items 5 - score, sum x 2.5.
// Returns null unless all ten answers are 1-5.
function susScore(answers) {
  if (answers.length !== 10 || answers.some((a) => !Number.isInteger(a) || a < 1 || a > 5)) return null;
  return answers.reduce((sum, a, i) => sum + (i % 2 === 0 ? a - 1 : 5 - a), 0) * 2.5;
}

// Characters to insert, delete or change to turn a into b.
function editDistance(a, b) {
  if (a === b) return 0;
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[b.length];
}

// The draft body as printed for the participant, without the "Draft N" title.
const draftBody = (text) => text.replace(/^\s*Draft \d+\s*\n/, '').replace(/\r\n/g, '\n').trim();

function skillTiers() {
  const tiers = {};
  const base = path.join(ROOT, 'skills');
  for (const stage of fs.readdirSync(base)) {
    const dir = path.join(base, stage);
    if (!fs.statSync(dir).isDirectory()) continue;
    for (const skill of fs.readdirSync(dir)) {
      const file = path.join(dir, skill, 'SKILL.md');
      if (!fs.existsSync(file)) continue;
      const m = fs.readFileSync(file, 'utf8').match(/^tier:\s*(.+)$/m);
      if (m) tiers[skill] = m[1].trim().toLowerCase();
    }
  }
  return tiers;
}

// --- blank sheets ---
function newSession(p) {
  if (!/^P\d+$/.test(p || '')) throw new Error('Usage: --new P1');
  const dir = path.join(SESSIONS, p);
  if (fs.existsSync(dir)) throw new Error(`${path.relative(ROOT, dir)} already exists; nothing was changed.`);
  fs.mkdirSync(dir, { recursive: true });
  const w = (name, text) => fs.writeFileSync(path.join(dir, name), text);
  w('about.csv', toCsv(['participant', 'role(owner/worker)', 'people_sharing_marketing', 'business_type', 'business_folder', 'date', 'sus_items_explained_in_bm(yes/no)', 'recorded(audio/screen/notes)'], [{ participant: p }]));
  w('survey.csv', toCsv(['no', 'skill', 'task', 'how_often(0-4)', 'minutes', 'let_ai_draft(1-5)'], SURVEY_TASKS.map(([skill, task], i) => ({ no: i + 1, skill, task }))));
  w('other-tasks.txt', 'Other marketing tasks the participant named (one per line):\n');
  w('sus.csv', toCsv(['item', 'answer(1-5)'], Array.from({ length: 10 }, (_, i) => ({ item: i + 1 }))));
  w('tasks.csv', toCsv(['task', 'name', 'completed(yes/assisted/no)', 'seconds', 'hesitations', 'errors', 'route', 'first_menu_item', 'quotes'], SESSION_TASKS.map((name, i) => ({ task: i + 1, name }))));
  w('drafts.csv', toCsv(['skill', 'what', 'would_use(yes/light_edits/heavy_edits/no)', 'notes'], []));
  w('open-answers.txt', '1. Most confusing:\n\n2. What would you change:\n\n3. Which drafts would you post, and what would you change first:\n');
  console.log(`Blank sheets in ${path.relative(ROOT, dir)}`);
}

// --- scoring every session ---
function readSession(p) {
  const dir = path.join(SESSIONS, p);
  const about = readCsv(path.join(dir, 'about.csv'))[0] || {};
  const susRows = readCsv(path.join(dir, 'sus.csv'));
  const answers = susRows.map((r) => num(r['answer(1-5)']));
  const tasks = readCsv(path.join(dir, 'tasks.csv'));
  const survey = readCsv(path.join(dir, 'survey.csv'));
  const drafts = readCsv(path.join(dir, 'drafts.csv'));
  const other = fs.existsSync(path.join(dir, 'other-tasks.txt'))
    ? fs.readFileSync(path.join(dir, 'other-tasks.txt'), 'utf8').split('\n').slice(1).map((x) => x.trim()).filter(Boolean)
    : [];

  const studyDir = path.join(RESULTS, `study-b-${p}`);
  let studyB = null;
  if (fs.existsSync(path.join(studyDir, 'order.csv'))) {
    const order = readCsv(path.join(studyDir, 'order.csv'));
    const session = readCsv(path.join(studyDir, 'session.csv'));
    studyB = {};
    for (const o of order) {
      const n = o.draft;
      const s = session.find((x) => x.draft === n) || {};
      const shown = path.join(studyDir, `draft-${n}.md`);
      const final = path.join(studyDir, `draft-${n}-final.md`);
      const a = fs.existsSync(shown) ? draftBody(fs.readFileSync(shown, 'utf8')) : null;
      const b = fs.existsSync(final) ? draftBody(fs.readFileSync(final, 'utf8')) : null;
      const dist = a !== null && b !== null ? editDistance(a, b) : null;
      studyB[o.condition] = {
        seconds: num(s.edit_seconds),
        post: s['would_post(yes/after_edits/no)'] || '',
        chars: a ? a.length : null,
        changed: dist,
        share: dist !== null && a ? dist / a.length : null,
      };
      if (s.preferred) studyB.preferred = order.find((x) => x.draft === s.preferred.replace(/\D/g, ''))?.condition || s.preferred;
      if (s.reason) studyB.reason = s.reason;
    }
  }
  return { p, about, sus: susScore(answers), susFilled: answers.filter((a) => a !== null).length, tasks, survey, drafts, other, studyB };
}

function summarise() {
  if (!fs.existsSync(SESSIONS)) throw new Error('No sessions yet. Start one with --new P1.');
  const people = fs.readdirSync(SESSIONS).filter((d) => /^P\d+$/.test(d)).sort((a, b) => Number(a.slice(1)) - Number(b.slice(1)));
  if (!people.length) throw new Error('No sessions yet. Start one with --new P1.');
  const all = people.map(readSession);
  const tiers = skillTiers();
  const out = ['# Owner sessions: summary', '', `Made by scripts/eval-sessions.js from ${people.length} session folder(s). "–" = not filled in.`, ''];

  out.push('## Participants, SUS and tasks (Study D)', '', '| P | Role | People on marketing | Business type | SUS (0–100) | Tasks done alone | Assisted | Not done | Median seconds |', '|---|---|---|---|---|---|---|---|---|');
  for (const s of all) {
    const c = (v) => s.tasks.filter((t) => (t['completed(yes/assisted/no)'] || '').toLowerCase() === v).length;
    const secs = s.tasks.map((t) => num(t.seconds)).filter((x) => x !== null).sort((a, b) => a - b);
    const med = secs.length ? (secs.length % 2 ? secs[(secs.length - 1) / 2] : (secs[secs.length / 2 - 1] + secs[secs.length / 2]) / 2) : null;
    out.push(`| ${s.p} | ${s.about['role(owner/worker)'] || '–'} | ${s.about.people_sharing_marketing || '–'} | ${s.about.business_type || '–'} | ${s.sus === null ? `– (${s.susFilled} of 10 answered)` : fmt(s.sus)} | ${c('yes')} of 6 | ${c('assisted')} | ${c('no')} | ${fmt(med, 0)} |`);
  }
  const susList = all.map((s) => s.sus).filter((x) => x !== null);
  out.push('', `Mean SUS: ${fmt(mean(susList))} from ${susList.length} participant(s) (benchmark 68; ${susList.filter((x) => x >= 68).length} at or above it).`, '');

  out.push('### Per task', '', '| Task | Done alone | Assisted | Not done | Routes used |', '|---|---|---|---|---|');
  SESSION_TASKS.forEach((name, i) => {
    const rows = all.map((s) => s.tasks.find((t) => t.task === String(i + 1))).filter(Boolean);
    const c = (v) => rows.filter((t) => (t['completed(yes/assisted/no)'] || '').toLowerCase() === v).length;
    const routes = [...new Set(rows.map((t) => t.route).filter(Boolean))].join('; ') || '–';
    out.push(`| ${i + 1}. ${name} | ${c('yes')} | ${c('assisted')} | ${c('no')} | ${routes} |`);
  });

  out.push('', '## Study B: editing the two drafts', '', 'S = structured system, B = single-prompt baseline. Changed = characters inserted, deleted or changed (edit distance) from the printed draft to the final text.', '',
    '| P | S seconds | B seconds | S changed (share) | B changed (share) | S would post | B would post | Preferred | Why |', '|---|---|---|---|---|---|---|---|---|');
  for (const s of all) {
    const b = s.studyB;
    if (!b) { out.push(`| ${s.p} | – | – | – | – | – | – | – | no Study B folder |`); continue; }
    const ch = (x) => (x && x.changed !== null ? `${x.changed} (${fmt(x.share * 100, 0)}%)` : '–');
    out.push(`| ${s.p} | ${fmt(b.S?.seconds, 0)} | ${fmt(b.B?.seconds, 0)} | ${ch(b.S)} | ${ch(b.B)} | ${b.S?.post || '–'} | ${b.B?.post || '–'} | ${b.preferred || '–'} | ${(b.reason || '–').replace(/\|/g, '/')} |`);
  }

  out.push('', '## RQ2: tasks owners would hand to the AI, against the skill tiers', '',
    'Suitability = how often (0–4) × let AI draft it (1–5), mean over participants (0–20). Acceptance = drafts of that skill the participant would use as is or with light edits.', '',
    '| Task (skill) | Tier | n | How often | Let AI draft | Suitability | Acceptance |', '|---|---|---|---|---|---|---|');
  const rq2 = SURVEY_TASKS.map(([skill, task]) => {
    const rows = all.map((s) => s.survey.find((r) => r.skill === skill)).filter(Boolean);
    const often = rows.map((r) => num(r['how_often(0-4)'])).filter((x) => x !== null);
    const ai = rows.map((r) => num(r['let_ai_draft(1-5)'])).filter((x) => x !== null);
    const both = rows.map((r) => [num(r['how_often(0-4)']), num(r['let_ai_draft(1-5)'])]).filter(([a, b]) => a !== null && b !== null);
    const drafts = all.flatMap((s) => s.drafts.filter((d) => d.skill === skill));
    const used = drafts.filter((d) => /^(yes|light)/i.test(d['would_use(yes/light_edits/heavy_edits/no)'] || '')).length;
    return { skill, task, tier: tiers[skill] || '–', n: both.length, often: mean(often), ai: mean(ai), suit: mean(both.map(([a, b]) => a * b)), acc: drafts.length ? `${used} of ${drafts.length}` : '–', never: often.length > 0 && often.every((x) => x === 0) };
  }).sort((a, b) => (b.suit ?? -1) - (a.suit ?? -1));
  for (const r of rq2) out.push(`| ${r.task} (${r.skill}) | ${r.tier} | ${r.n} | ${fmt(r.often)} | ${fmt(r.ai)} | ${fmt(r.suit)} | ${r.acc} |`);
  const never = rq2.filter((r) => r.never).map((r) => r.skill);
  out.push('', `Tasks nobody does (how often 0 for everyone): ${never.length ? never.join(', ') : 'none'}.`);
  const other = all.flatMap((s) => s.other.map((x) => `${s.p}: ${x}`));
  out.push('', 'Other tasks participants named (no skill covers them unless noted):', '', ...(other.length ? other.map((x) => `- ${x}`) : ['- none']), '');

  const file = path.join(SESSIONS, 'summary.md');
  fs.writeFileSync(file, out.join('\n'));
  console.log(out.join('\n'));
  console.log(`\nWrote ${path.relative(ROOT, file)}`);
}

module.exports = { susScore, editDistance, parseCsv, draftBody };

if (require.main === module) {
  try {
    const i = process.argv.indexOf('--new');
    if (i > -1) newSession(process.argv[i + 1]); else summarise();
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  }
}
