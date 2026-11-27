// Actions that need the owner's approval (send, publish, schedule).
//
// How it works:
// 1. During a skill run, a connector's gateway calls propose(): the action
//    is saved as a pending JSON file in actions/. Nothing is sent.
// 2. The dashboard's Approvals page shows a preview. Only the owner's click
//    (POST /actions/:id/decide from the dashboard) approves or rejects it.
// 3. On approval the server, never the model, runs the connector's
//    executor. The executor checks the payload again before doing anything.
// Every step is written to logs/actions.log. Tokens never go in an action,
// a preview, or the log: executors read them from .env when they run.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const EXPIRE_HOURS = 72;
const ID_RE = /^[a-z0-9]{8,32}$/;

function createActions(root) {
  const dir = path.join(root, 'actions');
  const logPath = path.join(root, 'logs', 'actions.log');

  function ensureDir() { fs.mkdirSync(dir, { recursive: true }); }
  const fileFor = (id) => path.join(dir, `${id}.json`);
  const hash = (payload) => crypto.createHash('sha256').update(JSON.stringify(payload)).digest('hex');

  function log(event, action, extra = {}) {
    fs.mkdirSync(path.dirname(logPath), { recursive: true });
    const line = {
      time: new Date().toISOString(), event, id: action.id, business: action.business || 'pixel-and-co',
      skill: action.skill, connector: action.connector, action: action.action,
      summary: action.summary, ...extra,
    };
    fs.appendFileSync(logPath, JSON.stringify(line) + '\n');
  }

  function read(id) {
    if (!ID_RE.test(id || '')) return null;
    try { return JSON.parse(fs.readFileSync(fileFor(id), 'utf8')); } catch (err) { return null; }
  }

  function write(action) { ensureDir(); fs.writeFileSync(fileFor(action.id), JSON.stringify(action, null, 2) + '\n'); }

  // Called by a connector gateway. `preview` is the plain-text view the owner
  // approves; `payload` is exactly what the executor will use.
  function propose({ business, skill, connector, action, summary, preview, payload }) {
    if (!connector || !action || !preview) throw new Error('An action needs a connector, an action name and a preview.');
    const now = Date.now();
    const item = {
      id: crypto.randomBytes(8).toString('hex'),
      status: 'pending',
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
    };
    write(item);
    log('proposed', item);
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
      const result = await run(item);
      item.status = 'done';
      item.result = String(result || 'Done.').slice(0, 1000);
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

  return { propose, list, read, decide, linkDraft };
}

module.exports = { createActions, EXPIRE_HOURS };
