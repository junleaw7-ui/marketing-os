// Posting to Facebook and Instagram from Marketing OS itself (no pendpost).
// Done by the dashboard server for the owner. No model is involved: the
// owner picks the text, platforms, time and photo on the post's Schedule
// form, and one confirm approves it through actions.js (so the pause
// switch, the payload hash, the brand check and logs/actions.log apply).
//
// - An approved post waits in actions/ as "scheduled". The server checks
//   every minute and posts what is due, unless sending is paused. "Post now"
//   is a post whose time is now. Marketing OS must be running at that time;
//   a post more than 6 hours late is not posted and is marked failed.
// - Facebook and Instagram, one photo or video a post, or a carousel of 2
//   to 10 photos (payload.more holds slides 2 onwards, each with its hash).
// - Each business posts with its own Page: .env META_PAGE_ID,
//   META_PAGE_ACCESS_TOKEN and META_IG_USER_ID belong to the business in
//   settings.json meta.postBusiness ("" = the root profile, AP Hair); any other business
//   uses the same names ending in _<BUSINESS> (e.g. META_PAGE_ID_IDEX_PROFESSIONAL).
//   A business without its own Page can't post, so a post never lands on
//   another business's Page.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { createGraph } = require('./graph');
const { fitForInstagram, fitPhotoForInstagram } = require('./video-fit');

const PLATFORMS = ['facebook', 'instagram'];
const IMAGE_EXT = ['jpg', 'jpeg', 'png'];
const VIDEO_EXT = ['mp4', 'mov'];
const MAX_IMAGE = 8 * 1024 * 1024; // Instagram's photo limit
const MAX_VIDEO = 100 * 1024 * 1024;
const MAX_SLIDES = 10; // Facebook and Instagram carousels
const NOW_WINDOW_MS = 2 * 60 * 1000;
const NET_TRIES = 10; // tries while there is no internet
const NET_WAIT_MS = 60 * 1000;
const MAX_AHEAD_MS = 90 * 24 * 3600 * 1000;
const LATE_MS = 6 * 3600 * 1000;
const CONNECTOR = 'meta-post';
const NEEDS = { facebook: 'pages_manage_posts', instagram: 'instagram_content_publish' };

const sha = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const nice = (p) => p[0].toUpperCase() + p.slice(1);
// Why a post did not go out, in plain words (22 Dec 2026: "fetch failed" and
// a Chinese sentence from Meta reached the owner). Meta's own words stay in
// the server log. Instagram's subcodes are Meta's documented 2207xxx list.
const IG_SUB = {
  2207026: 'Instagram does not take this video\'s format. Make the video again or upload an .mp4, then try again.',
  2207009: 'Instagram does not take this picture\'s shape. Use a square, 4:5 or 1.91:1 picture.',
  2207004: 'The picture is too large for Instagram (over 8 MB).',
  2207003: 'Instagram took too long to fetch the picture or video.',
  2207020: 'Instagram\'s copy of the file ran out of time before it was posted.',
  2207050: 'Instagram has limited this account for now, so it cannot post.',
};
function plainError(err) {
  const msg = String((err && err.message) || err || '').trim();
  const code = Number(err && err.code);
  const sub = Number(err && err.subcode);
  if (err && err.network) return msg;
  if (IG_SUB[sub]) return IG_SUB[sub];
  if (code === 190) return 'The Facebook key has run out or was changed. Put in a new one in Settings → Apps and team.';
  if (code === 10 || (code >= 200 && code <= 299)) return 'The Facebook key is not allowed to post here. Check its permissions in Settings → Apps and team.';
  if ([4, 17, 32, 613].includes(code)) return 'Meta says too much was sent just now. Wait an hour, then try again.';
  if (/^(fetch failed|terminated|other side closed|socket hang up)$|ECONNRESET|ETIMEDOUT|aborted/i.test(msg)) return 'The connection to Meta dropped before it was posted.';
  if (/timeout/i.test(msg)) return 'Meta took too long to answer.';
  // Meta's words in another language, or nothing at all: say so plainly.
  if (!msg || /[^\x00-\x7F‘’“”–—…]/.test(msg)) return `Meta refused it${code ? ` (error ${code}${sub ? `/${sub}` : ''})` : ''}.`;
  return msg;
}
const sentence = (s) => (/[.!?)]$/.test(String(s).trim()) ? String(s).trim() : `${String(s).trim()}.`);

function localTime(iso) {
  const d = new Date(iso);
  return isNaN(d) ? String(iso) : `${d.toLocaleString('en-MY', { timeZone: 'Asia/Kuala_Lumpur', dateStyle: 'full', timeStyle: 'short' })} (Malaysia time)`;
}

function createPublisher({ root, actions, settings, labelFor, paused = () => false, isLinked = () => true, fetchImpl, now = () => Date.now(), fitVideo = fitForInstagram, fitPhoto = fitPhotoForInstagram }) {
  const mediaDir = path.join(root, 'actions', 'media');
  const postBusiness = () => {
    const m = settings.meta && typeof settings.meta.postBusiness === 'string' ? settings.meta.postBusiness : null;
    if (m !== null) return m;
    return settings.pendpost && typeof settings.pendpost.liveBusiness === 'string' ? settings.pendpost.liveBusiness : '';
  };
  const suffix = (business) => `_${String(business).toUpperCase().replace(/[^A-Z0-9]+/g, '_')}`;

  // This business's own Page and Instagram account, or null.
  function credsFor(business) {
    const own = (business || '') === postBusiness();
    const env = (name) => process.env[own ? name : `${name}${suffix(business)}`] || '';
    const pageId = env('META_PAGE_ID');
    const token = env('META_PAGE_ACCESS_TOKEN');
    if (!pageId || !token) return null;
    return { pageId, token, igUserId: env('META_IG_USER_ID') };
  }
  // Meta's app-wide limit (#4, #17, #32, #613; 23 Dec 2026: the laptop and the
  // online copy, one Meta app, kept it used up with their number reads, so
  // Post could not run). Any Meta answer with it rests the background reads
  // (numbers, followers, comments) for an hour, so posting gets Meta's room
  // first. Posting itself never waits for it.
  const REST_MS = 60 * 60 * 1000;
  const LIMIT_CODES = [4, 17, 32, 613];
  let restUntil = 0;
  const resting = () => now() < restUntil;
  const restNow = () => { restUntil = now() + REST_MS; };
  async function watchedFetch(url, opts) {
    const res = await (fetchImpl || globalThis.fetch)(url, opts);
    if (!res || res.ok || typeof res.json !== 'function') return res;
    const body = await res.json().catch(() => ({}));
    if (LIMIT_CODES.includes(Number(body && body.error && body.error.code))) restNow();
    return { ok: res.ok, status: res.status, headers: res.headers, json: async () => body };
  }
  const graphFor = (creds) => createGraph({ token: creds.token, fetchImpl: watchedFetch });

  // What the token may do, checked with Meta at most every 10 minutes.
  const PERMS = new Map();
  // Meta's own limit on how many calls the app makes in an hour (#4, #17, #32,
  // #613): the token is fine, so it must not say to make a new one (23 Dec 2026,
  // after the laptop and the online copy, one Meta app, reached it together).
  const LIMITED = /\(#(4|17|32|613)\)|request limit|too many calls/i;
  async function permsFor(business, { fresh = false } = {}) {
    const creds = credsFor(business);
    if (!creds) return null;
    const hit = PERMS.get(business || '');
    if (hit && !fresh && now() - hit.at < 10 * 60 * 1000) return hit.value;
    let value;
    try { value = await graphFor(creds).permissions(); } catch (err) { value = { valid: false, scopes: [], error: err.message, offline: Boolean(err.network), limited: LIMITED.test(err.message || '') }; }
    if (!value.offline && !value.limited) PERMS.set(business || '', { at: now(), value }); // no internet or Meta's limit is not remembered
    return value;
  }

  // Why a platform can't be posted to for this business ('' when it can).
  function platformBlocker(business, platform, perms) {
    const creds = credsFor(business);
    if (!creds) return `${labelFor(business)} has no Facebook Page connected yet.`;
    if (platform === 'instagram' && !creds.igUserId) return 'No Instagram account is linked to this Page (META_IG_USER_ID).';
    if (!perms) return '';
    if (!perms.valid && perms.offline) return 'Could not reach Facebook and Instagram: check the internet, then press Check again.';
    if (!perms.valid && perms.limited) return 'Meta says this app made too many requests in the last hour (Meta\'s limit). Nothing went out: try again in about an hour. The Page token is fine.';
    if (!perms.valid) return `Meta says the Page token no longer works${perms.error ? ` (${perms.error})` : ''}. Make a new one.`;
    if (!perms.scopes.includes(NEEDS[platform])) return `The Page token can't post to ${nice(platform)} yet: it needs the "${NEEDS[platform]}" permission. Make a new Page token with it.`;
    return '';
  }

  // Sync: whether this business may post at all, from what is known now.
  function status(business) {
    const creds = credsFor(business);
    if (!creds) {
      const own = (business || '') === postBusiness();
      const name = own ? 'META_PAGE_ID' : `META_PAGE_ID${suffix(business)}`;
      return { enabled: false, linked: false, allowed: false, mode: 'live', envName: name, reason: `${labelFor(business)}'s Facebook Page is not connected yet. The steps are in docs/APP_SETUP.md, under Facebook and Instagram posting.` };
    }
    if (!isLinked(business)) {
      return { enabled: true, linked: false, allowed: false, mode: 'live', reason: `Facebook and Instagram posting is switched off for ${labelFor(business)}. Switch it on in Settings → Connected apps to post from here.` };
    }
    const hit = PERMS.get(business || '');
    if (!hit) permsFor(business).catch(() => {});
    const perms = hit ? hit.value : null;
    const blockers = Object.fromEntries(PLATFORMS.map((p) => [p, platformBlocker(business, p, perms)]));
    return { enabled: true, linked: true, allowed: true, mode: 'live', instagram: Boolean(creds.igUserId), blockers, direct: true };
  }

  function previewText(p, blockers) {
    return [
      `Post on: ${p.platforms.map(nice).join(', ')} (posts for real)`,
      `When: ${p.now ? 'now, as soon as you approve' : localTime(p.scheduledAt)}`,
      `Photo/video: ${p.more && p.more.length ? `carousel of ${p.more.length + 1} photos` : p.isVideo ? 'video' : 'photo'} attached`,
      blockers.length ? `Can't post yet: ${blockers.join('; ')}` : 'Meta check: ready once approved',
      '',
      p.caption,
    ].join('\n');
  }

  // The Schedule form's "Check": saves the photo and a pending owner action.
  // Nothing is posted yet.
  async function prepare({ business, skill, draft, text, platforms, scheduledAt, postNow, media, more, altText }) {
    const st = status(business);
    if (!st.allowed) return { error: st.reason, status: 403 };
    const caption = String(text || '').replace(/\r\n/g, '\n').trim();
    if (!caption) return { error: 'Write the text to post.' };
    if (caption.length > 2200) return { error: 'The text is longer than Instagram allows (2,200 characters).' };
    const where = Array.isArray(platforms) ? [...new Set(platforms)] : [];
    if (!where.length || where.some((p) => !PLATFORMS.includes(p))) return { error: 'Pick Facebook, Instagram, or both.' };
    const twice = draft ? alreadyOutWhy({ id: '', business, draft, payload: { platforms: where } }, { waiting: true }) : '';
    if (twice) return { error: twice, status: 409 };
    if (where.includes('instagram') && (caption.match(/#[^\s#]+/g) || []).length > 30) return { error: 'Instagram allows up to 30 hashtags.' };
    const when = postNow ? now() : Date.parse(scheduledAt);
    if (!Number.isFinite(when)) return { error: 'Pick a date and time.' };
    if (!postNow && when < now() + NOW_WINDOW_MS) return { error: 'Pick a time at least 2 minutes from now, or choose Post now.' };
    if (when > now() + MAX_AHEAD_MS) return { error: 'Pick a time within the next 90 days.' };
    if (!media || typeof media.base64 !== 'string' || typeof media.name !== 'string') return { error: 'Facebook and Instagram posts need a photo or video.' };
    const ext = (media.name.split('.').pop() || '').toLowerCase();
    const isVideo = VIDEO_EXT.includes(ext);
    if (!isVideo && !IMAGE_EXT.includes(ext)) return { error: 'Use a .jpg or .png photo, or an .mp4 or .mov video.' };
    const buf = Buffer.from(media.base64, 'base64');
    if (buf.length > (isVideo ? MAX_VIDEO : MAX_IMAGE)) return { error: isVideo ? 'The video is over 100 MB.' : 'The photo is over 8 MB. Use a smaller one.' };
    // A carousel: media is its first slide, more the rest (photos only, 2 to
    // 10 in all, Meta's limit).
    const extra = [];
    if (more !== undefined) {
      if (!Array.isArray(more) || !more.length) return { error: 'A carousel needs at least 2 slides.' };
      if (isVideo) return { error: 'A carousel can only hold photos.' };
      if (more.length + 1 > MAX_SLIDES) return { error: `A carousel holds at most ${MAX_SLIDES} slides.` };
      for (const m of more) {
        const e = m && typeof m.name === 'string' && typeof m.base64 === 'string' ? (m.name.split('.').pop() || '').toLowerCase() : '';
        if (!IMAGE_EXT.includes(e)) return { error: 'Every slide must be a .jpg or .png photo.' };
        const b = Buffer.from(m.base64, 'base64');
        if (!b.length || b.length > MAX_IMAGE) return { error: 'A slide is over 8 MB. Use a smaller one.' };
        extra.push({ ext: e === 'jpeg' ? 'jpg' : e, buf: b });
      }
    }

    const perms = await permsFor(business, { fresh: true });
    const blockers = where.map((p) => platformBlocker(business, p, perms)).filter(Boolean);
    const postId = `p-${now().toString(36)}${crypto.randomBytes(3).toString('hex')}`;
    fs.mkdirSync(mediaDir, { recursive: true });
    const file = `${postId}.${ext === 'jpeg' ? 'jpg' : ext}`;
    fs.writeFileSync(path.join(mediaDir, file), buf);
    // A video for Instagram: checked against Reels' rules, and made again in
    // the format Instagram takes when that mends it (video-fit.js).
    let videoCheck = null;
    let savedHash = sha(buf);
    if (isVideo && where.includes('instagram')) {
      videoCheck = await fitVideo(path.join(mediaDir, file));
      if (videoCheck.fixed) savedHash = sha(fs.readFileSync(path.join(mediaDir, file)));
      if (!videoCheck.ok) blockers.push(`Instagram can't take this video: ${videoCheck.problems.join('; ')}.`);
    }
    const slides = extra.map((x, i) => {
      const f = `${postId}-${i + 2}.${x.ext}`;
      fs.writeFileSync(path.join(mediaDir, f), x.buf);
      return { file: f, hash: sha(x.buf) };
    });
    // Photos for Instagram: one outside 4:5 to 1.91:1 gets an Instagram-only
    // copy at the nearest allowed shape (video-fit.js); Facebook keeps the original.
    let ig = null;
    const photoFixes = [];
    if (!isVideo && where.includes('instagram')) {
      const all = [file, ...slides.map((x) => x.file)];
      const copies = [];
      for (const [i, f] of all.entries()) {
        const igFile = `${postId}-ig-${i + 1}.jpg`;
        // eslint-disable-next-line no-await-in-loop
        const r = await fitPhoto(path.join(mediaDir, f), path.join(mediaDir, igFile));
        if (!r.ok) blockers.push(`Instagram can't take ${all.length > 1 ? `slide ${i + 1}` : 'this photo'}: ${r.problems.join('; ')}.`);
        if (r.fixed) photoFixes.push(...r.was.map((w) => (all.length > 1 ? `slide ${i + 1}: ${w}` : w)));
        copies.push(r.fixed ? { file: igFile, hash: sha(fs.readFileSync(path.join(mediaDir, igFile))) } : null);
      }
      if (copies.some(Boolean)) ig = copies.map((c, i) => c || { file: all[i], hash: i ? slides[i - 1].hash : savedHash });
    }
    if (photoFixes.length) videoCheck = { ok: true, fixed: true, photo: true, was: photoFixes, problems: [] };
    const iso = new Date(when).toISOString();
    const payload = {
      campaign: 'marketing-os', postId, platforms: where, scheduledAt: iso, now: Boolean(postNow), caption,
      media: file, mediaHash: savedHash, isVideo, altText: altText && !isVideo ? String(altText).slice(0, 500) : '',
      ...(slides.length ? { more: slides } : {}),
      ...(ig ? { ig } : {}),
      posted: {},
    };
    const item = actions.propose({
      business, skill: skill || '', connector: CONNECTOR, action: 'approve_scheduled_post', source: 'owner', draft,
      summary: `${where.map(nice).join(' + ')} post, ${postNow ? 'now' : localTime(iso)}`,
      preview: previewText(payload, blockers),
      payload,
    });
    return { action: item, blockers, mode: 'live', ...(videoCheck ? { videoCheck } : {}) };
  }

  const mediaPath = (p) => path.join(mediaDir, path.basename(String(p.media || '')));
  const morePaths = (p) => (Array.isArray(p.more) ? p.more : []).map((m) => path.join(mediaDir, path.basename(String((m && m.file) || ''))));
  const igPaths = (p) => (Array.isArray(p.ig) ? p.ig : []).map((m) => path.join(mediaDir, path.basename(String((m && m.file) || ''))));
  function dropMedia(item) {
    for (const f of [mediaPath(item.payload || {}), ...morePaths(item.payload || {}), ...igPaths(item.payload || {})]) {
      try { fs.unlinkSync(f); } catch (err) { /* already gone */ }
    }
  }

  // Owner closed the form without approving, or rejected it.
  async function discard(item) { dropMedia(item); }

  // One post is never posted twice on one app by a second approval (22 Dec
  // 2026: two Post now approvals 38 seconds apart put the same reel on
  // Instagram twice, and a third waited for its OK). The same post is the same
  // draft, or with no draft the same words and photo. Use again in Past posts
  // makes a new draft, so posting again on purpose still works.
  // Approvals being sent this moment (tick), so no other run sends them too.
  const inFlight = new Set();
  const samePost = (a, b) => a.id !== b.id && (a.business || '') === (b.business || '')
    && (a.draft ? a.draft === b.draft : Boolean((a.payload || {}).caption) && (a.payload || {}).caption === (b.payload || {}).caption && (a.payload || {}).mediaHash === (b.payload || {}).mediaHash);
  // The apps this post is already out on (or going out on right now) through
  // another approval: { action, platforms, at, going, waiting } or null.
  // waiting (at Prepare and Approve, 23 Dec 2026): an approval already
  // scheduled for its time counts too. Two Post now presses a second apart
  // put the same post out twice, because the first was approved but not yet
  // "sending" when the second came. Not used while posting, so two old
  // approvals of the same post never hold each other back.
  function alreadyOut(item, { waiting = false } = {}) {
    const want = ((item.payload || {}).platforms) || [];
    for (const a of actions.list(item.business || '')) {
      if (a.connector !== CONNECTOR || !samePost(item, a)) continue;
      const ap = a.payload || {};
      const out = a.status === 'published' ? (ap.platforms || []) : Object.keys(ap.posted || {});
      const going = a.status === 'running' || (a.status === 'scheduled' && (ap.sending || inFlight.has(a.id))) ? (ap.platforms || []) : [];
      const later = waiting && a.status === 'scheduled' ? (ap.platforms || []) : [];
      const hit = want.filter((x) => out.includes(x) || going.includes(x) || later.includes(x));
      if (hit.length) {
        const isGoing = hit.some((x) => going.includes(x)) || (later.length && Date.parse(ap.scheduledAt) <= now() + NOW_WINDOW_MS);
        return { action: a, platforms: hit, at: a.updatedAt || a.decidedAt || a.createdAt, going: !hit.some((x) => out.includes(x)) && isGoing, waiting: !hit.some((x) => out.includes(x)) && !isGoing, when: ap.scheduledAt };
      }
    }
    return null;
  }
  function alreadyOutWhy(item, opts) {
    const h = alreadyOut(item, opts);
    if (!h) return '';
    const apps = h.platforms.map(nice).join(' and ');
    if (h.waiting) return `This post is already set to go out on ${apps} on ${localTime(h.when)}, so it was not set a second time. To change the time, use Change the time on the post.`;
    if (h.going) return `This post is going out on ${apps} right now, so it was not posted a second time.`;
    return `This post already went out on ${apps} on ${localTime(h.at)}, so it was not posted again. To post it again on purpose, open Past posts and press Use again.`;
  }
  // Approvals still waiting for a post that is already out on every app they
  // name: taken away, so nobody approves it a second time by mistake.
  async function clearDuplicates(business) {
    const waiting = actions.list(business).filter((a) => a.connector === CONNECTOR && a.status === 'pending');
    for (const a of waiting) {
      const h = alreadyOut(a);
      if (!h || h.going || h.platforms.length < ((a.payload || {}).platforms || []).length) continue;
      // eslint-disable-next-line no-await-in-loop
      const out = await actions.decide(a.id, 'reject', null, 'Marketing OS');
      if (!out.error) {
        actions.mark(a.id, { result: `Taken away: ${alreadyOutWhy(a)}` });
        dropMedia(a);
      }
    }
  }

  // Already on its way to Meta: too late to stop or move.
  const leaving = (item) => (item.status === 'scheduled' && item.payload && item.payload.sending ? { error: 'It is going out right now. Look at it in a minute.', status: 409 } : null);

  async function cancel(item, by) {
    if (leaving(item)) return leaving(item);
    const out = actions.update(item.id, 'cancelled', { by, event: 'cancelled', result: 'Cancelled by the owner. Nothing more will be posted.' });
    if (!out.error) dropMedia(item);
    return out;
  }

  // A new time; also how a failed post is tried again (platforms already
  // posted are not posted twice).
  async function reschedule(item, scheduledAt, by) {
    if (leaving(item)) return leaving(item);
    const when = Date.parse(scheduledAt);
    if (!Number.isFinite(when) || when < now() + NOW_WINDOW_MS) return { error: 'Pick a time at least 2 minutes from now.' };
    if (when > now() + MAX_AHEAD_MS) return { error: 'Pick a time within the next 90 days.' };
    if (![mediaPath(item.payload), ...morePaths(item.payload)].every((f) => fs.existsSync(f))) return { error: 'The photo for this post is gone. Prepare it again from the post.' };
    const iso = new Date(when).toISOString();
    return actions.update(item.id, 'scheduled', {
      by, event: 'rescheduled', result: `Will post on ${localTime(iso)}.`,
      payload: { ...item.payload, scheduledAt: iso, now: false, netTries: 0, retryAt: '' },
    });
  }

  // Post one approved item now. Each platform is posted once: what is
  // already out is kept in payload.posted.
  async function publish(item) {
    const p = item.payload || {};
    const creds = credsFor(item.business);
    const done = { ...(p.posted || {}) };
    const errors = [];
    let offline = false; // only "no internet" before anything could go out: try again
    let maybeSent = false;
    if (!creds) errors.push(`${labelFor(item.business)} has no Facebook Page connected.`);
    const file = mediaPath(p);
    let buf = null;
    try { buf = fs.readFileSync(file); } catch (err) { errors.push('The photo or video for this post is missing.'); }
    if (buf && sha(buf) !== p.mediaHash) errors.push('The photo or video changed after you approved it, so nothing was posted.');
    const more = morePaths(p);
    (Array.isArray(p.more) ? p.more : []).forEach((m, i) => {
      let b = null;
      try { b = fs.readFileSync(more[i]); } catch (err) { errors.push(`Slide ${i + 2} of this carousel is missing.`); return; }
      if (sha(b) !== m.hash) errors.push(`Slide ${i + 2} changed after you approved it, so nothing was posted.`);
    });
    // Instagram's own copies of photos that needed its shape.
    const igFiles = igPaths(p);
    (Array.isArray(p.ig) ? p.ig : []).forEach((m, i) => {
      let b = null;
      try { b = fs.readFileSync(igFiles[i]); } catch (err) { errors.push('The Instagram copy of the photo is missing.'); return; }
      if (sha(b) !== m.hash) errors.push('The Instagram copy of the photo changed after you approved it, so nothing was posted.');
    });
    const igMain = igFiles.length ? igFiles[0] : file;
    const igMore = igFiles.length ? igFiles.slice(1) : more;
    // Out already on an app through another approval: that app is skipped.
    const twin = alreadyOut(item);
    const skip = new Set(twin && !twin.going ? twin.platforms.filter((x) => !done[x]) : []);
    if (twin && twin.going) errors.push(alreadyOutWhy(item));
    if (!errors.length && skip.size && p.platforms.every((x) => done[x] || skip.has(x)) && !Object.keys(done).length) {
      dropMedia(item);
      return actions.update(item.id, 'cancelled', { by: 'Marketing OS', event: 'cancelled', result: alreadyOutWhy(item) });
    }
    if (!errors.length) {
      const g = graphFor(creds);
      // Noted before the first call and after each platform: if Marketing OS
      // stops half-way, the post is never sent again by itself (recover).
      const sending = new Date(now()).toISOString();
      for (const platform of p.platforms) {
        if (done[platform] || skip.has(platform)) continue;
        actions.update(item.id, 'scheduled', { by: 'Marketing OS', event: 'posting', payload: { ...p, posted: { ...done }, sending } });
        try {
          // eslint-disable-next-line no-await-in-loop
          if (more.length && platform === 'facebook') done.facebook = await g.facebookCarousel(creds.pageId, [file, ...more], p.caption);
          // eslint-disable-next-line no-await-in-loop
          else if (more.length && platform === 'instagram') done.instagram = await g.instagramCarousel(creds.pageId, creds.igUserId, [igMain, ...igMore], p.caption);
          // eslint-disable-next-line no-await-in-loop
          else if (platform === 'facebook') done.facebook = p.isVideo ? await g.facebookVideo(creds.pageId, file, p.caption) : await g.facebookPhoto(creds.pageId, file, p.caption);
          // eslint-disable-next-line no-await-in-loop
          else if (platform === 'instagram') done.instagram = await g.instagram(creds.pageId, creds.igUserId, igMain, p.caption, p.isVideo);
        } catch (err) {
          errors.push(`${nice(platform)}: ${plainError(err)}`);
          if (err.message && plainError(err) !== err.message) console.warn(`[meta-post] ${platform}: ${err.message}`); // Meta's own words stay in the server log
          if (err.network && !err.maybeSent) offline = true;
          if (err.maybeSent) maybeSent = true;
        }
      }
    }
    const out = Object.keys(done);
    const payload = { ...p, posted: done };
    // No internet (the computer just woke up, the Wi-Fi dropped): nothing
    // went out, so it waits and tries again each minute, up to 10 times and
    // never past the 6 hours a late post is kept (22 Dec 2026).
    const tries = (p.netTries || 0) + 1;
    if (errors.length && offline && !maybeSent && errors.every((e) => /no internet/.test(e)) && tries <= NET_TRIES) {
      const { sending, ...rest } = payload; // eslint-disable-line no-unused-vars
      return actions.update(item.id, 'scheduled', {
        by: 'Marketing OS', event: 'waiting for internet',
        payload: { ...rest, netTries: tries, retryAt: new Date(now() + NET_WAIT_MS).toISOString() },
        result: `${out.length ? `Posted on ${out.map(nice).join(', ')}. ` : ''}No internet just now, so ${out.length ? 'the rest is' : 'nothing went out and it is'} still waiting. Trying again in a minute (${tries} of ${NET_TRIES}).`,
      });
    }
    if (errors.length && maybeSent) {
      return actions.update(item.id, 'failed', {
        by: 'Marketing OS', payload,
        result: `${out.length ? `Posted on ${out.map(nice).join(', ')}. ` : ''}The internet dropped while it was being posted, so it may or may not be out. Look at your Page and Instagram first; only pick a new time if it is not there.`,
      });
    }
    if (errors.length) {
      return actions.update(item.id, 'failed', {
        by: 'Marketing OS', payload,
        result: `${out.length ? `Posted on ${out.map(nice).join(', ')}. ` : ''}Not posted: ${errors.map(sentence).join(' ')} Fix it, then pick a new time to try again.`,
      });
    }
    dropMedia(item);
    const links = out.map((k) => done[k].url).filter(Boolean);
    const twinNote = skip.size ? ` ${[...skip].map(nice).join(' and ')} already had it, so it was not posted there again.` : '';
    const res = actions.update(item.id, 'published', { by: 'Marketing OS', payload, result: `Posted on ${out.map(nice).join(' and ')}.${links.length ? ` ${links.join(' ')}` : ''}${twinNote}` });
    await clearDuplicates(item.business || '').catch(() => {});
    return res;
  }

  // Every minute (and right after an approval): post what is due. Never
  // while paused. One run at a time: a waiter that wakes to find another
  // run already started waits again (23 Dec 2026: two waiters could both
  // start, and the second could pick up a post the first was still sending).
  let running = null;
  async function tick({ id } = {}) {
    while (running) { await running; if (!id) return; } // eslint-disable-line no-await-in-loop
    running = (async () => {
      // Approvals left waiting for a post that is already out: taken away.
      if (!id) {
        const names = [...new Set(actions.list().filter((a) => a.connector === CONNECTOR && a.status === 'pending').map((a) => a.business || ''))];
        for (const b of names) await clearDuplicates(b).catch(() => {}); // eslint-disable-line no-await-in-loop
      }
      if (paused()) return;
      const due = actions.list().filter((a) => a.connector === CONNECTOR && a.status === 'scheduled' && (!id || a.id === id)
        && Date.parse((a.payload || {}).scheduledAt) <= now()
        && !((a.payload || {}).retryAt && Date.parse(a.payload.retryAt) > now()));
      for (const a of due) {
        if (paused()) return;
        if (Date.parse(a.payload.scheduledAt) < now() - LATE_MS) {
          actions.update(a.id, 'failed', { by: 'Marketing OS', result: 'Missed its time: Marketing OS was not running then. Pick a new time to post it.' });
          continue;
        }
        if (inFlight.has(a.id)) continue;
        inFlight.add(a.id);
        try { await publish(a); } catch (err) { actions.update(a.id, 'failed', { by: 'Marketing OS', result: `Not posted: ${err.message}` }); } finally { inFlight.delete(a.id); } // eslint-disable-line no-await-in-loop
      }
    })();
    const mine = running;
    try { await mine; } finally { if (running === mine) running = null; }
  }

  // Meta's numbers for this business's published posts, on request (a read).
  // Shaped like results.js expects: { campaign, postId, platform, metrics }.
  async function readNumbers(business) {
    const creds = credsFor(business);
    if (!creds || resting()) return [];
    const g = graphFor(creds);
    const items = [];
    const published = actions.list(business).filter((a) => a.connector === CONNECTOR && ['published', 'failed'].includes(a.status) && a.payload && a.payload.posted);
    for (const a of published) {
      for (const [platform, info] of Object.entries(a.payload.posted)) {
        if (!info || !info.id) continue;
        if (resting()) return items;
        // eslint-disable-next-line no-await-in-loop
        const metrics = platform === 'facebook' ? await g.facebookNumbers(info.postId || info.id) : await g.instagramNumbers(info.id);
        items.push({ campaign: a.payload.campaign, postId: a.payload.postId, platform, metrics, fetchedAt: new Date(now()).toISOString(), mode: 'live' });
      }
    }
    // Every other recent post on the Page and Instagram (posted from the
    // phone or another app): page: true, with its link and words, so the
    // server can find the post it belongs to (results.js matchPagePosts).
    const ours = new Set(published.flatMap((a) => Object.values(a.payload.posted).flatMap((i) => (i ? [i.id, i.postId] : []))).filter(Boolean));
    const lists = [['facebook', creds.pageId, g.pagePosts, ['post_media_view', 'post_impressions_unique']], ['instagram', creds.igUserId, g.igMedia, ['views', 'reach']]];
    for (const [platform, owner, list, viewKeys] of lists) {
      if (!owner) continue;
      let got = [];
      // eslint-disable-next-line no-await-in-loop
      try { got = await list(owner); } catch (err) { continue; } // not allowed: keep the rest
      for (const p of got) {
        if (ours.has(p.id)) continue;
        if (resting()) return items;
        // eslint-disable-next-line no-await-in-loop
        const v = await g.views(p.id, viewKeys);
        items.push({ page: true, ref: p.id, platform, link: p.link, at: p.at, caption: String(p.caption).slice(0, 600), kind: p.kind || '', metrics: { ...p.metrics, ...v }, fetchedAt: new Date(now()).toISOString(), mode: 'live' });
      }
    }
    return items;
  }

  // Followers today on the Page and the Instagram account (a read). null
  // for an account Meta did not answer for; never a guess.
  async function readAudience(business) {
    const creds = credsFor(business);
    if (!creds || resting()) return null;
    const g = graphFor(creds);
    const out = { facebook: null, instagram: null };
    try {
      const d = await g.read(creds.pageId, { fields: 'followers_count,fan_count' });
      const n = typeof d.followers_count === 'number' ? d.followers_count : d.fan_count;
      if (typeof n === 'number') out.facebook = n;
    } catch (err) { /* not allowed or not there */ }
    if (creds.igUserId) {
      try {
        const d = await g.read(creds.igUserId, { fields: 'followers_count' });
        if (typeof d.followers_count === 'number') out.instagram = d.followers_count;
      } catch (err) { /* not allowed or not there */ }
    }
    return out.facebook === null && out.instagram === null ? null : out;
  }

  // Comments on the Page's and Instagram's posts of the last 14 days, as
  // Inbox messages (source 'comment'); the business's own replies are left out.
  async function readComments(business, { days = 14 } = {}) {
    const creds = credsFor(business);
    if (!creds || resting()) return [];
    const g = graphFor(creds);
    const since = now() - days * 864e5;
    const out = [];
    for (const [app, owner, list] of [['facebook', creds.pageId, g.pagePosts], ['instagram', creds.igUserId, g.igMedia]]) {
      if (!owner) continue;
      let posts = [];
      // eslint-disable-next-line no-await-in-loop
      try { posts = await list(owner, 15); } catch (err) { continue; }
      for (const p of posts.filter((x) => !x.at || Date.parse(x.at) >= since)) {
        if (resting()) return out;
        let got = [];
        // eslint-disable-next-line no-await-in-loop
        try { got = await g.comments(p.id, app); } catch (err) { continue; } // no permission: the rest still come
        for (const c of got) {
          if (c.fromId && (c.fromId === creds.pageId || c.fromId === creds.igUserId)) continue;
          out.push({
            source: 'comment', channel: app === 'instagram' ? 'Instagram comment' : 'Facebook comment',
            from: c.from || 'Someone', replyTo: c.id, text: c.text,
            externalId: `${app === 'instagram' ? 'igc' : 'fbc'}-${c.id}`, receivedAt: c.at || new Date(now()).toISOString(),
            post: { id: p.id, link: p.link, app },
          });
        }
      }
    }
    return out;
  }

  return { status, prepare, discard, cancel, reschedule, publish, tick, alreadyOutWhy, clearDuplicates, readNumbers, readAudience, readComments, permsFor, credsFor, resting, restNow, CONNECTOR, sync: async () => {}, setPaused: async () => {} };
}

module.exports = { createPublisher, CONNECTOR, plainError };
