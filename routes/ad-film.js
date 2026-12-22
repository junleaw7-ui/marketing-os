// Ad film: films, their music and the logo on the last screen: routes moved out of server.js on 20 Dec 2026, one file per
// area (an express.Router mounted where they were, so their order is the same).
// Shared state comes in `d`, read when a request arrives.
const express = require('express');
const { suggestKind: IDEAS_SUGGEST } = require('../ideas');
const { createFilms } = require('../ad-film');
const { createMusic } = require('../music');
const { ffmpegTools } = require('../media');
const fs = require('fs');
const path = require('path');

module.exports = function adFilmRoutes(d) {
  const router = express.Router();

  /* ---------- Ad film (ad-film.js, music.js): one idea, three versions ----------
   * Claude plans and picks, Gemini draws with the real product, Kling or
   * Gemini Omni moves each shot only after the owner's click at the one stop. Over the
   * business's limit a video needs the owner. No skill or model gets any of it. */
  const MUSIC = createMusic({ root: d.ROOT, dirFor: (b) => d.MEDIA.dirFor(b) });
  const LOGO_EXT = ['png', 'jpg'];
  const logoFile = (b) => LOGO_EXT.map((e) => path.join(d.MEDIA.dirFor(b), `logo.${e}`)).find((f) => fs.existsSync(f)) || '';
  let filmMusicFile = {};
  const FILMS = createFilms({
    media: d.MEDIA, videoTools: ffmpegTools,
    ask: (prompt, tag, b) => d.askClaude(prompt, tag, b, { timeoutMs: d.FILM_ASK_MS }),
    brandOf: (b) => d.brandOf(b),
    competitorsOf: (b) => d.DASH.competitorsData(b).competitors.map((c) => c.name).filter(Boolean),
    contextOf: (b) => { try { return d.businessContextFor(b); } catch (err) { return ''; } },
    musicOf: (b, id) => filmMusicFile[`${b}|${id}`] || '',
    logoOf: (b) => logoFile(b),
    candidates: Number((d.SETTINGS.media && d.SETTINGS.media.filmCandidates) || 2),
    log: (line) => d.logLine('media.log', `[${new Date().toISOString()}] ${line}`),
  });
  const VIDEO_TASK = (t) => Boolean(t.video) || /script-writing|video-production/.test(t.skill || '') || /reels|tiktok|youtube|shorts|video/i.test(`${t.platform || ''} ${t.topic || ''}`);
  const taskOf = (b, id) => d.PLANS.allTasks(b).find((t) => t.id === id) || null;
  // The product photo a film is about: the one asked for, else the newest upload.
  function filmProduct(b, id) {
    const items = d.MEDIA.list(b);
    const asked = items.find((i) => i.id === id && i.kind === 'photo' && i.file);
    if (asked) return asked.id;
    const up = items.filter((i) => i.kind === 'photo' && i.source === 'upload' && i.file).sort((x, y) => (y.createdAt || 0) - (x.createdAt || 0))[0];
    return up ? up.id : '';
  }
  function overLimitWhy(b, id, req, which) {
    const c = FILMS.estimate(b, id);
    if (!c || d.shownRole(req) === 'admin') return '';
    const usd = which === 'first' ? c.firstUsd : c.usd;
    return c.usd > c.limitUsd ? `This film's clips cost about US$${c.usd.toFixed(2)}, over the limit of US$${c.limitUsd.toFixed(2)} a video. Only the owner can make ${usd === c.firstUsd ? 'its clips' : 'them'}.` : '';
  }
  // After the film is made: version A goes on the film's post; a second
  // opening (Try another opening) becomes its test post.
  function filmPosts(b, film) {
    if (!film || !film.versions || !film.postId || !taskOf(b, film.postId)) return film;
    const [a, bb, c] = film.versions;
    if (a) d.PLANS.updateTask(b, film.postId, { media: a.mediaId });
    const tests = d.PLANS.allTasks(b).filter((t) => t.testOf === film.postId);
    for (const [v, test] of [[bb, 'hook'], [c, 'hook-c']]) {
      if (!v) continue;
      const had = tests.find((t) => t.test === test);
      if (had) { d.PLANS.updateTask(b, had.id, { media: v.mediaId }); FILMS.setVersionPost(b, film.id, v.label, had.id); continue; }
      const out = d.PLANS.addTestTask(b, film.postId, { media: v.mediaId, changed: test });
      if (!out.error) FILMS.setVersionPost(b, film.id, v.label, out.testId);
    }
    if (a) FILMS.setVersionPost(b, film.id, 'A', film.postId);
    return FILMS.get(b, film.id);
  }
  const filmOut = (b, r) => (r && r.film && r.film.stage === 'done' && !r.error ? { ...r, film: filmPosts(b, r.film) } : r);
  const stepper = () => (s) => d.RUNS.step(s);

  router.get('/films', d.mediaRoute((b) => ({
    films: FILMS.list(b), ...FILMS.limit(b), looks: FILMS.looks(b), music: MUSIC.list(b), logo: logoFile(b) ? `/brand/logo/file?client=${encodeURIComponent(b)}` : '',
    products: d.MEDIA.list(b).filter((i) => i.kind === 'photo' && i.source === 'upload' && i.file).map((i) => ({ id: i.id, title: i.title, url: i.url })),
  }), { write: false }));
  router.get('/films/limit', d.mediaRoute((b) => FILMS.limit(b), { write: false }));
  router.put('/films/limit', d.mediaRoute((b, body) => FILMS.setLimit(b, body.limitUsd)));
  router.post('/films/model', d.mediaRoute((b, body) => FILMS.makeModel(b, { fromId: String(body.fromId || ''), desc: body.desc })));
  router.post('/films/looks/:id/delete', d.mediaRoute((b, body, req) => FILMS.removeLook(b, String(req.params.id))));
  router.post('/films/start', d.mediaRoute(async (b, body) => {
    const task = taskOf(b, String(body.taskId || ''));
    if (!task) return { error: 'That post is gone. Start again from Ideas or New post.' };
    const idea = body.ideaId ? d.IDEAS.get(b, String(body.ideaId), d.ideasCtx(b)) : null;
    const productId = filmProduct(b, String(body.productId || ''));
    if (!productId) return { error: 'Add a photo of your product first (Photos & videos → Your product).' };
    return FILMS.start(b, {
      postId: task.id, kind: String(body.kind || ''), way: String(body.way || ''), ideaId: idea ? idea.id : '', productId,
      topic: (idea && idea.title) || task.topic, angle: (idea && idea.angle) || '', script: body.script,
    }, stepper());
  }));
  // Plan my week: an Ad film for each video post of the week that has none,
  // planned and drawn up to the one stop (no clip is made here).
  router.post('/films/week', d.mediaRoute(async (b, body) => {
    // The video posts on Posts (planView), the same ones its "Make the videos for me" counts.
    const tasks = ((d.planView(b).plan || {}).tasks || []).filter((t) => VIDEO_TASK(t) && !t.testOf && !t.done && !t.media && !FILMS.byPost(b, t.id));
    if (!tasks.length) return { error: 'This week has no video posts waiting for a video.' };
    const productId = filmProduct(b, String(body.productId || ''));
    if (!productId) return { error: 'Add a photo of your product first (Photos & videos → Your product).' };
    const made = [];
    for (const [i, t] of tasks.slice(0, 3).entries()) {
      d.RUNS.step(`Film ${i + 1} of ${Math.min(3, tasks.length)}: planning`);
      const kind = ['hero', 'model', 'story'].includes(body.kind) ? body.kind : IDEAS_SUGGEST(`${t.topic} ${t.brief || ''}`);
      const r = await FILMS.start(b, { postId: t.id, kind, way: 'auto', productId, topic: t.topic, angle: '' }, (s) => d.RUNS.step(`Film ${i + 1}: ${s}`));
      if (r.error) return made.length ? { films: made, error: '' , stopped: r.error } : r;
      made.push(r.film);
    }
    return { films: made };
  }));
  router.get('/films/:id', d.mediaRoute((b, body, req) => FILMS.get(b, req.params.id) || { error: 'That film is gone.' }, { write: false }));
  router.post('/films/:id/options', d.mediaRoute((b, body, req) => FILMS.drawOptions(b, req.params.id, { what: String(body.what || ''), more: Boolean(body.more) }, stepper())));
  router.post('/films/:id/choose', d.mediaRoute((b, body, req) => FILMS.choose(b, req.params.id, body)));
  router.post('/films/:id/back', d.mediaRoute((b, body, req) => FILMS.stepBack(b, req.params.id)));
  router.post('/films/:id/forward', d.mediaRoute((b, body, req) => FILMS.stepForward(b, req.params.id)));
  router.post('/films/:id/again', d.mediaRoute((b, body, req) => FILMS.chooseAgain(b, req.params.id, String(body.what || ''))));
  router.post('/films/:id/shot', d.mediaRoute((b, body, req) => FILMS.editShot(b, req.params.id, String(body.key || ''), body)));
  router.post('/films/:id/move', d.mediaRoute((b, body, req) => FILMS.moveShot(b, req.params.id, String(body.key || ''), body.dir === 'up' ? 'up' : 'down')));
  router.post('/films/:id/drop', d.mediaRoute((b, body, req) => FILMS.dropShot(b, req.params.id, String(body.key || ''))));
  router.post('/films/:id/add', d.mediaRoute((b, body, req) => FILMS.addShot(b, req.params.id, body)));
  router.post('/films/:id/frames', d.mediaRoute((b, body, req) => FILMS.drawFrames(b, req.params.id, stepper())));
  // The opening (21 Dec 2026): three sketches on one picture, one picked.
  router.post('/films/:id/sketches', d.mediaRoute((b, body, req) => FILMS.sketchOpenings(b, req.params.id, stepper())));
  router.post('/films/:id/openings-again', d.mediaRoute((b, body, req) => FILMS.otherOpenings(b, req.params.id, stepper())));
  router.post('/films/:id/sketch-change', d.mediaRoute((b, body, req) => FILMS.changeSketch(b, req.params.id, String(body.key || ''), { note: body.note, refId: String(body.refId || '') }, stepper())));
  router.post('/films/:id/opening', d.mediaRoute((b, body, req) => FILMS.pickOpening(b, req.params.id, String(body.key || ''), stepper())));
  router.post('/films/:id/change', d.mediaRoute((b, body, req) => FILMS.changeShots(b, req.params.id, { key: String(body.key || ''), note: body.note, refId: String(body.refId || '') }, stepper())));
  router.get('/films/:id/sketch/:key', (req, res) => {
    const b = d.mediaBusiness(req.query.client);
    const f = b === null ? null : FILMS.sketchPath(b, req.params.id, req.params.key);
    if (!f) return res.status(404).end();
    res.type('image/jpeg').sendFile(f);
  });
  router.post('/films/:id/redo', d.mediaRoute((b, body, req) => FILMS.redo(b, req.params.id, String(body.key || ''), stepper())));
  router.post('/films/:id/pick', d.mediaRoute((b, body, req) => FILMS.pick(b, req.params.id, String(body.key || ''), String(body.mediaId || ''))));
  router.post('/films/:id/music', d.mediaRoute((b, body, req) => FILMS.setMusic(b, req.params.id, String(body.music || ''))));
  async function filmMusic(b, id) {
    const f = FILMS.get(b, id);
    const key = f ? f.music || 'calm' : 'none';
    filmMusicFile[`${b}|${key}`] = await MUSIC.fileFor(b, key).catch(() => '');
  }
  router.post('/films/:id/first', d.mediaRoute(async (b, body, req) => {
    if (d.ONLINE) return { error: 'This needs Marketing OS installed on your own computer.' };
    const why = overLimitWhy(b, req.params.id, req, 'first');
    if (why) return { error: why };
    return FILMS.firstClip(b, req.params.id, stepper());
  }));
  router.post('/films/:id/rest', d.mediaRoute(async (b, body, req) => {
    if (d.ONLINE) return { error: 'This needs Marketing OS installed on your own computer.' };
    const why = overLimitWhy(b, req.params.id, req, 'rest');
    if (why) return { error: why };
    await filmMusic(b, req.params.id);
    return filmOut(b, await FILMS.rest(b, req.params.id, stepper()));
  }));
  // One shot's clip made again: it costs one clip, under the same limit.
  router.post('/films/:id/clip-again', d.mediaRoute(async (b, body, req) => {
    if (d.ONLINE) return { error: 'This needs Marketing OS installed on your own computer.' };
    const why = overLimitWhy(b, req.params.id, req, 'rest');
    if (why) return { error: why };
    await filmMusic(b, req.params.id);
    return filmOut(b, await FILMS.clipAgain(b, req.params.id, String(body.key || ''), stepper(), { note: body.note }));
  }));
  router.post('/films/:id/product-look', d.mediaRoute((b, body, req) => FILMS.setProductLook(b, req.params.id, String(body.look || ''))));
  router.post('/films/:id/engine', d.mediaRoute((b, body, req) => FILMS.setEngine(b, req.params.id, String(body.engine || ''))));
  router.post('/films/:id/ask', d.mediaRoute((b, body, req) => FILMS.setAsk(b, req.params.id, body.ask)));
  // Try another opening: one more picture and clip, joined as a test post.
  router.post('/films/:id/another', d.mediaRoute(async (b, body, req) => {
    if (d.ONLINE) return { error: 'This needs Marketing OS installed on your own computer.' };
    const why = overLimitWhy(b, req.params.id, req, 'first');
    if (why) return { error: why };
    await filmMusic(b, req.params.id);
    return filmOut(b, await FILMS.anotherOpening(b, req.params.id, { note: body.note, refId: String(body.refId || '') }, stepper()));
  }));
  // Join again (new music, a new logo): no new clips, nothing is paid.
  router.post('/films/:id/join', d.mediaRoute(async (b, body, req) => {
    await filmMusic(b, req.params.id);
    return filmOut(b, await FILMS.assemble(b, req.params.id, stepper()));
  }));
  // Make next episode: a new video post that keeps the look and the person,
  // planned and drawn up to the stop, written after the opening that did best.
  router.post('/films/:id/next', d.mediaRoute(async (b, body, req) => {
    const ep = FILMS.episodeOf(b, req.params.id, ['A', 'B', 'C'].includes(body.label) ? body.label : 'A');
    if (!ep) return { error: 'That film is gone.' };
    const first = FILMS.get(b, req.params.id);
    const parent = first && taskOf(b, first.postId);
    const topic = `${String(ep.topic || 'Ad film').replace(/\s*\(episode \d+\)$/, '')} (episode ${ep.episode})`.slice(0, 200);
    const out = d.PLANS.addTask(b, { by: d.memberName(req), skill: 'caption-writing', video: true, topic, platform: (parent && parent.platform) || 'Instagram Reels', brief: `Ad film, episode ${ep.episode}: what happens next after "${ep.previous.hook}".` });
    if (out.error) return out;
    const task = out.plan.tasks[out.plan.tasks.length - 1];
    return FILMS.start(b, { ...ep, postId: task.id, way: 'auto' }, stepper());
  }));
  router.post('/films/:id/delete', d.mediaRoute((b, body, req) => FILMS.remove(b, req.params.id)));
  router.get('/films/:id/zip', (req, res) => {
    const b = d.mediaBusiness(req.query.client);
    const buf = b === null ? null : FILMS.zip(b, req.params.id);
    if (!buf) return res.status(404).end();
    res.set('Content-Disposition', `attachment; filename="ad-film-${req.params.id}.zip"`);
    res.type('application/zip').send(buf);
  });
  router.get('/films/:id/clip/:key', (req, res) => {
    const b = d.mediaBusiness(req.query.client);
    const f = b === null ? null : FILMS.clipFile(b, req.params.id, req.params.key);
    if (!f) return res.status(404).end();
    res.type('video/mp4').sendFile(f);
  });
  router.get('/music', d.mediaRoute((b) => ({ music: MUSIC.list(b) }), { write: false }));
  router.post('/music/own', d.mediaRoute((b, body) => MUSIC.saveOwn(b, body.base64)));
  router.post('/music/own/delete', d.mediaRoute((b) => MUSIC.removeOwn(b)));
  router.get('/music/:id/file', async (req, res) => {
    const b = d.mediaBusiness(req.query.client);
    const f = b === null ? '' : await MUSIC.fileFor(b, String(req.params.id)).catch(() => '');
    if (!f) return res.status(404).end();
    res.sendFile(f);
  });
  // The owner's real logo, put on the end of every Ad film (never drawn by AI).
  router.get('/brand/logo/file', (req, res) => {
    const b = d.mediaBusiness(req.query.client);
    const f = b === null ? '' : logoFile(b);
    if (!f) return res.status(404).end();
    res.set('Cache-Control', 'no-store');
    res.sendFile(f);
  });
  router.post('/brand/logo', d.mediaRoute((b, body) => {
    const buf = Buffer.from(String(body.base64 || ''), 'base64');
    if (!buf.length || buf.length > 4 * 1024 * 1024) return { error: 'Pick a PNG or JPG logo, 4 MB at most.' };
    const ext = buf.slice(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) ? 'png' : buf[0] === 0xff && buf[1] === 0xd8 ? 'jpg' : '';
    if (!ext) return { error: 'Use a PNG (best with a see-through background) or a JPG.' };
    fs.mkdirSync(d.MEDIA.dirFor(b), { recursive: true });
    for (const e of LOGO_EXT) fs.rmSync(path.join(d.MEDIA.dirFor(b), `logo.${e}`), { force: true });
    fs.writeFileSync(path.join(d.MEDIA.dirFor(b), `logo.${ext}`), buf);
    return { logo: `/brand/logo/file?client=${encodeURIComponent(b)}` };
  }));
  router.post('/brand/logo/delete', d.mediaRoute((b) => {
    for (const e of LOGO_EXT) fs.rmSync(path.join(d.MEDIA.dirFor(b), `logo.${e}`), { force: true });
    return { logo: '' };
  }));

  return router;
};
