// Tests for posters and carousels (poster.js): Shop prices only, the brand
// check on the words, AI marks kept, and the fixed rules on Claude's slide
// words. No model, no Meta. Run: npm run test:poster
const fs = require('fs');
const os = require('os');
const path = require('path');
const POSTER = require('../poster');

let passed = 0;
let failed = 0;
function check(name, cond) {
  if (cond) { passed += 1; console.log(`  ok  ${name}`); } else { failed += 1; console.log(`  FAIL ${name}`); }
}

const JPG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 16, 74, 70, 73, 70, 0, 1]).toString('base64');

// A stand-in for media.js: items in memory, files in a temp folder.
function fakeMedia() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mos-poster-'));
  const items = [
    { id: 'aaaaaaaaaaaa', kind: 'photo', source: 'upload', file: 'a.jpg', check: 'real' },
    { id: 'bbbbbbbbbbbb', kind: 'photo', source: 'gemini', file: 'b.jpg', check: 'ok' },
    { id: 'cccccccccccc', kind: 'photo', source: 'gemini', file: 'c.jpg', check: 'pending' },
  ];
  let n = 0;
  return {
    dir,
    items,
    itemOf: (b, id) => items.find((i) => i.id === id) || null,
    newId: () => `p${String(++n).padStart(11, '0')}`,
    dirFor: () => dir,
    register: (b, f) => { items.push(f); return { ...f, url: `/media/file/${f.id}` }; },
  };
}

console.log('Prices come only from the Shop');
{
  const products = [{ name: 'Tonic', price: 'RM 90.00 - RM 221.00' }, { name: 'Mask', price: 'RM 178.00' }];
  check('no price is fine', POSTER.priceProblem('', products) === '');
  check('a Shop price, spaces aside, is fine', POSTER.priceProblem('RM178.00', products) === '');
  check('a price not in the Shop is refused', /not in the Shop/.test(POSTER.priceProblem('RM 99', products)));
  check('no Shop prices at all: refused, says to add it', /Add the price to the Shop/.test(POSTER.priceProblem('RM 10', [])));
}

console.log('Saving a poster');
{
  const media = fakeMedia();
  const seen = [];
  const posters = POSTER.createPosters({
    media,
    library: { get: () => ({ products: [{ name: 'Mask', price: 'RM 178.00' }] }) },
    brandCheck: (a) => { seen.push(a.preview); return /cure/i.test(a.preview) ? ['Medical claim: "cure"'] : []; },
  });
  const ok = posters.savePoster('', { base64: JPG, from: 'aaaaaaaaaaaa', aspect: '1:1', words: { headline: 'Dry hair? Start here.', price: 'RM 178.00' } });
  check('it is kept as a poster on the photo, at its size', ok.item && ok.item.source === 'poster' && ok.item.from === 'aaaaaaaaaaaa' && ok.item.aspect === '1:1');
  check('the file is written', fs.existsSync(path.join(media.dir, ok.item.file)));
  check('an own photo stays real, not AI', ok.item.check === 'real' && ok.item.ai === false);
  check('the words went through the brand check', seen.some((t) => /Dry hair/.test(t) && /RM 178/.test(t)));
  const ai = posters.savePoster('', { base64: JPG, from: 'bbbbbbbbbbbb', words: { headline: 'This will cure it' } });
  check('a poster on an AI photo stays marked as AI', ai.item.ai === true);
  check('brand check warnings come back', ai.warnings.length === 1);
  check('an unknown size becomes 4:5', ai.item.aspect === '4:5');
  check('a price not in the Shop is refused', /not in the Shop/.test(posters.savePoster('', { base64: JPG, words: { headline: 'x', price: 'RM 1' } }).error || ''));
  check('an AI photo not yet usable is refused', /can't be used yet/.test(posters.savePoster('', { base64: JPG, from: 'cccccccccccc', words: {} }).error || ''));
  check('something that is not a JPG or PNG is refused', /JPG or PNG/.test(posters.savePoster('', { base64: Buffer.from('hello').toString('base64') }).error || ''));
  check('a plain colour poster (no photo) is fine', Boolean(posters.savePoster('', { base64: JPG, words: { headline: 'Tips' } }).item));
}

console.log('Saving a carousel');
{
  const media = fakeMedia();
  const posters = POSTER.createPosters({ media, library: { get: () => ({ products: [] }) }, brandCheck: () => [] });
  const out = posters.saveCarousel('', { aspect: '4:5', taskId: 't1', slides: [1, 2, 3].map((i) => ({ base64: JPG, from: i === 2 ? 'bbbbbbbbbbbb' : '', words: { headline: `Tip ${i}` } })) });
  check('one carousel item holding 3 slides in order', out.item && out.item.source === 'carousel' && out.item.slides.length === 3);
  const slides = out.item.slides.map((id) => media.items.find((i) => i.id === id));
  check('each slide is its own picture, marked as a slide', slides.every((s) => s && s.slide === true && s.source === 'poster'));
  check('the carousel is AI when any slide is', out.item.ai === true);
  check('it belongs to its post', out.item.postId === 't1');
  check('one slide is refused', /at least 2/.test(posters.saveCarousel('', { slides: [{ base64: JPG }] }).error || ''));
  check('11 slides are refused', /at most 10/.test(posters.saveCarousel('', { slides: Array.from({ length: 11 }, () => ({ base64: JPG })) }).error || ''));
}

console.log('Slide words from Claude, kept honest');
{
  const sources = 'Inebrya mask for dry hair. Use 2 times a week. RM 178.00';
  const raw = 'Here: [{"headline":"Dry hair? Swipe","line":"Use it 2 times a week"},{"headline":"Stops hair loss in 7 days","line":"x"},{"headline":"95% saw softer hair","line":""},{"headline":"Message us [NEED: phone]","line":""}]';
  const out = POSTER.readSlides(raw, { count: 5, sources });
  check('a slide that promises a result is dropped', !out.some((s) => /hair loss/.test(s.headline)));
  check('a number in the sources is kept', out[0].line === 'Use it 2 times a week');
  check('a number not in the sources becomes –', out.some((s) => s.headline === '– saw softer hair'));
  check('[NEED: ...] is taken out of slide words', out.every((s) => !/NEED/.test(s.headline)));
  check('at most the asked count', POSTER.readSlides(raw, { count: 2, sources }).length === 2);
  check('fewer than 2 usable slides: none', POSTER.readSlides('[{"headline":"Only one"}]', { count: 3 }) === null);
  check('not JSON: none', POSTER.readSlides('sorry', { count: 3 }) === null);
  const ask = POSTER.buildSlidesAsk({ count: 4, topic: 'Dry hair', words: 'post', brand: 'brand', library: 'lib' });
  check('the ask says how many slides and forbids promises', /exactly 4 objects/.test(ask) && /Never promise a result/.test(ask));
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exitCode = failed ? 1 : 0;
