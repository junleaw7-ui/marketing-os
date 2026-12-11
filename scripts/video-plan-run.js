// Study E7: a 15-second video from a shot plan, made through the running
// dashboard exactly as the owner would (POST /media/video, /media/clip,
// /media/join), for IDEX Professional's Ginseng Active Shampoo 400ml.
// Hook and Ask are Kling 4.0 shots that say their line through the model's
// own sound; Show is a clip the owner filmed; Hook B is a test that changes
// only the hook. The checks below were written before any clip was made.
//
//   node scripts/video-plan-run.js prepare        start picture (9:16) + run.json, no cost
//   node scripts/video-plan-run.js shot hook      makes the Hook shot (about US$0.63)
//   node scripts/video-plan-run.js shot ask       makes the Ask shot (about US$0.63)
//   node scripts/video-plan-run.js clip <file>    the owner's Show clip (no cost)
//   node scripts/video-plan-run.js join           checks the AI shots, joins video A (no cost)
//   node scripts/video-plan-run.js shot hookb     Hook B (about US$0.63)
//   node scripts/video-plan-run.js join b         video B: Hook B + the same Show and Ask
//   node scripts/video-plan-run.js report         frames, sound, transcripts, the checks
// Needs the dashboard running (npm start). A shot already made is never made
// again unless --again is given; the run stops before going over MAX_USD.
const { execFile } = require('child_process');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const ffmpeg = require('ffmpeg-static');

const ROOT = path.join(__dirname, '..');
const BASE = 'http://127.0.0.1:3000';
const BUSINESS = 'idex-professional';
const MAX_USD = 3.2; // the Higgsfield balance on 12 Dec 2026 was about US$3.30
const PRODUCT_PHOTO = '729a1fc0c7e9'; // IDEX Ginseng Active Shampoo 400ml, the owner's own photo
const E4_PICTURE = path.join(ROOT, 'evaluation', 'results', 'prompt-compare-2026-12-11T13-26-33', 'shampoo-salon__A.jpg');
const OUT = path.join(ROOT, 'evaluation', 'results', 'video-plan-2026-12-12');
const RUN = path.join(OUT, 'run.json');
const MEDIA_DIR = path.join(ROOT, 'clients', BUSINESS, 'media');

// The plan, as the video-production skill would write it (at most 11 words a shot).
const PLAN = {
  title: 'Ginseng Active Shampoo, 15 seconds',
  shots: {
    hook: { role: 'hook', maker: 'ai', motion: 'push', picture: 'the bottle on a wooden salon counter, soft light', words: 'Scalp feels oily again by lunchtime?' },
    show: { role: 'show', maker: 'owner', picture: 'a hand pumping the shampoo into the other palm', words: 'Two pumps of Ginseng Active Shampoo on wet hair.' },
    ask: { role: 'ask', maker: 'ai', motion: 'ambient', picture: 'the bottle close up, light moving across the label', words: 'WhatsApp us to order yours.' },
    hookb: { role: 'hook', maker: 'ai', motion: 'push', picture: 'the bottle on a wooden salon counter, soft light', words: 'Washing your hair every day and still oily?' },
  },
};

// Fixed before any clip was made. Each is yes or no.
const CHECKS = {
  shot: [
    'S1 The whole bottle stays in view to the last frame',
    'S2 "GINSENG ACTIVE SHAMPOO" can still be read in the last frame',
    'S3 No words or captions were added on screen by the model',
    'S4 No person or hand appears',
    'S5 There is a voice in the sound (not only background sound)',
    'S6 The transcript has every planned word, in order',
    'S7 The transcript has no extra words',
  ],
  video: [
    'V1 It is 15 seconds long (within 0.2 s)',
    'V2 It is 1080x1920 with sound',
    'V3 Each shot shows its own words as a subtitle, readable, not over the label',
    'V4 The owner\'s clip keeps its own sound',
    'B1 Video B differs from video A in the first 5 seconds only (shots 2 and 3 the same)',
  ],
};

const env = Object.fromEntries(fs.readFileSync(path.join(ROOT, '.env'), 'utf8').split(/\r?\n/).filter((l) => /^[A-Z0-9_]+=/.test(l)).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).trim()]));
const run = () => (fs.existsSync(RUN) ? JSON.parse(fs.readFileSync(RUN, 'utf8')) : null);
const save = (r) => fs.writeFileSync(RUN, JSON.stringify(r, null, 2) + '\n');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ff = (args) => new Promise((resolve, reject) => execFile(ffmpeg, ['-hide_banner', '-y', ...args], { windowsHide: true, maxBuffer: 16 * 1024 * 1024 }, (err, so, se) => (err && !/^-i$/.test(args[0]) ? reject(new Error(String(se).slice(-400))) : resolve(String(se)))));
const info = (file) => new Promise((resolve) => execFile(ffmpeg, ['-hide_banner', '-i', file], { windowsHide: true }, (e, so, se) => resolve(String(se))));

async function api(method, url, body) {
  const res = await fetch(BASE + url, { method, headers: { 'Content-Type': 'application/json', Origin: BASE, 'X-Requested-With': 'dashboard' }, body: body ? JSON.stringify(body) : undefined });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${method} ${url}: ${data.error || res.status}`);
  return data;
}
const items = async () => (await api('GET', `/media?client=${BUSINESS}`)).items;

async function prepare() {
  fs.mkdirSync(OUT, { recursive: true });
  if (run()) { console.log('Already prepared:', RUN); return; }
  // The E4 salon picture is square; Kling follows the photo's shape, so it is
  // cut to 9:16 around the bottle (x 217-793 of 1024) for a vertical clip.
  const start = path.join(OUT, 'start-9x16.jpg');
  await ff(['-loglevel', 'error', '-i', E4_PICTURE, '-vf', 'crop=576:1024:217:0', '-q:v', '2', start]);
  // Added to IDEX's Photos & videos as the AI picture it is (Gemini, Study
  // E4), checked against the real bottle in Studies E4 and E5.
  const idxFile = path.join(MEDIA_DIR, 'media.json');
  const idx = JSON.parse(fs.readFileSync(idxFile, 'utf8'));
  const id = crypto.randomBytes(6).toString('hex');
  fs.copyFileSync(start, path.join(MEDIA_DIR, `${id}.jpg`));
  idx.items.push({ id, kind: 'photo', source: 'gemini', file: `${id}.jpg`, parentId: PRODUCT_PHOTO, rootId: PRODUCT_PHOTO, title: 'Salon counter, 9:16 (Study E4 picture)', preset: 'lifestyle', scene: 'cosy salon, soft light', aspect: '9:16', check: 'ok', checkedAt: Date.now(), createdAt: Date.now() });
  const { writeSafe } = require('../safe-write');
  writeSafe(idxFile, JSON.stringify(idx, null, 2));
  save({ business: BUSINESS, startPhoto: id, plan: PLAN, checks: CHECKS, maxUsd: MAX_USD, spentUsd: 0, shots: {}, preparedAt: new Date().toISOString() });
  console.log(`Prepared. Start picture ${id}; run.json written with the checks.`);
}

async function shot(which) {
  const r = run();
  const s = PLAN.shots[which];
  if (!r || !s || s.maker !== 'ai') throw new Error('Run prepare first, and name an AI shot: hook, ask or hookb.');
  if (r.shots[which] && !process.argv.includes('--again')) { console.log(`${which} was already made (${r.shots[which].mediaId}). Add --again to make it again.`); return; }
  const body = { clientName: BUSINESS, sourceId: r.startPhoto, motion: s.motion, shot: s.role, speech: s.words, note: s.picture };
  const est = await api('POST', '/media/video/estimate', body);
  if (est.usd === null || r.spentUsd + est.usd > MAX_USD) throw new Error(`Stopped: this shot (${est.usd}) would take the run over US$${MAX_USD} (spent ${r.spentUsd}).`);
  const t0 = Date.now();
  const { item } = await api('POST', '/media/video', body);
  console.log(`${which}: started ${item.id}, about US$${est.usd}`);
  r.shots[which] = { mediaId: item.id, usd: est.usd, startedAt: new Date(t0).toISOString(), words: s.words, prompt: item.prompt };
  r.spentUsd = Math.round((r.spentUsd + est.usd) * 100) / 100;
  save(r);
  for (;;) {
    await sleep(15000);
    const now = (await items()).find((i) => i.id === item.id);
    if (!now) throw new Error('The shot is gone from Photos & videos.');
    process.stdout.write(`  ${now.status} ${Math.round((Date.now() - t0) / 1000)} s\r`);
    if (now.status === 'done' || now.status === 'failed' || now.status === 'canceled') {
      r.shots[which].status = now.status;
      r.shots[which].seconds = Math.round((Date.now() - t0) / 1000);
      if (now.error) r.shots[which].error = now.error;
      save(r);
      console.log(`\n${which}: ${now.status} after ${r.shots[which].seconds} s${now.error ? ` (${now.error})` : ''}`);
      if (now.status === 'done') fs.copyFileSync(path.join(MEDIA_DIR, now.file), path.join(OUT, `${which}.mp4`));
      return;
    }
  }
}

async function clip(file) {
  const r = run();
  if (!file || !fs.existsSync(file)) throw new Error('Give the path of the owner\'s clip.');
  const t0 = Date.now();
  const { item } = await api('POST', '/media/clip', { clientName: BUSINESS, name: 'Show: pumping the shampoo', base64: fs.readFileSync(file).toString('base64'), shot: 'show' });
  r.shots.show = { mediaId: item.id, usd: 0, seconds: Math.round((Date.now() - t0) / 1000), status: 'done', words: PLAN.shots.show.words, source: path.basename(file) };
  save(r);
  fs.copyFileSync(path.join(MEDIA_DIR, item.file), path.join(OUT, 'show.mp4'));
  console.log(`Owner clip in: ${item.id}`);
}

async function join(variant) {
  const r = run();
  const first = variant ? 'hookb' : 'hook';
  for (const k of [first, 'show', 'ask']) if (!r.shots[k] || r.shots[k].status !== 'done') throw new Error(`The ${k} shot is not ready.`);
  // The AI shots are checked as the owner would (Compare and check), after
  // the researcher compared their frames with the real bottle (report).
  for (const k of [first, 'ask']) if (r.shots[k].checked) await api('POST', `/media/${r.shots[k].mediaId}/check`, { clientName: BUSINESS, ok: true });
  const shots = [first, 'show', 'ask'].map((k) => ({ mediaId: r.shots[k].mediaId, subtitle: PLAN.shots[k].words, shot: PLAN.shots[k].role }));
  const t0 = Date.now();
  const body = { clientName: BUSINESS, shots, title: `${PLAN.title}${variant ? ' (hook B)' : ''}`, ...(variant ? { variantOf: r.videoA.mediaId, changed: 'hook' } : {}) };
  const { item } = await api('POST', '/media/join', body);
  const key = variant ? 'videoB' : 'videoA';
  r[key] = { mediaId: item.id, joinSeconds: Math.round((Date.now() - t0) / 1000) };
  save(r);
  fs.copyFileSync(path.join(MEDIA_DIR, item.file), path.join(OUT, `${key}.mp4`));
  console.log(`${key}: ${item.id}, joined in ${r[key].joinSeconds} s`);
}

// What the voice says, written down by Gemini from the sound alone.
async function transcribe(file) {
  const wav = `${file}.mp3`;
  await ff(['-loglevel', 'error', '-i', file, '-vn', '-ac', '1', '-ar', '16000', wav]);
  const res = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent', {
    method: 'POST', headers: { 'x-goog-api-key': env.GEMINI_API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: 'Write down exactly the words spoken in this audio, nothing else. If no words are spoken, write NONE.' }, { inlineData: { mimeType: 'audio/mp3', data: fs.readFileSync(wav).toString('base64') } }] }], generationConfig: { temperature: 0 } }),
  });
  fs.rmSync(wav, { force: true });
  const data = await res.json();
  return ((((data.candidates || [])[0] || {}).content || {}).parts || []).map((p) => p.text || '').join(' ').trim();
}
const norm = (s) => String(s).toLowerCase().replace(/[^a-z0-9' ]+/g, ' ').split(/\s+/).filter(Boolean);
function wordsCheck(planned, heard) {
  const p = norm(planned);
  const h = norm(heard);
  let j = 0;
  for (const w of h) if (w === p[j]) j += 1;
  return { allInOrder: j === p.length, extra: Math.max(0, h.length - p.length) };
}

async function report() {
  const r = run();
  for (const k of ['hook', 'ask', 'hookb', 'show']) {
    const f = path.join(OUT, `${k}.mp4`);
    if (!fs.existsSync(f)) continue;
    const st = await info(f);
    const vol = await ff(['-i', f, '-af', 'volumedetect', '-vn', '-f', 'null', '-']);
    for (const [name, at] of [['first', '0'], ['last', null]]) {
      await ff(['-loglevel', 'error', ...(at === null ? ['-sseof', '-0.3'] : ['-ss', at]), '-i', f, '-frames:v', '1', '-q:v', '2', path.join(OUT, `${k}-${name}.jpg`)]);
    }
    const heard = k === 'show' ? '' : await transcribe(f);
    Object.assign(r.shots[k], {
      size: (st.match(/, (\d{3,4}x\d{3,4})/) || [])[1] || '', duration: (st.match(/Duration: ([\d:.]+)/) || [])[1] || '',
      meanVolumeDb: Number((vol.match(/mean_volume: (-?[\d.]+) dB/) || [])[1]), maxVolumeDb: Number((vol.match(/max_volume: (-?[\d.]+) dB/) || [])[1]),
      ...(k === 'show' ? {} : { heard, ...wordsCheck(PLAN.shots[k].words, heard) }),
    });
    console.log(k, r.shots[k].size, r.shots[k].duration, `${r.shots[k].meanVolumeDb} dB`, k === 'show' ? '' : `heard: "${r.shots[k].heard}"`);
  }
  for (const k of ['videoA', 'videoB']) {
    if (!r[k]) continue;
    const f = path.join(OUT, `${k}.mp4`);
    const st = await info(f);
    r[k].size = (st.match(/, (\d{3,4}x\d{3,4})/) || [])[1] || '';
    r[k].duration = (st.match(/Duration: ([\d:.]+)/) || [])[1] || '';
    r[k].audio = /Audio:/.test(st);
    for (const t of [2.5, 7.5, 12.5]) await ff(['-loglevel', 'error', '-ss', String(t), '-i', f, '-frames:v', '1', '-q:v', '2', path.join(OUT, `${k}-${t}s.jpg`)]);
    console.log(k, r[k].size, r[k].duration, r[k].audio ? 'with sound' : 'no sound');
  }
  save(r);
}

(async () => {
  const [cmd, arg] = process.argv.slice(2);
  if (cmd === 'prepare') await prepare();
  else if (cmd === 'shot') await shot(arg);
  else if (cmd === 'clip') await clip(arg);
  else if (cmd === 'join') await join(arg === 'b');
  else if (cmd === 'report') await report();
  else console.log('Use: prepare | shot hook|ask|hookb | clip <file> | join [b] | report');
})().catch((err) => { console.error(err.message); process.exit(1); });
