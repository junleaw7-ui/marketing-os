// Facebook Page and Instagram posting through Meta's Graph API, called only
// by the dashboard server (publisher.js) after the owner approved a post.
// No model ever reaches these functions. Tokens come from .env and are never
// put in a log, an error message or an action file.
//
// Facebook: a photo goes to /{page}/photos, a video to /{page}/videos.
// Instagram needs the photo or video at a public web address. Marketing OS
// runs on the owner's computer, so the file is first uploaded to the Page
// as an unpublished, temporary photo (or unpublished video); Meta's own copy
// is then the public address Instagram fetches. The temporary photo is
// deleted again once Instagram has its copy.
// A video goes to Instagram by its own upload (22 Dec 2026): the file itself
// is sent to Meta's upload address (rupload, "resumable upload"), because
// Instagram often could not read the Page video's address and answered that
// the format was not supported, even for a correct H.264/AAC 9:16 file.
const fs = require('fs');
const path = require('path');

const version = () => process.env.META_GRAPH_VERSION || 'v23.0';
const base = (video) => {
  const custom = process.env.META_GRAPH_BASE || '';
  if (/^http:\/\/127\.0\.0\.1:\d+$/.test(custom)) return custom; // tests only
  return video ? 'https://graph-video.facebook.com' : 'https://graph.facebook.com';
};
const url = (p, video) => `${base(video)}/${version()}/${p}`;
// Where an Instagram video's bytes go. Only Meta's own upload host (or the
// stand-in in tests) ever gets the token.
const uploadUrl = (containerId) => {
  const custom = process.env.META_GRAPH_BASE || '';
  const host = /^http:\/\/127\.0\.0\.1:\d+$/.test(custom) ? custom : 'https://rupload.facebook.com';
  return `${host}/ig-api-upload/${version()}/${encodeURIComponent(containerId)}`;
};

// Meta's error text, without anything that could hold a token.
function metaError(data, status) {
  const e = (data && data.error) || {};
  const msg = String(e.error_user_msg || e.message || `HTTP ${status}`).replace(/access_token=[^&\s]+/g, 'access_token=…');
  const err = new Error(msg);
  err.code = e.code;
  err.subcode = e.error_subcode;
  return err;
}

function createGraph({ token, fetchImpl = globalThis.fetch, wait = (ms) => new Promise((r) => setTimeout(r, ms)) }) {
  async function call(method, p, { form, query, video, timeout = 60000 } = {}) {
    // locale: Meta's error words in English, not in the account's own
    // language (a Chinese error reached the owner on 22 Dec 2026).
    const qs = new URLSearchParams({ locale: 'en_US', ...(query || {}), access_token: token });
    const opts = { method, signal: AbortSignal.timeout(timeout) };
    if (form) opts.body = form;
    // The internet down (or the computer just woken up): no answer at all.
    // A step that puts something out (Facebook post, Instagram publish) may
    // have reached Meta before the answer was lost: `maybeSent`, never tried
    // again by itself. Any other step is safe to try again.
    const puts = method === 'POST' && (/\/(media_publish|feed)$/.test(p) || (/\/(photos|videos)$/.test(p) && !(form && typeof form.get === 'function' && form.get('published') === 'false')));
    let res;
    try {
      res = await fetchImpl(`${url(p, video)}?${qs}`, opts);
    } catch (e) {
      // Never connected (no address, refused, no network): nothing reached Meta.
      const code = String((e && e.cause && e.cause.code) || (e && e.code) || '');
      const neverConnected = /^(ENOTFOUND|EAI_AGAIN|ECONNREFUSED|ENETUNREACH|EHOSTUNREACH|ENETDOWN|UND_ERR_CONNECT_TIMEOUT)$/.test(code);
      const maybe = puts && !neverConnected;
      const err = new Error(maybe ? 'The internet dropped while Meta was posting it' : 'Could not reach Facebook and Instagram (no internet)');
      err.network = true;
      err.maybeSent = maybe;
      throw err;
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data.error) throw metaError(data, res.status);
    return data;
  }
  const fileBlob = (file, type) => new Blob([fs.readFileSync(file)], { type });
  // The name sent with the file keeps its ending (.mp4, .jpg). Facebook's
  // video upload reads the format from it: a video sent as just "video" was
  // refused as "a format that isn't supported" (22 Dec 2026), for a correct
  // H.264/AAC file. That was also the first Instagram video failure, back
  // when Instagram's copy went through the same Page video upload.
  const nameOf = (file) => path.basename(file);
  const mimeOf = (file) => (/\.png$/i.test(file) ? 'image/png' : /\.mov$/i.test(file) ? 'video/quicktime' : /\.mp4$/i.test(file) ? 'video/mp4' : 'image/jpeg');

  // What this token may do, from Meta's debug_token (a read).
  async function permissions() {
    const d = await call('GET', 'debug_token', { query: { input_token: token } });
    const data = d.data || {};
    return { valid: Boolean(data.is_valid), type: data.type || '', scopes: Array.isArray(data.scopes) ? data.scopes : [] };
  }

  async function facebookPhoto(pageId, file, message) {
    const form = new FormData();
    form.append('source', fileBlob(file, mimeOf(file)), nameOf(file));
    form.append('message', message);
    const out = await call('POST', `${pageId}/photos`, { form });
    const postId = out.post_id || out.id;
    return { id: out.id, postId, url: `https://www.facebook.com/${postId}` };
  }

  async function facebookVideo(pageId, file, description) {
    const form = new FormData();
    form.append('source', fileBlob(file, mimeOf(file)), nameOf(file));
    form.append('description', description);
    const out = await call('POST', `${pageId}/videos`, { form, video: true, timeout: 300000 });
    return { id: out.id, postId: out.id, url: `https://www.facebook.com/${out.id}` };
  }

  // A public copy of the file for Instagram to fetch: an unpublished Page
  // photo or video. Returns { address, cleanup }.
  async function publicCopy(pageId, file, isVideo) {
    const form = new FormData();
    form.append('source', fileBlob(file, mimeOf(file)), nameOf(file));
    form.append('published', 'false');
    if (!isVideo) form.append('temporary', 'true');
    const up = await call('POST', `${pageId}/${isVideo ? 'videos' : 'photos'}`, { form, video: isVideo, timeout: isVideo ? 300000 : 60000 });
    let address = '';
    for (let i = 0; i < (isVideo ? 40 : 5) && !address; i += 1) {
      // eslint-disable-next-line no-await-in-loop
      const info = await call('GET', up.id, { query: { fields: isVideo ? 'source' : 'images' } });
      address = isVideo ? info.source || '' : ((info.images || []).sort((a, b) => b.width - a.width)[0] || {}).source || '';
      // eslint-disable-next-line no-await-in-loop
      if (!address) await wait(isVideo ? 5000 : 1500);
    }
    if (!address) throw new Error('Meta did not give a web address for the file in time, so Instagram could not fetch it.');
    return { address, cleanup: () => call('DELETE', up.id).catch(() => {}) };
  }

  // Instagram fetches and processes a file before it can be published.
  async function ready(containerId, isVideo) {
    let status = '';
    for (let i = 0; i < (isVideo ? 60 : 10); i += 1) {
      // eslint-disable-next-line no-await-in-loop
      const st = await call('GET', containerId, { query: { fields: 'status_code,status' } });
      status = st.status_code || '';
      if (status === 'FINISHED') return;
      if (status === 'ERROR' || status === 'EXPIRED') throw new Error(`Instagram could not use the file (${st.status || status}).`);
      // eslint-disable-next-line no-await-in-loop
      await wait(isVideo ? 5000 : 2000);
    }
    throw new Error('Instagram took too long to get the file ready.');
  }
  async function publishIg(igUserId, containerId) {
    const out = await call('POST', `${igUserId}/media_publish`, { form: new URLSearchParams({ creation_id: containerId }) });
    let permalink = '';
    try { permalink = (await call('GET', out.id, { query: { fields: 'permalink' } })).permalink || ''; } catch (err) { /* link is optional */ }
    return { id: out.id, url: permalink };
  }

  // An Instagram Reel from the file itself: make the container, send the
  // bytes to Meta's upload address, wait until Instagram has processed it.
  async function instagramVideo(igUserId, file, caption) {
    const container = await call('POST', `${igUserId}/media`, {
      form: new URLSearchParams({ media_type: 'REELS', upload_type: 'resumable', caption }),
    });
    const buf = fs.readFileSync(file);
    const res = await fetchImpl(uploadUrl(container.id), {
      method: 'POST',
      headers: { Authorization: `OAuth ${token}`, offset: '0', file_size: String(buf.length), 'Content-Type': 'application/octet-stream' },
      body: buf,
      signal: AbortSignal.timeout(300000),
    }).catch(() => { const err = new Error('Could not reach Instagram to send the video (no internet)'); err.network = true; throw err; });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data.error || data.success === false) {
      throw metaError(data.error ? data : { error: { message: (data.debug_info && data.debug_info.message) || `Instagram did not take the video (HTTP ${res.status}).` } }, res.status);
    }
    await ready(container.id, true);
    return publishIg(igUserId, container.id);
  }

  async function instagram(pageId, igUserId, file, caption, isVideo) {
    if (isVideo) return instagramVideo(igUserId, file, caption);
    const copy = await publicCopy(pageId, file, isVideo);
    try {
      const container = await call('POST', `${igUserId}/media`, {
        form: new URLSearchParams({ image_url: copy.address, caption }),
      });
      await ready(container.id, isVideo);
      return await publishIg(igUserId, container.id);
    } finally {
      await copy.cleanup();
    }
  }

  // A carousel (2 to 10 photos people swipe), 21 Dec 2026. Facebook: each
  // photo is uploaded unpublished, then one Page post carries them all
  // (attached_media). Instagram: one item container per photo, then a
  // CAROUSEL container with those children and the caption.
  async function facebookCarousel(pageId, files, message) {
    const ids = [];
    for (const file of files) {
      const form = new FormData();
      form.append('source', fileBlob(file, mimeOf(file)), nameOf(file));
      form.append('published', 'false');
      // eslint-disable-next-line no-await-in-loop
      ids.push((await call('POST', `${pageId}/photos`, { form })).id);
    }
    const form = new URLSearchParams({ message });
    ids.forEach((id, i) => form.append(`attached_media[${i}]`, JSON.stringify({ media_fbid: id })));
    const out = await call('POST', `${pageId}/feed`, { form });
    return { id: out.id, postId: out.id, url: `https://www.facebook.com/${out.id}` };
  }

  async function instagramCarousel(pageId, igUserId, files, caption) {
    const copies = [];
    try {
      const children = [];
      for (const file of files) {
        // eslint-disable-next-line no-await-in-loop
        const copy = await publicCopy(pageId, file, false);
        copies.push(copy);
        // eslint-disable-next-line no-await-in-loop
        const child = await call('POST', `${igUserId}/media`, { form: new URLSearchParams({ image_url: copy.address, is_carousel_item: 'true' }) });
        // eslint-disable-next-line no-await-in-loop
        await ready(child.id, false);
        children.push(child.id);
      }
      const container = await call('POST', `${igUserId}/media`, { form: new URLSearchParams({ media_type: 'CAROUSEL', children: children.join(','), caption }) });
      await ready(container.id, false);
      return await publishIg(igUserId, container.id);
    } finally {
      for (const c of copies) await c.cleanup(); // eslint-disable-line no-await-in-loop
    }
  }

  // Read-only numbers for a published post. Metric names change across
  // Graph versions, so each is asked on its own and missing ones are skipped.
  async function facebookNumbers(postId) {
    const metrics = {};
    try {
      const d = await call('GET', postId, { query: { fields: 'reactions.summary(total_count).limit(0),comments.summary(total_count).limit(0)' } });
      if (d.reactions && d.reactions.summary) metrics.post_reactions_by_type_total = d.reactions.summary.total_count;
      if (d.comments && d.comments.summary) metrics.comments = d.comments.summary.total_count;
    } catch (err) { /* keep going */ }
    for (const m of ['post_media_view', 'post_impressions_unique']) {
      try {
        // eslint-disable-next-line no-await-in-loop
        const d = await call('GET', `${postId}/insights`, { query: { metric: m } });
        const v = d.data && d.data[0] && d.data[0].values && d.data[0].values[0] && d.data[0].values[0].value;
        if (typeof v === 'number') { metrics[m] = v; break; }
      } catch (err) { /* metric not available */ }
    }
    return metrics;
  }

  async function instagramNumbers(mediaId) {
    const metrics = {};
    try {
      const d = await call('GET', mediaId, { query: { fields: 'like_count,comments_count' } });
      if (typeof d.like_count === 'number') metrics.likes = d.like_count;
      if (typeof d.comments_count === 'number') metrics.comments = d.comments_count;
    } catch (err) { /* keep going */ }
    for (const m of ['views', 'reach']) {
      try {
        // eslint-disable-next-line no-await-in-loop
        const d = await call('GET', `${mediaId}/insights`, { query: { metric: m } });
        const v = d.data && d.data[0] && d.data[0].values && d.data[0].values[0] && d.data[0].values[0].value;
        if (typeof v === 'number') { metrics[m] = v; break; }
      } catch (err) { /* metric not available */ }
    }
    return metrics;
  }

  // Any read: the list of posts that can be advertised (meta-ads).
  const read = (p, query) => call('GET', p, { query });

  // The Page's and the Instagram account's own recent posts (13 Dec 2026),
  // also the ones posted from the phone: id, link, words, time, and the
  // likes and comments that come with the list. Views are read per post.
  async function pagePosts(pageId, limit = 30) {
    const d = await call('GET', `${pageId}/posts`, { query: { limit: String(limit), fields: 'id,permalink_url,created_time,message,reactions.summary(total_count).limit(0),comments.summary(total_count).limit(0)' } });
    return (d.data || []).map((p) => ({
      id: p.id, link: p.permalink_url || '', at: p.created_time || '', caption: p.message || '',
      metrics: {
        ...(p.reactions && p.reactions.summary ? { post_reactions_by_type_total: p.reactions.summary.total_count } : {}),
        ...(p.comments && p.comments.summary ? { comments: p.comments.summary.total_count } : {}),
      },
    }));
  }
  async function igMedia(igUserId, limit = 30) {
    const d = await call('GET', `${igUserId}/media`, { query: { limit: String(limit), fields: 'id,permalink,timestamp,caption,like_count,comments_count,media_type' } });
    return (d.data || []).map((p) => ({
      id: p.id, link: p.permalink || '', at: p.timestamp || '', caption: p.caption || '', kind: igKind(p.media_type),
      metrics: {
        ...(typeof p.like_count === 'number' ? { likes: p.like_count } : {}),
        ...(typeof p.comments_count === 'number' ? { comments: p.comments_count } : {}),
      },
    }));
  }
  // Views alone, for a post whose likes and comments came with the list.
  async function views(id, metrics) {
    for (const m of metrics) {
      try {
        // eslint-disable-next-line no-await-in-loop
        const d = await call('GET', `${id}/insights`, { query: { metric: m } });
        const v = d.data && d.data[0] && d.data[0].values && d.data[0].values[0] && d.data[0].values[0].value;
        if (typeof v === 'number') return { [m]: v };
      } catch (err) { /* metric not available */ }
    }
    return {};
  }

  // The comments on one post (19 Dec 2026, comments.js in the server): who
  // wrote what and when. Read only; replies are written by a person.
  async function comments(id, app) {
    const fields = app === 'instagram' ? 'id,text,username,timestamp,from' : 'id,message,from,created_time';
    const d = await call('GET', `${id}/comments`, { query: { limit: '50', fields } });
    return (d.data || []).map((c) => ({
      id: c.id, text: c.text || c.message || '', at: c.timestamp || c.created_time || '',
      fromId: (c.from && c.from.id) || '', from: c.username || (c.from && (c.from.username || c.from.name)) || '',
    })).filter((c) => c.text);
  }

  return { read, permissions, facebookPhoto, facebookVideo, instagram, facebookCarousel, instagramCarousel, facebookNumbers, instagramNumbers, pagePosts, igMedia, views, comments };
}

// Instagram's media_type -> 'video' or 'photo' (Insights' kind of post).
const igKind = (t) => (/VIDEO|REEL/i.test(t || '') ? 'video' : t ? 'photo' : '');

module.exports = { createGraph, igKind };
