// Talks to the local pendpost service (127.0.0.1 only) over its MCP HTTP
// endpoint. Used only by the dashboard server: the Schedule form (prepare,
// cancel, change time), the executor (approve after the owner says yes), and
// the status sync. Skills never reach pendpost.
//
// Each business has its own pendpost client: Pixel & Co. is pendpost's
// "default" client, every other business a client with its folder name, so
// campaigns, media and posts never mix.
const crypto = require('crypto');

const PORT = Number(process.env.PENDPOST_PORT || 8090);
const PENDPOST_URL = `http://127.0.0.1:${PORT}`;
const ACTOR = 'marketing-os'; // creates posts; only "owner" approves them

function clientIdFor(business) {
  return business ? business : 'default';
}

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
  if (body.error || r.isError || (data && data.ok === false)) {
    throw new Error(`pendpost: ${(data && (data.message || data.error)) || (body.error && body.error.message) || text}`);
  }
  return data;
}

// The business's pendpost client, created the first time it's needed.
async function ensureClient(business, label) {
  const clientId = clientIdFor(business);
  if (clientId === 'default') return clientId;
  const list = await pendpostCall('client_list', {});
  if (!(list.clients || []).some((c) => c.id === clientId)) {
    await pendpostCall('client_create', { id: clientId, displayName: label || clientId, actor: 'owner', confirm: true });
  }
  return clientId;
}

// The parts of a post the owner approves. If any of these change after the
// proposal, the executor refuses to approve.
async function postSnapshot(campaign, postId, clientId) {
  const post = await pendpostCall('plan_get', { campaign, postId, clientId: clientId || 'default' });
  if (!post || post.id !== postId) throw new Error(`No post "${postId}" in campaign "${campaign}".`);
  const caption = String(post.caption || '');
  // plan_get returns media normalised: { file, exists, ... } (items for a carousel).
  const media = post.media && post.media.exists
    ? [post.media.file].filter(Boolean)
    : (post.media && Array.isArray(post.media.items) ? post.media.items.filter((m) => m.exists).map((m) => m.file) : []);
  return {
    approval: post.approval,
    status: post.status,
    derivedState: post.derivedState,
    lastFailure: post.lastFailure || null,
    publishHold: post.publishHold || null,
    platforms: post.platforms || [],
    scheduledAt: post.scheduledAt || '',
    caption,
    media,
    captionHash: crypto.createHash('sha256').update(JSON.stringify([caption, post.platforms || [], post.scheduledAt || ''])).digest('hex'),
  };
}

// What happened to an approved post, in the dashboard's terms:
// published, failed (with pendpost's reason), cancelled, or still scheduled.
// "overdue" alone is not a failure (the scheduler runs once a minute and the
// mock passes through it), only after 15 minutes past the time.
function outcomeOf(snap, now = Date.now()) {
  const s = snap.derivedState;
  const reason = (snap.lastFailure && (snap.lastFailure.message || snap.lastFailure.code))
    || (snap.publishHold && (snap.publishHold.message || snap.publishHold.code)) || '';
  if (snap.status === 'posted' || ['posted', 'verified-live', 'fired-assumed'].includes(s)) return { status: 'published' };
  if (s === 'verify-failed') return { status: 'failed', reason: reason || 'The platform does not show the post.' };
  if (s === 'publish-failed') {
    const terminal = snap.lastFailure && snap.lastFailure.terminal;
    return terminal ? { status: 'failed', reason: reason || 'The platform refused the post.' } : { status: 'scheduled', reason: reason ? `Retrying: ${reason}` : '' };
  }
  if (s === 'parked') return reason ? { status: 'failed', reason } : { status: 'cancelled' };
  if (s === 'overdue' && Date.parse(snap.scheduledAt) < now - 15 * 60 * 1000) {
    return { status: 'failed', reason: 'pendpost has not posted it more than 15 minutes after its time. Is the dashboard (which runs pendpost) still running?' };
  }
  return { status: 'scheduled' };
}

// Blockers that only mean "no real account": ignored in mock mode, where
// pendpost simulates every platform.
const ACCOUNT_BLOCKER = /not set up|not connected|not configured|credentials|disabled by platform policy|token/i;
const isMock = () => process.env.PENDPOST_MODE === 'mock';

// pendpost's readiness check for one post, as plain "platform: reason" lines
// (the "not approved yet" line left out).
async function readinessBlockers(campaign, postId, clientId) {
  const preview = await pendpostCall('publish_preview', { campaign, clientId: clientId || 'default', horizon: 20 });
  const mine = (preview.posts || []).find((x) => x.postId === postId && x.campaign === campaign);
  if (!mine) return [];
  return (mine.platforms || []).flatMap((l) => (l.blockers || [])
    .filter((b) => !/approval is/.test(b))
    .filter((b) => !isMock() || !ACCOUNT_BLOCKER.test(b))
    .map((b) => `${l.platform}: ${b}`));
}

module.exports = { pendpostCall, postSnapshot, outcomeOf, ensureClient, clientIdFor, readinessBlockers, isMock, PENDPOST_URL, ACTOR };
