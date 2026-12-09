/* Runs the owner can walk away from.
 *
 * A long request (writing a draft, reading a website, making photos) sends
 * an X-Run-Id the page made up. The run itself never depended on the page
 * staying open, but its answer did: it went to a page that was gone. Here
 * the answer is also kept for a while, so the dashboard can ask for it
 * again after the owner opened another page or refreshed the browser.
 * Kept in memory only, on this computer.
 */
const ID_RE = /^[a-z0-9-]{16,64}$/i;

function createRuns({ keepMs = 2 * 60 * 60 * 1000, max = 200, now = Date.now } = {}) {
  const runs = new Map(); // id -> { state, startedAt, endedAt, status, body }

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
    prune();
    const settle = (status, body) => {
      if (run.state === 'done') return;
      Object.assign(run, { state: 'done', endedAt: now(), status, body });
    };
    const json = res.json.bind(res);
    res.json = (body) => { settle(res.statusCode, body); return json(body); };
    // Answered some other way (an error page): the run is over, with nothing to show.
    res.on('finish', () => settle(res.statusCode < 400 ? 500 : res.statusCode, { error: 'Something went wrong. Please try again.' }));
    next();
  }

  function get(id) {
    prune();
    const r = runs.get(String(id));
    if (!r) return null;
    return r.state === 'running' ? { state: 'running' } : { state: 'done', status: r.status, body: r.body };
  }

  return { middleware, get };
}

module.exports = { createRuns };
