// Post results: how many people saw each post. Numbers come from only two
// places:
// - Meta, read every hour (connectors/meta-post): the posts Marketing OS
//   published, and (13 Dec 2026) every other recent post on the Page and
//   Instagram, matched to its post here by link, or by its words and day
//   (matchPagePosts). Never from a simulation.
// - The owner, typed on the post card (WhatsApp, Shopee, Lazada, XHS).
// Nothing here is estimated: a post with no numbers counts as "no results
// yet", never as 0.

// Meta's metric names differ by platform and change across Graph versions:
// take the first one present.
const VIEW_KEYS = {
  instagram: ['views', 'plays', 'reach'],
  facebook: ['post_media_view', 'blue_reels_play_count', 'total_video_views', 'post_total_media_view_unique', 'post_impressions_unique'],
  youtube: ['views'],
  tiktok: ['views'],
};
const LIKE_KEYS = { instagram: ['likes'], facebook: ['post_reactions_by_type_total'], youtube: ['likes'], tiktok: ['likes'] };
const COMMENT_KEYS = { instagram: ['comments'], facebook: ['comments'], youtube: ['comments'], tiktok: ['comments'] };

const first = (metrics, keys) => {
  for (const k of keys || []) if (typeof metrics[k] === 'number' && metrics[k] >= 0) return metrics[k];
  return null;
};
const add = (a, b) => (b === null ? a : (a || 0) + b);

// One post's Meta numbers, summed over Facebook and Instagram.
function metaNumbers(rows) {
  const out = { views: null, likes: null, comments: null, at: '' };
  for (const r of rows) {
    const m = r.metrics || {};
    out.views = add(out.views, first(m, VIEW_KEYS[r.platform]));
    out.likes = add(out.likes, first(m, LIKE_KEYS[r.platform]));
    out.comments = add(out.comments, first(m, COMMENT_KEYS[r.platform]));
    if (r.fetchedAt && r.fetchedAt > out.at) out.at = r.fetchedAt;
  }
  return out.views === null && out.likes === null && out.comments === null ? null : out;
}

// A link, compared without its query, trailing slash or "www.", and an
// Instagram link by its short code (/p/, /reel/ and /tv/ are the same post),
// a YouTube or TikTok link by its video id.
function sameLink(a, b) {
  const norm = (u) => {
    try {
      const x = new URL(String(u).trim());
      const yt = /(^|\.)youtu\.be$/i.test(x.hostname) ? x.pathname.slice(1) : /(^|\.)youtube\.com$/i.test(x.hostname) ? (x.searchParams.get('v') || (x.pathname.match(/^\/(?:shorts|embed|live)\/([\w-]+)/) || [])[1]) : '';
      if (yt) return `yt:${yt.replace(/\/.*/, '')}`;
      const tt = /(^|\.)tiktok\.com$/i.test(x.hostname) && x.pathname.match(/\/(?:video|photo)\/(\d{8,})/);
      if (tt) return `tt:${tt[1]}`;
      const ig = x.pathname.match(/^\/(?:[^/]+\/)?(?:p|reel|reels|tv)\/([A-Za-z0-9_-]+)/);
      if (/instagram\.com$/i.test(x.hostname) && ig) return `ig:${ig[1]}`;
      return `${x.hostname.replace(/^(www|m|web)\./i, '').toLowerCase()}${x.pathname.replace(/\/+$/, '')}`;
    } catch (err) { return ''; }
  };
  const x = norm(a);
  return Boolean(x) && x === norm(b);
}
const wordsOf = (t) => new Set(String(t || '').toLowerCase().replace(/https?:\/\/\S+/g, ' ').match(/[\p{L}\p{N}]{3,}/gu) || []);
// Share of the shorter text's words also in the other (0 to 1).
function overlap(a, b) {
  const x = wordsOf(a); const y = wordsOf(b);
  const small = x.size <= y.size ? x : y; const big = small === x ? y : x;
  if (small.size < 5) return 0;
  let n = 0;
  for (const w of small) if (big.has(w)) n += 1;
  return n / small.size;
}
const DAY = 86400000;
const TEXT_MATCH = 0.7;

// Which Page or Instagram post (insights with page: true) belongs to which
// post here, by fixed rules: its link pasted on the post; else the same app,
// out from 2 days before to 7 days after the post's day, and at least 70% of
// the words the same as its draft (textOf(task)). Each Page post goes to one
// post at most, the closest match first. Returns Map taskId → [rows].
function matchPagePosts({ tasks = [], insights = [], textOf = () => '' }) {
  const page = insights.filter((i) => i && i.page && i.mode !== 'mock');
  const out = new Map();
  const used = new Set();
  const give = (t, i) => { used.add(i.ref); out.set(t.id, [...(out.get(t.id) || []), i]); };
  const appOf = (t) => String(t.platform || '').toLowerCase();
  // By link first.
  for (const t of tasks) {
    const link = t.link || (t.results && t.results.link) || '';
    if (!link) continue;
    for (const i of page) if (!used.has(i.ref) && sameLink(link, i.link)) give(t, i);
  }
  // Then by words and day.
  const pairs = [];
  for (const t of tasks) {
    const text = textOf(t);
    const day = Date.parse(t.doneAt || t.postAt || t.week || '');
    if (!text || Number.isNaN(day)) continue;
    for (const i of page) {
      if (used.has(i.ref) || !appOf(t).includes(i.platform)) continue;
      const at = Date.parse(i.at);
      if (Number.isNaN(at) || at < day - 2 * DAY || at > day + 8 * DAY) continue;
      const score = overlap(text, i.caption);
      if (score >= TEXT_MATCH) pairs.push({ t, i, score });
    }
  }
  pairs.sort((a, b) => b.score - a.score);
  const taken = new Set();
  for (const { t, i } of pairs) {
    if (used.has(i.ref) || taken.has(`${t.id}:${i.platform}`)) continue;
    taken.add(`${t.id}:${i.platform}`);
    give(t, i);
  }
  return out;
}

// The numbers for each post: Meta first, then what the owner typed.
// actions: approved posts (they link a post's draft to what was
// published). insights: Meta's numbers for them, and the Page's other posts.
// textOf(task): the post's words, to find it among the Page's posts.
// withPage: also list the Page's posts that are not a post here (Insights).
// A WhatsApp broadcast or an email has no views: the number typed for it is
// how many people it was sent to, so it is kept apart from views everywhere
// (23 Dec 2026: 19 people sent to were added to Views and Saw a post).
const isBroadcast = (platform) => /whatsapp|email|newsletter/i.test(platform || '') && !/insta|facebook|tiktok|youtube|shopee|lazada|xiaohongshu/i.test(platform || '');
const apart = (platform, r) => (r && isBroadcast(platform) ? { ...r, sent: r.views ?? null, views: null } : r);

function postResults({ tasks = [], actions = [], insights = [], textOf = () => '', withPage = false }) {
  const live = insights.filter((i) => i && i.mode !== 'mock' && !i.gone);
  const matched = matchPagePosts({ tasks, insights: live, textOf });
  const rowsOut = tasks.map((t) => {
    const sent = t.draft ? actions.filter((a) => ['pendpost', 'meta-post'].includes(a.connector) && a.draft === t.draft && a.status === 'published' && a.payload) : [];
    const found = matched.get(t.id) || [];
    const rows = [...sent.flatMap((a) => live.filter((i) => !i.page && i.campaign === a.payload.campaign && i.postId === a.payload.postId)), ...found];
    const meta = metaNumbers(rows);
    const posted = Boolean(t.done || sent.length || found.length);
    const owner = t.results || null;
    const r = meta
      ? { source: 'meta', views: meta.views, likes: meta.likes, comments: meta.comments, at: meta.at, link: (found[0] && found[0].link) || '' }
      : owner ? { source: 'owner', views: owner.views, likes: owner.likes, comments: owner.comments, replies: owner.replies ?? null, orders: owner.orders ?? null, at: owner.at, link: owner.link || '' } : null;
    // When it went out: ticked as posted, else the moment it was published
    // from here (not when it was approved: a post set for later goes out
    // later), else as found on the Page, else the time it was planned for. A
    // late post is counted on the day it really went out (22 Dec 2026). A
    // test post names the post it tests.
    const outAt = sent.map((a) => a.updatedAt || a.decidedAt || '').filter(Boolean).sort()[0] || '';
    const postedAt = t.doneAt || outAt || (found[0] && found[0].at) || t.postAt || '';
    return {
      id: t.id, topic: t.topic, platform: t.platform, campaign: t.campaign || '', week: t.week || '', postAt: t.postAt || '', posted, postedHere: sent.length > 0, results: apart(t.platform, r),
      postedAt, media: t.media || '', ...(t.testOf ? { testOf: t.testOf, test: t.test || '' } : {}),
    };
  });
  if (!withPage) return rowsOut;
  // The Page's posts that are not a post here: listed on their own.
  const usedRefs = new Set([...matched.values()].flat().map((i) => i.ref));
  const extra = live.filter((i) => i.page && !usedRefs.has(i.ref)).map((i) => {
    const meta = metaNumbers([i]);
    const words = String(i.caption || '').replace(/\s+/g, ' ').trim();
    return {
      id: `page:${i.platform}:${i.ref}`, topic: words ? (words.length > 70 ? `${words.slice(0, 69)}…` : words) : (i.platform === 'instagram' ? 'Instagram post' : 'Facebook post'),
      platform: i.platform === 'instagram' ? 'Instagram' : 'Facebook', campaign: '', week: '', postAt: String(i.at || '').slice(0, 10), posted: true, postedHere: false, fromPage: true,
      results: meta ? { source: 'meta', views: meta.views, likes: meta.likes, comments: meta.comments, at: meta.at, link: i.link || '' } : null,
      postedAt: i.at || '', media: '', kind: i.kind || '',
    };
  });
  return [...rowsOut, ...extra];
}

// Per campaign: posts posted, posts with numbers, totals and the average
// views per post that has a views number. Best average first; "No campaign"
// last.
function campaignResults(input) {
  const posts = postResults(input).filter((p) => p.posted);
  const groups = new Map();
  for (const p of posts) {
    if (!groups.has(p.campaign)) groups.set(p.campaign, []);
    groups.get(p.campaign).push(p);
  }
  const campaigns = [...groups.entries()].map(([name, list]) => {
    const measured = list.filter((p) => p.results);
    const withViews = measured.filter((p) => p.results.views !== null);
    const sum = (k) => measured.reduce((s, p) => (p.results[k] === null || p.results[k] === undefined ? s : s + p.results[k]), 0);
    const total = (k) => (measured.some((p) => p.results[k] !== null && p.results[k] !== undefined) ? sum(k) : null);
    const views = withViews.length ? sum('views') : null;
    return {
      name,
      posts: list.length,
      measured: measured.length,
      views,
      likes: measured.some((p) => p.results.likes !== null) ? sum('likes') : null,
      comments: measured.some((p) => p.results.comments !== null) ? sum('comments') : null,
      replies: total('replies'),
      orders: total('orders'),
      avgViews: withViews.length ? Math.round(views / withViews.length) : null,
      fromMeta: measured.filter((p) => p.results.source === 'meta').length,
    };
  });
  campaigns.sort((a, b) => (a.name === '') - (b.name === '') || (b.avgViews === null) - (a.avgViews === null) || (b.avgViews || 0) - (a.avgViews || 0) || a.name.localeCompare(b.name));
  return { campaigns, posts, measured: posts.filter((p) => p.results).length };
}

module.exports = { postResults, campaignResults, metaNumbers, matchPagePosts, sameLink };
