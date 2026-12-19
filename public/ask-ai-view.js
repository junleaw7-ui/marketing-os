/* Ask AI (19 Dec 2026): a chat beside every page. The owner asks what to do
 * or why something happened ("Why does Instagram get more views than
 * Facebook?") and gets a short answer from the business's own counted
 * numbers (ask-ai.js on the server), a "Fits your business?" line, and at
 * most two buttons that open a page or start a post. Nothing is posted, sent
 * or spent from here.
 *
 * Layout follows the Component Library's Drawer (a sheet that slides up on a
 * phone) and the side sheet it pairs with on wider screens; the launcher sits
 * at the bottom right, and the list of running jobs moves up above it.
 */
(function () {
  const esc = (s) => escapeHtml(String(s == null ? '' : s));
  const TRY = [
    'What should I post this week?',
    'Why does Instagram get more views than Facebook?',
    'What do customers ask about most?',
    'Which post did best, and why?',
  ];
  const FIT = { yes: ['circle-check', 'Fits your business'], partly: ['circle-alert', 'Partly fits your business'], no: ['circle-alert', 'Does not fit your business'] };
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

  function client() { return (typeof state !== 'undefined' && state.activeClient) || ''; }

  function bubble(m) {
    if (m.who === 'owner') return `<div class="ask-msg is-owner">${esc(m.text)}</div>`;
    const fit = FIT[m.fit];
    return `<div class="ask-msg is-ai">
      <div class="ask-text">${esc(m.text)}</div>
      ${fit ? `<div class="ask-fit is-${esc(m.fit)}">${licon(fit[0], 14)} <span>${esc(fit[1])}${m.fitWhy ? `: ${esc(m.fitWhy)}` : ''}</span></div>` : ''}
      ${m.removed ? `<div class="ask-note">${m.removed === 1 ? 'A number' : `${m.removed} numbers`} not in your records was taken out (–).</div>` : ''}
      ${(m.buttons || []).length ? `<div class="ask-btns">${m.buttons.map((b) => `<a class="secondary-btn" href="${esc(b.href)}">${esc(b.label)} ${licon('arrow-right', 14)}</a>`).join('')}</div>` : ''}
    </div>`;
  }

  function paint() {
    if (!root) return;
    const c = client();
    const list = load(c);
    const run = window.RUNS && RUNS.get(keyOf(c));
    const busy = run && run.state === 'running';
    const log = root.querySelector('.ask-log');
    log.innerHTML = list.length
      ? list.map(bubble).join('') + (busy ? '<div class="ask-msg is-ai is-busy"><span class="ask-dots"><i></i><i></i><i></i></span></div>' : '')
      : `<div class="ask-start"><p>Ask what to do next, or why something happened.</p>
          <div class="ask-chips">${TRY.map((t) => `<button type="button" class="ask-chip">${esc(t)}</button>`).join('')}</div></div>`;
    log.querySelectorAll('.ask-chip').forEach((b) => b.addEventListener('click', () => ask(b.textContent)));
    log.querySelectorAll('.ask-btns a').forEach((a) => a.addEventListener('click', () => toggle(false)));
    root.querySelector('.ask-send').disabled = Boolean(busy);
    log.scrollTop = log.scrollHeight;
  }

  function ask(text) {
    const q = String(text || '').trim();
    if (!q) return;
    const c = client();
    const key = keyOf(c);
    if (RUNS.get(key) && RUNS.get(key).state === 'running') return;
    const list = load(c);
    const history = list.slice(-6).map((m) => ({ who: m.who, text: m.text }));
    list.push({ who: 'owner', text: q });
    keep(c, list);
    root.querySelector('textarea').value = '';
    RUNS.start({ client: c, key, label: 'Ask AI', detail: q.slice(0, 60), href: location.hash || '#/', dropOnOpen: true, url: '/ask-ai', body: { clientName: c, question: q, history, page: pageName() } });
    paint();
  }

  function bindRun() {
    const c = client();
    RUNS.bind(keyOf(c), () => Boolean(root), {
      busy: () => paint(),
      idle: () => paint(),
      done: (out) => {
        const list = load(c);
        list.push({ who: 'ai', text: out.answer, fit: out.fit, fitWhy: out.fitWhy, buttons: out.buttons || [], removed: out.removedNumbers || 0 });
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
    if (open) { bindRun(); paint(); setTimeout(() => root.querySelector('textarea').focus(), 180); }
  }

  function mount() {
    if (root || document.body.classList.contains('signin-page')) return;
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
        <form class="ask-form">
          <textarea rows="2" placeholder="Ask anything about your posts, customers or what to do next" aria-label="Your question"></textarea>
          <button type="submit" class="run-btn ask-send" aria-label="Ask">${licon('send', 16)}</button>
        </form>
      </section>`;
    document.body.appendChild(root);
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
    const form = root.querySelector('.ask-form');
    const ta = form.querySelector('textarea');
    form.addEventListener('submit', (e) => { e.preventDefault(); ask(ta.value); });
    ta.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); ask(ta.value); } });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && open) toggle(false); });
    window.addEventListener('hashchange', () => { if (open) paint(); });
  }

  window.ASK_AI = { mount, toggle, ask: (q) => { mount(); if (!open) toggle(true); ask(q); }, refresh: () => { if (open) { bindRun(); paint(); } } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
})();
