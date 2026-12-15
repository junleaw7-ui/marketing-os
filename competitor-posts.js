// Competitors' Instagram posts on the Competitors page (16 Dec 2026, the
// owner's choice: once a day by itself). Read through Meta's Business
// Discovery API only (public business and creator accounts), by the server's
// own clock, never by a skill or model, and nothing is ever posted. A post's
// picture is kept on this computer, because Instagram's picture links stop
// working after a few days.
//
// competitor-posts.json, per business: { [competitorId]: { at, error, posts } }
// Pictures: <media folder>/competitors/<post key>.jpg
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const FILE = 'competitor-posts.json';
const DAY_MS = 24 * 3600 * 1000;
const MAX_POSTS = 30;
const KEY_RE = /^[a-f0-9]{12}$/;
// Where Instagram keeps its pictures; nothing else is fetched here.
const PICTURE_HOST = /(^|\.)(cdninstagram\.com|fbcdn\.net)$/i;

const keyOf = (url) => crypto.createHash('sha1').update(String(url)).digest('hex').slice(0, 12);
const isPicture = (buf) => (buf[0] === 0xff && buf[1] === 0xd8) || buf.slice(0, 4).toString('latin1') === '\x89PNG' || buf.slice(8, 12).toString('latin1') === 'WEBP';
const mimeOf = (buf) => (buf[0] === 0xff ? 'image/jpeg' : buf[0] === 0x89 ? 'image/png' : 'image/webp');
function pictureUrl(v) {
  try { const u = new URL(v); return u.protocol === 'https:' && PICTURE_HOST.test(u.hostname) ? u.href : ''; } catch (e) { return ''; }
}

function createCompetitorPosts({ root, clientsDir, load, save, read, fetchImage, now = () => Date.now(), log = () => {} }) {
  const dirFor = (b) => path.join(b ? path.join(clientsDir, b, 'media') : path.join(root, 'memory', 'media'), 'competitors');
  const all = (b) => { const d = load(b, FILE, {}); return d && typeof d === 'object' && !Array.isArray(d) ? d : {}; };
  const busy = new Map(); // `${business}|${competitor id}` -> the read that is running

  // New posts join the kept ones, likes and comments are updated, and the
  // oldest beyond 30 go, with their pictures.
  async function refreshOne(b, c) {
    const got = await read(b, c.instagram);
    const at = new Date(now()).toISOString();
    const before = all(b)[c.id] || { posts: [] };
    const same = before.username === c.instagram;
    if (got.error) {
      const d = all(b);
      d[c.id] = { username: c.instagram, at, error: String(got.error).slice(0, 300), posts: same ? before.posts : [] };
      save(b, FILE, d);
      return d[c.id];
    }
    const kept = new Map((same ? before.posts : []).map((p) => [p.key, p]));
    for (const p of got.posts || []) {
      const key = keyOf(p.url);
      const { image, ...rest } = p;
      const pic = path.join(dirFor(b), `${key}.jpg`);
      let has = fs.existsSync(pic);
      const url = pictureUrl(image);
      if (!has && url) {
        try {
          // eslint-disable-next-line no-await-in-loop
          const buf = await fetchImage(url);
          if (isPicture(buf)) { fs.mkdirSync(dirFor(b), { recursive: true }); fs.writeFileSync(pic, buf); has = true; }
        } catch (err) { log(`${b || 'marketing-os'} picture not kept: ${err.message}`); }
      }
      kept.set(key, { key, ...rest, pic: has });
    }
    const posts = [...kept.values()].sort((x, y) => String(y.at || y.day).localeCompare(String(x.at || x.day)));
    for (const p of posts.slice(MAX_POSTS)) fs.rmSync(path.join(dirFor(b), `${p.key}.jpg`), { force: true });
    const d = all(b); // read again: a picture can take a while
    d[c.id] = { username: c.instagram, at, error: '', posts: posts.slice(0, MAX_POSTS) };
    save(b, FILE, d);
    log(`${b || 'marketing-os'} @${c.instagram}: ${(got.posts || []).length} posts read`);
    return d[c.id];
  }
  function refresh(b, c) {
    if (!c || !c.instagram) return Promise.resolve(null);
    const key = `${b}|${c.id}`;
    if (!busy.has(key)) busy.set(key, refreshOne(b, c).finally(() => busy.delete(key)));
    return busy.get(key);
  }
  // The daily clock: only the ones not read for a day (or whose Instagram
  // name changed), one after another.
  function due(b, competitors) {
    const d = all(b);
    return competitors.filter((c) => c.instagram && (!d[c.id] || d[c.id].username !== c.instagram || now() - new Date(d[c.id].at).getTime() >= DAY_MS));
  }
  async function daily(b, competitors) {
    for (const c of due(b, competitors)) {
      // eslint-disable-next-line no-await-in-loop
      try { await refresh(b, c); } catch (err) { log(`${b || 'marketing-os'} @${c.instagram}: ${err.message}`); }
    }
  }

  // Every kept post of the competitors still followed, newest first.
  function list(b, competitors) {
    const d = all(b);
    const posts = [];
    const read_ = {};
    for (const c of competitors) {
      const x = d[c.id];
      if (!x || x.username !== c.instagram) continue;
      read_[c.id] = { at: x.at, error: x.error || '' };
      for (const p of x.posts) posts.push({ ...p, competitorId: c.id, competitorName: c.name, picture: p.pic ? `/competitor-posts/picture/${p.key}` : '' });
    }
    return { posts: posts.sort((x, y) => String(y.at || y.day).localeCompare(String(x.at || x.day))), read: read_ };
  }
  function get(b, competitors, key) { return list(b, competitors).posts.find((p) => p.key === key) || null; }
  function pictureOf(b, key) {
    if (!KEY_RE.test(String(key))) return null;
    const f = path.join(dirFor(b), `${key}.jpg`);
    if (!fs.existsSync(f)) return null;
    const head = Buffer.alloc(16);
    const fd = fs.openSync(f, 'r');
    try { fs.readSync(fd, head, 0, 16, 0); } finally { fs.closeSync(fd); }
    return { path: f, mime: mimeOf(head) };
  }
  // Stop following: their posts and pictures go too.
  function drop(b, id) {
    const d = all(b);
    if (!d[id]) return;
    for (const p of d[id].posts || []) fs.rmSync(path.join(dirFor(b), `${p.key}.jpg`), { force: true });
    delete d[id];
    save(b, FILE, d);
  }
  return { refresh, due, daily, list, get, pictureOf, drop };
}

module.exports = { createCompetitorPosts, pictureUrl, keyOf, MAX_POSTS };
