// Product photos and videos from the owner's own photo (Phase 4).
//
// - The owner uploads a real product photo. Gemini (Nano Banana) puts that
//   same product in a new scene; Higgsfield turns a photo into a short clip.
// - The server calls both APIs, only when the owner clicks on the dashboard.
//   The model (Claude) never gets these tools, and nothing is posted.
// - Everything is kept per business, in memory/media/ (root profile, AP Hair) or
//   clients/<name>/media/, with an index in media.json. Businesses never see
//   each other's photos.
// - Gemini redraws the whole picture. Until 21 Dec 2026 a generated photo or
//   video started as "needs check"; now the person judges it by looking at it
//   and it can be used at once (the owner's choice).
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
const os = require('os');
const path = require('path');
const { writeSafe } = require('./safe-write');
const { asksForPerson } = require('./media-prompts');
const { stopped, STOPPED } = require('./runs');
const crypto = require('crypto');

const GEMINI_BASE = 'https://generativelanguage.googleapis.com';
const HIGGSFIELD_BASE = 'https://api.higgsfield.ai';
const ID_RE = /^[a-f0-9]{12}$/;
const MAX_UPLOAD_BYTES = 7 * 1024 * 1024;
// What a photo or video was made for: the draft whose brief filled in the
// form, and the post (weekly-plan task) it belongs to. Only stored, never
// sent to Gemini or Higgsfield.
const DRAFT_RE = /^(?:[a-z0-9][a-z0-9-]*__)?[a-z][a-z0-9-]*-\d{10,16}\.md$/;
const POST_RE = /^[a-f0-9]{8,16}$/;
function origin({ draft, postId } = {}) {
  const out = {};
  if (typeof draft === 'string' && DRAFT_RE.test(draft)) out.fromDraft = draft;
  if (typeof postId === 'string' && POST_RE.test(postId)) out.postId = postId;
  return out;
}

const ASPECTS = {
  '1:1': 'Square: feed, Shopee',
  '4:5': 'Portrait: Instagram feed',
  '9:16': 'Tall: Stories, Reels',
  '16:9': 'Wide: cover, banner',
};

// Each preset is one scene type. The scene the owner types is added to it.
// open: the written prompt (media-prompts.js) sets the whole look; the others
// keep their fixed background or layout as well.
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
    open: true,
  },
  festive: {
    label: 'Festive season',
    hint: 'Hari Raya, Chinese New Year, Deepavali, Christmas... say which.',
    scene: 'photorealistic festive product photo with tasteful, culturally accurate seasonal decorations around the product, warm inviting light, decorations kept behind or beside the product, never covering it',
    needsScene: true,
    open: true,
  },
  flatlay: {
    label: 'Flat lay',
    hint: 'Seen from above, neatly arranged with a few props.',
    scene: 'top-down flat lay photo of the product on a styled surface with a few simple, relevant props neatly arranged around it, even soft light',
  },
  banner: {
    label: 'Space for text',
    hint: 'Product to one side, empty space to add words later.',
    scene: 'product photo with the product on the right third of the frame and a clean, uncluttered area on the left for a headline to be added later, soft light, simple background',
  },
  custom: {
    label: 'Describe it yourself',
    hint: 'Write the setting you want below.',
    scene: 'photorealistic product photo',
    needsScene: true,
    open: true,
  },
};

const KEEP_PRODUCT = 'The product must stay exactly as it is in the photo: the same shape, size and proportions, the same colours, the same label, logo, brand name and printed text, the same packaging and materials. Do not redraw, restyle, recolour, add or remove anything on the product, and do not swap it for a similar one. Only change what is around it: background, surface, props, lighting and camera framing, with shadows and reflections that match the new light. Do not add any words, letters, prices, logos or watermarks to the picture. No people unless the setting asks for them, and never show a face clearly.';

const MOTIONS = {
  push: { label: 'Slow zoom in', prompt: 'Slow, smooth camera push-in towards the product.' },
  orbit: { label: 'Turn around it', prompt: 'Slow, smooth camera arc around the product, about a quarter turn, keeping it centred.' },
  ambient: { label: 'Still camera, gentle movement', prompt: 'The camera stays still. Only the surroundings move gently: soft light changes, leaves or background bokeh.' },
};
// For models that make sound: background sound only, never words.
const VIDEO_SOUND = 'Sound: soft, natural background sound that fits the scene (room tone, gentle ambience, light everyday sounds). No talking, voice-over, singing or lyrics.';
// Keep it exact: the picture sent is the real product alone on plain grey
// (cutout.js placeOnCanvas); the model only draws around it.
const KEEP_PLACED = 'The photo shows the product alone on a plain light-grey background. Keep the product exactly where it is, at the same size and angle: do not move, turn, resize or redraw it, and keep the same framing (no zooming in or out). Replace only the plain grey background with the new scene, and give the product a surface to stand on, with shadows and light that match the scene.';
// The empty picture the product is placed on, for each size.
const CANVAS = { '1:1': [1024, 1024], '4:5': [896, 1120], '9:16': [768, 1344], '16:9': [1344, 768] };
// 17 Dec 2026: a clip must show something happen. These lines used to keep
// the product still ("calm motion"), so even a paid clip looked like a photo
// being zoomed. Now they protect how the product looks, not where it is.
const KEEP_PRODUCT_VIDEO = 'The action is clear and easy to see, at natural speed. The product keeps the same shape, size, colours, label, logo and printed text from the first frame to the last, also while it is moved or used, and its front label stays in view. No other products, no faces (hands only), no text or captions on screen. Photo-real, natural physics.';
// Only when the owner's own idea asks for a person (asksForPerson).
const KEEP_PRODUCT_VIDEO_PERSON = KEEP_PRODUCT_VIDEO.replace('no faces (hands only),', 'only the one person asked for, who stays the same person and may hold or use the product without covering its front label,');
const KEEP_NO_PRODUCT_VIDEO = 'The action is clear and easy to see, at natural speed. Everyone stays the same person in the same clothes. No products, text or captions on screen. Photo-real, natural physics.';

// Who can move an Ad film's pictures (17 Dec 2026). Kling goes through
// Higgsfield's credit; Omni through the same Gemini key as the pictures
// (ai.google.dev/gemini-api/docs/omni, read 17 Dec 2026: 3-15 s, first and
// last frame, 9:16, US$0.07 a second at 720p). Omni has not run for real yet.
const FILM_ENGINES = {
  kling: { label: 'Kling 4.0', pays: 'Higgsfield credit', rateUsd: 0.1257 },
  omni: { label: 'Gemini Omni', pays: 'your Gemini key', rateUsd: 0.07, model: 'gemini-omni-1.2-flash' },
};
// Gemini's price for one picture (ai.google.dev pricing, read 17 Dec 2026).
const PICTURE_USD = { '1K': 0.034, '2K': 0.051, '4K': 0.113 };
const keepVideo = (idea) => (asksForPerson(idea) ? KEEP_PRODUCT_VIDEO_PERSON : KEEP_PRODUCT_VIDEO);

// Shot plans (12 Dec 2026): a short video is 3 shots of 5 seconds, Hook,
// Show and Ask, each an AI clip from a checked photo or a clip the owner
// filmed, joined into one 15-second 9:16 video with the words of each shot
// burned in. Designs taken from open-source video pipelines:
// - rishidandu/cutagent (MIT): a fixed role per scene (Hook, Reveal, Proof,
//   CTA; ours are 3), and a word budget tied to the scene's length, at most
//   11 words for 5 seconds, so a line can be spoken in time. Captions drawn
//   with ffmpeg's drawtext.
// - ruilisi/LingtiStudio and HKUDS/ViMax (MIT): the plan is approved before
//   anything is paid for, and one shot can be made again on its own.
// - harry0703/MoneyPrinterTurbo (MIT): every clip is brought to 1080x1920
//   before joining; a new version reuses the parts that did not change (a
//   hook test makes only a new Hook shot).
// The AI shot's line is spoken by the video model itself (Kling 4.0 makes
// sound), so its exact words and timing are not guaranteed: the subtitle
// always shows the planned words, and the owner checks the result.
const SHOT_SECS = 5;
const WHOLE_MAX_SECS = 90;
const SHOTS = { hook: 'Hook', show: 'Show', ask: 'Ask' };
const MAX_SPOKEN_WORDS = 11;
const MAX_SUBTITLE = 90;
const SUBTITLE_Y = 0.15; // top of the subtitle box, as a share of the height
// The note sent with a screenshot the owner added with + to a photo idea.
const REF_NOTE = 'The next picture is a screenshot the owner added to show the look they want. Follow its setting, light, colours and mood only. Never copy a product, a logo, a person\'s face or any words from it: the product is only the one in the first picture.';
const FILM_HOOK_Y = 0.64; // an Ad film's opening line: in the lower part, above the apps' name and buttons
const MAX_CLIP_BYTES = 40 * 1024 * 1024;
const FIND_PRODUCT = 'Find the main product for sale in this photo, with its cap, pump or lid. Return JSON: [{"box_2d": [ymin, xmin, ymax, xmax], "label": "product"}] with coordinates from 0 to 1000. One box, the product only.';
const wordCount = (s) => String(s || '').trim().split(/\s+/).filter(Boolean).length;
const cleanLine = (s) => String(s || '').replace(/["“”]/g, '').replace(/\s+/g, ' ').trim();
const speechSound = (line) => `Sound: one calm, friendly voice-over in clear English says exactly these words, once, at an easy pace: "${line}". No other talking, no singing, no music with lyrics; soft background sound only.`;
const soundLine = (sound, speech) => (speech ? speechSound(speech) : sound ? VIDEO_SOUND : '');

// A shot's spoken line: at most MAX_SPOKEN_WORDS words. Returns { line } or { error }.
function checkSpeech(v) {
  const line = cleanLine(v);
  if (!line) return { line: '' };
  if (line.length > MAX_SUBTITLE) return { error: `Keep the words for a shot under ${MAX_SUBTITLE} letters.` };
  if (wordCount(line) > MAX_SPOKEN_WORDS) return { error: `A 5-second shot fits at most ${MAX_SPOKEN_WORDS} spoken words. This line has ${wordCount(line)}: make it shorter.` };
  return { line };
}

// What each Higgsfield image-to-video model takes (docs.higgsfield.ai and
// open.higgsfield.ai, read 29 Nov 2026). maxSecs is the longest single
// clip; longer videos are made in parts of maxSecs (see LENGTHS).
// rateUsd is the listed price per second, used only when Higgsfield's
// estimate gives no number.
const VIDEO_MODELS = {
  // Wan 3.0 Prime, from open.higgsfield.ai/models/alibaba/wan-3.0-prime/
  // image-to-video/api-reference and docs.higgsfield.ai/docs/models/
  // wan-3-prime/image-to-video.md (read 29 Nov 2026): prompt (required),
  // image_url (required), end_image_url, duration 2-30 (default 5),
  // resolution 480p 720p 1080p (default 1080p), aspect_ratio 16:9 4:3 1:1
  // 3:4 9:16 adaptive (default adaptive), generate_audio ("Sound", default
  // true), enable_thinking, seed. Higgsfield's estimate: 480p US$0.051/s,
  // 720p US$0.105/s, 1080p US$0.21/s, the same with or without sound.
  // alwaysSound: every video is sent with generate_audio true.
  'alibaba/wan-3.0-prime/image-to-video': {
    label: 'Wan 3.0 Prime (720p, with sound)', maxSecs: 30, resolution: '720p', rateUsd: 0.105,
    aspects: ['adaptive', '9:16', '1:1', '3:4', '4:3', '16:9'], sound: true, alwaysSound: true,
    build: (o) => ({ image_url: o.imageUrl, prompt: o.prompt, duration: o.duration, resolution: '720p', aspect_ratio: o.aspect || 'adaptive', generate_audio: true }),
  },
  // MiniMax H3 Highspeed, from open.higgsfield.ai/models/minimax/
  // h3-highspeed/image-to-video/api-reference (read 30 Nov 2026): prompt
  // (required, max 7000), image_url (first frame), end_image_url, duration
  // 4-15 (default 5), resolution 480P or 768P (default 768P), aspect_ratio
  // auto adaptive 21:9 16:9 4:3 1:1 3:4 9:16 (default auto), aigc_watermark.
  // No sound field. US$0.06/s at 768P (estimate for 15 s: US$0.90).
  'minimax/h3-highspeed/image-to-video': {
    label: 'MiniMax H3 Highspeed (768p)', maxSecs: 15, resolution: '768P', rateUsd: 0.06,
    aspects: ['auto', '9:16', '1:1', '3:4', '4:3', '16:9', '21:9'],
    build: (o) => ({ image_url: o.imageUrl, prompt: o.prompt, duration: o.duration, resolution: '768P', aspect_ratio: o.aspect || 'auto' }),
  },
  // MAGI-2 (Sand AI), from open.higgsfield.ai/models/sand/magi-2/
  // image-to-video/api-reference (read 29 Nov 2026): image_url (required),
  // prompt, duration 4-30 (default 5), resolution "1080p" only,
  // aspect_ratio 21:9 16:9 4:3 1:1 3:4 9:16 (default 16:9), generate_audio
  // (default true), seed. US$0.08 per second, audio included. One MAGI-2
  // generation at a time per account; more wait in Higgsfield's queue.
  'sand/magi-2/image-to-video': {
    label: 'MAGI-2 (1080p)', maxSecs: 30, resolution: '1080p', rateUsd: 0.08,
    aspects: ['9:16', '1:1', '3:4', '4:3', '16:9', '21:9'], sound: true,
    build: (o) => ({ image_url: o.imageUrl, prompt: o.prompt, duration: o.duration, resolution: '1080p', aspect_ratio: o.aspect || '9:16', generate_audio: Boolean(o.sound) }),
  },
  // Wan 3.0 (standard), from open.higgsfield.ai/models/alibaba/wan-3.0/
  // image-to-video/api-reference (read 11 Dec 2026): the same fields as Prime.
  // 480p US$0.0375/s, 720p US$0.075/s, 1080p US$0.15/s.
  'alibaba/wan-3.0/image-to-video': {
    label: 'Wan 3.0 (720p, with sound)', maxSecs: 30, resolution: '720p', rateUsd: 0.075,
    aspects: ['adaptive', '9:16', '1:1', '3:4', '4:3', '16:9'], sound: true, alwaysSound: true,
    build: (o) => ({ image_url: o.imageUrl, prompt: o.prompt, duration: o.duration, resolution: '720p', aspect_ratio: o.aspect || 'adaptive', generate_audio: true }),
  },
  // Kling 4.0, from open.higgsfield.ai/models/kling-video/v4.0/image-to-video/
  // api-reference (read 11 Dec 2026): image_url (required), prompt, image_urls,
  // end_image_url, duration 3-30 (default 10), resolution 720p or 1080p. No
  // shape field (the clip follows the photo) and no sound field is listed, but
  // clips come with sound (scripts/video-compare.js, 11 Dec 2026).
  // 720p US$0.1257/s, 1080p US$0.1879/s.
  'kling-video/v4.0/image-to-video': {
    label: 'Kling 4.0 (720p, with sound)', maxSecs: 30, resolution: '720p', rateUsd: 0.1257, sound: true, alwaysSound: true,
    build: (o) => ({ image_url: o.imageUrl, ...(o.endUrl ? { end_image_url: o.endUrl } : {}), prompt: o.prompt, duration: o.duration, resolution: '720p' }),
  },
  'bytedance/seedance-2.5/image-to-video': { label: 'Seedance 2.5 (720p)', maxSecs: 30, resolution: '720p', rateUsd: 0.2647, build: (o) => ({ image_url: o.imageUrl, prompt: o.prompt, duration: o.duration, resolution: '720p', generate_audio: false }) },
  'bytedance/seedance-2.0/image-to-video': { label: 'Seedance 2.0 (720p)', maxSecs: 15, resolution: '720p', build: (o) => ({ image_url: o.imageUrl, prompt: o.prompt, duration: o.duration, resolution: '720p', generate_audio: false }) },
  'kling-video/v3.0/std/image-to-video': { label: 'Kling 3.0', maxSecs: 15, build: (o) => ({ image_url: o.imageUrl, prompt: o.prompt, duration: o.duration, sound: 'off' }) },
  'kling-video/v2.6/pro/image-to-video': { label: 'Kling 2.6 Pro', maxSecs: 10, build: (o) => ({ image_url: o.imageUrl, prompt: o.prompt, duration: o.duration, sound: 'off' }) },
  'wan/v2.6/image-to-video': { label: 'Wan 2.6 (720p)', maxSecs: 15, resolution: '720p', build: (o) => ({ image_url: o.imageUrl, prompt: o.prompt, duration: o.duration, resolution: '720p', negative_prompt: 'text, captions, changed label, distorted product' }) },
};

// Lengths the owner can pick. Every maxSecs above divides the longer ones,
// so a long video is whole parts of the same length.
// Names for lengths; which ones the page offers is media.videoLengths.
const LENGTHS = { 5: '5 seconds', 10: '10 seconds', 15: '15 seconds', 30: '30 seconds', 60: '1 minute', 120: '2 minutes', 180: '3 minutes' };
const lengthLabel = (secs) => LENGTHS[secs] || `${secs} seconds`;

// How a video of `total` seconds is made with this model: one clip, or
// parts that each start from the last frame of the one before.
function planParts(model, total) {
  const m = VIDEO_MODELS[model];
  const part = total <= m.maxSecs ? total : m.maxSecs;
  return Array.from({ length: Math.ceil(total / part) }, () => part);
}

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

// The same, from a prompt written by media-prompts.js (already checked).
function buildWrittenImagePrompt(presetId, written) {
  const p = PRESETS[presetId];
  return [
    `Using the provided photo of the product, create a new ${p.open ? 'photorealistic photo of it in this scene' : p.scene}.`,
    written,
    KEEP_PRODUCT,
  ].join(' ');
}

// speech: the shot's spoken line (shot plans); it replaces the
// background-sound-only rule.
function buildWrittenVideoPrompt(motionId, written, sound, idea = '', speech = '') {
  return [MOTIONS[motionId].prompt, written, keepVideo(idea), soundLine(sound, speech)].filter(Boolean).join(' ');
}

function buildVideoPrompt(motionId, note, sound, speech = '') {
  const extra = clean(note, 300);
  return [MOTIONS[motionId].prompt, extra ? `Scene: ${extra}.` : '', keepVideo(extra), soundLine(sound, speech)].filter(Boolean).join(' ');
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

// ffmpeg (from the ffmpeg-static package) for long videos: the last frame of
// one part starts the next, and the parts are joined into one MP4.
function runFfmpeg(args) {
  const { execFile } = require('child_process');
  const bin = require('ffmpeg-static');
  return new Promise((resolve, reject) => {
    execFile(bin, ['-hide_banner', '-loglevel', 'error', '-y', ...args], { windowsHide: true, timeout: 10 * 60000, maxBuffer: 8 * 1024 * 1024 }, (err, stdout, stderr) => {
      if (err) reject(new Error(`ffmpeg: ${String(stderr || err.message).trim().slice(0, 300)}`));
      else resolve();
    });
  });
}

// A picture as JPEG, for a download. See-through parts become white, as a
// JPEG has none.
async function toJpeg(file) {
  const out = path.join(os.tmpdir(), `mos-${crypto.randomBytes(6).toString('hex')}.jpg`);
  try {
    await runFfmpeg(['-i', file, '-filter_complex', '[0:v]format=rgba,split[a][b];[a]drawbox=t=fill:c=white:replace=1[w];[w][b]overlay=format=auto,format=yuvj444p', '-frames:v', '1', '-q:v', '2', out]);
    return fs.readFileSync(out);
  } finally { fs.rmSync(out, { force: true }); }
}

// What ffmpeg says about a file's streams (there is no ffprobe in
// ffmpeg-static): "ffmpeg -i file" lists them, then stops with an error.
function ffmpegInfo(file) {
  const { execFile } = require('child_process');
  const bin = require('ffmpeg-static');
  return new Promise((resolve) => {
    execFile(bin, ['-hide_banner', '-i', file], { windowsHide: true, timeout: 60000 }, (err, stdout, stderr) => resolve(String(stderr || '')));
  });
}

// A bold font for subtitles that every computer has; without one, ffmpeg's
// own default (fontconfig) is used.
const SUBTITLE_FONTS = ['C:/Windows/Fonts/arialbd.ttf', 'C:/Windows/Fonts/segoeuib.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', '/System/Library/Fonts/Supplemental/Arial Bold.ttf'];
// Arial has no Chinese, Japanese or Korean letters: they came out as empty
// boxes (17 Dec 2026). Words with them use a font that has them.
const CJK_FONTS = ['C:/Windows/Fonts/msyhbd.ttc', 'C:/Windows/Fonts/msyh.ttc', 'C:/Windows/Fonts/simhei.ttf', '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc', '/System/Library/Fonts/PingFang.ttc'];
const CJK = /[\u3000-\u30ff\u3400-\u9fff\uac00-\ud7af\uf900-\ufaff\uff00-\uffef]/;
const subtitleFont = (text = '') => (CJK.test(text) && CJK_FONTS.find((f) => fs.existsSync(f))) || SUBTITLE_FONTS.find((f) => fs.existsSync(f)) || '';
const fontPath = (p) => p.replace(/\\/g, '/').replace(/:/g, '\\:').replace(/'/g, "\\'");

// Breaks a subtitle into lines of about 22 letters (drawtext doesn't wrap).
// Seconds from "ffmpeg -i" output (Duration: 00:00:04.09).
function durationOf(info) {
  const m = /Duration: (\d+):(\d+):([\d.]+)/.exec(String(info || ''));
  return m ? Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) : 0;
}

function wrapSubtitle(text, width = 22) {
  const lines = [];
  // A Chinese letter is about as wide as two others, and Chinese has no
  // spaces, so a long run of it is cut to fit.
  const wide = (s) => [...s].reduce((n, c) => n + (CJK.test(c) ? 2 : 1), 0);
  const parts = cleanLine(text).split(' ').filter(Boolean).flatMap((word) => {
    if (!CJK.test(word) || wide(word) <= width) return [word];
    const out = [''];
    for (const c of word) { if (wide(out[out.length - 1] + c) > width && !/[？！，。、?!,.]/.test(c)) out.push(c); else out[out.length - 1] += c; }
    return out;
  });
  for (const word of parts) {
    const last = lines[lines.length - 1];
    if (last !== undefined && wide(`${last} ${word}`) <= width) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  return lines.slice(0, 4).join('\n');
}

// One even sound level for every film (-14 LUFS, what the apps play at).
const LOUD = 'loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000';

const ffmpegTools = {
  async lastFrame(videoFile) {
    const out = `${videoFile}.last.jpg`;
    await runFfmpeg(['-sseof', '-1', '-i', videoFile, '-update', '1', '-q:v', '2', out]);
    const buf = fs.readFileSync(out);
    fs.rmSync(out, { force: true });
    return buf;
  },
  async join(files, out) {
    const list = `${out}.txt`;
    fs.writeFileSync(list, files.map((f) => `file '${f.replace(/\\/g, '/').replace(/'/g, "'\\''")}'`).join('\n'));
    try {
      await runFfmpeg(['-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', '-movflags', '+faststart', out]);
    } catch (err) {
      // Parts that differ slightly can't be copied as they are: re-encode.
      await runFfmpeg(['-f', 'concat', '-safe', '0', '-i', list, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-c:a', 'aac', '-movflags', '+faststart', out]);
    } finally {
      fs.rmSync(list, { force: true });
    }
  },
  // One shot of a shot plan: 1080x1920 (filled and cropped, never
  // stretched), 30 fps, exactly `secs` seconds (a short clip holds its last
  // frame), stereo AAC sound (silence if the clip has none), and the
  // subtitle burned in above where the apps put their buttons. Every shot
  // comes out the same, so the shots can then be joined without
  // re-encoding.
  // speed over 1 plays a clip a little faster, so a whole action fits a
  // shorter cut.
  // How long a video is, in seconds (0 when it can't be read).
  async seconds(inFile) {
    const m = /Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/.exec(await ffmpegInfo(inFile));
    return m ? Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) : 0;
  },
  async shot(inFile, out, { secs = SHOT_SECS, subtitle = '', voice = '', speed = 1 } = {}) {
    const info = await ffmpegInfo(inFile);
    if (!/Stream #.*Video:/.test(info)) throw new Error('that file has no video in it');
    const audio = /Stream #.*Audio:/.test(info);
    let vf = `[0:v]${speed !== 1 ? `setpts=PTS/${speed},` : ''}scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,fps=30,tpad=stop_mode=clone:stop_duration=${secs},setsar=1`;
    const textFile = `${out}.txt`;
    if (subtitle) {
      fs.writeFileSync(textFile, wrapSubtitle(subtitle));
      const font = subtitleFont(subtitle);
      const esc = fontPath;
      // Just under the top 14% that Reels covers with its own header, and
      // above the middle where the product's label sits: at 68% (first
      // try, the video test run) the box hid the product name on the AI shots.
      vf += `,drawtext=${font ? `fontfile='${esc(font)}':` : ''}textfile='${esc(textFile)}':fontsize=68:fontcolor=white:text_align=C:line_spacing=12:box=1:boxcolor=black@0.55:boxborderw=24:x=(w-text_w)/2:y=h*${SUBTITLE_Y}`;
    }
    const args = ['-i', inFile, '-f', 'lavfi', '-t', String(secs), '-i', 'anullsrc=r=48000:cl=stereo'];
    // The clip's own sound (or silence) under the voice-over: turned down
    // to a background bed when there is a voice.
    const bedVol = voice ? 0.3 : 1;
    let af = `;[${audio ? '0:a' : '1:a'}]${speed !== 1 && audio ? `atempo=${speed},` : ''}aresample=48000,aformat=channel_layouts=stereo,volume=${bedVol},apad[bed]`;
    if (voice) {
      args.push('-i', voice);
      // The voice starts a quarter second in; a long one is sped up a little
      // (never more than 1.3 times) so it ends before the shot does.
      const vs = durationOf(await ffmpegInfo(voice));
      const room = secs - 0.5;
      const tempo = vs > room ? `atempo=${Math.min(1.3, vs / room).toFixed(3)},` : '';
      af += `;[2:a]aresample=48000,aformat=channel_layouts=stereo,${tempo}adelay=250|250,apad[vo];[bed][vo]amix=inputs=2:duration=first:normalize=0[a]`;
    } else {
      af = af.replace('[bed]', '[a]');
    }
    try {
      await runFfmpeg([...args, '-filter_complex', `${vf}[v]${af}`, '-map', '[v]', '-map', '[a]', '-t', String(secs),
        '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', '-r', '30',
        '-c:a', 'aac', '-ar', '48000', '-ac', '2', '-b:a', '128k', '-movflags', '+faststart', out]);
    } finally {
      fs.rmSync(textFile, { force: true });
    }
  },
  // A moving photo, free and with the real product as it is: a slow zoom or
  // pan over the photo, 1080x1920, `secs` seconds, silent (MoneyPrinterTurbo
  // and Pixelle-Video do the same with still pictures).
  async still(photo, out, { secs = SHOT_SECS, move = 'push' } = {}) {
    const frames = Math.round(secs * 30);
    const z = { push: `1+0.10*on/${frames}`, pull: `1.10-0.10*on/${frames}`, rise: '1.08' }[move] || '1';
    const y = move === 'rise' ? `(ih-ih/zoom)*(1-on/${frames})` : 'ih/2-(ih/zoom/2)';
    await runFfmpeg(['-loop', '1', '-i', photo, '-f', 'lavfi', '-t', String(secs), '-i', 'anullsrc=r=48000:cl=stereo',
      '-filter_complex', `[0:v]scale=2160:3840:force_original_aspect_ratio=increase,crop=2160:3840,zoompan=z='${z}':x='iw/2-(iw/zoom/2)':y='${y}':d=${frames}:s=1080x1920:fps=30,setsar=1[v]`,
      '-map', '[v]', '-map', '1:a', '-t', String(secs), '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', '-r', '30',
      '-c:a', 'aac', '-ar', '48000', '-ac', '2', '-movflags', '+faststart', out]);
  },
  // A small copy of a long recording for Gemini to watch (Competitor ad
  // library): 480p, 2 frames a second, mono sound, at most maxSecs.
  async small(inFile, out, maxSecs = 240) {
    await runFfmpeg(['-i', inFile, '-t', String(maxSecs), '-vf', 'scale=-2:480,fps=2', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '32', '-pix_fmt', 'yuv420p',
      '-c:a', 'aac', '-ac', '1', '-b:a', '32k', '-movflags', '+faststart', out]);
  },
  // Only the part of a screen recording the person drew a box around
  // (fractions of the picture), for a competitor's ad.
  async crop(inFile, out, { x, y, w, h }) {
    const f = (n) => Number(n).toFixed(4);
    await runFfmpeg(['-i', inFile, '-vf', `crop=trunc(iw*${f(w)}/2)*2:trunc(ih*${f(h)}/2)*2:iw*${f(x)}:ih*${f(y)}`, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p',
      '-c:a', 'aac', '-movflags', '+faststart', out]);
  },
  // One picture cut out of a 3 by 3 plan sheet (Ad film), a little inside
  // its edges so no line between two pictures is left.
  async cell(inFile, out, n) {
    const x = n % 3; const y = Math.floor(n / 3);
    await runFfmpeg(['-i', inFile, '-vf', `crop=iw/3*0.96:ih/3*0.96:iw/3*(${x}+0.02):ih/3*(${y}+0.02)`, '-frames:v', '1', '-q:v', '2', out]);
  },
  // The last screen of an Ad film: the owner's real logo and what to do
  // next on plain white, so the logo never covers the product. Same size,
  // speed and sound as shot(), so it joins without re-encoding.
  async endCard(out, { logo = '', text = '', secs = 2 } = {}) {
    const textFile = `${out}.txt`;
    const args = ['-f', 'lavfi', '-t', String(secs), '-i', 'color=c=white:s=1080x1920:r=30', '-f', 'lavfi', '-t', String(secs), '-i', 'anullsrc=r=48000:cl=stereo'];
    if (logo) args.push('-i', logo);
    let vf = logo ? '[2:v]scale=700:560:force_original_aspect_ratio=decrease[lg];[0:v][lg]overlay=x=(W-w)/2:y=H*0.42-h/2' : '[0:v]null';
    if (text) {
      fs.writeFileSync(textFile, wrapSubtitle(text, 24));
      const font = subtitleFont(text);
      vf += `,drawtext=${font ? `fontfile='${fontPath(font)}':` : ''}textfile='${fontPath(textFile)}':fontsize=64:fontcolor=0x1d1d1f:text_align=C:line_spacing=14:x=(w-text_w)/2:y=h*${logo ? 0.6 : 0.46}`;
    }
    try {
      await runFfmpeg([...args, '-filter_complex', `${vf},fade=t=in:st=0:d=0.2:color=white,format=yuv420p,setsar=1[v]`, '-map', '[v]', '-map', '1:a', '-t', String(secs),
        '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', '-r', '30', '-c:a', 'aac', '-ar', '48000', '-ac', '2', '-b:a', '128k', '-movflags', '+faststart', out]);
    } finally { fs.rmSync(textFile, { force: true }); }
  },
  // The last edit of an Ad film (ad-film.js): joined shots (each already
  // made by shot(), so 1080x1920 30 fps), the hook on screen for the first
  // 2 seconds, the owner's real logo on the last 2, and a music bed with the
  // clips' own sound turned down under it. The AI never draws the logo.
  async film(joined, out, { hook = '', music = '', logo = '', secs = 15 } = {}) {
    const args = ['-i', joined];
    let n = 1;
    const musicIn = music ? n++ : -1;
    if (music) args.push('-stream_loop', '-1', '-i', music);
    const logoIn = logo ? n++ : -1;
    if (logo) args.push('-i', logo);
    const textFile = `${out}.hook.txt`;
    let vf = '[0:v]setsar=1';
    if (hook) {
      // The opening line (21 Dec 2026, the owner's choice): small white words
      // with a soft shadow and no box, in the lower part, clear of the apps'
      // buttons on the right and the name at the bottom.
      fs.writeFileSync(textFile, wrapSubtitle(hook, 24));
      const font = subtitleFont(hook);
      const esc = fontPath;
      vf += `,drawtext=${font ? `fontfile='${esc(font)}':` : ''}textfile='${esc(textFile)}':fontsize=52:fontcolor=white:text_align=C:line_spacing=10:borderw=2:bordercolor=black@0.35:shadowx=0:shadowy=3:shadowcolor=black@0.5:x=(w-text_w)/2:y=h*${FILM_HOOK_Y}:enable='lt(t,2)'`;
    }
    vf += '[v0]';
    let last = '[v0]';
    if (logo) {
      const from = Math.max(0, secs - 2);
      vf += `;[${logoIn}:v]scale=420:-1[lg];[v0][lg]overlay=x=(W-w)/2:y=H*0.72:enable='gte(t,${from})'[v1]`;
      last = '[v1]';
    }
    const af = music
      ? `;[0:a]volume=0.35[ca];[${musicIn}:a]aresample=48000,aformat=channel_layouts=stereo,volume=0.8,afade=t=out:st=${Math.max(0, secs - 1.5)}:d=1.5[mu];[ca][mu]amix=inputs=2:duration=first:normalize=0[m];[m]${LOUD}[a]`
      : `;[0:a]${LOUD}[a]`;
    try {
      await runFfmpeg([...args, '-filter_complex', `${vf}${af}`, '-map', last, '-map', '[a]', '-t', String(secs),
        '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', '-r', '30',
        '-c:a', 'aac', '-ar', '48000', '-ac', '2', '-b:a', '128k', '-movflags', '+faststart', out]);
    } finally {
      fs.rmSync(textFile, { force: true });
    }
  },
  // A photo cut to 9:16 around its middle, for an AI clip that becomes a shot.
  async portrait(photo, out) {
    await runFfmpeg(['-i', photo, '-vf', "crop='min(iw,ih*9/16)':'min(ih,iw*16/9)',scale=-2:1920", '-frames:v', '1', '-q:v', '2', out]);
  },
};

function createMedia({ root, clientsDir, settings = {}, env = process.env, fetchFn = (...a) => fetch(...a), now = () => Date.now(), pollMs = 6000, logFn, videoTools = ffmpegTools, writePrompts = null, step = () => {}, cutTools = null } = {}) {
  const cfg = {
    imageModel: 'gemini-nano-banana-3',
    imageSize: '2K',
    videoModel: 'kling-video/v4.0/image-to-video',
    videoChoices: ['kling-video/v4.0/image-to-video'],
    videoLengths: [5],
    dailyImages: 40,
    dailyVideos: 6,
    dailyVideoSeconds: 600,
    videoTimeoutMin: 30,
    visionModel: 'gemini-flash-latest',
    voiceModel: 'gemini-3.8-flash-tts',
    voice: 'Kore',
    keepRealProduct: true,
    filmEngine: 'kling',
    ...(settings.media || {}),
  };
  if (!PICTURE_USD[cfg.imageSize]) cfg.imageSize = '2K';
  cfg.imagePriceUsd = PICTURE_USD[cfg.imageSize];
  const imageConfig = (aspect) => ({ aspectRatio: aspect, imageSize: cfg.imageSize });
  const videoChoices = [...new Set([cfg.videoModel, ...(cfg.videoChoices || [])])].filter((m) => VIDEO_MODELS[m]);
  const videoLengths = (cfg.videoLengths || [5]).map(Number).filter((n) => Number.isInteger(n) && n > 0);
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

  // No product check any more (21 Dec 2026, the owner's choice: the person
  // looks at the picture or video itself). An older item still waiting for
  // its check counts as checked.
  function readIndex(business) {
    let idx;
    try { idx = JSON.parse(fs.readFileSync(indexFile(business), 'utf8')); } catch (err) { return { items: [] }; }
    for (const i of idx.items || []) if (i.check === 'pending') i.check = 'ok';
    return idx;
  }
  function writeIndex(business, idx) {
    fs.mkdirSync(dirFor(business), { recursive: true });
    writeSafe(indexFile(business), JSON.stringify(idx, null, 2));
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

  /* ---------- The real product in AI photos (cutout.js) ---------- */
  // The owner's photo is cut out once (in a worker, minutes on a laptop),
  // starting as soon as it is uploaded. Each AI photo then gets the real
  // product put back over the one the image model drew. Off in the online
  // copy and when media.keepRealProduct is false.
  const keepReal = Boolean(cutTools) && cfg.keepRealProduct !== false && env.ONLINE !== '1';
  // Natural (20 Dec 2026, the owner's choice): the AI draws the product from
  // the real photo, in the scene's own light, and nothing is pasted over it.
  const NATURAL_NOTE = 'The AI drew your product here, so it sits in the light of the scene. Compare the label and the small print closely.';
  const cutJobs = new Map();
  const realOf = (business, src) => (src.source === 'upload' ? src : getItem(business, src.rootId));
  const cutReady = (business, real) => Boolean(real && real.cutout && real.cutBox && fs.existsSync(path.join(dirFor(business), real.cutout)));
  function ensureCutout(business, given) {
    const real = given && (getItem(business, given.id) || given); // the saved record, which knows a finished cut-out
    if (!keepReal || !real || real.source !== 'upload' || !real.file) return Promise.resolve(null);
    if (cutReady(business, real)) return Promise.resolve({ file: real.cutout, box: real.cutBox });
    const key = `${business}/${real.id}`;
    if (!cutJobs.has(key)) {
      const out = `${real.id}-cut.png`;
      const started = now();
      const job = cutTools.cutOut(path.join(dirFor(business), real.file), path.join(dirFor(business), out))
        .then((r) => {
          update(business, real.id, { cutout: out, cutBox: r.box });
          log(`[cutout] ${business || 'marketing-os'} ${real.id} ${r.how} in ${Math.round((now() - started) / 1000)} s`);
          return { file: out, box: r.box };
        })
        .catch((err) => { log(`[cutout] ${business || 'marketing-os'} ${real.id} failed: ${err.message}`); return null; })
        .finally(() => cutJobs.delete(key));
      cutJobs.set(key, job);
    }
    return cutJobs.get(key);
  }

  // Where the product is in a picture: [ymin, xmin, ymax, xmax] from 0 to
  // 1000 (Gemini's own box format), the biggest one found, or null.
  async function findProduct(buf, mime) {
    const res = await fetchFn(`${geminiBase}/v1beta/models/${encodeURIComponent(cfg.visionModel)}:generateContent`, {
      method: 'POST', headers: { 'x-goog-api-key': geminiKey(), 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ inlineData: { mimeType: mime, data: buf.toString('base64') } }, { text: FIND_PRODUCT }] }],
        generationConfig: { responseMimeType: 'application/json' },
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return null;
    const text = ((((data.candidates || [])[0] || {}).content || {}).parts || []).map((x) => x.text || '').join('');
    let list;
    try { list = JSON.parse(text); } catch { return null; }
    const boxes = (Array.isArray(list) ? list : [list]).map((e) => e && (e.box_2d || e.box))
      .filter((b) => Array.isArray(b) && b.length === 4 && b.every((n) => Number.isFinite(n) && n >= 0 && n <= 1000) && b[2] > b[0] && b[3] > b[1]);
    if (!boxes.length) return null;
    return boxes.reduce((a, b) => ((b[2] - b[0]) * (b[3] - b[1]) > (a[2] - a[0]) * (a[3] - a[1]) ? b : a));
  }

  // Puts the real product over the drawn one in a saved AI photo. The
  // model's own picture is kept as aiFile. Returns the fields to save.
  // placed: Keep it exact's box. The real product goes back on that very
  // spot unless the model clearly moved its copy, then where the copy is.
  async function putRealBack(business, src, item, placed = null) {
    const cut = await ensureCutout(business, realOf(business, src));
    if (!cut) return { realProduct: false, realNote: 'Your product could not be cut out of your photo, so this is the AI\'s copy of it.' };
    const dir = dirFor(business);
    const aiFile = item.file;
    const buf = fs.readFileSync(path.join(dir, aiFile));
    const found = await findProduct(buf, (sniffImage(buf) || {}).mime || 'image/png').catch(() => null);
    const box = placed ? (found && movedFrom(placed, found) ? found : placed) : found;
    if (!box) return { realProduct: false, realNote: 'The product could not be found in this photo, so this is the AI\'s copy of it.' };
    const file = `${item.id}-real.jpg`;
    const r = await cutTools.paste({ sceneFile: path.join(dir, aiFile), cutoutFile: path.join(dir, cut.file), cutBox: cut.box, box, outFile: path.join(dir, file) });
    if (!r || r.skip) {
      fs.rmSync(path.join(dir, file), { force: true });
      return { realProduct: false, realNote: `${(r && r.skip) || 'It could not be placed'}. This is the AI's copy of it.`.replace(/^./, (c) => c.toUpperCase()) };
    }
    return { realProduct: true, file, aiFile, productBox: box };
  }

  // The model's copy is somewhere else than where the product was placed:
  // its middle moved by more than 8% of the picture, or its size changed by
  // more than a third.
  function movedFrom(a, b) {
    const mid = (x) => [(x[0] + x[2]) / 2, (x[1] + x[3]) / 2];
    const [ay, ax] = mid(a); const [by, bx] = mid(b);
    const area = (x) => (x[2] - x[0]) * (x[3] - x[1]);
    const r = area(b) / Math.max(1, area(a));
    return Math.abs(ay - by) > 80 || Math.abs(ax - bx) > 80 || r < 0.56 || r > 1.78;
  }

  // Shared daily limits (all businesses), so a stuck button can't run up a bill.
  const today = () => new Date(now()).toISOString().slice(0, 10);
  function usage() {
    try {
      const u = JSON.parse(fs.readFileSync(usageFile, 'utf8'));
      if (u.date === today()) return u;
    } catch (err) { /* new day or no file */ }
    return { date: today(), images: 0, videos: 0, videoSeconds: 0 };
  }
  function addUsage(kind, n) {
    const u = usage();
    u[kind] = (u[kind] || 0) + n;
    fs.mkdirSync(path.dirname(usageFile), { recursive: true });
    writeSafe(usageFile, JSON.stringify(u));
  }

  function view(item) {
    // Request IDs and status URLs stay on the server.
    const { requestId, statusUrl, cancelUrl, parts, ...rest } = item;
    const out = { ...rest, ext: item.file ? path.extname(item.file).slice(1) : '', url: item.file ? `/media/file/${item.id}` : '' };
    if (Array.isArray(parts)) {
      out.partsTotal = parts.length;
      out.partsDone = parts.filter((p) => p.status === 'done').length;
    }
    return out;
  }

  function status() {
    const u = usage();
    return {
      exact: keepReal,
      gemini: { ready: Boolean(geminiKey()), model: cfg.imageModel, priceUsd: cfg.imagePriceUsd },
      higgsfield: {
        ready: Boolean(hfKey()), model: cfg.videoModel, known: Boolean(VIDEO_MODELS[cfg.videoModel]),
        models: videoChoices.map((id) => ({ id, label: VIDEO_MODELS[id].label, maxSecs: VIDEO_MODELS[id].maxSecs, rateUsd: VIDEO_MODELS[id].rateUsd, aspects: VIDEO_MODELS[id].aspects || [], sound: Boolean(VIDEO_MODELS[id].sound), alwaysSound: Boolean(VIDEO_MODELS[id].alwaysSound) })),
      },
      lengths: Object.fromEntries(videoLengths.map((n) => [n, lengthLabel(n)])),
      limits: { images: cfg.dailyImages, videos: cfg.dailyVideos, videoSeconds: cfg.dailyVideoSeconds },
      used: { images: u.images, videos: u.videos, videoSeconds: u.videoSeconds || 0 },
      presets: Object.fromEntries(Object.entries(PRESETS).map(([id, p]) => [id, { label: p.label, hint: p.hint, needsScene: Boolean(p.needsScene) }])),
      aspects: ASPECTS,
      motions: Object.fromEntries(Object.entries(MOTIONS).map(([id, m]) => [id, m.label])),
      shots: { roles: SHOTS, secs: SHOT_SECS, maxWords: MAX_SPOKEN_WORDS },
    };
  }

  function list(business) {
    // A screenshot added with + in a chat box (ref) is not a product photo: it is kept out of the lists.
    return readIndex(business).items.filter((i) => !i.ref).sort((a, b) => b.createdAt - a.createdAt).map(view);
  }

  function fileOf(business, id) {
    const item = getItem(business, id);
    if (!item || !item.file) return null;
    const full = path.join(dirFor(business), item.file);
    if (path.dirname(full) !== dirFor(business) || !fs.existsSync(full)) return null;
    const mime = item.kind === 'video' ? 'video/mp4' : (sniffImage(fs.readFileSync(full).slice(0, 16)) || {}).mime || 'application/octet-stream';
    return { path: full, mime, name: `${item.kind}-${item.id}.${path.extname(item.file).slice(1)}` };
  }

  function addUpload(business, { name, base64, ref } = {}) {
    if (typeof base64 !== 'string' || !base64) return { error: 'Choose a photo first.' };
    const buf = Buffer.from(base64, 'base64');
    if (buf.length > MAX_UPLOAD_BYTES) return { error: 'That photo is over 7 MB. Send a smaller copy (most phones have a "medium" size when sharing).' };
    const type = sniffImage(buf);
    if (!type) return { error: 'Use a JPG, PNG or WebP photo. iPhone HEIC photos: share or export them as JPG first.' };
    const { id, file } = saveFile(business, type.ext, buf);
    const item = { id, kind: 'photo', source: 'upload', file, title: clean(name, 80) || (ref ? 'Screenshot' : 'Product photo'), check: 'real', ...(ref ? { ref: true } : {}), createdAt: now() };
    const idx = readIndex(business);
    idx.items.push(item);
    writeIndex(business, idx);
    log(`[upload] ${business || 'marketing-os'} ${id} ${buf.length} bytes`);
    ensureCutout(business, item); // ready by the time the owner asks for a photo
    return { item: view(item) };
  }


  // A photo that can be the start of a new photo or video: the owner's own,
  // or a generated one the owner has checked.
  function usableSource(business, id) {
    const src = getItem(business, id);
    if (!src || src.kind !== 'photo' || !src.file) return { error: 'Pick one of your photos first.' };
    if (src.source === 'canva') return { error: 'A Canva poster can\'t be the start of a new photo or video. Pick a product photo.' };
    if (src.check !== 'real' && src.check !== 'ok') return { error: 'Check that AI photo first: tick "The product looks the same as my real one".' };
    const full = path.join(dirFor(business), src.file);
    if (!fs.existsSync(full)) return { error: 'That photo file is missing. Upload it again.' };
    const buf = fs.readFileSync(full);
    return { src, buf, type: sniffImage(buf) };
  }

  // The better prompt for what is about to be made (media-prompts.js), or []
  // to use the owner's own words: Make never stops because of it.
  async function write(business, s, ask) {
    if (!writePrompts) return [];
    try {
      const list = await writePrompts(business, { ...ask, photoPath: path.join(dirFor(business), s.src.file) });
      return Array.isArray(list) ? list : [];
    } catch (err) {
      log(`[prompt] ${business || 'marketing-os'} ${ask.kind} not written, using the owner's words: ${err.message}`);
      return [];
    }
  }

  async function generateImages(business, { sourceId, preset, scene, aspect, count, draft, postId, pose, refId } = {}) {
    if (!geminiKey()) return { error: 'Gemini is not set up: add its key in Settings → Apps and team → AI keys.' };
    if (!PRESETS[preset]) return { error: 'Pick a kind of photo.' };
    if (!ASPECTS[aspect]) return { error: 'Pick a size.' };
    const n = Math.min(4, Math.max(1, Number(count) || 1));
    const u = usage();
    if (u.images + n > cfg.dailyImages) return { error: `Today's limit of ${cfg.dailyImages} AI photos is reached (${u.images} made). It resets tomorrow, or change media.dailyImages in settings.json.` };
    const s = usableSource(business, sourceId);
    if (s.error) return s;

    addUsage('images', n); // counted when asked, so retries during a failure still stop at the limit
    const idea = clean(scene, 400);
    const written = await write(business, s, { kind: 'photo', idea, count: n, aspect, label: PRESETS[preset].label, look: PRESETS[preset].scene, open: Boolean(PRESETS[preset].open), festive: preset === 'festive', postId });
    if (!written.length && PRESETS[preset].needsScene && !idea) {
      addUsage('images', -n);
      return { error: 'Type a few words about the setting for this kind of photo, then try again.' };
    }
    // Keep it exact (the default): the real product is placed on an empty
    // picture first and the model draws only the scene around it. Let the AI
    // pose it: the model draws the whole photo and the real product is put
    // back over its copy when the shape still fits.
    let placed = null;
    let sendBuf = s.buf; let sendMime = s.type.mime;
    if (keepReal && pose !== 'ai' && CANVAS[aspect] && cutTools.place) {
      const real = realOf(business, s.src);
      if (!cutReady(business, getItem(business, real && real.id))) step('Cutting your product out of your photo (the first time takes a few minutes)');
      const cut = await ensureCutout(business, real);
      if (cut) {
        const [W, H] = CANVAS[aspect];
        const placedFile = path.join(dirFor(business), `${real.id}-placed-${aspect.replace(':', 'x')}.jpg`);
        try {
          const r = await cutTools.place({ cutoutFile: path.join(dirFor(business), cut.file), cutBox: cut.box, W, H, outFile: placedFile });
          placed = r.box;
          sendBuf = fs.readFileSync(placedFile); sendMime = 'image/jpeg';
        } catch (err) { log(`[exact] ${business || 'marketing-os'} could not place the product, the AI poses it: ${err.message}`); }
      }
      step('Making your photos');
    }
    const prompts = Array.from({ length: n }, (_, i) => [written.length ? buildWrittenImagePrompt(preset, written[i]) : buildImagePrompt(preset, idea), placed ? KEEP_PLACED : ''].filter(Boolean).join(' '));
    // A screenshot added with + (21 Dec 2026): the look to follow, never a product to copy.
    const ref = refId ? fileOf(business, refId) : null;
    const refParts = ref && ref.mime.startsWith('image/') ? [{ text: REF_NOTE }, { inlineData: { mimeType: ref.mime, data: fs.readFileSync(ref.path).toString('base64') } }] : [];
    const bodyFor = (prompt) => ({
      contents: [{ role: 'user', parts: [{ text: prompt }, { inlineData: { mimeType: sendMime, data: sendBuf.toString('base64') } }, ...refParts] }],
      generationConfig: { responseModalities: ['TEXT', 'IMAGE'], imageConfig: imageConfig(aspect) },
    });
    const url = `${geminiBase}/v1beta/models/${encodeURIComponent(cfg.imageModel)}:generateContent`;
    step('Making your photos');

    const one = async (prompt) => {
      const res = await fetchFn(url, { method: 'POST', headers: { 'x-goog-api-key': geminiKey(), 'Content-Type': 'application/json' }, body: JSON.stringify(bodyFor(prompt)) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = (data.error && data.error.message) || `HTTP ${res.status}`;
        return { error: res.status === 429 ? 'Gemini is busy or the quota is used up. Wait a minute and try again.' : `Gemini said: ${msg}` };
      }
      return readGeminiImage(data);
    };
    // Stopped (the × beside it) while the scenes were written: nothing is
    // sent to Gemini, and nothing is counted.
    if (stopped()) { addUsage('images', -n); return { error: STOPPED, stopped: true }; }
    const results = await Promise.all(prompts.map((p) => one(p).catch((err) => ({ error: `Couldn't reach Gemini: ${err.message}` }))));

    const made = [];
    const errors = [];
    const idx = readIndex(business);
    for (const [k, r] of results.entries()) {
      if (r.error) { errors.push(r.error); log(`[image] ${business || 'marketing-os'} from ${sourceId} failed: ${r.reason || ''} ${r.error}`); continue; }
      const buf = Buffer.from(r.base64, 'base64');
      const type = sniffImage(buf);
      if (!type) { errors.push('Gemini sent back a file that is not a picture.'); continue; }
      const { id, file } = saveFile(business, type.ext, buf);
      const item = {
        id, kind: 'photo', source: 'gemini', file, parentId: s.src.id, rootId: s.src.rootId || s.src.id,
        title: `${PRESETS[preset].label}${idea ? `: ${clean(idea, 60)}` : ''}`,
        preset, scene: idea, aspect, model: cfg.imageModel, prompt: prompts[k], written: Boolean(written.length), pose: placed ? 'exact' : 'ai', check: 'ok', createdAt: now(),
        ...origin({ draft, postId }),
      };
      idx.items.push(item);
      made.push(item);
      log(`[image] ${business || 'marketing-os'} ${id} from ${sourceId} preset=${preset} aspect=${aspect} model=${cfg.imageModel}`);
    }
    if (made.length) writeIndex(business, idx);
    if (made.length < n) addUsage('images', made.length - n); // failed ones don't count
    let out = made;
    if (!keepReal) out = made.map((item) => update(business, item.id, { realProduct: false, realNote: NATURAL_NOTE }) || item);
    if (keepReal && made.length) {
      const real = realOf(business, s.src);
      step(cutReady(business, getItem(business, real && real.id)) ? 'Putting your real product into the photos' : 'Cutting your product out of your photo (the first time takes a few minutes)');
      out = [];
      for (const item of made) {
        const fields = await putRealBack(business, s.src, item, placed).catch((err) => ({ realProduct: false, realNote: `Your real product could not be put in (${err.message}). This is the AI's copy of it.` }));
        log(`[real] ${business || 'marketing-os'} ${item.id} ${fields.realProduct ? 'real product put back' : `kept the AI copy: ${fields.realNote}`}`);
        out.push(update(business, item.id, fields) || item);
      }
    }
    return { items: out.map(view), errors: [...new Set(errors)] };
  }

  function setCheck(business, id, ok) {
    const item = getItem(business, id);
    if (!item) return { error: 'Not found.' };
    if (item.source === 'upload') return { error: 'Your own photos need no check.' };
    if (item.kind === 'video' && item.status !== 'done') return { error: 'The video is not ready yet.' };
    const next = update(business, id, { check: ok ? 'ok' : 'pending', checkedAt: ok ? now() : undefined });
    log(`[check] ${business || 'marketing-os'} ${id} ${ok ? 'product matches' : 'unchecked'}`);
    return { item: view(next) };
  }

  function remove(business, id) {
    const item = getItem(business, id);
    if (!item) return { error: 'Not found.' };
    if (item.kind === 'video' && ['queued', 'in_progress'].includes(item.status)) return { error: 'Wait until the video is finished, or cancel it first.' };
    const idx = readIndex(business);
    idx.items = idx.items.filter((i) => i.id !== id);
    writeIndex(business, idx);
    for (const f of [item.file, item.aiFile, item.cutout]) if (f) fs.rmSync(path.join(dirFor(business), f), { force: true });
    for (const f of fs.existsSync(dirFor(business)) ? fs.readdirSync(dirFor(business)) : []) if (f.startsWith(`${id}-placed-`)) fs.rmSync(path.join(dirFor(business), f), { force: true });
    fs.rmSync(path.join(dirFor(business), `${id}-parts`), { recursive: true, force: true });
    fs.rmSync(path.join(dirFor(business), `${id}-shots`), { recursive: true, force: true });
    log(`[delete] ${business || 'marketing-os'} ${id}`);
    return { ok: true };
  }

  /* ---------- Video (Higgsfield) ---------- */
  // Up to the model's longest clip, one request. Longer: parts of maxSecs,
  // each started from the last frame of the part before, joined at the end.

  const partsDir = (business, id) => path.join(dirFor(business), `${id}-parts`);
  // Higgsfield answers 403 model_unavailable when a model is not unlocked for
  // the account (MAGI-2 is sold through Higgsfield sales). Key and balance are fine then.
  const MODEL_UNAVAILABLE = (label) => `Higgsfield hasn't unlocked ${label} for your account yet (it answers "model_unavailable"). Your API key and balance work; MAGI-2 is enabled by Higgsfield sales. Ask them to switch it on for your API key (Contact sales on open.higgsfield.ai, or support@higgsfield.ai).`;
  const CONTINUE = ' Continue smoothly from this frame, with the same product, light and scene.';

  // shot: hook | show | ask for one shot of a shot plan (always SHOT_SECS
  // seconds); speech: its spoken line, said by the model's own sound.
  function videoRequest({ motion, note, duration, model, aspect, sound, shot, speech } = {}) {
    if (!MOTIONS[motion]) return { error: 'Pick how the camera moves.' };
    const id = model || cfg.videoModel;
    if (!VIDEO_MODELS[id]) return { error: `Video model "${id}" is not one this system knows. Use one of: ${Object.keys(VIDEO_MODELS).join(', ')}.` };
    if (model && !videoChoices.includes(model)) return { error: 'Pick one of the video models on the page.' };
    if (shot !== undefined && shot !== '' && !SHOTS[shot]) return { error: 'Unknown shot.' };
    const total = shot ? SHOT_SECS : Number(duration);
    if (!shot && !videoLengths.includes(total)) return { error: 'Pick a length.' };
    const m = VIDEO_MODELS[id];
    if (m.aspects && aspect !== undefined && !m.aspects.includes(aspect)) return { error: 'Pick a video shape.' };
    const opts = { aspect: m.aspects ? (aspect || m.aspects[0]) : undefined, sound: Boolean(m.alwaysSound || (m.sound && sound)) };
    const said = checkSpeech(speech);
    if (said.error) return said;
    if (said.line && !opts.sound) return { error: `${m.label} makes no sound, so it can't say the words. Leave the words out, or use a model with sound.` };
    if (said.line && total > m.maxSecs) return { error: 'Spoken words work only in one clip, not a video made in parts.' };
    return { id, m, total, opts, shot: shot || '', speech: said.line, parts: planParts(id, total), prompt: buildVideoPrompt(motion, note, opts.sound, said.line) };
  }

  // Price for this exact request, from Higgsfield's own estimate endpoint
  // (one part, times the number of parts).
  async function estimateVideo(business, body = {}) {
    if (!hfKey()) return { error: 'Higgsfield is not set up: add HF_CREDENTIALS to .env.local and restart.' };
    const s = usableSource(business, body.sourceId);
    if (s.error) return s;
    const v = videoRequest(body);
    if (v.error) return v;
    const base = { seconds: v.total, parts: v.parts.length, partSeconds: v.parts[0], model: v.id, modelLabel: v.m.label };
    try {
      const req = v.m.build({ imageUrl: 'https://example.com/product.jpg', prompt: v.prompt, duration: v.parts[0], ...v.opts });
      const res = await fetchFn(`${hfBase}/estimate/${v.id}`, { method: 'POST', headers: hfHeaders(), body: JSON.stringify(req) });
      const data = await res.json().catch(() => ({}));
      if (res.status === 403 || res.status === 404) return { error: MODEL_UNAVAILABLE(v.m.label), ...base };
      const one = priceFrom(res.ok ? data : {}, v.m.resolution, v.parts[0]);
      if (one.usd !== null) return { ...base, usd: Math.round(one.usd * v.parts.length * 100) / 100, ...(one.rate ? { rate: one.rate } : {}) };
      if (v.m.rateUsd) return { ...base, usd: Math.round(v.m.rateUsd * v.total * 100) / 100, rate: v.m.rateUsd, listed: true };
      return { ...base, usd: null, note: one.note };
    } catch (err) {
      return v.m.rateUsd ? { ...base, usd: Math.round(v.m.rateUsd * v.total * 100) / 100, rate: v.m.rateUsd, listed: true } : { ...base, usd: null };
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

  function hfError(statusCode, data, step, label) {
    const detail = data && (data.detail || data.message || data.error);
    if (statusCode === 403 && /model_unavailable|model_not_found/.test(String(detail))) return MODEL_UNAVAILABLE(label || 'this model');
    if (statusCode === 401) return 'Higgsfield did not accept the API key. Check HF_CREDENTIALS in .env.local.';
    if (statusCode === 402 || statusCode === 403) return 'Higgsfield refused: not enough balance on the account, or the key is not allowed. Check the Higgsfield console.';
    if (statusCode === 429) return 'Higgsfield is busy (queue full). Try again in a few minutes.';
    const msg = detail || `HTTP ${statusCode}`;
    return `Higgsfield ${step} failed: ${typeof msg === 'string' ? msg : JSON.stringify(msg).slice(0, 200)}`;
  }

  // Only ever send the key back to Higgsfield's own host.
  function hfUrl(given, fallback) {
    try { if (given && new URL(given).origin === hfOrigin) return given; } catch (err) { /* not a URL */ }
    return fallback;
  }

  // Uploads the start image and submits one part. Returns the part's
  // request details, or throws with an owner-friendly message.
  async function submitPart(model, buf, mime, prompt, secs, opts = {}) {
    const imageUrl = await uploadToHiggsfield(buf, mime);
    const res = await fetchFn(`${hfBase}/${model}`, { method: 'POST', headers: { ...hfHeaders(), 'Idempotency-Key': newId() }, body: JSON.stringify(VIDEO_MODELS[model].build({ imageUrl, prompt, duration: secs, ...opts })) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.request_id) {
      // Higgsfield support asks for this ID when reporting a refused request.
      const cid = res.headers && typeof res.headers.get === 'function' ? res.headers.get('x-correlation-id') : '';
      if (cid) log(`[video] ${model} refused HTTP ${res.status} ${JSON.stringify(data).slice(0, 120)} x-correlation-id=${cid}`);
      throw new Error(hfError(res.status, data, 'submit', VIDEO_MODELS[model].label));
    }
    const rid = String(data.request_id);
    return {
      status: data.status || 'queued', requestId: rid, startedAt: now(),
      statusUrl: hfUrl(data.status_url, `${hfBase}/requests/${encodeURIComponent(rid)}/status`),
      cancelUrl: hfUrl(data.cancel_url, `${hfBase}/requests/${encodeURIComponent(rid)}/cancel`),
    };
  }

  async function startVideo(business, body = {}) {
    if (!hfKey()) return { error: 'Higgsfield is not set up: add HF_CREDENTIALS to .env.local and restart.' };
    const s = usableSource(business, body.sourceId);
    if (s.error) return s;
    const v = videoRequest(body);
    if (v.error) return v;
    const u = usage();
    if (u.videos + 1 > cfg.dailyVideos) return { error: `Today's limit of ${cfg.dailyVideos} videos is reached. It resets tomorrow, or change media.dailyVideos in settings.json.` };
    if ((u.videoSeconds || 0) + v.total > cfg.dailyVideoSeconds) return { error: `This would go over today's limit of ${cfg.dailyVideoSeconds} seconds of video (${u.videoSeconds || 0} used). It resets tomorrow, or change media.dailyVideoSeconds in settings.json.` };

    // Counted before the prompt is written, so a second click can't pass the limit.
    addUsage('videos', 1);
    addUsage('videoSeconds', v.total);
    const written = await write(business, s, { kind: 'video', idea: clean(body.note, 300), count: 1, label: MOTIONS[body.motion].label, look: MOTIONS[body.motion].prompt, postId: body.postId });
    if (written.length) v.prompt = buildWrittenVideoPrompt(body.motion, written[0], v.opts.sound, clean(body.note, 300), v.speech);

    let first;
    try {
      first = await submitPart(v.id, s.buf, s.type.mime, v.prompt, v.parts[0], v.opts);
    } catch (err) {
      log(`[video] ${business || 'marketing-os'} from ${s.src.id} failed to start: ${err.message}`);
      addUsage('videos', -1);
      addUsage('videoSeconds', -v.total);
      return { error: err.message };
    }
    const id = newId();
    const item = {
      id, kind: 'video', source: 'higgsfield', file: '', parentId: s.src.id, rootId: s.src.rootId || s.src.id,
      title: v.shot ? `${SHOTS[v.shot]} shot${v.speech ? `: ${v.speech}` : ''}` : `${MOTIONS[body.motion].label}, ${lengthLabel(v.total)}`, motion: body.motion, scene: clean(body.note, 300),
      ...(v.shot ? { shot: v.shot } : {}), ...(v.speech ? { speech: v.speech } : {}),
      seconds: v.total, model: v.id, modelLabel: v.m.label, prompt: v.prompt, written: Boolean(written.length), aspect: v.opts.aspect || s.src.aspect, sound: v.opts.sound,
      status: first.status, current: 0,
      parts: v.parts.map((secs, n) => (n === 0 ? { secs, ...first } : { secs, status: 'waiting' })),
      check: 'ok', createdAt: now(),
      ...origin(body),
    };
    const idx = readIndex(business);
    idx.items.push(item);
    writeIndex(business, idx);
    log(`[video] ${business || 'marketing-os'} ${id} submitted part 1/${v.parts.length} request=${first.requestId} model=${v.id} total=${v.total}s from ${s.src.id}`);
    schedulePoll(business, id);
    return { item: view(item) };
  }

  const NSFW_MSG = "Higgsfield's content filter stopped this video. Try another photo or a different scene.";

  // Ends a video: joins the parts that were made into one MP4. With none
  // made, it is failed (or canceled) instead.
  async function finish(business, id, endStatus, reason) {
    const item = getItem(business, id);
    const dir = partsDir(business, id);
    const done = item.parts.filter((p) => p.status === 'done' && p.file);
    const parts = item.parts.map((p) => (p.status === 'done' ? p : { ...p, status: p.status === 'waiting' ? 'skipped' : p.status }));
    if (!done.length) {
      fs.rmSync(dir, { recursive: true, force: true });
      const error = endStatus === 'canceled' ? 'Canceled. You were not charged.' : `${reason} You were not charged.`;
      log(`[video] ${business || 'marketing-os'} ${id} ${endStatus}: ${reason || ''}`);
      return update(business, id, { status: endStatus, error, parts });
    }
    const file = `${id}.mp4`;
    const out = path.join(dirFor(business), file);
    try {
      if (done.length === 1) fs.copyFileSync(path.join(dir, done[0].file), out);
      else await videoTools.join(done.map((p) => path.join(dir, p.file)), out);
    } catch (err) {
      log(`[video] ${business || 'marketing-os'} ${id} join failed: ${err.message}`);
      return update(business, id, { status: 'failed', error: `The parts were made but could not be joined (${err.message}). They are kept in ${path.basename(dir)}.`, parts });
    }
    fs.rmSync(dir, { recursive: true, force: true });
    const short = done.length < item.parts.length;
    const secs = done.reduce((t, p) => t + p.secs, 0);
    const error = short ? `Stopped after part ${done.length} of ${item.parts.length} (${reason || 'stopped'}). You have the first ${lengthLabel(secs)}; only the finished parts were charged.` : undefined;
    log(`[video] ${business || 'marketing-os'} ${id} done, ${done.length}/${item.parts.length} parts, ${fs.statSync(out).size} bytes`);
    return update(business, id, { status: 'done', file, doneAt: now(), parts, madeSeconds: secs, error });
  }

  // One status check of the current part. When a part is done it is saved,
  // and the next part starts from its last frame; after the last, all parts
  // are joined.
  async function pollOnce(business, id) {
    let item = getItem(business, id);
    if (!item || item.kind !== 'video' || !['queued', 'in_progress'].includes(item.status)) return item;
    const n = item.current || 0;
    const part = item.parts[n];
    const label = item.parts.length > 1 ? `part ${n + 1} of ${item.parts.length}` : 'video';
    if (now() - (part.startedAt || item.createdAt) > cfg.videoTimeoutMin * 60000) {
      return finish(business, id, 'failed', `${label} still not ready after ${cfg.videoTimeoutMin} minutes; check the Higgsfield console (request ${part.requestId})`);
    }
    const res = await fetchFn(part.statusUrl, { headers: hfHeaders() });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return item; // try again next time
    const setPart = (fields, extra = {}) => {
      const parts = item.parts.map((p, i) => (i === n ? { ...p, ...fields } : p));
      return update(business, id, { parts, ...extra });
    };

    if (data.status === 'completed') {
      const url = data.video && data.video.url;
      if (!url || (!/^https:\/\//.test(url) && !url.startsWith(hfBase))) return finish(business, id, 'failed', `Higgsfield finished ${label} but sent no video link.`);
      const vid = await fetchFn(url);
      const buf = Buffer.from(await vid.arrayBuffer());
      if (!vid.ok || !isMp4(buf)) return finish(business, id, 'failed', `${label} could not be downloaded.`);
      const dir = partsDir(business, id);
      fs.mkdirSync(dir, { recursive: true });
      const file = `part${String(n + 1).padStart(2, '0')}.mp4`;
      fs.writeFileSync(path.join(dir, file), buf);
      // Our copy is saved, so remove it from Higgsfield now instead of in 7 days.
      fetchFn(`${hfBase}/requests/${encodeURIComponent(part.requestId)}`, { method: 'DELETE', headers: hfHeaders() }).catch(() => {});
      item = setPart({ status: 'done', file });
      log(`[video] ${business || 'marketing-os'} ${id} ${label} done, ${buf.length} bytes`);
      if (n + 1 >= item.parts.length) return finish(business, id, 'done');

      // Next part, from the last frame of this one.
      let next;
      try {
        const frame = await videoTools.lastFrame(path.join(dir, file));
        next = await submitPart(item.model, frame, 'image/jpeg', item.prompt + CONTINUE, item.parts[n + 1].secs, { aspect: item.aspect, sound: item.sound });
      } catch (err) {
        return finish(business, id, 'failed', `part ${n + 2} could not start: ${err.message}`);
      }
      const parts = item.parts.map((p, i) => (i === n + 1 ? { ...p, ...next } : p));
      log(`[video] ${business || 'marketing-os'} ${id} submitted part ${n + 2}/${item.parts.length} request=${next.requestId}`);
      return update(business, id, { parts, current: n + 1, status: 'in_progress' });
    }
    if (['failed', 'nsfw', 'canceled'].includes(data.status)) {
      setPart({ status: data.status });
      if (data.status === 'canceled') return finish(business, id, 'canceled', 'canceled');
      const reason = data.status === 'nsfw' ? NSFW_MSG : `Higgsfield could not make ${label}${data.error ? `: ${String(data.error).slice(0, 200)}` : ''}.`;
      return finish(business, id, 'failed', reason);
    }
    if (data.status && data.status !== part.status) {
      return setPart({ status: data.status }, { status: n > 0 ? 'in_progress' : data.status });
    }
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

  // Cancel works while the current part is still waiting at Higgsfield.
  // Parts already made are kept and joined.
  async function cancelVideo(business, id) {
    const item = getItem(business, id);
    if (!item || item.kind !== 'video' || !Array.isArray(item.parts)) return { error: 'Not found.' };
    const part = item.parts[item.current || 0];
    if (!['queued', 'in_progress'].includes(item.status) || part.status !== 'queued') {
      return { error: part.status === 'in_progress' ? 'Higgsfield has already started this part, so it can no longer be canceled. Try again when the next part is waiting.' : 'This video is not waiting.' };
    }
    const res = await fetchFn(part.cancelUrl, { method: 'POST', headers: hfHeaders() });
    if (res.status === 202 || res.ok) {
      const parts = item.parts.map((p, i) => (i === (item.current || 0) ? { ...p, status: 'canceled' } : p));
      update(business, id, { parts });
      log(`[video] ${business || 'marketing-os'} ${id} canceled by owner`);
      return { item: view(await finish(business, id, 'canceled', 'canceled by you')) };
    }
    return { error: 'Higgsfield has already started this part, so it can no longer be canceled.' };
  }

  /* ---------- Shot plans: the owner's own clips and joining ---------- */

  // A clip the owner filmed for one shot (MP4 or MOV from a phone). Kept as
  // the shot it is for: 1080x1920, SHOT_SECS seconds (the start of the
  // clip), its own sound. It is the owner's real footage, so it needs no check.
  // whole: the owner's own video for a post (Change the video → Upload my
  // own, 21 Dec 2026), kept at its own length up to WHOLE_MAX_SECS, not cut
  // to one shot.
  async function addClip(business, { name, base64, shot, postId, draft, whole = false } = {}) {
    if (typeof base64 !== 'string' || !base64) return { error: 'Choose a video clip first.' };
    if (shot !== undefined && shot !== '' && !SHOTS[shot]) return { error: 'Unknown shot.' };
    const buf = Buffer.from(base64, 'base64');
    if (buf.length > MAX_CLIP_BYTES) return { error: `That clip is over ${MAX_CLIP_BYTES / 1024 / 1024} MB. Film a shorter one (5 seconds is enough), or send it at a smaller size.` };
    if (!isMp4(buf)) return { error: 'Use an MP4 or MOV video from your phone.' };
    const id = newId();
    const dir = dirFor(business);
    fs.mkdirSync(dir, { recursive: true });
    const raw = path.join(dir, `${id}.upload`);
    const file = `${id}.mp4`;
    fs.writeFileSync(raw, buf);
    step('Getting your clip ready');
    let secs = SHOT_SECS;
    try {
      if (whole && videoTools.seconds) secs = Math.min(WHOLE_MAX_SECS, Math.max(1, Math.round(await videoTools.seconds(raw)) || SHOT_SECS));
      await videoTools.shot(raw, path.join(dir, file), { secs });
    } catch (err) {
      fs.rmSync(path.join(dir, file), { force: true });
      log(`[clip] ${business || 'marketing-os'} ${id} could not be read: ${err.message}`);
      return { error: `That clip could not be read (${err.message}). Try another, or export it from your phone as MP4.` };
    } finally {
      fs.rmSync(raw, { force: true });
    }
    const item = {
      id, kind: 'video', source: 'upload', file, title: clean(name, 80) || (whole ? 'My video' : `${SHOTS[shot] || 'My'} clip`), seconds: secs, aspect: '9:16',
      status: 'done', check: 'real', createdAt: now(), ...(shot ? { shot } : {}), ...origin({ draft, postId }),
    };
    const idx = readIndex(business);
    idx.items.push(item);
    writeIndex(business, idx);
    log(`[clip] ${business || 'marketing-os'} ${id} ${buf.length} bytes shot=${shot || '-'}`);
    return { item: view(item) };
  }

  // Joins the shots of a plan into one video: each shot brought to the same
  // size and length with its words burned in, then put end to end. An AI
  // shot must be checked first; the joined video starts as "needs check"
  // too, like every AI video. variantOf/changed: a test version of another
  // joined video that differs in one shot only (a hook test).
  async function joinShots(business, { shots, title, postId, draft, variantOf, changed } = {}) {
    if (!Array.isArray(shots) || shots.length < 2 || shots.length > 4) return { error: 'A video needs 2 to 4 shots.' };
    const parts = [];
    for (const [n, s] of shots.entries()) {
      const item = getItem(business, s && s.mediaId);
      const at = `Shot ${n + 1}`;
      if (!item || item.kind !== 'video' || item.source === 'joined') return { error: `${at}: pick a clip for it first.` };
      if (item.status !== 'done' || !item.file) return { error: `${at} is not ready yet.` };
      if (item.check !== 'real' && item.check !== 'ok') return { error: `${at}: check that AI clip first: tick "The product looks the same as my real one".` };
      const sub = cleanLine(s.subtitle);
      if (sub.length > MAX_SUBTITLE) return { error: `${at}: keep the words under ${MAX_SUBTITLE} letters.` };
      parts.push({ item, subtitle: sub, shot: SHOTS[s.shot] ? s.shot : item.shot || '' });
    }
    const base = variantOf ? getItem(business, variantOf) : null;
    if (variantOf && (!base || base.source !== 'joined')) return { error: 'The video this is a test of is gone.' };
    if (changed !== undefined && changed !== '' && !SHOTS[changed]) return { error: 'Unknown shot.' };

    const id = newId();
    const dir = dirFor(business);
    const work = path.join(dir, `${id}-parts`);
    fs.mkdirSync(work, { recursive: true });
    const file = `${id}.mp4`;
    try {
      const ready = [];
      for (const [n, p] of parts.entries()) {
        step(`Getting shot ${n + 1} of ${parts.length} ready`);
        const out = path.join(work, `shot${n + 1}.mp4`);
        await videoTools.shot(path.join(dir, p.item.file), out, { secs: SHOT_SECS, subtitle: p.subtitle });
        ready.push(out);
      }
      step('Joining the shots');
      await videoTools.join(ready, path.join(dir, file));
    } catch (err) {
      fs.rmSync(path.join(dir, file), { force: true });
      log(`[join] ${business || 'marketing-os'} ${id} failed: ${err.message}`);
      return { error: `The shots could not be joined (${err.message}). Nothing was charged; try again.` };
    } finally {
      fs.rmSync(work, { recursive: true, force: true });
    }
    // The real photo to compare with: the first AI shot's.
    const ai = parts.find((p) => p.item.source !== 'upload');
    const item = {
      id, kind: 'video', source: 'joined', file, status: 'done', aspect: '9:16', seconds: SHOT_SECS * parts.length,
      title: clean(title, 80) || `${parts.length * SHOT_SECS}-second video`,
      shots: parts.map((p) => ({ mediaId: p.item.id, subtitle: p.subtitle, shot: p.shot, ai: p.item.source !== 'upload' })),
      ...(ai ? { parentId: ai.item.parentId, rootId: ai.item.rootId } : {}),
      ...(base ? { variantOf: base.id, changed: changed || '' } : {}),
      check: 'ok', createdAt: now(), ...origin({ draft, postId }),
    };
    const idx = readIndex(business);
    idx.items.push(item);
    writeIndex(business, idx);
    log(`[join] ${business || 'marketing-os'} ${id} ${parts.length} shots${base ? ` variant of ${base.id} (${changed || '-'} changed)` : ''}`);
    return { item: view(item) };
  }

  /* ---------- One idea, one video (12 Dec 2026) ---------- */
  // The owner types one idea; the rest happens here, as in Pixelle-Video
  // (Apache-2.0), MoneyPrinterTurbo (MIT) and the TikTok Shop video agent
  // (MartinW-CS/tiktok-aigc-video-agent): the words are written behind the
  // scenes, a text-to-speech voice says them exactly (the video model's own
  // voice got them wrong, the video test run), the subtitles are burned in by ffmpeg,
  // and the three 5-second shots (Hook, Show, Ask) are joined. A shot is a
  // moving photo (free, the real product as it is) or an AI clip (Kling).
  const ROLES = ['hook', 'show', 'ask'];
  const MAKE_MODES = { photos: [], opening: ['hook'], all: ROLES }; // which shots are AI clips
  const STILL_MOVES = { hook: 'push', show: 'rise', ask: 'pull' };
  const CLIP_MOVES = { hook: 'push', show: 'orbit', ask: 'ambient' };
  const shotsDir = (business, id) => path.join(dirFor(business), `${id}-shots`);
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const plainWords = (t) => String(t || '').toLowerCase().replace(/[’']/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

  // Gemini's speech comes as 16-bit PCM (24 kHz, one channel) or as a WAV.
  function wavOf(buf, mime = '') {
    if (buf.slice(0, 4).toString() === 'RIFF') return buf;
    const rate = Number((/rate=(\d+)/.exec(mime) || [])[1]) || 24000;
    const h = Buffer.alloc(44);
    h.write('RIFF', 0); h.writeUInt32LE(36 + buf.length, 4); h.write('WAVE', 8); h.write('fmt ', 12);
    h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(rate, 24);
    h.writeUInt32LE(rate * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(buf.length, 40);
    return Buffer.concat([h, buf]);
  }

  async function gemini(model, body) {
    const res = await fetchFn(`${geminiBase}/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: 'POST', headers: { 'x-goog-api-key': geminiKey(), 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(res.status === 429 ? 'Gemini is busy or the quota is used up. Wait a minute and try again.' : `Gemini said: ${(data.error && data.error.message) || `HTTP ${res.status}`}`);
    return (((data.candidates || [])[0] || {}).content || {}).parts || [];
  }

  // What a voice line really says, written down by another model.
  async function listen(wav) {
    const parts = await gemini(cfg.visionModel, { contents: [{ parts: [{ inlineData: { mimeType: 'audio/wav', data: wav.toString('base64') } }, { text: 'Write exactly the words spoken, nothing else.' }] }] });
    return parts.map((x) => x.text || '').join(' ').trim();
  }

  // The voice for one line. Only the words go to the speech model: any
  // instruction sent with them is read out too (tried on 12 Dec 2026). The
  // line is listened to and made again once if the words differ.
  async function speak(line, out) {
    let heard = '';
    for (let tries = 1; tries <= 2; tries += 1) {
      const parts = await gemini(cfg.voiceModel, {
        contents: [{ parts: [{ text: line }] }],
        generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: cfg.voice } } } },
      });
      const audio = (parts.find((x) => x.inlineData) || {}).inlineData;
      if (!audio || !audio.data) throw new Error('the voice came back empty');
      const wav = wavOf(Buffer.from(audio.data, 'base64'), audio.mimeType);
      fs.writeFileSync(out, wav);
      heard = await listen(wav).catch(() => '');
      if (!heard) return { ok: null, heard: '' };
      if (plainWords(heard) === plainWords(line)) return { ok: true, heard, tries };
    }
    return { ok: false, heard };
  }

  // The three lines, each at most MAX_SPOKEN_WORDS words; null if any is bad.
  function checkLines(lines) {
    if (!lines || typeof lines !== 'object') return null;
    const out = {};
    for (const r of ROLES) {
      const c = checkSpeech(lines[r]);
      if (c.error || !c.line) return null;
      out[r] = c.line;
    }
    return out;
  }

  // Photos for the three shots: the one picked first, then checked AI photos
  // of the same product that carry the real product, then the owner's own
  // photo. An AI photo whose product the image model drew is left out (its
  // small print is the model's, the video test run). Fewer than three: used in turn.
  // With natural pictures (the owner's keepRealProduct false), a checked AI photo is used too.
  const realEnough = (i) => i.source === 'upload' || i.realProduct === true || cfg.keepRealProduct === false;
  function pickPhotos(business, src) {
    const root = src.rootId || src.id;
    const others = readIndex(business).items
      .filter((i) => i.kind === 'photo' && i.file && i.source !== 'canva' && i.id !== src.id && i.preset !== 'banner'
        && (i.check === 'real' || i.check === 'ok') && (i.id === root || i.rootId === root) && realEnough(i))
      .sort((a, b) => (Number(a.source === 'upload') - Number(b.source === 'upload')) || b.createdAt - a.createdAt);
    const list = [src, ...others];
    return ROLES.map((r, k) => list[k % list.length]);
  }

  // One AI shot: the photo cut to 9:16, one Kling clip of SHOT_SECS seconds
  // with its own background sound (no talking), saved as `raw`.
  async function aiShot(business, pic, role, raw, { idea, move }) {
    const dir = dirFor(business);
    const tall = `${raw}.jpg`;
    await videoTools.portrait(path.join(dir, pic.file), tall);
    const buf = fs.readFileSync(tall);
    fs.rmSync(tall, { force: true });
    const m = VIDEO_MODELS[cfg.videoModel];
    const sound = Boolean(m.alwaysSound || m.sound);
    const prompt = move ? buildWrittenVideoPrompt(CLIP_MOVES[role], move, sound, idea, '') : buildVideoPrompt(CLIP_MOVES[role], idea, sound, '');
    addUsage('videos', 1);
    addUsage('videoSeconds', SHOT_SECS);
    let part;
    try {
      part = await submitPart(cfg.videoModel, buf, 'image/jpeg', prompt, SHOT_SECS, { aspect: m.aspects ? '9:16' : undefined, sound });
    } catch (err) {
      addUsage('videos', -1);
      addUsage('videoSeconds', -SHOT_SECS);
      throw err;
    }
    log(`[make-video] ${business || 'marketing-os'} ${role} clip submitted request=${part.requestId} from ${pic.id}`);
    const until = now() + cfg.videoTimeoutMin * 60000;
    for (;;) {
      await wait(pollMs);
      if (now() > until) throw new Error(`the AI ${SHOTS[role]} shot was not ready after ${cfg.videoTimeoutMin} minutes (request ${part.requestId})`);
      const res = await fetchFn(part.statusUrl, { headers: hfHeaders() }).catch(() => null);
      const data = res && res.ok ? await res.json().catch(() => ({})) : {};
      if (data.status === 'completed') {
        const url = data.video && data.video.url;
        if (!url || (!/^https:\/\//.test(url) && !url.startsWith(hfBase))) throw new Error('Higgsfield finished but sent no video link');
        const vid = await fetchFn(url);
        const clip = Buffer.from(await vid.arrayBuffer());
        if (!vid.ok || !isMp4(clip)) throw new Error('the AI shot could not be downloaded');
        fs.writeFileSync(raw, clip);
        fetchFn(`${hfBase}/requests/${encodeURIComponent(part.requestId)}`, { method: 'DELETE', headers: hfHeaders() }).catch(() => {});
        return { photoId: pic.id, ai: true, model: cfg.videoModel, prompt, requestId: part.requestId };
      }
      if (['failed', 'nsfw', 'canceled'].includes(data.status)) {
        addUsage('videos', -1);
        addUsage('videoSeconds', -SHOT_SECS);
        throw new Error(data.status === 'nsfw' ? NSFW_MSG : `Higgsfield could not make the ${SHOTS[role]} shot. You were not charged for it.`);
      }
    }
  }

  // What a video will cost: only its AI shots are paid for.
  function makePlan(business, body = {}) {
    const base = body.from ? getItem(business, body.from) : null;
    if (body.from && (!base || base.source !== 'made')) return { error: 'The video this is from is gone.' };
    const mode = MAKE_MODES[body.motion] ? body.motion : (base ? base.motion : 'opening');
    const change = base ? (body.change === 'hook' ? 'hook' : 'words') : '';
    const fresh = base ? (change === 'hook' ? ['hook'] : []) : ROLES;
    const ai = fresh.filter((r) => MAKE_MODES[mode].includes(r));
    const m = VIDEO_MODELS[cfg.videoModel];
    const usd = ai.length && m && m.rateUsd ? Math.round(ai.length * m.rateUsd * SHOT_SECS * 100) / 100 : 0;
    return { base, mode, change, fresh, ai, usd, model: m ? m.label : cfg.videoModel };
  }
  function estimateMake(business, body = {}) {
    const p = makePlan(business, body);
    if (p.error) return p;
    return { aiShots: p.ai.length, usd: p.usd, model: p.model, seconds: SHOT_SECS * ROLES.length };
  }

  async function makeVideo(business, body = {}) {
    const p = makePlan(business, body);
    if (p.error) return p;
    const { base, mode, change, fresh, ai } = p;
    if (!geminiKey()) return { error: 'Gemini is not set up (it records the voice): add its key in Settings → Apps and team → AI keys.' };
    if (ai.length && !hfKey()) return { error: 'Higgsfield is not set up for AI shots: add HF_CREDENTIALS to .env.local and restart, or choose Moving photos.' };
    const s = usableSource(business, base ? base.parentId : body.sourceId);
    if (s.error) return s;
    const u = usage();
    if (ai.length && u.videos + ai.length > cfg.dailyVideos) return { error: `Today's limit of ${cfg.dailyVideos} AI clips is reached. It resets tomorrow, or choose Moving photos.` };
    if (ai.length && (u.videoSeconds || 0) + ai.length * SHOT_SECS > cfg.dailyVideoSeconds) return { error: `This would go over today's limit of ${cfg.dailyVideoSeconds} seconds of AI video. It resets tomorrow, or choose Moving photos.` };
    const idea = clean(base ? base.idea : body.idea, 300);
    const postId = String(body.postId || (base && base.postId) || '');

    // The words: the owner's own, or written behind the scenes.
    let lines = null;
    let hookMove = '';
    if (body.lines) {
      lines = checkLines({ ...(base ? base.lines : {}), ...body.lines });
      if (!lines) return { error: `Each shot needs its words, at most ${MAX_SPOKEN_WORDS} words each.` };
    } else if (change === 'words') {
      return { error: 'Change the words first.' };
    } else {
      step('Writing the words');
      const avoid = base ? [base.lines.hook, ...(base.tried || [])] : [];
      // A reply with a line over the limit is asked for once more.
      let plan = null;
      let checked = null;
      for (let tries = 0; tries < 2 && !checked; tries += 1) {
        [plan] = await write(business, s, { kind: 'videoplan', idea, title: s.src.title, postId, avoid });
        checked = plan && checkLines(plan);
      }
      if (!checked) return { error: 'The words could not be written this time. Nothing was paid for. Try again, or type your own three lines.' };
      lines = change === 'hook' ? { ...base.lines, hook: checked.hook } : checked;
      hookMove = clean(plan.hookMove, 450);
    }

    const pics = pickPhotos(business, s.src);
    const id = newId();
    const dir = dirFor(business);
    const work = shotsDir(business, id);
    fs.mkdirSync(work, { recursive: true });
    let made;
    const voice = {};
    try {
      for (const r of ROLES.filter((x) => !fresh.includes(x))) fs.copyFileSync(path.join(shotsDir(business, base.id), `${r}.mp4`), path.join(work, `${r}.mp4`));
      step(ai.length ? `Making the AI ${ai.length === 1 ? 'opening' : 'shots'} (about 4 minutes)` : 'Making the shots');
      // Every shot is let finish before an error is reported, so no file is
      // still being written when the half-made video is cleared away.
      const settled = await Promise.allSettled(fresh.map(async (r) => {
        const pic = pics[ROLES.indexOf(r)];
        const raw = path.join(work, `${r}.mp4`);
        if (ai.includes(r)) return { role: r, ...(await aiShot(business, pic, r, raw, { idea, move: r === 'hook' ? hookMove : '' })) };
        await videoTools.still(path.join(dir, pic.file), raw, { secs: SHOT_SECS, move: STILL_MOVES[r] });
        return { role: r, photoId: pic.id, ai: false };
      }));
      const failed = settled.find((x) => x.status === 'rejected');
      if (failed) throw failed.reason;
      made = settled.map((x) => x.value);
      step('Recording the voice');
      for (const r of ROLES) {
        // A line that did not change keeps the voice it already had.
        const old = base && base.lines[r] === lines[r] && (base.voice || []).find((x) => x.role === r);
        const oldWav = base && path.join(shotsDir(business, base.id), `${r}.wav`);
        if (old && old.ok !== false && fs.existsSync(oldWav)) { fs.copyFileSync(oldWav, path.join(work, `${r}.wav`)); voice[r] = { ok: old.ok, heard: old.heard }; } else voice[r] = await speak(lines[r], path.join(work, `${r}.wav`));
      }
      step('Putting the video together');
      const ready = [];
      for (const r of ROLES) {
        const out = path.join(work, `${r}-final.mp4`);
        await videoTools.shot(path.join(work, `${r}.mp4`), out, { secs: SHOT_SECS, subtitle: lines[r], voice: path.join(work, `${r}.wav`) });
        ready.push(out);
      }
      await videoTools.join(ready, path.join(dir, `${id}.mp4`));
      for (const f of ready) fs.rmSync(f, { force: true });
    } catch (err) {
      // OneDrive can hold a new file for a moment: try a few times, and never
      // let the clean-up hide the real reason.
      try { fs.rmSync(work, { recursive: true, force: true, maxRetries: 5, retryDelay: 400 }); } catch (e) { log(`[make-video] ${id} could not clear ${path.basename(work)}: ${e.message}`); }
      try { fs.rmSync(path.join(dir, `${id}.mp4`), { force: true, maxRetries: 5, retryDelay: 400 }); } catch (e) { /* cleared on the next delete */ }
      log(`[make-video] ${business || 'marketing-os'} ${id} failed: ${err.message}`);
      return { error: `The video could not be made: ${err.message}` };
    }
    const shots = ROLES.map((r) => {
      const fresh1 = made.find((m) => m.role === r);
      const old = base && base.shots.find((x) => x.role === r);
      const { role, ...rest } = fresh1 || old || { role: r };
      return { role: r, ...rest };
    });
    const item = {
      id, kind: 'video', source: 'made', file: `${id}.mp4`, status: 'done', aspect: '9:16', seconds: SHOT_SECS * ROLES.length,
      title: clean(idea, 80) || lines.hook, idea, lines, motion: mode, shots,
      voice: ROLES.map((r) => ({ role: r, ok: voice[r].ok, heard: voice[r].heard })),
      parentId: s.src.id, rootId: s.src.rootId || s.src.id,
      ...(base ? { variantOf: base.id, changed: change } : {}),
      ...(base && change === 'hook' ? { tried: [...(base.tried || []), base.lines.hook] } : {}),
      check: 'ok', createdAt: now(), ...origin({ draft: body.draft || (base && base.draft), postId }),
    };
    const idx = readIndex(business);
    idx.items.push(item);
    writeIndex(business, idx);
    log(`[make-video] ${business || 'marketing-os'} ${id} ${mode} ai=${ai.join(',') || '-'}${base ? ` from ${base.id} (${change})` : ''} voice=${item.voice.map((v) => v.ok).join(',')}`);
    return { item: view(item) };
  }

  /* ---------- Ad film pictures and clips (ad-film.js, 15 Dec 2026) ---------- */
  // One picture for an Ad film: a keyframe, a scene, a mood, a pose, a person
  // or Your model's sheet. Pictures sent to Gemini, in this order:
  // - base: a picture to change (a new light on a chosen scene),
  // - the product: placed alone on an empty picture (exact) or the owner's
  //   photo (ai, when a hand holds it), never redrawn from words,
  // - refs: pictures to follow (Your model's sheet, the chosen place).
  // A picture with the product starts as "needs check" and gets the real
  // product put back over the drawn one; one with no product needs no check.
  const PERSON_RULES = 'Any person is a believable adult, natural and respectful, dressed modestly for Malaysia, with a calm, natural expression; no celebrity or real person. No words, letters, logos or watermarks anywhere.';
  async function drawPicture(business, { prompt, aspect = '9:16', productId = '', productMode = 'exact', base = '', refs = [], title = '', meta = {}, look = null, after = '', sketch = '', saveTo = '', pasteBack = true } = {}) {
    if (!geminiKey()) return { error: 'Gemini is not set up: add its key in Settings → Apps and team → AI keys.' };
    if (!CANVAS[aspect]) return { error: 'Pick a size.' };
    const u = usage();
    if (u.images + 1 > cfg.dailyImages) return { error: `Today's limit of ${cfg.dailyImages} AI photos is reached (${u.images} made). It resets tomorrow, or change media.dailyImages in settings.json.` };
    const parts = [];
    const notes = [];
    let n = 0;
    const baseItem = base ? getItem(business, base) : null;
    if (base && (!baseItem || !baseItem.file)) return { error: 'The picture to change is gone.' };
    if (baseItem) {
      const buf = fs.readFileSync(path.join(dirFor(business), baseItem.file));
      parts.push({ inlineData: { mimeType: (sniffImage(buf) || {}).mime || 'image/jpeg', data: buf.toString('base64') } });
      n += 1; notes.push(after
        ? `Picture ${n} is the first moment of one film shot. Draw the last moment of the same shot, about 3 seconds later, when this has just happened: ${clean(after, 400)} Keep the same place, person, face, clothes, light, colours, camera height and lens. Only what the action changed is different, and that difference must be easy to see.`
        : `Picture ${n} is the scene to change: keep its place, objects, people and framing exactly the same.`);
      const real = after && baseItem.rootId ? getItem(business, baseItem.rootId) : null;
      if (real && real.file) {
        const rb = fs.readFileSync(path.join(dirFor(business), real.file));
        parts.push({ inlineData: { mimeType: (sniffImage(rb) || {}).mime || 'image/jpeg', data: rb.toString('base64') } });
        n += 1; notes.push(`Picture ${n} is the real product: wherever it ends up in the new picture, it keeps this exact shape, colours, label and printed text, with the front label in view.`);
      }
    }
    let s = null;
    let placed = null;
    if (productId && !baseItem) {
      s = usableSource(business, productId);
      if (s.error) return s;
      let sendBuf = s.buf; let sendMime = s.type.mime;
      if (keepReal && productMode === 'exact' && cutTools.place) {
        const real = realOf(business, s.src);
        if (!cutReady(business, getItem(business, real && real.id))) step('Cutting your product out of your photo (the first time takes a few minutes)');
        const cut = await ensureCutout(business, real);
        if (cut) {
          const [W, H] = CANVAS[aspect];
          const placedFile = path.join(dirFor(business), `${real.id}-placed-${aspect.replace(':', 'x')}${look ? `-${look.size}-${look.side}` : ''}.jpg`);
          try {
            const r = await cutTools.place({ cutoutFile: path.join(dirFor(business), cut.file), cutBox: cut.box, W, H, outFile: placedFile, look });
            placed = r.box; sendBuf = fs.readFileSync(placedFile); sendMime = 'image/jpeg';
          } catch (err) { log(`[film-picture] could not place the product, the AI poses it: ${err.message}`); }
        }
      }
      parts.push({ inlineData: { mimeType: sendMime, data: sendBuf.toString('base64') } });
      n += 1;
      notes.push(placed ? `Picture ${n}: ${KEEP_PLACED}` : `Picture ${n} is the real product. ${KEEP_PRODUCT.replace('No people unless the setting asks for them, and never show a face clearly.', 'A person may hold or use it as the scene says, without covering the front label.')}`);
    }
    for (const id of refs.filter(Boolean).slice(0, 2)) {
      const r = getItem(business, id);
      if (!r || !r.file) continue;
      const buf = fs.readFileSync(path.join(dirFor(business), r.file));
      parts.push({ inlineData: { mimeType: (sniffImage(buf) || {}).mime || 'image/jpeg', data: buf.toString('base64') } });
      n += 1;
      notes.push(r.role === 'model' ? `Picture ${n} is the person to show: the same face, hair and build in every picture.` : `Picture ${n} shows the place and light to match.`);
    }
    if (sketch && fs.existsSync(sketch)) {
      parts.push({ inlineData: { mimeType: 'image/jpeg', data: fs.readFileSync(sketch).toString('base64') } });
      n += 1;
      notes.push(`Picture ${n} is a small rough sketch of this same shot. Follow its person, face, clothes, place, light and colours, and draw it new, sharp and photo-real as one full picture.${placed ? ' Where the product stands comes from the product picture, not from the sketch.' : ''}`);
    }
    const text = [clean(prompt, 2400), ...notes, PERSON_RULES].join(' ');
    addUsage('images', 1);
    let r;
    try {
      const res = await fetchFn(`${geminiBase}/v1beta/models/${encodeURIComponent(cfg.imageModel)}:generateContent`, {
        method: 'POST', headers: { 'x-goog-api-key': geminiKey(), 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text }, ...parts] }], generationConfig: { responseModalities: ['TEXT', 'IMAGE'], imageConfig: imageConfig(aspect) } }),
      });
      const data = await res.json().catch(() => ({}));
      r = res.ok ? readGeminiImage(data) : { error: res.status === 429 ? 'Gemini is busy or the quota is used up. Wait a minute and try again.' : `Gemini said: ${(data.error && data.error.message) || `HTTP ${res.status}`}` };
    } catch (err) { r = { error: `Couldn't reach Gemini: ${err.message}` }; }
    if (r.error) { addUsage('images', -1); log(`[film-picture] ${business || 'marketing-os'} failed: ${r.reason || ''} ${r.error}`); return { error: r.error }; }
    const buf = Buffer.from(r.base64, 'base64');
    const type = sniffImage(buf);
    if (!type) { addUsage('images', -1); return { error: 'Gemini sent back a file that is not a picture.' }; }
    // A plan sheet is only a guide: it is not one of the owner's pictures.
    if (saveTo) { fs.mkdirSync(path.dirname(saveTo), { recursive: true }); fs.writeFileSync(saveTo, buf); return { file: saveTo }; }
    const { id, file } = saveFile(business, type.ext, buf);
    const product = Boolean(s || (baseItem && baseItem.rootId));
    const rootFrom = s ? s.src : baseItem && baseItem.rootId ? getItem(business, baseItem.rootId) : null;
    const item = {
      id, kind: 'photo', source: 'gemini', file, title: clean(title, 80) || 'Ad film picture', aspect, model: cfg.imageModel, prompt: text,
      ...(rootFrom ? { parentId: rootFrom.id, rootId: rootFrom.rootId || rootFrom.id } : {}),
      pose: placed ? 'exact' : 'ai', check: product ? 'pending' : 'ok', ...(product ? {} : { noProduct: true, checkedAt: now() }),
      createdAt: now(), ...meta,
    };
    const idx = readIndex(business);
    idx.items.push(item);
    writeIndex(business, idx);
    log(`[film-picture] ${business || 'marketing-os'} ${id} ${product ? `product ${placed ? 'exact' : 'ai'}` : 'no product'}${base ? ` ${after ? 'end of' : 'from'} ${base}` : ''}`);
    if (!rootFrom) return { item: view(item) };
    // Natural (Ad film, 20 Dec 2026, the owner's choice): the AI draws the
    // product itself, in the scene's own light, from the real photo; nothing
    // is pasted over it, so the label must be checked closely.
    if (!keepReal || !pasteBack) return { item: view(update(business, id, { realProduct: false, realNote: NATURAL_NOTE }) || item) };
    const fields = await putRealBack(business, rootFrom, item, placed || (baseItem && baseItem.realProduct ? baseItem.productBox : null))
      .catch((err) => ({ realProduct: false, realNote: `Your real product could not be put in (${err.message}). This is the AI's copy of it.` }));
    return { item: view(update(business, id, fields) || item) };
  }

  // One clip for an Ad film shot: from its checked first picture to its
  // checked last one (endId), so the action really happens. Saved as `out`.
  async function filmClip(business, { frameId, endId = '', prompt, secs = 3, out, engine = cfg.filmEngine } = {}) {
    const omni = engine === 'omni';
    if (omni ? !geminiKey() : !hfKey()) throw new Error(omni ? 'Gemini is not set up: add its key in Settings → Apps and team → AI keys.' : 'Higgsfield is not set up: add HF_CREDENTIALS to .env.local and restart.');
    const pics = [frameId, endId].filter(Boolean).map((id) => {
      const p = getItem(business, id);
      if (!p || !p.file) throw new Error('A picture for this shot is missing.');
      if (p.check !== 'ok' && p.check !== 'real') throw new Error('Tick "The product looks the same as my real one" on every picture first.');
      const buf = fs.readFileSync(path.join(dirFor(business), p.file));
      return { p, buf, mime: (sniffImage(buf) || {}).mime || 'image/jpeg' };
    });
    const u = usage();
    if (u.videos + 1 > cfg.dailyVideos) throw new Error(`Today's limit of ${cfg.dailyVideos} AI clips is reached. It resets tomorrow, or change media.dailyVideos in settings.json.`);
    if ((u.videoSeconds || 0) + secs > cfg.dailyVideoSeconds) throw new Error(`This would go over today's limit of ${cfg.dailyVideoSeconds} seconds of AI video. It resets tomorrow.`);
    const full = ['One continuous shot, no cuts.', clean(prompt, 600), pics.every((x) => x.p.noProduct) ? KEEP_NO_PRODUCT_VIDEO : KEEP_PRODUCT_VIDEO_PERSON, VIDEO_SOUND].filter(Boolean).join(' ');
    addUsage('videos', 1);
    addUsage('videoSeconds', secs);
    if (omni) {
      try {
        const clip = await omniClip(pics, full, Math.max(3, secs));
        fs.writeFileSync(out, clip);
        log(`[film-clip] ${business || 'marketing-os'} omni ${frameId}${endId ? ` to ${endId}` : ''} ${clip.length} bytes`);
        return { model: FILM_ENGINES.omni.model, prompt: full };
      } catch (err) { addUsage('videos', -1); addUsage('videoSeconds', -secs); throw err; }
    }
    const m = VIDEO_MODELS[cfg.videoModel];
    const sound = Boolean(m.alwaysSound || m.sound);
    let part;
    try {
      const endUrl = pics[1] ? await uploadToHiggsfield(pics[1].buf, pics[1].mime) : '';
      part = await submitPart(cfg.videoModel, pics[0].buf, pics[0].mime, full, Math.max(3, secs), { aspect: m.aspects ? '9:16' : undefined, sound, endUrl });
    } catch (err) { addUsage('videos', -1); addUsage('videoSeconds', -secs); throw err; }
    log(`[film-clip] ${business || 'marketing-os'} submitted request=${part.requestId} from ${frameId}`);
    const until = now() + cfg.videoTimeoutMin * 60000;
    for (;;) {
      await wait(pollMs);
      if (now() > until) throw new Error(`a clip was not ready after ${cfg.videoTimeoutMin} minutes (request ${part.requestId})`);
      const res = await fetchFn(part.statusUrl, { headers: hfHeaders() }).catch(() => null);
      const data = res && res.ok ? await res.json().catch(() => ({})) : {};
      if (data.status === 'completed') {
        const url = data.video && data.video.url;
        if (!url || (!/^https:\/\//.test(url) && !url.startsWith(hfBase))) throw new Error('Higgsfield finished but sent no video link');
        const vid = await fetchFn(url);
        const clip = Buffer.from(await vid.arrayBuffer());
        if (!vid.ok || !isMp4(clip)) throw new Error('a clip could not be downloaded');
        fs.writeFileSync(out, clip);
        fetchFn(`${hfBase}/requests/${encodeURIComponent(part.requestId)}`, { method: 'DELETE', headers: hfHeaders() }).catch(() => {});
        return { requestId: part.requestId, model: cfg.videoModel, prompt: full };
      }
      if (['failed', 'nsfw', 'canceled'].includes(data.status)) {
        addUsage('videos', -1); addUsage('videoSeconds', -secs);
        throw new Error(data.status === 'nsfw' ? NSFW_MSG : 'Higgsfield could not make a clip. You were not charged for it.');
      }
    }
  }

  // Gemini Omni: the pictures and the words in one request, the clip back as
  // base64 (or as a link on Google's own host).
  async function omniClip(pics, prompt, secs) {
    const say = pics[1] ? 'The first picture is the first frame of the video and the second picture is its last frame.' : 'The picture is the first frame of the video.';
    let res;
    try {
      res = await fetchFn(`${geminiBase}/v1beta/interactions`, {
        method: 'POST', headers: { 'x-goog-api-key': geminiKey(), 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: FILM_ENGINES.omni.model, store: false,
          input: [...pics.map((x) => ({ type: 'image', data: x.buf.toString('base64'), mime_type: x.mime })), { type: 'text', text: `${say} ${prompt}` }],
          response_format: { type: 'video', aspect_ratio: '9:16', resolution: '720p', duration: `${secs}s` },
        }),
      });
    } catch (err) { throw new Error(`Gemini Omni did not answer (${err.message}). Try again.`); }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const msg = String((data.error && data.error.message) || `HTTP ${res.status}`).slice(0, 200);
      throw new Error(res.status === 429 || res.status === 402 ? `Gemini Omni refused: the credit or quota on your Gemini key is used up (${msg})` : `Gemini Omni said: ${msg}`);
    }
    const found = (data.steps || []).filter((x) => x.type === 'model_output').flatMap((x) => x.content || []).find((x) => x.type === 'video');
    let clip = found && found.data ? Buffer.from(found.data, 'base64') : null;
    if (!clip && found && found.uri && new URL(found.uri).origin === new URL(geminiBase).origin) {
      const file = await fetchFn(found.uri, { headers: { 'x-goog-api-key': geminiKey() } });
      if (file.ok) clip = Buffer.from(await file.arrayBuffer());
    }
    if (!clip || !isMp4(clip)) throw new Error('Gemini Omni sent no video back. Its safety filter may have stopped it: change what happens in the shot and try again.');
    return clip;
  }

  // Gemini looks at files and answers in JSON, or null when it can't: a check
  // never stops the work, it only adds a note for the person.
  async function look(files, question) {
    if (!geminiKey()) return null;
    try {
      const res = await fetchFn(`${geminiBase}/v1beta/models/${encodeURIComponent(cfg.visionModel)}:generateContent`, {
        method: 'POST', headers: { 'x-goog-api-key': geminiKey(), 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [...files.map((f) => ({ inlineData: { mimeType: f.mime, data: f.buf.toString('base64') } })), { text: question }] }], generationConfig: { responseMimeType: 'application/json' } }),
      });
      if (!res.ok) return null;
      const data = await res.json();
      const text = ((((data.candidates || [])[0] || {}).content || {}).parts || []).map((x) => x.text || '').join('');
      const j = JSON.parse(text);
      return Array.isArray(j) ? j[0] : j;
    } catch (err) { return null; }
  }
  const picOf = (business, id) => {
    const it = id ? getItem(business, id) : null;
    if (!it || !it.file) return null;
    const buf = fs.readFileSync(path.join(dirFor(business), it.file));
    return { buf, mime: (sniffImage(buf) || {}).mime || 'image/jpeg' };
  };
  // Is this picture good enough for the film? { ok, why } or null.
  async function checkFrame(business, { id, productId = '', words = '' }) {
    const pic = picOf(business, id);
    if (!pic) return null;
    const real = productId ? picOf(business, productId) : null;
    const j = await look([real, pic].filter(Boolean), [
      real ? 'Picture 1 is a real product. Picture 2 was drawn for an ad.' : 'This picture was drawn for an ad.',
      `It should show: ${clean(words, 400)}`,
      real ? 'Compare the product in both: the same shape, colours, logo and the same words on the label. Small print too small to read does not count.' : '',
      'Also look for odd hands or fingers, a twisted face, melted objects and stray words.',
      'Answer with only this JSON: {"ok": true or false, "why": "<what is wrong, at most 12 plain words, or empty>"}',
    ].filter(Boolean).join(' '));
    return j && typeof j.ok === 'boolean' ? { ok: j.ok, why: clean(j.why, 140) } : null;
  }
  // Does the clip really move, and is the product still right? { moves,
  // label, note } or null.
  async function checkClip(business, { file, productId = '', action = '' }) {
    const real = productId ? picOf(business, productId) : null;
    const buf = fs.readFileSync(file);
    if (buf.length > 14 * 1024 * 1024) return null;
    const j = await look([...(real ? [real] : []), { buf, mime: 'video/mp4' }], [
      real ? 'The picture is a real product. The video is one shot of an ad for it.' : 'The video is one shot of an ad.',
      `This should happen in it: ${clean(action, 400)}`,
      '"moves": does a person, hand, product or liquid really move? Only a camera zoom over a still picture is false.',
      real ? '"label": does the product keep the same shape, colours, logo and label words through the whole clip?' : '"label": true.',
      'Answer with only this JSON: {"moves": true or false, "label": true or false, "note": "<what is wrong, at most 14 plain words, or empty>"}',
    ].join(' '));
    return j && typeof j.moves === 'boolean' ? { moves: j.moves, label: j.label !== false, note: clean(j.note, 160) } : null;
  }

  // A finished file made elsewhere (an Ad film version, a logo, music)
  // added to Photos & videos. fields: kind, file (already in dirFor), etc.
  function register(business, fields) {
    const item = { createdAt: now(), ...fields, id: ID_RE.test(String(fields.id || '')) ? fields.id : newId() };
    const idx = readIndex(business);
    idx.items.push(item);
    writeIndex(business, idx);
    return view(item);
  }
  const rateUsd = (engine = '') => (FILM_ENGINES[engine] ? FILM_ENGINES[engine].rateUsd : (VIDEO_MODELS[cfg.videoModel] || {}).rateUsd || null);
  const engines = () => Object.entries(FILM_ENGINES).map(([id, e]) => ({ id, label: e.label, pays: e.pays, rateUsd: e.rateUsd, ready: id === 'omni' ? Boolean(geminiKey()) : Boolean(hfKey()) }));
  const pictureUsd = () => cfg.imagePriceUsd;
  const itemOf = (business, id) => getItem(business, id);
  // How big a photo is, { w, h } or null: a small one makes a blurry label.
  async function photoSize(business, id) {
    const it = getItem(business, id);
    if (!it || !it.file) return null;
    const m = /Video:.*?\b(\d{2,5})x(\d{2,5})\b/.exec(await ffmpegInfo(path.join(dirFor(business), it.file)));
    return m ? { w: Number(m[1]), h: Number(m[2]) } : null;
  }

  // After a restart, keep checking videos that were still being made.
  function resume(businesses) {
    for (const b of businesses) {
      for (const item of readIndex(b).items) {
        if (item.kind === 'video' && Array.isArray(item.parts) && ['queued', 'in_progress'].includes(item.status)) schedulePoll(b, item.id);
      }
    }
  }

  return { status, list, fileOf, addUpload, generateImages, setCheck, remove, estimateVideo, startVideo, cancelVideo, pollOnce, resume, addClip, joinShots, makeVideo, estimateMake, drawPicture, filmClip, checkFrame, checkClip, photoSize, engines, filmEngine: () => cfg.filmEngine, pictureUsd, register, rateUsd, itemOf, dirFor, newId, isId: (id) => ID_RE.test(String(id)) };
}

module.exports = { createMedia, FILM_ENGINES, ffmpegTools, toJpeg, priceFrom, planParts, LENGTHS, buildImagePrompt, buildWrittenImagePrompt, buildVideoPrompt, buildWrittenVideoPrompt, readGeminiImage, sniffImage, wrapSubtitle, checkSpeech, PRESETS, MOTIONS, VIDEO_MODELS, SHOTS, SHOT_SECS, MAX_SPOKEN_WORDS };
