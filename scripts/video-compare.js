// Which Higgsfield model makes the better short product video, and does the
// prompt written behind Make (media-prompts.js) beat the owner's few words?
// One start picture, 5 seconds, 720p, one clip per case, made one at a time.
//   node scripts/video-compare.js          writes the prompt, asks for the prices (no cost)
//   node scripts/video-compare.js --go     also makes the 4 clips (about US$2)
//   add --person        the second study: an idea that asks for a woman who is not
//                       in the photo, few words against the written prompt, both Kling 4.0
// --dir=<folder> uses the prompt already written there. A clip that was
// submitted is never submitted again: a second run picks it up by its request id.
const { execFile } = require('child_process');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { VIDEO_MODELS, MOTIONS, buildVideoPrompt, buildWrittenVideoPrompt, sniffImage, priceFrom } = require('../media');
const { buildAsk, readReply } = require('../media-prompts');

const ROOT = path.join(__dirname, '..');
const BASE = 'https://api.higgsfield.ai';
const PERSON = process.argv.includes('--person');
const MAX_USD = PERSON ? 1.3 : 2.2;
const SECONDS = 5;
const MOTION = 'push';
const IDEA = PERSON ? 'I want my product to be promote by a smooth hair woman' : 'cosy salon, soft light';
const START = path.join(ROOT, 'evaluation', 'results', 'prompt-compare-2026-12-11T13-26-33', 'shampoo-salon__A');
const KLING = 'kling-video/v4.0/image-to-video';
const CASES = PERSON ? [
  { id: 'kling-4.0__few-words', model: KLING, written: false },
  { id: 'kling-4.0__written', model: KLING, written: true },
] : [
  { id: 'kling-4.0__written', model: 'kling-video/v4.0/image-to-video', written: true },
  { id: 'wan-3.0-prime__written', model: 'alibaba/wan-3.0-prime/image-to-video', written: true },
  { id: 'wan-3.0__written', model: 'alibaba/wan-3.0/image-to-video', written: true },
  { id: 'wan-3.0-prime__few-words', model: 'alibaba/wan-3.0-prime/image-to-video', written: false },
];
// Written before any clip was made. Each is yes or no, against the start picture.
const CHECKS = PERSON ? ['A woman with smooth hair is in the clip', 'She presents the product (points to it, holds it or shows it)', 'She comes in smoothly, with no jump or cut', 'Her face, hair and hands look natural', 'Only one woman, and she stays the same person', 'The front label is never covered', 'Brand and product name stay correct to the last frame', 'Pack shape and colours stay the same', 'The product stays where it stands', 'No added words or logos', 'She does not talk', 'The clip has sound'] : ['Brand and product name stay correct to the last frame', 'Pack shape and colours stay the same', 'The product stays still', 'The camera moves as asked (slow push-in)', 'Something in the surroundings moves gently', 'Nothing new or odd appears', 'No added words or logos', 'The clip has sound'];

function secret(name) {
  for (const f of ['.env.local', '.env']) {
    const file = path.join(ROOT, f);
    if (!fs.existsSync(file)) continue;
    const line = fs.readFileSync(file, 'utf8').split(/\r?\n/).find((l) => l.startsWith(name + '='));
    const v = line ? line.slice(name.length + 1).trim().replace(/^["']|["']$/g, '') : '';
    if (v) return v;
  }
  return '';
}
const KEY = secret('HF_CREDENTIALS') || `${secret('HIGGSFIELD_API_KEY_ID')}:${secret('HIGGSFIELD_API_KEY_SECRET')}`;
const headers = { Authorization: `Key ${KEY}`, 'Content-Type': 'application/json' };

function ask(prompt) {
  const { model } = JSON.parse(fs.readFileSync(path.join(ROOT, 'settings.json'), 'utf8'));
  return new Promise((resolve, reject) => {
    const child = execFile('claude', ['-p', '--model', model], { cwd: ROOT, timeout: 120000, maxBuffer: 1e7 }, (err, out) => (err ? reject(err) : resolve(out)));
    child.stdin.end(prompt);
  });
}

async function call(url, opts = {}) {
  const res = await fetch(url, { ...opts, headers: { ...headers, ...(opts.headers || {}) } });
  return { ok: res.ok, status: res.status, data: await res.json().catch(() => ({})) };
}

async function upload(buf, mime) {
  const r = await call(`${BASE}/files/generate-upload-url`, { method: 'POST', body: JSON.stringify({ content_type: mime }) });
  if (!r.ok || !r.data.upload_url) throw new Error(`upload: HTTP ${r.status}`);
  const put = await fetch(r.data.upload_url, { method: 'PUT', headers: { ...(r.data.upload_headers || {}), 'Content-Type': mime }, body: buf });
  if (!put.ok) throw new Error(`upload: HTTP ${put.status}`);
  return r.data.public_url;
}

const request = (c, imageUrl) => VIDEO_MODELS[c.model].build({ imageUrl, prompt: c.prompt, duration: SECONDS, sound: true });

async function prepare(out, startFile) {
  const brand = fs.readFileSync(path.join(ROOT, 'clients', 'idex-professional', 'BRAND.md'), 'utf8').slice(0, 4000);
  const t0 = Date.now();
  const reply = await ask(buildAsk({ kind: 'video', idea: IDEA, label: MOTIONS[MOTION].label, look: MOTIONS[MOTION].prompt, photoPath: startFile, brand }));
  const [written] = readReply(reply, { kind: 'video', count: 1, idea: IDEA });
  if (!written) throw new Error(`The prompt was not written: ${reply.slice(0, 300)}`);
  fs.mkdirSync(out, { recursive: true });
  return {
    idea: IDEA, motion: MOTION, seconds: SECONDS, start: path.relative(ROOT, startFile), checks: CHECKS, written, writeMs: Date.now() - t0,
    cases: CASES.map((c) => ({ ...c, prompt: c.written ? buildWrittenVideoPrompt(MOTION, written, true, IDEA) : buildVideoPrompt(MOTION, IDEA, true) })),
  };
}

// Sends one clip, waits for it and saves it.
async function makeClip(c, buf, out, save) {
  if (!c.requestId) {
    // Saved before the request goes out, so a crash here can't pay twice.
    if (c.submittedAt) return 'was sent before without an answer: check the Higgsfield console';
    const imageUrl = await upload(buf, sniffImage(buf).mime);
    c.submittedAt = Date.now();
    save();
    const r = await call(`${BASE}/${c.model}`, { method: 'POST', headers: { 'Idempotency-Key': crypto.randomUUID() }, body: JSON.stringify(request(c, imageUrl)) });
    if (!r.ok || !r.data.request_id) {
      c.error = `HTTP ${r.status} ${JSON.stringify(r.data).slice(0, 300)}`;
      return c.error;
    }
    c.requestId = String(r.data.request_id);
    save();
  }
  while (Date.now() - c.submittedAt < 30 * 60000) {
    await new Promise((done) => setTimeout(done, 2000));
    const r = await call(`${BASE}/requests/${encodeURIComponent(c.requestId)}/status`).catch(() => ({ ok: false }));
    if (!r.ok) continue;
    if (r.data.status === 'in_progress' && !c.startedAt) { c.startedAt = Date.now(); save(); }
    if (['failed', 'nsfw', 'canceled'].includes(r.data.status)) {
      c.error = `${r.data.status} ${r.data.error || ''}`.trim();
      return c.error;
    }
    if (r.data.status === 'completed') {
      c.doneAt = Date.now();
      const clip = Buffer.from(await (await fetch(r.data.video.url)).arrayBuffer());
      c.file = `${c.id}.mp4`;
      fs.writeFileSync(path.join(out, c.file), clip);
      c.bytes = clip.length;
      c.totalSeconds = Math.round((c.doneAt - c.submittedAt) / 100) / 10;
      return `${c.totalSeconds} s`;
    }
  }
  return 'not ready after 30 minutes';
}

async function main() {
  const go = process.argv.includes('--go');
  const given = process.argv.find((a) => a.startsWith('--dir='));
  const startFile = ['.jpg', '.png', '.webp'].map((e) => START + e).find((f) => fs.existsSync(f));
  if (!startFile) throw new Error('The start picture is missing: run scripts/prompt-compare.js --go first.');
  const out = given ? path.resolve(given.slice(6)) : path.join(ROOT, 'evaluation', 'results', `video-${PERSON ? 'person' : 'compare'}-${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}`);
  const file = path.join(out, 'runs.json');
  const run = given ? JSON.parse(fs.readFileSync(file, 'utf8')) : await prepare(out, startFile);
  const save = () => fs.writeFileSync(file, JSON.stringify(run, null, 2));
  save();
  if (given && run.idea !== IDEA) throw new Error('That folder is from the other study: add or leave out --person.');
  console.log(`Written (${(run.writeMs / 1000).toFixed(1)} s): ${run.written}\n`);

  let total = 0;
  for (const c of run.cases) {
    const r = await call(`${BASE}/estimate/${c.model}`, { method: 'POST', body: JSON.stringify(request(c, 'https://example.com/product.jpg')) });
    c.estimateUsd = r.ok ? priceFrom(r.data, VIDEO_MODELS[c.model].resolution, SECONDS).usd : null;
    total += c.estimateUsd === null ? NaN : c.estimateUsd;
    console.log(c.id, c.estimateUsd === null ? `no price (HTTP ${r.status})` : `US$${c.estimateUsd}`);
  }
  save();
  console.log(`Total US$${total.toFixed(2)}\nSaved in ${out}`);
  if (!go) return;
  if (!(total <= MAX_USD)) throw new Error(`Stopped: the total must be known and at most US$${MAX_USD}.`);

  const buf = fs.readFileSync(startFile);
  for (const c of run.cases) {
    if (c.file || c.error) continue;
    const said = await makeClip(c, buf, out, save);
    save();
    console.log(c.id, said);
  }
}

main().catch((err) => { console.error(err.message); process.exit(1); });
