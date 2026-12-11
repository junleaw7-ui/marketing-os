// Image-model check for the report: 3 real product photos x 3 Google models,
// one picture each, with the exact prompt and request the dashboard uses
// (media.js). Paid: 9 calls, about US$0.60. Never retries by itself.
//   node scripts/image-compare.js --go
// Pictures, times and Google's own token counts go to evaluation/results/
// (git-ignored: the photos belong to the business).
const fs = require('fs');
const path = require('path');
const { buildImagePrompt, readGeminiImage, sniffImage } = require('../media');

const ROOT = path.join(__dirname, '..');
const MODELS = ['gemini-nano-banana-3', 'gemini-nano-banana-2.1', 'gemini-3-pro-image'];
const PRESET = 'lifestyle';
const SCENE = 'on a bright bathroom shelf beside a folded white towel and a small green plant';
const ASPECT = '1:1';
const PHOTOS = [
  { key: 'shampoo', id: '729a1fc0c7e9', name: 'Ginseng Active Shampoo 400ml' },
  { key: 'mask', id: 'ac9a926eb757', name: 'Scalp Therapy Mask 230ml' },
  { key: 'liquid', id: '364e2c82d93c', name: 'Texturising Liquid 250ml' },
];
// Written before any picture was made.
const CHECKS = ['Pack shape and cap', 'Pack and label colours', 'Logo and brand name', 'Product name and size', 'Small print readable and correct', 'No extra words, logos or frame left in the scene'];

function apiKey() {
  const line = fs.readFileSync(path.join(ROOT, '.env'), 'utf8').split(/\r?\n/).find((l) => l.startsWith('GEMINI_API_KEY='));
  const key = line ? line.slice(line.indexOf('=') + 1).trim().replace(/^["']|["']$/g, '') : '';
  if (!key) throw new Error('GEMINI_API_KEY is not set in .env');
  return key;
}

async function main() {
  if (!process.argv.includes('--go')) { console.log('This makes 9 paid pictures (about US$0.60). Run again with --go.'); return; }
  const key = apiKey();
  const out = path.join(ROOT, 'evaluation', 'results', `image-compare-${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}`);
  fs.mkdirSync(out, { recursive: true });
  const prompt = buildImagePrompt(PRESET, SCENE);
  const runs = [];
  const save = () => fs.writeFileSync(path.join(out, 'runs.json'), JSON.stringify({ prompt, aspect: ASPECT, checks: CHECKS, photos: PHOTOS, runs }, null, 2));
  for (let p = 0; p < PHOTOS.length; p++) {
    const photo = PHOTOS[p];
    const buf = fs.readFileSync(path.join(ROOT, 'clients', 'idex-professional', 'media', `${photo.id}.webp`));
    fs.writeFileSync(path.join(out, `${photo.key}__original.webp`), buf);
    // Each photo starts with a different model, so no model always goes first.
    for (const model of MODELS.map((_, i) => MODELS[(i + p) % MODELS.length])) {
      const run = { photo: photo.key, model, startedAt: new Date().toISOString() };
      const t0 = Date.now();
      try {
        const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
          method: 'POST',
          headers: { 'x-goog-api-key': key, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ role: 'user', parts: [{ text: prompt }, { inlineData: { mimeType: 'image/webp', data: buf.toString('base64') } }] }],
            generationConfig: { responseModalities: ['TEXT', 'IMAGE'], imageConfig: { aspectRatio: ASPECT } },
          }),
        });
        const data = await res.json().catch(() => ({}));
        run.ms = Date.now() - t0;
        run.http = res.status;
        run.usage = data.usageMetadata || null;
        run.modelVersion = data.modelVersion || '';
        if (!res.ok) run.error = (data.error && data.error.message) || `HTTP ${res.status}`;
        else {
          const got = readGeminiImage(data);
          if (got.error) run.error = got.error;
          else {
            const img = Buffer.from(got.base64, 'base64');
            const type = sniffImage(img);
            run.file = `${photo.key}__${model}.${(type && type.ext) || 'png'}`;
            run.bytes = img.length;
            fs.writeFileSync(path.join(out, run.file), img);
          }
        }
      } catch (err) { run.ms = Date.now() - t0; run.error = err.message; }
      runs.push(run);
      save();
      console.log(run.photo, run.model, `${(run.ms / 1000).toFixed(1)}s`, run.file || `FAILED: ${run.error}`);
    }
  }
  console.log('Saved in', out);
}

main().catch((err) => { console.error(err.message); process.exit(1); });
