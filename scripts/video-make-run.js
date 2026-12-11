// Study E7 (second design, 12 Dec 2026): the real product kept in AI photos,
// and one idea made into one 15-second video, run against the real dashboard
// (npm start must be running) on IDEX Professional's Ginseng Active Shampoo.
//
//   node scripts/video-make-run.js photo            one AI photo (Gemini, about US$0.03) with the real product put back
//   node scripts/video-make-run.js check <id>       the researcher's check of that photo (after looking at it)
//   node scripts/video-make-run.js video <mode>     photos (free) | opening (about US$0.63)
//   node scripts/video-make-run.js words <id>       the same video with the Ask line changed (free)
//   node scripts/video-make-run.js hook <id>        a new opening for that video
//   node scripts/video-make-run.js report <id>      frames and what the voice really says
//
// Everything is written to evaluation/results/video-make-2026-12-12/run.json.
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const FF = require('ffmpeg-static');

const ROOT = path.join(__dirname, '..');
const BASE = 'http://127.0.0.1:3000';
const BUSINESS = 'idex-professional';
const REAL_PHOTO = '729a1fc0c7e9'; // the owner's real Ginseng Active Shampoo 400ml photo
const IDEA = 'oily scalp by lunchtime';
const OUT = path.join(ROOT, 'evaluation', 'results', 'video-make-2026-12-12');
const MEDIA = path.join(ROOT, 'clients', BUSINESS, 'media');
const RUN = path.join(OUT, 'run.json');
fs.mkdirSync(OUT, { recursive: true });
const read = () => { try { return JSON.parse(fs.readFileSync(RUN, 'utf8')); } catch { return { business: BUSINESS, realPhoto: REAL_PHOTO, idea: IDEA, steps: [] }; } };
const save = (r) => fs.writeFileSync(RUN, JSON.stringify(r, null, 1));

async function api(method, url, body) {
  const res = await fetch(BASE + url, { method, headers: { 'Content-Type': 'application/json', Origin: BASE, 'X-Requested-With': 'dashboard' }, body: body ? JSON.stringify({ clientName: BUSINESS, ...body }) : undefined });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${method} ${url}: ${data.error || res.status}`);
  return data;
}

// While a long step runs, asks the dashboard for its media list every
// 2 seconds and keeps the slowest answer: the cut-out must not stop it.
function watchServer() {
  let slowest = 0; let n = 0; let stop = false;
  (async () => {
    while (!stop) {
      const t = Date.now();
      await fetch(`${BASE}/media?client=${BUSINESS}`, { headers: { 'X-Requested-With': 'dashboard' } }).catch(() => {});
      slowest = Math.max(slowest, Date.now() - t); n += 1;
      await new Promise((r) => setTimeout(r, 2000));
    }
  })();
  return () => { stop = true; return { checks: n, slowestMs: slowest }; };
}

function frames(file, name, at) {
  return at.map((s) => {
    const out = path.join(OUT, `${name}-${s}s.jpg`);
    execFileSync(FF, ['-v', 'error', '-y', '-ss', String(s), '-i', file, '-frames:v', '1', '-vf', 'scale=540:-1', out]);
    return path.basename(out);
  });
}
async function transcribe(file) {
  const wav = `${file}.wav`;
  execFileSync(FF, ['-v', 'error', '-y', '-i', file, '-vn', '-ac', '1', '-ar', '16000', wav]);
  const b = fs.readFileSync(wav).toString('base64');
  fs.rmSync(wav, { force: true });
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent?key=${process.env.GEMINI_API_KEY}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ contents: [{ parts: [{ inlineData: { mimeType: 'audio/wav', data: b } }, { text: 'Write exactly the words spoken, one line per sentence with the second it starts at (00:00), nothing else.' }] }] }),
  });
  const d = await res.json();
  return ((((d.candidates || [])[0] || {}).content || {}).parts || []).map((p) => p.text || '').join('').trim();
}
const info = (file) => { try { execFileSync(FF, ['-hide_banner', '-i', file]); } catch (e) { return String(e.stderr || ''); } return ''; };

(async () => {
  const [cmd, arg] = process.argv.slice(2);
  const r = read();
  const t0 = Date.now();
  if (cmd === 'photo') {
    const done = watchServer();
    const out = await api('POST', '/media/images', { sourceId: REAL_PHOTO, preset: 'lifestyle', aspect: '9:16', count: 1, scene: 'a hair salon counter in the morning' });
    const server = done();
    const it = out.items[0];
    r.photo = { id: it.id, seconds: Math.round((Date.now() - t0) / 1000), realProduct: it.realProduct, realNote: it.realNote || '', file: it.file, aiFile: it.aiFile || '', productBox: it.productBox || null, server, errors: out.errors };
    for (const f of [it.file, it.aiFile].filter(Boolean)) fs.copyFileSync(path.join(MEDIA, f), path.join(OUT, `photo-${f.includes('-real') ? 'real' : 'ai'}${path.extname(f)}`));
    console.log(JSON.stringify(r.photo, null, 1));
  } else if (cmd === 'check') {
    await api('POST', `/media/${arg}/check`, { ok: true });
    r.photoCheck = { id: arg, checkedBy: 'researcher', note: process.argv[4] || '' };
    console.log('checked', arg);
  } else if (cmd === 'video' || cmd === 'words' || cmd === 'hook') {
    const body = cmd === 'video' ? { sourceId: r.photo && r.photoCheck ? r.photo.id : REAL_PHOTO, idea: IDEA, motion: arg }
      : cmd === 'words' ? { from: arg, change: 'words', lines: { ask: process.argv[4] || 'Message us on WhatsApp to order.' } }
        : { from: arg, change: 'hook' };
    const est = await api('POST', '/media/make-video/estimate', body);
    const done = watchServer();
    const out = await api('POST', '/media/make-video', body);
    const server = done();
    const it = out.item;
    const step = { cmd, arg: arg || '', id: it.id, seconds: Math.round((Date.now() - t0) / 1000), priceUsd: est.usd, motion: it.motion, lines: it.lines, voice: it.voice, shots: it.shots.map((s) => ({ role: s.role, ai: s.ai, photoId: s.photoId })), variantOf: it.variantOf || '', changed: it.changed || '', server };
    r.steps.push(step);
    console.log(JSON.stringify(step, null, 1));
  } else if (cmd === 'report') {
    const file = path.join(MEDIA, `${arg}.mp4`);
    const name = `video-${arg}`;
    fs.copyFileSync(file, path.join(OUT, `${name}.mp4`));
    const i = info(file);
    const rep = { id: arg, size: (/(\d{3,4}x\d{3,4})/.exec(i) || [])[1], duration: (/Duration: ([\d:.]+)/.exec(i) || [])[1], audio: /Audio:/.test(i), frames: frames(file, name, [0.5, 2.5, 7.5, 12.5]), heard: await transcribe(file) };
    r.reports = { ...(r.reports || {}), [arg]: rep };
    console.log(JSON.stringify(rep, null, 1));
  } else {
    console.log('photo | check <id> | video <photos|opening> | words <id> [new ask line] | hook <id> | report <id>');
    return;
  }
  save(r);
})().catch((err) => { console.error(err.message); process.exit(1); });
