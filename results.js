// Post results by campaign: how many people saw each post, added up per
// campaign (the name the owner gives posts on the Posts page; not a Meta ad
// campaign). Numbers come from only two places:
// - Meta, read on the owner's click for posts Marketing OS published
//   (connectors/meta-post). Never from a simulation.
// - The owner, typed on the post card for posts they posted themselves.
// Nothing here is estimated: a post with no numbers counts as "no results
// yet", never as 0.

// Meta's metric names differ by platform and change across Graph versions:
// take the first one present.
const VIEW_KEYS = {
  instagram: ['views', 'plays', 'reach'],
  facebook: ['post_media_view', 'blue_reels_play_count', 'total_video_views', 'post_total_media_view_unique', 'post_impressions_unique'],
};
const LIKE_KEYS = { instagram: ['likes'], facebook: ['post_reactions_by_type_total'] };
const COMMENT_KEYS = { instagram: ['comments'], facebook: [] };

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

// The numbers for each post: Meta first, then what the owner typed.
// actions: approved posts (they link a post's draft to what was
// published). insights: Meta's numbers for them.
function postResults({ tasks = [], actions = [], insights = [] }) {
  const live = insights.filter((i) => i && i.mode !== 'mock' && !i.gone);
  return tasks.map((t) => {
    const sent = t.draft ? actions.filter((a) => ['pendpost', 'meta-post'].includes(a.connector) && a.draft === t.draft && a.status === 'published' && a.payload) : [];
    const rows = sent.flatMap((a) => live.filter((i) => i.campaign === a.payload.campaign && i.postId === a.payload.postId));
    const meta = metaNumbers(rows);
    const posted = Boolean(t.done || sent.length);
    const owner = t.results || null;
    const r = meta
      ? { source: 'meta', views: meta.views, likes: meta.likes, comments: meta.comments, at: meta.at, link: '' }
      : owner ? { source: 'owner', views: owner.views, likes: owner.likes, comments: owner.comments, replies: owner.replies ?? null, orders: owner.orders ?? null, at: owner.at, link: owner.link || '' } : null;
    // When it went out: ticked as posted, else approved and sent from here,
    // else the time it was planned for. A test post names the post it tests.
    const postedAt = t.doneAt || (sent[0] && sent[0].decidedAt) || t.postAt || '';
    return {
      id: t.id, topic: t.topic, platform: t.platform, campaign: t.campaign || '', week: t.week || '', postAt: t.postAt || '', posted, postedHere: sent.length > 0, results: r,
      postedAt, media: t.media || '', ...(t.testOf ? { testOf: t.testOf, test: t.test || '' } : {}),
    };
  });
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

module.exports = { postResults, campaignResults, metaNumbers };
