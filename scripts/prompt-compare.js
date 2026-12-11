// Do the prompts written behind Make (media-prompts.js) give better pictures
// than the owner's few words alone? 3 real products x 2 short ideas, one
// picture each way, same model, photo and size.
//   node scripts/prompt-compare.js          writes the prompts only (no cost)
//   node scripts/prompt-compare.js --go     also makes the 12 pictures (about US$0.55)
// Pairs are saved as A and B in mixed order, with the key in runs.json, so they can be
// judged without knowing which is which. Results stay in evaluation/results/.
const { execFile } = require('child_process');
const fs = require('fs');
const path = require('path');
const { buildImagePrompt, buildWrittenImagePrompt, readGeminiImage, sniffImage, PRESETS } = require('../media');
const { buildAsk, readReply } = require('../media-prompts');

const ROOT = path.join(__dirname, '..');
const MODEL = 'gemini-nano-banana-3';
const PRESET = 'lifestyle';
const ASPECT = '1:1';
const CLIENT = path.join(ROOT, 'clients', 'idex-professional');
const PHOTOS = [
  { key: 'shampoo', id: '729a1fc0c7e9', name: 'Ginseng Active Shampoo 400ml' },
  { key: 'mask', id: 'ac9a926eb757', name: 'Scalp Therapy Mask 230ml' },
  { key: 'liquid', id: '364e2c82d93c', name: 'Texturising Liquid 250ml' },
];
const IDEAS = [{ key: 'bathroom', text: 'bathroom shelf' }, { key: 'salon', text: 'in a salon, cosy' }];
// Written before any picture was made.
const CHECKS = ['Follows the idea', 'Setting looks real and fits the product', 'Light and composition', 'Product clear and large in the frame', 'Pack shape and colours kept', 'Brand and product name correct', 'No extra words, logos or frame'];

function apiKey() {
  const line = fs.readFileSync(path.join(ROOT, '.env'), 'utf8').split(/\r?\n/).find((l) => l.startsWith('GEMINI_API_KEY='));
  const key = line ? line.slice(line.indexOf('=') + 1).trim().replace(/^["']|["']$/g, '') : '';
  if (!key) throw new Error('GEMINI_API_KEY is not set in .env');
  return key;
}

function ask(prompt) {
  const { model } = JSON.parse(fs.readFileSync(path.join(ROOT, 'settings.json'), 'utf8'));
  return new Promise((resolve, reject) => {
    const child = execFile('claude', ['-p', '--model', model], { cwd: ROOT, timeout: 120000, maxBuffer: 1e7 }, (err, out) => (err ? reject(err) : resolve(out)));
    child.stdin.end(prompt);
  });
}

async function picture(key, prompt, photo) {
  const data = fs.readFileSync(photo).toString('base64');
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
    method: 'POST', headers: { 'x-goog-api-key': key, 'Content-Type': 'application/json' },
    body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: prompt }, { inlineData: { mimeType: 'image/webp', data } }] }], generationConfig: { responseModalities: ['TEXT', 'IMAGE'], imageConfig: { aspectRatio: ASPECT } } }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) return { error: (body.error && body.error.message) || `HTTP ${res.status}` };
  return { ...readGeminiImage(body), usage: body.usageMetadata };
}

async function main() {
  const go = process.argv.includes('--go');
  const reuse = process.argv.find((a) => a.startsWith('--prompts='));
  const out = reuse ? path.resolve(reuse.slice(10)) : path.join(ROOT, 'evaluation', 'results', `prompt-compare-${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}`);
  const file = path.join(out, 'runs.json');
  let pairs;
  if (reuse) pairs = JSON.parse(fs.readFileSync(file, 'utf8')).pairs;
  else {
    fs.mkdirSync(out, { recursive: true });
    const brand = fs.readFileSync(path.join(CLIENT, 'BRAND.md'), 'utf8').slice(0, 4000);
    pairs = await Promise.all(PHOTOS.flatMap((p) => IDEAS.map(async (idea) => {
      const photoPath = path.join(CLIENT, 'media', `${p.id}.webp`);
      const t0 = Date.now();
      const reply = await ask(buildAsk({ kind: 'photo', count: 1, idea: idea.text, aspect: ASPECT, label: PRESETS[PRESET].label, look: PRESETS[PRESET].scene, open: PRESETS[PRESET].open, photoPath, brand }));
      const [written] = readReply(reply, { kind: 'photo', count: 1, idea: idea.text });
      return { id: `${p.key}-${idea.key}`, product: p.name, idea: idea.text, photoPath, writeMs: Date.now() - t0, written: written || '', reply, newIs: Math.random() < 0.5 ? 'A' : 'B' };
    })));
  }
  const save = () => fs.writeFileSync(file, JSON.stringify({ model: MODEL, preset: PRESET, aspect: ASPECT, checks: CHECKS, pairs }, null, 2));
  save();
  for (const p of pairs) console.log(`\n${p.id} (${(p.writeMs / 1000).toFixed(0)}s)\n${p.written || `NOT WRITTEN: ${p.reply.slice(0, 200)}`}`);
  if (go) {
    const key = apiKey();
    for (const p of pairs) {
      for (const slot of ['A', 'B']) {
        const isNew = p.newIs === slot;
        const r = await picture(key, isNew ? buildWrittenImagePrompt(PRESET, p.written) : buildImagePrompt(PRESET, p.idea), p.photoPath);
        p[slot] = { usage: r.usage, error: r.error };
        if (r.base64) {
          const img = Buffer.from(r.base64, 'base64');
          p[slot].file = `${p.id}__${slot}.${(sniffImage(img) || { ext: 'png' }).ext}`;
          fs.writeFileSync(path.join(out, p[slot].file), img);
        }
        save();
        console.log(p.id, slot, p[slot].file || `FAILED: ${r.error}`);
      }
    }
  }
  console.log('\nSaved in', out);
}

main().catch((err) => { console.error(err.message); process.exit(1); });
