/* ---------- App shell: the menu, search, profile, shortcuts ----------
 * Follows the Component Library's Sidebar 3.0: one menu holds everything.
 * Name and hide button on top, then search, then the groups (Business,
 * Messages, Insights) that open to their pages and Customers, then the
 * business being worked on. Connected apps are in Settings (15 Dec 2026). On a wide screen (1024px and up) the menu hides
 * completely, and a slim bar with the page name takes its place; below that
 * it slides over the page. Shown or hidden, and which groups are open, are
 * kept in this browser.
 */

// A page: { href, label, on(route, params) } or, on Insights, { tab }.
// `count` is the app whose open messages the row counts.
const MENU = [
  { id: 'home', icon: 'house', label: 'Home', href: '#/', on: (r) => r === '/' },
  { id: 'new', icon: 'circle-plus', label: 'New post', newPost: true },
  // Business holds the posts and everything about the business (15 Dec 2026,
  // the owner's choice): it comes first, then Messages, Insights, Customers.
  // Help left the menu: each page has its own ? guide (help.js).
  {
    id: 'business', icon: 'store', label: 'Business', open: true, count: 'posts',
    items: [
      { href: '#/posts', label: 'Posts', count: 'posts', on: (r) => r === '/posts' || r === '/history' },
      { href: '#/calendar', label: 'Calendar', on: (r) => r === '/calendar' },
      { href: '#/ideas', label: 'Ideas', on: (r) => r === '/ideas' },
      { href: '#/past', label: 'Past posts', on: (r) => r === '/past' },
      { href: '#/profile', label: 'Brand profile', on: (r) => r === '/profile' || r === '/library' },
      { href: '#/shop', label: 'Shop', on: (r) => r === '/shop' },
      { href: '#/activity', label: 'Activity', count: 'waiting', on: (r) => r === '/activity' },
    ],
  },
  // Messages is one row (19 Dec 2026, a shorter menu): each app's chat and
  // are buttons along the top of the Inbox (inbox-view.js).
  { id: 'messages', icon: 'message-circle', label: 'Messages', href: '#/inbox', count: 'all', on: (r) => r === '/inbox' },
  {
    id: 'insights', icon: 'chart-column', label: 'Insights',
    items: [
      { href: '#/insights?tab=numbers', label: 'Overview', tab: 'numbers' },
      { href: '#/insights?tab=competitors', label: 'Competitors', tab: 'competitors' },
      { href: '#/insights?tab=trends', label: 'Trends', tab: 'trends' },
      { href: '#/sales', label: 'Sales', on: (r) => r === '/sales' },
      { href: '#/results', label: 'Ads', on: (r) => r === '/results' },
    ],
  },
  { id: 'customers', icon: 'users', label: 'Customers', href: '#/customers', on: (r) => r === '/customers' },
];

const menuStore = {
  get(key) { try { return localStorage.getItem(key); } catch (err) { return null; } },
  set(key, value) { try { localStorage.setItem(key, value); } catch (err) { /* storage blocked */ } },
};

function openGroups() {
  try { return JSON.parse(menuStore.get('menuGroups') || '{}') || {}; } catch (err) { return {}; }
}

const badgeHtml = (key) => (key ? `<span class="side-count" data-count="${key}" hidden></span>` : '');

// Drawn once; after that only the open page, the groups and the counts change.
function buildMenu(nav) {
  const kept = openGroups();
  const groupHtml = (g, i) => {
    const label = `<span class="side-label">${escapeHtml(g.label)}</span>`;
    const at = `style="--i:${i}"`;
    if (g.newPost) return `<div class="side-group" ${at}><button type="button" class="side-item side-new" data-new-post>${licon(g.icon, 18)}${label}</button></div>`;
    if (!g.items) return `<div class="side-group" ${at}><a href="${g.href}" class="side-item" data-page="${g.id}">${licon(g.icon, 18)}${label}</a></div>`;
    const open = g.id in kept ? Boolean(kept[g.id]) : Boolean(g.open);
    return `<div class="side-group has-items${open ? ' is-open' : ''}" data-group="${g.id}" ${at}>
      <button type="button" class="side-item side-head" aria-expanded="${open}" aria-controls="side-sub-${g.id}">${licon(g.icon, 18)}${label}${badgeHtml(g.count)}<span class="side-chev">${licon('chevron-right', 15)}</span></button>
      <div class="side-sub" id="side-sub-${g.id}"${open ? '' : ' inert'}><div class="side-sub-clip"><div class="side-sub-list">
        ${g.items.map((it, n) => `<a href="${it.href}" class="side-item side-sub-item" data-page="${g.id}:${n}"><span class="side-label">${escapeHtml(it.label)}</span>${badgeHtml(it.count)}</a>`).join('')}
      </div></div></div>
    </div>`;
  };
  nav.innerHTML = `<div class="side-list"><span class="side-glide" aria-hidden="true"></span>${MENU.map(groupHtml).join('')}</div>`;
  nav.querySelectorAll('.side-head').forEach((b) => b.addEventListener('click', () => {
    const group = b.closest('.side-group');
    setGroup(group, !group.classList.contains('is-open'), true);
  }));
  wireSideGlide(nav);
}

function setGroup(group, open, keep) {
  group.classList.toggle('is-open', open);
  group.querySelector('.side-head').setAttribute('aria-expanded', String(open));
  group.querySelector('.side-sub').inert = !open;
  if (keep) menuStore.set('menuGroups', JSON.stringify({ ...openGroups(), [group.dataset.group]: open }));
}

// The slim bar names the page only once its title has scrolled out of sight,
// so a page never shows its name twice.
function paintPagebar() {
  const title = document.getElementById('pagebar-title');
  const bare = document.body.classList.contains('no-sidebar');
  const h1 = document.querySelector('#view h1');
  const name = bare ? 'Marketing OS' : (h1 ? h1.textContent.trim() : PAGE_NAMES[currentRoute()] || '');
  if (title.textContent !== name) title.textContent = name;
  title.classList.toggle('is-on', bare || Boolean(h1 && h1.getBoundingClientRect().bottom < 56));
}
window.addEventListener('scroll', paintPagebar, { passive: true });

// Is this menu row the page on screen?
function menuIsOn(it, route) {
  const params = new URLSearchParams(location.hash.split('?')[1] || '');
  if (it.tab) {
    const tab = params.get('tab') || state.insTab || 'numbers';
    return route === '/insights' && (insViewOf(tab) ? 'numbers' : tab) === it.tab; // Posts and Customer topics are views of Overview
  }
  return Boolean(it.on && it.on(route, params));
}

/* ---- Breadcrumbs (Component Library's Breadcrumbs) ----
 * Home › the menu group › the page, read from the menu above so both always
 * say the same. The crumbs stagger in, each separator sliding in with its
 * crumb, and only when the trail changes. The last one is the page itself. */
const GROUP_PAGE = { insights: '#/insights?tab=numbers', business: '#/posts' };
const CHAT_NAME = { whatsapp: 'WhatsApp', instagram: 'Instagram', facebook: 'Messenger', gmail: 'Gmail', other: 'Other messages' };
function crumbsOf(route) {
  if (!state.businessChosen || route === '/' || route === '/welcome') return [];
  const list = [{ label: 'Home', href: '#/' }];
  // Messages: Home › Messages, or Home › Messages › the app's chat.
  if (route === '/inbox') {
    const app = new URLSearchParams(location.hash.split('?')[1] || '').get('app');
    const sub = CHAT_NAME[app] || '';
    return sub ? [...list, { label: 'Messages', href: '#/inbox' }, { label: sub }] : [...list, { label: 'Messages' }];
  }
  // A draft's own page (links from older notices): under Posts, named Drafts.
  if (route === '/history') return [...list, { label: 'Posts', href: '#/posts' }, { label: 'Drafts' }];
  const group = route === '/onboard' ? MENU.find((g) => g.id === 'business') : MENU.find((g) => g.items && g.items.some((it) => menuIsOn(it, route)));
  if (!group) return [...list, { label: PAGE_NAMES[route] || '' }];
  const item = group.items.find((it) => menuIsOn(it, route));
  const home = GROUP_PAGE[group.id];
  list.push({ label: group.label, href: item && item.href === home ? '' : home });
  if (route === '/onboard') list.push({ label: PAGE_NAMES[route] || 'Add a business' });
  else if (item && item.href !== '#/inbox') list.push({ label: item.label });
  return list;
}
function paintCrumbs(route) {
  const bar = document.getElementById('crumbbar');
  const list = crumbsOf(route);
  const sig = JSON.stringify(list);
  if (bar.dataset.trail !== sig) {
    bar.dataset.trail = sig;
    const old = bar.querySelector('.crumbs');
    if (old) old.remove();
    if (list.length) {
      bar.insertAdjacentHTML('afterbegin', `<nav class="crumbs" aria-label="Breadcrumb"><ol>${list.map((c, i) => {
        const last = i === list.length - 1;
        const sep = i ? `<span class="crumb-sep" aria-hidden="true">${licon('chevron-right', 14)}</span>` : '';
        const label = escapeHtml(c.label);
        return `<li style="--i:${i}">${sep}${!last && c.href ? `<a class="crumb" href="${c.href}">${label}</a>` : `<span class="crumb-at${last ? ' is-page' : ''}"${last ? ' aria-current="page"' : ''}>${label}</span>`}</li>`;
      }).join('')}</ol></nav>`);
    }
  }
  bar.hidden = !bar.firstElementChild;
}

let menuPage = '';
function renderSidebar(route) {
  const nav = document.getElementById('side-nav');
  if (!nav) return;
  const bare = route === '/welcome' || !state.businessChosen;
  document.body.classList.toggle('no-sidebar', bare);
  paintPagebar();
  paintCrumbs(route);
  syncMenu();
  if (bare) return;
  if (!nav.firstChild) buildMenu(nav);
  const isOn = (it) => menuIsOn(it, route);
  let now = '';
  MENU.forEach((g) => {
    if (!g.items) { if (isOn(g)) now = g.id; return; }
    const n = g.items.findIndex(isOn);
    if (n >= 0) now = `${g.id}:${n}`;
  });
  nav.querySelectorAll('[data-page]').forEach((a) => {
    const on = a.dataset.page === now;
    a.classList.toggle('active', on);
    if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
  nav.querySelectorAll('[data-group]').forEach((g) => g.classList.toggle('has-active', now.startsWith(`${g.dataset.group}:`)));
  // A page opened from elsewhere shows where it sits. A group closed by hand
  // stays closed until another page is opened.
  if (now && now !== menuPage) {
    const group = nav.querySelector(`[data-group="${now.split(':')[0]}"]`);
    if (group && !group.classList.contains('is-open')) setGroup(group, true);
    const row = nav.querySelector('.side-item.active');
    if (row) setTimeout(() => row.scrollIntoView({ block: 'nearest' }), 260); // once its group is open
  }
  menuPage = now;
  // Settings is the gear at the bottom of the menu (15 Dec 2026).
  const gear = document.getElementById('side-settings');
  if (gear) { gear.classList.toggle('active', route === '/settings'); if (route === '/settings') gear.setAttribute('aria-current', 'page'); else gear.removeAttribute('aria-current'); }
  paintTabbar(route);
}

// Phones: Home, Posts, New post, Messages along the bottom, and Menu for
// the rest (19 Dec 2026: New post took Activity's place, as making a post is
// the daily job). Posts covers every post page; Messages the Inbox. Customers
// is its own menu item, so no tab is lit there.
const TAB_OF = { '/': 'home', '/posts': 'posts', '/history': 'posts', '/past': 'posts', '/calendar': 'posts', '/inbox': 'inbox' };
function paintTabbar(route) {
  const tab = TAB_OF[route] || '';
  document.querySelectorAll('#tabbar [data-tab]').forEach((a) => {
    const on = a.dataset.tab === tab;
    a.classList.toggle('is-on', on);
    if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
}

// One hover highlight glides from row to row. Coming from outside the menu it
// appears on the row instead of flying in from the last one.
function wireSideGlide(nav) {
  const list = nav.querySelector('.side-list');
  const glide = nav.querySelector('.side-glide');
  let shown = false;
  list.addEventListener('pointerover', (e) => {
    const row = e.target.closest('.side-item');
    if (!row || e.pointerType === 'touch') return;
    const r = row.getBoundingClientRect();
    const h = list.getBoundingClientRect();
    if (!shown) glide.classList.add('is-jump');
    glide.style.width = `${r.width}px`;
    glide.style.height = `${r.height}px`;
    glide.style.transform = `translate(${r.left - h.left}px, ${r.top - h.top}px)`;
    if (!shown) { void glide.offsetWidth; glide.classList.remove('is-jump'); }
    glide.style.opacity = '1';
    shown = true;
  });
  list.addEventListener('pointerleave', () => { shown = false; glide.style.opacity = '0'; });
}

// Messages' own row of buttons (19 Dec 2026): Overview and each app's chat,
// with how many wait in each. current: '' (overview) or an app. It replaced
// seven rows in the menu. Test chat was taken off on 22 Dec 2026 (the
// owner's choice: no use to an owner).
function chatAppsBar(current = '') {
  const c = window.lastMenuCounts || {};
  const btn = (key, href, label, icon, count) => `<a href="${href}" class="ib-app${current === key ? ' on' : ''}"${current === key ? ' aria-current="page"' : ''}>${icon}<span>${label}</span>${count ? `<span class="ib-app-n" data-count="${count}"${c[count] ? '' : ' hidden'}>${c[count] || ''}</span>` : ''}</a>`;
  return `<nav class="ib-apps" aria-label="Messages">
    ${btn('', '#/inbox', 'Overview', licon('layout-grid', 16), 'all')}
    ${[['whatsapp', 'whatsapp'], ['instagram', 'instagram'], ['facebook', 'messenger'], ['gmail', 'gmail']].map(([k, brand]) => btn(k, `#/inbox?app=${k}`, CHAT_NAME[k], brandIcon(brand, 16), k)).join('')}
  </nav>`;
}

// counts: { all, whatsapp, gmail, instagram, facebook }. A badge pops when
// its number changes.
function paintMenuCounts(counts) {
  window.lastMenuCounts = counts;
  document.querySelectorAll('#side-nav [data-count], #tabbar [data-count], .ib-apps [data-count]').forEach((el) => {
    const n = counts[el.dataset.count] || 0;
    if (el.textContent !== String(n)) {
      el.textContent = n;
      el.classList.remove('is-pop');
      void el.offsetWidth;
      el.classList.add('is-pop');
    }
    el.hidden = !n;
  });
  document.getElementById('pagebar-dot').hidden = !(counts.all || counts.posts || counts.waiting);
}

/* ---------- Show or hide the menu ---------- */

const wideScreen = window.matchMedia('(min-width: 1024px)');
let releaseMenu = null;
const menuShown = () => (wideScreen.matches
  ? !document.documentElement.classList.contains('menu-hidden')
  : document.body.classList.contains('menu-open'));

// Hidden means out of reach too, for Tab and for a screen reader.
function syncMenu() {
  const shown = menuShown() && !document.body.classList.contains('no-sidebar');
  document.getElementById('sidebar').inert = !shown;
  document.querySelectorAll('[data-toggle-menu]').forEach((b) => {
    const label = shown ? 'Hide menu' : 'Show menu';
    if (b.dataset.says !== label) { b.dataset.says = label; b.setAttribute('aria-label', label); }
    b.setAttribute('aria-expanded', String(shown));
  });
}

function setMenu(show, focus) {
  if (show === menuShown()) return;
  closeProfileMenu();
  if (wideScreen.matches) {
    document.documentElement.classList.toggle('menu-hidden', !show);
    menuStore.set('menuHidden', show ? '0' : '1');
    syncMenu();
    // The button just used is gone: go on from the one that took its place.
    if (focus) document.querySelector(show ? '.side-toggle' : '.pagebar-toggle').focus({ preventScroll: true });
    return;
  }
  document.body.classList.toggle('menu-open', show);
  syncMenu();
  if (show) releaseMenu = trapDialog(document.getElementById('sidebar'), { onEscape: () => setMenu(false) });
  else if (releaseMenu) { releaseMenu(); releaseMenu = null; }
}

/* ---------- Search (Component Library's Search Modal) ---------- */

let releaseSearch = null;
function openSearch() {
  const dialog = document.getElementById('search-dialog');
  if (!dialog.hidden || document.body.classList.contains('no-sidebar')) return;
  if (!wideScreen.matches) setMenu(false);
  dialog.hidden = false;
  releaseSearch = trapDialog(document.getElementById('search-box'), { onEscape: closeSearch });
}
function closeSearch() {
  const dialog = document.getElementById('search-dialog');
  if (dialog.hidden) return;
  dialog.hidden = true;
  hideSearchResults();
  document.getElementById('global-search').value = '';
  state.globalSearch = '';
  if (releaseSearch) { releaseSearch(); releaseSearch = null; }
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

// The business's own logo from its website (logo.js), else its initials.
function avatarInner(name, label) {
  const at = (state.marks || {})[name];
  return at ? `<img src="/brand/mark/file?client=${encodeURIComponent(name)}&t=${at}" alt="">` : escapeHtml(initials(label));
}

function renderProfileMenu(clients) {
  const menu = document.getElementById('profile-menu');
  const avatar = document.getElementById('profile-avatar');
  const btn = document.getElementById('profile-btn');
  if (!menu) return;
  const label = state.businessChosen ? clientLabel(state.activeClient) : '';
  avatar.innerHTML = label ? avatarInner(state.activeClient, label) : licon('circle-user-round', 20);
  avatar.classList.toggle('avatar-empty', !label);
  if (label) btn.removeAttribute('aria-label'); else btn.setAttribute('aria-label', 'Profile'); // else its name is the business's
  document.getElementById('profile-name').textContent = label;
  const all = [{ name: '', label: clientLabel('') }, ...clients];
  menu.innerHTML = `
    ${label ? `<div class="pm-head"><span class="avatar">${avatarInner(state.activeClient, label)}</span><div><div class="pm-name">${escapeHtml(label)}</div></div></div>` : ''}
    <div class="pm-group" role="group" aria-label="Switch business">
      ${all.map((c) => `<button type="button" role="menuitemradio" aria-checked="${state.businessChosen && c.name === state.activeClient}" class="pm-item" data-biz="${escapeHtml(c.name)}"><span class="avatar avatar-sm">${avatarInner(c.name, c.label)}</span><span>${escapeHtml(c.label)}</span>${state.businessChosen && c.name === state.activeClient ? licon('check', 16, 'pm-check') : ''}</button>`).join('')}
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
  setMenu(true);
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

/* ---------- Connected apps live in Settings (15 Dec 2026) ----------
 * A link anywhere that says Connected apps opens Settings at that card. */
function openAppsMenu() {
  if (currentRoute() === '/settings') {
    const view = document.getElementById('view');
    if (view && view.settingsShow) view.settingsShow('apps');
    const card = document.getElementById('settings-apps');
    if (card) card.scrollIntoView({ behavior: 'smooth', block: 'start' });
    return;
  }
  state.settingsFocus = 'settings-apps';
  location.hash = '#/settings';
}
function closeAppsMenu() {}

document.addEventListener('DOMContentLoaded', () => {
  hydrateIcons(document);
  document.getElementById('profile-btn').addEventListener('click', (e) => {
    e.stopPropagation();
    if (document.getElementById('profile-menu').hidden) openProfileMenu(); else closeProfileMenu();
  });
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-open-apps]')) { openAppsMenu(); return; }
    if (e.target.closest('[data-open-profile]')) { e.stopPropagation(); openProfileMenu(); return; }
    if (!e.target.closest('.profile')) closeProfileMenu();
    const np = e.target.closest('[data-new-post]');
    if (np && window.openNewPost) { e.preventDefault(); window.openNewPost(); }
  });
  // Ctrl K / Cmd K: search, from anywhere.
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      openSearch();
    }
    // Ctrl B / Cmd B: show or hide the menu.
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'b' && !e.target.isContentEditable) {
      if (document.body.classList.contains('no-sidebar') || document.querySelector('.mos-modal')) return;
      e.preventDefault();
      setMenu(!menuShown());
    }
  });
  const mac = /Mac|iPhone|iPad/.test(navigator.platform || '');
  if (mac) document.querySelector('.side-search .search-kbd').textContent = '⌘ K';
  document.querySelectorAll('[data-toggle-menu]').forEach((b) => {
    b.title = mac ? '⌘ B' : 'Ctrl B';
    b.addEventListener('click', () => setMenu(!menuShown(), true));
  });
  document.getElementById('side-scrim').addEventListener('click', () => setMenu(false));
  // On a phone the menu goes away once something in it is picked.
  document.getElementById('sidebar').addEventListener('click', (e) => {
    if (!wideScreen.matches && e.target.closest('a[href], [data-new-post], [data-biz]')) setMenu(false);
  });
  wideScreen.addEventListener('change', () => {
    document.body.classList.remove('menu-open');
    if (releaseMenu) { releaseMenu(); releaseMenu = null; }
    syncMenu();
  });
  document.getElementById('search-open').addEventListener('click', openSearch);
  document.getElementById('search-backdrop').addEventListener('click', closeSearch);
});

/* ---------- Confirm delete (Component Library's Confirm Delete) ----------
 * Big things (a customer, a shop item, a competitor) ask for their name to
 * be typed: a hand can click a red button by habit, it cannot type a name by
 * accident. Each field unlocks the next, and the button stays dead until
 * every one matches exactly (no trimming, no case folding: lenient defeats
 * the point). Fields start empty every time it opens.
 * Small things (a message, a photo) pass no fields: only Cancel and Delete,
 * starting on Cancel.
 * confirmDelete({ title, fields: [{ expect, label }], warnings, confirmLabel })
 * resolves true only when the owner clicked the button. */
// What to type: the thing's own name when it is short enough, else "delete".
function confirmWord(name) {
  const s = String(name || '').trim();
  return s && s.length <= 40 ? s : 'delete';
}
function confirmDelete({ title = 'Delete?', fields = [], warnings = [], confirmLabel = 'Delete' } = {}) {
  return new Promise((resolve) => {
    let confirmed = false;
    const m = openModal({
      title, size: 'md', label: title,
      onClose: () => resolve(confirmed),
      html: `
        ${fields.length ? `<div class="cd-fields" data-no-mic>${fields.map((f, i) => `
          <div class="cd-field${i ? ' is-locked' : ''}">
            <label for="cd-in-${i}">${f.label ? escapeHtml(f.label) : `To confirm, type <b>“${escapeHtml(f.expect)}”</b>`}</label>
            <div class="cd-input">
              <input id="cd-in-${i}" type="text" autocomplete="off" autocapitalize="off" spellcheck="false"${i ? ' disabled' : ''}>
              <span class="cd-ok" aria-hidden="true">${licon('check', 16)}</span>
            </div>
          </div>`).join('')}</div>` : ''}
        ${warnings.length ? `<div class="cd-warns">${warnings.map((w, i) => `<p class="cd-warn${i === warnings.length - 1 ? ' is-last' : ''}">${licon('circle-alert', 15)}<span>${escapeHtml(w)}</span></p>`).join('')}</div>` : ''}
        <div class="cd-foot">
          <button type="button" class="secondary-btn cd-cancel">Cancel</button>
          <button type="button" class="cd-go"${fields.length ? ' disabled' : ''}>${licon('trash-2', 16)}<span>${escapeHtml(confirmLabel)}</span></button>
        </div>`,
    });
    m.wrap.classList.add('cd-modal');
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
    setTimeout(() => (inputs[0] || m.body.querySelector('.cd-cancel')).focus(), 80);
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
