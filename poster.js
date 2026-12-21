// Posters and carousels (21 Dec 2026, the owner's choice: "words and price on
// the picture", "every size" and "carousel" first).
//
// The browser draws them (public/poster-editor.js): a photo, or a plain
// brand colour, with a headline, a short line, a price and the real logo, at
// the size of the app the post is for. No image model draws a letter, so
// words and prices come out exactly as typed. The server here only checks
// and keeps what was drawn:
// - a price must be one of the Shop's prices, word for word, else it is
//   refused (the no-go list: never a price the business did not give);
// - the words go through the brand check, and the warnings come back;
// - a poster made on an AI photo stays marked as made with AI.
//
// A carousel is 2 to 10 slides. On the owner's click Claude writes each
// slide's words (a headline and a line) from the post's own words, the brand
// profile, the checked Library and what customers ask about. Fixed rules
// then keep them honest: a number not in those sources becomes "–", a slide
// that promises a result or a cure is dropped, and the lengths are cut.
// Posting it as one carousel on Facebook and Instagram is the publisher's
// (connectors/meta-post).
const { PROMISE } = require('./fit-check');

const ASPECTS = { '4:5': [1080, 1350], '1:1': [1080, 1080], '9:16': [1080, 1920], '3:4': [1080, 1440] };
const LAYOUTS = ['promo', 'new', 'tips', 'plain'];
const MAX_SLIDES = 10;
const MAX_BYTES = 8 * 1024 * 1024; // Instagram's photo limit
const LIMITS = { headline: 60, line: 120, price: 60 };

const clean = (v, max) => String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
const norm = (s) => String(s || '').toLowerCase().replace(/\s+/g, '');

function cleanWords(w) {
  const o = w && typeof w === 'object' ? w : {};
  return { headline: clean(o.headline, LIMITS.headline), line: clean(o.line, LIMITS.line), price: clean(o.price, LIMITS.price) };
}

// '' when the price may go on the picture, else why not.
function priceProblem(price, products = []) {
  if (!price) return '';
  const known = products.map((p) => clean(p.price, LIMITS.price)).filter(Boolean);
  if (!known.length) return 'Add the price to the Shop first: only Shop prices go on a picture.';
  return known.some((k) => norm(k) === norm(price)) ? '' : 'That price is not in the Shop. Pick it from the list, or change it in the Shop first.';
}

function sniff(buf) {
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  if (buf.length > 8 && buf.slice(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  return '';
}

// One drawn picture from the page: { buf, ext } or { error }.
function readPicture(base64) {
  if (typeof base64 !== 'string' || !base64) return { error: 'Nothing was drawn.' };
  const buf = Buffer.from(base64.replace(/^data:image\/\w+;base64,/, ''), 'base64');
  if (!buf.length) return { error: 'Nothing was drawn.' };
  if (buf.length > MAX_BYTES) return { error: 'The picture is over 8 MB.' };
  const ext = sniff(buf);
  return ext ? { buf, ext } : { error: 'The picture must be a JPG or PNG.' };
}

function buildSlidesAsk({ count, topic = '', words = '', brand = '', library = '', context = '', business = 'the business', language = '' }) {
  return [
    `Write the words for a carousel post of ${count} slides for ${business}. People swipe through the slides on Instagram or Facebook.`,
    topic ? `The post is about: ${topic}` : '',
    'Slide 1 makes people stop and swipe (a question or a plain promise of what they will learn, never of a result). The middle slides each give one useful, true point. The last slide says what to do next (message us, see the Shop).',
    'Rules: use only facts from the post, the brand profile and the Library below. Never promise a result, a cure or a time ("in 7 days"), make no medical claim, name no competitor, and give no price, number or discount that is not written below. Plain words, no jargon.',
    language ? `Write in ${language}.` : 'Write in the language the post is written in.',
    '',
    words ? `The post's own words:\n"""\n${String(words).replace(/"""/g, '"').slice(0, 1500)}\n"""` : '',
    `Brand profile (start):\n${String(brand || '').slice(0, 2000)}`,
    String(library || '').slice(0, 2500),
    context ? `What the business's records show (background only):\n${String(context).slice(0, 1500)}` : '',
    '',
    `Answer with one JSON array of exactly ${count} objects only: [{"headline":"at most 7 words","line":"at most 16 words, or empty"}]`,
  ].filter((l) => l !== '').join('\n');
}

// The model's slides, kept honest by fixed rules. null when none can be used.
function readSlides(raw, { count = 5, sources = '' } = {}) {
  const s = String(raw || '');
  const a = s.indexOf('[');
  const b = s.lastIndexOf(']');
  let list = null;
  if (a >= 0 && b > a) { try { list = JSON.parse(s.slice(a, b + 1)); } catch (err) { list = null; } }
  if (!Array.isArray(list)) return null;
  const pool = String(sources || '').toLowerCase().replace(/[\s,]/g, '');
  const numbers = (t) => t.replace(/\d+(?:[.,]\d+)*%?/g, (n) => (pool.includes(n.replace(/,/g, '').toLowerCase()) ? n : '–'));
  const out = [];
  for (const o of list) {
    if (!o || typeof o !== 'object') continue;
    const headline = numbers(clean(o.headline, LIMITS.headline).replace(/\[NEED:[^\]]*\]/gi, '').trim());
    const line = numbers(clean(o.line, LIMITS.line).replace(/\[NEED:[^\]]*\]/gi, '').trim());
    if (!headline) continue;
    if (PROMISE.test(`${headline} ${line}`)) continue;
    out.push({ headline, line });
    if (out.length >= Math.min(count, MAX_SLIDES)) break;
  }
  return out.length >= 2 ? out : null;
}

function createPosters({ media, library, brandCheck, now = () => Date.now() }) {
  const fs = require('fs');
  const path = require('path');

  // The photo a poster was drawn on: one of the business's own, usable.
  function sourceOf(business, from) {
    if (!from) return { src: null };
    const src = media.itemOf(business, String(from));
    if (!src || src.kind !== 'photo' || !src.file) return { error: 'Pick one of your photos.' };
    if (src.check !== 'real' && src.check !== 'ok') return { error: 'That photo can\'t be used yet.' };
    return { src };
  }
  const isAi = (src) => Boolean(src && (src.source === 'gemini' || src.ai));

  function keep(business, buf, ext, fields) {
    const id = media.newId();
    const dir = media.dirFor(business);
    fs.mkdirSync(dir, { recursive: true });
    const file = `${id}.${ext}`;
    fs.writeFileSync(path.join(dir, file), buf);
    return media.register(business, { id, kind: 'photo', file, check: fields.ai ? 'ok' : 'real', ...(fields.ai ? { checkedAt: now() } : {}), ...fields });
  }

  function check(business, list) {
    const products = (library.get(business).products || []);
    for (const w of list) {
      const why = priceProblem(w.price, products);
      if (why) return { error: why };
    }
    const text = list.map((w) => [w.headline, w.line, w.price].filter(Boolean).join('\n')).join('\n\n');
    let warnings = [];
    try { warnings = text ? brandCheck({ preview: text, business, action: '', summary: 'Words on a picture', brief: '' }) || [] : []; } catch (err) { warnings = []; }
    return { warnings };
  }

  // One poster: the drawn picture, its words, the photo it was drawn on.
  function savePoster(business, body = {}) {
    const pic = readPicture(body.base64);
    if (pic.error) return pic;
    const aspect = ASPECTS[body.aspect] ? body.aspect : '4:5';
    const layout = LAYOUTS.includes(body.layout) ? body.layout : 'promo';
    const words = cleanWords(body.words);
    const s = sourceOf(business, body.from);
    if (s.error) return s;
    const c = check(business, [words]);
    if (c.error) return c;
    const item = keep(business, pic.buf, pic.ext, {
      source: 'poster', title: clean(`Poster: ${words.headline || 'no words'} (${aspect})`, 80),
      aspect, layout, words, ...(s.src ? { from: s.src.id } : {}), ai: isAi(s.src),
      ...(body.taskId ? { postId: clean(body.taskId, 80) } : {}),
    });
    return { item, warnings: c.warnings };
  }

  // A carousel: every slide is kept as its own picture, and the set as one
  // item (its file is the first slide) that a post can hold.
  function saveCarousel(business, body = {}) {
    const slides = Array.isArray(body.slides) ? body.slides : [];
    if (slides.length < 2) return { error: 'A carousel needs at least 2 slides.' };
    if (slides.length > MAX_SLIDES) return { error: `A carousel holds at most ${MAX_SLIDES} slides.` };
    const aspect = ASPECTS[body.aspect] ? body.aspect : '4:5';
    const layout = LAYOUTS.includes(body.layout) ? body.layout : 'tips';
    const pics = slides.map((x) => readPicture(x && x.base64));
    const bad = pics.findIndex((p) => p.error);
    if (bad >= 0) return { error: `Slide ${bad + 1}: ${pics[bad].error}` };
    const words = slides.map((x) => cleanWords(x && x.words));
    const froms = slides.map((x) => sourceOf(business, x && x.from));
    const badFrom = froms.findIndex((f) => f.error);
    if (badFrom >= 0) return { error: `Slide ${badFrom + 1}: ${froms[badFrom].error}` };
    const c = check(business, words);
    if (c.error) return c;
    const ai = froms.some((f) => isAi(f.src));
    const postId = body.taskId ? { postId: clean(body.taskId, 80) } : {};
    const ids = pics.map((p, i) => keep(business, p.buf, p.ext, {
      source: 'poster', slide: true, title: clean(`Slide ${i + 1}: ${words[i].headline}`, 80), aspect, layout, words: words[i],
      ...(froms[i].src ? { from: froms[i].src.id } : {}), ai: isAi(froms[i].src), ...postId,
    }).id);
    const item = keep(business, pics[0].buf, pics[0].ext, {
      source: 'carousel', title: clean(`Carousel: ${words[0].headline} (${slides.length} slides)`, 80), aspect, layout, slides: ids, ai, ...postId,
    });
    return { item, warnings: c.warnings };
  }

  return { savePoster, saveCarousel };
}

module.exports = { createPosters, buildSlidesAsk, readSlides, priceProblem, readPicture, cleanWords, ASPECTS, LAYOUTS, MAX_SLIDES };
