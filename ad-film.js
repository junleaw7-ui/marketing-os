// Ad film (15 Dec 2026, the owner's choice after watching three Douyin "AI
// ad film" tutorials, see memory project_ad-film-plan): a 15-second video
// in three versions that share one body and have three different openings,
// to post as three test posts and keep the one that does best.
//
// Who does what:
// - Claude plans (the angle, 3 openings with their words on screen, 4 body
//   shots, and lines for the pictures the owner can choose from) and picks
//   the better of two pictures for each shot (it reads both files).
// - Gemini draws each picture with the real product in it (media.js
//   drawPicture: the product is placed on an empty picture first, or held
//   by a hand and put back over the drawn one).
// - Higgsfield (Kling) moves each picture for 3 seconds, with its own sound.
// - ffmpeg joins them: the hook on screen for 2 seconds, a music bed, and the
//   owner's real logo file at the end (the AI never draws a logo).
//
// Three ways in: Do it for me (planned and drawn up to the one stop),
// Let me choose (pictures to pick: scene, person, mood, how the product is
// shown, 4 at a time with Draw 4 more) and Change the idea first (the owner
// writes the shots, then sees them as pictures). Every way stops once, on
// one screen: every picture with its product tick, what the clips cost, and
// Make first clip; the other clips are made only after another click.
// A video over the business's limit (Settings) needs the owner.
//
// Your model and Your looks: a person the owner picked is kept as the
// business's model (a sheet with front, side and back) and used again in
// every film; picked scenes, moods and poses are kept as Your looks.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const zlib = require('zlib');
const { writeSafe } = require('./safe-write');

const KINDS = ['hero', 'model', 'story'];
const KIND_LABEL = { hero: 'Product hero', model: 'Model shoot', story: 'Mini story' };
const WAYS = ['auto', 'choose', 'own'];
const OPTION_KINDS = ['scene', 'person', 'mood', 'pose'];
const OPTION_LABEL = { scene: 'Scene', person: 'Person', mood: 'Mood and light', pose: 'How the product is shown' };
const PRODUCT_MODES = ['exact', 'ai', 'none'];
const VERSIONS = ['A', 'B', 'C'];
const CLIP_SECS = 3;
const OPENINGS = 3;
const BODY = 4;
const MIN_BODY = 2;
const MAX_BODY = 5;
const HOOK_WORDS = 8;
const LINES_PER_OPTION = 8;
const DEFAULT_LIMIT_USD = 4;
const MAX_FILMS = 60;
const ID_RE = /^[a-f0-9]{12}$/;
const SHOT_RE = /^(h[0-2]|s[a-f0-9]{6})$/;
// Same as video-ideas.js: no prices, links, tags, promises or "best".
const BAD_LINE = [/\bRM\s?\d/i, /https?:|www\./i, /#\w/, /\b(guarantee[sd]?|cures?|cured|100%|permanent(ly)?|miracle|instant(ly)?|best|no\.?\s?1|number one)\b/i, /\bin \d+ (days?|weeks?|hours?)\b/i];

const clean = (v, max) => String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
const words = (s) => clean(s, 400).split(' ').filter(Boolean).length;
const squash = (s) => String(s || '').toLowerCase().normalize('NFKC').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const newId = () => crypto.randomBytes(6).toString('hex');
const shotId = () => `s${crypto.randomBytes(3).toString('hex')}`;
const bad = (line) => BAD_LINE.some((re) => re.test(line));
const names = (line, competitors) => {
  const l = ` ${squash(line)} `;
  return (competitors || []).map(squash).filter((c) => c.length > 2).some((c) => l.includes(` ${c} `));
};

/* ---------------- Claude's plan ---------------- */

const KIND_SHOTS = {
  hero: 'Body shots show the product itself: close-ups of the bottle or pack, its texture, light moving across it, a hand using it. People are optional and only as hands.',
  model: 'Body shots are a fashion-style shoot: the same person in a few poses and places with the product, like an editorial photo shoot.',
  story: 'Body shots tell a tiny everyday story: a moment, a small problem, the product in use, a calm ending. One person, the same in every shot.',
};

function planAsk({ kind, topic = '', angle = '', script = '', brand = '', product = '', context = '', competitors = [], previous = null, looks = [] }) {
  return [
    `You plan a ${CLIP_SECS * (1 + BODY)}-second vertical ad film (${KIND_LABEL[kind]}) for a small Malaysian business. Gemini will draw each shot as a still picture and an AI video model will move it for ${CLIP_SECS} seconds. There is no voice-over: the only words are the opening line on screen.`,
    '',
    `What the video is about: ${clean(topic, 300) || 'the product'}`,
    angle ? `The angle: ${clean(angle, 400)}` : '',
    product ? `The product (a real photo of it is used in every shot, never redrawn from words): ${clean(product, 200)}` : '',
    script ? `The owner wrote what they want. Follow it closely, shot by shot where it says so:\n${clean(script, 1500)}` : '',
    previous ? `This is the next episode of an earlier film. Earlier angle: ${clean(previous.angle, 300)}. The opening that did best: "${clean(previous.hook, 80)}". Keep the same look and person, tell what happens next, and write new openings in the same style as that one.` : '',
    looks.length ? `Looks the owner liked before (use them in the lines when they fit): ${looks.map((l) => `${OPTION_LABEL[l.what]}: ${clean(l.text, 120)}`).join('; ')}` : '',
    '',
    'The brand profile:',
    clean(brand, 3000) || '(none)',
    context ? `\nWhat the business's own records show (background only):\n${clean(context, 1500)}` : '',
    '',
    'Write:',
    `1. "angle": one sentence, the one thing the film says.`,
    `2. "hooks": ${OPENINGS} different openings. Each has "text" (the words on screen for the first 2 seconds, at most ${HOOK_WORDS} words, in the language the brand profile writes in), "shot" (what the first picture shows, one sentence), "motion" (how it moves, one short sentence) and "product" ("exact" when the product stands or lies on its own, "ai" when a hand holds or uses it, "none" when it is not in the picture). Make the ${OPENINGS} openings different kinds: a question, an everyday moment, who it is for, curious, how-to.`,
    `3. "shots": ${BODY} body shots, the same for all three versions. Each has "words" (what the picture shows: place, subject, framing, light; one or two sentences), "motion" (camera or subject movement in ${CLIP_SECS} seconds), "product" (exact, ai or none) and "person" (true or false). ${KIND_SHOTS[kind]} At least one shot is a clear close-up of the product on its own ("exact"), best the last one.`,
    `4. "options": lines for pictures the owner can choose from, ${LINES_PER_OPTION} of each, all different: "scene" (a place), "person" (${kind === 'hero' ? 'leave empty' : 'one adult: age, look, hair, clothes'}), "mood" (colour and light), "pose" (how the product is shown or held).`,
    '',
    'Rules: no prices, links, hashtags, discounts or results ("in 7 days", "cures", "100%", "best"); no fear or doctor claims; never name another business or brand; never say what the product does beyond what the brand profile and the topic say; describe only what can be seen. People are adults, dressed modestly for Malaysia.',
    'Answer with only this JSON: {"angle":"…","hooks":[{"text":"…","shot":"…","motion":"…","product":"exact"}],"shots":[{"words":"…","motion":"…","product":"exact","person":false}],"options":{"scene":["…"],"person":["…"],"mood":["…"],"pose":["…"]}}',
  ].filter((l) => l !== '').join('\n');
}

function readJson(text) {
  const s = String(text || '');
  const a = s.indexOf('{');
  const b = s.lastIndexOf('}');
  if (a < 0 || b <= a) return null;
  try { return JSON.parse(s.slice(a, b + 1)); } catch (err) { return null; }
}

// Claude's plan, checked: 3 openings of at most 8 words with no promises,
// prices or other brands; 2 to 5 body shots (4 kept); at least one shot is
// the product on its own; option lines without other brands.
function readFilmPlan(text, { kind = 'hero', competitors = [] } = {}) {
  const j = readJson(text);
  if (!j || typeof j !== 'object') return { error: 'The plan came back in a form that could not be read. Try again.' };
  const mode = (m) => (PRODUCT_MODES.includes(m) ? m : 'exact');
  const ok = (line) => line && !bad(line) && !names(line, competitors);
  const seen = new Set();
  const hooks = [];
  for (const h of Array.isArray(j.hooks) ? j.hooks : []) {
    const t = clean(h && h.text, 120).replace(/^["“]|["”]$/g, '');
    const shot = clean(h && h.shot, 400);
    if (!ok(t) || words(t) > HOOK_WORDS || seen.has(squash(t)) || !shot || names(shot, competitors)) continue;
    seen.add(squash(t));
    hooks.push({ key: `h${hooks.length}`, text: t, words: shot, motion: clean(h.motion, 200) || 'A slow push in.', product: mode(h.product), person: mode(h.product) === 'ai' && kind !== 'hero' });
    if (hooks.length === OPENINGS) break;
  }
  if (hooks.length < OPENINGS) return { error: `The plan had fewer than ${OPENINGS} openings that can be used (each at most ${HOOK_WORDS} words, no promises, prices or other brands). Try again.` };
  const shots = [];
  for (const s of Array.isArray(j.shots) ? j.shots : []) {
    const w = clean(s && s.words, 400);
    if (!w || names(w, competitors)) continue;
    shots.push({ key: shotId(), words: w, motion: clean(s.motion, 200) || 'A slow push in.', product: mode(s.product), person: kind === 'hero' ? false : Boolean(s.person) });
    if (shots.length === BODY) break;
  }
  if (shots.length < MIN_BODY) return { error: 'The plan had too few shots. Try again.' };
  if (!shots.some((s) => s.product === 'exact')) {
    const last = shots[shots.length - 1];
    Object.assign(last, { product: 'exact', person: false });
  }
  const options = {};
  for (const k of OPTION_KINDS) {
    const list = (j.options && Array.isArray(j.options[k]) ? j.options[k] : []).map((l) => clean(l, 200)).filter((l) => ok(l));
    options[k] = kind === 'hero' && k === 'person' ? [] : [...new Set(list)].slice(0, LINES_PER_OPTION);
  }
  return { angle: ok(clean(j.angle, 300)) ? clean(j.angle, 300) : '', hooks, shots, lines: options };
}

/* ---------------- zip (stored, no compression: the clips are mp4) ---------------- */

const CRC_TABLE = (() => { const t = new Int32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c; } return t; })();
const crc32 = (buf) => {
  if (typeof zlib.crc32 === 'function') return zlib.crc32(buf) >>> 0;
  let c = -1; for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8); return (c ^ -1) >>> 0;
};
function zipStore(files) {
  const local = [];
  const central = [];
  let offset = 0;
  for (const f of files) {
    const name = Buffer.from(f.name, 'utf8');
    const crc = crc32(f.buf);
    const h = Buffer.alloc(30);
    h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(0x0800, 6); h.writeUInt16LE(0, 8);
    h.writeUInt32LE(0, 10); h.writeUInt32LE(crc, 14); h.writeUInt32LE(f.buf.length, 18); h.writeUInt32LE(f.buf.length, 22);
    h.writeUInt16LE(name.length, 26); h.writeUInt16LE(0, 28);
    local.push(h, name, f.buf);
    const c = Buffer.alloc(46);
    c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); c.writeUInt16LE(20, 6); c.writeUInt16LE(0x0800, 8); c.writeUInt16LE(0, 10);
    c.writeUInt32LE(0, 12); c.writeUInt32LE(crc, 16); c.writeUInt32LE(f.buf.length, 20); c.writeUInt32LE(f.buf.length, 24);
    c.writeUInt16LE(name.length, 28); c.writeUInt32LE(offset, 42);
    central.push(c, name);
    offset += 30 + name.length + f.buf.length;
  }
  const size = central.reduce((t, b) => t + b.length, 0);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(size, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...local, ...central, end]);
}

/* ---------------- the films ---------------- */

function createFilms({
  media, ask, brandOf = () => '', competitorsOf = () => [], contextOf = () => '', productOf = () => null,
  musicOf = () => '', logoOf = () => '', videoTools, log = () => {}, now = () => Date.now(), candidates = 2,
} = {}) {
  const dir = (b) => media.dirFor(b);
  const filmsFile = (b) => path.join(dir(b), 'films.json');
  const looksFile = (b) => path.join(dir(b), 'looks.json');
  const filmDir = (b, id) => path.join(dir(b), 'films', id);
  const readJsonFile = (file, empty) => { try { return { ...empty, ...JSON.parse(fs.readFileSync(file, 'utf8')) }; } catch (err) { return { ...empty }; } };
  const read = (b) => readJsonFile(filmsFile(b), { films: [], limitUsd: DEFAULT_LIMIT_USD });
  const write = (b, d) => { fs.mkdirSync(dir(b), { recursive: true }); writeSafe(filmsFile(b), JSON.stringify(d, null, 2)); };
  const readLooks = (b) => readJsonFile(looksFile(b), { model: null, looks: [] });
  const writeLooks = (b, d) => { fs.mkdirSync(dir(b), { recursive: true }); writeSafe(looksFile(b), JSON.stringify(d, null, 2)); };

  function raw(b, id) { return ID_RE.test(String(id)) ? read(b).films.find((f) => f.id === id) || null : null; }
  function save(b, film) {
    const d = read(b);
    const i = d.films.findIndex((f) => f.id === film.id);
    film.updatedAt = now();
    if (i >= 0) d.films[i] = film; else d.films.unshift(film);
    d.films = d.films.slice(0, MAX_FILMS);
    write(b, d);
    return film;
  }
  const allShots = (f) => [...f.hooks, ...f.shots];
  const shotOf = (f, key) => allShots(f).find((s) => s.key === key) || null;

  // A picture as the page shows it.
  function pic(b, id) {
    const it = id ? media.itemOf(b, id) : null;
    if (!it || !it.file) return null;
    return { id: it.id, url: `/media/file/${it.id}`, check: it.check, realProduct: it.realProduct, realNote: it.realNote || '', noProduct: Boolean(it.noProduct) };
  }
  const ticked = (p) => p && (p.check === 'ok' || p.check === 'real');

  function estimate(b, f) {
    const rate = media.rateUsd() || 0;
    const clips = f.hooks.length + f.shots.length;
    const left = allShots(f).filter((s) => !s.clip).length;
    const usd = Math.round(clips * CLIP_SECS * rate * 100) / 100;
    const leftUsd = Math.round(left * CLIP_SECS * rate * 100) / 100;
    const limitUsd = read(b).limitUsd;
    return { clips, secs: clips * CLIP_SECS, usd, left, leftUsd, firstUsd: Math.round(CLIP_SECS * rate * 100) / 100, rateUsd: rate, limitUsd, over: usd > limitUsd };
  }

  function view(b, f) {
    if (!f) return null;
    const shot = (s) => ({ ...s, pick: pic(b, s.pick), candidates: (s.candidates || []).map((c) => pic(b, c)).filter(Boolean), clip: Boolean(s.clip), clipUrl: s.clip ? `/films/${f.id}/clip/${s.key}` : '' });
    const hooks = f.hooks.map(shot);
    const shots = f.shots.map(shot);
    const missing = [...hooks, ...shots].filter((s) => !s.pick).length;
    const unchecked = [...hooks, ...shots].filter((s) => s.pick && !ticked(s.pick)).length;
    const options = {};
    for (const k of OPTION_KINDS) options[k] = (f.options[k] || []).map((o) => ({ ...o, pic: pic(b, o.mediaId) }));
    return {
      id: f.id, postId: f.postId, ideaId: f.ideaId, kind: f.kind, kindLabel: KIND_LABEL[f.kind], way: f.way, topic: f.topic, angle: f.angle,
      stage: f.stage, chooseAt: f.chooseAt, choices: f.choices, options, lines: f.lines, music: f.music, episode: f.episode || 1, parentId: f.parentId || '',
      hooks, shots, missing, unchecked, ready: missing === 0 && unchecked === 0,
      model: f.modelId ? pic(b, f.modelId) : null,
      versions: (f.versions || []).map((v) => ({ ...v, video: media.itemOf(b, v.mediaId) ? { id: v.mediaId, url: `/media/file/${v.mediaId}`, check: media.itemOf(b, v.mediaId).check } : null })),
      cost: estimate(b, f), error: f.error || '', createdAt: f.createdAt, updatedAt: f.updatedAt,
    };
  }

  function list(b) { return read(b).films.map((f) => view(b, f)); }
  function get(b, id) { return view(b, raw(b, id)); }

  /* ----- limit ----- */
  function limit(b) { return { limitUsd: read(b).limitUsd }; }
  function setLimit(b, usd) {
    const n = Number(usd);
    if (!Number.isFinite(n) || n < 0.5 || n > 200) return { error: 'Pick a limit from US$0.50 to US$200 a video.' };
    const d = read(b);
    d.limitUsd = Math.round(n * 100) / 100;
    write(b, d);
    return { limitUsd: d.limitUsd };
  }

  /* ----- Your model and Your looks ----- */
  function looks(b) {
    const d = readLooks(b);
    return { model: d.model ? { ...d.model, pic: pic(b, d.model.mediaId), from: pic(b, d.model.fromId) } : null, looks: d.looks.map((l) => ({ ...l, pic: pic(b, l.mediaId) })) };
  }
  function saveLook(b, { what, text, mediaId }) {
    if (!OPTION_KINDS.includes(what) || what === 'person') return;
    const t = clean(text, 200);
    if (!t) return;
    const d = readLooks(b);
    d.looks = [{ id: newId(), what, text: t, mediaId: ID_RE.test(String(mediaId || '')) ? mediaId : '', at: now() }, ...d.looks.filter((l) => !(l.what === what && squash(l.text) === squash(t)))].slice(0, 40);
    writeLooks(b, d);
  }
  function removeLook(b, id) {
    const d = readLooks(b);
    const before = d.looks.length;
    if (id === 'model') d.model = null; else d.looks = d.looks.filter((l) => l.id !== id);
    if (id !== 'model' && d.looks.length === before) return { error: 'That look is gone.' };
    writeLooks(b, d);
    return looks(b);
  }
  // Your model: a sheet with the same person seen from the front, the side
  // and the back, drawn from a picked portrait (or from words alone).
  async function makeModel(b, { fromId = '', desc = '' } = {}) {
    const from = fromId ? media.itemOf(b, fromId) : null;
    if (fromId && !from) return { error: 'That picture is gone.' };
    const text = clean(desc, 300);
    if (!from && !text) return { error: 'Pick a person or describe one.' };
    const r = await media.drawPicture(b, {
      prompt: `A model sheet of one person for a photo shoot: the same person three times side by side, seen from the front, from the side and from the back, standing, full body, on a plain light-grey studio background, soft even light. ${text ? `The person: ${text}.` : ''}`,
      aspect: '16:9', refs: from ? [fromId] : [], title: 'Your model', meta: { role: 'model', film: 'model' },
    });
    if (r.error) return r;
    const d = readLooks(b);
    d.model = { mediaId: r.item.id, fromId: from ? fromId : '', desc: text || clean(from && from.filmText, 300), at: now() };
    writeLooks(b, d);
    log(`[film] ${b || 'marketing-os'} model sheet ${r.item.id}`);
    return looks(b);
  }

  /* ----- start ----- */
  async function start(b, { postId = '', kind = 'hero', way = 'auto', topic = '', angle = '', script = '', ideaId = '', productId = '', previous = null, choices = null, modelId = '', parentId = '', episode = 1 } = {}, step = () => {}) {
    if (!KINDS.includes(kind)) return { error: 'Pick a kind of film.' };
    if (!WAYS.includes(way)) return { error: 'Pick how to make it.' };
    if (!ID_RE.test(String(productId || ''))) return { error: 'Pick the product photo the film is about (Photos & videos → Your product).' };
    const product = media.itemOf(b, productId);
    if (!product || !product.file || product.kind !== 'photo') return { error: 'That product photo is gone.' };
    if (way === 'own' && !clean(script, 2000)) return { error: 'Write what you want to see.' };
    const lk = readLooks(b);
    step('Planning the film');
    const prompt = planAsk({
      kind, topic, angle, script, brand: brandOf(b), product: product.title || '', context: contextOf(b), competitors: competitorsOf(b), previous,
      looks: lk.looks.slice(0, 6),
    });
    let text;
    try { text = await ask(prompt, 'ad-film-plan', b); } catch (err) { return { error: `The plan could not be written: ${err.message}` }; }
    const plan = readFilmPlan(text, { kind, competitors: competitorsOf(b) });
    if (plan.error) return plan;
    const film = {
      id: newId(), postId: clean(postId, 40), ideaId: clean(ideaId, 40), kind, way, topic: clean(topic, 300), angle: plan.angle || clean(angle, 300), script: clean(script, 2000),
      productId, hooks: plan.hooks, shots: plan.shots, lines: plan.lines, options: {}, choices: choices || {},
      modelId: modelId || (kind !== 'hero' && lk.model ? lk.model.mediaId : ''), music: 'calm', episode, parentId,
      stage: way === 'choose' ? 'choose' : way === 'own' ? 'board' : 'frames', chooseAt: way === 'choose' ? firstOption(kind, choices) : '',
      versions: [], createdAt: now(),
    };
    save(b, film);
    log(`[film] ${b || 'marketing-os'} ${film.id} started ${kind} ${way}${parentId ? ` episode ${episode} of ${parentId}` : ''}`);
    if (way === 'auto') return drawFrames(b, film.id, step);
    return { film: view(b, film) };
  }
  const optionOrder = (kind) => OPTION_KINDS.filter((k) => !(kind === 'hero' && k === 'person'));
  const firstOption = (kind, choices) => optionOrder(kind).find((k) => !(choices && choices[k])) || '';

  /* ----- Let me choose: 4 pictures at a time ----- */
  async function drawOptions(b, id, { what, more = false } = {}, step = () => {}) {
    const f = raw(b, id);
    if (!f) return { error: 'That film is gone.' };
    if (!optionOrder(f.kind).includes(what)) return { error: 'Pick what to choose.' };
    const have = f.options[what] || [];
    if (have.length && !more) return { film: view(b, f) };
    const used = new Set(have.map((o) => squash(o.text)));
    const lines = (f.lines[what] || []).filter((l) => !used.has(squash(l))).slice(0, 4);
    if (!lines.length) return { error: 'There are no more ideas for this. Type your own below.' };
    step(`Drawing ${lines.length} ${OPTION_LABEL[what].toLowerCase()} pictures`);
    const scene = f.choices.scene && f.choices.scene.text;
    const made = [];
    for (const line of lines) {
      const r = await media.drawPicture(b, optionDraw(f, what, line, scene));
      if (r.error) { if (!made.length) return r; break; }
      made.push({ text: line, mediaId: r.item.id });
    }
    const fresh = raw(b, id);
    fresh.options[what] = [...(fresh.options[what] || []), ...made];
    save(b, fresh);
    return { film: view(b, fresh) };
  }
  function optionDraw(f, what, line, scene) {
    const base = { aspect: '9:16', title: `${OPTION_LABEL[what]}: ${line}`.slice(0, 80), meta: { film: f.id, filmText: line } };
    if (what === 'scene') return { ...base, prompt: `A photo-real place for an ad film, no people, no products: ${line}. Vertical framing, premium ad look.` };
    if (what === 'person') return { ...base, prompt: `A photo-real portrait of one adult for an ad film: ${line}. Waist up, looking slightly off camera, soft light, plain background.`, meta: { ...base.meta, role: 'model' } };
    if (what === 'mood') return { ...base, prompt: `${scene ? `The place: ${scene}. ` : ''}Show this mood and light: ${line}. No people, no products. Photo-real, premium ad look.`, refs: f.choices.scene && f.choices.scene.mediaId ? [f.choices.scene.mediaId] : [] };
    return { ...base, productId: f.productId, productMode: /hand|hold|apply|use|pour|spray|comb|brush/i.test(line) ? 'ai' : 'exact', prompt: `How the product is shown: ${line}. ${scene ? `Place: ${scene}.` : 'Plain soft background.'} Photo-real, premium ad look.` };
  }
  // The owner's pick (a picture, saved look or own words), or a skip.
  function choose(b, id, { what, text = '', mediaId = '', skip = false, keepModel = false } = {}) {
    const f = raw(b, id);
    if (!f) return { error: 'That film is gone.' };
    const order = optionOrder(f.kind);
    if (!order.includes(what)) return { error: 'Pick what to choose.' };
    if (!skip) {
      const t = clean(text, 200);
      if (!t && !mediaId) return { error: 'Pick a picture or type what you want.' };
      if (mediaId && !media.itemOf(b, mediaId)) return { error: 'That picture is gone.' };
      f.choices[what] = { text: t || clean((media.itemOf(b, mediaId) || {}).filmText, 200), mediaId: mediaId || '' };
      if (what === 'person' && mediaId) f.modelId = mediaId;
      if (what !== 'person') saveLook(b, { what, text: f.choices[what].text, mediaId });
    } else {
      delete f.choices[what];
    }
    const next = order[order.indexOf(what) + 1] || '';
    f.chooseAt = next;
    if (!next) f.stage = 'board';
    save(b, f);
    return { film: view(b, f), keepModel: keepModel && what === 'person' && Boolean(mediaId) };
  }
  // Back to a choice already made (the stepper's earlier steps).
  function chooseAgain(b, id, what) {
    const f = raw(b, id);
    if (!f) return { error: 'That film is gone.' };
    if (!optionOrder(f.kind).includes(what) || !['choose', 'board'].includes(f.stage)) return { error: 'That can no longer be changed here.' };
    Object.assign(f, { stage: 'choose', chooseAt: what });
    save(b, f);
    return { film: view(b, f) };
  }

  /* ----- the storyboard ----- */
  function editShot(b, id, key, { text, words: w, motion, product, person } = {}) {
    const f = raw(b, id);
    if (!f) return { error: 'That film is gone.' };
    if (!['board', 'stop', 'frames'].includes(f.stage)) return { error: 'The clips are made: start the next episode to change shots.' };
    const s = shotOf(f, key);
    if (!s) return { error: 'That shot is gone.' };
    if (text !== undefined) {
      if (!key.startsWith('h')) return { error: 'Only an opening has words on screen.' };
      const t = clean(text, 120);
      if (!t || words(t) > HOOK_WORDS) return { error: `Words on screen: 1 to ${HOOK_WORDS} words.` };
      if (bad(t)) return { error: 'Leave out prices, links, hashtags and promises of results.' };
      if (names(t, competitorsOf(b))) return { error: 'Leave out the other business\'s name.' };
      s.text = t;
    }
    if (w !== undefined) {
      const t = clean(w, 400);
      if (!t) return { error: 'Say what the shot shows.' };
      if (t !== s.words) { s.words = t; s.stale = Boolean(s.pick); }
    }
    if (motion !== undefined) s.motion = clean(motion, 200) || s.motion;
    if (product !== undefined) {
      if (!PRODUCT_MODES.includes(product)) return { error: 'Pick how the product is in the shot.' };
      if (product !== s.product) { s.product = product; s.stale = Boolean(s.pick); }
    }
    if (person !== undefined && f.kind !== 'hero') s.person = Boolean(person);
    save(b, f);
    return { film: view(b, f) };
  }
  function moveShot(b, id, key, dir) {
    const f = raw(b, id);
    if (!f) return { error: 'That film is gone.' };
    const i = f.shots.findIndex((s) => s.key === key);
    const j = i + (dir === 'up' ? -1 : 1);
    if (i < 0 || j < 0 || j >= f.shots.length) return { error: 'That shot can\'t move further.' };
    if (f.shots.some((s) => s.clip)) return { error: 'The clips are made: the order is set.' };
    [f.shots[i], f.shots[j]] = [f.shots[j], f.shots[i]];
    save(b, f);
    return { film: view(b, f) };
  }
  function dropShot(b, id, key) {
    const f = raw(b, id);
    if (!f) return { error: 'That film is gone.' };
    if (!f.shots.some((s) => s.key === key)) return { error: 'Only a body shot can be taken out; every film keeps its 3 openings.' };
    if (f.shots.length <= MIN_BODY) return { error: `A film keeps at least ${MIN_BODY} body shots.` };
    if (f.shots.some((s) => s.clip)) return { error: 'The clips are made: the shots are set.' };
    f.shots = f.shots.filter((s) => s.key !== key);
    save(b, f);
    return { film: view(b, f) };
  }
  function addShot(b, id, { words: w = '', product = 'exact', person = false } = {}) {
    const f = raw(b, id);
    if (!f) return { error: 'That film is gone.' };
    if (f.shots.length >= MAX_BODY) return { error: `A film holds at most ${MAX_BODY} body shots.` };
    if (f.shots.some((s) => s.clip)) return { error: 'The clips are made: the shots are set.' };
    const t = clean(w, 400);
    if (!t) return { error: 'Say what the shot shows.' };
    f.shots.push({ key: shotId(), words: t, motion: 'A slow push in.', product: PRODUCT_MODES.includes(product) ? product : 'exact', person: f.kind !== 'hero' && Boolean(person) });
    save(b, f);
    return { film: view(b, f) };
  }

  /* ----- pictures for every shot ----- */
  function framePrompt(f, s) {
    const c = f.choices || {};
    return [
      `A vertical frame from a ${KIND_LABEL[f.kind].toLowerCase()} ad film, photo-real, like a still from a premium commercial.`,
      s.words,
      c.scene && c.scene.text ? `Place: ${c.scene.text}.` : '',
      c.mood && c.mood.text ? `Mood and light: ${c.mood.text}.` : '',
      s.product !== 'none' && c.pose && c.pose.text && s.product === 'ai' ? `How the product is shown: ${c.pose.text}.` : '',
      s.person ? (f.modelId ? 'The person is the one in the person picture.' : c.person && c.person.text ? `The person: ${c.person.text}.` : '') : (s.product === 'ai' ? 'Only a hand, no face.' : 'No people.'),
      s.key.startsWith('h') ? 'Keep the top fifth of the picture calm: words go there.' : '',
    ].filter(Boolean).join(' ');
  }
  async function drawOne(b, f, s, n = 0) {
    const c = f.choices || {};
    return media.drawPicture(b, {
      prompt: framePrompt(f, s), aspect: '9:16',
      productId: s.product === 'none' ? '' : f.productId, productMode: s.product === 'ai' ? 'ai' : 'exact',
      refs: [s.person && f.modelId ? f.modelId : '', c.scene && c.scene.mediaId ? c.scene.mediaId : ''].filter(Boolean),
      title: `${f.topic || 'Ad film'}: ${s.key.startsWith('h') ? `opening ${VERSIONS[Number(s.key[1])]}` : 'shot'}${n ? ` (${n + 1})` : ''}`.slice(0, 80),
      meta: { film: f.id, filmShot: s.key, postId: f.postId },
    });
  }
  // Claude reads the pictures and picks the one where the product looks most
  // like the real photo and the shot matches its words. Without an answer
  // the first one with the real product put back is kept.
  async function pickBest(b, f, s, ids) {
    const items = ids.map((id) => media.itemOf(b, id)).filter((i) => i && i.file);
    const fallback = (items.find((i) => i.realProduct) || items[0] || {}).id || '';
    if (items.length < 2) return { pick: fallback, why: '' };
    const product = media.itemOf(b, f.productId);
    const prompt = [
      `Pick the better picture for one shot of an ad film. The shot: ${s.words}`,
      product && s.product !== 'none' ? `The real product photo: ${path.join(dir(b), product.file)}` : '',
      ...items.map((it, i) => `Picture ${i + 1}: ${path.join(dir(b), it.file)}`),
      'Read each file. Judge: the product looks the same as the real photo (shape, colours, label), the picture shows what the shot says, nothing odd (extra fingers, melted shapes, stray words).',
      'Answer with only this JSON: {"pick": <picture number>, "why": "<one short sentence>"}',
    ].filter(Boolean).join('\n');
    try {
      const j = readJson(await ask(prompt, 'ad-film-pick', b));
      const n = Number(j && j.pick);
      if (Number.isInteger(n) && n >= 1 && n <= items.length) return { pick: items[n - 1].id, why: clean(j.why, 160) };
    } catch (err) { log(`[film] pick failed: ${err.message}`); }
    return { pick: fallback, why: '' };
  }
  async function drawFrames(b, id, step = () => {}) {
    let f = raw(b, id);
    if (!f) return { error: 'That film is gone.' };
    if (!['board', 'frames', 'stop'].includes(f.stage)) return { error: 'Choose the pictures first.' };
    f.stage = 'frames'; f.error = '';
    save(b, f);
    const todo = allShots(f).filter((s) => !s.pick || s.stale);
    let done = 0;
    for (const s of todo) {
      done += 1;
      step(`Drawing shot ${done} of ${todo.length}`);
      const ids = [];
      for (let n = 0; n < Math.max(1, candidates); n++) {
        const r = await drawOne(b, f, s, n);
        if (r.error) {
          if (!ids.length) { f = raw(b, id); f.error = r.error; f.stage = 'stop'; save(b, f); return { error: r.error, film: view(b, f) }; }
          break;
        }
        ids.push(r.item.id);
      }
      const best = await pickBest(b, f, s, ids);
      f = raw(b, id);
      const live = shotOf(f, s.key);
      if (!live) continue;
      Object.assign(live, { candidates: [...ids, ...(live.candidates || [])].slice(0, 6), pick: best.pick, why: best.why, stale: false });
      save(b, f);
    }
    f = raw(b, id);
    f.stage = 'stop';
    save(b, f);
    return { film: view(b, f) };
  }
  async function redo(b, id, key, step = () => {}) {
    const f = raw(b, id);
    if (!f) return { error: 'That film is gone.' };
    const s = shotOf(f, key);
    if (!s) return { error: 'That shot is gone.' };
    if (s.clip) return { error: 'This shot\'s clip is made.' };
    step('Drawing the shot again');
    const r = await drawOne(b, f, s, (s.candidates || []).length);
    if (r.error) return r;
    const g = raw(b, id);
    const live = shotOf(g, key);
    Object.assign(live, { candidates: [r.item.id, ...(live.candidates || [])].slice(0, 6), pick: r.item.id, why: '', stale: false });
    save(b, g);
    return { film: view(b, g) };
  }
  function pick(b, id, key, mediaId) {
    const f = raw(b, id);
    if (!f) return { error: 'That film is gone.' };
    const s = shotOf(f, key);
    if (!s || !(s.candidates || []).includes(mediaId)) return { error: 'Pick one of this shot\'s pictures.' };
    if (s.clip) return { error: 'This shot\'s clip is made.' };
    s.pick = mediaId; s.why = '';
    save(b, f);
    return { film: view(b, f) };
  }

  /* ----- clips ----- */
  function readyError(b, f) {
    const v = view(b, f);
    if (v.missing) return 'Every shot needs a picture first.';
    if (v.unchecked) return `Tick "The product looks the same as my real one" on ${v.unchecked === 1 ? 'the last picture' : `${v.unchecked} pictures`} first.`;
    return '';
  }
  async function makeClips(b, id, keys, step) {
    let f = raw(b, id);
    const out = filmDir(b, id);
    fs.mkdirSync(out, { recursive: true });
    let done = 0;
    const pool = 3;
    const queue = keys.slice();
    const errors = [];
    async function worker() {
      while (queue.length) {
        const key = queue.shift();
        const s = shotOf(raw(b, id), key);
        if (!s || s.clip) continue;
        try {
          await media.filmClip(b, { frameId: s.pick, prompt: `${s.motion} ${s.words}`.slice(0, 400), secs: CLIP_SECS, out: path.join(out, `${key}.mp4`) });
          const g = raw(b, id);
          const live = shotOf(g, key);
          if (live) { live.clip = `${key}.mp4`; save(b, g); }
          done += 1;
          step(`Moving the pictures (${done} of ${keys.length} clips, about 4 minutes each)`);
        } catch (err) { errors.push(err.message); }
      }
    }
    step(`Moving the pictures (0 of ${keys.length} clips, about 4 minutes each)`);
    await Promise.all(Array.from({ length: Math.min(pool, keys.length) }, worker));
    f = raw(b, id);
    if (errors.length) {
      f.error = `${errors.length} clip${errors.length === 1 ? '' : 's'} could not be made: ${errors[0]}`;
      save(b, f);
      return { error: f.error, film: view(b, f) };
    }
    f.error = '';
    save(b, f);
    return { film: view(b, f) };
  }
  async function firstClip(b, id, step = () => {}) {
    const f = raw(b, id);
    if (!f) return { error: 'That film is gone.' };
    const why = readyError(b, f);
    if (why) return { error: why };
    const r = await makeClips(b, id, [f.hooks[0].key], step);
    if (r.error) return r;
    const g = raw(b, id);
    g.stage = 'first';
    save(b, g);
    return { film: view(b, g) };
  }
  async function rest(b, id, step = () => {}) {
    const f = raw(b, id);
    if (!f) return { error: 'That film is gone.' };
    const why = readyError(b, f);
    if (why) return { error: why };
    const keys = allShots(f).filter((s) => !s.clip).map((s) => s.key);
    if (keys.length) {
      const r = await makeClips(b, id, keys, step);
      if (r.error) return r;
    }
    return assemble(b, id, step);
  }
  // The three versions: opening A, B or C, then the same body; each with its
  // hook on screen, the music and the logo.
  async function assemble(b, id, step = () => {}) {
    const f = raw(b, id);
    if (!f) return { error: 'That film is gone.' };
    if (allShots(f).some((s) => !s.clip)) return { error: 'Some clips are not made yet.' };
    const out = filmDir(b, id);
    step('Putting the three versions together');
    try {
      const norm = {};
      for (const s of allShots(f)) {
        norm[s.key] = path.join(out, `${s.key}-n.mp4`);
        await videoTools.shot(path.join(out, s.clip), norm[s.key], { secs: CLIP_SECS });
      }
      const music = musicOf(b, f.music) || '';
      const logo = logoOf(b) || '';
      const product = media.itemOf(b, f.productId) || {};
      const old = f.versions || [];
      const versions = [];
      for (let v = 0; v < f.hooks.length; v++) {
        const joined = path.join(out, `v${VERSIONS[v]}-joined.mp4`);
        await videoTools.join([norm[f.hooks[v].key], ...f.shots.map((s) => norm[s.key])], joined);
        const mid = media.newId();
        const file = `${mid}.mp4`;
        const secs = CLIP_SECS * (1 + f.shots.length);
        await videoTools.film(joined, path.join(dir(b), file), { hook: f.hooks[v].text, music, logo, secs });
        fs.rmSync(joined, { force: true });
        media.register(b, {
          id: mid, kind: 'video', source: 'film', file, status: 'done', aspect: '9:16', seconds: secs,
          title: `${f.topic || 'Ad film'} (${VERSIONS[v]})`.slice(0, 80), film: f.id, version: VERSIONS[v], hook: f.hooks[v].text,
          parentId: product.id || '', rootId: product.rootId || product.id || '', aiMade: true, check: 'pending', postId: f.postId,
        });
        versions.push({ label: VERSIONS[v], mediaId: mid, hook: f.hooks[v].text, postId: (old[v] && old[v].postId) || '' });
      }
      const g = raw(b, id);
      Object.assign(g, { versions, stage: 'done', error: '', doneAt: now() });
      save(b, g);
      log(`[film] ${b || 'marketing-os'} ${id} made ${versions.map((x) => x.mediaId).join(',')}`);
      return { film: view(b, g) };
    } catch (err) {
      const g = raw(b, id);
      g.error = `The versions could not be joined (${err.message}). The clips are kept: try again.`;
      save(b, g);
      return { error: g.error, film: view(b, g) };
    }
  }
  function setVersionPost(b, id, label, postId) {
    const f = raw(b, id);
    const v = f && (f.versions || []).find((x) => x.label === label);
    if (!v) return;
    v.postId = postId;
    save(b, f);
  }
  function setMusic(b, id, music) {
    const f = raw(b, id);
    if (!f) return { error: 'That film is gone.' };
    f.music = clean(music, 40);
    save(b, f);
    return { film: view(b, f) };
  }

  // Everything for CapCut: the clips, the finished versions and the words.
  function zip(b, id) {
    const f = raw(b, id);
    if (!f) return null;
    const files = [];
    allShots(f).forEach((s, i) => {
      if (!s.clip) return;
      const p = path.join(filmDir(b, id), s.clip);
      if (fs.existsSync(p)) files.push({ name: `clips/${String(i + 1).padStart(2, '0')}-${s.key.startsWith('h') ? `opening-${VERSIONS[Number(s.key[1])]}` : 'shot'}.mp4`, buf: fs.readFileSync(p) });
    });
    for (const v of f.versions || []) {
      const it = media.itemOf(b, v.mediaId);
      if (it && it.file && fs.existsSync(path.join(dir(b), it.file))) files.push({ name: `version-${v.label}.mp4`, buf: fs.readFileSync(path.join(dir(b), it.file)) });
    }
    const words = [
      `${KIND_LABEL[f.kind]}: ${f.topic}`, f.angle ? `Angle: ${f.angle}` : '', '',
      ...f.hooks.map((h, i) => `Opening ${VERSIONS[i]} (words on screen, 0-2 s): ${h.text}\n  ${h.words}`), '',
      ...f.shots.map((s, i) => `Shot ${i + 1}: ${s.words}`),
    ].filter((l) => l !== null).join('\r\n');
    files.push({ name: 'shots.txt', buf: Buffer.from(words, 'utf8') });
    return zipStore(files);
  }
  function clipFile(b, id, key) {
    const f = raw(b, id);
    const s = f && SHOT_RE.test(String(key)) ? shotOf(f, key) : null;
    if (!s || !s.clip) return null;
    const p = path.join(filmDir(b, id), s.clip);
    return fs.existsSync(p) ? p : null;
  }

  // For "Make next episode": what the new film keeps.
  function episodeOf(b, id, label = 'A') {
    const f = raw(b, id);
    if (!f) return null;
    const v = Math.max(0, VERSIONS.indexOf(label));
    return {
      kind: f.kind, productId: f.productId, choices: f.choices, modelId: f.modelId, parentId: f.id, episode: (f.episode || 1) + 1,
      previous: { angle: f.angle, hook: (f.hooks[v] || f.hooks[0]).text }, topic: f.topic,
    };
  }
  function remove(b, id) {
    const d = read(b);
    const before = d.films.length;
    d.films = d.films.filter((f) => f.id !== id);
    if (d.films.length === before) return { error: 'That film is gone.' };
    write(b, d);
    fs.rmSync(filmDir(b, id), { recursive: true, force: true });
    return { ok: true };
  }
  function byPost(b, postId) { return read(b).films.find((f) => f.postId === postId) || null; }

  return {
    list, get, limit, setLimit, looks, saveLook, removeLook, makeModel, start, drawOptions, choose, chooseAgain,
    editShot, moveShot, dropShot, addShot, drawFrames, redo, pick, estimate: (b, id) => (raw(b, id) ? estimate(b, raw(b, id)) : null),
    firstClip, rest, assemble, setVersionPost, setMusic, zip, clipFile, episodeOf, remove, byPost,
  };
}

module.exports = { createFilms, planAsk, readFilmPlan, zipStore, KINDS, KIND_LABEL, WAYS, OPTION_KINDS, OPTION_LABEL, VERSIONS, CLIP_SECS, HOOK_WORDS, DEFAULT_LIMIT_USD };
