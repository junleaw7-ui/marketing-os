// Talks to the local pendpost service (127.0.0.1 only) over its MCP HTTP
// endpoint. Used by the approvals gateway (to read a post for the preview)
// and by the executor (to approve it after the owner says yes).
const crypto = require('crypto');

const PORT = Number(process.env.PENDPOST_PORT || 8090);
const PENDPOST_URL = `http://127.0.0.1:${PORT}`;

async function pendpostCall(name, args) {
  let res;
  try {
    res = await fetch(`${PENDPOST_URL}/mcp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } }),
      signal: AbortSignal.timeout(30000),
    });
  } catch (err) {
    throw new Error('pendpost is not running. Set PENDPOST_ENABLED=1 in .env and restart the dashboard.');
  }
  const body = await res.json();
  const r = body.result || {};
  const text = (r.content || []).map((c) => c.text).join('');
  let data;
  try { data = JSON.parse(text); } catch (err) { data = { text }; }
  if (body.error || r.isError) throw new Error(`pendpost: ${(data && data.message) || (body.error && body.error.message) || text}`);
  return data;
}

// The parts of a post the owner approves. If any of these change after the
// proposal, the executor refuses to approve.
async function postSnapshot(campaign, postId) {
  const plan = await pendpostCall('plan_get', { campaign });
  const posts = plan.posts || (plan.plan && plan.plan.posts) || [];
  const post = posts.find((p) => p.id === postId);
  if (!post) throw new Error(`No post "${postId}" in campaign "${campaign}".`);
  const caption = String(post.caption || '');
  const media = [post.file, post.path, ...(post.mediaItems || []).map((m) => m.file || m.path)].filter(Boolean);
  return {
    approval: post.approval,
    status: post.status,
    platforms: post.platforms || [],
    scheduledAt: post.scheduledAt || '',
    caption,
    media,
    captionHash: crypto.createHash('sha256').update(JSON.stringify([caption, post.platforms || [], post.scheduledAt || ''])).digest('hex'),
  };
}

module.exports = { pendpostCall, postSnapshot, PENDPOST_URL };
