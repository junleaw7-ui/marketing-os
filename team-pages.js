// The sign-in and sign-up pages, served before the dashboard (plain
// HTML, works without JavaScript; public/signin.js adds the rest).
// Layout follows the DLMI spare-parts sign-in (github.com/ZenBen5173):
// "Welcome back", fields with an icon, show password, Caps Lock, a shake on a
// wrong try, then GitHub and Google under an "or" line. Here it is one centred
// card in Marketing OS's own colours (theme.css), with the Component
// Library's motion timings (rise 550 ms, 70 ms apart).
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const LOGO = '<svg viewBox="0 0 120 120" aria-hidden="true"><clipPath id="lg"><rect width="120" height="120" rx="26.4"/></clipPath><rect width="120" height="120" rx="26.4" fill="#161514"/><g clip-path="url(#lg)"><g transform="rotate(90 30 30)"><path d="M0 30A30 30 0 0 1 60 30Z" fill="#ffd84d"/></g><g transform="translate(0 60) rotate(90 30 30)"><path d="M0 0H60A60 60 0 0 1 0 60Z" fill="#ff5a36"/></g><g transform="rotate(180 60 60)"><g transform="rotate(90 30 30)"><path d="M0 30A30 30 0 0 1 60 30Z" fill="#ffd84d"/></g><g transform="translate(0 60) rotate(90 30 30)"><path d="M0 0H60A60 60 0 0 1 0 60Z" fill="#ff5a36"/></g></g></g></svg>';
// Lucide icons (ISC), as the Component Library uses.
const I = {
  user: '<svg viewBox="0 0 24 24"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>',
  mail: '<svg viewBox="0 0 24 24"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>',
  lock: '<svg viewBox="0 0 24 24"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>',
  eye: '<svg viewBox="0 0 24 24" class="i-eye"><path d="M2.06 12.35a1 1 0 0 1 0-.7 10.75 10.75 0 0 1 19.88 0 1 1 0 0 1 0 .7 10.75 10.75 0 0 1-19.88 0"/><circle cx="12" cy="12" r="3"/></svg><svg viewBox="0 0 24 24" class="i-eye-off"><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.53 13.53 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><path d="M14.12 14.12a3 3 0 1 1-4.24-4.24"/><path d="m2 2 20 20"/></svg>',
  finger: '<svg viewBox="0 0 24 24"><path d="M12 10a2 2 0 0 0-2 2c0 1.02-.1 2.51-.26 4"/><path d="M14 13.12c0 2.38 0 6.38-1 8.88"/><path d="M17.29 21.02c.12-.6.43-2.3.5-3.02"/><path d="M2 12a10 10 0 0 1 18-6"/><path d="M2 16h.01"/><path d="M21.8 16c.2-2 .131-5.354 0-6"/><path d="M5 19.5C5.5 18 6 15 6 12a6 6 0 0 1 .34-2"/><path d="M8.65 22c.21-.66.45-1.32.57-2"/><path d="M9 6.8a6 6 0 0 1 9 5.2v2"/></svg>',
  arrow: '<svg viewBox="0 0 24 24" class="i-arrow"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>',
  check: '<svg viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5"/></svg>',
};
const GITHUB = '<svg viewBox="0 0 16 16" class="mark"><path fill="currentColor" d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8z"/></svg>';
const GOOGLE = '<svg viewBox="0 0 24 24" class="mark"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z"/><path fill="#FBBC05" d="M5.84 14.1A6.6 6.6 0 0 1 5.5 12c0-.73.13-1.44.34-2.1V7.06H2.18A11 11 0 0 0 1 12c0 1.77.43 3.45 1.18 4.94l3.66-2.84z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1A11 11 0 0 0 2.18 7.06l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z"/></svg>';

function shell(title, body, { script = false } = {}) {
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cut">
<meta name="robots" content="noindex"><meta name="theme-color" content="#f7f5ef"><title>${esc(title)} · Marketing OS</title>
<link rel="icon" href="/logo.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/signin.css">
</head><body class="si">
<div class="si-back" aria-hidden="true"><span class="si-blob a"></span><span class="si-blob b"></span></div>
<main class="si-card" id="card">
<div class="si-brand si-rise" style="--i:0"><span class="si-logo">${LOGO}</span><span>Marketing OS</span></div>
${body}
</main>
${script ? '<script src="/vendor/webauthn.js" defer></script><script src="/signin.js" defer></script>' : ''}
</body></html>`;
}

const field = ({ id, name, type, label, icon, auto, value = '', extra = '', after = '', attrs = '' }) => `
<div class="si-field">
  <span class="si-ico" aria-hidden="true">${icon}</span>
  <input id="${id}" name="${name}" type="${type}" placeholder="${esc(label)}" aria-label="${esc(label)}" autocomplete="${auto}" value="${esc(value)}" required ${attrs}${extra ? ' class="has-btn"' : ''}>
  ${extra}
</div>${after}`;

const passwordField = (auto, attrs = '') => field({
  id: 'password', name: 'password', type: 'password', label: auto === 'new-password' ? 'Choose a password' : 'Password', icon: I.lock, auto, attrs,
  extra: `<button type="button" class="si-in-btn" id="eye" aria-label="Show password" aria-pressed="false">${I.eye}</button>`,
  after: '<p class="si-caps" id="caps" hidden>Caps Lock is on</p>',
});
const errorBox = (message) => `<p class="si-error${message ? '' : ' is-empty'}" id="error" role="alert">${esc(message)}</p>`;
const submit = (label) => `<button class="si-primary" id="go"><span class="si-go-label">${esc(label)}</span>${I.arrow}<span class="si-spin" aria-hidden="true"></span></button>`;

// providers: { google: true, github: false } — set up in .env or not.
function signinPage(message = '', email = '', providers = {}) {
  const oauth = (p, label, mark) => `<a class="si-oauth si-${p}" href="/team/oauth/${p}" data-ready="${providers[p] ? '1' : '0'}" data-label="${label}"><span class="si-mark">${mark}</span>Sign in with ${label}</a>`;
  return shell('Sign in', `
<section id="pane-form">
<h1 class="si-rise" style="--i:1">Welcome back</h1>
<form class="si-form si-rise" style="--i:2" method="post" action="/team/signin" id="form" novalidate>
${field({ id: 'email', name: 'email', type: 'email', label: 'Email', icon: I.mail, auto: 'username webauthn', value: email, attrs: 'autocapitalize="none" spellcheck="false" autofocus',
    extra: `<button type="button" class="si-in-btn si-finger" id="finger" aria-label="Sign in with fingerprint or face" title="Fingerprint or face" hidden>${I.finger}</button>` })}
${passwordField('current-password')}
${errorBox(message)}
${submit('Sign in')}
</form>
<div class="si-alt si-rise" style="--i:3">
  <div class="si-or"><span></span>or<span></span></div>
  ${oauth('github', 'GitHub', GITHUB)}
  ${oauth('google', 'Google', GOOGLE)}
  <p class="si-status" id="status" role="status"></p>
  <p class="si-switch">New here? <a href="/signup">Sign up</a></p>
</div>
</section>
<section id="pane-offer" class="si-offer" hidden>
  <div class="si-ring"><span class="si-pulse"></span><span class="si-disc">${I.finger}<span class="si-done">${I.check}</span></span></div>
  <h1 id="offer-title">Faster sign-in?</h1>
  <p class="si-sub" id="offer-sub">Use your fingerprint or face next time.</p>
  <p class="si-error is-empty" id="offer-error" role="alert"></p>
  <div class="si-offer-btns" id="offer-btns">
    <button type="button" class="si-primary" id="offer-on"><span class="si-go-label">Turn on</span><span class="si-spin" aria-hidden="true"></span></button>
    <button type="button" class="si-ghost" id="offer-skip">Not now</button>
  </div>
</section>`, { script: true });
}

// Sign up (13 Dec 2026): nobody on the team yet → "Set up Marketing OS",
// and this person becomes the owner. Otherwise the person asks to join and
// waits until the owner lets them in (done: true shows that page).
function signupPage({ first = false, message = '', name = '', email = '', done = false, minPassword = 10 } = {}) {
  if (done) {
    return shell('Waiting for the owner', `
<h1 class="si-rise" style="--i:1">Waiting for the owner</h1>
<p class="si-sub si-rise" style="--i:1">Thanks, ${esc(name)}. The owner sees your name in Marketing OS and picks Owner or Worker for you. Sign in once they have let you in.</p>
<a class="si-primary si-rise" style="--i:2" href="/signin"><span class="si-go-label">Go to sign in</span>${I.arrow}</a>`);
  }
  return shell(first ? 'Set up Marketing OS' : 'Sign up', `
<h1 class="si-rise" style="--i:1">${first ? 'Set up Marketing OS' : 'Ask to join'}</h1>
<p class="si-sub si-rise" style="--i:1">${first ? 'You are the first one here, so you become the owner.' : 'The owner lets you in and picks Owner or Worker for you.'}</p>
<form class="si-form si-rise" style="--i:2" method="post" action="/team/signup" id="form" novalidate>
${field({ id: 'name', name: 'name', type: 'text', label: 'Your name', icon: I.user, auto: 'name', value: name, attrs: 'maxlength="60" autofocus' })}
${field({ id: 'email', name: 'email', type: 'email', label: 'Email', icon: I.mail, auto: 'username', value: email, attrs: 'autocapitalize="none" spellcheck="false"' })}
${passwordField('new-password', `minlength="${minPassword}"`)}
<p class="si-hint">At least ${minPassword} characters.</p>
${errorBox(message)}
${submit(first ? 'Set up and sign in' : 'Ask to join')}
</form>
${first ? '' : `<p class="si-switch si-rise" style="--i:3">Already let in? <a href="/signin">Sign in</a></p>`}`, { script: true });
}

module.exports = { signinPage, signupPage };
