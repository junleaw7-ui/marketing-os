// pendpost approvals gateway (MCP, stdio). One tool: propose_schedule_post.
//
// A skill creates a post in pendpost as a draft (pendpost's own
// plan_create_post), then calls this tool. It reads the post back from
// pendpost, builds the preview the owner will approve, and saves a pending
// action (actions.js). It never approves or publishes: only the owner's
// approval on the dashboard's Approvals page makes the server call
// pendpost's approve_post as "owner" (execute.js). pendpost's scheduler then
// publishes the post at its scheduled time.
const path = require('path');
const readline = require('readline');
const { pendpostCall, postSnapshot, PENDPOST_URL } = require('./client');

const actions = require('../../actions').createActions(path.join(__dirname, '..', '..'));
const ID_RE = /^[a-z0-9][a-z0-9._-]{0,80}$/i;

const TOOLS = [{
  name: 'propose_schedule_post',
  description: 'Ask the owner to approve one pendpost draft post for publishing at its scheduled time. Create the post first with plan_create_post (with platforms, caption and scheduledAt). Nothing is published now: it waits on the dashboard\'s Approvals page; only the owner\'s approval lets pendpost publish it.',
  inputSchema: {
    type: 'object',
    properties: {
      campaign: { type: 'string', description: 'pendpost campaign id' },
      postId: { type: 'string', description: 'pendpost post id' },
    },
    required: ['campaign', 'postId'],
    additionalProperties: false,
  },
}];

function localTime(iso) {
  const d = new Date(iso);
  return isNaN(d) ? String(iso) : d.toLocaleString('en-MY', { timeZone: 'Asia/Kuala_Lumpur', dateStyle: 'full', timeStyle: 'short' }) + ' (Malaysia time)';
}

async function propose(args) {
  const { campaign, postId } = args || {};
  if (!ID_RE.test(campaign || '') || !ID_RE.test(postId || '')) throw new Error('campaign and postId must be simple ids.');
  const snap = await postSnapshot(campaign, postId);
  if (snap.approval !== 'draft') throw new Error(`This post is already "${snap.approval}". Only a draft can be sent for approval.`);
  if (!snap.scheduledAt) throw new Error('Set scheduledAt on the post (plan_update_post) before asking for approval.');
  if (Date.parse(snap.scheduledAt) < Date.now() - 60 * 1000) throw new Error('scheduledAt is in the past. Pick a future time first.');
  const preview = await pendpostCall('publish_preview', { campaign, postId });
  // publish_preview returns every post in the campaign: use only this one.
  const mine = (preview.posts || []).find((x) => x.postId === postId && x.campaign === campaign);
  if (!mine) throw new Error(`pendpost gave no readiness check for "${postId}". Try again.`);
  const lanes = mine.platforms || [];
  const mock = lanes.some((l) => l.mode === 'mock');
  const blockers = lanes.flatMap((l) => (l.blockers || []).filter((b) => !/approval is/.test(b)).map((b) => `${l.platform}: ${b}`));
  // Don't ask the owner to approve a post that can't go out: a platform
  // that isn't connected in pendpost blocks the proposal. (A missing photo
  // doesn't: the owner can attach it in pendpost before approving.)
  const notConnected = blockers.filter((b) => /not set up|not connected|not configured|credentials not configured|nicht eingerichtet|nicht verbunden/i.test(b));
  if (notConnected.length) {
    throw new Error(`Not sent for approval: ${notConnected.join('; ')}. Connect that platform in pendpost (${PENDPOST_URL}, Setup) or remove it from the post.`);
  }
  const media = snap.media.length ? snap.media.join(', ') : 'none attached';
  const needsMedia = snap.platforms.some((p) => ['facebook', 'instagram'].includes(p)) && !snap.media.length;
  const text = [
    `Publish on: ${snap.platforms.join(', ')}${mock ? ' (MOCK MODE: simulated, nothing goes live)' : ''}`,
    `When: ${localTime(snap.scheduledAt)}`,
    `Photo/video: ${media}${needsMedia ? ' (Facebook and Instagram need one: add it in pendpost at ' + PENDPOST_URL + ' before approving)' : ''}`,
    blockers.length ? `pendpost says: ${blockers.join('; ')}` : 'pendpost check: ready once approved',
    '',
    snap.caption,
  ].join('\n');
  const item = actions.propose({
    business: process.env.ACTION_BUSINESS || '',
    skill: process.env.ACTION_SKILL || '',
    connector: 'pendpost',
    action: 'approve_scheduled_post',
    summary: `${snap.platforms.join(' + ')} post, ${localTime(snap.scheduledAt)}`,
    preview: text,
    payload: { campaign, postId, platforms: snap.platforms, scheduledAt: snap.scheduledAt, caption: snap.caption, captionHash: snap.captionHash },
  });
  return `Prepared for approval (id ${item.id}). Nothing has been published. The owner can approve or reject it on the dashboard's Approvals page within 72 hours; pendpost then publishes it at ${snap.scheduledAt}.`;
}

const send = (msg) => process.stdout.write(JSON.stringify(msg) + '\n');
readline.createInterface({ input: process.stdin }).on('line', async (line) => {
  let req;
  try { req = JSON.parse(line); } catch { return; }
  if (req.id === undefined) return;
  try {
    if (req.method === 'initialize') {
      send({ jsonrpc: '2.0', id: req.id, result: { protocolVersion: (req.params && req.params.protocolVersion) || '2025-06-18', capabilities: { tools: {} }, serverInfo: { name: 'pendpost-approvals', version: '1.0.0' } } });
    } else if (req.method === 'tools/list') {
      send({ jsonrpc: '2.0', id: req.id, result: { tools: TOOLS } });
    } else if (req.method === 'tools/call') {
      if (req.params.name !== 'propose_schedule_post') throw new Error(`Unknown tool "${req.params.name}".`);
      const text = await propose(req.params.arguments || {});
      send({ jsonrpc: '2.0', id: req.id, result: { content: [{ type: 'text', text }] } });
    } else if (req.method === 'ping') {
      send({ jsonrpc: '2.0', id: req.id, result: {} });
    } else {
      send({ jsonrpc: '2.0', id: req.id, error: { code: -32601, message: `Method not found: ${req.method}` } });
    }
  } catch (err) {
    send({ jsonrpc: '2.0', id: req.id, result: { content: [{ type: 'text', text: `Error: ${err.message}` }], isError: true } });
  }
});
