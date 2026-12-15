/* The sign-in and sign-up pages (team-pages.js on the server). The forms work
 * without this; it adds what the DLMI spare-parts sign-in has: show
 * password, Caps Lock and a shake on a wrong try. Fingerprint sign-in was
 * removed on 15 Dec 2026. */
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

  /* ---------- Email and password ---------- */
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = $('email').value.trim();
    if (!email || !pw.value) return fail(error, !email ? 'Type your email.' : 'Type your password.');
    busy(go, true);
    go.querySelector('.si-go-label').textContent = 'Signing in…';
    try {
      const out = await post('/team/signin', { email, password: pw.value });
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
    if (a.dataset.ready === '1') return;
    e.preventDefault();
    status.classList.add('bad');
    status.textContent = `${a.dataset.label} sign-in is not set up on this Marketing OS yet. Ask the owner.`;
  }));
}());
