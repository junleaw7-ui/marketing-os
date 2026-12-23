/* Long runs keep going when the owner opens another page.
 *
 * A run belongs to the dashboard, not to the page that started it. The page
 * only shows it: bind() says where, and is called again each time the page
 * is drawn, so coming back shows the run still going, or its result. While
 * no page shows it, the run sits in a small list at the bottom right, with
 * an Open button. The server keeps the answer too (runs.js there), so a
 * browser refresh picks the run up again.
 */
const RUNS = (() => {
  const STORE = 'mosRuns';
  const runs = new Map(); // key -> run
  const views = new Map(); // key -> [{ shown, busy, idle, done, fail }], newest last
  const SAVED = ['key', 'id', 'label', 'detail', 'href', 'client', 'startedAt', 'keep', 'seen', 'told', 'dropOnOpen', 'meta'];

  const save = () => {
    try { sessionStorage.setItem(STORE, JSON.stringify([...runs.values()].map((r) => Object.fromEntries(SAVED.map((k) => [k, r[k]]))))); } catch (e) { /* storage blocked: runs still survive page changes */ }
  };
  const get = (key) => runs.get(key) || null;
  const running = (key) => { const r = runs.get(key); return r && r.state === 'running' ? r : null; };
  const newId = () => (window.crypto && crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}-${Math.random().toString(16).slice(2)}`);
  const viewOf = (key) => (views.get(key) || []).slice().reverse().find((v) => v.shown()) || null;

  function clear(key) {
    if (!runs.delete(key)) return;
    save();
    paint();
  }

  // Hands a finished run to the page showing it. A `keep` run stays until
  // the page clears it, so its result is still there on the next visit.
  function deliver(run, view, late) {
    if (run.state === 'failed') {
      runs.delete(run.key);
      save();
      if (view.idle) view.idle();
      if (view.fail) view.fail(new Error(run.error), { late, run });
    } else {
      if (run.keep) run.seen = true; else runs.delete(run.key);
      save();
      if (view.idle) view.idle();
      view.done(run.data, { late, run });
    }
    paint();
  }

  function settle(run, { data, error }) {
    if (runs.get(run.key) !== run || run.state !== 'running') return;
    run.state = error ? 'failed' : 'done';
    run.data = data;
    run.error = error || '';
    state.history = null; // a new draft may be in All drafts
    if (data && data.logo) renderBusinessSelect(); // the website gave a new profile picture
    save();
    const view = viewOf(run.key);
    if (view) { deliver(run, view, false); return; }
    if (!run.told && !run.seen) {
      run.told = true;
      save();
      const msg = error ? `${run.label}: ${error}` : `Ready: ${run.label}${run.detail ? ` (${run.detail})` : ''}.`;
      showToast(msg, error ? 'error' : 'success', { label: 'Open', onClick: () => open(run.key), ms: 8000 });
    }
    paint();
  }

  // Asks the server for the answer when the page's own request was lost.
  async function follow(run) {
    let lost = 0;
    run.followed = true;
    while (runs.get(run.key) === run && run.state === 'running') {
      let out = null;
      let gone = false;
      try {
        const res = await fetch(`/runs/${encodeURIComponent(run.id)}`, { headers: { 'X-Requested-With': 'dashboard' } });
        gone = res.status === 404;
        if (!gone) out = await res.json();
        lost = 0;
        if (out) tookSteps(run, out);
      } catch (e) { lost += 1; }
      if (gone) { settle(run, { error: 'The dashboard was restarted, so this stopped. Please run it again.' }); return; }
      if (lost > 30) { settle(run, { error: 'The dashboard cannot be reached. Check that it is running, then try again.' }); return; }
      if (out && out.state === 'done') { finish(run, out.status, out.body); return; }
      await new Promise((resolve) => setTimeout(resolve, 2000));
    }
  }
  function finish(run, status, body) {
    const data = body || {};
    if (status >= 400) settle(run, { error: data.error || 'Something went wrong. Please try again.' });
    else settle(run, { data });
  }

  /* ---- What a run is doing now ----
   * The server names each step as it starts it (runs.js there): what it read,
   * a web search, an app it looks in, then the writing. Only real steps. */
  function stepsHtml(run, { stop: withStop = true } = {}) {
    const list = (run && run.steps) || [];
    const rows = list.map((s, i) => `<li class="${i === list.length - 1 ? 'is-now' : 'is-done'}">${i === list.length - 1 ? '<i></i>' : `<i>${licon('check', 12)}</i>`}<span>${escapeHtml(s)}</span></li>`).join('');
    // The × stops it (22 Dec 2026, the owner's choice): shown wherever a run is working.
    const stop = withStop && run && run.state === 'running' ? `<button type="button" class="run-stop" data-run-stop="${escapeHtml(run.id)}" aria-label="Stop" title="Stop">${licon('x', 15)}<span>Stop</span></button>` : '';
    return `<div class="run-steps-box" data-run-steps="${run ? run.id : ''}"><ol class="run-steps" aria-live="polite">${rows}</ol>${stop}</div>`;
  }
  function tookSteps(run, out) {
    if (out.state !== 'running' || !Array.isArray(out.steps) || out.steps.length === (run.steps || []).length) return;
    run.steps = out.steps;
    document.querySelectorAll(`[data-run-steps="${CSS.escape(run.id)}"]`).forEach((el) => { el.outerHTML = stepsHtml(run); });
    paint();
  }
  async function watch(run) {
    for (;;) {
      await new Promise((resolve) => { setTimeout(resolve, 1200); });
      if (runs.get(run.key) !== run || run.state !== 'running' || run.followed) return;
      try {
        const res = await fetch(`/runs/${encodeURIComponent(run.id)}`, { headers: { 'X-Requested-With': 'dashboard' } });
        if (res.ok && run.state === 'running') tookSteps(run, await res.json());
      } catch (e) { /* the run's own request says when the server is gone */ }
    }
  }

  // start({ key, label, detail, href, client, url, body, keep, dropOnOpen, meta })
  // keep: the result is saved nowhere else, so hold it until clear(key).
  // dropOnOpen: the result is already on the page Open goes to.
  function start(opts) {
    if (running(opts.key)) { showToast('Still working on this one. Wait a moment.', 'error'); return; }
    const { url, body, ...rest } = opts;
    const run = { ...rest, id: newId(), startedAt: Date.now(), state: 'running' };
    runs.set(run.key, run);
    save();
    const view = viewOf(run.key);
    if (view && view.busy) view.busy(run);
    paint();
    watch(run);
    (async () => {
      let res; let data;
      try {
        res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'dashboard', 'X-Run-Id': run.id },
          body: JSON.stringify(body || {}),
        });
        // The online copy's link gives up after 2 minutes; the server goes on,
        // so ask it for the real answer.
        if (res.status === 502 || res.status === 504) { follow(run); return; }
        data = await res.json();
      } catch (e) { follow(run); return; }
      finish(run, res.status, data);
    })();
  }

  // Stop: the server ends the work; the page lets go of it at once. What
  // was already made stays.
  // quiet: the page has its own way of saying so (Ask AI).
  async function cancel(id, { quiet = false } = {}) {
    const run = [...runs.values()].find((r) => r.id === id);
    if (!run || run.state !== 'running') return;
    try {
      await fetch(`/runs/${encodeURIComponent(run.id)}/cancel`, { method: 'POST', headers: { 'X-Requested-With': 'dashboard' } });
    } catch (e) { /* the page still lets go of it */ }
    if (runs.get(run.key) !== run || run.state !== 'running') return;
    run.state = 'cancelled';
    runs.delete(run.key);
    save();
    if (quiet) { paint(); return; }
    const view = viewOf(run.key);
    if (view && view.idle) view.idle();
    if (view && view.fail) view.fail(Object.assign(new Error('Stopped.'), { stopped: true }), { late: false, run });
    else showToast('Stopped.', 'success');
    paint();
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-run-stop]');
    if (!b) return;
    e.preventDefault();
    e.stopPropagation();
    b.disabled = true;
    cancel(b.dataset.runStop);
  }, true);

  // Where a run is shown. `where` is an element (shown while it is on the
  // page) or a function. Shows straight away what is running or finished.
  function bind(key, where, handlers) {
    const view = { shown: typeof where === 'function' ? where : () => where.isConnected, ...handlers };
    views.set(key, [...(views.get(key) || []).slice(-3), view]);
    const run = runs.get(key);
    if (!run || !view.shown()) return;
    if (run.state === 'running') { if (view.busy) view.busy(run); paint(); } else deliver(run, view, true);
  }

  // Open: go to where the run is shown, in the business it was made for.
  async function open(key) {
    const run = runs.get(key);
    if (!run) return;
    if (run.client !== undefined && run.client !== null && run.client !== state.activeClient) {
      setActiveClient(run.client);
      state.scheduleStatus = null;
      await renderBusinessSelect();
    }
    const meta = run.meta || {};
    if (run.dropOnOpen && run.state === 'done') clear(key);
    if (meta.panel) { openSkillPanel(meta.panel.skillName, meta.panel.opts || {}); return; }
    if (meta.postId) state.focusPostId = meta.postId;
    if (meta.insQuery) state.insQuery = { ...meta.insQuery };
    if (document.getElementById('skill-overlay').classList.contains('open')) closeSkillPanel();
    if (location.hash === run.href) router(); else location.hash = run.href;
  }

  /* ---------- The list at the bottom right ---------- */
  let drawn = '';
  let timer = null;
  function paint() {
    if (!document.body) return;
    let el = document.getElementById('runs-dock');
    const list = [...runs.values()].filter((r) => !r.seen && !viewOf(r.key));
    if (!el) {
      if (!list.length) { beat(); return; }
      el = document.createElement('section');
      el.id = 'runs-dock';
      el.className = 'runs-dock';
      el.setAttribute('aria-label', 'Working in the background');
      el.addEventListener('click', (e) => {
        const b = e.target.closest('button');
        if (!b) return;
        // By id, not key: a key can hold quotes from what the owner typed.
        const run = [...runs.values()].find((r) => r.id === (b.dataset.open || b.dataset.drop));
        if (!run) return;
        if (b.dataset.open) open(run.key); else clear(run.key);
      });
      document.body.appendChild(el);
    }
    const sig = JSON.stringify(list.map((r) => [r.key, r.id, r.state, r.client === state.activeClient, (r.steps || []).length]));
    if (sig !== drawn) {
      drawn = sig;
      el.hidden = !list.length;
      el.innerHTML = list.map((r) => {
        const who = r.client !== undefined && r.client !== null && r.client !== state.activeClient ? clientLabel(r.client) : '';
        const sub = [who, r.detail].filter(Boolean).join(' · ');
        const status = r.state === 'running' ? `<span>${escapeHtml((r.steps || []).slice(-1)[0] || 'Working')}</span> <span class="rd-secs" data-at="${r.startedAt}"></span>`
          : r.state === 'failed' ? `<span>${escapeHtml(r.error)}</span>` : '<span>Ready</span>';
        return `<div class="rd-row is-${r.state}">
          <span class="rd-dot" aria-hidden="true"></span>
          <div class="rd-text"><b>${escapeHtml(r.label)}</b>${sub ? `<small>${escapeHtml(sub)}</small>` : ''}<small class="rd-status">${status}</small></div>
          <button type="button" class="secondary-btn" data-open="${r.id}">Open</button>
          ${r.state === 'running' ? `<button type="button" class="icon-btn rd-x" data-run-stop="${r.id}" aria-label="Stop" title="Stop">&times;</button>` : `<button type="button" class="icon-btn rd-x" data-drop="${r.id}" aria-label="Dismiss">&times;</button>`}
        </div>`;
      }).join('');
    }
    el.querySelectorAll('.rd-secs').forEach((s) => { s.textContent = `${Math.round((Date.now() - Number(s.dataset.at)) / 1000)} s`; });
    beat();
  }
  // Looks again every second while anything is listed, so a run moves in
  // and out of the list as its page is opened and left.
  function beat() {
    clearTimeout(timer);
    if ([...runs.values()].some((r) => !r.seen || r.state === 'running')) timer = setTimeout(paint, 1000);
  }

  // After a refresh: pick up the runs this tab had.
  document.addEventListener('DOMContentLoaded', () => {
    let kept = [];
    try { kept = JSON.parse(sessionStorage.getItem(STORE) || '[]'); } catch (e) { kept = []; }
    if (!Array.isArray(kept)) return;
    kept.forEach((r) => {
      if (!r || !r.key || !/^[a-z0-9-]+$/i.test(r.id || '') || runs.has(r.key)) return;
      const run = { ...r, state: 'running' };
      runs.set(run.key, run);
      follow(run);
    });
    paint();
  });

  return { start, bind, get, running, clear, open, stepsHtml, cancel };
})();
