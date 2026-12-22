// Ad film (ad-film.js, music.js): Claude's plan is checked, the three ways
// in, the storyboard, the one stop (ticks and cost), clips only after a
// click, three versions with the same body, Your model and looks, the zip.
// Gemini, Higgsfield and Claude are stand-ins; ffmpeg is a stand-in too
// (the real join was tried by hand: 15 s, 1080x1920, hook and logo).
// Run: npm run test:ad-film
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createFilms, readFilmPlan, zipStore, onlyCamera } = require('../ad-film');
const { sniffAudio } = require('../music');

let passed = 0;
const tests = [];
const test = (name, fn) => tests.push([name, fn]);

const PLAN = JSON.stringify({
  angle: 'Calm hair for busy mornings',
  hooks: [
    { text: 'Frizz before your 8am meeting?', shot: 'A woman at a mirror touching frizzy ends', motion: 'Slow push in', product: 'none' },
    { text: 'Best oil in Malaysia, guaranteed', shot: 'x', product: 'exact' },
    { text: 'For hair that hates humidity', shot: 'The bottle on a wet window sill', motion: 'Light moves', product: 'exact' },
    { text: 'Three drops, one calm morning', shot: 'A hand pours three drops', motion: 'Drops fall', product: 'ai' },
  ],
  shots: [
    { words: 'Rain on a KL window, morning light', motion: 'Pan', product: 'none', person: false },
    { words: 'A hand smooths the oil through the ends', motion: 'Hand moves', product: 'ai', person: true },
    { words: 'She walks out, hair moving', motion: 'Follow', product: 'none', person: true },
    { words: 'HairCo bottle next to ours', motion: 'Pan', product: 'exact', person: false },
    { words: 'The bottle on marble, soft light', motion: 'Slow turn', product: 'exact', person: false },
  ],
  options: { scene: ['A bright KL condo bathroom', 'A café table by a window', 'A HairCo store', 'A garden at dawn', 'A hotel room', 'A rooftop', 'A car seat', 'A desk'], person: ['A woman in her 30s'], mood: ['Warm morning gold'], pose: ['Held in one hand'] },
});

function stand() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'film-'));
  const items = new Map();
  let n = 0;
  const id = () => (++n).toString(16).padStart(12, 'a');
  const dir = path.join(root, 'memory', 'media');
  fs.mkdirSync(dir, { recursive: true });
  const add = (fields) => { const it = { id: id(), ...fields }; if (it.file) fs.writeFileSync(path.join(dir, it.file), 'x'); items.set(it.id, it); return it; };
  const product = add({ kind: 'photo', source: 'upload', file: 'p.jpg', title: 'Hair oil', check: 'ok' });
  const calls = { ends: [], shot: [], draw: [], clip: [], asks: [] };
  const media = {
    dirFor: () => dir,
    itemOf: (b, i) => items.get(i) || null,
    rateUsd: (e) => (e === 'omni' ? 0.07 : 0.1257), pictureUsd: () => 0.051, filmEngine: () => 'kling',
    engines: () => [{ id: 'kling', label: 'Kling', rateUsd: 0.1257, ready: true }, { id: 'omni', label: 'Omni', rateUsd: 0.07, ready: true }],
    newId: id,
    drawPicture: async (b, o) => {
      if (o.saveTo) { calls.sheet = [...(calls.sheet || []), o]; fs.mkdirSync(path.dirname(o.saveTo), { recursive: true }); fs.writeFileSync(o.saveTo, 'sheet'); return { file: o.saveTo }; }
      if (o.after) { calls.ends.push(o); } else calls.draw.push(o);
      const it = add({ kind: 'photo', source: 'gemini', file: `d${n + 1}.jpg`, check: o.productId ? 'pending' : 'ok', noProduct: !o.productId, realProduct: Boolean(o.productId), ...(o.meta || {}) });
      return { item: it };
    },
    filmClip: async (b, o) => { calls.clip.push(o); fs.writeFileSync(o.out, 'clip'); return {}; },
    register: (b, f) => add(f),
  };
  const videoTools = {
    shot: async (i, o, opt) => { calls.shot.push(opt); fs.writeFileSync(o, 'n'); },
    cell: async (i, o) => fs.writeFileSync(o, 'cell'),
    endCard: async (o, opt) => { calls.card = opt; fs.writeFileSync(o, 'card'); },
    join: async (list, o) => fs.writeFileSync(o, list.join('|')),
    film: async (j, o, opt) => { calls.film = [...(calls.film || []), { joined: fs.readFileSync(j, 'utf8'), ...opt }]; fs.writeFileSync(o, 'film'); },
  };
  const ask = async (prompt, tag) => { calls.asks.push(tag); return tag === 'ad-film-pick' ? '{"pick": 2, "why": "Label matches"}' : PLAN; };
  const films = createFilms({ media, ask, videoTools, competitorsOf: () => ['HairCo'], brandOf: () => 'Warm, plain words.', logoOf: () => 'logo.png', musicOf: () => 'calm.m4a', now: () => 1000 });
  const tickAll = () => { for (const it of items.values()) if (it.check === 'pending') it.check = 'ok'; };
  return { films, items, product, calls, tickAll, dir };
}

test('plan: promises and other brands are dropped, 3 openings and 4 shots kept', () => {
  const p = readFilmPlan(PLAN, { kind: 'story', competitors: ['HairCo'] });
  assert.strictEqual(p.hooks.length, 3);
  assert.ok(!p.hooks.some((h) => /guaranteed/.test(h.text)));
  assert.ok(!p.shots.some((s) => /HairCo/.test(s.words)), 'the competitor shot is gone');
  assert.strictEqual(p.shots.length, 4);
  assert.ok(!p.lines.scene.some((l) => /HairCo/.test(l)));
  assert.deepStrictEqual(p.hooks.map((h) => h.key), ['h0', 'h1', 'h2']);
});

test('plan: too few usable openings is an error, a hero film has no person', () => {
  assert.ok(readFilmPlan('{"hooks":[{"text":"Cures hair loss in 7 days","shot":"x"}],"shots":[]}').error);
  const p = readFilmPlan(PLAN, { kind: 'hero' });
  assert.ok(p.shots.every((s) => !s.person));
  assert.deepStrictEqual(p.lines.person, []);
});

test('plan: a plan with no product close-up gets one on its last shot', () => {
  const j = JSON.parse(PLAN);
  j.shots = j.shots.slice(0, 3);
  const p = readFilmPlan(JSON.stringify(j), { kind: 'story' });
  assert.strictEqual(p.shots[p.shots.length - 1].product, 'exact');
});

test('Do it for me: sketches, the first opening taken, drawn to the stop, two pictures a shot, Claude picks', async () => {
  const s = stand();
  const r = await s.films.start('', { postId: 'p1', kind: 'story', way: 'auto', productId: s.product.id, topic: 'Morning frizz' });
  assert.ok(!r.error, r.error);
  assert.strictEqual(r.film.stage, 'stop');
  assert.strictEqual(r.film.opening, 'h0', 'the AI takes the first opening');
  assert.deepStrictEqual(r.film.hooks.map((h) => h.inUse), [true, false, false]);
  assert.ok(r.film.hooks.every((h) => h.sketch), 'every opening has its sketch');
  assert.strictEqual(s.calls.draw.length, 10, '1 opening + 4 shots, 2 pictures each');
  assert.ok(r.film.hooks[0].pick && r.film.hooks[0].candidates.length === 2);
  assert.ok(!r.film.hooks[1].pick, 'an opening not picked is not drawn');
  assert.strictEqual(r.film.hooks[0].pick.id, r.film.hooks[0].candidates[1].id, 'Claude picked picture 2');
  assert.ok(s.calls.draw.some((d) => !d.productId), 'a shot without the product has none');
  assert.strictEqual(r.film.cost.clips, 5);
  assert.strictEqual(r.film.cost.usd, Math.round(5 * 3 * 0.1257 * 100) / 100);
  assert.strictEqual(s.calls.clip.length, 0, 'no clip before a click');
});

test('the stop: no product check is needed before the first clip; clips are made by Higgsfield', async () => {
  const s = stand();
  const { film } = await s.films.start('', { postId: 'p1', kind: 'hero', way: 'auto', productId: s.product.id });
  const r = await s.films.firstClip('', film.id);
  assert.ok(!r.error, r.error);
  assert.strictEqual(s.calls.clip.length, 1);
  assert.strictEqual(s.calls.clip[0].engine, 'kling');
});

test('first clip, then the rest: one film with its hook, music and logo', async () => {
  const s = stand();
  const { film } = await s.films.start('', { postId: 'p1', kind: 'story', way: 'auto', productId: s.product.id });
  const one = await s.films.firstClip('', film.id);
  assert.strictEqual(one.film.stage, 'first');
  assert.strictEqual(s.calls.clip.length, 1);
  assert.ok(s.calls.clip[0].endId && s.calls.clip[0].endId !== s.calls.clip[0].frameId, 'the clip goes from a first to a last picture');
  assert.strictEqual(one.film.cost.left, 4);
  const all = await s.films.rest('', film.id);
  assert.ok(!all.error, all.error);
  assert.strictEqual(s.calls.clip.length, 5, 'the first clip is not made again');
  assert.strictEqual(all.film.stage, 'done');
  assert.deepStrictEqual(all.film.versions.map((v) => v.label), ['A']);
  assert.strictEqual(s.calls.film[0].hook, all.film.hooks[0].text);
  assert.ok(s.calls.film.every((f) => !f.logo && f.music === 'calm.m4a' && f.secs === 15));
  assert.strictEqual(s.calls.card.logo, 'logo.png', 'the logo has its own last screen');
  assert.ok(s.calls.film[0].joined.endsWith('card-n.mp4'));
  assert.ok(Math.abs(s.calls.shot.reduce((t, x) => t + x.secs, 0) + 2 - 15) < 0.001, 'cuts and the last screen are 15 s');
  const made = s.items.get(all.film.versions[0].mediaId);
  assert.ok(made.check === 'ok' && made.aiMade && made.source === 'film', 'no check is needed');
});

test('Try another opening: the next one is drawn, moved and joined as version B', async () => {
  const s = stand();
  const { film } = await s.films.start('', { postId: 'p1', kind: 'story', way: 'auto', productId: s.product.id });
  await s.films.rest('', film.id);
  const r = await s.films.anotherOpening('', film.id, { note: 'she smiles at the camera' });
  assert.ok(!r.error, r.error);
  assert.deepStrictEqual(r.film.versions.map((v) => v.label), ['A', 'B']);
  assert.strictEqual(r.film.versions[1].hook, r.film.hooks[1].text);
  assert.strictEqual(s.calls.clip.length, 6, 'one more clip');
  assert.ok(s.calls.draw.some((d) => /she smiles at the camera/.test(d.prompt)), 'the change is in the drawing');
});

test('Let me choose: 4 pictures at a time, a pick is kept as a look, then the openings', async () => {
  const s = stand();
  const { film } = await s.films.start('', { postId: 'p1', kind: 'story', way: 'choose', productId: s.product.id });
  assert.strictEqual(film.stage, 'choose');
  assert.strictEqual(film.chooseAt, 'scene');
  let r = await s.films.drawOptions('', film.id, { what: 'scene' });
  assert.strictEqual(r.film.options.scene.length, 4);
  r = await s.films.drawOptions('', film.id, { what: 'scene', more: true });
  assert.strictEqual(r.film.options.scene.length, 7, 'Draw 4 more uses the lines left (7 kept after the competitor one)');
  const pickScene = r.film.options.scene[1];
  r = s.films.choose('', film.id, { what: 'scene', mediaId: pickScene.mediaId });
  assert.strictEqual(r.film.chooseAt, 'person');
  assert.strictEqual(s.films.looks('').looks[0].text, pickScene.text);
  r = s.films.choose('', film.id, { what: 'person', text: 'A woman in her 30s with a bob' });
  r = s.films.choose('', film.id, { what: 'mood', skip: true });
  r = s.films.choose('', film.id, { what: 'pose', text: 'Held in one hand' });
  assert.strictEqual(r.film.stage, 'opening');
  r = await s.films.sketchOpenings('', film.id);
  assert.strictEqual(r.film.stage, 'opening', 'the person picks');
  assert.ok(r.film.hooks.every((h) => h.sketch));
  const drawn = await s.films.pickOpening('', film.id, 'h2');
  assert.strictEqual(drawn.film.opening, 'h2');
  assert.ok(drawn.film.hooks[2].pick && !drawn.film.hooks[0].pick);
  const frame = s.calls.draw[s.calls.draw.length - 1];
  assert.ok(frame.refs.includes(pickScene.mediaId), 'the chosen scene is shown to Gemini');
  assert.strictEqual(drawn.film.stage, 'stop');
  // Back (22 Dec 2026): one step at a time, nothing deleted; forward is free
  // while nothing changed, and gone after a change.
  const draws = s.calls.draw.length;
  let back = s.films.stepBack('', film.id);
  assert.strictEqual(back.film.stage, 'opening');
  assert.ok(back.film.hooks[2].pick, 'the drawn opening is kept');
  back = s.films.stepBack('', film.id);
  assert.strictEqual(back.film.stage, 'choose');
  assert.strictEqual(back.film.chooseAt, 'pose');
  assert.strictEqual(back.film.forwardTo, 'stop');
  const fwd = s.films.stepForward('', film.id);
  assert.strictEqual(fwd.film.stage, 'stop');
  assert.strictEqual(s.calls.draw.length, draws, 'going back and forward draws nothing');
  s.films.stepBack('', film.id);
  await s.films.pickOpening('', film.id, 'h1');
  assert.ok(!s.films.get('', film.id).forwardTo, 'a change ends the free way forward');
});

test('openings: a sketch drawn again with the change and the added picture; three others', async () => {
  const s = stand();
  const { film } = await s.films.start('', { postId: 'p1', kind: 'story', way: 'own', productId: s.product.id, script: 'Rain, then her hair, then the bottle' });
  assert.strictEqual(film.stage, 'opening');
  const ref = s.items.get(s.product.id);
  assert.ok(s.films.changeSketch('', film.id, 'h1', {}).then, 'a promise');
  assert.match((await s.films.changeSketch('', film.id, 'h1', {})).error, /Say what should change/);
  const before = (s.calls.sheet || []).length;
  const r = await s.films.changeSketch('', film.id, 'h1', { note: 'she is older, in a kitchen', refId: ref.id });
  assert.ok(!r.error, r.error);
  const sk = s.calls.sheet[before];
  assert.match(sk.prompt, /she is older, in a kitchen/);
  assert.ok(sk.refs.includes(ref.id));
  const o = await s.films.otherOpenings('', film.id);
  assert.ok(!o.error, o.error);
  assert.strictEqual(o.film.stage, 'opening');
  assert.ok(s.calls.sheet.length >= before + 2, 'the sheet is drawn again');
});

test('storyboard: change one shot or all of them with words', async () => {
  const s = stand();
  const { film } = await s.films.start('', { postId: 'p1', kind: 'story', way: 'auto', productId: s.product.id });
  const key = film.shots[1].key;
  assert.match((await s.films.changeShots('', film.id, { key })).error, /Say what should change/);
  const before = s.calls.draw.length;
  let r = await s.films.changeShots('', film.id, { key, note: 'warmer light' });
  assert.ok(!r.error, r.error);
  const again = s.calls.draw.slice(before);
  assert.ok(again.length >= 1 && again.every((d) => /warmer light/.test(d.prompt) && d.meta.filmShot === key), 'only that shot');
  const b2 = s.calls.draw.length;
  r = await s.films.changeShots('', film.id, { note: 'a blue shirt' });
  assert.ok(s.calls.draw.length - b2 >= 5, 'every shot in use');
});

test('storyboard: hook words checked, shots move and drop, never below 2', async () => {
  const s = stand();
  const { film } = await s.films.start('', { postId: 'p1', kind: 'story', way: 'own', productId: s.product.id, script: 'Rain, then her hair, then the bottle' });
  assert.strictEqual(film.stage, 'opening');
  assert.match(s.films.editShot('', film.id, 'h0', { text: 'Better than HairCo for sure' }).error, /other business/);
  await s.films.pickOpening('', film.id, 'h0');
  assert.match(s.films.editShot('', film.id, 'h0', { text: 'one two three four five six seven eight nine' }).error, /words/);
  assert.ok(!s.films.editShot('', film.id, 'h0', { text: 'Rainy morning hair?' }).error);
  const keys = s.films.get('', film.id).shots.map((x) => x.key);
  const moved = s.films.moveShot('', film.id, keys[1], 'up');
  assert.strictEqual(moved.film.shots[0].key, keys[1]);
  s.films.dropShot('', film.id, keys[0]);
  s.films.dropShot('', film.id, keys[2]);
  assert.match(s.films.dropShot('', film.id, keys[3]).error, /at least 2/);
  assert.match(s.films.dropShot('', film.id, 'h1').error, /openings/);
});

test('redo and pick stay within the shot\'s own pictures', async () => {
  const s = stand();
  const { film } = await s.films.start('', { postId: 'p1', kind: 'hero', way: 'auto', productId: s.product.id });
  const key = film.shots[0].key;
  const r = await s.films.redo('', film.id, key);
  const sh = r.film.shots[0];
  assert.strictEqual(sh.candidates.length, 3);
  assert.strictEqual(sh.pick.id, sh.candidates[0].id);
  assert.match(s.films.pick('', film.id, key, film.hooks[0].pick.id).error, /this shot/);
});

test('limit and Your model: kept per business, used in the next film', async () => {
  const s = stand();
  assert.match(s.films.setLimit('', 0).error, /limit/);
  assert.strictEqual(s.films.setLimit('', 2).limitUsd, 2);
  const { film } = await s.films.start('', { postId: 'p1', kind: 'model', way: 'auto', productId: s.product.id });
  assert.ok(!film.cost.over, 'US$1.89 is under US$2');
  assert.strictEqual(s.films.setLimit('', 1).limitUsd, 1);
  assert.ok(s.films.get('', film.id).cost.over, 'US$1.89 is over US$1');
  const m = await s.films.makeModel('', { desc: 'A man in his 20s, short hair' });
  assert.ok(m.model && m.model.mediaId);
  const second = await s.films.start('', { postId: 'p2', kind: 'model', way: 'auto', productId: s.product.id });
  assert.strictEqual(second.film.model.id, m.model.mediaId);
  const withPerson = s.calls.draw.slice(-10).filter((d) => /person picture/.test(d.prompt));
  assert.ok(withPerson.length && withPerson.every((d) => d.refs.includes(m.model.mediaId)));
});

test('next episode keeps the look and the opening in use', async () => {
  const s = stand();
  const { film } = await s.films.start('', { postId: 'p1', kind: 'story', way: 'auto', productId: s.product.id });
  const ep = s.films.episodeOf('', film.id, 'A');
  assert.strictEqual(ep.episode, 2);
  assert.strictEqual(ep.previous.hook, film.hooks[0].text);
  assert.strictEqual(ep.parentId, film.id);
});

test('zip: a readable stored zip of the clips and the words', async () => {
  const z = zipStore([{ name: 'a.txt', buf: Buffer.from('hello') }]);
  assert.strictEqual(z.readUInt32LE(0), 0x04034b50);
  assert.strictEqual(z.readUInt32LE(14), 0x3610a686, 'crc32 of "hello"');
  const s = stand();
  const { film } = await s.films.start('', { postId: 'p1', kind: 'hero', way: 'auto', productId: s.product.id });
  await s.films.rest('', film.id);
  const buf = s.films.zip('', film.id);
  assert.ok(buf.includes(Buffer.from('shots.txt')) && buf.includes(Buffer.from('version-A.mp4')) && buf.includes(Buffer.from('clips/01-opening-A.mp4')));
});

test('music: only MP3, M4A or WAV files are kept', () => {
  assert.strictEqual(sniffAudio(Buffer.from('ID3\u0004\u0000\u0000\u0000\u0000\u0000\u0000\u0000\u0000')), 'mp3');
  assert.strictEqual(sniffAudio(Buffer.from('RIFF\u0000\u0000\u0000\u0000WAVEfmt ')), 'wav');
  assert.strictEqual(sniffAudio(Buffer.from('<html><body>hi</body>')), '');
});

test('every shot has an action: a camera move alone becomes one', () => {
  for (const l of ['Slow push in', 'Pan', 'The camera slowly zooms in', 'Light moves across the bottle', 'Slow pull-back']) assert.ok(onlyCamera(l), l);
  for (const l of ['She presses the pump once', 'Drops fall', 'A hand picks up the bottle', '她按一下泵头']) assert.ok(!onlyCamera(l), l);
  const p = readFilmPlan(PLAN, { kind: 'story' });
  assert.match(p.shots.find((s) => s.product === 'exact').motion, /hand comes in/);
  assert.ok([...p.hooks, ...p.shots].every((s) => s.end && s.size && s.side));
  assert.ok(p.hooks[0].person, 'a woman in an opening without the product is still drawn');
  assert.ok(!readFilmPlan(PLAN, { kind: 'hero' }).hooks.some((x) => x.person));
});

test('a plan sheet first, then the first and last moment of each shot', async () => {
  const s = stand();
  const r = await s.films.start('', { postId: 'p1', kind: 'story', way: 'auto', productId: s.product.id });
  assert.strictEqual(s.calls.sheet.length, 1, 'one sheet, also the opening sketches');
  assert.strictEqual(s.calls.ends.length, 5, 'one last moment a shot');
  assert.ok(s.calls.draw.every((d) => d.sketch && d.look), 'each shot follows its own panel');
  assert.ok(s.calls.ends.every((d) => d.base && d.after));
  assert.strictEqual(r.film.cost.pictures, 16, '1 sheet, 10 first and 5 last pictures');
  assert.strictEqual(r.film.missing, 0);
});

test('a new action or a new first picture needs a new last one; a bare camera move is refused', async () => {
  const s = stand();
  const { film } = await s.films.start('', { postId: 'p1', kind: 'hero', way: 'auto', productId: s.product.id });
  const key = film.shots[0].key;
  assert.match(s.films.editShot('', film.id, key, { motion: 'Slow zoom in' }).error, /does/);
  let r = s.films.editShot('', film.id, key, { motion: 'A hand presses the pump once' });
  assert.strictEqual(r.film.missing, 1);
  r = await s.films.drawFrames('', film.id);
  assert.strictEqual(r.film.missing, 0);
  assert.strictEqual(s.calls.ends.length, 6);
  assert.match(s.calls.ends[5].after, /presses the pump/);
  const h = r.film.hooks[0];
  const other = h.candidates[0].id === h.pick.id ? h.candidates[1].id : h.candidates[0].id;
  assert.strictEqual(s.films.pick('', film.id, 'h0', other).film.missing, 1);
});

test('one clip can be made again with the change asked, and the film is joined again', async () => {
  const s = stand();
  const { film } = await s.films.start('', { postId: 'p1', kind: 'story', way: 'auto', productId: s.product.id });
  await s.films.rest('', film.id);
  assert.ok(s.calls.clip.every((c) => c.engine === 'kling'));
  const r = await s.films.clipAgain('', film.id, 'h0', undefined, { note: 'move slower' });
  assert.ok(!r.error, r.error);
  assert.strictEqual(s.calls.clip.length, 6);
  assert.match(s.calls.clip[5].prompt, /move slower/);
  assert.strictEqual(r.film.stage, 'done', 'the film is joined again');
});

test('words on the last screen: at most 7, no promises', () => {
  const p = readFilmPlan(JSON.stringify({ ...JSON.parse(PLAN), ask: 'Message us to ask' }), { kind: 'hero' });
  assert.strictEqual(p.ask, 'Message us to ask');
  assert.strictEqual(readFilmPlan(JSON.stringify({ ...JSON.parse(PLAN), ask: 'The best, guaranteed' }), { kind: 'hero' }).ask, '');
});

// 20 Dec 2026, found in the first paid test on AP Hair.
test('Let me choose: the plan leaves the person\'s looks out, the picked photo wins', async () => {
  const { planAsk } = require('../ad-film');
  assert.match(planAsk({ kind: 'story', choosing: true }), /picked by the owner from pictures.*no age, hair, skin or clothes/);
  assert.match(planAsk({ kind: 'story', hasModel: true }), /business's own model/);
  assert.doesNotMatch(planAsk({ kind: 'story' }), /no age, hair, skin or clothes/);
  const s = stand();
  const m = await s.films.makeModel('', { desc: 'A woman in a white blouse' });
  const { film } = await s.films.start('', { postId: 'p1', kind: 'story', way: 'choose', productId: s.product.id });
  for (const what of ['scene', 'person', 'mood']) {
    const r = await s.films.drawOptions('', film.id, { what });
    s.films.choose('', film.id, what === 'person' ? { what, mediaId: m.model.mediaId } : { what, mediaId: r.film.options[what][0].mediaId });
  }
  const before = s.calls.draw.length;
  const r = await s.films.drawOptions('', film.id, { what: 'pose' });
  const pose = s.calls.draw.slice(before);
  assert.ok(pose.every((d) => d.refs.includes(m.model.mediaId) && /person in the person picture/.test(d.prompt)), 'the pose pictures show Your model');
  const options = Object.values(r.film.options).reduce((n, o) => n + o.length, 0);
  assert.ok(options >= 4 && r.film.cost.pictures === options, 'every picture to choose from is in the cost box');
  s.films.choose('', film.id, { what: 'pose', mediaId: r.film.options.pose[0].mediaId });
  await s.films.sketchOpenings('', film.id);
  await s.films.pickOpening('', film.id, 'h0');
  const frame = s.calls.draw.filter((d) => d.meta && d.meta.filmShot).find((d) => /person picture/.test(d.prompt));
  assert.match(frame.prompt, /the person picture wins/);
  assert.ok(s.calls.ends.length && s.calls.ends.every((d) => d.refs.includes(m.model.mediaId)), 'the last moment is given Your model too');
});

test('product look: Natural lets the AI draw the product with nothing pasted; Exact label pastes it', async () => {
  const s = stand();
  const { film } = await s.films.start('', { postId: 'p1', kind: 'story', way: 'auto', productId: s.product.id });
  assert.strictEqual(film.productLook, 'natural', 'Natural is the default');
  const shots = s.calls.draw.filter((d) => d.meta && d.meta.filmShot && d.productId);
  assert.ok(shots.length && shots.every((d) => d.productMode === 'ai' && d.pasteBack === false), 'natural: drawn by the AI, not pasted');
  assert.ok(s.calls.ends.filter((d) => d.productId).every((d) => d.pasteBack === false));
  assert.ok(s.films.setProductLook('', film.id, 'odd').error);
  const r = s.films.setProductLook('', film.id, 'exact');
  assert.strictEqual(r.film.productLook, 'exact');
  assert.ok([...r.film.hooks, ...r.film.shots].filter((x) => x.product !== 'none' && x.pick).every((x) => x.stale), 'product shots wait to be drawn again');
  const before = s.calls.draw.length;
  await s.films.drawFrames('', film.id);
  const again = s.calls.draw.slice(before).filter((d) => d.productId);
  assert.ok(again.length && again.every((d) => d.pasteBack === true), 'exact label: pasted back');
});

test('notes: cut at a sentence, never mid-word; no "looks right" without the product', async () => {
  const s = stand();
  const { film } = await s.films.start('', { postId: 'p1', kind: 'story', way: 'auto', productId: s.product.id });
  const f = s.films.get('', film.id);
  for (const sh of [...f.hooks, ...f.shots]) if (sh.product === 'none') assert.notStrictEqual(sh.why, 'Looks right next to your real product.');
  const { trimNote } = require('../ad-film');
  const long = 'Both pictures show a hand that the shot does not call for, but in Picture 2 it stays clear of the bottle, so the bottle still reads as standing alone. In Picture 1 the hand covers the label.';
  assert.strictEqual(trimNote(long, 160), 'Both pictures show a hand that the shot does not call for, but in Picture 2 it stays clear of the bottle, so the bottle still reads as standing alone.');
  assert.match(trimNote('one two three four five six seven', 12), /^one two…$/);
  assert.strictEqual(f.productId, s.product.id, 'the film says which product it is about');
});

(async () => {
  for (const [name, fn] of tests) {
    try { await fn(); passed += 1; console.log(`ok   ${name}`); } catch (err) { console.log(`FAIL ${name}\n     ${err.stack.split('\n').slice(0, 3).join('\n     ')}`); process.exitCode = 1; }
  }
  console.log(`\n${passed} passed, ${tests.length - passed} failed`);
})();
