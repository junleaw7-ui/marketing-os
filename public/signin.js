/* The sign-in and sign-up pages (team-pages.js on the server). The forms work
 * without this; it adds what the DLMI spare-parts sign-in has: show
 * password, Caps Lock, a shake on a wrong try, and a fingerprint or face
 * (passkeys, SimpleWebAuthn's browser half in /vendor/webauthn.js), offered
 * once after a password sign-in. */
(function signin() {
  const $ = (id) => document.getElementById(id);
  const card = $('card');
  const form = $('form');
  const pw = $('password');
  const eye = $('eye');
  const caps = $('caps');
  const error = $('error');
  const go = $('go');
  const status = $('status');
  const W = window.SimpleWebAuthnBrowser;
  const ipHost = /^[\d.]+$/.test(location.hostname) || location.hostname.includes(':');
  const head = { 'Content-Type': 'application/json', Accept: 'application/json', 'X-Requested-With': 'dashboard' };

  // The light along the card's edge follows the pointer.
  if (card && matchMedia('(hover: hover)').matches) {
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - r.left}px`);
      card.style.setProperty('--my', `${e.clientY - r.top}px`);
    });
  }

  if (eye && pw) {
    eye.addEventListener('click', () => {
      const show = pw.type === 'password';
      pw.type = show ? 'text' : 'password';
      eye.setAttribute('aria-pressed', String(show));
      eye.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
      pw.focus();
    });
  }
  if (pw && caps) {
    const check = (e) => { if (e.getModifierState) caps.hidden = !e.getModifierState('CapsLock'); };
    pw.addEventListener('keydown', check);
    pw.addEventListener('keyup', check);
    pw.addEventListener('blur', () => { caps.hidden = true; });
  }

  function fail(box, msg) {
    box.textContent = msg;
    box.classList.remove('is-empty', 'shake');
    void box.offsetWidth; // start the shake again on each try
    box.classList.add('shake');
  }
  const busy = (btn, on) => { if (btn) btn.classList.toggle('is-busy', on); };
  async function post(url, body) {
    const res = await fetch(url, { method: 'POST', headers: head, body: JSON.stringify(body || {}), credentials: 'same-origin' });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'That did not work. Try again.');
    return data;
  }
  const home = () => location.replace('/');

  // The sign-up page: only the shared parts above, and a busy button.
  if (form && form.getAttribute('action') === '/team/signup') {
    form.addEventListener('submit', () => busy(go, true));
    return;
  }
  if (!form) return;

  /* ---------- Fingerprint or face ---------- */
  const passkeysHere = Boolean(W && W.browserSupportsWebAuthn && W.browserSupportsWebAuthn()) && !ipHost;
  const stopWaiting = () => { try { W.WebAuthnAbortService.cancelCeremony(); } catch (err) { /* nothing waiting */ } };

  async function passkeySignIn(autofill) {
    const opts = await post('/team/passkey/options');
    const response = await W.startAuthentication({ optionsJSON: opts.optionsJSON, useBrowserAutofill: autofill });
    await post('/team/passkey/signin', { id: opts.id, response });
    home();
  }
  const quiet = (err) => err && (err.name === 'AbortError' || err.name === 'NotAllowedError' || /cancel|abort/i.test(err.message || ''));

  // Autofill: the email field offers the saved fingerprint in its list.
  // Without it, a fingerprint button sits inside the email field.
  let refresh;
  async function listen() {
    try { await passkeySignIn(true); } catch (err) {
      if (!quiet(err)) fail(error, err.message);
    }
  }
  if (passkeysHere) {
    W.browserSupportsWebAuthnAutofill().then((auto) => {
      if (auto) {
        listen();
        refresh = setInterval(listen, 4 * 60000); // a challenge lasts 5 minutes
        return;
      }
      const finger = $('finger');
      finger.hidden = false;
      $('email').classList.add('has-btn');
      finger.addEventListener('click', async () => {
        try { await passkeySignIn(false); } catch (err) { if (!quiet(err)) fail(error, err.message); }
      });
    }).catch(() => {});
  } else if (ipHost && W && W.browserSupportsWebAuthn && W.browserSupportsWebAuthn()) {
    // Browsers refuse fingerprints on a number such as 127.0.0.1.
    status.innerHTML = `Fingerprint sign-in works at <a href="http://localhost${location.port ? `:${location.port}` : ''}/signin">localhost</a>.`;
  }

  /* ---------- Email and password ---------- */
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = $('email').value.trim();
    if (!email || !pw.value) return fail(error, !email ? 'Type your email.' : 'Type your password.');
    clearInterval(refresh);
    stopWaiting();
    busy(go, true);
    go.querySelector('.si-go-label').textContent = 'Signing in…';
    try {
      const out = await post('/team/signin', { email, password: pw.value });
      if (await offerFor(out.member)) return showOffer(out.member);
      home();
    } catch (err) {
      busy(go, false);
      go.querySelector('.si-go-label').textContent = 'Sign in';
      fail(error, err.message);
      pw.select();
    }
  });

  /* ---------- GitHub and Google ---------- */
  document.querySelectorAll('.si-oauth').forEach((a) => a.addEventListener('click', (e) => {
    if (a.dataset.ready === '1') { stopWaiting(); return; }
    e.preventDefault();
    status.classList.add('bad');
    status.textContent = `${a.dataset.label} sign-in is not set up on this Marketing OS yet. Ask the owner.`;
  }));

  /* ---------- Once, after a password sign-in: set up a fingerprint ---------- */
  const seenKey = (m) => `mos_passkey_offer_${m.id}`;
  async function offerFor(m) {
    if (!passkeysHere || !m || m.passkeys > 0) return false;
    try { if (localStorage.getItem(seenKey(m))) return false; } catch (err) { return false; }
    return W.platformAuthenticatorIsAvailable().catch(() => false);
  }
  function showOffer(m) {
    $('pane-form').hidden = true;
    const pane = $('pane-offer');
    pane.hidden = false;
    pane.classList.add('si-swap');
    const on = $('offer-on');
    const oerr = $('offer-error');
    on.focus();
    $('offer-skip').addEventListener('click', () => { try { localStorage.setItem(seenKey(m), 'later'); } catch (err) { /* private window */ } home(); });
    on.addEventListener('click', async () => {
      busy(on, true);
      try {
        const opts = await post('/team/passkey/register-options');
        const response = await W.startRegistration({ optionsJSON: opts.optionsJSON });
        await post('/team/passkey/register', { id: opts.id, response });
        try { localStorage.setItem(seenKey(m), 'done'); } catch (err) { /* private window */ }
        pane.classList.add('is-done');
        $('offer-title').textContent = 'All set';
        $('offer-sub').textContent = 'Signing you in…';
        setTimeout(home, 900);
      } catch (err) {
        busy(on, false);
        if (!quiet(err)) fail(oerr, err.message); else fail(oerr, 'Not turned on. Try again, or choose Not now.');
      }
    });
  }
}());
