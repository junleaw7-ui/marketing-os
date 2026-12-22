/* Ask AI (19 Dec 2026): a chat beside every page. The owner asks what to do
 * or why something happened ("Why does Instagram get more views than
 * Facebook?") and gets a short answer from the business's own counted
 * numbers (ask-ai.js on the server), a "Fits your business?" line, and at
 * most two buttons that open a page or start a post. Nothing is posted, sent
 * or spent from here.
 *
 * 21 Dec 2026 (the owner's choice, "too messy and blur"): while it works it
 * shows a spinner with the real steps and Stop; an answer is one bold line,
 * at most 3 short points, the numbers it used in a "From your numbers" box,
 * a fit pill and one main button. The questions to start with follow the
 * page. The box is the same chat box as everywhere (chat-box.js): + for a
 * screenshot or file, the microphone, send.
 *
 * 23 Dec 2026: telling it what you like or what to remember ("stop using
 * emoji") offers Keep in my brand profile, which replaced the Brand profile
 * page's Improve with AI.
 *
 * Layout follows the Component Library's Drawer (a sheet that slides up on a
 * phone) and the side sheet it pairs with on wider screens; the launcher sits
 * at the bottom right, and the list of running jobs moves up above it.
 */
(function () {
  const esc = (s) => escapeHtml(String(s == null ? '' : s));
  // Questions to start with, by page (the first part of the address).
  const TRY = {
    '': ['What should I do first today?', 'What should I post this week?', 'Which post did best, and why?'],
    profile: ['Remember: no emoji in my captions', 'I like short, friendly captions', 'What should my posts sound like?'],
    posts: ['What should I post this week?', 'Which post did best, and why?', 'Which app should this post go on?'],
    insights: ['Why does Instagram get more views than Facebook?', 'Which post did best, and why?', 'What do my numbers say I should change?'],
    inbox: ['What do customers ask about most?', 'Which questions should I answer in a post?', 'How fast do I reply?'],
    customers: ['Who may buy again soon?', 'What do customers ask about most?', 'How do I get more repeat customers?'],
    competitors: ['What are my competitors doing that I am not?', 'Which competitor idea fits my business?', 'What should I post this week?'],
    ads: ['Is my ad money well spent?', 'Which post should I advertise?', 'What should I post this week?'],
  };
  const PAGE_OF = { calendar: 'posts', ideas: 'posts', 'past-posts': 'posts', overview: 'insights', trends: 'competitors', sales: 'insights', 'ad-results': 'ads' };
  const tryFor = () => {
    const h = (location.hash || '#/').replace(/^#\/?/, '').split(/[?/]/)[0];
    return TRY[PAGE_OF[h] || h] || TRY[''];
  };
  const FIT = { yes: ['circle-check', 'Fits your business'], partly: ['circle-alert', 'Partly fits'], no: ['circle-alert', 'Does not fit'] };
  const pageName = () => {
    const h = (location.hash || '#/').split('?')[0];
    const t = document.querySelector('.page-title, h1');
    return (t && t.textContent.trim()) || h;
  };
  const keyOf = (client) => `askai|${client || ''}`;
  const load = (client) => { try { return JSON.parse(sessionStorage.getItem(keyOf(client)) || '[]'); } catch (e) { return []; } };
  const keep = (client, list) => { try { sessionStorage.setItem(keyOf(client), JSON.stringify(list.slice(-20))); } catch (e) { /* full */ } };

  let root = null;
  let open = false;
  let chat = null;

  function client() { return (typeof state !== 'undefined' && state.activeClient) || ''; }

  function bubble(m) {
    if (m.who === 'owner') return `<div class="ask-msg is-owner">${esc(m.text)}${m.files ? `<span class="ask-files">${licon('paperclip', 12)} ${esc(m.files)}</span>` : ''}</div>`;
    if (m.stopped) return `<div class="ask-msg is-ai is-note">${esc(m.text)}</div>`;
    const fit = FIT[m.fit];
    const [main, ...more] = m.buttons || [];
    // Older answers (one text) still show as they were.
    const body = m.headline
      ? `<p class="ask-head-line">${esc(m.headline)}</p>
        ${(m.points || []).length ? `<ul class="ask-points">${m.points.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>` : ''}
        ${(m.numbers || []).length ? `<div class="ask-nums"><small>${licon('chart-column', 12)} From your numbers</small><ul>${m.numbers.map((n) => `<li>${esc(n)}</li>`).join('')}</ul></div>` : ''}`
      : `<div class="ask-text">${esc(m.text)}</div>`;
    return `<div class="ask-msg is-ai">
      ${body}
      ${fit ? `<span class="ask-fit is-${esc(m.fit)}" title="${esc(m.fitWhy || '')}">${licon(fit[0], 13)} ${esc(fit[1])}${m.fitWhy ? `<span>: ${esc(m.fitWhy)}</span>` : ''}</span>` : ''}
      ${m.removed ? `<div class="ask-note">${m.removed === 1 ? 'A number' : `${m.removed} numbers`} not in your records was taken out (–).</div>` : ''}
      ${m.keep ? `<div class="ask-keep"><small>${licon('bookmark', 12)} For every post from now on</small><p>${esc(m.keep)}</p>${m.kept ? `<span class="ask-kept">${licon('check', 13)} Kept in your brand profile</span>` : `<button type="button" class="secondary-btn ask-keep-btn" data-keep="${m.i}">${licon('bookmark', 14)} Keep in my brand profile</button>`}</div>` : ''}
      ${main ? `<div class="ask-btns"><a class="run-btn" href="${esc(main.href)}">${esc(main.label)} ${licon('arrow-right', 14)}</a>${more.map((b) => `<a class="link-btn" href="${esc(b.href)}">${esc(b.label)}</a>`).join('')}</div>` : ''}
    </div>`;
  }

  // The real steps come from the server as they happen (runs.js keeps the
  // list marked data-run-steps up to date).
  function busyHtml(run) {
    return `<div class="ask-msg is-ai is-busy" role="status">
      <div class="ask-wait"><span class="ask-spin" aria-hidden="true"></span><b>Working on your answer</b>
        <button type="button" class="link-btn ask-stop">Stop</button></div>
      ${RUNS.stepsHtml(run, { stop: false })}
    </div>`;
  }

  function paint() {
    if (!root) return;
    const c = client();
    const list = load(c);
    const run = typeof RUNS !== 'undefined' ? RUNS.get(keyOf(c)) : null;
    const busy = run && run.state === 'running';
    const log = root.querySelector('.ask-log');
    log.innerHTML = list.length
      ? list.map((m, i) => bubble({ ...m, i })).join('') + (busy ? busyHtml(run) : '')
      : `<div class="ask-start"><p>Ask what to do next, or why something happened.</p>
          <div class="ask-chips">${tryFor().map((t) => `<button type="button" class="ask-chip">${esc(t)}</button>`).join('')}</div></div>`;
    log.querySelectorAll('.ask-chip').forEach((b) => b.addEventListener('click', () => ask(b.textContent)));
    log.querySelectorAll('.ask-btns a').forEach((a) => a.addEventListener('click', () => toggle(false)));
    log.querySelectorAll('[data-keep]').forEach((btn) => btn.addEventListener('click', () => keepIt(Number(btn.dataset.keep), btn)));
    const stop = log.querySelector('.ask-stop');
    if (stop) stop.addEventListener('click', stopWaiting);
    if (chat) chat.busy(Boolean(busy));
    log.scrollTop = log.scrollHeight;
  }

  // Keep in my brand profile (23 Dec 2026, in place of Brand profile →
  // Improve with AI): the line goes under "Notes from the owner" and every
  // later draft reads it. Checked again on the server against the owner's words.
  async function keepIt(i, btn) {
    const c = client();
    const list = load(c);
    const m = list[i];
    if (!m || !m.keep || m.kept) return;
    btn.disabled = true;
    try {
      await postDashboard('/ask-ai/keep', { clientName: c, line: m.keep, question: m.asked || '' });
      m.kept = true;
      keep(c, list);
      paint();
      showToast('Kept in your brand profile. New drafts will use it.', 'success');
    } catch (err) {
      btn.disabled = false;
      showToast(err.message || 'Could not keep it.', 'error');
    }
  }

  // Stop: the work on the server is ended and the answer no longer waited for.
  function stopWaiting() {
    const c = client();
    const run = RUNS.get(keyOf(c));
    // The work on the server stops too (22 Dec 2026), not only the waiting.
    if (run && run.state === 'running') RUNS.cancel(run.id, { quiet: true });
    RUNS.clear(keyOf(c));
    const list = load(c);
    list.push({ who: 'ai', stopped: true, text: 'Stopped. Ask again any time.' });
    keep(c, list);
    paint();
  }

  function ask(text, files = []) {
    const q = String(text || '').trim();
    if (!q) return;
    const c = client();
    const key = keyOf(c);
    if (RUNS.get(key) && RUNS.get(key).state === 'running') return;
    const list = load(c);
    const history = list.filter((m) => !m.stopped).slice(-6).map((m) => ({ who: m.who, text: m.text }));
    list.push({ who: 'owner', text: q, files: files.map((f) => f.name).join(', ') });
    keep(c, list);
    if (chat) chat.clear();
    RUNS.start({ client: c, key, label: 'Ask AI', detail: q.slice(0, 60), href: location.hash || '#/', dropOnOpen: true, url: '/ask-ai', body: { clientName: c, question: q, history, page: pageName(), files: files.map((f) => f.id) } });
    paint();
  }

  function bindRun() {
    const c = client();
    RUNS.bind(keyOf(c), () => Boolean(root), {
      busy: () => paint(),
      idle: () => paint(),
      done: (out) => {
        const list = load(c);
        const asked = ([...list].reverse().find((m) => m.who === 'owner') || {}).text || '';
        list.push({ who: 'ai', text: out.answer, headline: out.headline || '', points: out.points || [], numbers: out.numbers || [], fit: out.fit, fitWhy: out.fitWhy, buttons: out.buttons || [], removed: out.removedNumbers || 0, keep: out.keep || '', asked });
        keep(c, list);
        RUNS.clear(keyOf(c));
        paint();
      },
      fail: (err) => {
        const list = load(c);
        list.push({ who: 'ai', text: err.message || 'No answer came back this time.' });
        keep(c, list);
        RUNS.clear(keyOf(c));
        paint();
      },
    });
  }

  function toggle(on) {
    open = on === undefined ? !open : on;
    root.classList.toggle('is-open', open);
    document.body.classList.toggle('ask-open', open);
    root.querySelector('.ask-launch').setAttribute('aria-expanded', String(open));
    if (open) { bindRun(); paint(); setTimeout(() => chat && chat.focus(), 180); }
  }

  function mount() {
    if (root || document.body.classList.contains('signin-page') || !window.CHATBOX) return;
    root = document.createElement('div');
    root.className = 'ask-ai';
    root.innerHTML = `
      <button type="button" class="ask-launch" aria-expanded="false" aria-controls="ask-sheet" aria-label="Ask AI">${licon('sparkles', 18)}<span>Ask AI</span></button>
      <section class="ask-sheet" id="ask-sheet" role="dialog" aria-label="Ask AI">
        <header class="ask-head">
          <strong>${licon('sparkles', 16)} Ask AI</strong>
          <div class="ask-head-btns">
            <button type="button" class="ask-icon ask-new" title="Start again" aria-label="Start again">${licon('refresh-cw', 16)}</button>
            <button type="button" class="ask-icon ask-close" title="Close" aria-label="Close">${licon('x', 16)}</button>
          </div>
        </header>
        <div class="ask-log" aria-live="polite"></div>
        <div class="ask-form">${CHATBOX.html({ id: 'ask', rows: 2, send: true, accept: 'image/*,.pdf,.xlsx,.csv,.txt', placeholder: 'Ask about your posts, customers or what to do next' })}</div>
      </section>`;
    document.body.appendChild(root);
    chat = CHATBOX.wire(root.querySelector('.ask-form'), {
      onFiles: CHATBOX.uploadFiles,
      onSend: ({ text, files }) => ask(text, files),
    });
    root.querySelector('.ask-launch').addEventListener('click', () => toggle());
    // Phones (19 Dec 2026): the button is a small round icon that slides
    // away while the page scrolls down and comes back on the way up or at
    // the end, so it never sits on top of what is being read.
    let lastY = window.scrollY;
    window.addEventListener('scroll', () => {
      const y = window.scrollY;
      const atEnd = window.innerHeight + y >= document.documentElement.scrollHeight - 40;
      if (Math.abs(y - lastY) < 8 && !atEnd) return;
      root.classList.toggle('is-tucked', y > lastY && y > 80 && !atEnd);
      lastY = y;
    }, { passive: true });
    root.querySelector('.ask-close').addEventListener('click', () => toggle(false));
    root.querySelector('.ask-new').addEventListener('click', () => { keep(client(), []); paint(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && open) toggle(false); });
    window.addEventListener('hashchange', () => { if (open) paint(); });
  }

  window.ASK_AI = { mount, toggle, ask: (q) => { mount(); if (!open) toggle(true); ask(q); }, refresh: () => { if (open) { bindRun(); paint(); } } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
})();
