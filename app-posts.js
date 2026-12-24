// A post's video sent to TikTok or YouTube by Marketing OS (13 Dec 2026),
// only after a person's Approve, and never made public by it:
// - TikTok: the video goes to the business's TikTok inbox as a draft
//   (Content Posting API, inbox upload). The person adds the words and posts
//   it in TikTok. TikTok lets an app post publicly only after its own audit.
// - YouTube (23 Dec 2026, the owner's choice: it posts itself, like Facebook
//   and Instagram): uploaded with the title and who can see it (Public,
//   Unlisted or Private) the person picked, now or at a time. A time is kept
//   by YouTube itself (private until then, publishAt), so it goes public with
//   the computer off. The video's link comes back and is saved on the post,
//   so its views are read by themselves. If YouTube keeps it private anyway
//   (an app Google has not reviewed), the result says so and links to Studio.
// TikTok's post then needs its link pasted on the post card. No skill or
// model reaches any of this.
//
// Field names follow TikTok's and Google's guides and have only been tried
// against stand-ins in the tests: check them before the first real upload.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { fitVideo: fitVideoTo, TIKTOK } = require('./connectors/meta-post/video-fit');

const CONNECTOR = 'app-post';
const ACTION = 'upload_video';
const MAX_BYTES = 64 * 1024 * 1024; // one TikTok chunk; longer videos are made elsewhere
const APPS = {
  tiktok: { label: 'TikTok', connector: 'tiktok-post', env: 'TIKTOK_POST_REFRESH_TOKEN', open: 'https://www.tiktok.com/messages', finish: 'Open TikTok, find it in your inbox, add the words and post it.' },
  youtube: { label: 'YouTube', connector: 'youtube-post', env: 'YOUTUBE_REFRESH_TOKEN', open: 'https://studio.youtube.com/', finish: 'It is on your channel.' },
};
// The video id in a YouTube or TikTok link ('' when it is not one).
// A video made with AI: an Ad film version, an AI clip, or a video whose
// shots include AI ones (media.js items).
function isAiVideo(item) {
  if (!item) return false;
  if (item.aiMade || ['film', 'higgsfield'].includes(item.source)) return true;
  return Array.isArray(item.shots) && item.shots.some((s) => s && (s.ai || s.source === 'higgsfield'));
}

function youtubeId(link) {
  try {
    const u = new URL(String(link));
    if (/(^|\.)youtu\.be$/i.test(u.hostname)) return (u.pathname.match(/^\/([\w-]{6,})/) || [])[1] || '';
    if (!/(^|\.)youtube\.com$/i.test(u.hostname)) return '';
    return u.searchParams.get('v') || (u.pathname.match(/^\/(?:shorts|embed|live|video)\/([\w-]{6,})/) || [])[1] || '';
  } catch (err) { return ''; }
}
function tiktokId(link) {
  try {
    const u = new URL(String(link));
    if (!/(^|\.)tiktok\.com$/i.test(u.hostname)) return '';
    return (u.pathname.match(/\/(?:video|photo)\/(\d{8,})/) || [])[1] || '';
  } catch (err) { return ''; }
}
const numbersOf = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== null && v !== '').map(([k, v]) => [k, Number(v)]).filter(([, v]) => Number.isFinite(v) && v >= 0));
const clip = (s, n) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, n);
// YouTube: who can see it, and the words it takes (no < or > in a title).
const SEE = { public: 'Public', unlisted: 'Unlisted', private: 'Private' };
const ytTitle = (s) => clip(String(s || '').replace(/[<>]/g, ''), 100);
const whenWords = (iso) => new Date(iso).toLocaleString('en-MY', { timeZone: 'Asia/Kuala_Lumpur', weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

// isLinked(business, connectorId): switched on in Connected apps.
function createAppPosts({ actions, media, settings = {}, tokens, labelFor = (b) => b || 'AP Hair', paused = () => false, isLinked = () => true, fetchImpl = (...a) => globalThis.fetch(...a), fitVideo = fitVideoTo, now = () => Date.now() }) {
  const isAppPost = (a) => Boolean(a && a.connector === CONNECTOR && a.action === ACTION);
  // The keys belong to one business (settings.json meta.postBusiness, as for
  // Facebook and Instagram); others use the same names ending in _<BUSINESS>.
  const suffixOf = (business) => ((business || '') === ((settings.meta && settings.meta.postBusiness) || '') ? '' : `_${String(business).toUpperCase().replace(/[^A-Z0-9]+/g, '_')}`);
  function ready(business, app) {
    const a = APPS[app];
    if (!a) return { ready: false, reason: 'Unknown app.' };
    const name = `${a.env}${suffixOf(business)}`;
    const base = app === 'tiktok' ? ['TIKTOK_CLIENT_KEY', 'TIKTOK_CLIENT_SECRET'] : ['GOOGLE_OAUTH_CLIENT_ID', 'GOOGLE_OAUTH_CLIENT_SECRET'];
    const missing = [name, ...base].filter((n) => !process.env[n]);
    if (missing.length) return { ready: false, name, reason: `${a.label} is not connected for ${labelFor(business)} yet (${missing.join(', ')} in .env). The steps are in docs/APP_SETUP.md.` };
    if (!isLinked(business, a.connector)) return { ready: false, name, reason: `Switch on "${a.connector === 'tiktok-post' ? 'TikTok posting' : 'YouTube uploads'}" in Connected apps first.` };
    return { ready: true, name, reason: '' };
  }

  function status(business) {
    return Object.fromEntries(Object.keys(APPS).map((app) => [app, { ...ready(business, app), name: undefined, label: APPS[app].label, open: APPS[app].open, finish: APPS[app].finish }]));
  }

  async function prepare(business, { app, mediaId, text = '', title = '', draft = '', visibility = 'public', publishAt = '' } = {}) {
    const a = APPS[app];
    if (!a) return { error: 'Pick TikTok or YouTube.' };
    const r = ready(business, app);
    if (!r.ready) return { error: r.reason };
    const item = media.list(business).find((m) => m.id === String(mediaId || ''));
    if (!item || item.kind !== 'video') return { error: `Add the video to this post first: ${a.label} takes videos only.` };
    if (!(item.file && ['ok', 'real'].includes(item.check))) return { error: 'Check the video first: tick "The product looks the same as my real one".' };
    const file = media.fileOf(business, item.id);
    if (!file) return { error: 'The video file was not found.' };
    if (fs.statSync(file.path).size > MAX_BYTES) return { error: 'The video is over 64 MB. Make a shorter one.' };
    // The same post's video is sent once (23 Dec 2026, after a Facebook post
    // went out twice from two presses): one already going or, on YouTube,
    // already up is not sent again. Use again in Past posts makes a new post.
    const before = actions.list(business).find((x) => isAppPost(x) && (x.payload || {}).app === app && x.payload.mediaId === item.id
      && (x.draft || '') === String(draft || '') && (x.status === 'running' || (app === 'youtube' && x.status === 'done')));
    if (before) {
      const link = (String(before.result || '').match(/https:\/\/www\.youtube\.com\/watch\?v=[\w-]+/) || [])[0];
      return { error: before.status === 'running' ? `This video is being sent to ${a.label} now. Wait a moment.` : `This post's video is already on YouTube${link ? `: ${link}` : ''}. It was not sent a second time.`, ...(link ? { link } : {}) };
    }
    // TikTok's own video rules (22 Dec 2026): checked before approval; a copy
    // in the format TikTok takes is made when that mends it (video-fit.js).
    let fitted = null;
    let videoCheck = null;
    if (app === 'tiktok') {
      const into = path.join(path.dirname(file.path), `${item.id}.tiktok.mp4`);
      videoCheck = await fitVideo(file.path, TIKTOK, into);
      if (!videoCheck.ok) return { error: `TikTok can't take this video: ${videoCheck.problems.join('; ')}.` };
      if (videoCheck.fixed) fitted = { file: path.basename(into), hash: crypto.createHash('sha256').update(fs.readFileSync(into)).digest('hex') };
    }
    const yt = app === 'youtube';
    const words = yt ? String(text || '').replace(/[<>]/g, '').trim().slice(0, 4900) : clip(text, 4900);
    const name = yt ? (ytTitle(title) || ytTitle(words.split('\n')[0]) || `${labelFor(business)} video`) : (clip(title, 95) || clip(words.split('\n')[0], 95) || `${labelFor(business)} video`);
    // YouTube: who sees it, and an optional time that YouTube itself keeps.
    let see = 'private';
    let at = '';
    if (yt) {
      see = SEE[visibility] ? visibility : '';
      if (!see) return { error: 'Pick who can see it: Public, Unlisted or Private.' };
      if (publishAt) {
        const t = Date.parse(publishAt);
        if (!Number.isFinite(t) || t < now() + 2 * 60 * 1000) return { error: 'Pick a time at least 2 minutes from now, or choose Now.' };
        if (see !== 'public') return { error: 'A time is for making it public. For Unlisted or Private, choose Now.' };
        at = new Date(t).toISOString();
      }
    }
    // Made with AI (an Ad film, an AI clip or a video with AI shots): YouTube
    // is told so (its "altered or synthetic content" box); TikTok has no such
    // field for inbox drafts, so the preview reminds the person to switch on
    // its AI-generated label when they post it.
    const ai = isAiVideo(item);
    const action = actions.propose({
      business, connector: CONNECTOR, action: ACTION, source: 'owner', draft,
      summary: !yt ? 'Video to your TikTok inbox, as a draft' : at ? `YouTube video, public on ${whenWords(at)}` : `YouTube video, ${SEE[see].toLowerCase()}`,
      preview: [
        !yt ? 'Goes to your TikTok inbox as a draft. Nobody sees it until you post it in TikTok.'
          : at ? `Uploaded to YouTube now and kept private; YouTube makes it public on ${whenWords(at)}, even with this computer off.`
            : see === 'public' ? 'Goes on your YouTube channel now, for everyone.' : see === 'unlisted' ? 'Goes on YouTube now; only people with the link can see it.' : 'Goes on YouTube now as private; only you can see it.',
        app === 'youtube' ? `Title: ${name}` : '',
        ai ? (app === 'youtube' ? 'Marked on YouTube as altered or synthetic content (made with AI).' : 'Made with AI: switch on TikTok\'s "AI-generated content" label when you post it.') : '',
        words ? `\n${words}` : '',
      ].filter(Boolean).join('\n'),
      payload: { app, mediaId: item.id, title: name, text: words, ai, ...(yt ? { visibility: see, ...(at ? { publishAt: at } : {}) } : {}), ...(fitted ? { fitted } : {}) },
    });
    return { action, ...(videoCheck ? { videoCheck } : {}) };
  }

  // Two approvals of the same post's video (prepared twice, both waiting):
  // once one is going or went, the other is not sent (24 Dec 2026). "" when
  // it may go. TikTok may be prepared again after a draft was sent.
  function alreadySentWhy(action) {
    const p = action.payload || {};
    const other = actions.list(action.business || '').find((x) => isAppPost(x) && x.id !== action.id
      && (x.payload || {}).app === p.app && x.payload.mediaId === p.mediaId && (x.draft || '') === (action.draft || '')
      && (x.status === 'running' || (x.status === 'done' && (p.app === 'youtube' || Date.parse(x.decidedAt) >= Date.parse(action.createdAt)))));
    if (!other) return '';
    const label = p.app === 'youtube' ? 'YouTube' : 'TikTok';
    return other.status === 'running' ? `This video is being sent to ${label} now. It was not sent a second time.` : `This post's video already went to ${label}. It was not sent a second time.`;
  }

  // Runs inside actions.decide(), after a person's Approve.
  async function run(action) {
    const p = action.payload || {};
    const business = action.business || '';
    const twice = action.id ? alreadySentWhy(action) : '';
    if (twice) throw new Error(twice);
    if (paused()) throw new Error('Sending is paused. Switch it back on in Settings first.');
    const r = ready(business, p.app);
    if (!r.ready) throw new Error(r.reason);
    const file = media.fileOf(business, p.mediaId);
    if (!file) throw new Error('The video file was not found.');
    let bytes = fs.readFileSync(file.path);
    // The copy made to fit TikTok at Check, if one was needed.
    if (p.fitted) {
      const copy = path.join(path.dirname(file.path), path.basename(String(p.fitted.file)));
      try { bytes = fs.readFileSync(copy); } catch (err) { throw new Error('The TikTok copy of the video is missing. Prepare it again from the post.'); }
      if (crypto.createHash('sha256').update(bytes).digest('hex') !== p.fitted.hash) throw new Error('The TikTok copy of the video changed after you approved it, so nothing was sent.');
    }
    return p.app === 'tiktok' ? tiktokInbox(r.name, bytes) : youtubeUpload(r.name, bytes, p);
  }

  async function answer(res, what) {
    const data = await res.json().catch(() => ({}));
    const err = data.error && (data.error.message || (data.error.code !== 'ok' && data.error.code));
    if (!res.ok || err) throw new Error(`${what} said: ${err || `HTTP ${res.status}`}`.slice(0, 400));
    return data;
  }

  async function tiktokInbox(name, bytes) {
    const token = await tokens.tiktok(name);
    const auth = { Authorization: `Bearer ${token}` };
    const init = await answer(await fetchImpl('https://open.tiktokapis.com/v2/post/publish/inbox/video/init/', {
      method: 'POST', headers: { ...auth, 'Content-Type': 'application/json; charset=UTF-8' },
      body: JSON.stringify({ source_info: { source: 'FILE_UPLOAD', video_size: bytes.length, chunk_size: bytes.length, total_chunk_count: 1 } }),
    }), 'TikTok');
    const { publish_id: id, upload_url: url } = init.data || {};
    if (!id || !url) throw new Error('TikTok did not give an upload address.');
    const put = await fetchImpl(url, { method: 'PUT', headers: { 'Content-Type': 'video/mp4', 'Content-Length': String(bytes.length), 'Content-Range': `bytes 0-${bytes.length - 1}/${bytes.length}` }, body: bytes });
    if (!put.ok) throw new Error(`TikTok did not take the video (HTTP ${put.status}).`);
    return `Sent to your TikTok inbox as a draft. ${APPS.tiktok.finish}`;
  }

  // Before 23 Dec 2026 every upload was private, for the person to make
  // public in Studio; an old approval with no visibility stays private.
  async function youtubeUpload(name, bytes, p) {
    const token = await tokens.google(name);
    const want = p.publishAt ? 'private' : (SEE[p.visibility] ? p.visibility : 'private');
    const start = await fetchImpl('https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json; charset=UTF-8', 'X-Upload-Content-Type': 'video/mp4', 'X-Upload-Content-Length': String(bytes.length) },
      body: JSON.stringify({ snippet: { title: p.title, description: p.text, categoryId: '22' }, status: { privacyStatus: want, ...(p.publishAt ? { publishAt: p.publishAt } : {}), selfDeclaredMadeForKids: false, ...(p.ai ? { containsSyntheticMedia: true } : {}) } }),
    });
    if (!start.ok) await answer(start, 'YouTube');
    const where = start.headers.get('location');
    if (!where || !/^https:\/\/www\.googleapis\.com\//.test(where)) throw new Error('YouTube did not give an upload address.');
    const done = await answer(await fetchImpl(where, { method: 'PUT', headers: { 'Content-Type': 'video/mp4' }, body: bytes }), 'YouTube');
    if (!done.id) throw new Error('YouTube did not say which video it made.');
    const got = (done.status || {}).privacyStatus || '';
    const link = `https://www.youtube.com/watch?v=${done.id}`;
    const studio = `https://studio.youtube.com/video/${done.id}/edit`;
    // Kept more private than asked: Google keeps uploads from an app it has
    // not reviewed private. It is up; the person makes it public in Studio.
    if (want !== 'private' && got === 'private') return `On YouTube, but YouTube kept it private: it keeps videos from an app Google has not reviewed private. Make it ${SEE[want].toLowerCase()} in YouTube Studio: ${studio} . Link: ${link}`;
    if (got && got !== want) throw new Error(`YouTube made it ${got}, not ${want}. Look in YouTube Studio now: ${studio}`);
    if (p.publishAt) return `On YouTube, private until ${whenWords(p.publishAt)}, when YouTube makes it public. Link: ${link}`;
    return `On YouTube (${SEE[want].toLowerCase()}). Link: ${link}`;
  }

  // Views, likes and comments of the videos whose links were pasted on posts
  // (13 Dec 2026), read every hour by the server, never by a skill. Only
  // reads: YouTube videos.list (statistics), TikTok video/query (needs the
  // video.list scope on the TikTok key). One item per video found, in the
  // shape results.js matches by link; a video the app did not answer for is
  // left out, never 0.
  async function readViews(business, links = []) {
    const items = [];
    const at = new Date().toISOString();
    const yt = [...new Set(links.map(youtubeId).filter(Boolean))];
    if (yt.length && ready(business, 'youtube').ready) {
      const token = await tokens.google(ready(business, 'youtube').name);
      for (let i = 0; i < yt.length; i += 50) {
        const ids = yt.slice(i, i + 50).join(',');
        // eslint-disable-next-line no-await-in-loop
        const d = await answer(await fetchImpl(`https://www.googleapis.com/youtube/v3/videos?part=statistics&id=${encodeURIComponent(ids)}`, { headers: { Authorization: `Bearer ${token}` } }), 'YouTube');
        for (const v of d.items || []) {
          const st = v.statistics || {};
          items.push({ page: true, ref: `yt:${v.id}`, platform: 'youtube', link: `https://www.youtube.com/watch?v=${v.id}`, at: '', caption: '', metrics: numbersOf({ views: st.viewCount, likes: st.likeCount, comments: st.commentCount }), fetchedAt: at, mode: 'live' });
        }
      }
    }
    const tt = [...new Set(links.map(tiktokId).filter(Boolean))];
    if (tt.length && ready(business, 'tiktok').ready) {
      const token = await tokens.tiktok(ready(business, 'tiktok').name);
      for (let i = 0; i < tt.length; i += 20) {
        // eslint-disable-next-line no-await-in-loop
        const d = await answer(await fetchImpl('https://open.tiktokapis.com/v2/video/query/?fields=id,view_count,like_count,comment_count,share_url', {
          method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json; charset=UTF-8' },
          body: JSON.stringify({ filters: { video_ids: tt.slice(i, i + 20) } }),
        }), 'TikTok');
        for (const v of (d.data && d.data.videos) || []) {
          items.push({ page: true, ref: `tt:${v.id}`, platform: 'tiktok', link: v.share_url || `https://www.tiktok.com/video/${v.id}`, at: '', caption: '', metrics: numbersOf({ views: v.view_count, likes: v.like_count, comments: v.comment_count }), fetchedAt: at, mode: 'live' });
        }
      }
    }
    return items;
  }

  return { status, ready, prepare, run, isAppPost, readViews };
}

module.exports = { createAppPosts, youtubeId, tiktokId, isAiVideo };
