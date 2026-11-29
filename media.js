// Product photos and videos from the owner's own photo (Phase 4).
//
// - The owner uploads a real product photo. Gemini (Nano Banana) puts that
//   same product in a new scene; Higgsfield turns a photo into a short clip.
// - The server calls both APIs, only when the owner clicks on the dashboard.
//   The model (Claude) never gets these tools, and nothing is posted.
// - Everything is kept per business, in memory/media/ (Pixel & Co.) or
//   clients/<name>/media/, with an index in media.json. Businesses never see
//   each other's photos.
// - Gemini redraws the whole picture, so a generated photo or video starts as
//   "needs check": the owner compares it with the real photo and ticks that
//   the product still looks exactly the same before it can be used (in the
//   Schedule form or as the start of a video).
//
// Proven designs this follows:
// - triggerdotdev/examples product-image-generator (Apache-2.0): send the
//   uploaded photo as the reference image with style presets, add a
//   "keep the product identical, only change the background, lighting and
//   angle" instruction to every prompt, and copy results to our own storage.
//   The wording below is ours.
// - Google's Gemini docs: the editing template "Using the provided image of
//   [subject] ... Keep everything else exactly the same", and finishReason /
//   promptFeedback.blockReason for safety blocks.
// - Higgsfield docs and geopopos/higgsfield_ai_mcp (MIT): presigned upload,
//   submit, poll status (queued, in_progress, completed, failed, nsfw,
//   canceled), download the result before Higgsfield deletes it (7 days).
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const GEMINI_BASE = 'https://generativelanguage.googleapis.com';
const HIGGSFIELD_BASE = 'https://api.higgsfield.ai';
const ID_RE = /^[a-f0-9]{12}$/;
const MAX_UPLOAD_BYTES = 7 * 1024 * 1024;

const ASPECTS = {
  '1:1': 'Square: feed, Shopee',
  '4:5': 'Portrait: Instagram feed',
  '9:16': 'Tall: Stories, Reels',
  '16:9': 'Wide: cover, banner',
};

// Each preset is one scene type. The scene the owner types is added to it.
const PRESETS = {
  clean: {
    label: 'Clean shop photo',
    hint: 'Plain white background, like Shopee or a website shop.',
    scene: 'clean e-commerce product photo on a seamless pure white background, soft even studio lighting, a soft natural shadow under the product, product centred and filling most of the frame',
  },
  lifestyle: {
    label: 'In a real setting',
    hint: 'The product where people would use it.',
    scene: 'photorealistic lifestyle photo of the product placed naturally where it would really be used, soft natural daylight, shallow depth of field so the product stays the focus',
    needsScene: false,
  },
  festive: {
    label: 'Festive season',
    hint: 'Hari Raya, Chinese New Year, Deepavali, Christmas... say which.',
    scene: 'photorealistic festive product photo with tasteful, culturally accurate seasonal decorations around the product, warm inviting light, decorations kept behind or beside the product, never covering it',
    needsScene: true,
  },
  flatlay: {
    label: 'Flat lay',
    hint: 'Seen from above, neatly arranged with a few props.',
    scene: 'top-down flat lay photo of the product on a styled surface with a few simple, relevant props neatly arranged around it, even soft light',
  },
  banner: {
    label: 'Space for text',
    hint: 'Product to one side, empty space to add words in Canva.',
    scene: 'product photo with the product on the right third of the frame and a clean, uncluttered area on the left for a headline to be added later, soft light, simple background',
  },
  custom: {
    label: 'Describe it yourself',
    hint: 'Write the setting you want below.',
    scene: 'photorealistic product photo',
    needsScene: true,
  },
};

const KEEP_PRODUCT = 'The product must stay exactly as it is in the photo: the same shape, size and proportions, the same colours, the same label, logo, brand name and printed text, the same packaging and materials. Do not redraw, restyle, recolour, add or remove anything on the product, and do not swap it for a similar one. Only change what is around it: background, surface, props, lighting and camera framing, with shadows and reflections that match the new light. Do not add any words, letters, prices, logos or watermarks to the picture. No people unless the setting asks for them, and never show a face clearly.';

const MOTIONS = {
  push: { label: 'Slow zoom in', prompt: 'Slow, smooth camera push-in towards the product.' },
  orbit: { label: 'Turn around it', prompt: 'Slow, smooth camera arc around the product, about a quarter turn, keeping it centred.' },
  ambient: { label: 'Still camera, gentle movement', prompt: 'The camera stays still. Only the surroundings move gently: soft light changes, a little steam, leaves or background bokeh.' },
};
const KEEP_PRODUCT_VIDEO = 'The product itself stays still and unchanged the whole time: the same shape, colours, label, logo and printed text. No new objects in front of it, no people, no text or captions on screen. Realistic, calm motion.';

// What each Higgsfield image-to-video model takes (docs.higgsfield.ai,
// read 29 Nov 2026). Lengths 5 and 10 seconds work for all of them.
const VIDEO_MODELS = {
  'bytedance/seedance-2.5/image-to-video': (o) => ({ image_url: o.imageUrl, prompt: o.prompt, duration: o.duration, resolution: '720p', generate_audio: false }),
  'bytedance/seedance-2.0/image-to-video': (o) => ({ image_url: o.imageUrl, prompt: o.prompt, duration: o.duration, resolution: '720p', generate_audio: false }),
  'kling-video/v3.0/std/image-to-video': (o) => ({ image_url: o.imageUrl, prompt: o.prompt, duration: o.duration, sound: 'off' }),
  'kling-video/v2.6/pro/image-to-video': (o) => ({ image_url: o.imageUrl, prompt: o.prompt, duration: o.duration, sound: 'off' }),
  'wan/v2.6/image-to-video': (o) => ({ image_url: o.imageUrl, prompt: o.prompt, duration: o.duration, resolution: '720p', negative_prompt: 'text, captions, changed label, distorted product' }),
};

const SAFETY_REASONS = ['SAFETY', 'IMAGE_SAFETY', 'PROHIBITED_CONTENT', 'IMAGE_PROHIBITED_CONTENT', 'BLOCKLIST', 'SPII'];

// Higgsfield's estimate gives {"usd": "0.31"} for some models, and for
// others (Seedance 2.5, checked 29 Nov 2026) only a sentence: "Standard
// self-serve rates in USD per video second: 480p: $0.1177; 720p: $0.2647;
// ...". Then the per-second rate for our resolution times the length.
function priceFrom(data, resolution, seconds) {
  const usd = data && data.usd !== undefined ? Number(data.usd) : NaN;
  if (Number.isFinite(usd)) return { usd };
  const text = data && typeof data.pricing_description === 'string' ? data.pricing_description : '';
  const m = resolution && /per (?:video )?second/i.test(text) && text.match(new RegExp(`${resolution}:\\s*\\$([0-9.]+)`));
  if (m) return { usd: Math.round(Number(m[1]) * seconds * 100) / 100, rate: Number(m[1]) };
  return { usd: null, note: text.slice(0, 300) };
}

function sniffImage(buf) {
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return { mime: 'image/jpeg', ext: 'jpg' };
  if (buf.length > 8 && buf.slice(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return { mime: 'image/png', ext: 'png' };
  if (buf.length > 12 && buf.slice(0, 4).toString('latin1') === 'RIFF' && buf.slice(8, 12).toString('latin1') === 'WEBP') return { mime: 'image/webp', ext: 'webp' };
  return null;
}

function isMp4(buf) {
  return buf.length > 12 && buf.slice(4, 8).toString('latin1') === 'ftyp';
}

const clean = (v, max) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '');

function buildImagePrompt(presetId, scene) {
  const p = PRESETS[presetId];
  const setting = clean(scene, 400);
  return [
    `Using the provided photo of the product, create a new ${p.scene}.`,
    setting ? `Setting: ${setting}.` : '',
    KEEP_PRODUCT,
  ].filter(Boolean).join(' ');
}

function buildVideoPrompt(motionId, note) {
  const extra = clean(note, 300);
  return [MOTIONS[motionId].prompt, extra ? `Scene: ${extra}.` : '', KEEP_PRODUCT_VIDEO].filter(Boolean).join(' ');
}

// What Gemini sent back: the image, or the reason there is none.
function readGeminiImage(data) {
  const cand = (data && data.candidates && data.candidates[0]) || {};
  const parts = (cand.content && cand.content.parts) || [];
  for (const part of parts) {
    const inline = part.inlineData || part.inline_data;
    if (inline && inline.data) return { base64: inline.data, mime: inline.mimeType || inline.mime_type || 'image/png' };
  }
  const blocked = data && data.promptFeedback && data.promptFeedback.blockReason;
  const reason = cand.finishReason || '';
  if (blocked || SAFETY_REASONS.includes(reason)) {
    return { error: "Google's safety filter stopped this picture. Try a different setting or another photo.", reason: blocked || reason };
  }
  const said = parts.map((p) => p.text).filter(Boolean).join(' ').slice(0, 200);
  return { error: `Gemini didn't send back a picture${said ? `: "${said}"` : ''}. Try again, or describe the setting differently.`, reason: reason || 'NO_IMAGE' };
}

function createMedia({ root, clientsDir, settings = {}, env = process.env, fetchFn = (...a) => fetch(...a), now = () => Date.now(), pollMs = 6000, logFn } = {}) {
  const cfg = {
    imageModel: 'gemini-nano-banana-2.1',
    imagePriceUsd: 0.034,
    videoModel: 'bytedance/seedance-2.5/image-to-video',
    dailyImages: 40,
    dailyVideos: 6,
    videoTimeoutMin: 20,
    ...(settings.media || {}),
  };
  const geminiBase = (env.GEMINI_API_BASE || GEMINI_BASE).replace(/\/$/, '');
  const hfBase = (env.HIGGSFIELD_API_BASE || HIGGSFIELD_BASE).replace(/\/$/, '');
  const hfOrigin = new URL(hfBase).origin;
  const timers = new Map();

  const geminiKey = () => env.GEMINI_API_KEY || '';
  // HF_CREDENTIALS (key-id:key-secret, in .env.local) is the SDK's name; the others also work.
  const hfKey = () => env.HF_CREDENTIALS || (env.HIGGSFIELD_API_KEY_ID && env.HIGGSFIELD_API_KEY_SECRET ? `${env.HIGGSFIELD_API_KEY_ID}:${env.HIGGSFIELD_API_KEY_SECRET}` : (env.HF_KEY || ''));
  const hfHeaders = () => ({ Authorization: `Key ${hfKey()}`, 'Content-Type': 'application/json' });

  const dirFor = (business) => (business ? path.join(clientsDir, business, 'media') : path.join(root, 'memory', 'media'));
  const indexFile = (business) => path.join(dirFor(business), 'media.json');
  const usageFile = path.join(root, 'memory', 'media-usage.json');

  function log(line) {
    const text = `[${new Date(now()).toISOString()}] ${line}`;
    if (logFn) return logFn(text);
    fs.mkdirSync(path.join(root, 'logs'), { recursive: true });
    fs.appendFileSync(path.join(root, 'logs', 'media.log'), text + '\n');
  }

  function readIndex(business) {
    try { return JSON.parse(fs.readFileSync(indexFile(business), 'utf8')); } catch (err) { return { items: [] }; }
  }
  function writeIndex(business, idx) {
    fs.mkdirSync(dirFor(business), { recursive: true });
    const tmp = indexFile(business) + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(idx, null, 2));
    fs.renameSync(tmp, indexFile(business));
  }
  function update(business, id, fields) {
    const idx = readIndex(business);
    const item = idx.items.find((i) => i.id === id);
    if (!item) return null;
    Object.assign(item, fields);
    writeIndex(business, idx);
    return item;
  }
  const getItem = (business, id) => (ID_RE.test(String(id)) ? readIndex(business).items.find((i) => i.id === id) || null : null);
  const newId = () => crypto.randomBytes(6).toString('hex');

  function saveFile(business, ext, buf) {
    const id = newId();
    fs.mkdirSync(dirFor(business), { recursive: true });
    const file = `${id}.${ext}`;
    fs.writeFileSync(path.join(dirFor(business), file), buf);
    return { id, file };
  }

  // Shared daily limits (all businesses), so a stuck button can't run up a bill.
  const today = () => new Date(now()).toISOString().slice(0, 10);
  function usage() {
    try {
      const u = JSON.parse(fs.readFileSync(usageFile, 'utf8'));
      if (u.date === today()) return u;
    } catch (err) { /* new day or no file */ }
    return { date: today(), images: 0, videos: 0 };
  }
  function addUsage(kind, n) {
    const u = usage();
    u[kind] += n;
    fs.mkdirSync(path.dirname(usageFile), { recursive: true });
    fs.writeFileSync(usageFile, JSON.stringify(u));
  }

  function view(item) {
    const { requestId, statusUrl, cancelUrl, ...rest } = item;
    return { ...rest, ext: item.file ? path.extname(item.file).slice(1) : '', url: item.file ? `/media/file/${item.id}` : '' };
  }

  function status() {
    const u = usage();
    return {
      gemini: { ready: Boolean(geminiKey()), model: cfg.imageModel, priceUsd: cfg.imagePriceUsd },
      higgsfield: { ready: Boolean(hfKey()), model: cfg.videoModel, known: Boolean(VIDEO_MODELS[cfg.videoModel]) },
      limits: { images: cfg.dailyImages, videos: cfg.dailyVideos },
      used: { images: u.images, videos: u.videos },
      presets: Object.fromEntries(Object.entries(PRESETS).map(([id, p]) => [id, { label: p.label, hint: p.hint, needsScene: Boolean(p.needsScene) }])),
      aspects: ASPECTS,
      motions: Object.fromEntries(Object.entries(MOTIONS).map(([id, m]) => [id, m.label])),
    };
  }

  function list(business) {
    return readIndex(business).items.slice().sort((a, b) => b.createdAt - a.createdAt).map(view);
  }

  function fileOf(business, id) {
    const item = getItem(business, id);
    if (!item || !item.file) return null;
    const full = path.join(dirFor(business), item.file);
    if (path.dirname(full) !== dirFor(business) || !fs.existsSync(full)) return null;
    const mime = item.kind === 'video' ? 'video/mp4' : (sniffImage(fs.readFileSync(full).slice(0, 16)) || {}).mime || 'application/octet-stream';
    return { path: full, mime, name: `${item.kind}-${item.id}.${path.extname(item.file).slice(1)}` };
  }

  function addUpload(business, { name, base64 } = {}) {
    if (typeof base64 !== 'string' || !base64) return { error: 'Choose a photo first.' };
    const buf = Buffer.from(base64, 'base64');
    if (buf.length > MAX_UPLOAD_BYTES) return { error: 'That photo is over 7 MB. Send a smaller copy (most phones have a "medium" size when sharing).' };
    const type = sniffImage(buf);
    if (!type) return { error: 'Use a JPG, PNG or WebP photo. iPhone HEIC photos: share or export them as JPG first.' };
    const { id, file } = saveFile(business, type.ext, buf);
    const item = { id, kind: 'photo', source: 'upload', file, title: clean(name, 80) || 'Product photo', check: 'real', createdAt: now() };
    const idx = readIndex(business);
    idx.items.push(item);
    writeIndex(business, idx);
    log(`[upload] ${business || 'pixel-and-co'} ${id} ${buf.length} bytes`);
    return { item: view(item) };
  }

  // A photo that can be the start of a new photo or video: the owner's own,
  // or a generated one the owner has checked.
  function usableSource(business, id) {
    const src = getItem(business, id);
    if (!src || src.kind !== 'photo' || !src.file) return { error: 'Pick one of your photos first.' };
    if (src.check !== 'real' && src.check !== 'ok') return { error: 'Check that AI photo first: tick "The product looks the same as my real one".' };
    const full = path.join(dirFor(business), src.file);
    if (!fs.existsSync(full)) return { error: 'That photo file is missing. Upload it again.' };
    const buf = fs.readFileSync(full);
    return { src, buf, type: sniffImage(buf) };
  }

  async function generateImages(business, { sourceId, preset, scene, aspect, count } = {}) {
    if (!geminiKey()) return { error: 'Gemini is not set up: add GEMINI_API_KEY to .env and restart the dashboard.' };
    if (!PRESETS[preset]) return { error: 'Pick a kind of photo.' };
    if (PRESETS[preset].needsScene && !clean(scene, 400)) return { error: 'Describe the setting for this kind of photo.' };
    if (!ASPECTS[aspect]) return { error: 'Pick a size.' };
    const n = Math.min(4, Math.max(1, Number(count) || 1));
    const u = usage();
    if (u.images + n > cfg.dailyImages) return { error: `Today's limit of ${cfg.dailyImages} AI photos is reached (${u.images} made). It resets tomorrow, or change media.dailyImages in settings.json.` };
    const s = usableSource(business, sourceId);
    if (s.error) return s;

    const prompt = buildImagePrompt(preset, scene);
    const body = {
      contents: [{ role: 'user', parts: [{ text: prompt }, { inlineData: { mimeType: s.type.mime, data: s.buf.toString('base64') } }] }],
      generationConfig: { responseModalities: ['TEXT', 'IMAGE'], imageConfig: { aspectRatio: aspect } },
    };
    const url = `${geminiBase}/v1beta/models/${encodeURIComponent(cfg.imageModel)}:generateContent`;
    addUsage('images', n); // counted when asked, so retries during a failure still stop at the limit

    const one = async () => {
      const res = await fetchFn(url, { method: 'POST', headers: { 'x-goog-api-key': geminiKey(), 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = (data.error && data.error.message) || `HTTP ${res.status}`;
        return { error: res.status === 429 ? 'Gemini is busy or the quota is used up. Wait a minute and try again.' : `Gemini said: ${msg}` };
      }
      return readGeminiImage(data);
    };
    const results = await Promise.all(Array.from({ length: n }, () => one().catch((err) => ({ error: `Couldn't reach Gemini: ${err.message}` }))));

    const made = [];
    const errors = [];
    const idx = readIndex(business);
    for (const r of results) {
      if (r.error) { errors.push(r.error); log(`[image] ${business || 'pixel-and-co'} from ${sourceId} failed: ${r.reason || ''} ${r.error}`); continue; }
      const buf = Buffer.from(r.base64, 'base64');
      const type = sniffImage(buf);
      if (!type) { errors.push('Gemini sent back a file that is not a picture.'); continue; }
      const { id, file } = saveFile(business, type.ext, buf);
      const item = {
        id, kind: 'photo', source: 'gemini', file, parentId: s.src.id, rootId: s.src.rootId || s.src.id,
        title: `${PRESETS[preset].label}${clean(scene, 60) ? `: ${clean(scene, 60)}` : ''}`,
        preset, scene: clean(scene, 400), aspect, model: cfg.imageModel, prompt, check: 'pending', createdAt: now(),
      };
      idx.items.push(item);
      made.push(item);
      log(`[image] ${business || 'pixel-and-co'} ${id} from ${sourceId} preset=${preset} aspect=${aspect} model=${cfg.imageModel}`);
    }
    if (made.length) writeIndex(business, idx);
    if (made.length < n) addUsage('images', made.length - n); // failed ones don't count
    return { items: made.map(view), errors: [...new Set(errors)] };
  }

  function setCheck(business, id, ok) {
    const item = getItem(business, id);
    if (!item) return { error: 'Not found.' };
    if (item.source === 'upload') return { error: 'Your own photos need no check.' };
    if (item.kind === 'video' && item.status !== 'done') return { error: 'The video is not ready yet.' };
    const next = update(business, id, { check: ok ? 'ok' : 'pending', checkedAt: ok ? now() : undefined });
    log(`[check] ${business || 'pixel-and-co'} ${id} ${ok ? 'product matches' : 'unchecked'}`);
    return { item: view(next) };
  }

  function remove(business, id) {
    const item = getItem(business, id);
    if (!item) return { error: 'Not found.' };
    if (item.kind === 'video' && ['queued', 'in_progress'].includes(item.status)) return { error: 'Wait until the video is finished, or cancel it first.' };
    const idx = readIndex(business);
    idx.items = idx.items.filter((i) => i.id !== id);
    writeIndex(business, idx);
    if (item.file) fs.rmSync(path.join(dirFor(business), item.file), { force: true });
    log(`[delete] ${business || 'pixel-and-co'} ${id}`);
    return { ok: true };
  }

  /* ---------- Video (Higgsfield) ---------- */

  function videoRequest(motion, note, duration) {
    if (!MOTIONS[motion]) return { error: 'Pick how the camera moves.' };
    const build = VIDEO_MODELS[cfg.videoModel];
    if (!build) return { error: `media.videoModel "${cfg.videoModel}" in settings.json is not one this system knows. Use one of: ${Object.keys(VIDEO_MODELS).join(', ')}.` };
    const secs = Number(duration) === 10 ? 10 : 5;
    return { build, secs, prompt: buildVideoPrompt(motion, note) };
  }

  // Price for this exact request, from Higgsfield's own estimate endpoint.
  async function estimateVideo(business, { sourceId, motion, note, duration } = {}) {
    if (!hfKey()) return { error: 'Higgsfield is not set up: add HIGGSFIELD_API_KEY_ID and HIGGSFIELD_API_KEY_SECRET to .env and restart.' };
    const s = usableSource(business, sourceId);
    if (s.error) return s;
    const v = videoRequest(motion, note, duration);
    if (v.error) return v;
    try {
      const body = v.build({ imageUrl: 'https://example.com/product.jpg', prompt: v.prompt, duration: v.secs });
      const res = await fetchFn(`${hfBase}/estimate/${cfg.videoModel}`, { method: 'POST', headers: hfHeaders(), body: JSON.stringify(body) });
      const data = await res.json().catch(() => ({}));
      return { ...priceFrom(res.ok ? data : {}, body.resolution, v.secs), seconds: v.secs, model: cfg.videoModel };
    } catch (err) {
      return { usd: null, seconds: v.secs, model: cfg.videoModel };
    }
  }

  async function uploadToHiggsfield(buf, mime) {
    const res = await fetchFn(`${hfBase}/files/generate-upload-url`, { method: 'POST', headers: hfHeaders(), body: JSON.stringify({ content_type: mime }) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.upload_url || !data.public_url) throw new Error(hfError(res.status, data, 'upload'));
    // Higgsfield's key never goes to the storage URL: only the headers it asks for.
    const put = await fetchFn(data.upload_url, { method: 'PUT', headers: { ...(data.upload_headers || {}), 'Content-Type': mime }, body: buf });
    if (!put.ok) throw new Error(`The photo upload to Higgsfield failed (HTTP ${put.status}).`);
    return data.public_url;
  }

  function hfError(statusCode, data, step) {
    if (statusCode === 401 || statusCode === 403) return 'Higgsfield did not accept the API key. Check HIGGSFIELD_API_KEY_ID and HIGGSFIELD_API_KEY_SECRET in .env.';
    if (statusCode === 402) return 'The Higgsfield account has no balance left. Top it up in the Higgsfield console.';
    if (statusCode === 429) return 'Higgsfield is busy (queue full). Try again in a few minutes.';
    const msg = (data && (data.detail || data.message || data.error)) || `HTTP ${statusCode}`;
    return `Higgsfield ${step} failed: ${typeof msg === 'string' ? msg : JSON.stringify(msg).slice(0, 200)}`;
  }

  // Only ever send the key back to Higgsfield's own host.
  function hfUrl(given, fallback) {
    try { if (given && new URL(given).origin === hfOrigin) return given; } catch (err) { /* not a URL */ }
    return fallback;
  }

  async function startVideo(business, { sourceId, motion, note, duration } = {}) {
    if (!hfKey()) return { error: 'Higgsfield is not set up: add HIGGSFIELD_API_KEY_ID and HIGGSFIELD_API_KEY_SECRET to .env and restart.' };
    const s = usableSource(business, sourceId);
    if (s.error) return s;
    const v = videoRequest(motion, note, duration);
    if (v.error) return v;
    const u = usage();
    if (u.videos + 1 > cfg.dailyVideos) return { error: `Today's limit of ${cfg.dailyVideos} videos is reached. It resets tomorrow, or change media.dailyVideos in settings.json.` };
    addUsage('videos', 1);

    let submit;
    try {
      const imageUrl = await uploadToHiggsfield(s.buf, s.type.mime);
      const res = await fetchFn(`${hfBase}/${cfg.videoModel}`, { method: 'POST', headers: { ...hfHeaders(), 'Idempotency-Key': newId() }, body: JSON.stringify(v.build({ imageUrl, prompt: v.prompt, duration: v.secs })) });
      submit = await res.json().catch(() => ({}));
      if (!res.ok || !submit.request_id) throw new Error(hfError(res.status, submit, 'submit'));
    } catch (err) {
      log(`[video] ${business || 'pixel-and-co'} from ${sourceId} failed to start: ${err.message}`);
      return { error: err.message };
    }
    const id = newId();
    const item = {
      id, kind: 'video', source: 'higgsfield', file: '', parentId: s.src.id, rootId: s.src.rootId || s.src.id,
      title: `${MOTIONS[motion].label}, ${v.secs} s`, motion, scene: clean(note, 300), seconds: v.secs, model: cfg.videoModel, prompt: v.prompt,
      status: submit.status || 'queued', requestId: String(submit.request_id),
      statusUrl: hfUrl(submit.status_url, `${hfBase}/requests/${encodeURIComponent(submit.request_id)}/status`),
      cancelUrl: hfUrl(submit.cancel_url, `${hfBase}/requests/${encodeURIComponent(submit.request_id)}/cancel`),
      check: 'pending', createdAt: now(),
    };
    const idx = readIndex(business);
    idx.items.push(item);
    writeIndex(business, idx);
    log(`[video] ${business || 'pixel-and-co'} ${id} submitted request=${item.requestId} model=${cfg.videoModel} from ${sourceId}`);
    schedulePoll(business, id);
    return { item: view(item) };
  }

  const NSFW_MSG = "Higgsfield's content filter stopped this video. Try another photo or a different scene. You were not charged.";

  // One status check; downloads the video when it is done.
  async function pollOnce(business, id) {
    const item = getItem(business, id);
    if (!item || item.kind !== 'video' || !['queued', 'in_progress'].includes(item.status)) return item;
    if (now() - item.createdAt > cfg.videoTimeoutMin * 60000) {
      log(`[video] ${business || 'pixel-and-co'} ${id} gave up after ${cfg.videoTimeoutMin} min`);
      return update(business, id, { status: 'failed', error: `Still not ready after ${cfg.videoTimeoutMin} minutes. Check the Higgsfield console (request ${item.requestId}).` });
    }
    const res = await fetchFn(item.statusUrl, { headers: hfHeaders() });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return item; // try again next time
    if (data.status === 'completed') {
      const url = data.video && data.video.url;
      if (!url || !/^https:\/\//.test(url) && !url.startsWith(hfBase)) return update(business, id, { status: 'failed', error: 'Higgsfield finished but sent no video link.' });
      const vid = await fetchFn(url);
      const buf = Buffer.from(await vid.arrayBuffer());
      if (!vid.ok || !isMp4(buf)) return update(business, id, { status: 'failed', error: 'The finished video could not be downloaded. Try again from the Higgsfield console.' });
      const file = `${id}.mp4`;
      fs.writeFileSync(path.join(dirFor(business), file), buf);
      log(`[video] ${business || 'pixel-and-co'} ${id} done, ${buf.length} bytes`);
      // Our copy is saved, so remove it from Higgsfield now instead of in 7 days.
      fetchFn(`${hfBase}/requests/${encodeURIComponent(item.requestId)}`, { method: 'DELETE', headers: hfHeaders() }).catch(() => {});
      return update(business, id, { status: 'done', file, doneAt: now() });
    }
    if (['failed', 'nsfw', 'canceled'].includes(data.status)) {
      const error = data.status === 'nsfw' ? NSFW_MSG : data.status === 'canceled' ? 'Canceled. You were not charged.' : `Higgsfield could not make this video${data.error ? `: ${String(data.error).slice(0, 200)}` : ''}. You were not charged.`;
      log(`[video] ${business || 'pixel-and-co'} ${id} ${data.status}`);
      return update(business, id, { status: data.status === 'canceled' ? 'canceled' : 'failed', error });
    }
    if (data.status && data.status !== item.status) return update(business, id, { status: data.status });
    return item;
  }

  function schedulePoll(business, id) {
    const key = `${business}/${id}`;
    if (timers.has(key)) return;
    const tick = async () => {
      timers.delete(key);
      let item;
      try { item = await pollOnce(business, id); } catch (err) { item = getItem(business, id); }
      if (item && ['queued', 'in_progress'].includes(item.status)) {
        const t = setTimeout(tick, pollMs);
        if (t.unref) t.unref();
        timers.set(key, t);
      }
    };
    const t = setTimeout(tick, pollMs);
    if (t.unref) t.unref();
    timers.set(key, t);
  }

  async function cancelVideo(business, id) {
    const item = getItem(business, id);
    if (!item || item.kind !== 'video') return { error: 'Not found.' };
    if (item.status !== 'queued') return { error: item.status === 'in_progress' ? 'Higgsfield has already started this one, so it can no longer be canceled.' : 'This video is not waiting.' };
    const res = await fetchFn(item.cancelUrl, { method: 'POST', headers: hfHeaders() });
    if (res.status === 202 || res.ok) {
      log(`[video] ${business || 'pixel-and-co'} ${id} canceled by owner`);
      return { item: view(update(business, id, { status: 'canceled', error: 'Canceled. You were not charged.' })) };
    }
    return { error: 'Higgsfield has already started this one, so it can no longer be canceled.' };
  }

  // After a restart, keep checking videos that were still being made.
  function resume(businesses) {
    for (const b of businesses) {
      for (const item of readIndex(b).items) {
        if (item.kind === 'video' && ['queued', 'in_progress'].includes(item.status)) schedulePoll(b, item.id);
      }
    }
  }

  return { status, list, fileOf, addUpload, generateImages, setCheck, remove, estimateVideo, startVideo, cancelVideo, pollOnce, resume, isId: (id) => ID_RE.test(String(id)) };
}

module.exports = { createMedia, priceFrom, buildImagePrompt, buildVideoPrompt, readGeminiImage, sniffImage, PRESETS, MOTIONS, VIDEO_MODELS };
