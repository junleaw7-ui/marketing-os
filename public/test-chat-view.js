/* Messages → Test chat (19 Dec 2026): type as a customer, in any language or
 * with short forms, and see what AI auto-reply would answer and why. It
 * uses the same AI and the same fixed rules as a real chat (auto-reply.js),
 * always switched on; nothing leaves this computer, and test messages are
 * kept out of the Inbox, Customers and Insights.
 */
(function () {
  const esc = (s) => escapeHtml(String(s == null ? '' : s));
  const TRY = [
    'brp harga scalp tonic? blh cod x',
    'Hi, my hair very dry and frizzy after rebonding, which one should I buy?',
    '有冇洗发水适合油性头皮？几钱？',
    '這個適合敏感頭皮嗎？',
    'got stock ah? can deliver to Ipoh tmr or not',
    'Vanakkam, intha shampoo evvalavu?',
    'PERSON',
  ];
  const STATE = {
    sent: ['bot', 'Sent by AI', 'is-sent'],
    held: ['user-round', 'Would wait for a person. AI sent a holding note.', 'is-held'],
    waiting: ['user-round', 'Would wait for a person.', 'is-held'],
    handoff: ['user-round', 'Handed to a person. AI stays quiet in this chat now.', 'is-person'],
    quiet: ['user-round', 'A person has this chat. AI stays quiet.', 'is-person'],
    tip: ['languages', 'Another language: AI sent the language tip.', ''],
    none: ['minus', 'Nothing to answer.', ''],
    failed: ['circle-alert', 'Could not answer.', 'is-held'],
  };
  const LANG = { en: 'English', ms: 'BM', zh: 'Chinese' };

  function bubbles(list) {
    if (!list.length) return '<p class="tc-empty">Type a message as a customer would. Try short forms, BM, Chinese or Cantonese.</p>';
    return list.map((m) => {
      const a = m.auto || {};
      const [icon, label, cls] = STATE[a.state] || ['loader', 'Reading…', ''];
      const needs = Object.values(m.needs || {}).filter(Boolean);
      return `
        <div class="tc-turn">
          <div class="tc-msg tc-in"><b data-no-i18n>${esc(m.from)}</b><span data-no-i18n>${esc(m.text)}</span></div>
          ${a.text ? `<div class="tc-msg tc-out"><span data-no-i18n>${esc(a.text).replace(/\n/g, '<br>')}</span></div>` : ''}
          <div class="tc-why ${cls}">
            <p>${licon(icon, 14)} <b>${esc(label)}</b>${m.language ? ` <span class="ai-lang">${esc(LANG[m.language] || m.language)}</span>` : ''}</p>
            ${m.understood ? `<p>They asked: <span data-no-i18n>${esc(m.understood)}</span></p>` : ''}
            ${needs.length ? `<p>Needs: <span data-no-i18n>${esc(needs.join(' · '))}</span></p>` : ''}
            ${a.reason ? `<p class="tc-reason">${esc(a.reason)}</p>` : ''}
            ${a.state !== 'sent' && a.draft ? `<details><summary>AI's draft for a person</summary><pre data-no-i18n>${esc(a.draft)}</pre></details>` : ''}
          </div>
        </div>`;
    }).join('');
  }

  async function renderTestChat(view) {
    const client = state.activeClient;
    view.innerHTML = `
      <div class="hero hero-wide"><h1>Test chat</h1></div>
      ${chatAppsBar('test')}
      <div class="tc">
        <div class="tc-log" aria-live="polite"><p class="tc-empty">Loading…</p></div>
        <div class="tc-try">${TRY.map((t) => `<button type="button" class="chip-btn" data-try="${esc(t)}" data-no-i18n>${esc(t)}</button>`).join('')}</div>
        <form class="tc-form">
          <input class="brief-input tc-name" name="from" value="Test customer" maxlength="40" aria-label="Your name as the customer">
          <textarea class="brief-input tc-text" name="text" rows="2" maxlength="2000" placeholder="Type as a customer…" aria-label="Message as a customer"></textarea>
          <button type="submit" class="run-btn">${licon('send-horizontal', 16)} <span>Send</span></button>
        </form>
        <p class="tc-foot"><button type="button" class="link-btn tc-clear">Start again</button> <a href="#/settings">Switch auto-reply on for your real apps in Settings</a></p>
      </div>`;
    const log = view.querySelector('.tc-log');
    const paint = (list) => { log.innerHTML = bubbles(list); log.scrollTop = log.scrollHeight; };
    const load = async () => {
      try { paint((await fetchJson(`/test-chat?client=${encodeURIComponent(client || '')}`)).messages || []); } catch (err) { log.innerHTML = `<p class="tc-empty">${esc(err.message)}</p>`; }
    };
    await load();
    const form = view.querySelector('.tc-form');
    const ta = form.querySelector('.tc-text');
    const send = async () => {
      const text = ta.value.trim();
      if (!text) { fieldError(ta, 'Type a message first.'); return; }
      const btn = form.querySelector('[type=submit]');
      btn.disabled = true;
      ta.value = '';
      log.insertAdjacentHTML('beforeend', `<div class="tc-turn"><div class="tc-msg tc-in"><b data-no-i18n>${esc(form.from.value)}</b><span data-no-i18n>${esc(text)}</span></div><div class="tc-why"><p>${licon('loader', 14)} AI is reading it…</p></div></div>`);
      log.scrollTop = log.scrollHeight;
      try {
        await postDashboard('/test-chat', { clientName: client, from: form.from.value, text });
      } catch (err) { showToast(err.message, 'error'); }
      btn.disabled = false;
      if (state.activeClient === client && view.isConnected) await load();
    };
    form.addEventListener('submit', (e) => { e.preventDefault(); send(); });
    ta.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } });
    view.querySelectorAll('[data-try]').forEach((b) => b.addEventListener('click', () => { ta.value = b.dataset.try; ta.focus(); }));
    view.querySelector('.tc-clear').addEventListener('click', async () => {
      try { await postDashboard('/test-chat/clear', { clientName: client }); await load(); } catch (err) { showToast(err.message, 'error'); }
    });
  }

  window.renderTestChat = renderTestChat;
})();
