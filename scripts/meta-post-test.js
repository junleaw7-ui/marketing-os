// Tests for Facebook and Instagram posting (connectors/meta-post) against a
// fake Graph API: nothing reaches Meta. Run: npm run test:meta-post
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createActions } = require('../actions');
const { createPublisher, plainError } = require('../connectors/meta-post/publisher');

let passed = 0;
let failed = 0;
function check(name, cond) {
  if (cond) { passed += 1; console.log(`  ok  ${name}`); } else { failed += 1; console.log(`  FAIL ${name}`); }
}

// A fake Graph API. `scopes` is what debug_token reports.
function fakeMeta({ scopes = ['pages_manage_posts', 'instagram_content_publish'], failInstagram = false, limited = 0 } = {}) {
  const calls = [];
  let limitLeft = limited;
  let tmp = 0;
  let child = 0;
  const json = (body, status = 200) => ({ ok: status < 400, status, json: async () => body });
  async function fetchImpl(url, opts = {}) {
    const u = new URL(url);
    // An Instagram video's bytes go to Meta's upload host, with the token in a header.
    if (u.hostname === 'rupload.facebook.com') {
      calls.push({ method: opts.method, path: u.pathname, headers: opts.headers, bytes: opts.body && opts.body.length });
      if (!opts.headers || opts.headers.Authorization !== 'OAuth TOKEN') return json({ debug_info: { message: 'bad token' } }, 400);
      return json({ success: true });
    }
    const p = u.pathname.replace(/^\/v[\d.]+\//, '');
    calls.push({ method: opts.method, path: p, body: opts.body });
    if (u.searchParams.get('access_token') !== 'TOKEN') return json({ error: { message: 'bad token' } }, 400);
    if (p === 'debug_token' && limitLeft > 0) { limitLeft -= 1; return json({ error: { code: 4, message: '(#4) Application request limit reached' } }, 400); }
    if (p === 'debug_token') return json({ data: { is_valid: true, type: 'PAGE', scopes } });
    if (opts.method === 'POST' && p === 'PAGE/photos') {
      const unpublished = opts.body.get('published') === 'false';
      tmp += unpublished ? 1 : 0;
      return json(unpublished ? { id: `TMP${tmp}` } : { id: 'PH1', post_id: 'PAGE_POST1' });
    }
    // Like the real one: a Page video whose file name has no .mp4 or .mov is
    // "a format that isn't supported" (code 352), whatever the bytes are.
    if (opts.method === 'POST' && p === 'PAGE/videos') {
      const src = opts.body.get('source');
      if (!/\.(mp4|mov)$/i.test((src && src.name) || '')) return json({ error: { code: 352, message: "The video you're trying to upload is in a format that isn't supported." } }, 400);
      return json({ id: 'VID1' });
    }
    if (opts.method === 'GET' && /^TMP\d+$/.test(p)) return json({ images: [{ width: 1080, source: `https://cdn.example/${p}.jpg` }] });
    if (opts.method === 'DELETE' && /^TMP\d+$/.test(p)) return json({ success: true });
    if (opts.method === 'POST' && p === 'PAGE/feed') return json({ id: 'PAGE_FEED1' });
    if (opts.method === 'POST' && p === 'IG/media') {
      if (failInstagram) return json({ error: { message: 'The aspect ratio is not supported.' } }, 400);
      if (opts.body.get('is_carousel_item') === 'true') { child += 1; return json({ id: `CH${child}` }); }
      if (opts.body.get('upload_type') === 'resumable') return json({ id: 'C1', uri: 'https://rupload.facebook.com/ig-api-upload/v23.0/C1' });
      return json({ id: 'C1' });
    }
    if (opts.method === 'GET' && (p === 'C1' || /^CH\d+$/.test(p))) return json({ status_code: 'FINISHED' });
    if (opts.method === 'POST' && p === 'IG/media_publish') return json({ id: 'M1' });
    if (opts.method === 'GET' && p === 'M1') return json({ permalink: 'https://instagram.com/p/x' });
    return json({ error: { message: `unexpected ${opts.method} ${p}` } }, 400);
  }
  return { fetchImpl, calls };
}

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64').toString('base64');

async function setup(opts = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'mos-meta-post-'));
  fs.mkdirSync(path.join(root, 'logs'), { recursive: true });
  const actions = createActions(root);
  const meta = fakeMeta(opts);
  let clock = Date.parse('2026-12-08T02:00:00Z');
  let paused = false;
  const pub = createPublisher({
    root, actions, settings: { meta: { postBusiness: '' } }, labelFor: (b) => b || 'AP Hair',
    paused: () => paused, fetchImpl: meta.fetchImpl, now: () => clock,
  });
  const approve = (id) => actions.decide(id, 'approve', async () => ({ status: 'scheduled', result: 'ok' }), 'owner');
  return { root, actions, meta, pub, approve, tick: (o) => pub.tick(o), setClock: (t) => { clock = t; }, getClock: () => clock, pause: (v) => { paused = v; } };
}

(async () => {
  process.env.META_PAGE_ID = 'PAGE';
  process.env.META_PAGE_ACCESS_TOKEN = 'TOKEN';
  process.env.META_IG_USER_ID = 'IG';
  delete process.env.META_PAGE_ID_IDEX;

  console.log('Status per business');
  {
    const t = await setup();
    check('AP Hair (the post business) may post', t.pub.status('').allowed === true);
    const other = t.pub.status('idex');
    check('a business without its own Page may not', other.allowed === false && other.envName === 'META_PAGE_ID_IDEX');
  }

  console.log('Post now: Facebook and Instagram');
  {
    const t = await setup();
    const out = await t.pub.prepare({ business: '', text: 'Hello from Marketing OS', platforms: ['facebook', 'instagram'], postNow: true, media: { name: 'a.png', base64: PNG } });
    check('prepare makes a pending action with no blockers', out.action && out.action.status === 'pending' && out.blockers.length === 0);
    check('nothing is posted before approval', !t.meta.calls.some((c) => c.method === 'POST'));
    await t.approve(out.action.id);
    await t.tick({ id: out.action.id });
    const a = t.actions.read(out.action.id);
    check('it is published', a.status === 'published');
    check('Facebook and Instagram ids are kept', a.payload.posted.facebook.postId === 'PAGE_POST1' && a.payload.posted.instagram.id === 'M1');
    check('the temporary photo for Instagram is deleted', t.meta.calls.some((c) => c.method === 'DELETE' && c.path === 'TMP1'));
    check('the saved photo is removed after posting', !fs.existsSync(path.join(t.root, 'actions', 'media', a.payload.media)));
  }

  console.log('No internet when it is due (22 Dec 2026)');
  {
    const t = await setup();
    let online = false;
    t.pub = createPublisher({
      root: t.root, actions: t.actions, settings: { meta: { postBusiness: '' } }, labelFor: (b) => b || 'AP Hair', now: t.getClock,
      fetchImpl: (u, o) => (online ? t.meta.fetchImpl(u, o) : Promise.reject(new TypeError('fetch failed', { cause: { code: 'ENOTFOUND' } }))),
    });
    online = true;
    const ok = await t.pub.prepare({ business: '', text: 'x', platforms: ['facebook', 'instagram'], postNow: true, media: { name: 'a.png', base64: PNG } });
    await t.approve(ok.action.id);
    online = false;
    await t.pub.tick({ id: ok.action.id });
    let a = t.actions.read(ok.action.id);
    check('no internet before anything went out: still scheduled, tried again in a minute', a.status === 'scheduled' && a.payload.netTries === 1 && /No internet just now/.test(a.result) && !a.payload.sending);
    await t.pub.tick({ id: ok.action.id });
    check('not tried again before the minute is up', t.actions.read(ok.action.id).payload.netTries === 1);
    online = true;
    t.setClock(t.getClock() + 61000);
    await t.pub.tick({ id: ok.action.id });
    a = t.actions.read(ok.action.id);
    check('back online: it goes out', a.status === 'published');
  }
  {
    const t = await setup();
    const ok = await t.pub.prepare({ business: '', text: 'x', platforms: ['facebook'], postNow: true, media: { name: 'a.png', base64: PNG } });
    await t.approve(ok.action.id);
    t.pub = createPublisher({
      root: t.root, actions: t.actions, settings: { meta: { postBusiness: '' } }, labelFor: (b) => b || 'AP Hair', now: t.getClock,
      fetchImpl: (u, o) => (/PAGE\/photos/.test(u) ? Promise.reject(new TypeError('fetch failed', { cause: { code: 'ECONNRESET' } })) : t.meta.fetchImpl(u, o)),
    });
    await t.pub.tick({ id: ok.action.id });
    const a = t.actions.read(ok.action.id);
    check('the internet dropped while posting: never tried again by itself, and told to look first', a.status === 'failed' && /may or may not be out/.test(a.result));
  }

  console.log("Meta's hourly limit is not a broken token (23 Dec 2026)");
  {
    const t = await setup({ limited: 2 }); // status() reads Meta once in the background too
    const first = JSON.stringify(await t.pub.prepare({ business: '', text: 'Hello', platforms: ['facebook'], postNow: true, media: { name: 'a.png', base64: PNG } }));
    check('the limit says to wait, never to make a new token', /too many requests/.test(first) && !/Make a new one/.test(first));
    const again = await t.pub.prepare({ business: '', text: 'Hello', platforms: ['facebook'], postNow: true, media: { name: 'a.png', base64: PNG } });
    check('the limit is not remembered: the next check reads Meta again', again.action && !(again.blockers || []).length);
  }

  console.log("After Meta's limit, the background reads rest an hour; posting does not (23 Dec 2026)");
  {
    const t = await setup({ limited: 2 });
    await t.pub.prepare({ business: '', text: 'Hello', platforms: ['facebook'], postNow: true, media: { name: 'a.png', base64: PNG } });
    check('the limit starts the rest', t.pub.resting());
    const before = t.meta.calls.length;
    const read = await t.pub.readNumbers('');
    const comments = await t.pub.readComments('');
    const audience = await t.pub.readAudience('');
    check('numbers, comments and followers are not read while resting', read.length === 0 && comments.length === 0 && audience === null && t.meta.calls.length === before);
    await t.pub.prepare({ business: '', text: 'Hello again', platforms: ['facebook'], postNow: true, media: { name: 'a.png', base64: PNG } });
    check('posting still asks Meta while resting', t.meta.calls.length > before);
    t.setClock(t.getClock() + 61 * 60 * 1000);
    check('the rest ends after an hour', !t.pub.resting());
  }

  console.log('A Facebook video is sent with its file name and ending (22 Dec 2026)');
  {
    const t = await setup();
    t.pub = createPublisher({
      root: t.root, actions: t.actions, settings: { meta: { postBusiness: '' } }, labelFor: (b) => b || 'AP Hair',
      fetchImpl: t.meta.fetchImpl, now: t.getClock, fitVideo: async () => ({ ok: true, fixed: false, was: [], problems: [] }),
    });
    const out = await t.pub.prepare({ business: '', text: 'A video', platforms: ['facebook'], postNow: true, media: { name: 'v.mp4', base64: Buffer.from('bytes').toString('base64') } });
    await t.approve(out.action.id);
    await t.tick({ id: out.action.id });
    const a = t.actions.read(out.action.id);
    const up = t.meta.calls.find((c) => c.method === 'POST' && c.path === 'PAGE/videos');
    check('the video goes to the Page with a name ending in .mp4', up && /\.mp4$/.test(up.body.get('source').name));
    check('the Facebook video is posted', a.status === 'published' && a.payload.posted.facebook && a.payload.posted.facebook.id === 'VID1');
  }

  console.log('An Instagram video goes by its own upload (22 Dec 2026)');
  {
    const t = await setup();
    const MP4 = Buffer.from('not really a video, but bytes').toString('base64');
    t.pub = createPublisher({
      root: t.root, actions: t.actions, settings: { meta: { postBusiness: '' } }, labelFor: (b) => b || 'AP Hair',
      fetchImpl: t.meta.fetchImpl, now: t.getClock, fitVideo: async () => ({ ok: true, fixed: false, was: [], problems: [] }),
    });
    const out = await t.pub.prepare({ business: '', text: 'A reel', platforms: ['instagram'], postNow: true, media: { name: 'v.mp4', base64: MP4 } });
    check('the video check is passed back', out.videoCheck && out.videoCheck.ok === true);
    await t.approve(out.action.id);
    await t.tick({ id: out.action.id });
    const a = t.actions.read(out.action.id);
    const make = t.meta.calls.find((c) => c.method === 'POST' && c.path === 'IG/media');
    const up = t.meta.calls.find((c) => c.path === '/ig-api-upload/v23.0/C1');
    check('the Reel container asks for its own upload, not a web address', make && make.body.get('upload_type') === 'resumable' && make.body.get('media_type') === 'REELS' && !make.body.get('video_url'));
    check('the file itself is sent to Meta\'s upload host with its size', up && up.headers.file_size === String(Buffer.from(MP4, 'base64').length) && up.headers.offset === '0');
    check('no hidden Page video is made for it', !t.meta.calls.some((c) => c.path === 'PAGE/videos'));
    check('the Reel is published', a.status === 'published' && a.payload.posted.instagram.id === 'M1');
  }
  {
    const t = await setup();
    t.pub = createPublisher({
      root: t.root, actions: t.actions, settings: { meta: { postBusiness: '' } }, labelFor: (b) => b || 'AP Hair',
      fetchImpl: t.meta.fetchImpl, now: t.getClock, fitVideo: async () => ({ ok: false, fixed: false, was: ['it is 1.0 seconds long (at least 3)'], problems: ['it is 1.0 seconds long (at least 3)'] }),
    });
    const out = await t.pub.prepare({ business: '', text: 'A reel', platforms: ['instagram'], postNow: true, media: { name: 'v.mp4', base64: Buffer.from('x').toString('base64') } });
    check('a video Instagram can\'t take is a reason it can\'t go out, before approval', out.blockers.some((b) => /Instagram can't take this video: it is 1.0 seconds long/.test(b)));
  }

  console.log('An Instagram photo outside 4:5 to 1.91:1 gets its own copy (22 Dec 2026)');
  {
    const t = await setup();
    t.pub = createPublisher({
      root: t.root, actions: t.actions, settings: { meta: { postBusiness: '' } }, labelFor: (b) => b || 'AP Hair',
      fetchImpl: t.meta.fetchImpl, now: t.getClock,
      fitPhoto: async (from, into) => { fs.writeFileSync(into, 'ig copy'); return { ok: true, fixed: true, was: ['the photo is taller than 4:5, which Instagram refuses'], file: into }; },
    });
    const out = await t.pub.prepare({ business: '', text: 'Tall photo', platforms: ['facebook', 'instagram'], postNow: true, media: { name: 'a.png', base64: PNG } });
    check('the check says the photo was shaped for Instagram', out.videoCheck && out.videoCheck.photo && /taller than 4:5/.test(out.videoCheck.was.join(' ')));
    check('the Instagram copy is kept with its own hash', out.action.payload.ig && out.action.payload.ig[0].file !== out.action.payload.media);
    await t.approve(out.action.id);
    await t.tick({ id: out.action.id });
    const a = t.actions.read(out.action.id);
    const fbPhoto = t.meta.calls.find((c) => c.method === 'POST' && c.path === 'PAGE/photos' && c.body.get('published') !== 'false');
    const igCopy = t.meta.calls.find((c) => c.method === 'POST' && c.path === 'PAGE/photos' && c.body.get('published') === 'false');
    check('Facebook gets the original, Instagram the copy', a.status === 'published' && fbPhoto && igCopy && fbPhoto.body.get('source').size === Buffer.from(PNG, 'base64').length && igCopy.body.get('source').size === Buffer.byteLength('ig copy'));
    check('both files are removed after posting', !fs.existsSync(path.join(t.root, 'actions', 'media', a.payload.ig[0].file)));
  }

  console.log('A carousel of 3 photos (21 Dec 2026)');
  {
    const t = await setup();
    const more = [{ name: 'b.png', base64: PNG }, { name: 'c.png', base64: PNG }];
    const out = await t.pub.prepare({ business: '', text: 'Three tips', platforms: ['facebook', 'instagram'], postNow: true, media: { name: 'a.png', base64: PNG }, more });
    check('prepare keeps the other slides with their hashes', out.action && out.action.payload.more.length === 2 && out.action.payload.more.every((m) => m.file && m.hash));
    check('the preview says it is a carousel of 3', /carousel of 3 photos/.test(out.action.preview));
    await t.approve(out.action.id);
    await t.tick({ id: out.action.id });
    const a = t.actions.read(out.action.id);
    check('it is published', a.status === 'published');
    const feed = t.meta.calls.find((c) => c.path === 'PAGE/feed');
    check('Facebook gets one post with all 3 photos attached', feed && ['attached_media[0]', 'attached_media[1]', 'attached_media[2]'].every((k) => feed.body.get(k)) && !feed.body.get('attached_media[3]'));
    const igs = t.meta.calls.filter((c) => c.method === 'POST' && c.path === 'IG/media');
    check('Instagram gets 3 slide items and one CAROUSEL with them', igs.filter((c) => c.body.get('is_carousel_item') === 'true').length === 3
      && igs.some((c) => c.body.get('media_type') === 'CAROUSEL' && c.body.get('children') === 'CH1,CH2,CH3' && c.body.get('caption') === 'Three tips'));
    check('every saved slide is removed after posting', [a.payload.media, ...a.payload.more.map((m) => m.file)].every((f) => !fs.existsSync(path.join(t.root, 'actions', 'media', f))));
  }
  {
    const t = await setup();
    const out = await t.pub.prepare({ business: '', text: 'x', platforms: ['facebook'], postNow: true, media: { name: 'a.png', base64: PNG }, more: [{ name: 'b.png', base64: PNG }] });
    fs.writeFileSync(path.join(t.root, 'actions', 'media', out.action.payload.more[0].file), Buffer.from('changed'));
    await t.approve(out.action.id);
    await t.tick({ id: out.action.id });
    const a = t.actions.read(out.action.id);
    check('a slide changed after approval: nothing is posted', a.status === 'failed' && /Slide 2 changed/.test(a.result) && !t.meta.calls.some((c) => c.path === 'PAGE/feed'));
    const many = await t.pub.prepare({ business: '', text: 'x', platforms: ['facebook'], postNow: true, media: { name: 'a.png', base64: PNG }, more: Array.from({ length: 10 }, () => ({ name: 'b.png', base64: PNG })) });
    check('more than 10 slides is refused', /at most 10/.test(many.error || ''));
    const vid = await t.pub.prepare({ business: '', text: 'x', platforms: ['facebook'], postNow: true, media: { name: 'a.mp4', base64: PNG }, more: [{ name: 'b.png', base64: PNG }] });
    check('a carousel with a video is refused', /only hold photos/.test(vid.error || ''));
  }

  console.log('Scheduled, paused, then due');
  {
    const t = await setup();
    const at = new Date(t.getClock() + 3600 * 1000).toISOString();
    const out = await t.pub.prepare({ business: '', text: 'Later post', platforms: ['facebook'], scheduledAt: at, media: { name: 'a.png', base64: PNG } });
    await t.approve(out.action.id);
    await t.tick();
    check('not posted before its time', t.actions.read(out.action.id).status === 'scheduled');
    t.setClock(Date.parse(at) + 1000);
    t.pause(true);
    await t.tick();
    check('not posted while sending is paused', t.actions.read(out.action.id).status === 'scheduled');
    t.pause(false);
    await t.tick();
    check('posted once due and resumed', t.actions.read(out.action.id).status === 'published');
    const posts = t.meta.calls.filter((c) => c.method === 'POST' && c.path === 'PAGE/photos').length;
    await t.tick();
    check('posted only once', t.meta.calls.filter((c) => c.method === 'POST' && c.path === 'PAGE/photos').length === posts);
  }

  console.log('Marketing OS stops while a post is going out');
  {
    const t = await setup();
    const out = await t.pub.prepare({ business: '', text: 'x', platforms: ['facebook', 'instagram'], postNow: true, media: { name: 'a.png', base64: PNG } });
    await t.approve(out.action.id);
    // Facebook has it, then the computer stops before Instagram answers.
    const real = t.meta.fetchImpl;
    let midway = null;
    const halted = createPublisher({
      root: t.root, actions: t.actions, settings: { meta: { postBusiness: '' } }, labelFor: () => 'AP Hair', paused: () => false, now: t.getClock,
      fetchImpl: (u, o) => { if (String(u).includes('/IG/media')) { midway = t.actions.read(out.action.id); return new Promise(() => {}); } return real(u, o); },
    });
    halted.tick({ id: out.action.id });
    for (let i = 0; i < 100 && !midway; i += 1) await new Promise((r) => { setTimeout(r, 20); }); // eslint-disable-line no-await-in-loop
    check('what is already out is saved while the rest goes out', Boolean(midway && midway.payload.sending && midway.payload.posted.facebook));
    check('it can not be moved or cancelled at that moment', Boolean((await t.pub.cancel(midway)).error) && Boolean((await t.pub.reschedule(midway, new Date(t.getClock() + 3600000).toISOString())).error));
    t.actions.recover();
    const posts = () => t.meta.calls.filter((c) => c.method === 'POST' && c.path === 'PAGE/photos').length;
    const before = posts();
    await t.tick();
    check('after a restart it is not posted twice', posts() === before && t.actions.read(out.action.id).status === 'failed');
    const again = await t.pub.reschedule(t.actions.read(out.action.id), new Date(t.getClock() + 600000).toISOString(), 'owner');
    t.setClock(t.getClock() + 700000);
    await t.tick();
    check('trying again posts only what is missing', again.action && t.actions.read(out.action.id).status === 'published' && t.actions.read(out.action.id).payload.posted.facebook.postId === 'PAGE_POST1');
  }

  console.log('Missing permission and failures');
  {
    const t = await setup({ scopes: ['pages_read_engagement'] });
    const out = await t.pub.prepare({ business: '', text: 'x', platforms: ['facebook', 'instagram'], postNow: true, media: { name: 'a.png', base64: PNG } });
    check('missing permissions are named as blockers', out.blockers.length === 2 && out.blockers.some((b) => /pages_manage_posts/.test(b)) && out.blockers.some((b) => /instagram_content_publish/.test(b)));
  }
  {
    const t = await setup({ failInstagram: true });
    const out = await t.pub.prepare({ business: '', text: 'x', platforms: ['facebook', 'instagram'], postNow: true, media: { name: 'a.png', base64: PNG } });
    await t.approve(out.action.id);
    await t.tick({ id: out.action.id });
    const a = t.actions.read(out.action.id);
    check('a platform failure marks it failed with the reason', a.status === 'failed' && /aspect ratio/.test(a.result));
    check('the platform that worked is kept', Boolean(a.payload.posted.facebook) && !a.payload.posted.instagram);
    const re = await t.pub.reschedule(a, new Date(t.getClock() + 10 * 60 * 1000).toISOString(), 'owner');
    check('a failed post can be tried again at a new time', re.action && re.action.status === 'scheduled' && Boolean(re.action.payload.posted.facebook));
  }
  {
    const t = await setup();
    const out = await t.pub.prepare({ business: '', text: 'x', platforms: ['facebook'], postNow: true, media: { name: 'a.png', base64: PNG } });
    await t.approve(out.action.id);
    fs.writeFileSync(path.join(t.root, 'actions', 'media', out.action.payload.media), 'changed');
    await t.tick({ id: out.action.id });
    const a = t.actions.read(out.action.id);
    check('a photo changed after approval is not posted', a.status === 'failed' && !t.meta.calls.some((c) => c.method === 'POST' && c.path === 'PAGE/photos'));
  }
  {
    const t = await setup();
    const at = new Date(t.getClock() + 3600 * 1000).toISOString();
    const out = await t.pub.prepare({ business: '', text: 'x', platforms: ['facebook'], scheduledAt: at, media: { name: 'a.png', base64: PNG } });
    await t.approve(out.action.id);
    t.setClock(Date.parse(at) + 7 * 3600 * 1000);
    await t.tick();
    const a = t.actions.read(out.action.id);
    check('a post more than 6 hours late is not posted', a.status === 'failed' && /Missed its time/.test(a.result));
  }
  {
    const t = await setup();
    const bad = await t.pub.prepare({ business: '', text: 'x', platforms: ['facebook'], scheduledAt: new Date(t.getClock() + 30000).toISOString(), media: { name: 'a.png', base64: PNG } });
    check('a time under 2 minutes away is refused', /2 minutes/.test(bad.error || ''));
    const tags = Array.from({ length: 31 }, (_, i) => `#t${i}`).join(' ');
    const many = await t.pub.prepare({ business: '', text: tags, platforms: ['instagram'], postNow: true, media: { name: 'a.png', base64: PNG } });
    check('more than 30 hashtags is refused for Instagram', /30 hashtags/.test(many.error || ''));
  }

  console.log('One post never goes out twice (22 Dec 2026)');
  {
    const t = await setup();
    const make = () => t.pub.prepare({ business: '', text: 'Same words', platforms: ['facebook'], postNow: true, media: { name: 'a.png', base64: PNG } });
    const one = await make();
    const two = await make();
    await t.approve(one.action.id);
    await t.tick({ id: one.action.id });
    const posts = () => t.meta.calls.filter((c) => c.method === 'POST' && c.path === 'PAGE/photos' && c.body.get('published') !== 'false').length;
    check('the first approval goes out', t.actions.read(one.action.id).status === 'published' && posts() === 1);
    check('an approval still waiting for the same post is taken away', t.actions.read(two.action.id).status === 'rejected' && /already went out on Facebook/.test(t.actions.read(two.action.id).result));
    check('it says why in plain words', /Use again/.test(t.pub.alreadyOutWhy({ ...t.actions.read(two.action.id), status: 'pending' })));
    const three = await make();
    await t.approve(three.action.id);
    await t.tick({ id: three.action.id });
    check('a second approval that got through is not posted again', t.actions.read(three.action.id).status === 'cancelled' && posts() === 1);
  }
  {
    const t = await setup();
    const one = await t.pub.prepare({ business: '', text: 'Words A', platforms: ['facebook'], postNow: true, media: { name: 'a.png', base64: PNG } });
    const other = await t.pub.prepare({ business: '', text: 'Words B', platforms: ['facebook'], postNow: true, media: { name: 'a.png', base64: PNG } });
    await t.approve(one.action.id);
    await t.tick({ id: one.action.id });
    check('a different post is not touched', t.actions.read(other.action.id).status === 'pending');
  }
  console.log('A second press right after the first is refused (23 Dec 2026)');
  {
    const t = await setup();
    const make = () => t.pub.prepare({ business: '', text: 'Pressed twice', platforms: ['facebook'], postNow: true, media: { name: 'a.png', base64: PNG } });
    const one = await make();
    const two = await make();
    await t.approve(one.action.id); // approved, not sent yet: the gap the second press fell into
    const why = t.pub.alreadyOutWhy(t.actions.read(two.action.id), { waiting: true });
    check('an approval just made counts at the next Approve', /going out on Facebook right now/.test(why));
    check('while posting, an approval waiting its turn does not hold another back', t.pub.alreadyOutWhy(t.actions.read(two.action.id)) === '');
    await Promise.all([t.tick({ id: one.action.id }), t.tick({ id: one.action.id }), t.tick()]);
    const posts = t.meta.calls.filter((c) => c.method === 'POST' && c.path === 'PAGE/photos' && c.body.get('published') !== 'false').length;
    check('three runs of the clock at once post it once', posts === 1 && t.actions.read(one.action.id).status === 'published');
  }
  {
    const t = await setup();
    const at = new Date(t.getClock() + 3600 * 1000).toISOString();
    const make = () => t.pub.prepare({ business: '', text: 'Set for later', platforms: ['instagram'], scheduledAt: at, media: { name: 'a.png', base64: PNG } });
    const one = await make();
    const two = await make();
    await t.approve(one.action.id);
    check('the same post already set for later is not set again', /already set to go out on Instagram/.test(t.pub.alreadyOutWhy(t.actions.read(two.action.id), { waiting: true })));
  }

  console.log("Meta's errors in plain words");
  check('fetch failed becomes a sentence', plainError(new Error('fetch failed')) === 'The connection to Meta dropped before it was posted.');
  check("Instagram's video format code is explained", /does not take this video/.test(plainError(Object.assign(new Error('x'), { code: 352, subcode: 2207026 }))));
  check('words in another language are not shown', plainError(Object.assign(new Error('你尝试上传的视频格式不受支持。'), { code: 100 })) === 'Meta refused it (error 100).');
  check('an expired key says what to do', /Settings/.test(plainError(Object.assign(new Error('Session has expired'), { code: 190 }))));

  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
})();
