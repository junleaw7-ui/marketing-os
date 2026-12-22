/* Runs the owner can walk away from.
 *
 * A long request (writing a draft, reading a website, making photos) sends
 * an X-Run-Id the page made up. The run itself never depended on the page
 * staying open, but its answer did: it went to a page that was gone. Here
 * the answer is also kept for a while, so the dashboard can ask for it
 * again after the owner opened another page or refreshed the browser.
 * Kept in memory. A host that runs several copies of the server can also
 * keep each run's start and answer through persist ({ save, load }).
 */
const { AsyncLocalStorage } = require('async_hooks');

const ID_RE = /^[a-z0-9-]{16,64}$/i;
// The run the code is working for, one per process, so any module can ask
// whether its run was stopped (stopped()) without being handed the run.
const current = new AsyncLocalStorage();
const STOPPED = 'Stopped. Nothing more is made for it.';

// Stop (22 Dec 2026, the owner's choice: a cancel icon on everything being
// made). watcher() is taken where a run starts its work: cancelled() says
// whether the person pressed Stop, onCancel(fn) runs fn then (e.g. ends the
// Claude program). Work in steps (photos, clips) asks before each paid step.
function watcher() {
  const run = current.getStore();
  return {
    cancelled: () => Boolean(run && run.cancelled),
    onCancel: (fn) => {
      if (!run) return;
      if (run.cancelled) { try { fn(); } catch (err) { /* already ended */ } return; }
      (run.onStop = run.onStop || []).push(fn);
    },
  };
}
const stopped = () => Boolean(current.getStore() && current.getStore().cancelled);

function createRuns({ keepMs = 2 * 60 * 60 * 1000, max = 200, now = Date.now, persist = null } = {}) {
  const keep = (id, data) => { if (persist) { try { persist.save(id, data); } catch (err) { /* the answer still goes to the page */ } } };
  const runs = new Map(); // id -> { state, startedAt, endedAt, status, body, steps }

  // Says what this run is doing now, in the owner's words ("Read your brand
  // profile"). Called where the work really happens, so a step is only ever
  // shown once it was started. No run going: does nothing.
  function stepper() {
    const run = current.getStore();
    return (label) => {
      if (!run || run.state === 'done' || !label) return;
      run.steps = run.steps || [];
      const last = run.steps[run.steps.length - 1];
      if (last === label || run.steps.length >= 20) return;
      run.steps.push(label);
    };
  }
  const step = (label) => stepper()(label);

  // Finished answers past their time go; running ones always stay.
  function prune() {
    for (const [id, r] of runs) if (r.state === 'done' && now() - r.endedAt > keepMs) runs.delete(id);
    if (runs.size <= max) return;
    for (const [id, r] of runs) {
      if (runs.size <= max) return;
      if (r.state === 'done') runs.delete(id);
    }
  }

  function middleware(req, res, next) {
    const id = req.get('x-run-id') || '';
    if (req.method !== 'POST' || !ID_RE.test(id)) return next();
    if (runs.has(id)) return res.status(409).json({ error: 'This was already started.' });
    const run = { state: 'running', startedAt: now() };
    runs.set(id, run);
    keep(id, { state: 'running', startedAt: run.startedAt });
    prune();
    const settle = (status, body) => {
      if (run.state === 'done') return;
      Object.assign(run, { state: 'done', endedAt: now(), status, body });
      keep(id, { state: 'done', startedAt: run.startedAt, endedAt: run.endedAt, status, body });
    };
    const json = res.json.bind(res);
    res.json = (body) => { settle(res.statusCode, body); return json(body); };
    // Answered some other way (an error page): the run is over, with nothing to show.
    run.settle = settle;
    res.on('finish', () => settle(res.statusCode < 400 ? 500 : res.statusCode, { error: 'Something went wrong. Please try again.' }));
    current.run(run, next);
  }

  function get(id) {
    prune();
    let r = runs.get(String(id));
    if (!r && persist && ID_RE.test(String(id))) {
      r = persist.load(String(id));
      if (r && r.state === 'done' && now() - r.endedAt > keepMs) r = null;
      if (r && r.state === 'running' && now() - r.startedAt > keepMs) r = null; // its instance was stopped
    }
    if (!r) return null;
    return r.state === 'running' ? { state: 'running', ...(r.steps ? { steps: r.steps } : {}) } : { state: 'done', status: r.status, body: r.body };
  }

  // Stop: the run ends now for the person; its work is told to stop.
  function cancel(id) {
    const r = runs.get(String(id));
    if (!r) return { error: 'That run is not here.' };
    if (r.state === 'done') return { ok: true, done: true };
    r.cancelled = true;
    for (const fn of r.onStop || []) { try { fn(); } catch (err) { /* already ended */ } }
    r.onStop = [];
    if (r.settle) r.settle(499, { error: STOPPED, stopped: true });
    return { ok: true };
  }

  return { middleware, get, step, stepper, cancel, watcher, stopped };
}

module.exports = { createRuns, watcher, stopped, STOPPED };
