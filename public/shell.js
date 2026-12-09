/* ---------- App shell: sidebar, profile menu, shortcuts ----------
 * The top bar holds the five sections as icons (Home, Posts, Messages,
 * Insights, Business), search, Settings and the profile. The sidebar lists
 * the pages of the section that is open, like Movents' project rail; on a
 * phone it becomes a row of chips under the top bar. The profile is the
 * business being worked on: its menu switches business or adds one.
 */

// Each section's pages: [href, lucide icon, label, matches(route, params)].
// `brand` instead of an icon shows that app's own logo.
const SIDEBAR = {
  '/': {
    title: 'Home',
    items: [
      { href: '#/', icon: 'house', label: 'Home', on: (r) => r === '/' },
      { newPost: true, icon: 'circle-plus', label: 'New post' },
      { href: '#/posts?plan=1', icon: 'calendar-days', label: 'Plan my week' },
      { href: '#/create', icon: 'wand-sparkles', label: 'All tools', on: (r) => r === '/create' },
    ],
  },
  '/posts': {
    title: 'Posts',
    items: [
      { newPost: true, icon: 'circle-plus', label: 'New post' },
      { href: '#/posts', icon: 'layout-grid', label: 'This week', on: (r) => r === '/posts' },
      { href: '#/calendar', icon: 'calendar', label: 'Calendar', on: (r) => r === '/calendar' },
      { href: '#/studio', icon: 'image', label: 'Photos & videos', on: (r) => r === '/studio' },
      { href: '#/history', icon: 'history', label: 'All drafts', on: (r) => r === '/history' },
    ],
  },
  '/inbox': {
    title: 'Messages',
    items: [
      { href: '#/inbox', icon: 'inbox', label: 'All messages', on: (r, p) => r === '/inbox' && !p.get('app') },
      { href: '#/inbox?app=whatsapp', brand: 'whatsapp', label: 'WhatsApp', on: (r, p) => r === '/inbox' && p.get('app') === 'whatsapp' },
      { href: '#/inbox?app=gmail', brand: 'gmail', label: 'Gmail', on: (r, p) => r === '/inbox' && p.get('app') === 'gmail' },
      { href: '#/inbox?app=instagram', brand: 'instagram', label: 'Instagram', on: (r, p) => r === '/inbox' && p.get('app') === 'instagram' },
      { href: '#/inbox?app=facebook', brand: 'messenger', label: 'Facebook', on: (r, p) => r === '/inbox' && p.get('app') === 'facebook' },
      { href: '#/customers', icon: 'users-round', label: 'Customers', on: (r) => r === '/customers' },
    ],
  },
  '/insights': {
    title: 'Insights',
    items: [
      { href: '#/insights?tab=numbers', icon: 'chart-line', label: 'Numbers', tab: 'numbers' },
      { href: '#/insights?tab=customers', icon: 'users-round', label: 'Customers', tab: 'customers' },
      { href: '#/insights?tab=competitors', icon: 'eye', label: 'Competitors', tab: 'competitors' },
      { href: '#/insights?tab=campaigns', icon: 'megaphone', label: 'Post campaigns', tab: 'campaigns' },
      { href: '#/insights?tab=trends', icon: 'trending-up', label: 'Trends', tab: 'trends' },
      { href: '#/sales', icon: 'shopping-bag', label: 'Shop sales', on: (r) => r === '/sales' },
      { href: '#/results', icon: 'target', label: 'Ad results', on: (r) => r === '/results' },
    ],
  },
  '/profile': {
    title: 'Business',
    items: [
      { href: '#/profile', icon: 'palette', label: 'Brand profile', on: (r) => r === '/profile' || r === '/library' },
      { href: '#/shop', icon: 'store', label: 'Shop', on: (r) => r === '/shop' },
      { href: '#/apps', icon: 'plug', label: 'Connected apps', on: (r) => r === '/apps' },
      { href: '#/studio', icon: 'image', label: 'Photos & videos', on: (r) => r === '/studio' },
      { href: '#/create', icon: 'wand-sparkles', label: 'All tools', on: (r) => r === '/create' },
      { href: '#/how', icon: 'workflow', label: 'How it works', on: (r) => ['/how', '/map', '/chart', '/more'].includes(r) },
      { href: '#/settings', icon: 'settings', label: 'Settings', on: (r) => r === '/settings' },
    ],
  },
};

// The section a page belongs to (the same groups the top bar lights up).
function sectionOf(route) {
  const groups = typeof NAV_GROUPS === 'object' ? NAV_GROUPS : {};
  return Object.keys(groups).find((k) => groups[k].includes(route)) || '/';
}

function renderSidebar(route) {
  const el = document.getElementById('sidebar');
  if (!el) return;
  if (route === '/welcome' || route === '/onboard' || !state.businessChosen) {
    el.hidden = true;
    document.body.classList.add('no-sidebar');
    return;
  }
  el.hidden = false;
  document.body.classList.remove('no-sidebar');
  const params = new URLSearchParams(location.hash.split('?')[1] || '');
  const section = SIDEBAR[sectionOf(route)] || SIDEBAR['/'];
  const isOn = (it) => {
    if (it.tab) return route === '/insights' && (params.get('tab') || state.insTab || 'numbers') === it.tab;
    if (it.on) return it.on(route, params);
    return false;
  };
  const glyph = (it) => (it.brand ? brandIcon(it.brand, 18) : licon(it.icon, 18));
  el.innerHTML = `
    <div class="side-head">${escapeHtml(section.title)}</div>
    <nav class="side-list" aria-label="${escapeHtml(section.title)}">
      <span class="side-glide" aria-hidden="true"></span>
      ${section.items.map((it) => (it.newPost
        ? `<button type="button" class="side-item side-new" data-new-post title="${escapeHtml(it.label)}">${glyph(it)}<span class="side-label">${escapeHtml(it.label)}</span></button>`
        : `<a href="${it.href}" class="side-item${isOn(it) ? ' active' : ''}"${isOn(it) ? ' aria-current="page"' : ''} title="${escapeHtml(it.label)}">${glyph(it)}<span class="side-label">${escapeHtml(it.label)}</span>${it.brand ? `<span class="side-count" data-app-count="${it.brand === 'messenger' ? 'facebook' : it.brand}" hidden></span>` : ''}</a>`)).join('')}
    </nav>
    <div class="side-foot">
      <button type="button" class="side-biz" data-open-profile>
        <span class="avatar avatar-sm">${escapeHtml(initials(clientLabel(state.activeClient)))}</span>
        <span class="side-biz-name">${escapeHtml(clientLabel(state.activeClient))}</span>
        ${licon('chevron-down', 14)}
      </button>
    </div>`;
  wireSideGlide(el);
  if (sectionOf(route) === '/inbox') paintAppCounts();
}

// Sidebar 2.0: the hover highlight glides from item to item instead of
// cutting in and out.
function wireSideGlide(el) {
  const list = el.querySelector('.side-list');
  const glide = el.querySelector('.side-glide');
  const moveTo = (item) => {
    if (!item) { glide.style.opacity = '0'; return; }
    glide.style.opacity = '1';
    glide.style.height = `${item.offsetHeight}px`;
    glide.style.transform = `translateY(${item.offsetTop}px)`;
  };
  list.addEventListener('pointerover', (e) => moveTo(e.target.closest('.side-item')));
  list.addEventListener('pointerleave', () => moveTo(null));
}

// How many open messages each app has, on its sidebar row.
async function paintAppCounts() {
  let items = [];
  try { items = (await fetchJson(`/inbox?client=${encodeURIComponent(state.activeClient)}`)).items || []; } catch (err) { return; }
  const counts = {};
  items.filter((m) => m.status !== 'done').forEach((m) => {
    const id = inboxAppId(m);
    counts[id] = (counts[id] || 0) + 1;
  });
  document.querySelectorAll('[data-app-count]').forEach((el) => {
    const n = counts[el.dataset.appCount] || 0;
    el.textContent = n;
    el.hidden = !n;
  });
}

// The app a customer message came through: whatsapp, gmail, instagram,
// facebook, or pasted.
function inboxAppId(m) {
  const ch = String(m.channel || m.source || '').toLowerCase();
  if (/whatsapp/.test(ch)) return 'whatsapp';
  if (/gmail|email/.test(ch)) return 'gmail';
  if (/insta/.test(ch)) return 'instagram';
  if (/facebook|messenger/.test(ch)) return 'facebook';
  return 'pasted';
}

function initials(name) {
  const words = String(name || '').replace(/[^\p{L}\p{N}& ]/gu, ' ').split(/\s+/).filter((w) => w && w !== '&');
  return ((words[0] || '?')[0] + (words[1] ? words[1][0] : '')).toUpperCase();
}

/* ---------- Profile: the business being worked on ---------- */

function renderProfileMenu(clients) {
  const menu = document.getElementById('profile-menu');
  const avatar = document.getElementById('profile-avatar');
  const btn = document.getElementById('profile-btn');
  if (!menu) return;
  const label = state.businessChosen ? clientLabel(state.activeClient) : '';
  avatar.innerHTML = label ? escapeHtml(initials(label)) : licon('circle-user-round', 20);
  avatar.classList.toggle('avatar-empty', !label);
  btn.setAttribute('aria-label', label ? `Profile: ${label}` : 'Profile');
  const all = [{ name: '', label: clientLabel('') }, ...clients];
  menu.innerHTML = `
    ${label ? `<div class="pm-head"><span class="avatar">${escapeHtml(initials(label))}</span><div><div class="pm-name">${escapeHtml(label)}</div><div class="pm-sub">Working on this business</div></div></div>` : ''}
    <div class="pm-group" role="group" aria-label="Switch business">
      ${all.map((c) => `<button type="button" role="menuitemradio" aria-checked="${state.businessChosen && c.name === state.activeClient}" class="pm-item" data-biz="${escapeHtml(c.name)}"><span class="avatar avatar-sm">${escapeHtml(initials(c.label))}</span><span>${escapeHtml(c.label)}</span>${state.businessChosen && c.name === state.activeClient ? licon('check', 16, 'pm-check') : ''}</button>`).join('')}
    </div>
    <div class="pm-group">
      <a role="menuitem" class="pm-item" href="#/onboard">${licon('circle-plus', 18)}<span>Add my business</span></a>
      <a role="menuitem" class="pm-item" href="#/profile">${licon('palette', 18)}<span>Brand profile</span></a>
      <a role="menuitem" class="pm-item" href="#/settings">${licon('settings', 18)}<span>Settings</span></a>
    </div>`;
  menu.querySelectorAll('[data-biz]').forEach((b) => b.addEventListener('click', () => {
    closeProfileMenu();
    if (state.businessChosen && b.dataset.biz === state.activeClient) return;
    switchBusiness(b.dataset.biz);
  }));
  menu.querySelectorAll('a.pm-item').forEach((a) => a.addEventListener('click', closeProfileMenu));
}

let releaseProfileMenu = null;
function openProfileMenu() {
  const menu = document.getElementById('profile-menu');
  menu.hidden = false;
  document.getElementById('profile-btn').setAttribute('aria-expanded', 'true');
  releaseProfileMenu = trapDialog(menu, { onEscape: closeProfileMenu });
}
function closeProfileMenu() {
  const menu = document.getElementById('profile-menu');
  if (!menu || menu.hidden) return;
  menu.hidden = true;
  document.getElementById('profile-btn').setAttribute('aria-expanded', 'false');
  if (releaseProfileMenu) { releaseProfileMenu(); releaseProfileMenu = null; }
}

/* ---------- Apps menu: switch apps on or off from any page ---------- */

let releaseAppsMenu = null;
async function openAppsMenu() {
  const menu = document.getElementById('apps-menu');
  const client = state.activeClient;
  closeProfileMenu();
  menu.innerHTML = '<p class="apps-menu-note">Loading apps...</p>';
  menu.hidden = false;
  document.getElementById('apps-btn').setAttribute('aria-expanded', 'true');
  releaseAppsMenu = trapDialog(menu, { onEscape: closeAppsMenu });
  try {
    const apps = await loadConnectors();
    if (menu.hidden || state.activeClient !== client) return;
    menu.innerHTML = appRowsHtml(apps);
    wireAppRows(menu);
    const first = menu.querySelector('input');
    if (first) first.focus({ preventScroll: true });
  } catch (err) {
    menu.innerHTML = `<p class="apps-menu-note">${escapeHtml(err.message || 'Could not load your apps.')}</p>`;
  }
}
function closeAppsMenu() {
  const menu = document.getElementById('apps-menu');
  if (!menu || menu.hidden) return;
  menu.hidden = true;
  document.getElementById('apps-btn').setAttribute('aria-expanded', 'false');
  if (releaseAppsMenu) { releaseAppsMenu(); releaseAppsMenu = null; }
}

document.addEventListener('DOMContentLoaded', () => {
  hydrateIcons(document);
  document.getElementById('apps-btn').addEventListener('click', () => {
    if (document.getElementById('apps-menu').hidden) openAppsMenu(); else closeAppsMenu();
  });
  window.addEventListener('hashchange', closeAppsMenu);
  document.getElementById('profile-btn').addEventListener('click', (e) => {
    e.stopPropagation();
    closeAppsMenu();
    if (document.getElementById('profile-menu').hidden) openProfileMenu(); else closeProfileMenu();
  });
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-open-profile]')) { e.stopPropagation(); openProfileMenu(); return; }
    if (!e.target.closest('.profile')) closeProfileMenu();
    if (!e.target.closest('.apps-quick')) closeAppsMenu();
    const np = e.target.closest('[data-new-post]');
    if (np && window.openNewPost) { e.preventDefault(); window.openNewPost(); }
  });
  // Ctrl K / Cmd K: search, from anywhere.
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      document.getElementById('global-search').focus();
    }
  });
  if (/Mac|iPhone|iPad/.test(navigator.platform || '')) document.querySelector('.search-kbd').textContent = '⌘ K';
});

/* ---------- Confirm delete (Component Library's Confirm Delete) ----------
 * Type-to-confirm for anything that cannot be undone. The friction is the
 * point: a hand can click a red button by habit, it cannot type a name by
 * accident. Each field unlocks the next, and the button stays dead until
 * every one matches exactly (no trimming, no case folding: lenient defeats
 * the point). Fields start empty every time it opens.
 * confirmDelete({ title, description, fields: [{ expect, label }], warnings, confirmLabel })
 * resolves true only when the owner typed it and clicked the button. */
// What to type: the thing's own name when it is short enough, else "delete".
function confirmWord(name) {
  const s = String(name || '').trim();
  return s && s.length <= 40 ? s : 'delete';
}
function confirmDelete({ title = 'Delete', description = '', fields = [{ expect: 'delete' }], warnings = [], confirmLabel = 'Delete' } = {}) {
  return new Promise((resolve) => {
    let confirmed = false;
    const m = openModal({
      title, size: 'md', label: title,
      onClose: () => resolve(confirmed),
      html: `
        ${description ? `<p class="cd-desc">${escapeHtml(description)}</p>` : ''}
        <div class="cd-fields">${fields.map((f, i) => `
          <div class="cd-field${i ? ' is-locked' : ''}">
            <label for="cd-in-${i}">${f.label ? escapeHtml(f.label) : `To confirm, type <b>“${escapeHtml(f.expect)}”</b>`}</label>
            <div class="cd-input">
              <input id="cd-in-${i}" type="text" autocomplete="off" autocapitalize="off" spellcheck="false"${i ? ' disabled' : ''}>
              <span class="cd-ok" aria-hidden="true">${licon('check', 16)}</span>
            </div>
          </div>`).join('')}</div>
        ${warnings.length ? `<div class="cd-warns">${warnings.map((w, i) => `<p class="cd-warn${i === warnings.length - 1 ? ' is-last' : ''}">${licon('circle-alert', 15)}<span>${escapeHtml(w)}</span></p>`).join('')}</div>` : ''}
        <div class="cd-foot">
          <button type="button" class="secondary-btn cd-cancel">Cancel</button>
          <button type="button" class="cd-go" disabled>${licon('trash-2', 16)}<span>${escapeHtml(confirmLabel)}</span></button>
        </div>`,
    });
    const inputs = Array.from(m.body.querySelectorAll('.cd-input input'));
    const go = m.body.querySelector('.cd-go');
    const sync = () => {
      let open = true;
      inputs.forEach((inp, i) => {
        const row = inp.closest('.cd-field');
        inp.disabled = !open;
        row.classList.toggle('is-locked', !open);
        const ok = open && inp.value === fields[i].expect;
        row.classList.toggle('is-ok', ok);
        open = ok;
      });
      go.disabled = !open;
    };
    inputs.forEach((inp, i) => inp.addEventListener('input', () => {
      const wasLocked = inputs[i + 1] && inputs[i + 1].disabled;
      sync();
      // The next field wakes up: move there.
      if (wasLocked && inputs[i + 1] && !inputs[i + 1].disabled) inputs[i + 1].focus();
    }));
    inputs.forEach((inp) => inp.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !go.disabled) go.click(); }));
    m.body.querySelector('.cd-cancel').addEventListener('click', m.close);
    go.addEventListener('click', () => { if (go.disabled) return; confirmed = true; m.close(); });
    setTimeout(() => { if (inputs[0]) inputs[0].focus(); }, 80);
  });
}

/* ---------- Modal over a blurred page ----------
 * openModal({ title, eyebrow, html, size: 'md'|'lg'|'xl', onClose })
 * returns { box, body, close }. Focus stays inside; Escape or the backdrop
 * closes it (unless `sticky`). */
function openModal({ title = '', eyebrow = '', html = '', size = 'md', onClose, sticky = false, label } = {}) {
  const wrap = document.createElement('div');
  wrap.className = 'mos-modal';
  wrap.innerHTML = `
    <div class="mos-modal-backdrop"></div>
    <div class="mos-modal-box mos-${size}" role="dialog" aria-modal="true" aria-label="${escapeHtml(label || title)}">
      <div class="mos-modal-head">
        <div>${eyebrow ? `<div class="ds-eyebrow">${escapeHtml(eyebrow)}</div>` : ''}${title ? `<h2 class="mos-modal-title">${escapeHtml(title)}</h2>` : ''}</div>
        <button type="button" class="icon-btn mos-modal-x" aria-label="Close">${licon('x', 20)}</button>
      </div>
      <div class="mos-modal-body">${html}</div>
    </div>`;
  layerHost().appendChild(wrap);
  document.body.classList.add('modal-open');
  requestAnimationFrame(() => wrap.classList.add('is-open'));
  let released = false;
  const box = wrap.querySelector('.mos-modal-box');
  const close = () => {
    if (released) return;
    released = true;
    wrap.classList.remove('is-open');
    wrap.classList.add('is-leaving');
    release();
    setTimeout(() => {
      wrap.remove();
      if (!document.querySelector('.mos-modal')) document.body.classList.remove('modal-open');
    }, 220);
    if (onClose) onClose();
  };
  const release = trapDialog(box, { onEscape: close });
  wrap.querySelector('.mos-modal-x').addEventListener('click', close);
  if (!sticky) wrap.querySelector('.mos-modal-backdrop').addEventListener('click', close);
  hydrateIcons(wrap);
  return { wrap, box, body: wrap.querySelector('.mos-modal-body'), close, setTitle: (t) => { const h = wrap.querySelector('.mos-modal-title'); if (h) h.textContent = t; } };
}
