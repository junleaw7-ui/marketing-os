// Ad film (15 Dec 2026, the owner's choice after watching three Douyin "AI
// ad film" tutorials, see memory project_ad-film-plan): a 15-second video
// (until 21 Dec 2026 in three versions; now one: the person picks one of
// three sketched openings, and Try another opening adds a test version)
// in three versions that share one body and have three different openings,
// to post as three test posts and keep the one that does best.
//
// Who does what:
// - Claude plans (the angle, 3 openings with their words on screen, 4 body
//   shots, and lines for the pictures the owner can choose from) and picks
//   the better of two pictures for each shot (it reads both files).
// - Gemini draws all shots small on one plan sheet, so the person, clothes,
//   place and light match; then each shot sharp, twice: its first moment and
//   its last one, when the action has happened (media.js drawPicture: the
//   product is placed on an empty picture first, or held by a hand and put
//   back over the drawn one). Gemini compares the first one with the real
//   product, and a bad one is drawn once more.
// - Kling (Higgsfield) or Gemini Omni moves each shot for 3 seconds from its
//   first picture to its last, so something really happens in every shot (17
//   Dec 2026: the owner found the earlier film was only zooms). Gemini then
//   says whether the clip moves and the label stayed right; one clip can be
//   made again.
// - ffmpeg joins them: shorter cuts, the hook on screen for 2 seconds, a
//   music bed at an even level, and a last screen with the owner's real logo
//   file (the AI never draws a logo).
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
const { cleanTopic } = require('./topic-clean');
const { stopped, STOPPED } = require('./runs');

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
const SIZES = ['close', 'medium', 'wide'];
const SIZE_WORDS = { close: 'Very close', medium: 'Medium distance', wide: 'Wide view of the whole place' };
const SIDES = ['middle', 'right', 'left'];
// A product photo smaller than this makes a blurry label in a 1080 x 1920 film.
const SHARP_PX = 900;
const ASK_WORDS = 7;
// With the last screen a clip of 3 seconds plays a little faster: an opening,
// 4 body shots and the screen are 15 seconds together.
const CARD_SECS = 2;
const CARD_HOOK_SECS = 2.5;
const CARD_BODY_SECS = [2.5, 2.5, 3, 2.5];
// Used when a plan gives no real action.
const DEFAULT_ACTION = 'A hand comes in, picks up the product and turns its front label to the camera.';
const DEFAULT_LIMIT_USD = 4;
const MAX_FILMS = 60;
const ID_RE = /^[a-f0-9]{12}$/;
const SHOT_RE = /^(h[0-2]|s[a-f0-9]{6})$/;
// Same as video-ideas.js: no prices, links, tags, promises or "best".
const BAD_LINE = [/\bRM\s?\d/i, /https?:|www\./i, /#\w/, /\b(guarantee[sd]?|cures?|cured|100%|permanent(ly)?|miracle|instant(ly)?|best|no\.?\s?1|number one)\b/i, /\bin \d+ (days?|weeks?|hours?)\b/i];

const clean = (v, max) => String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
// A note for the owner, cut at the end of a sentence (or a word) rather
// than in the middle of one ("…standing alone. In Pi").
function trimNote(v, max) {
  const t = clean(v, 4000);
  if (t.length <= max) return t;
  const cut = t.slice(0, max);
  const end = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('! '), cut.lastIndexOf('? '));
  return end > max * 0.4 ? cut.slice(0, end + 1) : `${cut.replace(/\s+\S*$/, '')}…`;
}
const LOOKS_RIGHT = 'Looks right next to your real product.';
const words = (s) => clean(s, 400).split(' ').filter(Boolean).length;
const squash = (s) => String(s || '').toLowerCase().normalize('NFKC').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const newId = () => crypto.randomBytes(6).toString('hex');
const shotId = () => `s${crypto.randomBytes(3).toString('hex')}`;
const PERSON_IN = /\b(wom[ae]n|m[ae]n|girl|boy|lad(y|ies)|person|people|someone|she|he|her|his|customer|stylist|mother|father|friend)\b/i;
// "Slow push in", "Pan": the camera moves, nothing in the picture does.
const CAMERA = /\b(push(es)?[- ]?in|pull(s)?[- ]?(out|back)|zoom\w*|pan(s|ning)?|tilt\w*|dolly|orbit\w*|camera|static|still|stays?|slow(ly)?|smooth(ly)?|gentle|gently|soft(ly)?|light|moves?|shifts?|across|over|around|left|right|in|out|up|down|towards?|the|a|and|to|of|on|product|bottle)\b/gi;
const onlyCamera = (line) => squash(String(line).replace(CAMERA, ' ')).split(' ').filter((w) => w.length > 2 || /[^\x00-\x7f]/.test(w)).length === 0;
const justAfter = (action) => `The moment just after this has happened: ${action}`;
const bad = (line) => BAD_LINE.some((re) => re.test(line));
const names = (line, competitors) => {
  const l = ` ${squash(line)} `;
  return (competitors || []).map(squash).filter((c) => c.length > 2).some((c) => l.includes(` ${c} `));
};

/* ---------------- Claude's plan ---------------- */

const KIND_SHOTS = {
  hero: 'Body shots show the product being used up close, by hands only, no faces: a hand puts it down on a wet surface, presses or opens it, the texture comes out into a palm, it is spread or rubbed, it is picked up and turned to the camera.',
  model: 'Body shots are a fashion-style shoot of one person who moves in every shot: walks in, turns so the hair swings, picks up the product, uses it, holds it up and smiles.',
  story: 'Body shots tell a tiny everyday story through what one person does: meets a small problem, reaches for the product, uses it with their hands, and gets on with the day. The same person in every shot.',
};

function planAsk({ kind, topic = '', angle = '', script = '', brand = '', product = '', context = '', competitors = [], previous = null, looks = [], choosing = false, hasModel = false }) {
  return [
    `You plan a ${CLIP_SECS * (1 + BODY)}-second vertical ad film (${KIND_LABEL[kind]}) for a small Malaysian business. Gemini will draw the first and the last moment of each shot, and an AI video model fills in the ${CLIP_SECS} seconds between them. There is no voice-over: the only words are the opening line on screen.`,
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
    `2. "hooks": ${OPENINGS} different openings. Each has "text" (the words on screen for the first 2 seconds, at most ${HOOK_WORDS} words, in the language the brand profile writes in), "shot" (what we see at the first moment, one sentence), "action" (the one thing that happens in ${CLIP_SECS} seconds, one sentence), "end" (what we see at the last moment, after the action, one sentence), "size" (close, medium or wide), "product" ("exact" when the product stands on its own at the first moment, "ai" when a hand already holds or uses it, "none" when it is not in the shot) and "person" (true when a person is in it). Make the ${OPENINGS} openings different kinds: a question, an everyday moment, who it is for, curious, how-to.`,
    `3. "shots": ${BODY} body shots, the same for all three versions. Each has "words" (what we see at the first moment: place, subject, light; one or two sentences), "action", "end", "size", "product" and "person", as above. ${KIND_SHOTS[kind]} Use all three sizes, never the same size twice in a row. At least one shot starts with the product on its own ("exact"), best the last one.`,
    'Every "action" is something a person, a hand, the product, water or foam really does, big enough to notice on a phone: press, pour, open, rub, pick up, put down, turn, walk in, hair swings. One action a shot, small enough to finish in 3 seconds. Never only a camera move, a zoom, or light that changes. "shot" and "words" are before the action and "end" is after it; "end" changes only what the action changed, and it must look clearly different. When "product" is exact it already stands there at the start, so a hand reaches in and presses, turns or picks it up. The front label faces the camera whenever the product is in view, and fingers do not cover it.',
    'All shots happen with the same person, clothes, place and light, unless the story needs one change of place.',
    // 20 Dec 2026: the person is picked from pictures after this plan (Let
    // me choose) or is the business's saved model. Clothes written here then
    // fought the picked person ("a lilac blouse" for a model in white).
    choosing || hasModel ? `The person is ${choosing ? 'picked by the owner from pictures after this plan' : 'the business\'s own model, from a photo'}: in "shot", "words" and "end" call them only "the woman", "the man" or "the person", with no age, hair, skin or clothes.` : '',
    `4. "ask": the words on the last screen, at most ${ASK_WORDS} words: what to do next, the way the brand profile says customers get in touch (for example "Message us to ask").`,
    `5. "options": lines for pictures the owner can choose from, ${LINES_PER_OPTION} of each, all different: "scene" (a place), "person" (${kind === 'hero' ? 'leave empty' : 'one adult: age, look, hair, clothes'}), "mood" (colour and light), "pose" (how the product is shown or held).`,
    '',
    'Rules: no prices, links, hashtags, discounts or results ("in 7 days", "cures", "100%", "best"); no fear or doctor claims; never name another business or brand; never say what the product does beyond what the brand profile and the topic say; describe only what can be seen. People are adults, dressed modestly for Malaysia.',
    'Answer with only this JSON: {"angle":"…","ask":"…","hooks":[{"text":"…","shot":"…","action":"…","end":"…","size":"medium","product":"none","person":true}],"shots":[{"words":"…","action":"…","end":"…","size":"close","product":"exact","person":false}],"options":{"scene":["…"],"person":["…"],"mood":["…"],"pose":["…"]}}',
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
  // What happens, how it ends, how close and where, for one shot.
  const moving = (s, i) => {
    const action = clean(s.action || s.motion, 240);
    const end = clean(s.end, 400);
    const real = action && !onlyCamera(action) && !names(action, competitors);
    const motion = real ? action : mode(s.product) === 'none' ? 'The person moves naturally: turns their head and lifts a hand.' : DEFAULT_ACTION;
    return {
      motion, end: real && end && !names(end, competitors) ? end : justAfter(motion),
      size: SIZES.includes(s.size) ? s.size : SIZES[i % 3], side: SIDES[i % 3],
    };
  };
  const seen = new Set();
  const hooks = [];
  for (const h of Array.isArray(j.hooks) ? j.hooks : []) {
    const t = clean(h && h.text, 120).replace(/^["“]|["”]$/g, '');
    const shot = clean(h && h.shot, 400);
    if (!ok(t) || words(t) > HOOK_WORDS || seen.has(squash(t)) || !shot || names(shot, competitors)) continue;
    seen.add(squash(t));
    hooks.push({ key: `h${hooks.length}`, text: t, words: shot, ...moving(h, hooks.length), product: mode(h.product), person: kind !== 'hero' && (typeof h.person === 'boolean' ? h.person : mode(h.product) === 'ai' || PERSON_IN.test(shot)) });
    if (hooks.length === OPENINGS) break;
  }
  if (hooks.length < OPENINGS) return { error: `The plan had fewer than ${OPENINGS} openings that can be used (each at most ${HOOK_WORDS} words, no promises, prices or other brands). Try again.` };
  const shots = [];
  for (const s of Array.isArray(j.shots) ? j.shots : []) {
    const w = clean(s && s.words, 400);
    if (!w || names(w, competitors)) continue;
    shots.push({ key: shotId(), words: w, ...moving(s, shots.length + 1), product: mode(s.product), person: kind === 'hero' ? false : Boolean(s.person) });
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
  const askLine = clean(j.ask, 80).replace(/^["“]|["”]$/g, '');
  return { ask: ok(askLine) && words(askLine) <= ASK_WORDS ? askLine : '', angle: ok(clean(j.angle, 300)) ? clean(j.angle, 300) : '', hooks, shots, lines: options };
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
  musicOf = () => '', logoOf = () => '', videoTools, log = () => {}, now = () => Date.now(), candidates = 2, pool = 3,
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
  // One film, one opening (21 Dec 2026, the owner's choice): the person picks
  // one of the three sketched openings and only that one is drawn, moved and
  // joined. "Try another opening" adds one more, as a test post. A film from
  // before keeps all three in use.
  const inUse = (f) => (Array.isArray(f.uses) ? f.hooks.filter((h) => f.uses.includes(h.key)) : f.hooks);
  const filmShots = (f) => [...inUse(f), ...f.shots];
  const labelOf = (f, key) => VERSIONS[Math.max(0, inUse(f).findIndex((h) => h.key === key))] || 'A';

  // A picture as the page shows it.
  function pic(b, id) {
    const it = id ? media.itemOf(b, id) : null;
    if (!it || !it.file) return null;
    return { id: it.id, url: `/media/file/${it.id}`, check: it.check, realProduct: it.realProduct, realNote: it.realNote || '', noProduct: Boolean(it.noProduct) };
  }
  const ticked = (p) => p && (p.check === 'ok' || p.check === 'real');

  // How the product is drawn (20 Dec 2026, the owner's choice after the first
  // paid test, where the pasted bottle looked stuck on): Natural, the default,
  // lets the AI draw it in the scene's light from the real photo; Exact label
  // pastes the real cut-out over it.
  // A film drawn before this switch (no productLook) has its product pasted.
  const natural = (f) => (f.productLook ? f.productLook === 'natural' : !allShots(f).some((s) => s.pick));
  function setProductLook(b, id, look) {
    const f = raw(b, id);
    if (!f) return { error: 'That film is gone.' };
    if (!['natural', 'exact'].includes(look)) return { error: 'Pick how your product is drawn.' };
    if ((natural(f) ? 'natural' : 'exact') !== look) {
      f.productLook = look;
      for (const s of allShots(f)) if (!s.clip && s.product !== 'none' && s.pick) s.stale = true;
    }
    save(b, f);
    return { film: view(b, f) };
  }
  // Clips are always made by Higgsfield (Kling 4.0), the owner's choice of 21 Dec 2026.
  const engineOf = () => 'kling';
  function setEngine(b, id, engine) {
    const f = raw(b, id);
    if (!f) return { error: 'That film is gone.' };
    if (!(media.engines ? media.engines() : []).some((e) => e.id === engine)) return { error: 'Pick who makes the clips.' };
    f.engine = engine;
    save(b, f);
    return { film: view(b, f) };
  }
  // A shot with an action has a last picture too; films from before 17 Dec
  // 2026 have none and stay as they are.
  const wantsEnd = (s) => Boolean(s.end);
  const needsDrawing = (s) => !s.clip && (!s.pick || s.stale || (wantsEnd(s) && (!s.endPick || s.endFrom !== s.pick)));
  const drew = (b, id, n) => { const f = raw(b, id); if (f) { f.drawn = (f.drawn || 0) + n; save(b, f); } };

  function estimate(b, f) {
    const engines = media.engines ? media.engines() : [];
    const engine = engineOf(f);
    const rate = media.rateUsd(engine) || 0;
    const pics = media.pictureUsd ? media.pictureUsd() : 0;
    const clips = inUse(f).length + f.shots.length;
    const left = filmShots(f).filter((s) => !s.clip).length;
    const usd = Math.round(clips * CLIP_SECS * rate * 100) / 100;
    const leftUsd = Math.round(left * CLIP_SECS * rate * 100) / 100;
    const limitUsd = read(b).limitUsd;
    return { clips, secs: clips * CLIP_SECS, usd, left, leftUsd, firstUsd: Math.round(CLIP_SECS * rate * 100) / 100, rateUsd: rate, limitUsd, over: usd > limitUsd, engine, engines, pictures: f.drawn || 0, picturesUsd: Math.round((f.drawn || 0) * pics * 100) / 100, pictureUsd: pics, picturesPerShot: 2 };
  }

  function view(b, f) {
    if (!f) return null;
    // Notes kept before 20 Dec 2026: "Looks right…" on a shot with no
    // product is dropped, and one cut at 160 letters loses its broken end.
    const why = (s) => (s.product === 'none' && s.why === LOOKS_RIGHT ? '' : String(s.why || '').length === 160 ? trimNote(s.why, 159) : s.why || '');
    const shot = (s) => ({ ...s, why: why(s), pick: pic(b, s.pick), endPic: s.endFrom === s.pick ? pic(b, s.endPick) : null, wantsEnd: wantsEnd(s), candidates: (s.candidates || []).map((c) => pic(b, c)).filter(Boolean), clip: Boolean(s.clip), clipUrl: s.clip ? `/films/${f.id}/clip/${s.key}` : '' });
    const used = new Set(inUse(f).map((h) => h.key));
    const hooks = f.hooks.map((h) => ({ ...shot(h), inUse: used.has(h.key), label: used.has(h.key) ? labelOf(f, h.key) : '', sketch: fs.existsSync(sketchFile(b, f.id, h.key)) ? `/films/${f.id}/sketch/${h.key}?v=${h.sketchAt || f.sheetAt || 0}` : '' }));
    const shots = f.shots.map(shot);
    const missing = [...hooks.filter((h) => h.inUse), ...shots].filter((s) => !s.clip && (!s.pick || (s.wantsEnd && !s.endPic))).length;
    const unchecked = 0;
    const options = {};
    for (const k of OPTION_KINDS) options[k] = (f.options[k] || []).map((o) => ({ ...o, pic: pic(b, o.mediaId) }));
    return {
      id: f.id, postId: f.postId, ideaId: f.ideaId, canBack: canBack(f), ...(f.backFrom && f.backFrom.sig === sigOf(f) ? { forwardTo: f.backFrom.stage } : {}), productId: f.productId, kind: f.kind, kindLabel: KIND_LABEL[f.kind], way: f.way, topic: f.topic, angle: f.angle, ask: f.ask || '', smallPhoto: f.smallPhoto || '',
      productLook: natural(f) ? 'natural' : 'exact', stage: f.stage, chooseAt: f.chooseAt, choices: f.choices, options, lines: f.lines, music: f.music, episode: f.episode || 1, parentId: f.parentId || '',
      hooks, shots, missing, unchecked, ready: missing === 0, opening: f.opening || '', spare: f.hooks.filter((h) => !used.has(h.key)).length,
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
    const size = media.photoSize ? await media.photoSize(b, productId).catch(() => null) : null;
    step('Planning the film');
    const prompt = planAsk({
      kind, topic, angle, script, brand: brandOf(b), product: product.title || '', context: contextOf(b), competitors: competitorsOf(b), previous,
      looks: lk.looks.slice(0, 6), choosing: way === 'choose', hasModel: Boolean(modelId || (kind !== 'hero' && lk.model)),
    });
    let text;
    try { text = await ask(prompt, 'ad-film-plan', b); } catch (err) { return { error: `The plan could not be written: ${err.message}` }; }
    const plan = readFilmPlan(text, { kind, competitors: competitorsOf(b) });
    if (plan.error) return plan;
    const film = {
      id: newId(), postId: clean(postId, 40), ideaId: clean(ideaId, 40), kind, way, topic: clean(topic, 300), angle: plan.angle || clean(angle, 300), ask: plan.ask, script: clean(script, 2000),
      productId, productLook: 'natural', hooks: plan.hooks, shots: plan.shots, lines: plan.lines, options: {}, choices: choices || {},
      modelId: modelId || (kind !== 'hero' && lk.model ? lk.model.mediaId : ''), music: 'calm', episode, parentId,
      stage: way === 'choose' ? 'choose' : 'opening', chooseAt: way === 'choose' ? firstOption(kind, choices) : '', uses: [],
      ...(size && Math.min(size.w, size.h) < SHARP_PX ? { smallPhoto: `${size.w} × ${size.h}` } : {}),
      versions: [], createdAt: now(),
    };
    save(b, film);
    log(`[film] ${b || 'marketing-os'} ${film.id} started ${kind} ${way}${parentId ? ` episode ${episode} of ${parentId}` : ''}`);
    if (way === 'choose') return { film: view(b, film) };
    return sketchOpenings(b, film.id, step);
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
    // Pictures to choose from cost the same as the shots: count them in
    // the cost box too (20 Dec 2026: 16 of them were left out).
    fresh.drawn = (fresh.drawn || 0) + made.length;
    save(b, fresh);
    return { film: view(b, fresh) };
  }
  function optionDraw(f, what, line, scene) {
    const base = { aspect: '9:16', title: `${OPTION_LABEL[what]}: ${line}`.slice(0, 80), meta: { film: f.id, filmText: line } };
    if (what === 'scene') return { ...base, prompt: `A photo-real place for an ad film, no people, no products: ${line}. Vertical framing, premium ad look.` };
    if (what === 'person') return { ...base, prompt: `A photo-real portrait of one adult for an ad film: ${line}. Waist up, looking slightly off camera, soft light, plain background.`, meta: { ...base.meta, role: 'model' } };
    if (what === 'mood') return { ...base, prompt: `${scene ? `The place: ${scene}. ` : ''}Show this mood and light: ${line}. No people, no products. Photo-real, premium ad look.`, refs: f.choices.scene && f.choices.scene.mediaId ? [f.choices.scene.mediaId] : [] };
    // With a picked person (Your model), a hand or a person in the pose is
    // that person, so the owner sees the film's own face (20 Dec 2026).
    const refs = [f.modelId, f.choices.scene && f.choices.scene.mediaId].filter(Boolean);
    return {
      ...base, productId: f.productId, productMode: natural(f) || /hand|hold|apply|use|pour|spray|comb|brush/i.test(line) ? 'ai' : 'exact', pasteBack: !natural(f), refs,
      prompt: `How the product is shown: ${line}. ${scene ? `Place: ${scene}.` : 'Plain soft background.'}${f.modelId ? ' If a person or a hand is in it, it is the person in the person picture, with the same face, hair and clothes.' : ''} Photo-real, premium ad look.`,
    };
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
    if (!next) f.stage = 'opening';
    save(b, f);
    return { film: view(b, f), keepModel: keepModel && what === 'person' && Boolean(mediaId) };
  }
  // Back to a choice already made (the stepper's earlier steps).
  function chooseAgain(b, id, what) {
    const f = raw(b, id);
    if (!f) return { error: 'That film is gone.' };
    if (!optionOrder(f.kind).includes(what) || !['choose', 'opening', 'board'].includes(f.stage) || inUse(f).some((h) => h.pick)) return { error: 'That can no longer be changed here.' };
    Object.assign(f, { stage: 'choose', chooseAt: what });
    save(b, f);
    return { film: view(b, f) };
  }

  /* ----- the storyboard ----- */
  function editShot(b, id, key, { text, words: w, motion, product, person } = {}) {
    const f = raw(b, id);
    if (!f) return { error: 'That film is gone.' };
    if (!['opening', 'board', 'stop', 'frames'].includes(f.stage)) return { error: 'The clips are made: start the next episode to change shots.' };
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
    if (motion !== undefined) {
      const t = clean(motion, 240);
      if (!t) return { error: 'Say what happens in the shot.' };
      if (onlyCamera(t)) return { error: 'Say what a person, a hand or the product does, for example "she presses the pump once". A camera move alone looks like a photo.' };
      // The old ending no longer fits: the new action says how it ends.
      if (t !== s.motion) { s.motion = t; s.end = justAfter(t); s.endPick = ''; }
    }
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
    f.shots.push({ key: shotId(), words: t, motion: DEFAULT_ACTION, end: justAfter(DEFAULT_ACTION), size: SIZES[f.shots.length % 3], side: SIDES[f.shots.length % 3], product: PRODUCT_MODES.includes(product) ? product : 'exact', person: f.kind !== 'hero' && Boolean(person) });
    save(b, f);
    return { film: view(b, f) };
  }

  /* ----- pictures for every shot ----- */
  function framePrompt(f, s) {
    const c = f.choices || {};
    return [
      `A vertical frame from a ${KIND_LABEL[f.kind].toLowerCase()} ad film, photo-real, like a still from a premium commercial.`,
      s.size ? `${SIZE_WORDS[s.size]}.` : '',
      s.words,
      s.end ? `This is the first moment, just before this happens: ${s.motion}` : '',
      c.scene && c.scene.text ? `Place: ${c.scene.text}.` : '',
      c.mood && c.mood.text ? `Mood and light: ${c.mood.text}.` : '',
      s.product !== 'none' && c.pose && c.pose.text && s.product === 'ai' ? `How the product is shown: ${c.pose.text}.` : '',
      s.person ? (f.modelId ? 'The person is the one in the person picture, with the same face, hair and clothes; where the words above name other clothes or looks, the person picture wins.' : c.person && c.person.text ? `The person: ${c.person.text}.` : '') : (s.product === 'ai' || s.end ? 'Only hands if any, no face.' : 'No people.'),
      s.key.startsWith('h') ? 'Keep the lower third of the picture calm: words go there.' : '',
      s.note ? `The owner asked for this change: ${s.note}` : '',
      s.refId ? 'Use the owner\'s added picture as the guide for how it should look.' : '',
    ].filter(Boolean).join(' ');
  }
  const sketchFile = (b, id, key) => path.join(filmDir(b, id), `sketch-${key}.jpg`);
  // All shots small on one sheet first (3 by 3), so the person, clothes,
  // place and light are the same in every shot. Each cell then guides its
  // own sharp picture. Without a sheet the shots are drawn on their own.
  async function drawSheet(b, f, { again = false } = {}) {
    const shots = allShots(f).slice(0, 9);
    if (!videoTools.cell || (!again && shots.some((s) => s.pick))) return;
    const c = f.choices || {};
    const sheet = path.join(filmDir(b, f.id), 'sheet.jpg');
    const out = await media.drawPicture(b, {
      prompt: [
        'A film plan sheet: one picture cut into a grid of 3 columns and 3 rows, nine equal upright panels that touch, with no gaps, borders, numbers or words.',
        'Every panel is a photo-real still from the same ad film: exactly the same person with the same face, hair and clothes, the same product, the same light and colours.',
        c.scene && c.scene.text ? `Place: ${c.scene.text}.` : '', c.mood && c.mood.text ? `Mood and light: ${c.mood.text}.` : '',
        f.modelId ? 'The person is the one in the person picture, same face, hair and clothes in every panel, whatever clothes the panels below name.' : c.person && c.person.text ? `The person: ${c.person.text}.` : '',
        ...Array.from({ length: 9 }, (_, i) => (shots[i] ? `Panel ${i + 1} (${(SIZE_WORDS[shots[i].size] || 'medium').toLowerCase()}): ${clean(shots[i].words, 170)}` : `Panel ${i + 1}: the product alone.`)),
      ].filter(Boolean).join(' '),
      aspect: '9:16', productId: f.productId, productMode: 'ai', refs: [f.modelId, c.scene && c.scene.mediaId].filter(Boolean), title: 'Plan sheet', saveTo: sheet,
    });
    if (out.error) { log(`[film] plan sheet failed: ${out.error}`); return; }
    drew(b, f.id, 1);
    for (const [i, s] of shots.entries()) {
      try { await videoTools.cell(sheet, sketchFile(b, f.id, s.key), i); } catch (err) { log(`[film] plan sheet cut failed: ${err.message}`); return; }
    }
    const g = raw(b, f.id);
    if (g) { g.sheetAt = now(); save(b, g); }
  }

  /* ----- the opening: three sketches on one picture, the person picks one ----- */
  async function sketchOpenings(b, id, step = () => {}) {
    const f = raw(b, id);
    if (!f) return { error: 'That film is gone.' };
    step('Sketching three openings on one picture');
    await drawSheet(b, f, { again: true });
    const g = raw(b, id);
    if (!f.hooks.some((h) => fs.existsSync(sketchFile(b, id, h.key)))) {
      g.error = 'The sketches could not be drawn. Try again.';
      save(b, g);
      return { error: g.error, film: view(b, g) };
    }
    g.error = '';
    save(b, g);
    // Do it for me: the AI takes the first opening and draws on.
    if (g.way === 'auto') return pickOpening(b, id, g.hooks[0].key, step);
    return { film: view(b, g) };
  }
  // Three new openings in place of the old ones (Show me 3 others).
  async function otherOpenings(b, id, step = () => {}) {
    const f = raw(b, id);
    if (!f) return { error: 'That film is gone.' };
    if (f.stage !== 'opening') return { error: 'The opening is picked already.' };
    const product = media.itemOf(b, f.productId) || {};
    step('Writing three other openings');
    let text;
    try {
      text = await ask(planAsk({ kind: f.kind, topic: f.topic, angle: f.angle, script: f.script, brand: brandOf(b), product: product.title || '', context: contextOf(b), competitors: competitorsOf(b), previous: { angle: f.angle, hook: f.hooks.map((h) => h.text).join(' / ') } }), 'ad-film-plan', b);
    } catch (err) { return { error: `The openings could not be written: ${err.message}` }; }
    const plan = readFilmPlan(text, { kind: f.kind, competitors: competitorsOf(b) });
    if (plan.error) return plan;
    const g = raw(b, id);
    g.hooks = plan.hooks;
    save(b, g);
    return sketchOpenings(b, id, step);
  }
  // One sketch drawn again with the person's change (and their picture).
  async function changeSketch(b, id, key, { note = '', refId = '' } = {}, step = () => {}) {
    const f = raw(b, id);
    if (!f) return { error: 'That film is gone.' };
    const s = f.hooks.find((h) => h.key === key);
    if (!s) return { error: 'Pick an opening.' };
    const t = clean(note, 300);
    if (!t && !refId) return { error: 'Say what should change, or add a picture.' };
    if (refId && !media.itemOf(b, refId)) return { error: 'That picture is gone.' };
    step('Drawing that opening again');
    Object.assign(s, { note: t, refId: refId || '' });
    const out = await media.drawPicture(b, {
      prompt: `A small sketch-like still for an ad film opening. ${framePrompt(f, s)}`, aspect: '9:16', productId: s.product === 'none' ? '' : f.productId, productMode: 'ai',
      refs: [refId, f.modelId].filter(Boolean), title: 'Opening sketch', saveTo: sketchFile(b, id, key),
    });
    if (out.error) return out;
    const g = raw(b, id);
    const live = g.hooks.find((h) => h.key === key);
    Object.assign(live, { note: t, refId: refId || '', sketchAt: now() });
    g.drawn = (g.drawn || 0) + 1;
    save(b, g);
    return { film: view(b, g) };
  }
  // The person's pick: only this opening is drawn and moved.
  async function pickOpening(b, id, key, step = () => {}) {
    const f = raw(b, id);
    if (!f) return { error: 'That film is gone.' };
    if (!f.hooks.some((h) => h.key === key)) return { error: 'Pick an opening.' };
    Object.assign(f, { uses: [key], opening: key, stage: 'board' });
    save(b, f);
    return drawFrames(b, id, step);
  }
  // A picture's name: the film's title, short enough that ": opening A" or
  // ": shot, last moment" always fits, with no competitor name or phone
  // number in it (22 Dec 2026: a long title cut the ending off every name).
  function filmName(b, f) {
    let names = [];
    try { names = (competitorsOf(b) || []).map((c) => (typeof c === 'string' ? c : c && c.name)).filter(Boolean); } catch (err) { names = []; }
    const t = cleanTopic(f.topic || '', names).topic || 'Ad film';
    return t.length > 48 ? `${t.slice(0, 48).replace(/\s+\S*$/, '')}…` : t;
  }
  const shotName = (s) => (s.key.startsWith('h') ? `opening ${'ABC'[Number(s.key.slice(1))] || ''}`.trim() : 'shot');
  // The last moment of a shot, drawn from its first one.
  async function drawEnd(b, f, s) {
    const out = await media.drawPicture(b, {
      prompt: `The last moment of the shot: ${s.end}`, after: `${s.motion} ${s.end}`, aspect: '9:16', base: s.pick, productId: s.product === 'none' ? '' : f.productId, pasteBack: !natural(f),
      // The film's person (20 Dec 2026: an end picture with only "a hand" in its
      // start drew a different woman): anyone who comes in is Your model.
      refs: f.modelId ? [f.modelId] : [],
      title: `${filmName(b, f)}: ${shotName(s)}, last moment`.slice(0, 80),
      meta: { film: f.id, filmShot: s.key, filmEnd: true, postId: f.postId },
    });
    if (out.item) drew(b, f.id, 1);
    return out;
  }
  async function drawOne(b, f, s, n = 0) {
    const c = f.choices || {};
    return media.drawPicture(b, {
      prompt: framePrompt(f, s), aspect: '9:16',
      productId: s.product === 'none' ? '' : f.productId, productMode: s.product === 'ai' || natural(f) ? 'ai' : 'exact', pasteBack: !natural(f),
      ...(s.size ? { look: { size: s.size, side: s.side || 'middle' } } : {}),
      ...(!s.stale && fs.existsSync(sketchFile(b, f.id, s.key)) ? { sketch: sketchFile(b, f.id, s.key) } : {}),
      refs: [s.refId || '', s.person && f.modelId ? f.modelId : '', c.scene && c.scene.mediaId ? c.scene.mediaId : ''].filter(Boolean),
      title: `${filmName(b, f)}: ${shotName(s)}${n ? ` (${n + 1})` : ''}`.slice(0, 80),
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
      if (Number.isInteger(n) && n >= 1 && n <= items.length) return { pick: items[n - 1].id, why: trimNote(j.why, 200) };
    } catch (err) { log(`[film] pick failed: ${err.message}`); }
    return { pick: fallback, why: '' };
  }
  // One shot: its first picture, looked at by Gemini and drawn once more when
  // something is wrong (the better of the two is kept), then its last one.
  // Returns why it stopped, or ''.
  async function drawShot(b, id, key) {
    const f = raw(b, id);
    const s = shotOf(f, key);
    if (!s) return '';
    if (!s.pick || s.stale) {
      const ids = [];
      let why = '';
      for (let n = 0; n < Math.max(1, candidates); n++) {
        if (n && stopped()) break;
        const out = await drawOne(b, f, s, n);
        if (out.error) { if (!ids.length) return out.error; break; }
        drew(b, id, 1);
        ids.push(out.item.id);
        const seen = media.checkFrame ? await media.checkFrame(b, { id: out.item.id, productId: s.product === 'none' ? '' : f.productId, words: s.words }) : { ok: false };
        // "Looks right next to your real product" only means something when
        // the product is in the shot.
        if (!seen || seen.ok) { why = seen && s.product !== 'none' ? LOOKS_RIGHT : ''; break; }
        log(`[film] ${id} ${key} picture ${n + 1}: ${seen.why || 'not good enough'}`);
      }
      const last = ids[ids.length - 1];
      const best = why || ids.length < 2 ? { pick: last, why } : await pickBest(b, f, s, ids);
      const g = raw(b, id);
      const live = shotOf(g, key);
      if (!live) return '';
      Object.assign(live, { candidates: [...ids, ...(live.candidates || [])].slice(0, 6), pick: best.pick, why: best.why, stale: false });
      save(b, g);
    }
    return drawEndOf(b, id, key);
  }
  async function drawEndOf(b, id, key) {
    const f = raw(b, id);
    const s = shotOf(f, key);
    if (!s || !wantsEnd(s) || (s.endPick && s.endFrom === s.pick)) return '';
    const from = s.pick;
    const out = await drawEnd(b, f, s);
    if (out.error) return out.error;
    const g = raw(b, id);
    const live = shotOf(g, key);
    if (live) { Object.assign(live, { endPick: out.item.id, endFrom: from }); save(b, g); }
    return '';
  }
  async function drawFrames(b, id, step = () => {}) {
    let f = raw(b, id);
    if (!f) return { error: 'That film is gone.' };
    if (!['board', 'frames', 'stop'].includes(f.stage)) return { error: 'Choose the pictures first.' };
    f.stage = 'frames'; f.error = '';
    save(b, f);
    const todo = filmShots(f).filter(needsDrawing).map((s) => s.key);
    if (todo.length > 2 && !f.sheetAt) { step('Planning all the shots together on one sheet'); await drawSheet(b, f); }
    let done = 0;
    let error = '';
    const queue = todo.slice();
    const say = () => step(`Drawing the first and last moment of each shot (${done} of ${todo.length} done)`);
    async function worker() {
      while (queue.length && !error) {
        // Stopped: the shots not started yet are not drawn (nothing paid).
        if (stopped()) { error = STOPPED; break; }
        const key = queue.shift();
        const why = await drawShot(b, id, key);
        if (why) error = error || why; else { done += 1; say(); }
      }
    }
    say();
    await Promise.all(Array.from({ length: Math.min(pool, todo.length) }, worker));
    if (error) { f = raw(b, id); f.error = error; f.stage = 'stop'; save(b, f); return { error, film: view(b, f) }; }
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
    drew(b, id, 1);
    const g = raw(b, id);
    const live = shotOf(g, key);
    Object.assign(live, { candidates: [r.item.id, ...(live.candidates || [])].slice(0, 6), pick: r.item.id, why: '', stale: false });
    save(b, g);
    step('Drawing how it ends');
    const why = await drawEndOf(b, id, key);
    return why ? { error: why, film: view(b, raw(b, id)) } : { film: view(b, raw(b, id)) };
  }
  // The storyboard's box: one shot or all of them drawn again with the
  // person's words (and their picture).
  async function changeShots(b, id, { key = '', note = '', refId = '' } = {}, step = () => {}) {
    const f = raw(b, id);
    if (!f) return { error: 'That film is gone.' };
    if (!['board', 'stop', 'frames'].includes(f.stage)) return { error: 'The clips are made: start the next episode to change shots.' };
    const t = clean(note, 300);
    if (!t && !refId) return { error: 'Say what should change, or add a picture.' };
    if (refId && !media.itemOf(b, refId)) return { error: 'That picture is gone.' };
    const list = key ? [shotOf(f, key)].filter(Boolean) : filmShots(f);
    if (!list.length) return { error: 'That shot is gone.' };
    if (list.some((s) => s.clip)) return { error: 'That shot\'s clip is made already.' };
    for (const s of list) Object.assign(s, { note: t, refId: refId || '', stale: true, endPick: '' });
    save(b, f);
    return drawFrames(b, id, step);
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
    if (v.missing) return 'Every shot needs its first and last picture. Draw the changed shots first.';
    return '';
  }
  async function makeClips(b, id, keys, step, again = false) {
    let f = raw(b, id);
    const out = filmDir(b, id);
    fs.mkdirSync(out, { recursive: true });
    let done = 0;
    const queue = keys.slice();
    const wait = 'about 4 minutes each';
    const errors = [];
    async function worker() {
      while (queue.length) {
        // Stopped: the clips not started yet are not made (nothing paid).
        if (stopped()) { errors.push(STOPPED); break; }
        const key = queue.shift();
        const s = shotOf(raw(b, id), key);
        if (!s || (s.clip && !again)) continue;
        try {
          const file = path.join(out, `${key}.mp4`);
          const endId = wantsEnd(s) && s.endFrom === s.pick ? s.endPick : '';
          // Only what happens: the first picture already shows the rest.
          await media.filmClip(b, { frameId: s.pick, endId, prompt: `${wantsEnd(s) ? `${s.motion} It ends like this: ${s.end}` : `${s.motion} ${s.words}`}${s.clipNote ? ` Change asked: ${s.clipNote}` : ''}`.slice(0, 500), secs: CLIP_SECS, out: file, engine: engineOf(f) });
          const seen = media.checkClip ? await media.checkClip(b, { file, productId: s.product === 'none' ? '' : f.productId, action: s.motion }).catch(() => null) : null;
          const g = raw(b, id);
          const live = shotOf(g, key);
          if (live) { live.clip = `${key}.mp4`; live.clipCheck = seen; live.clipAt = now(); save(b, g); }
          done += 1;
          step(`Moving the pictures (${done} of ${keys.length} clips, ${wait})`);
        } catch (err) { errors.push(err.message); }
      }
    }
    step(`Moving the pictures (0 of ${keys.length} clips, ${wait})`);
    await Promise.all(Array.from({ length: Math.min(pool, keys.length) }, worker));
    f = raw(b, id);
    if (errors.length) {
      f.error = errors.includes(STOPPED) ? STOPPED : `${errors.length} clip${errors.length === 1 ? '' : 's'} could not be made: ${errors[0]}`;
      save(b, f);
      return { error: f.error, film: view(b, f) };
    }
    f.error = '';
    save(b, f);
    return { film: view(b, f) };
  }
  // Back one step (22 Dec 2026, the owner's choice). Nothing drawn or made is
  // deleted: the step before shows again with what it had, and going on from
  // there works as before. First clip → Storyboard → Opening → the last
  // question of Let me choose. Not from Done: the film is on the post then,
  // and Change this film is the way back.
  function canBack(f) {
    return ['first', 'board', 'frames', 'stop'].includes(f.stage) || (f.stage === 'opening' && f.way === 'choose')
      || (f.stage === 'choose' && optionOrder(f.kind).indexOf(f.chooseAt) > 0);
  }
  // What the film holds, to tell whether anything changed after Back.
  const sigOf = (f) => JSON.stringify([f.hooks, f.shots, f.uses, f.opening, f.choices, f.clips]);
  function stepBack(b, id) {
    const f = raw(b, id);
    if (!f) return { error: 'That film is gone.' };
    const was = { stage: f.stage, chooseAt: f.chooseAt || '' };
    const sigBefore = sigOf(f);
    if (!canBack(f)) return { error: 'There is no step before this one.' };
    if (f.stage === 'first') f.stage = 'stop';
    else if (['board', 'frames', 'stop'].includes(f.stage)) f.stage = 'opening';
    else if (f.stage === 'opening' && f.way === 'choose') Object.assign(f, { stage: 'choose', chooseAt: optionOrder(f.kind).slice(-1)[0] });
    else if (f.stage === 'choose' && optionOrder(f.kind).indexOf(f.chooseAt) > 0) f.chooseAt = optionOrder(f.kind)[optionOrder(f.kind).indexOf(f.chooseAt) - 1];
    else return { error: 'There is no step before this one.' };
    // Several Backs in a row keep the first place, so Forward goes to where
    // the person was; after a change it starts again from here.
    if (!f.backFrom || f.backFrom.sig !== sigBefore) f.backFrom = { ...was, sig: '' };
    f.backFrom.sig = sigOf(f);
    f.error = '';
    save(b, f);
    return { film: view(b, f) };
  }
  // Forward again, free, only while nothing was changed after Back.
  function stepForward(b, id) {
    const f = raw(b, id);
    if (!f) return { error: 'That film is gone.' };
    const to = f.backFrom;
    delete f.backFrom;
    if (!to || to.sig !== sigOf(f)) { save(b, f); return { error: 'Something changed, so carry on from this step.', film: view(b, f) }; }
    Object.assign(f, { stage: to.stage, chooseAt: to.chooseAt });
    save(b, f);
    return { film: view(b, f) };
  }
  async function firstClip(b, id, step = () => {}) {
    const f = raw(b, id);
    if (!f) return { error: 'That film is gone.' };
    const why = readyError(b, f);
    if (why) return { error: why };
    const r = await makeClips(b, id, [inUse(f)[0].key], step);
    if (r.error) return r;
    const g = raw(b, id);
    g.stage = 'first';
    save(b, g);
    return { film: view(b, g) };
  }
  // One clip made again (it costs one clip). The old one stays until the new
  // one is there; finished versions are joined again with it.
  async function clipAgain(b, id, key, step = () => {}, { note = '' } = {}) {
    const f = raw(b, id);
    if (!f) return { error: 'That film is gone.' };
    const s = shotOf(f, key);
    if (!s || !s.clip) return { error: 'This shot has no clip yet.' };
    s.clipNote = clean(note, 300);
    save(b, f);
    const out = await makeClips(b, id, [key], step, true);
    if (out.error) return out;
    return f.stage === 'done' ? assemble(b, id, step) : { film: view(b, raw(b, id)) };
  }
  async function rest(b, id, step = () => {}) {
    const f = raw(b, id);
    if (!f) return { error: 'That film is gone.' };
    const why = readyError(b, f);
    if (why) return { error: why };
    const keys = filmShots(f).filter((s) => !s.clip).map((s) => s.key);
    if (keys.length) {
      const r = await makeClips(b, id, keys, step);
      if (r.error) return r;
    }
    return assemble(b, id, step);
  }
  // How long each shot stays on screen, and the last screen when there is a
  // logo or words for it.
  function cuts(f, card) {
    const hook = card ? CARD_HOOK_SECS : CLIP_SECS;
    const body = f.shots.map((s, i) => (card ? CARD_BODY_SECS[i % CARD_BODY_SECS.length] : CLIP_SECS));
    const last = card ? CARD_SECS : 0;
    return { hook, body, card: last, total: hook + body.reduce((t, n) => t + n, 0) + last };
  }
  // The three versions: opening A, B or C, then the same body; each with its
  // hook on screen, the music and the logo.
  async function assemble(b, id, step = () => {}) {
    const f = raw(b, id);
    if (!f) return { error: 'That film is gone.' };
    if (filmShots(f).some((s) => !s.clip)) return { error: 'Some clips are not made yet.' };
    const out = filmDir(b, id);
    step('Putting your film together');
    try {
      const music = musicOf(b, f.music) || '';
      const logo = logoOf(b) || '';
      const cut = cuts(f, Boolean(logo || f.ask));
      const norm = {};
      for (const s of filmShots(f)) {
        norm[s.key] = path.join(out, `${s.key}-n.mp4`);
        const secs = s.key.startsWith('h') ? cut.hook : cut.body[f.shots.indexOf(s)];
        await videoTools.shot(path.join(out, s.clip), norm[s.key], { secs, speed: CLIP_SECS / secs });
      }
      const card = cut.card ? [path.join(out, 'card-n.mp4')] : [];
      if (card.length) await videoTools.endCard(card[0], { logo, text: f.ask || '', secs: cut.card });
      const product = media.itemOf(b, f.productId) || {};
      const old = f.versions || [];
      const versions = [];
      const hooks = inUse(f);
      for (let v = 0; v < hooks.length; v++) {
        const joined = path.join(out, `v${VERSIONS[v]}-joined.mp4`);
        await videoTools.join([norm[hooks[v].key], ...f.shots.map((s) => norm[s.key]), ...card], joined);
        const mid = media.newId();
        const file = `${mid}.mp4`;
        const secs = cut.total;
        await videoTools.film(joined, path.join(dir(b), file), { hook: hooks[v].text, music, secs });
        fs.rmSync(joined, { force: true });
        media.register(b, {
          id: mid, kind: 'video', source: 'film', file, status: 'done', aspect: '9:16', seconds: secs,
          title: `${filmName(b, f)}${v ? ` (${VERSIONS[v]})` : ''}`.slice(0, 80), film: f.id, version: VERSIONS[v], hook: hooks[v].text,
          parentId: product.id || '', rootId: product.rootId || product.id || '', aiMade: true, check: 'ok', postId: f.postId,
        });
        versions.push({ label: VERSIONS[v], mediaId: mid, hook: hooks[v].text, postId: (old[v] && old[v].postId) || '' });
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
  // Try another opening: the next unused opening (with the person's change and
  // picture, if any) is drawn, moved and joined as a second version, which
  // becomes a test post.
  async function anotherOpening(b, id, { note = '', refId = '' } = {}, step = () => {}) {
    const f = raw(b, id);
    if (!f) return { error: 'That film is gone.' };
    if (f.stage !== 'done') return { error: 'Finish this film first.' };
    const spare = f.hooks.find((h) => !inUse(f).includes(h));
    if (!spare) return { error: 'All three openings are in use.' };
    if (refId && !media.itemOf(b, refId)) return { error: 'That picture is gone.' };
    Object.assign(spare, { note: clean(note, 300), refId: refId || '', stale: Boolean(spare.pick) });
    f.uses = [...inUse(f).map((h) => h.key), spare.key];
    save(b, f);
    step('Drawing the other opening');
    const why = await drawShot(b, id, spare.key);
    if (why) return { error: why, film: view(b, raw(b, id)) };
    const r = await makeClips(b, id, [spare.key], step);
    if (r.error) return r;
    return assemble(b, id, step);
  }
  function setVersionPost(b, id, label, postId) {
    const f = raw(b, id);
    const v = f && (f.versions || []).find((x) => x.label === label);
    if (!v) return;
    v.postId = postId;
    save(b, f);
  }
  function setAsk(b, id, text) {
    const f = raw(b, id);
    if (!f) return { error: 'That film is gone.' };
    const t = clean(text, 80);
    if (words(t) > ASK_WORDS) return { error: `Words on the last screen: at most ${ASK_WORDS} words.` };
    if (t && (bad(t) || names(t, competitorsOf(b)))) return { error: 'Leave out prices, links, hashtags, promises and other businesses.' };
    f.ask = t;
    save(b, f);
    return { film: view(b, f) };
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
    filmShots(f).forEach((s, i) => {
      if (!s.clip) return;
      const p = path.join(filmDir(b, id), s.clip);
      if (fs.existsSync(p)) files.push({ name: `clips/${String(i + 1).padStart(2, '0')}-${s.key.startsWith('h') ? `opening-${labelOf(f, s.key)}` : 'shot'}.mp4`, buf: fs.readFileSync(p) });
    });
    for (const v of f.versions || []) {
      const it = media.itemOf(b, v.mediaId);
      if (it && it.file && fs.existsSync(path.join(dir(b), it.file))) files.push({ name: `version-${v.label}.mp4`, buf: fs.readFileSync(path.join(dir(b), it.file)) });
    }
    const words = [
      `${KIND_LABEL[f.kind]}: ${f.topic}`, f.angle ? `Angle: ${f.angle}` : '', '',
      ...inUse(f).map((h, i) => `Opening ${VERSIONS[i]} (words on screen, 0-2 s): ${h.text}\n  ${h.words}`), '',
      ...f.shots.map((s, i) => `Shot ${i + 1}: ${s.words}\n  ${s.motion}`),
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
      previous: { angle: f.angle, hook: (inUse(f)[v] || inUse(f)[0] || f.hooks[0]).text }, topic: f.topic,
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
  function sketchPath(b, id, key) {
    const f = raw(b, id);
    if (!f || !SHOT_RE.test(String(key))) return null;
    const p = sketchFile(b, id, key);
    return fs.existsSync(p) ? p : null;
  }
  function byPost(b, postId) { return read(b).films.find((f) => f.postId === postId) || null; }

  return {
    list, get, limit, setLimit, looks, saveLook, removeLook, makeModel, start, drawOptions, choose, chooseAgain,
    editShot, moveShot, dropShot, addShot, drawFrames, redo, pick, estimate: (b, id) => (raw(b, id) ? estimate(b, raw(b, id)) : null),
    firstClip, rest, clipAgain, setEngine, setProductLook, setAsk, assemble, setVersionPost, setMusic, zip, clipFile, episodeOf, remove, byPost,
    sketchOpenings, otherOpenings, changeSketch, pickOpening, changeShots, anotherOpening, sketchPath, stepBack, stepForward,
  };
}

module.exports = { createFilms, planAsk, trimNote, readFilmPlan, onlyCamera, zipStore, KINDS, KIND_LABEL, WAYS, OPTION_KINDS, OPTION_LABEL, VERSIONS, CLIP_SECS, HOOK_WORDS, DEFAULT_LIMIT_USD };
