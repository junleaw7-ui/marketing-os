// A post's video sent to TikTok or YouTube by Marketing OS (13 Dec 2026),
// only after a person's Approve, and never made public by it:
// - TikTok: the video goes to the business's TikTok inbox as a draft
//   (Content Posting API, inbox upload). The person adds the words and posts
//   it in TikTok. TikTok lets an app post publicly only after its own audit.
// - YouTube: the video is uploaded as private (YouTube Data API,
//   videos.insert). The person makes it public in YouTube Studio. Google
//   keeps uploads from an app it has not audited private anyway.
// Either way the person then pastes the post's link on the post card, so
// Results and Advertise can find it. No skill or model reaches any of this.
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
  youtube: { label: 'YouTube', connector: 'youtube-post', env: 'YOUTUBE_REFRESH_TOKEN', open: 'https://studio.youtube.com/', finish: 'Open YouTube Studio, check it and make it public.' },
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

// isLinked(business, connectorId): switched on in Connected apps.
function createAppPosts({ actions, media, settings = {}, tokens, labelFor = (b) => b || 'AP Hair', paused = () => false, isLinked = () => true, fetchImpl = (...a) => globalThis.fetch(...a), fitVideo = fitVideoTo }) {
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

  async function prepare(business, { app, mediaId, text = '', title = '', draft = '' } = {}) {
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
    const words = clip(text, 4900);
    const name = clip(title, 95) || clip(words.split('\n')[0], 95) || `${labelFor(business)} video`;
    // Made with AI (an Ad film, an AI clip or a video with AI shots): YouTube
    // is told so (its "altered or synthetic content" box); TikTok has no such
    // field for inbox drafts, so the preview reminds the person to switch on
    // its AI-generated label when they post it.
    const ai = isAiVideo(item);
    const action = actions.propose({
      business, connector: CONNECTOR, action: ACTION, source: 'owner', draft,
      summary: app === 'tiktok' ? 'Video to your TikTok inbox, as a draft' : 'Video to YouTube, as private',
      preview: [
        app === 'tiktok' ? 'Goes to your TikTok inbox as a draft. Nobody sees it until you post it in TikTok.' : 'Uploaded to YouTube as private. Nobody sees it until you make it public in YouTube Studio.',
        app === 'youtube' ? `Title: ${name}` : '',
        ai ? (app === 'youtube' ? 'Marked on YouTube as altered or synthetic content (made with AI).' : 'Made with AI: switch on TikTok\'s "AI-generated content" label when you post it.') : '',
        words ? `\n${words}` : '',
      ].filter(Boolean).join('\n'),
      payload: { app, mediaId: item.id, title: name, text: words, ai, ...(fitted ? { fitted } : {}) },
    });
    return { action, ...(videoCheck ? { videoCheck } : {}) };
  }

  // Runs inside actions.decide(), after a person's Approve.
  async function run(action) {
    const p = action.payload || {};
    const business = action.business || '';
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
    return p.app === 'tiktok' ? tiktokInbox(r.name, bytes) : youtubePrivate(r.name, bytes, p);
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

  async function youtubePrivate(name, bytes, p) {
    const token = await tokens.google(name);
    const start = await fetchImpl('https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json; charset=UTF-8', 'X-Upload-Content-Type': 'video/mp4', 'X-Upload-Content-Length': String(bytes.length) },
      body: JSON.stringify({ snippet: { title: p.title, description: p.text, categoryId: '22' }, status: { privacyStatus: 'private', selfDeclaredMadeForKids: false, ...(p.ai ? { containsSyntheticMedia: true } : {}) } }),
    });
    if (!start.ok) await answer(start, 'YouTube');
    const where = start.headers.get('location');
    if (!where || !/^https:\/\/www\.googleapis\.com\//.test(where)) throw new Error('YouTube did not give an upload address.');
    const done = await answer(await fetchImpl(where, { method: 'PUT', headers: { 'Content-Type': 'video/mp4' }, body: bytes }), 'YouTube');
    if (!done.id) throw new Error('YouTube did not say which video it made.');
    if ((done.status || {}).privacyStatus !== 'private') throw new Error(`YouTube made it ${(done.status || {}).privacyStatus || 'something else'}, not private. Look in YouTube Studio now.`);
    return `Uploaded to YouTube as private: https://studio.youtube.com/video/${done.id}/edit . ${APPS.youtube.finish}`;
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

  const isAppPost = (a) => Boolean(a && a.connector === CONNECTOR && a.action === ACTION);
  return { status, ready, prepare, run, isAppPost, readViews };
}

module.exports = { createAppPosts, youtubeId, tiktokId, isAiVideo };
