// Speak instead of typing. One mic button follows the text box the owner is
// in (focused or pointed at); clicking it turns speech into words at the
// cursor, and clicking again (or pausing) stops. Uses the browser's own
// speech recognition (Chrome and Edge). In those browsers the sound is sent
// to the browser maker's speech service to be turned into text; nothing
// goes through Marketing OS. Where the browser has no speech recognition
// (e.g. Firefox), the button never shows.
//
// A field opts out with data-no-mic. The language follows Settings →
// "Speak in" (localStorage voiceLang), else the dashboard language.
(function () {
  const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Rec) { window.VOICE = { supported: false }; return; }

  const LANGS = { en: 'en-MY', ms: 'ms-MY', zh: 'zh-CN' };
  const tr = (t) => (window.I18N ? window.I18N.tr(t) : t);
  const FIELD = 'textarea, input[type="text"], input[type="search"], input:not([type])';
  let target = null;
  let rec = null;
  let listening = false;
  let hideTimer = 0;
  // While listening, the words said so far show in the box at once (like a
  // phone's chat app): the text before and after the cursor is kept, and
  // the words in between are rebuilt on every result.
  let around = null;
  let speakTimer = 0;

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'mic-btn';
  btn.hidden = true;
  btn.setAttribute('aria-label', 'Speak instead of typing');
  btn.title = 'Speak instead of typing';
  const paint = () => { btn.innerHTML = window.licon ? window.licon('mic', 16) : '🎤'; };
  paint();

  const lang = () => {
    let pick = '';
    try { pick = localStorage.getItem('voiceLang') || ''; } catch (e) { /* blocked */ }
    const ui = window.I18N ? window.I18N.lang() : 'en';
    return pick || LANGS[ui] || 'en-MY';
  };

  const usable = (el) => el && el.matches && el.matches(FIELD) && !el.disabled && !el.readOnly
    && !el.closest('[data-no-mic]') && !el.hasAttribute('data-no-mic') && el.getClientRects().length;

  function place() {
    if (!target || !target.isConnected) { btn.hidden = true; return; }
    const r = target.getBoundingClientRect();
    if (!r.width) { btn.hidden = true; return; }
    const tall = target.tagName === 'TEXTAREA' && r.height > 60;
    btn.style.top = `${Math.round((tall ? r.bottom - 34 : r.top + r.height / 2 - 14) + window.scrollY)}px`;
    btn.style.left = `${Math.round(r.right - 34 + window.scrollX)}px`;
    btn.hidden = false;
  }

  function attach(el) {
    if (listening && el !== target) stop();
    clearTimeout(hideTimer);
    target = el;
    (document.fullscreenElement || document.body).appendChild(btn);
    place();
  }

  function mark() {
    if (!target) return;
    const el = target;
    const start = el.selectionStart ?? el.value.length;
    const end = el.selectionEnd ?? el.value.length;
    around = { before: el.value.slice(0, start), after: el.value.slice(end), said: '' };
  }
  // Every result so far, final and not yet final, joined (no spaces in Chinese).
  function show(results) {
    if (!target || !around) return;
    const join = /^zh/.test(lang()) ? '' : ' ';
    const said = [...results].map((r) => r[0].transcript.trim()).filter(Boolean).join(join);
    if (said === around.said) return;
    around.said = said;
    const el = target;
    const gap = around.before && said && !/\s$/.test(around.before) && join ? ' ' : '';
    el.value = around.before + gap + said + around.after;
    const at = around.before.length + gap.length + said.length;
    try { el.setSelectionRange(at, at); } catch (e) { /* some inputs refuse */ }
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }
  // The button blinks while words are coming in, and rests in between.
  function speaking(on) {
    clearTimeout(speakTimer);
    btn.classList.toggle('is-speaking', on);
    if (own) own.classList.toggle('is-speaking', on);
    if (on) speakTimer = setTimeout(() => speaking(false), 900);
  }

  function start() {
    if (!target) return;
    rec = new Rec();
    rec.lang = lang();
    rec.interimResults = true;
    rec.continuous = true;
    mark();
    rec.onresult = (e) => { speaking(true); show(e.results); };
    rec.onspeechstart = () => speaking(true);
    rec.onspeechend = () => speaking(false);
    rec.onerror = (e) => {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
        if (window.showToast) window.showToast(tr('Allow the microphone for this page to speak instead of typing.'), 'error');
      } else if (e.error === 'network') {
        if (window.showToast) window.showToast(tr('Speech needs an internet connection.'), 'error');
      }
    };
    rec.onend = () => { listening = false; around = null; speaking(false); btn.classList.remove('is-listening'); paint(); };
    try {
      rec.start();
      listening = true;
      btn.classList.add('is-listening');
      btn.setAttribute('aria-pressed', 'true');
      paint();
      target.focus();
    } catch (e) { listening = false; }
  }

  function stop() {
    if (rec) try { rec.stop(); } catch (e) { /* already stopped */ }
    listening = false;
    around = null;
    speaking(false);
    btn.classList.remove('is-listening');
    btn.setAttribute('aria-pressed', 'false');
    paint();
  }

  // Keeps the field focused: the click must not move focus to the button.
  btn.addEventListener('mousedown', (e) => e.preventDefault());
  btn.addEventListener('click', () => { if (listening) stop(); else start(); });

  document.addEventListener('focusin', (e) => { if (usable(e.target)) attach(e.target); });
  document.addEventListener('pointerover', (e) => {
    const el = e.target.closest && e.target.closest(FIELD);
    if (usable(el) && !listening) attach(el);
  });
  document.addEventListener('focusout', () => {
    hideTimer = setTimeout(() => {
      if (listening || (document.activeElement === target)) return;
      if (!btn.matches(':hover') && !(target && target.matches(':hover'))) btn.hidden = true;
    }, 200);
  });
  window.addEventListener('scroll', () => { if (!btn.hidden) place(); }, true);
  window.addEventListener('resize', () => { if (!btn.hidden) place(); });
  window.addEventListener('hashchange', () => { stop(); btn.hidden = true; target = null; });

  // A chat box's own microphone (chat-box.js): it listens into that box, and
  // its button shows when it is listening; the floating one stays away.
  let own = null;
  const ownPaint = () => {
    if (!own) return;
    own.classList.toggle('is-listening', listening);
    own.setAttribute('aria-pressed', String(listening));
    own.title = tr(listening ? 'Stop listening' : 'Say it');
    own.setAttribute('aria-label', own.title);
  };
  function toggleFor(el, button) {
    if (listening && target === el) { stop(); ownPaint(); return; }
    if (listening) stop();
    target = el;
    own = button;
    btn.hidden = true;
    start();
    ownPaint();
    if (rec) {
      const end = rec.onend;
      rec.onend = () => { end(); ownPaint(); };
    }
  }

  document.addEventListener('keydown', (e) => {
    if (listening && e.target === target && !e.isComposing && e.key.length === 1) { stop(); ownPaint(); }
  });

  window.VOICE = { supported: true, langs: LANGS, lang, toggleFor };
})();
