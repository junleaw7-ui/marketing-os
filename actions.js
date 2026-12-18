// Actions that need the owner's approval (send, publish, schedule).
//
// How it works:
// 1. During a skill run, a connector's gateway calls propose(): the action
//    is saved as a pending JSON file in actions/. Nothing is sent.
// 2. The dashboard's Outbox page shows a preview. Only the owner's click
//    (POST /actions/:id/decide from the dashboard) approves or rejects it.
// 3. On approval the server, never the model, runs the connector's
//    executor. The executor checks the payload again before doing anything.
// Every step is written to logs/actions.log. Tokens never go in an action,
// a preview, or the log: executors read them from .env when they run.
const fs = require('fs');
const path = require('path');
const { writeSafe } = require('./safe-write');
const crypto = require('crypto');

const EXPIRE_HOURS = 72;
const ID_RE = /^[a-z0-9]{8,32}$/;

// onLog(line): told of every step after it is written (the bell's team-chat
// alert, live updates). A listener that fails never stops the step.
function createActions(root, { onLog = null } = {}) {
  const dir = path.join(root, 'actions');
  const logPath = path.join(root, 'logs', 'actions.log');

  function ensureDir() { fs.mkdirSync(dir, { recursive: true }); }
  const fileFor = (id) => path.join(dir, `${id}.json`);
  const hash = (payload) => crypto.createHash('sha256').update(JSON.stringify(payload)).digest('hex');

  function log(event, action, extra = {}) {
    fs.mkdirSync(path.dirname(logPath), { recursive: true });
    const line = {
      time: new Date().toISOString(), event, id: action.id, business: action.business || 'marketing-os',
      skill: action.skill, connector: action.connector, action: action.action,
      summary: action.summary, ...extra,
    };
    fs.appendFileSync(logPath, JSON.stringify(line) + '\n');
    if (onLog) { try { onLog(line); } catch (err) { /* never blocks a step */ } }
  }

  function read(id) {
    if (!ID_RE.test(id || '')) return null;
    try { return JSON.parse(fs.readFileSync(fileFor(id), 'utf8')); } catch (err) { return null; }
  }

  function write(action) { ensureDir(); writeSafe(fileFor(action.id), JSON.stringify(action, null, 2) + '\n'); }

  // Called by a connector gateway (source "skill") or by the dashboard server
  // when the owner prepares a send themselves (source "owner", e.g. the
  // Schedule form). `preview` is the plain-text view the owner approves;
  // `payload` is exactly what the executor will use.
  function propose({ business, skill, connector, action, summary, preview, payload, source, draft }) {
    if (!connector || !action || !preview) throw new Error('An action needs a connector, an action name and a preview.');
    const now = Date.now();
    const item = {
      id: crypto.randomBytes(8).toString('hex'),
      status: 'pending',
      // auto: an AI customer reply the server's fixed rules let go out (auto-reply.js).
      source: source === 'owner' ? 'owner' : source === 'auto' ? 'auto' : 'skill',
      business: business || '',
      skill: skill || '',
      connector,
      action,
      summary: String(summary || '').slice(0, 200),
      preview: String(preview).slice(0, 4000),
      payload,
      payloadHash: hash(payload),
      createdAt: new Date(now).toISOString(),
      expiresAt: new Date(now + EXPIRE_HOURS * 3600 * 1000).toISOString(),
      ...(draft ? { draft } : {}),
    };
    write(item);
    log('proposed', item);
    return item;
  }

  // After approval, for actions that complete later (a scheduled post):
  // record what happened next. Only these moves are allowed:
  //   scheduled → published | failed | cancelled | scheduled (new time)
  //   failed → published | scheduled (tried again) | cancelled
  const LATER = { scheduled: ['published', 'failed', 'cancelled', 'scheduled'], failed: ['published', 'scheduled', 'cancelled', 'failed'] };
  function update(id, status, { result, payload, by, event } = {}) {
    const item = read(id);
    if (!item) return { error: 'Action not found.', status: 404 };
    if (!(LATER[item.status] || []).includes(status)) return { error: `This action is ${item.status}; it can't become ${status}.`, status: 409 };
    if (item.status === status && status !== 'scheduled' && (result === undefined || result === item.result)) return { action: item };
    item.status = status;
    if (result !== undefined) item.result = String(result || '').slice(0, 1000);
    if (payload) { item.payload = payload; item.payloadHash = hash(payload); }
    item.updatedAt = new Date().toISOString();
    write(item);
    log(event || status, item, { by: by || 'Marketing OS', result: item.result });
    return { action: item };
  }

  // A later step of something already approved (an ad the owner stopped):
  // one more line in the log, the action itself is unchanged.
  // Who on the team prepared it (a writer prepares, a manager approves).
  function claim(id, by) {
    const item = read(id);
    if (!item || !by) return item;
    item.proposedBy = String(by).slice(0, 120);
    write(item);
    log('prepared', item, { by: item.proposedBy });
    return item;
  }

  function note(id, event, { by, result } = {}) {
    const item = read(id);
    if (item) log(event, item, { by: by || 'Marketing OS', result });
  }

  // Facts about an action that change nothing that goes out (its payload
  // keeps its hash): the owner was asked to approve it, or it was sent back
  // to the person who made it, with the owner's reason.
  function mark(id, fields) {
    const item = read(id);
    if (!item) return null;
    Object.assign(item, fields);
    write(item);
    return item;
  }

  function expireIfDue(item) {
    if (item.status === 'pending' && Date.parse(item.expiresAt) < Date.now()) {
      item.status = 'expired';
      write(item);
      log('expired', item);
    }
    return item;
  }

  function list(business) {
    ensureDir();
    return fs.readdirSync(dir).filter((f) => f.endsWith('.json'))
      .map((f) => read(f.slice(0, -5))).filter(Boolean)
      .filter((a) => business === undefined || (a.business || '') === (business || ''))
      .map(expireIfDue)
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  }

  // decision: 'approve' | 'reject'. `run(action)` is the connector's executor;
  // it only runs for an approved, unexpired, unchanged pending action.
  async function decide(id, decision, run, by) {
    const item = read(id);
    if (!item) return { error: 'Action not found.', status: 404 };
    expireIfDue(item);
    if (item.status !== 'pending') return { error: `This action is already ${item.status}.`, status: 409 };
    if (hash(item.payload) !== item.payloadHash) {
      item.status = 'failed';
      item.result = 'The action changed after it was proposed, so it was not run.';
      write(item);
      log('failed', item, { result: item.result });
      return { error: item.result, status: 409 };
    }
    item.decidedAt = new Date().toISOString();
    item.decidedBy = by;
    if (decision === 'reject') {
      item.status = 'rejected';
      write(item);
      log('rejected', item, { by });
      return { action: item };
    }
    if (decision !== 'approve') return { error: 'Unknown decision.', status: 400 };
    item.status = 'running';
    write(item);
    log('approved', item, { by });
    try {
      // An executor may return { status: 'scheduled', result } when the
      // action only completes later (a post goes out at its set time).
      const result = await run(item);
      const later = result && typeof result === 'object' && result.status === 'scheduled';
      item.status = later ? 'scheduled' : 'done';
      item.result = String((later ? result.result : result) || 'Done.').slice(0, 1000);
    } catch (err) {
      item.status = 'failed';
      item.result = String(err.message || err).slice(0, 1000);
    }
    write(item);
    log(item.status, item, { by, result: item.result });
    return { action: item };
  }

  // After a run finishes, its draft file exists: point the actions that run
  // prepared (same business and skill, created since the run started) back
  // to it. `draft` is outside the payload, so the payload hash is unchanged.
  function linkDraft({ business, skill, since, draft }) {
    ensureDir();
    for (const f of fs.readdirSync(dir).filter((name) => name.endsWith('.json'))) {
      const item = read(f.slice(0, -5));
      if (!item || item.draft || (item.business || '') !== (business || '') || item.skill !== skill) continue;
      if (Date.parse(item.createdAt) < since) continue;
      item.draft = draft;
      write(item);
    }
  }

  // On start: anything that was going out when Marketing OS stopped. Nobody
  // knows if it arrived, so it is never tried again by itself: it is marked
  // as not finished and the owner is asked to look first.
  const LOOK = { gmail: 'your Gmail Sent folder', whatsapp: 'WhatsApp', 'meta-post': 'your Facebook and Instagram', 'meta-ads': 'Ads Manager', 'app-ads': 'the app\'s own ads page', 'app-post': 'your TikTok inbox or YouTube Studio' };
  function recover() {
    const stuck = list().filter((a) => a.status === 'running' || (a.status === 'scheduled' && a.payload && a.payload.sending));
    for (const item of stuck) {
      if (item.payload && item.payload.sending) {
        const { sending, ...payload } = item.payload;
        item.payload = payload;
        item.payloadHash = hash(payload);
      }
      const out = Object.keys((item.payload && item.payload.posted) || {});
      item.status = 'failed';
      item.result = `Marketing OS stopped while this was going out${out.length ? ` (it did go out on ${out.join(' and ')})` : ''}. Look at ${LOOK[item.connector] || 'the app'} first: send it again only if it is not there.`;
      item.updatedAt = new Date().toISOString();
      write(item);
      log('failed', item, { by: 'Marketing OS', result: item.result });
    }
    return stuck.length;
  }

  return { propose, claim, list, read, decide, linkDraft, update, note, mark, recover };
}

module.exports = { createActions, EXPIRE_HOURS };
