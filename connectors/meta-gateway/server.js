// Meta gateway: a read-only MCP server over the Meta Graph API for one
// Facebook Page, its linked Instagram professional account, and optionally
// one ad account.
//
// Why a gateway instead of a general Meta MCP server: general servers expose
// tools that publish, comment, or create and activate ads, and some create
// tools publish unless told otherwise. This server has no code path that can
// write: it only sends GET requests, only to the Graph API host, only to fixed
// endpoint shapes with validated IDs. It also never returns the access token,
// and strips commenter names, IDs, and @mentions so no personal data reaches
// drafts or memory.
//
// Env: META_PAGE_ACCESS_TOKEN, META_PAGE_ID (required); META_IG_USER_ID
// (optional, found from the Page if missing); META_AD_ACCOUNT_ID and
// META_ADS_ACCESS_TOKEN (optional, for ad results); META_GRAPH_VERSION
// (default below). META_GRAPH_BASE may point at a local test server only.
const readline = require('readline');
const { adsInsights } = require('./ads-fetch');

const VERSION = process.env.META_GRAPH_VERSION || 'v23.0';
const TEST_BASE = process.env.META_GRAPH_BASE || '';
const BASE = /^http:\/\/127\.0\.0\.1:\d+$/.test(TEST_BASE) ? TEST_BASE : 'https://graph.facebook.com';
const PAGE_TOKEN = process.env.META_PAGE_ACCESS_TOKEN || '';
const PAGE_ID = process.env.META_PAGE_ID || '';
let igUserId = process.env.META_IG_USER_ID || '';

const ID_RE = /^\d+(_\d+)?$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const METRIC_RE = /^[a-z_]+(,[a-z_]+)*$/;
const LABEL = '[EXTERNAL: Meta Graph API, read only]';

function assertId(value, what) {
  if (!ID_RE.test(String(value || ''))) throw new Error(`${what} must be a numeric ID.`);
  return String(value);
}

function clampLimit(n, max = 25) {
  const v = Number(n) || 10;
  return Math.max(1, Math.min(max, Math.floor(v)));
}

// The only network call in this file: a GET to BASE/VERSION/<path>.
async function graphGet(path, params, token) {
  if (!token) throw new Error('This data needs an access token that is not set up yet.');
  const url = new URL(`${BASE}/${VERSION}/${path}`);
  for (const [k, v] of Object.entries(params || {})) {
    if (v !== undefined && v !== '') url.searchParams.set(k, String(v));
  }
  url.searchParams.set('access_token', token);
  const res = await fetch(url, { method: 'GET' });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || body.error) {
    const msg = (body.error && body.error.message) || `HTTP ${res.status}`;
    // Meta's message never contains the token; strip it anyway, just in case.
    throw new Error(`Meta returned an error: ${String(msg).split(token).join('[token]')}`);
  }
  return body;
}

// Remove anything that identifies a person: who wrote it, IDs, and @mentions.
function anonymise(text) {
  return String(text || '').replace(/@[\w.]+/g, '@[someone]').slice(0, 500);
}

async function findIgUser() {
  if (igUserId) return igUserId;
  const page = await graphGet(assertId(PAGE_ID, 'META_PAGE_ID'), { fields: 'instagram_business_account' }, PAGE_TOKEN);
  igUserId = page.instagram_business_account && page.instagram_business_account.id;
  if (!igUserId) throw new Error('No Instagram professional account is linked to this Facebook Page.');
  return igUserId;
}

const TOOLS = {
  page_overview: {
    description: 'Facebook Page name, category, and follower count.',
    schema: { type: 'object', properties: {} },
    run: async () => graphGet(assertId(PAGE_ID, 'META_PAGE_ID'), { fields: 'name,category,followers_count,fan_count' }, PAGE_TOKEN),
  },
  page_posts: {
    description: 'Recent Facebook Page posts with message, date, link, and reaction, comment, and share counts. Optional since/until (YYYY-MM-DD).',
    schema: { type: 'object', properties: { limit: { type: 'number' }, since: { type: 'string' }, until: { type: 'string' } } },
    run: async (a) => {
      const params = {
        fields: 'message,created_time,permalink_url,shares,reactions.summary(total_count).limit(0),comments.summary(total_count).limit(0)',
        limit: clampLimit(a.limit),
      };
      if (a.since) { if (!DATE_RE.test(a.since)) throw new Error('since must be YYYY-MM-DD.'); params.since = a.since; }
      if (a.until) { if (!DATE_RE.test(a.until)) throw new Error('until must be YYYY-MM-DD.'); params.until = a.until; }
      const data = await graphGet(`${assertId(PAGE_ID, 'META_PAGE_ID')}/posts`, params, PAGE_TOKEN);
      return (data.data || []).map((p) => ({
        id: p.id,
        date: p.created_time,
        message: anonymise(p.message),
        link: p.permalink_url,
        reactions: p.reactions && p.reactions.summary ? p.reactions.summary.total_count : null,
        comments: p.comments && p.comments.summary ? p.comments.summary.total_count : null,
        shares: p.shares ? p.shares.count : 0,
      }));
    },
  },
  page_insights: {
    description: 'Facebook Page insight metrics (comma-separated metric names). Accepted in Graph API v27 (checked 25 Nov 2026): page_media_view, page_total_media_view_unique, page_post_engagements, page_views_total, page_follows, page_daily_follows_unique. The old page_impressions* metrics were retired by Meta and are rejected. Meta renames metrics over time, so if one is rejected, report the error. period: day, week, or days_28. Optional since/until (YYYY-MM-DD).',
    schema: { type: 'object', properties: { metrics: { type: 'string' }, period: { type: 'string', enum: ['day', 'week', 'days_28'] }, since: { type: 'string' }, until: { type: 'string' } }, required: ['metrics'] },
    run: async (a) => {
      if (!METRIC_RE.test(a.metrics || '')) throw new Error('metrics must be comma-separated metric names.');
      const params = { metric: a.metrics, period: a.period || 'day' };
      if (a.since) { if (!DATE_RE.test(a.since)) throw new Error('since must be YYYY-MM-DD.'); params.since = a.since; }
      if (a.until) { if (!DATE_RE.test(a.until)) throw new Error('until must be YYYY-MM-DD.'); params.until = a.until; }
      const data = await graphGet(`${assertId(PAGE_ID, 'META_PAGE_ID')}/insights`, params, PAGE_TOKEN);
      return (data.data || []).map((m) => ({ metric: m.name, period: m.period, values: m.values }));
    },
  },
  list_comments: {
    description: 'Text of comments on one Facebook post or Instagram media item, with names, IDs, and @mentions removed.',
    schema: { type: 'object', properties: { id: { type: 'string', description: 'Post or media ID from page_posts or ig_media' }, limit: { type: 'number' } }, required: ['id'] },
    run: async (a) => {
      const id = assertId(a.id, 'id');
      const data = await graphGet(`${id}/comments`, { fields: 'message,text,created_time,timestamp,like_count', limit: clampLimit(a.limit, 50) }, PAGE_TOKEN);
      return (data.data || []).map((c) => ({
        date: c.created_time || c.timestamp,
        text: anonymise(c.message || c.text),
        likes: c.like_count == null ? null : c.like_count,
      }));
    },
  },
  ig_profile: {
    description: 'Instagram professional account username, follower count, and post count.',
    schema: { type: 'object', properties: {} },
    run: async () => graphGet(await findIgUser(), { fields: 'username,followers_count,media_count' }, PAGE_TOKEN),
  },
  ig_media: {
    description: 'Recent Instagram posts and Reels with caption, type, date, link, like count, and comment count.',
    schema: { type: 'object', properties: { limit: { type: 'number' } } },
    run: async (a) => {
      const data = await graphGet(`${await findIgUser()}/media`, { fields: 'caption,media_type,media_product_type,timestamp,permalink,like_count,comments_count', limit: clampLimit(a.limit) }, PAGE_TOKEN);
      return (data.data || []).map((m) => ({
        id: m.id,
        date: m.timestamp,
        type: m.media_product_type || m.media_type,
        caption: anonymise(m.caption),
        link: m.permalink,
        likes: m.like_count,
        comments: m.comments_count,
      }));
    },
  },
  ig_media_insights: {
    description: 'Insight metrics for one Instagram post or Reel (comma-separated metric names, e.g. reach,saved,shares,views,total_interactions; if one is rejected, report the error).',
    schema: { type: 'object', properties: { id: { type: 'string' }, metrics: { type: 'string' } }, required: ['id'] },
    run: async (a) => {
      const metrics = a.metrics || 'reach,saved,shares,views,total_interactions';
      if (!METRIC_RE.test(metrics)) throw new Error('metrics must be comma-separated metric names.');
      const data = await graphGet(`${assertId(a.id, 'id')}/insights`, { metric: metrics }, PAGE_TOKEN);
      return (data.data || []).map((m) => ({ metric: m.name, value: m.values && m.values[0] ? m.values[0].value : m.total_value }));
    },
  },
  ads_results: {
    description: 'Ad results for the connected ad account: objective (what each campaign is for: awareness/views, traffic, engagement/messages, leads, sales), spend, impressions, reach, frequency, clicks, CTR, CPM, actions (results), action_values (sales value) and purchase_roas. date_preset: this_month, last_month, last_7d, last_30d. level: campaign (default), ad, or account. daily: true for one row per day.',
    schema: { type: 'object', properties: {
      date_preset: { type: 'string', enum: ['this_month', 'last_month', 'last_7d', 'last_30d'] },
      level: { type: 'string', enum: ['campaign', 'ad', 'account'] },
      daily: { type: 'boolean' },
    } },
    // Same read as the dashboard's Results page (ads-fetch.js): GET only.
    run: async (a) => adsInsights({ preset: a.date_preset || 'last_30d', level: a.level || 'campaign', daily: Boolean(a.daily) }),
  },
};

const send = (msg) => process.stdout.write(JSON.stringify(msg) + '\n');
readline.createInterface({ input: process.stdin }).on('line', async (line) => {
  let req;
  try { req = JSON.parse(line); } catch { return; }
  if (req.id === undefined) return;
  if (req.method === 'initialize') {
    return send({ jsonrpc: '2.0', id: req.id, result: {
      protocolVersion: (req.params && req.params.protocolVersion) || '2025-06-18',
      capabilities: { tools: {} },
      serverInfo: { name: 'meta-gateway', version: '1.0.0' },
    } });
  }
  if (req.method === 'tools/list') {
    return send({ jsonrpc: '2.0', id: req.id, result: { tools: Object.entries(TOOLS).map(([name, t]) => ({ name, description: t.description, inputSchema: t.schema })) } });
  }
  if (req.method === 'ping') return send({ jsonrpc: '2.0', id: req.id, result: {} });
  if (req.method === 'tools/call') {
    const tool = TOOLS[req.params && req.params.name];
    try {
      if (!tool) throw new Error(`Unknown tool "${req.params && req.params.name}".`);
      const data = await tool.run((req.params && req.params.arguments) || {});
      return send({ jsonrpc: '2.0', id: req.id, result: { content: [{ type: 'text', text: `${LABEL}\n${JSON.stringify(data, null, 2)}` }] } });
    } catch (err) {
      return send({ jsonrpc: '2.0', id: req.id, result: { content: [{ type: 'text', text: `Error: ${err.message}` }], isError: true } });
    }
  }
  send({ jsonrpc: '2.0', id: req.id, error: { code: -32601, message: `Method not found: ${req.method}` } });
});
