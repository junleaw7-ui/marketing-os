const DOMAIN_META = {
  foundation: { label: 'Foundation', short: 'Foundation', order: 1, subtitle: 'Data + the company brain' },
  capture: { label: 'Capture', short: 'Capture', order: 2, subtitle: 'Classify, extract, score' },
  generate: { label: 'Generate', short: 'Generate', order: 3, subtitle: 'Produce work, take action' },
  orchestrate: { label: 'Orchestrate', short: 'Orchestrate', order: 4, subtitle: 'Agents, monitoring, loops' },
};

const TIER_META = {
  'human-led': { label: 'Human-led', short: 'Human-led', desc: 'A person drives it.' },
  'human-assisted': { label: 'Human-assisted', short: 'Assisted', desc: 'AI drafts, a human approves.' },
  'fully-autonomous': { label: 'Fully autonomous', short: 'Autonomous', desc: 'AI runs it unattended (still reviewed before publishing, per this system’s draft-only policy).' },
};
const TIER_ORDER = ['human-led', 'human-assisted', 'fully-autonomous'];

/* ---------- Icons (small inline SVG set, Feather-style) ---------- */

const ICON_PATHS = {
  sparkle: '<path d="M12 2l1.8 5.2L19 9l-5.2 1.8L12 16l-1.8-5.2L5 9l5.2-1.8L12 2z"/>',
  target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="1"/>',
  chart: '<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/>',
  trending: '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
  eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/>',
  message: '<path d="M4 5h16v11H8l-4 4V5z"/>',
  users: '<circle cx="9" cy="8" r="3"/><path d="M2 20c0-3.3 3.1-6 7-6s7 2.7 7 6"/><circle cx="17" cy="9" r="2.4"/><path d="M15.5 14.2c2.6.4 4.5 2.4 4.5 5"/>',
  play: '<polygon points="7,4 20,12 7,20"/>',
  send: '<path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4 20-7z"/>',
  bolt: '<polygon points="13,2 4,14 11,14 9,22 20,10 13,10"/>',
  file: '<path d="M13 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8l-5-6z"/><path d="M13 2v6h5"/>',
  pencil: '<path d="M16.7 3.3a2.1 2.1 0 013 3L7.5 18.5 3 20l1.5-4.5L16.7 3.3z"/>',
  layers: '<polygon points="12,2 2,7 12,12 22,7"/><polyline points="2,17 12,22 22,17"/><polyline points="2,12 12,17 22,12"/>',
  video: '<rect x="1" y="5" width="15" height="14" rx="2"/><polygon points="23,7 16,12 23,17"/>',
  share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 10.5l6.8-3.9"/><path d="M8.6 13.5l6.8 3.9"/>',
  shield: '<path d="M12 2l8 4v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6l8-4z"/>',
  person: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8"/>',
  check: '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.5 2.5L16 9"/>',
  infinity: '<path d="M6 15a4 4 0 010-8c3 0 5 8 8 8a4 4 0 000-8c-3 0-5 8-8 8z"/>',
  'chevron-left': '<path d="M15 5l-7 7 7 7"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5L5 20"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
};

function icon(name, size) {
  const s = size || 24;
  const paths = ICON_PATHS[name] || ICON_PATHS.sparkle;
  return `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`;
}

const SKILL_ICON = {
  'brand-voice-and-taste': 'sparkle',
  'content-strategy-and-bets': 'target',
  'performance-mining': 'chart',
  'trend-monitoring': 'trending',
  'competitor-analysis': 'eye',
  'audience-analysis': 'message',
  'sponsor-relationships': 'users',
  'image-generation': 'sparkle',
  'thumbnail-and-cover-design': 'eye',
  'ad-creative': 'target',
  'clip-extraction': 'play',
  'publishing': 'send',
  'hook-writing': 'bolt',
  'script-writing': 'file',
  'caption-writing': 'pencil',
  'carousel-production': 'layers',
  'video-production': 'video',
  'landing-page-copy': 'file',
  'deck-production': 'layers',
  'cross-platform-adaptation': 'share',
  'final-publish-approval': 'shield',
  'newsletter-and-broadcast': 'send',
  'lead-magnet-builds': 'layers',
};

const TIER_ICON = { 'human-led': 'person', 'human-assisted': 'check', 'fully-autonomous': 'infinity' };

function skillIcon(skillName, size) {
  return icon(SKILL_ICON[skillName] || 'sparkle', size);
}

const state = {
  skills: null,
  history: null,
  settings: null,
  clients: null,
  activeFilter: 'all',
  searchTerm: '',
  globalSearch: '',
  dashboardOpen: null,
  dashboardRange: 30,
  activeClient: readStoredClient(),
  businessChosen: readBusinessChosen(),
};

/* ---------- Active business (SME self-serve) ---------- */

// '' means Pixel & Co.'s own profile (root CLAUDE.md/BRAND.md); anything
// else is a folder under clients/. Remembered per browser for convenience.
function readStoredClient() {
  try { return localStorage.getItem('activeClient') || ''; } catch (e) { return ''; }
}

function setActiveClient(clientName) {
  state.activeClient = clientName || '';
  state.businessChosen = true;
  try {
    localStorage.setItem('activeClient', state.activeClient);
    localStorage.setItem('businessChosen', '1');
  } catch (e) { /* storage blocked */ }
}

// Whether this browser has picked a business yet. Until it has, every page
// shows the Welcome screen: a new owner sets up their own business or opens
// one that is already set up, instead of landing on Pixel & Co.'s profile.
function readBusinessChosen() {
  try { return localStorage.getItem('businessChosen') === '1'; } catch (e) { return false; }
}


async function loadClients() {
  state.clients = await fetchJson('/clients');
  return state.clients;
}

// The business being worked on is the signed-in profile: the avatar in the
// top bar (shell.js) shows it and switches it.
async function renderBusinessSelect() {
  let clients = [];
  try { clients = await loadClients(); } catch (e) { clients = []; }
  if (state.activeClient && !clients.some((c) => c.name === state.activeClient)) setActiveClient('');
  if (window.renderProfileMenu) window.renderProfileMenu(clients);
}

// Switches the business everything is drafted for, and redraws the page.
function switchBusiness(name) {
  setActiveClient(name);
  state.scheduleStatus = null;
  showToast(`Now working on ${clientLabel(state.activeClient)}.`, 'success');
  renderBusinessSelect();
  if (currentRoute() === '/welcome') location.hash = '#/';
  else router();
  refreshApprovalsCount();
}

/* ---------- Global search (persistent nav bar, filters Map/Chart) ---------- */

function applyGlobalSearch() {
  const term = state.globalSearch.trim().toLowerCase();
  const route = currentRoute();
  if (route === '/map') {
    document.querySelectorAll('.map-node').forEach((el) => {
      const matches = !term || el.getAttribute('data-skill').replace(/-/g, ' ').includes(term);
      el.classList.toggle('search-miss', !matches);
    });
  } else if (route === '/chart') {
    document.querySelectorAll('.chart-job-card').forEach((el) => {
      const matches = !term || el.getAttribute('data-skill').replace(/-/g, ' ').includes(term);
      el.classList.toggle('search-miss', !matches);
    });
  }
}

// Search suggestions: skills whose name (or, after those, description)
// matches what's typed. Picking one opens that skill.
async function renderSearchResults() {
  const resultsEl = document.getElementById('search-results');
  const input = document.getElementById('global-search');
  const term = (input.value || '').trim().toLowerCase();
  if (!term) { hideSearchResults(); return; }
  const [skills, week] = await Promise.all([
    loadSkills().catch(() => []),
    fetchJson(`/plan?client=${encodeURIComponent(state.activeClient)}`).catch(() => null),
  ]);
  if ((input.value || '').trim().toLowerCase() !== term) return; // typed on
  const words = term.split(/\s+/);
  const hit = (text) => words.every((w) => String(text || '').toLowerCase().includes(w));
  // This week's posts and the pages an owner looks for, before the tools.
  const posts = (((week && week.plan) || {}).tasks || []).filter((t) => hit(`${t.topic} ${t.platform} ${t.campaign || ''}`)).slice(0, 4)
    .map((t) => ({ href: `#/posts?open=${encodeURIComponent(t.id)}`, name: t.topic, kind: 'Post', desc: [t.platform, TASK_STAGE_LABELS[t.stage] || ''].filter(Boolean).join(' · ') }));
  const pages = SEARCH_PAGES.filter((p) => hit(`${p[1]} ${p[2]}`)).slice(0, 3)
    .map(([href, name, desc]) => ({ href, name, kind: 'Page', desc }));
  // Shop items by name or category (shop.js).
  const shopItems = ((await loadShopItems().catch(() => [])) || []).filter((i) => hit(`${i.name} ${i.category || ''}`)).slice(0, 3)
    .map((i) => ({ href: `#/shop?open=${encodeURIComponent(i.id)}`, name: i.name, kind: 'Shop item', desc: [i.price, i.category].filter(Boolean).join(' · ') }));
  if ((input.value || '').trim().toLowerCase() !== term) return;
  const extra = [...posts, ...shopItems, ...pages];
  let scored = skills.map((s) => {
    const name = s.skillName.replace(/-/g, ' ');
    const desc = (s.description || '').toLowerCase();
    let score = 0;
    if (name.startsWith(term)) score = 3;
    else if (words.every((w) => name.includes(w))) score = 2;
    else if (words.every((w) => desc.includes(w))) score = 1;
    return { s, score };
  }).filter((x) => x.score).sort((a, b) => b.score - a.score || a.s.skillName.localeCompare(b.s.skillName));
  // Name matches when there are any; description matches only otherwise.
  const byName = scored.filter((x) => x.score >= 2);
  scored = (byName.length ? byName : scored).slice(0, Math.max(2, 8 - extra.length));
  state.searchIndex = scored.length + extra.length ? 0 : -1;
  resultsEl.innerHTML = scored.length + extra.length
    ? [...extra.map((x, i) => `
        <div class="search-result" role="option" data-href="${escapeHtml(x.href)}" aria-selected="${i === 0}">
          <div class="sr-name"><span class="sr-tag sr-tag-${escapeHtml(x.kind.toLowerCase().replace(/\s+/g, '-'))}">${escapeHtml(x.kind)}</span> ${escapeHtml(x.name)}</div>
          <div class="sr-desc">${escapeHtml(x.desc)}</div>
        </div>`),
    ...scored.map(({ s }, i) => {
      const firstSentence = s.summary || (s.description || '').split(/(?<=\.)\s/)[0];
      return `
        <div class="search-result" role="option" data-skill="${escapeHtml(s.skillName)}" aria-selected="${i + extra.length === 0}">
          <div class="sr-name"><span class="sr-tag sr-tag-tool">Tool</span> ${escapeHtml(toLabel(s.skillName))}</div>
          <div class="sr-desc">${escapeHtml(firstSentence.length > 110 ? firstSentence.slice(0, 107) + '…' : firstSentence)}</div>
        </div>`;
    })].join('')
    : `<div class="sr-empty">Nothing matches "${escapeHtml(term)}".</div>`;
  resultsEl.hidden = false;
  input.setAttribute('aria-expanded', 'true');
}

function hideSearchResults() {
  const resultsEl = document.getElementById('search-results');
  resultsEl.hidden = true;
  document.getElementById('global-search').setAttribute('aria-expanded', 'false');
}

// Pages an owner may search for by name.
const SEARCH_PAGES = [
  ['#/inbox', 'Messages', 'WhatsApp, Gmail, Instagram and Facebook messages, with drafted replies'],
  ['#/posts', 'Plan this week', 'Plan the posts for the week'],
  ['#/studio', 'Photos & videos', 'Product photos, AI photos and videos, Canva'],
  ['#/results', 'Ad results', 'Facebook and Instagram ads'],
  ['#/profile', 'Brand profile', 'How your business sounds, facts, contacts and standard answers'],
  ['#/shop', 'Shop', 'Your products and prices, from files and screenshots'],
  ['#/sales', 'Shop sales', 'Units and sales per item from Shopee, Lazada and your website'],
  ['#/apps', 'Connected apps', 'Switch apps on or off'],
  ['#/settings', 'Settings', 'Language, speech, pause sending'],
  ['#/history', 'All drafts', 'Everything written so far'],
];

function pickSearchResult(item) {
  const input = document.getElementById('global-search');
  input.value = '';
  state.globalSearch = '';
  applyGlobalSearch();
  hideSearchResults();
  input.blur();
  if (item.dataset.href) location.hash = item.dataset.href;
  else openSkillPanel(item.dataset.skill);
}

function clientLabel(clientName) {
  if (!clientName) return 'Pixel & Co.';
  const found = (state.clients || []).find((c) => c.name === clientName);
  return found ? found.label : toLabel(clientName);
}

function toLabel(skillName) {
  return skillName.split('-').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
}

function domainLabel(domain) {
  return (DOMAIN_META[domain] && DOMAIN_META[domain].label) || toLabel(domain);
}

function domainShort(domain) {
  return (DOMAIN_META[domain] && DOMAIN_META[domain].short) || toLabel(domain);
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str == null ? '' : String(str);
  return div.innerHTML;
}

function formatTimestamp(isoOrMs) {
  const d = typeof isoOrMs === 'number' ? new Date(isoOrMs) : new Date(isoOrMs);
  if (isNaN(d.getTime())) return 'Unknown time';
  return d.toLocaleString(undefined, {
    year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}

// action: { label, onClick, ms } adds one button (e.g. Undo) and keeps the
// toast up for `ms` instead of 3 s. Clicking it closes the toast.
// Where pop-ups go: the fullscreen element while something is fullscreen
// (the Map), else the page. Anything outside the fullscreen element is not
// shown, so the skill panel, toasts and dialogs move in and out with it.
function layerHost() { return document.fullscreenElement || document.body; }
const LAYER_IDS = ['skill-overlay', 'ref-modal', 'toast-container', 'sched-modal'];
document.addEventListener('fullscreenchange', () => {
  const host = layerHost();
  LAYER_IDS.forEach((id) => {
    const el = document.getElementById(id);
    if (el && el.parentElement !== host) host.appendChild(el);
  });
  document.querySelectorAll('.media-modal, .sched-modal').forEach((el) => { if (el.parentElement !== host) host.appendChild(el); });
});

function showToast(message, type, action) {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = `toast${type ? ' ' + type : ''}`;
  if (type === 'error') toast.setAttribute('role', 'alert');
  const text = document.createElement('span');
  text.textContent = message;
  toast.appendChild(text);
  // Slides back up before it goes (iOS banner style).
  const leave = () => {
    if (toast.classList.contains('leaving')) return;
    toast.classList.add('leaving');
    setTimeout(() => toast.remove(), 320);
  };
  if (action) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'toast-action';
    btn.textContent = action.label;
    btn.addEventListener('click', () => { leave(); action.onClick(); });
    toast.appendChild(btn);
  }
  container.appendChild(toast);
  setTimeout(leave, (action && action.ms) || 3000);
}

// The glass pill behind the active nav item slides to it, like an iOS
// segmented control. Hidden when the nav is the stacked mobile menu.
// A form error shown under its field and read out, not only in a toast.
// It goes as soon as the field is changed.
function fieldError(input, msg) {
  if (!input) { showToast(msg, 'error'); return; }
  const host = input.closest('label, .panel-revise-row') || input;
  let p = host.nextElementSibling;
  if (!p || !p.classList.contains('field-error')) {
    p = document.createElement('p');
    p.className = 'field-error';
    p.id = `field-error-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
    p.setAttribute('role', 'alert');
    host.after(p);
  }
  p.textContent = msg;
  input.setAttribute('aria-invalid', 'true');
  input.setAttribute('aria-describedby', p.id);
  input.focus();
  const clear = () => { p.remove(); input.removeAttribute('aria-invalid'); input.removeAttribute('aria-describedby'); };
  input.addEventListener(input.type === 'checkbox' ? 'change' : 'input', clear, { once: true });
}

function moveNavPill() {
  const pill = document.getElementById('nav-pill');
  const nav = document.getElementById('nav-links');
  if (!pill || !nav) return;
  const active = nav.querySelector('a.active');
  if (!active || active.offsetParent === null || getComputedStyle(nav).flexDirection === 'column') {
    pill.style.opacity = '0';
    return;
  }
  pill.style.opacity = '1';
  pill.style.width = `${active.offsetWidth}px`;
  pill.style.transform = `translateX(${active.offsetLeft}px)`;
}
window.addEventListener('resize', moveNavPill);

// Every pop-up behaves the same for keyboard and screen-reader users: focus
// moves into it, Tab stays inside, Escape closes the top one, and focus goes
// back to whatever opened it. trapDialog returns a release function.
const dialogStack = [];
const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), video[controls], [tabindex]:not([tabindex="-1"])';

function focusablesIn(box) {
  return [...box.querySelectorAll(FOCUSABLE)].filter((el) => !el.closest('[hidden]') && el.getClientRects().length);
}

function trapDialog(box, { onEscape, initialFocus } = {}) {
  const entry = { box, onEscape, opener: document.activeElement };
  dialogStack.push(entry);
  requestAnimationFrame(() => {
    const target = (initialFocus && box.querySelector(initialFocus)) || focusablesIn(box)[0] || box;
    if (target === box && !box.hasAttribute('tabindex')) box.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
  });
  return function release() {
    const i = dialogStack.indexOf(entry);
    if (i === -1) return;
    dialogStack.splice(i, 1);
    const back = entry.opener;
    if (back && back.isConnected && back.getClientRects().length && !back.closest('[inert]')) back.focus({ preventScroll: true });
  };
}

document.addEventListener('keydown', (e) => {
  // Drop pop-ups that were removed without being released.
  while (dialogStack.length && !dialogStack[dialogStack.length - 1].box.isConnected) dialogStack.pop();
  const top = dialogStack[dialogStack.length - 1];
  if (!top) return;
  if (e.key === 'Escape') {
    e.preventDefault();
    if (top.onEscape) top.onEscape();
  } else if (e.key === 'Tab') {
    const items = focusablesIn(top.box);
    if (!items.length) { e.preventDefault(); return; }
    const first = items[0];
    const last = items[items.length - 1];
    const inside = top.box.contains(document.activeElement);
    if (e.shiftKey && (document.activeElement === first || !inside)) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && (document.activeElement === last || !inside)) { e.preventDefault(); first.focus(); }
  }
});

async function fetchJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Request failed: ${res.status}`);
  return res.json();
}

async function loadSkills() {
  if (!state.skills) state.skills = await fetchJson('/skills');
  return state.skills;
}

// Only the drafts of the business picked in the nav. Every page that shows
// drafts or counts them (Dashboard, History, the reference picker) reads
// through here, so businesses never mix.
async function loadHistory() {
  const all = await fetchJson('/history');
  state.history = sortStarredFirst(all.filter((h) => (h.client || '') === state.activeClient));
  return state.history;
}

// Starred (favourite) drafts pinned on top, newest first within each group.
function sortStarredFirst(list) {
  return list.slice().sort((a, b) => (Number(Boolean(b.starred)) - Number(Boolean(a.starred))) || (b.timestamp - a.timestamp));
}

// Copy text, with a fallback for browsers that refuse the clipboard API.
function copyText(text, btn) {
  const done = () => {
    if (!btn) return;
    const original = btn.textContent;
    btn.textContent = 'Copied!';
    setTimeout(() => { btn.textContent = original; }, 2000);
  };
  const fallback = () => {
    const area = document.createElement('textarea');
    area.value = text;
    area.style.position = 'fixed';
    area.style.opacity = '0';
    layerHost().appendChild(area);
    area.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
    area.remove();
    if (ok) done(); else showToast('Could not copy. Highlight the text and press Ctrl+C.', 'error');
  };
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(done, fallback);
  } else {
    fallback();
  }
}

async function loadSettings() {
  state.settings = await fetchJson('/settings');
  return state.settings;
}

/* ---------- Router ---------- */

function currentRoute() {
  const hash = location.hash.replace(/^#/, '') || '/';
  return hash.split('?')[0];
}

// Five nav items, in the order of an owner's week (Home, Posts, Messages,
// Insights, Business); the pages under each one. The tools, Photos & videos
// and How it works sit under Business › More.
const NAV_GROUPS = {
  '/': ['/'],
  '/posts': ['/posts', '/history'],
  '/inbox': ['/inbox', '/customers'],
  '/insights': ['/insights', '/results', '/sales'],
  '/profile': ['/profile', '/library', '/shop', '/apps', '/settings', '/onboard', '/more', '/create', '/studio', '/how', '/map', '/chart'],
};

// Back button on every page reached by a click. It goes back to the page the
// owner came from; opened directly (a link, a refresh), it goes to the page
// this one sits under. The five nav pages show it only when reached through a
// link on another page (e.g. Home's "3 posts in progress"), not from the nav.
const PAGE_NAMES = {
  '/': 'Home', '/posts': 'Posts', '/insights': 'Insights', '/profile': 'Brand profile', '/more': 'More',
  '/create': 'All tools', '/studio': 'Photos & videos', '/results': 'Ad results', '/how': 'How it works',
  '/map': 'Map', '/chart': 'Chart', '/history': 'All drafts', '/apps': 'Connected apps', '/settings': 'Settings', '/library': 'Brand profile', '/inbox': 'Messages', '/customers': 'Customers', '/shop': 'Shop', '/sales': 'Shop sales',
  '/onboard': 'Set up my business', '/welcome': 'Welcome',
};
const PAGE_PARENT = {
  '/history': '/posts', '/create': '/more', '/studio': '/more', '/results': '/insights', '/how': '/more', '/more': '/profile',
  '/map': '/how', '/chart': '/how', '/apps': '/profile', '/settings': '/profile', '/library': '/profile', '/customers': '/inbox', '/shop': '/profile', '/sales': '/insights',
};
const NAV_ROUTES = new Set(['/', '/posts', '/inbox', '/insights', '/profile']);

function addBackButton(view, route, prev, viaNav) {
  if (route === '/welcome') return;
  // The page has its own Back (Results, Set up my business): no second one.
  if (view.querySelector('.back-btn, .own-back')) return;
  // A click in the top bar or sidebar: the sidebar is the way around.
  if (viaNav) return;
  let target = prev && prev !== route && prev !== '/welcome' && PAGE_NAMES[prev] ? prev : '';
  if (NAV_ROUTES.has(route)) {
    // Just created a business (or arrived from Welcome): Home is the start,
    // going back to the finished setup form makes no sense.
    if (viaNav || !target || (route === '/' && (target === '/welcome' || target === '/onboard'))) return;
  } else if (!target) {
    target = route === '/onboard' ? (state.businessChosen ? '/profile' : '/welcome') : PAGE_PARENT[route] || '/';
  }
  view.insertAdjacentHTML('afterbegin', `
    <div class="page-back-row">
      <button type="button" class="page-back" id="page-back">${icon('chevron-left', 16)}<span>Back to ${escapeHtml(PAGE_NAMES[target])}</span></button>
    </div>`);
  document.getElementById('page-back').addEventListener('click', () => {
    if (target === prev && history.length > 1) history.back();
    else { state.trail = []; location.hash = `#${target}`; } // up to the parent: a new trail
  });
}

// The pages walked through since the last top-menu click: going back pops
// one, a top-menu click starts a new trail.
function stepTrail(route, viaNav) {
  const trail = state.trail || [];
  if (viaNav || !trail.length) state.trail = [route];
  else if (trail[trail.length - 2] === route) trail.pop();
  else if (trail[trail.length - 1] !== route) trail.push(route);
  const t = state.trail;
  return t.length > 1 ? t[t.length - 2] : '';
}

async function router() {
  const route = currentRoute();
  const viaNav = Boolean(state.viaNav);
  state.viaNav = false;
  const prev = stepTrail(route, viaNav);
  // No business picked yet in this browser: Welcome first.
  if (!state.businessChosen && route !== '/welcome' && route !== '/onboard') {
    location.hash = '#/welcome';
    return;
  }
  document.body.classList.toggle('no-business', !state.businessChosen);
  document.querySelectorAll('.nav-links a').forEach((a) => {
    a.classList.toggle('active', (NAV_GROUPS[a.getAttribute('data-route')] || []).includes(route));
  });
  moveNavPill();
  const view = document.getElementById('view');
  view.classList.remove('fade');
  // Pages show the business's own name (clientLabel), so the list is
  // loaded before any page draws.
  if (!state.clients) await loadClients().catch(() => []);

  try {
    if (route === '/') {
      await renderHome(view);
    } else if (route === '/welcome') {
      await renderWelcome(view);
    } else if (route === '/posts') {
      await renderPosts(view);
    } else if (route === '/more') {
      renderMore(view);
    } else if (route === '/how') {
      await renderHow(view);
    } else if (route === '/results') {
      await renderResults(view);
    } else if (route === '/insights') {
      await renderInsights(view);
    } else if (route === '/create') {
      await renderCreate(view);
    } else if (route === '/studio') {
      await renderStudio(view);
    } else if (route === '/map') {
      await renderMap(view);
    } else if (route === '/chart') {
      await renderChart(view);
    } else if (route === '/history') {
      await renderHistory(view);
    } else if (route === '/settings') {
      await renderSettingsPage(view);
    } else if (route === '/onboard') {
      renderOnboard(view);
    } else if (route === '/apps') {
      await renderApps(view);
    } else if (route === '/approvals') {
      // The Outbox is gone: sending happens from each message and post.
      location.hash = '#/inbox';
      return;
    } else if (route === '/shop') {
      await renderShop(view);
    } else if (route === '/sales') {
      await renderShopSales(view);
    } else if (route === '/profile' || route === '/library') {
      await renderProfile(view, { focus: route === '/library' ? 'know' : '' });
    } else if (route === '/inbox') {
      await renderInbox(view);
    } else if (route === '/customers') {
      await renderCustomers(view);
    } else {
      location.hash = '#/';
    }
  } catch (err) {
    view.innerHTML = `<div class="empty-state">Couldn't load this page: ${escapeHtml(err.message)}</div>`;
  }
  // A page that sent the owner elsewhere (e.g. Home → Welcome) stops here.
  if (currentRoute() !== route) return;
  addBackButton(view, route, prev, viaNav);
  renderSidebar(route);
  hydrateIcons(view);
  // Replays the page entrance on every route change.
  view.classList.remove('ios-enter');
  void view.offsetWidth;
  view.classList.add('ios-enter');
  moveNavPill();
}

window.addEventListener('hashchange', router);
document.addEventListener('DOMContentLoaded', () => {
  // A page opened from the top menu, the sidebar (or the logo) needs no Back button.
  document.querySelectorAll('.topnav, .sidebar').forEach((bar) => bar.addEventListener('click', (e) => {
    if (!e.target.closest('a[href^="#/"]')) return;
    state.viaNav = true;
    // Clicking the page already open changes nothing: forget it again.
    setTimeout(() => { state.viaNav = false; }, 800);
  }));
  router();
  renderBusinessSelect();
  refreshApprovalsCount();
  // New emails come in by themselves: Gmail is checked every 15 minutes
  // while the dashboard is open, for the business picked (only if Gmail is
  // switched on for it; the server asks Gmail at most once a minute).
  setInterval(async () => {
    if (!state.businessChosen || document.hidden) return;
    try {
      const out = await postDashboard('/inbox/check-gmail', { clientName: state.activeClient });
      if (out.added) {
        showToast(`${out.added} new email${out.added === 1 ? '' : 's'} in Messages.`, 'success');
        refreshApprovalsCount();
        if (currentRoute() === '/inbox') router();
      }
    } catch (err) { /* Gmail off for this business, or not reachable: try next time */ }
  }, 15 * 60 * 1000);
  document.getElementById('panel-close').addEventListener('click', closeSkillPanel);
  document.getElementById('panel-back').addEventListener('click', () => { panelGoBack().catch(() => {}); });
  // Puts the example brief in the box as a starting point. The example's
  // facts are made up, so the owner is reminded to change them.
  document.getElementById('panel-example-use').addEventListener('click', () => {
    const brief = document.getElementById('panel-brief');
    brief.value = document.getElementById('panel-example-text').textContent;
    brief.focus();
    showToast('Example added. Change the details to your own before you run it.', 'success');
  });
  document.getElementById('reference-toggle').addEventListener('click', () => {
    const picker = document.getElementById('reference-picker');
    picker.hidden = !picker.hidden;
    document.getElementById('reference-toggle').textContent = picker.hidden
      ? '+ Reference a prior draft'
      : '− Hide reference picker';
  });
  document.getElementById('skill-overlay-backdrop').addEventListener('click', closeSkillPanel);
  document.getElementById('ref-show-other').addEventListener('change', renderReferenceList);
  document.getElementById('ref-list').addEventListener('change', (e) => {
    if (e.target.name === 'ref-pick') document.getElementById('panel-reference').value = e.target.value;
  });
  document.getElementById('ref-list').addEventListener('click', (e) => {
    const toggle = e.target.closest('.ref-toggle');
    if (toggle) openReferenceModal(toggle.closest('.ref-item').dataset.file);
  });
  document.getElementById('ref-modal-close').addEventListener('click', closeReferenceModal);
  document.getElementById('ref-modal-backdrop').addEventListener('click', closeReferenceModal);
  document.getElementById('ref-modal-use').addEventListener('click', () => {
    document.getElementById('panel-reference').value = document.getElementById('ref-modal').dataset.file || '';
    renderReferenceList();
    closeReferenceModal();
    showToast('This draft will be used as the reference.', 'success');
  });

  const globalSearch = document.getElementById('global-search');
  const resultsEl = document.getElementById('search-results');
  globalSearch.addEventListener('input', (e) => {
    state.globalSearch = e.target.value;
    applyGlobalSearch();
    renderSearchResults();
  });
  globalSearch.addEventListener('focus', renderSearchResults);
  globalSearch.addEventListener('blur', () => setTimeout(hideSearchResults, 150));
  globalSearch.addEventListener('keydown', (e) => {
    const items = [...resultsEl.querySelectorAll('.search-result')];
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (!items.length) return;
      e.preventDefault();
      const step = e.key === 'ArrowDown' ? 1 : -1;
      state.searchIndex = (state.searchIndex + step + items.length) % items.length;
      items.forEach((el, i) => el.setAttribute('aria-selected', String(i === state.searchIndex)));
      items[state.searchIndex].scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter') {
      if (items.length) {
        e.preventDefault();
        pickSearchResult(items[Math.max(0, state.searchIndex)]);
      }
    } else if (e.key === 'Escape') {
      hideSearchResults();
    }
  });
  // mousedown, so the pick happens before the input loses focus.
  resultsEl.addEventListener('mousedown', (e) => {
    const item = e.target.closest('.search-result');
    if (!item) return;
    e.preventDefault();
    pickSearchResult(item);
  });
});

/* ---------- Dashboard: picker + detail, real data only ---------- */

function dayBuckets(history, days) {
  const buckets = [];
  const now = new Date();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const key = d.toDateString();
    const count = history.filter((h) => new Date(h.timestamp).toDateString() === key).length;
    buckets.push(count);
  }
  return buckets;
}

function filterByDays(history, days) {
  const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
  return history.filter((h) => h.timestamp >= cutoff);
}

function rankedBars(entries, max) {
  const top = entries.slice(0, max);
  const maxVal = Math.max(...top.map(([, v]) => v), 1);
  return top.map(([label, val]) => `
    <div class="rank-row">
      <div class="rank-label">${escapeHtml(label)}</div>
      <div class="rank-track"><div class="rank-fill" style="width:${Math.max(4, (val / maxVal) * 100)}%"></div></div>
      <div class="rank-value">${val}</div>
    </div>
  `).join('') || '<div class="empty-state">No runs yet.</div>';
}

const DASHBOARD_RANGES = [7, 14, 30, 90];

const DASHBOARD_DEFS = [
  {
    key: 'pipeline', icon: 'shield', title: 'Publishing Pipeline', subtitle: 'Drafts you chose to use, and what was sent from the Outbox',
    compute(h, skillMap, days) {
      const count = (stage) => h.filter((x) => x.stage === stage).length;
      // "Marked ready" counts every draft the owner finished, including ones
      // later sent; "Sent" counts only sends the owner approved in the Outbox.
      const markedReady = h.filter((x) => x.status === 'ready').length;
      return {
        stats: [['Used', markedReady], ['Sent from Outbox', count('sent')], ['Still drafts', count('draft')], ['Waiting for your OK', count('waiting')]],
        body: `<div class="ac-title">Runs, last ${days} days</div><div class="ac-chart">${dcAreaChart(dayBuckets(h, days))}</div>
          <p class="ac-note">Total drafted: ${h.length}. Posts you copy and post yourself count as ready, not sent: only the Outbox knows what was sent.</p>`,
      };
    },
  },
  {
    key: 'usage', icon: 'chart', title: 'Skill Usage', subtitle: 'Which skills actually get run',
    compute(h) {
      const runCounts = {};
      h.forEach((x) => { runCounts[x.skillName] = (runCounts[x.skillName] || 0) + 1; });
      const topSkills = Object.entries(runCounts).map(([k, v]) => [toLabel(k), v]).sort((a, b) => b[1] - a[1]);
      return {
        stats: [['Total runs', h.length], ['Distinct skills used', Object.keys(runCounts).length], ['Top skill runs', topSkills[0] ? topSkills[0][1] : 0]],
        body: `<div class="ac-title">Top skills</div>${rankedBars(topSkills, 5)}`,
      };
    },
  },
  {
    key: 'maturity', icon: 'infinity', title: 'Maturity Rollout', subtitle: 'Runs by human-AI maturity tier',
    compute(h, skillMap) {
      const tierCounts = { 'human-led': 0, 'human-assisted': 0, 'fully-autonomous': 0 };
      const stageCounts = {};
      h.forEach((x) => {
        const meta = skillMap[x.skillName];
        if (meta && tierCounts[meta.tier] !== undefined) tierCounts[meta.tier] += 1;
        if (meta) stageCounts[meta.stage] = (stageCounts[meta.stage] || 0) + 1;
      });
      const tierBars = TIER_ORDER.map((t) => [TIER_META[t].label, tierCounts[t]]);
      const stageBars = Object.keys(DOMAIN_META)
        .sort((a, b) => DOMAIN_META[a].order - DOMAIN_META[b].order)
        .map((stage) => [DOMAIN_META[stage].label, stageCounts[stage] || 0]);
      return {
        stats: [['Fully autonomous', tierCounts['fully-autonomous']], ['Human-assisted', tierCounts['human-assisted']], ['Human-led', tierCounts['human-led']]],
        body: `<div class="ac-title">Runs by tier</div>${rankedBars(tierBars, 3)}<div class="ac-title" style="margin-top:14px">Runs by pipeline stage</div>${rankedBars(stageBars, 4)}`,
      };
    },
  },
];

async function renderHome(view) {
  view.innerHTML = `<div class="empty-state">Loading dashboard...</div>`;
  const [, bizType] = await Promise.all([
    // The heading uses the business's own name, not its folder name.
    state.clients ? null : loadClients().catch(() => []),
    loadBusinessType(),
  ]);
  const company = bizType.type === 'company';
  const business = clientLabel(state.activeClient);

  view.innerHTML = `
    <div class="home-head">
      <div>
        <div class="ds-eyebrow">Home</div>
        <h1 class="home-title">${escapeHtml(business)}</h1>
      </div>
    </div>
    <section class="needs-you" id="home-needs" aria-labelledby="needs-you-title" aria-busy="true"></section>
    <section class="post-start" aria-labelledby="post-start-title">
      <h2 id="post-start-title" class="post-start-title">${company ? 'What do you want to publish?' : 'What do you want to post?'}</h2>
      <p class="post-start-intro">Pick one and answer a few questions to get a draft.</p>
      <div class="post-start-grid" role="list">
        ${postStartsFor(bizType.type).map((s) => `
          <button type="button" class="post-start-card" role="listitem" data-start="${escapeHtml(s.id)}" aria-expanded="false" aria-controls="post-start-form">
            <span class="post-start-icon">${icon(s.icon, 20)}</span>
            <span class="post-start-name">${escapeHtml(s.title)}</span>
            <span class="post-start-hint">${escapeHtml(s.hint)}</span>
          </button>`).join('')}
      </div>
      <div class="post-start-form" id="post-start-form" hidden></div>
    </section>
    <p class="create-foot">Planning the whole week? Go to <a href="#/posts">Posts</a>. Need something else, like an ad or a partner pitch? <a href="#/create">All tools</a> lists every one.</p>
  `;
  wirePostStart(view);
  // ?start=<card>&what=<text>: opened from Insights' What to do next. The
  // form opens with its first answer filled in; the owner edits and sends.
  const params = new URLSearchParams(location.hash.split('?')[1] || '');
  if (params.get('start')) {
    const pickCard = (id) => view.querySelector(`.post-start-card[data-start="${CSS.escape(id)}"]`);
    const card = pickCard(params.get('start')) || pickCard(company ? 'company-news' : 'news');
    history.replaceState(null, '', '#/');
    if (card) {
      card.click();
      const what = view.querySelector('#ps-what');
      if (what && params.get('what')) what.value = params.get('what');
      card.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }
  renderHomeNeeds(document.getElementById('home-needs'));
}

/* ---------- Needs you (needs.js) ---------- */

// The things only the owner can do, most urgent first, each with the one
// button that does it: approve in the Outbox, check an AI photo right here,
// finish a Canva design, renew a Meta token.
const NEEDS_ICON = { inbox: 'message', outbox: 'send', failed: 'shield', paused: 'bolt', check: 'image', canva: 'layers', token: 'shield', post: 'send', week: 'layers' };

async function renderHomeNeeds(el) {
  const client = state.activeClient;
  let data;
  try { data = await fetchJson(`/needs?${mediaQ()}`); } catch (err) { el.hidden = true; return; }
  if (client !== state.activeClient || !document.body.contains(el)) return;
  el.removeAttribute('aria-busy');
  if (!data.total) {
    el.innerHTML = `<h2 class="needs-you-title" id="needs-you-title">Needs you</h2><p class="ny-clear">${icon('check', 18)} Nothing needs you right now.</p>`;
    return;
  }
  el.innerHTML = `
    <h2 class="needs-you-title" id="needs-you-title">Needs you <span class="ny-count">${data.total}</span></h2>
    <ul class="ny-list">
      ${data.items.map((n, i) => `
        <li class="ny-item${n.urgent ? ' is-urgent' : ''}">
          ${n.thumb ? `<img class="ny-thumb" src="${escapeHtml(`${n.thumb}?${mediaQ()}`)}" alt="">` : `<span class="make-icon" aria-hidden="true">${icon(NEEDS_ICON[n.kind] || 'sparkle', 18)}</span>`}
          <div class="ny-body">
            <p class="ny-title">${n.urgent ? '<span class="ny-flag">Now</span> ' : ''}${escapeHtml(n.title)}</p>
            <p class="ny-detail">${escapeHtml(n.detail)}</p>
          </div>
          ${n.go.type === 'link' ? `<a class="secondary-btn ny-go" href="${escapeHtml(n.go.href)}">${escapeHtml(n.go.label)}</a>` : ''}
          ${n.go.type === 'open' ? `<a class="secondary-btn ny-go" href="${escapeHtml(n.go.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(n.go.label)}</a>` : ''}
          ${n.go.type === 'check' ? `<button type="button" class="run-btn ny-go" data-ny="${i}">${escapeHtml(n.go.label)}</button>` : ''}
        </li>`).join('')}
    </ul>
    ${data.total > data.items.length ? `<p class="ny-more">And ${data.total - data.items.length} more. The most urgent are shown first.</p>` : ''}`;
  el.querySelectorAll('[data-ny]').forEach((b) => b.addEventListener('click', async () => {
    const n = data.items[Number(b.dataset.ny)];
    try {
      const { items } = await fetchJson(`/media?${mediaQ()}`);
      const item = items.find((m) => m.id === n.go.id);
      if (!item) { showToast('That photo is no longer there.', 'error'); renderHomeNeeds(el); return; }
      openMediaCompare(item, items, () => renderHomeNeeds(el));
    } catch (err) { showToast('Could not open the photo. Try again.', 'error'); }
  }));
}

/* ---------- New post from Home: a goal, a few questions, a draft ---------- */

// The four ways to start a post. Each asks only what that kind of post needs,
// and turns the answers into the brief. The post is added to this week's
// posts (Posts page), then its tool opens with the brief and runs.
const PLATFORMS_POST = ['Instagram', 'Facebook', 'TikTok', 'WhatsApp', 'LinkedIn'];
// "An Instagram post", "A Facebook post".
const aOrAn = (word) => (/^[aeiou]/i.test(String(word || '')) ? 'An' : 'A');
const PLATFORMS_VIDEO = ['Instagram Reels', 'TikTok', 'Facebook Reels', 'YouTube Shorts'];
const POST_STARTS = [
  {
    id: 'offer', icon: 'target', title: 'Promote an offer or product', hint: 'A new set, a sale, a festive special.',
    platforms: PLATFORMS_POST,
    fields: [
      { id: 'what', label: 'What are you promoting?', required: true, placeholder: 'e.g. Festive layer cake set, 1.2 kg' },
      { id: 'deal', label: 'Price or deal (only if you want it in the post)', placeholder: 'e.g. RM 89, or 10% off pre-orders' },
      { id: 'when', label: 'Dates', placeholder: 'e.g. pre-order until 20 March' },
      { id: 'extra', label: 'Anything else customers should know?', multiline: true, placeholder: 'e.g. order by WhatsApp, pick up in Shah Alam' },
    ],
    skill: (v) => (v.platform === 'WhatsApp' ? 'newsletter-and-broadcast' : 'caption-writing'),
    brief: (v) => [
      v.platform === 'WhatsApp' ? `A WhatsApp broadcast to customers promoting: ${v.what}.` : `${aOrAn(v.platform)} ${v.platform} post promoting: ${v.what}.`,
      v.deal && `Price or deal: ${v.deal}.`,
      v.when && `Dates: ${v.when}.`,
      v.extra && `Also: ${v.extra}`,
    ],
  },
  {
    id: 'news', icon: 'message', title: 'Share some news', hint: 'New hours, a closure, a new item, an event.',
    platforms: PLATFORMS_POST,
    fields: [
      { id: 'what', label: 'What is the news?', required: true, placeholder: 'e.g. We open at 8 am on weekends from 1 Dec' },
      { id: 'when', label: 'When does it start or happen?', placeholder: 'e.g. from Saturday 1 December' },
      { id: 'extra', label: 'Anything else customers should know?', multiline: true, placeholder: 'e.g. kitchen closes at 9 pm' },
    ],
    skill: (v) => (v.platform === 'WhatsApp' ? 'newsletter-and-broadcast' : 'caption-writing'),
    brief: (v) => [
      v.platform === 'WhatsApp' ? `A WhatsApp broadcast to tell customers some news: ${v.what}.` : `${aOrAn(v.platform)} ${v.platform} post to tell customers some news: ${v.what}.`,
      v.when && `When: ${v.when}.`,
      v.extra && `Also: ${v.extra}`,
    ],
  },
  {
    id: 'video', icon: 'video', title: 'Make a short video', hint: 'A short video you film on your phone.',
    platforms: PLATFORMS_VIDEO,
    fields: [
      { id: 'what', label: 'What is the video about?', required: true, placeholder: 'e.g. how we make our coconut jam from scratch' },
      { id: 'length', label: 'How long?', options: ['15 seconds', '30 seconds', '60 seconds'] },
      { id: 'extra', label: 'Anything you want said or shown?', multiline: true, placeholder: 'e.g. end on the finished jar, mention we open at 8 am' },
    ],
    skill: () => 'script-writing',
    brief: (v) => [
      `A ${v.length || '30 seconds'} ${v.platform} video script about: ${v.what}.`,
      v.extra && `Also: ${v.extra}`,
    ],
  },
  {
    id: 'plan', icon: 'layers', title: 'Plan my week', hint: 'A short list of posts that fits the time you have.',
    link: '#/posts?plan=1', for: ['shop', 'company'],
  },
  {
    id: 'answer', icon: 'send', title: 'Answer a customer', hint: 'Paste a message; get a reply and who should handle it.',
    link: '#/inbox', for: ['shop'],
  },
  {
    id: 'enquiry', icon: 'send', title: 'Handle an enquiry', hint: 'A buyer, supplier, investor or reporter wrote in.',
    link: '#/inbox', for: ['company'],
  },
];

// A company selling to other businesses (set at set up) gets its own starts.
const PLATFORMS_COMPANY = ['LinkedIn', 'Email newsletter', 'Facebook', 'Company website'];
const AUDIENCES_COMPANY = ['Customers and buyers', 'Suppliers and partners', 'Investors and shareholders', 'Everyone'];
const companySkill = (v) => ({ 'Email newsletter': 'newsletter-and-broadcast', 'Company website': 'landing-page-copy' }[v.platform] || 'caption-writing');
const companyPiece = (v) => ({
  'Email newsletter': 'An email newsletter', 'Company website': 'A page for the company website',
}[v.platform] || `${aOrAn(v.platform)} ${v.platform} post`);
POST_STARTS.splice(0, 0,
  {
    id: 'company-news', icon: 'message', title: 'Share company news', hint: 'A new contract, a new site, an appointment, an event.', for: ['company'],
    platforms: PLATFORMS_COMPANY,
    fields: [
      { id: 'what', label: 'What is the news?', required: true, placeholder: 'e.g. Our new biomass plant in Sabah starts running in January' },
      { id: 'audience', label: 'Who is it mainly for?', options: AUDIENCES_COMPANY, selected: 3 },
      { id: 'when', label: 'When does it start or happen?', placeholder: 'e.g. from 5 January 2027' },
      { id: 'extra', label: 'Anything else readers should know?', multiline: true, placeholder: 'e.g. who to contact for supply enquiries' },
    ],
    skill: companySkill,
    brief: (v) => [
      `${companyPiece(v)} sharing company news, mainly for ${String(v.audience || 'everyone').toLowerCase()}: ${v.what}.`,
      v.when && `When: ${v.when}.`,
      v.extra && `Also: ${v.extra}`,
    ],
  },
  {
    id: 'report', icon: 'chart', title: 'Publish a report', hint: 'An annual, sustainability or quarterly report is out.', for: ['company'],
    platforms: PLATFORMS_COMPANY,
    fields: [
      { id: 'what', label: 'Which report?', required: true, placeholder: 'e.g. Sustainability Report 2025' },
      { id: 'link', label: 'Where can people read it?', placeholder: 'https://' },
      { id: 'points', label: 'Two or three points to mention, copied from the report', multiline: true, placeholder: 'Only what the report itself says' },
      { id: 'audience', label: 'Who is it mainly for?', options: AUDIENCES_COMPANY, selected: 2 },
    ],
    skill: companySkill,
    brief: (v) => [
      `${companyPiece(v)} announcing that our ${v.what} is out, mainly for ${String(v.audience || 'everyone').toLowerCase()}.`,
      v.link && `Where to read it: ${v.link}.`,
      v.points ? `Mention only these points from the report, word for word where they are figures: ${v.points}` : 'Do not quote any figures from the report.',
    ],
  },
  {
    id: 'partners', icon: 'users', title: 'Supplier or partner information', hint: 'How to become a supplier, what you ask of partners.', for: ['company'],
    platforms: PLATFORMS_COMPANY,
    fields: [
      { id: 'what', label: 'What should suppliers or partners know?', required: true, placeholder: 'e.g. how to register as a fresh fruit bunch supplier' },
      { id: 'needs', label: 'What do you ask from them?', multiline: true, placeholder: 'e.g. MSPO certificate, plot location for traceability' },
      { id: 'contact', label: 'Who should they contact?', placeholder: 'Leave blank to use your brand profile' },
    ],
    skill: companySkill,
    brief: (v) => [
      `${companyPiece(v)} for suppliers and partners: ${v.what}.`,
      v.needs && `What we ask from them: ${v.needs}.`,
      v.contact && `Contact: ${v.contact}.`,
    ],
  },
);
POST_STARTS.forEach((s) => { if (!s.for) s.for = ['shop']; });

// The starts shown on Home for this business type ('shop' or 'company').
function postStartsFor(type) {
  const list = POST_STARTS.filter((s) => s.for.includes(type === 'company' ? 'company' : 'shop'));
  // Planning the week lives on the Posts page, not on Home.
  return list.filter((s) => s.id !== 'plan');
}

async function loadBusinessType(client = state.activeClient) {
  try { return await fetchJson(`/business-type?client=${encodeURIComponent(client)}`); } catch (err) { return { type: 'shop', listed: false }; }
}

function postStartFormHtml(s) {
  const field = (f) => {
    const id = `ps-${f.id}`;
    const label = `${escapeHtml(f.label)}${f.required ? ' <span class="onboard-required">*</span>' : ''}`;
    if (f.options) return `<label class="brief-label" for="${id}">${label}<select id="${id}">${f.options.map((o, i) => `<option value="${escapeHtml(o)}"${i === (f.selected ?? 1) ? ' selected' : ''}>${escapeHtml(o)}</option>`).join('')}</select></label>`;
    if (f.multiline) return `<label class="brief-label" for="${id}">${label}<textarea id="${id}" rows="2" placeholder="${escapeHtml(f.placeholder || '')}"></textarea></label>`;
    return `<label class="brief-label" for="${id}">${label}<input type="text" id="${id}" autocomplete="off" placeholder="${escapeHtml(f.placeholder || '')}"${f.required ? ' required' : ''}></label>`;
  };
  return `
    <form class="post-start-fields" id="post-start-fields" novalidate>
      <h3>${escapeHtml(s.title)}</h3>
      <div class="panel-files ps-files panel-files-top">
        <button type="button" class="reference-toggle" id="ps-file-add">+ Add file</button>
        <input type="file" id="ps-file-input" multiple hidden accept=".jpg,.jpeg,.png,.webp,.gif,.pdf,.docx,.xlsx,.csv,.txt,.md,.mp4,.mov,.webm,.m4v">
        <ul class="file-chips" id="ps-file-list" aria-live="polite" hidden></ul>
        <p class="file-hint">${s.for && s.for[0] === 'company' ? 'Optional: show it with the report or press release (PDF, Word), a spreadsheet, a photo or a short video.' : 'Optional: show it with a product photo, a short video, a screenshot, or your menu or price list (PDF, Word, Excel).'}</p>
      </div>
      <label class="brief-label" for="ps-platform">${s.for && s.for[0] === 'company' ? 'Where will it go?' : 'Where will you post it?'} <span class="onboard-required">*</span>
        <select id="ps-platform">${s.platforms.map((p) => `<option value="${escapeHtml(p)}">${escapeHtml(p)}</option>`).join('')}</select>
      </label>
      ${s.fields.map(field).join('')}
      <p class="post-start-note">Drafts use only what you type here, your brand profile and your shop. Anything else they need is left blank for you to fill in.</p>
      <div class="post-start-actions">
        <button type="submit" class="run-btn" id="ps-go">Write my draft</button>
        <button type="button" class="link-btn" id="ps-cancel">Cancel</button>
      </div>
    </form>`;
}

function wirePostStart(view) {
  const formBox = view.querySelector('#post-start-form');
  const cards = view.querySelectorAll('.post-start-card');
  const close = () => {
    formBox.hidden = true;
    formBox.innerHTML = '';
    cards.forEach((c) => { c.classList.remove('active'); c.setAttribute('aria-expanded', 'false'); });
  };
  cards.forEach((card) => card.addEventListener('click', () => {
    const s = POST_STARTS.find((x) => x.id === card.dataset.start);
    if (!s) return;
    if (s.link) { location.hash = s.link; return; }
    cards.forEach((c) => { c.classList.toggle('active', c === card); c.setAttribute('aria-expanded', String(c === card)); });
    formBox.innerHTML = postStartFormHtml(s);
    formBox.hidden = false;
    formBox.querySelector('#ps-platform').focus();
    formBox.querySelector('#ps-cancel').addEventListener('click', () => { close(); card.focus(); });
    // Files picked here upload straight away (files.js) and go with the request.
    const picked = [];
    const listEl = formBox.querySelector('#ps-file-list');
    const paintFiles = () => {
      listEl.innerHTML = picked.map((f, i) => `
        <li class="file-chip${f.uploading ? ' is-uploading' : ''}">
          <span class="file-chip-name">${escapeHtml(f.name)}</span>
          <span class="file-chip-meta">${f.uploading ? 'Adding…' : escapeHtml([f.label, f.note].filter(Boolean).join(' · '))}</span>
          ${f.uploading ? '' : `<button type="button" class="file-chip-remove" data-i="${i}" aria-label="Remove ${escapeHtml(f.name)}">×</button>`}
        </li>`).join('');
      listEl.hidden = !picked.length;
      formBox.querySelector('#ps-file-add').textContent = picked.length ? '+ Add another file' : '+ Add file';
      listEl.querySelectorAll('.file-chip-remove').forEach((b) => b.addEventListener('click', () => {
        const [f] = picked.splice(Number(b.dataset.i), 1);
        paintFiles();
        if (f && f.id) postDashboard(`/files/${encodeURIComponent(f.id)}/delete`, { clientName: state.activeClient }).catch(() => {});
      }));
    };
    const fileInput = formBox.querySelector('#ps-file-input');
    formBox.querySelector('#ps-file-add').addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', async () => {
      for (const file of Array.from(fileInput.files || [])) {
        if (picked.length >= PANEL_FILE_LIMIT) { showToast(`Up to ${PANEL_FILE_LIMIT} files per request.`, 'error'); break; }
        const entry = { name: file.name, uploading: true };
        picked.push(entry);
        paintFiles();
        try {
          // eslint-disable-next-line no-await-in-loop
          const out = await postDashboard('/files/upload', { clientName: state.activeClient, name: file.name, data: await readFileBase64(file) });
          Object.assign(entry, out.file, { uploading: false });
        } catch (err) {
          picked.splice(picked.indexOf(entry), 1);
          showToast(err.message || `${file.name} could not be added.`, 'error');
        }
        paintFiles();
      }
      fileInput.value = '';
    });
    formBox.querySelector('#post-start-fields').addEventListener('submit', async (e) => {
      e.preventDefault();
      const v = { platform: formBox.querySelector('#ps-platform').value };
      s.fields.forEach((f) => { v[f.id] = formBox.querySelector(`#ps-${f.id}`).value.trim(); });
      if (!v.what) {
        fieldError(formBox.querySelector('#ps-what'), 'Fill this in first.');
        return;
      }
      if (picked.some((f) => f.uploading)) {
        showToast('Wait a moment: a file is still being added.', 'error');
        return;
      }
      const client = state.activeClient;
      const skill = s.skill(v);
      const brief = s.brief(v).filter(Boolean).join(' ');
      const go = formBox.querySelector('#ps-go');
      go.disabled = true;
      try {
        // The post goes on this week's Posts page first, so its draft, picture
        // and schedule are kept together from the start.
        const out = await planFetch('/plan/tasks', 'POST', { clientName: client, skill, topic: v.what, platform: v.platform, campaign: '', brief });
        const tasks = (out.plan && out.plan.tasks) || [];
        const task = tasks[tasks.length - 1];
        if (!task) throw new Error('Could not start this post.');
        // The post card writes the words (with the files picked here).
        state.pendingWrite = { client, taskId: task.id, files: picked.filter((f) => f.id).map((f) => f.id) };
        close();
        location.hash = `#/posts?write=${encodeURIComponent(task.id)}`;
      } catch (err) {
        showToast(err.message || 'Could not start this post.', 'error');
      } finally {
        go.disabled = false;
      }
    });
  }));
}

/* ---------- Language picker (Settings and the Welcome screen) ---------- */
function langPickerHtml() {
  const langs = window.I18N ? window.I18N.langs : { en: 'English' };
  return `<select id="lang-select" aria-label="Language / Bahasa / 语言" data-no-i18n>${Object.entries(langs).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select>`;
}
function wireLangPicker() {
  const sel = document.getElementById('lang-select');
  if (!sel || !window.I18N) return;
  sel.value = window.I18N.lang();
  sel.addEventListener('change', () => window.I18N.setLang(sel.value));
}

/* ---------- Welcome (no business picked yet in this browser) ---------- */

async function renderWelcome(view) {
  let clients = [];
  try { clients = await loadClients(); } catch (e) { clients = []; }
  // Every business already set up on this computer, plus Pixel & Co.
  const own = [];
  const demoInfo = {
    'tsh-resources-berhad': 'Palm products, timber flooring and bio-energy',
    'idex-professional': 'Haircare and beauty supplies, Ipoh',
    '': 'A small marketing agency',
  };
  const demos = [...clients, { name: '', label: 'Pixel & Co.' }];
  view.innerHTML = `
    <section class="welcome">
      <div class="welcome-head">
        <label class="welcome-lang" data-no-i18n>Language / Bahasa / 语言 ${langPickerHtml()}</label>
        <h1>Your marketing assistant</h1>
        <p>It writes your posts, captions and customer messages in your business's own voice. You check every draft. Nothing is posted or sent until you say yes.</p>
      </div>
      <ol class="welcome-steps">
        <li><strong>Tell it about your business</strong><span>What you sell, who buys, how you like to sound. About 5 minutes.</span></li>
        <li><strong>Make a post</strong><span>Pick what you want to post, answer a few questions, get a draft.</span></li>
        <li><strong>Check, then post</strong><span>Edit it, add a photo, pick a time. It only goes out when you approve it.</span></li>
      </ol>
      <div class="welcome-actions">
        <a href="#/onboard" class="run-btn welcome-primary">Set up my business</a>
        ${own.length ? `<div class="welcome-own"><span>Or open your business:</span>${own.map((c) => `<button type="button" class="secondary-btn" data-open-business="${escapeHtml(c.name)}">${escapeHtml(c.label)}</button>`).join('')}</div>` : ''}
      </div>
      <div class="welcome-demos">
        <h2>Or open a business</h2>
        <p>Pick one to carry on where it left off.</p>
        <div class="welcome-demo-grid">
          ${demos.map((d) => `
            <button type="button" class="welcome-demo" data-open-business="${escapeHtml(d.name)}">
              <span class="welcome-demo-name">${escapeHtml(d.label)}</span>
              <span class="welcome-demo-info">${escapeHtml(demoInfo[d.name] || '')}</span>
            </button>`).join('')}
        </div>
      </div>
    </section>`;
  wireLangPicker();
  view.querySelectorAll('[data-open-business]').forEach((btn) => btn.addEventListener('click', async () => {
    setActiveClient(btn.dataset.openBusiness);
    state.scheduleStatus = null;
    await renderBusinessSelect();
    refreshApprovalsCount();
    location.hash = '#/';
  }));
}

/* ---------- Posts: this week's posts, each Words → Picture → When → Check ---------- */

async function renderPosts(view) {
  const params = new URLSearchParams(location.hash.split('?')[1] || '');
  const wantsPlan = params.get('plan') === '1';
  // ?open=<post>: bring that post into view (search, Needs you).
  // ?write=<post>: just started on Home, so write its words now.
  if (params.get('open')) state.focusPostId = params.get('open');
  const writeId = params.get('write') || '';
  if (writeId) state.focusPostId = writeId;
  view.innerHTML = `
    <div class="home-head">
      <div>
        <div class="ds-eyebrow">Posts</div>
        <h1 class="home-title">${escapeHtml(clientLabel(state.activeClient))}'s posts</h1>
      </div>
      <a href="#/" class="run-btn home-create">New post</a>
    </div>
    <div id="posts-week"><div class="empty-state">Loading...</div></div>
    <div id="posts-advice"></div>`;
  const el = document.getElementById('posts-week');
  await renderHomeWeek(el);
  renderPostsAdvice(document.getElementById('posts-advice'));
  if (writeId) {
    history.replaceState(null, '', '#/posts');
    const pending = state.pendingWrite && state.pendingWrite.taskId === writeId && state.pendingWrite.client === state.activeClient ? state.pendingWrite : null;
    state.pendingWrite = null;
    const data = await fetchJson(`/plan?client=${encodeURIComponent(state.activeClient)}`).catch(() => null);
    const t = data && data.plan && data.plan.tasks.find((x) => x.id === writeId);
    if (t && !t.post.words.draft) writePostWords(t, state.activeClient, () => renderHomeWeek(el), pending ? pending.files : []);
  }
  if (wantsPlan) {
    const form = el.querySelector('#week-form');
    if (form) {
      form.hidden = false;
      const hours = form.querySelector('#week-hours');
      if (hours) hours.focus();
    }
  }
}

/* ---------- More: everything that isn't the daily path ---------- */

function renderMore(view) {
  const items = [
    ['#/create', 'layers', 'All tools', 'Every one of the 24 tools, grouped by what you want to do: ads, newsletters, partner pitches and more.'],
    ['#/studio', 'video', 'Photos & videos', 'Your product photos and everything made from them. To make a picture for a post, use its Picture step on Posts.'],
    ['#/history', 'file', 'All drafts', 'Everything the assistant has written for this business, in or out of a post.'],
    ['#/how', 'infinity', 'How it works', 'How the tools fit together: the four stages and how much of each job the AI does.'],
  ];
  view.innerHTML = `
    ${businessTabs('/more')}
    <div class="hero hero-wide">
      <h1>More</h1>
      <p>Everything beyond the day-to-day posting. Ad results are on the Insights page.</p>
    </div>
    <div class="more-grid">
      ${items.map(([href, ic, title, text]) => `
        <a class="more-card" href="${href}">
          <span class="post-start-icon">${icon(ic, 20)}</span>
          <span class="more-title">${escapeHtml(title)}</span>
          <span class="more-text">${escapeHtml(text)}</span>
        </a>`).join('')}
    </div>`;
}

/* ---------- How it works: the pipeline and tiers, for the curious and for assessment ---------- */

async function renderHow(view) {
  view.innerHTML = `<div class="empty-state">Loading...</div>`;
  const [skills, history] = await Promise.all([loadSkills(), loadHistory().catch(() => [])]);
  view.innerHTML = `
    ${createTabs('/how')}
    <div class="hero hero-wide">
      <h1>How it works</h1>
      <p>The assistant is made of ${skills.length} tools (called skills), grouped into four stages that run in order. Each tool also says how much of the job the AI does. Whatever the tool, every result is a draft for you to check.</p>
    </div>
    ${startGuideHtml(history, skills)}
    <section class="how-tiers">
      <h2>How much of the work the AI does</h2>
      <div class="how-tier-grid">
        ${TIER_ORDER.map((t) => `
          <div class="how-tier">
            <span class="tier-badge tier-${escapeHtml(t)}">${escapeHtml(TIER_META[t].label)}</span>
            <p>${escapeHtml(TIER_META[t].desc)}</p>
            <p class="how-tier-count">${skills.filter((s) => s.tier === t).length} tools</p>
          </div>`).join('')}
      </div>
    </section>
    <p class="create-foot">See every tool by stage on the <a href="#/map">Map</a>, or by how much the AI does on the <a href="#/chart">Chart</a>.</p>`;
}


// How the tool is used (runs, skills, maturity tiers) for the business
// picked in the menu: evidence for the project report, shown in Settings.
function renderCommandCenters(analytics, history, skillMap) {
  function statTiles(stats) {
    return stats.map(([label, value]) => `
      <div class="dc-stat">
        <div class="dc-stat-value">${escapeHtml(String(value))}</div>
        <div class="dc-stat-label">${escapeHtml(label)}</div>
      </div>
    `).join('');
  }

  function renderPicker() {
    const preview = filterByDays(history, 30);
    analytics.innerHTML = `
      <div class="dashboards-section">
        <div class="ds-eyebrow">How the tool is used</div>
        <div class="ds-title">Command Centers</div>
        <div class="ds-subtitle">How ${escapeHtml(clientLabel(state.activeClient))} uses this tool: drafts, skills and maturity tiers, from real drafts only. Your ad results are on Home and the Results page.</div>
        <div class="dashboard-picker">
          ${DASHBOARD_DEFS.map((d, i) => {
            const r = d.compute(preview, skillMap, 30);
            return `
              <div class="picker-card" data-index="${i}">
                <div class="picker-icon">${icon(d.icon, 18)}</div>
                <div class="picker-title">${escapeHtml(d.title)}</div>
                <div class="picker-subtitle">${escapeHtml(d.subtitle)}</div>
                <div class="picker-headline"><strong>${escapeHtml(String(r.stats[0][1]))}</strong> ${escapeHtml(r.stats[0][0].toLowerCase())} <span class="picker-window">&middot; last 30 days</span></div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
    analytics.querySelectorAll('.picker-card').forEach((el) => {
      el.addEventListener('click', () => {
        state.dashboardOpen = Number(el.getAttribute('data-index'));
        renderDetail();
      });
    });
  }

  function renderDetail() {
    const def = DASHBOARD_DEFS[state.dashboardOpen];
    const rangeHistory = filterByDays(history, state.dashboardRange);
    const result = def.compute(rangeHistory, skillMap, state.dashboardRange);

    analytics.innerHTML = `
      <div class="dashboards-section dashboard-detail">
        <button type="button" class="back-btn" id="db-back">&larr; All dashboards</button>
        <div class="dd-header">
          <div class="dd-icon">${icon(def.icon, 22)}</div>
          <div>
            <div class="dd-title">${escapeHtml(def.title)}</div>
            <div class="dd-subtitle">${escapeHtml(def.subtitle)}</div>
          </div>
          <div class="dd-range-tabs">
            ${DASHBOARD_RANGES.map((r) => `<button type="button" class="range-tab${r === state.dashboardRange ? ' active' : ''}" data-range="${r}">${r}d</button>`).join('')}
          </div>
        </div>
        <div class="dc-stats dd-stats">${statTiles(result.stats)}</div>
        <div class="dc-body dd-body">${result.body}</div>
      </div>
    `;

    document.getElementById('db-back').addEventListener('click', () => {
      state.dashboardOpen = null;
      renderPicker();
    });
    analytics.querySelectorAll('.range-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.dashboardRange = Number(btn.getAttribute('data-range'));
        renderDetail();
      });
    });
  }

  if (state.dashboardOpen == null) renderPicker();
  else renderDetail();
}



/* ---------- Create: start from a goal, or browse every skill ---------- */

// What owners come to do, each mapped to the skills that do it. A fixed list
// (no model call): predictable, instant, and the same in every session. The
// first skill of each goal is where to start. Brand Voice & Taste is in the
// start guide (step 1) instead, since it's done at setup.
const GOALS = [
  { title: 'Promote an offer or product', hint: 'A new set, a sale, a festive special.', skills: ['caption-writing', 'hook-writing', 'newsletter-and-broadcast', 'ad-creative'] },
  { title: 'Tell customers some news', hint: 'New opening hours, a closure, a new item, an event.', skills: ['newsletter-and-broadcast', 'caption-writing', 'image-generation'] },
  { title: 'Make a short video', hint: 'A short video you film on your phone.', skills: ['script-writing', 'video-production', 'clip-extraction'] },
  { title: 'Plan what to post', hint: 'A month of posts that fits the time you have.', skills: ['content-strategy-and-bets', 'trend-monitoring'] },
  { title: 'See what is working', hint: 'Your numbers, your customers, a competitor.', skills: ['performance-mining', 'audience-analysis', 'competitor-analysis'] },
  { title: 'Plan a photo or design', hint: 'Post images, carousels, video covers.', skills: ['image-generation', 'carousel-production', 'thumbnail-and-cover-design'] },
  { title: 'Get more enquiries', hint: 'A free guide for sign-ups, or a simple order page.', skills: ['lead-magnet-builds', 'landing-page-copy'] },
  { title: 'Answer a message', hint: 'A customer, buyer, supplier or reporter wrote in.', skills: ['reply-and-route'] },
  { title: 'Work with partners', hint: 'Other shops, small influencers (KOLs), malls, organisers.', skills: ['sponsor-relationships', 'deck-production'] },
  { title: 'Check or reuse a finished post', hint: 'A last check, other platforms, when to post.', skills: ['final-publish-approval', 'cross-platform-adaptation', 'publishing'] },
];

// Where to start: the four pipeline stages in order (Foundation → Capture →
// Generate → Orchestrate), each with the one or two skills to use first.
// A step is ticked once this business has a draft from that stage.
const START_STEPS = [
  { stage: 'foundation', title: 'Know how you sound', text: 'Your brand profile. Written when you set up; change it any time in My business.', skills: ['brand-voice-and-taste'] },
  { stage: 'capture', title: 'Plan before you post', text: 'Plan the week or month around your time and the season. Add Performance Mining once you have numbers.', skills: ['content-strategy-and-bets', 'performance-mining'] },
  { stage: 'generate', title: 'Write the posts', text: 'Start with captions and WhatsApp broadcasts. The other writing skills are there when you need them.', skills: ['caption-writing', 'newsletter-and-broadcast'] },
  { stage: 'orchestrate', title: 'Check, then send', text: 'Give a finished post a last check. Anything sent through an app waits in your Outbox for your OK.', skills: ['final-publish-approval'] },
];

function startGuideHtml(history, skills) {
  const stageOf = Object.fromEntries(skills.map((s) => [s.skillName, s.stage]));
  const done = START_STEPS.map((step) => step.stage === 'foundation'
    || history.some((h) => stageOf[h.skillName] === step.stage)
    || (step.stage === 'orchestrate' && history.some((h) => h.stage === 'sent')));
  const next = done.indexOf(false);
  const skillBtn = (name) => `<button type="button" class="guide-skill" data-open-skill="${escapeHtml(name)}">${escapeHtml(toLabel(name))}</button>`;
  return `
    <section class="start-guide" aria-labelledby="start-guide-title">
      <div class="start-guide-head">
        <h2 id="start-guide-title">The four stages</h2>
        <p>The stages run in this order. A stage is ticked once this business has a draft from it.</p>
      </div>
      <ol class="start-steps">
        ${START_STEPS.map((step, i) => `
          <li class="start-step${done[i] ? ' done' : ''}${i === next ? ' next' : ''}">
            <div class="start-step-top">
              <span class="start-num">${done[i] ? '✓' : i + 1}</span>
              <span class="start-stage">${escapeHtml(DOMAIN_META[step.stage].label)}</span>
              ${i === next ? '<span class="start-next">Next</span>' : ''}
            </div>
            <h3>${escapeHtml(step.title)}</h3>
            <p>${escapeHtml(step.text)}</p>
            <div class="start-skills">${step.skills.map(skillBtn).join('')}</div>
          </li>`).join('')}
      </ol>
    </section>`;
}

// Two tab sets: the tools (All tools, Photos & videos) and How it works
// (stages, Map, Chart). The page's own route picks the set.
function createTabs(active) {
  const TOOLS = [['/create', 'All tools'], ['/studio', 'Photos & videos']];
  const HOW = [['/how', 'Stages and tiers'], ['/map', 'Map of all skills'], ['/chart', 'Chart by who does the work']];
  const tabs = HOW.some(([r]) => r === active) ? HOW : TOOLS;
  return `<nav class="sub-tabs" aria-label="Create">${tabs.map(([route, label]) => `<a href="#${route}" class="sub-tab${route === active ? ' active' : ''}">${escapeHtml(label)}</a>`).join('')}</nav>`;
}

async function renderCreate(view) {
  view.innerHTML = `<div class="empty-state">Loading...</div>`;
  const [skills, history] = await Promise.all([loadSkills(), loadHistory().catch(() => [])]);
  const byName = Object.fromEntries(skills.map((s) => [s.skillName, s]));
  const skillRow = (name, first) => {
    const s = byName[name];
    if (!s) return '';
    const tier = TIER_META[s.tier];
    return `
      <button type="button" class="goal-skill" data-open-skill="${escapeHtml(name)}">
        <span class="goal-skill-name">${skillIcon(name, 14)} ${escapeHtml(toLabel(name))}${first ? ' <span class="goal-first">Start here</span>' : ''}</span>
        <span class="goal-skill-desc">${escapeHtml(s.summary || s.description || '')}</span>
        ${tier ? `<span class="goal-skill-tier tier-text-${escapeHtml(s.tier)}">${escapeHtml(tier.label)}</span>` : ''}
      </button>`;
  };
  view.innerHTML = `
    ${createTabs('/create')}
    <div class="hero hero-wide">
      <h1>All tools</h1>
      <p>Every tool for ${escapeHtml(clientLabel(state.activeClient))}, grouped by what you want to do. The first one in each group is the best place to start. Everything it writes is a draft for you to check.</p>
    </div>
    <div class="goal-grid">
      ${GOALS.map((g) => `
        <article class="goal-card">
          <h3>${escapeHtml(g.title)}</h3>
          <p class="goal-hint">${escapeHtml(g.hint)}</p>
          <div class="goal-skills">${g.skills.map((n, i) => skillRow(n, i === 0)).join('')}</div>
        </article>`).join('')}
    </div>
    <p class="create-foot">Looking for something else? Search at the top. <a href="#/how">How it works</a> shows all ${skills.length} tools by stage and by how much of the work the AI does.</p>
  `;
}

// Any element with data-open-skill opens that skill's panel.
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-open-skill]');
  if (!el) return;
  e.preventDefault();
  openSkillPanel(el.getAttribute('data-open-skill'));
});

/* ---------- Map ---------- */

function starsHtml(count) {
  let out = '';
  for (let i = 0; i < count; i++) {
    const left = (Math.sin(i * 12.9898) * 43758.5453) % 1;
    const top = (Math.sin(i * 78.233) * 12543.123) % 1;
    const l = Math.abs(left) * 100;
    const t = Math.abs(top) * 100;
    const op = 0.15 + (Math.abs(left * top) % 0.5);
    out += `<span class="cosmic-star" style="left:${l}%;top:${t}%;opacity:${op.toFixed(2)}"></span>`;
  }
  return out;
}

async function renderMap(view) {
  view.innerHTML = `<div class="empty-state">Loading map...</div>`;
  const [skills, history] = await Promise.all([loadSkills(), loadHistory().catch(() => [])]);
  const stages = Object.keys(DOMAIN_META).sort((a, b) => DOMAIN_META[a].order - DOMAIN_META[b].order);

  // Each branch fans out from the hub at a base compass angle (0deg = east,
  // 90deg = north, measured counter-clockwise), with per-node radius growing
  // so dense stages (e.g. Generate's 14 skills) spread out instead of
  // stacking on the same ring. Angular width scales with node count so a
  // 1-skill stage and a 14-skill stage both stay legible.
  // Fixed angle bands (in the upper hemisphere only, 8deg-172deg) so
  // branches never wrap below the hub or collide with each other. Ordered
  // left-to-right to match pipeline order (Foundation -> Orchestrate).
  // Foundation and Orchestrate sit near the outer edges; Generate (the
  // biggest stage by far) gets both the widest angular band and its own
  // larger base radius / radius step so its 14 skills have real breathing
  // room instead of bunching up near the hub.
  const BRANCH_DIR = {
    foundation: { center: 170, spread: 8, baseRadius: 30, radiusStep: 10 },
    capture: { center: 138, spread: 34, baseRadius: 26, radiusStep: 8 },
    generate: { center: 76, spread: 82, baseRadius: 36, radiusStep: 4.6 },
    orchestrate: { center: 18, spread: 22, baseRadius: 28, radiusStep: 12 },
  };

  const HUB = { x: 50, y: 92 };
  // Generate's first five skills, from the hub outward (% of the canvas):
  // a curve that rounds from the hub up into the rest of the path.
  const GENERATE_TAIL = [
    { x: 64.2, y: 83.5 },
    { x: 70.2, y: 80.4 },
    { x: 74.6, y: 71.9 },
    { x: 75.8, y: 60.3 },
    { x: 74.2, y: 48.7 },
  ];
  // Stage titles that are placed by hand so no skill, line, or the colour
  // legend covers them. Others use the computed spot.
  //   foundation: left of its skill, right-aligned, with a gap
  //   generate:   under the middle of its arc (was under the legend)
  //   orchestrate: above its last skill (a skill used to cover it)
  const LABEL_PLACE = {
    foundation: (pos) => `left:${pos[0].nx.toFixed(1)}%; top:${pos[0].ny.toFixed(1)}%; transform: translate(calc(-100% - 26px), -50%); text-align: right;`,
    generate: () => 'left:44.7%; top:29.4%; transform: translate(-50%, -50%);',
    orchestrate: (pos) => { const p = pos[pos.length - 1]; return `left:${p.nx.toFixed(1)}%; top:${p.ny.toFixed(1)}%; transform: translate(-50%, calc(-100% - 26px));`; },
  };
  // Every node's position is computed once, in the same 0-100 percentage
  // space used to place its HTML element. The SVG connector lines reuse
  // these exact numbers (viewBox="0 0 100 100") instead of measuring
  // getBoundingClientRect() after layout — that measurement approach broke
  // under CSS pan/zoom transforms, since a transformed element's rect
  // reflects its on-screen position, not its logical canvas position.
  const linePaths = [];
  const branches = stages.map((stage) => {
    const stageSkills = skills.filter((s) => s.stage === stage);
    const nodeCount = stageSkills.length || 1;
    const baseAngle = BRANCH_DIR[stage].center;
    const angularSpread = BRANCH_DIR[stage].spread;
    const baseRadius = BRANCH_DIR[stage].baseRadius;
    const radiusStep = BRANCH_DIR[stage].radiusStep;

    const positions = stageSkills.map((s, j) => {
      const t = nodeCount === 1 ? 0 : (j / (nodeCount - 1)) - 0.5;
      const angle = baseAngle + t * angularSpread;
      const radius = baseRadius + j * radiusStep + (j % 2 === 0 ? 0 : radiusStep * 0.4);
      const rad = (angle * Math.PI) / 180;
      const nx = HUB.x + Math.cos(rad) * radius * 0.86;
      const ny = HUB.y - Math.sin(rad) * radius * 0.95;
      return { skill: s, nx: Math.max(4, Math.min(96, nx)), ny: Math.max(6, Math.min(90, ny)) };
    });

    // Generate's first five skills (nearest the hub) bunched up at the end
    // of its path. Place them instead on a smooth curve from the sixth skill
    // down toward the hub, about as far apart as the skills next to them,
    // clear of Orchestrate's skills and lines.
    if (stage === 'generate' && positions.length > 5) {
      GENERATE_TAIL.forEach((p, j) => { positions[j].nx = p.x; positions[j].ny = p.y; });
    }

    let prevX = HUB.x;
    let prevY = HUB.y;
    positions.forEach(({ nx, ny }) => {
      linePaths.push(`M ${prevX.toFixed(1)} ${prevY.toFixed(1)} L ${nx.toFixed(1)} ${ny.toFixed(1)}`);
      prevX = nx;
      prevY = ny;
    });

    const nodesHtml = positions.map(({ skill: s, nx, ny }) => `
      <div class="map-node" data-skill="${escapeHtml(s.skillName)}" data-node-id="${escapeHtml(s.skillName)}" style="left:${nx.toFixed(1)}%; top:${ny.toFixed(1)}%;">
        <div class="map-node-dot tier-${escapeHtml(s.tier || 'human-led')}">${skillIcon(s.skillName, 16)}</div>
        <div class="map-node-tooltip">${escapeHtml(toLabel(s.skillName))}</div>
      </div>
    `).join('');

    const labelRadius = baseRadius + (nodeCount - 1) * radiusStep + radiusStep + 10;
    const labelRad = (baseAngle * Math.PI) / 180;
    const lx = HUB.x + Math.cos(labelRad) * labelRadius * 0.62;
    const ly = HUB.y - Math.sin(labelRad) * labelRadius * 0.82;

    return `
      <div class="map-branch" style="${LABEL_PLACE[stage] ? LABEL_PLACE[stage](positions) : `left:${Math.max(14, Math.min(86, lx)).toFixed(1)}%; top:${Math.max(2, ly).toFixed(1)}%; transform: translateX(-50%);`}">
        <div class="map-branch-header">
          <div class="map-branch-title">${escapeHtml(DOMAIN_META[stage].label)}</div>
          <div class="map-branch-subtitle">${escapeHtml(DOMAIN_META[stage].subtitle)}</div>
        </div>
      </div>
      ${nodesHtml}
    `;
  }).join('');

  view.innerHTML = `
    ${createTabs('/map')}
    <h1 class="visually-hidden">Map of all skills</h1>
    <div class="map-page" id="map-page">
      <div class="map-toolbar">
        <div class="map-toolbar-left">
          <span class="map-crumb">Marketing</span>
          <span class="map-crumb-sep">&middot;</span>
          <span class="map-crumb">${skills.length} skills</span>
        </div>
        <div class="map-legend">
          ${TIER_ORDER.map((t) => `<span class="legend-item"><span class="legend-dot tier-${t}"></span>${escapeHtml(TIER_META[t].label)}</span>`).join('')}
        </div>
        <div class="map-toolbar-right">
          <button type="button" class="map-tool-btn" id="map-fullscreen" title="Fullscreen">&#9974;</button>
        </div>
      </div>
      <div class="map-wrap" id="map-wrap">
        <div class="map-canvas" id="map-canvas">
          <div class="cosmic-stars">${starsHtml(90)}</div>
          <svg class="map-lines" viewBox="0 0 100 100" preserveAspectRatio="none">
            ${linePaths.map((d) => `<path d="${d}" vector-effect="non-scaling-stroke" />`).join('')}
          </svg>
          ${branches}
          <div class="map-hub-wrap">
            <div class="map-hub-watermark">MARKETING</div>
            <div class="map-hub-node">${icon('sparkle', 28)}</div>
            <div class="map-hub-title">Marketing</div>
            <div class="map-hub-subtitle">brand &middot; content &middot; distribution</div>
          </div>
        </div>
      </div>
      <div class="map-zoom-controls">
        <button type="button" class="map-zoom-btn" id="map-zoom-out">&minus;</button>
        <span class="map-zoom-pct" id="map-zoom-pct">100%</span>
        <button type="button" class="map-zoom-btn" id="map-zoom-in">+</button>
        <button type="button" class="map-zoom-btn map-fit-btn" id="map-fit">Fit</button>
      </div>
      <div class="map-hint">Drag to pan &middot; scroll to zoom &middot; hover a node for its name, click to run it</div>
    </div>
  `;

  /* ---- Pan / zoom ---- */
  const wrap = document.getElementById('map-wrap');
  const canvas = document.getElementById('map-canvas');
  const zoomPct = document.getElementById('map-zoom-pct');
  let zoom = 1;
  let panX = 0;
  let panY = 0;
  let dragging = false;
  let dragMoved = false;
  let startX = 0;
  let startY = 0;
  let startPanX = 0;
  let startPanY = 0;

  function applyTransform() {
    canvas.style.transform = `translate(${panX}px, ${panY}px) scale(${zoom})`;
    zoomPct.textContent = `${Math.round(zoom * 100)}%`;
  }

  function setZoom(z) {
    zoom = Math.max(0.4, Math.min(2.5, z));
    applyTransform();
  }

  wrap.addEventListener('pointerdown', (e) => {
    // Every new press starts fresh. This used to reset only on presses on
    // empty canvas, so after any pan (even a few pixels of jitter) node
    // clicks stayed blocked until the user pressed somewhere that wasn't a
    // node, e.g. the hub.
    dragMoved = false;
    if (e.target.closest('.map-node')) return; // let node clicks fire normally, unaffected by pan
    dragging = true;
    dragMoved = false;
    startX = e.clientX;
    startY = e.clientY;
    startPanX = panX;
    startPanY = panY;
    wrap.setPointerCapture(e.pointerId);
    wrap.classList.add('grabbing');
  });
  wrap.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) dragMoved = true;
    panX = startPanX + dx;
    panY = startPanY + dy;
    applyTransform();
  });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach((evt) => {
    wrap.addEventListener(evt, () => {
      dragging = false;
      wrap.classList.remove('grabbing');
    });
  });
  wrap.addEventListener('wheel', (e) => {
    e.preventDefault();
    setZoom(zoom - e.deltaY * 0.0012);
  }, { passive: false });

  document.getElementById('map-zoom-in').addEventListener('click', () => setZoom(zoom + 0.2));
  document.getElementById('map-zoom-out').addEventListener('click', () => setZoom(zoom - 0.2));
  // Fit: frame every skill, stage title and the whole MARKETING label
  // between the top toolbar and the bottom controls, centred. Never zooms
  // in past 100%.
  document.getElementById('map-fit').addEventListener('click', () => {
    zoom = 1; panX = 0; panY = 0;
    applyTransform();
    const wr = wrap.getBoundingClientRect();
    const cr = canvas.getBoundingClientRect();
    const parts = canvas.querySelectorAll('.map-node-dot, .map-branch-title, .map-branch-subtitle, .map-hub-node, .map-hub-title, .map-hub-subtitle');
    let box = null;
    parts.forEach((el) => {
      const range = document.createRange();
      range.selectNodeContents(el);
      const r = el.children.length || el.classList.contains('map-node-dot') || el.classList.contains('map-hub-node') ? el.getBoundingClientRect() : range.getBoundingClientRect();
      box = box
        ? { left: Math.min(box.left, r.left), top: Math.min(box.top, r.top), right: Math.max(box.right, r.right), bottom: Math.max(box.bottom, r.bottom) }
        : { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
    });
    if (!box) return;
    const margin = 16;
    const topLimit = document.querySelector('.map-toolbar').getBoundingClientRect().bottom - wr.top;
    const bottomLimit = Math.min(
      document.querySelector('.map-zoom-controls').getBoundingClientRect().top,
      document.querySelector('.map-hint').getBoundingClientRect().top,
    ) - wr.top;
    const availW = wr.width - margin * 2;
    const availH = bottomLimit - topLimit - margin * 2;
    zoom = Math.min(1, availW / (box.right - box.left), availH / (box.bottom - box.top));
    // Screen position = canvas centre + (point - centre) * zoom + pan.
    const cx = cr.left + cr.width / 2;
    const cy = cr.top + cr.height / 2;
    const midX = (box.left + box.right) / 2;
    const midY = (box.top + box.bottom) / 2;
    const targetX = wr.left + wr.width / 2;
    const targetY = wr.top + topLimit + margin + availH / 2;
    panX = targetX - (cx + (midX - cx) * zoom);
    panY = targetY - (cy + (midY - cy) * zoom);
    applyTransform();
  });
  document.getElementById('map-fullscreen').addEventListener('click', () => {
    const page = document.getElementById('map-page');
    if (document.fullscreenElement) document.exitFullscreen();
    else page.requestFullscreen().catch(() => {});
  });

  view.querySelectorAll('.map-node').forEach((el) => {
    el.addEventListener('click', () => {
      if (dragMoved) return;
      openSkillPanel(el.getAttribute('data-skill'));
    });
    // The toolbar sits above the map, so a name that would pop up under it
    // shows below the skill instead.
    el.addEventListener('mouseenter', () => {
      el.classList.remove('tip-below');
      const tip = el.querySelector('.map-node-tooltip').getBoundingClientRect();
      const bar = document.querySelector('.map-toolbar').getBoundingClientRect();
      if (tip.top < bar.bottom + 4 && tip.bottom > bar.top) el.classList.add('tip-below');
    });
  });

  applyGlobalSearch();
}

/* ---------- Chart ---------- */

async function renderChart(view) {
  view.innerHTML = `<div class="empty-state">Loading chart...</div>`;
  const [skills, history] = await Promise.all([loadSkills(), loadHistory().catch(() => [])]);
  const stages = Object.keys(DOMAIN_META).sort((a, b) => DOMAIN_META[a].order - DOMAIN_META[b].order);
  const total = skills.length;

  const autonomousCount = skills.filter((s) => s.tier === 'fully-autonomous').length;
  const assistedCount = skills.filter((s) => s.tier === 'human-assisted').length;

  const stageCards = stages.map((stage) => `
    <div class="chart-stage-card">
      <div class="chart-stage-num">${DOMAIN_META[stage].order}</div>
      <div class="chart-stage-title">${escapeHtml(DOMAIN_META[stage].label)}</div>
      <div class="chart-stage-subtitle">${escapeHtml(DOMAIN_META[stage].subtitle)}</div>
      <div class="chart-stage-progress">
        ${stages.map((s2) => `<span class="${DOMAIN_META[s2].order <= DOMAIN_META[stage].order ? 'filled' : ''}"></span>`).join('')}
      </div>
    </div>
  `).join('');

  const rows = TIER_ORDER.map((tier) => {
    const cells = stages.map((stage) => {
      const cellSkills = skills.filter((s) => s.stage === stage && s.tier === tier);
      if (!cellSkills.length) return '<div class="chart-cell-empty">&mdash;</div>';
      const cards = cellSkills.map((s) => {
        const order = DOMAIN_META[stage].order;
        const metaInner = tier === 'human-led'
          ? 'Ongoing'
          : `${order} &middot; ${escapeHtml(DOMAIN_META[stage].label)} <span class="meta-dots">${stages.map((s2) => `<span class="${DOMAIN_META[s2].order <= order ? 'filled' : ''}"></span>`).join('')}</span>`;
        return `
          <div class="chart-job-card" data-skill="${escapeHtml(s.skillName)}">
            <div class="cjc-icon">${skillIcon(s.skillName, 14)}</div>
            <div class="cjc-body">
              <div class="cjc-name">${escapeHtml(toLabel(s.skillName))}</div>
              <div class="cjc-meta">${metaInner}</div>
            </div>
            <div class="cjc-chevron">&#8964;</div>
          </div>
        `;
      }).join('');
      return `<div class="chart-cell${tier === 'human-led' ? ' chart-cell-ongoing' : ''}">${cards}</div>`;
    }).join('');
    const tierCount = skills.filter((s) => s.tier === tier).length;
    return `
      <div class="chart-row">
        <div class="chart-row-label">
          <div class="crl-icon">${icon(TIER_ICON[tier], 16)}</div>
          <div class="crl-name">${escapeHtml(TIER_META[tier].label)}</div>
          <div class="crl-desc">${escapeHtml(TIER_META[tier].desc)}</div>
          <div class="crl-count"><span class="crl-count-num">${tierCount}</span> job${tierCount === 1 ? '' : 's'}</div>
        </div>
        ${cells}
      </div>
    `;
  }).join('');

  view.innerHTML = `
    ${createTabs('/chart')}
    <div class="cosmic-panel">
      <div class="cosmic-stars">${starsHtml(40)}</div>
      <div class="chart-header-bar">
        <div>
          <h1>Marketing <span>&middot; the AI rollout</span></h1>
          <p><strong>${autonomousCount} of ${total}</strong> jobs run autonomously &middot; <strong>${assistedCount}</strong> assisted &middot; the rest stay human.</p>
        </div>
        <div class="chart-legend">
          ${TIER_ORDER.map((t) => `<span class="chart-legend-item"><span class="chart-legend-swatch tier-${t}"></span>${escapeHtml(TIER_META[t].label)}</span>`).join('')}
        </div>
      </div>
      <div class="chart-grid" tabindex="0" role="region" aria-label="Skills by stage and who does the work">
        <div class="chart-stagebar">
          <div class="chart-rollout-label">Rollout order<br><span>first <span class="rl-arrow">&rarr;</span> last</span></div>
          ${stageCards}
        </div>
        ${rows}
      </div>
    </div>
  `;

  view.querySelectorAll('.chart-job-card').forEach((el) => {
    el.addEventListener('click', () => openSkillPanel(el.getAttribute('data-skill')));
  });
  applyGlobalSearch();
}

/* ---------- Dashboards (Command Centers) ---------- */

function sparklinePath(values, w, h) {
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const range = max - min || 1;
  const step = w / (values.length - 1);
  return values.map((v, i) => `${i === 0 ? 'M' : 'L'} ${(i * step).toFixed(1)} ${(h - ((v - min) / range) * h).toFixed(1)}`).join(' ');
}

function dcAreaChart(values) {
  const w = 480, h = 90;
  const line = sparklinePath(values, w, h);
  const fill = `${line} L ${w} ${h} L 0 ${h} Z`;
  return `
    <svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">
      <path d="${fill}" fill="rgba(217,203,176,0.18)" stroke="none"/>
      <path d="${line}" fill="none" stroke="#d9cbb0" stroke-width="2"/>
    </svg>
  `;
}

/* ---------- History ---------- */

// Edits per draft, over the drafts marked ready: how close the first draft
// was to what the owner would post. Words changed include AI rewrites the
// owner asked for; the number of rewrites is shown too.
function editSummaryHtml(history) {
  const done = history.filter((h) => h.editShare != null);
  if (!done.length) return '';
  const avg = Math.round(done.reduce((n, h) => n + h.editShare, 0) / done.length);
  const asIs = done.filter((h) => h.editShare === 0).length;
  return `<p class="edit-summary"><strong>${done.length}</strong> draft${done.length === 1 ? '' : 's'} used. On average you changed <strong>${avg}%</strong> of the words first, and <strong>${asIs}</strong> ${asIs === 1 ? 'was' : 'were'} used as written.</p>`;
}

function editNoteHtml(h) {
  if (h.editShare == null) return '';
  const what = h.editShare === 0 ? 'Used as written' : `You changed ${h.editShare}%`;
  const rewrites = h.rewrites ? ` · ${h.rewrites} rewrite${h.rewrites === 1 ? '' : 's'}` : '';
  return `<span class="hi-edits" title="How much you changed before using it">${what}${rewrites}</span>`;
}

async function renderHistory(view) {
  view.innerHTML = `<div class="empty-state">Loading history...</div>`;
  const [historyAll, skills, sched] = await Promise.all([
    loadHistory(), loadSkills().catch(() => []), loadScheduleStatus(),
  ]);
  // Scoped to the business picked in the nav — each business only sees its
  // own drafts (the files themselves are untouched, just not shown here).
  let history = historyAll; // already this business only, starred first
  const domains = Array.from(new Set(skills.map((s) => s.domain)));
  let activeDomain = 'all';
  let activeStage = 'all';

  view.innerHTML = `
    <div class="hero">
      <h1>All drafts</h1>
      <p>Every draft written for ${escapeHtml(clientLabel(state.activeClient))}, most recent first. Mark a draft ready once it's how you'd post it.</p>
      ${editSummaryHtml(historyAll)}
    </div>
    <div class="history-controls">
      <div class="filter-tabs" id="history-stage-tabs">
        <button type="button" class="filter-tab active" data-stage="all">All</button>
        ${Object.keys(STAGE_LABELS).map((s) => `<button type="button" class="filter-tab" data-stage="${s}">${escapeHtml(STAGE_LABELS[s])}</button>`).join('')}
      </div>
      <div class="filter-tabs" id="history-filter-tabs">
        <button type="button" class="filter-tab active" data-filter="all">All stages of the pipeline</button>
        ${domains.map((d) => `<button type="button" class="filter-tab" data-filter="${escapeHtml(d)}">${escapeHtml(domainShort(d))}</button>`).join('')}
      </div>
    </div>
    <div class="history-list" id="history-list"></div>
  `;

  function skillDomain(skillName) {
    const found = skills.find((s) => s.skillName === skillName);
    return found ? found.domain : null;
  }

  function renderList() {
    const filtered = history
      .filter((h) => activeDomain === 'all' || skillDomain(h.skillName) === activeDomain)
      .filter((h) => activeStage === 'all' || (h.stage || 'draft') === activeStage);

    const list = document.getElementById('history-list');
    list.innerHTML = filtered.map((h) => `
      <div class="history-item" data-filename="${escapeHtml(h.filename)}">
        <div class="hi-top">
          <span class="hi-title">
            <button type="button" class="star-btn${h.starred ? ' on' : ''}" data-star="${escapeHtml(h.filename)}" aria-pressed="${h.starred ? 'true' : 'false'}" title="${h.starred ? 'Unpin from top' : 'Star to pin to the top'}">${h.starred ? '★' : '☆'}</button>
            <span class="hi-skill">${escapeHtml(toLabel(h.skillName))}</span>
            ${stageChip(h.stage || 'draft')}
            ${editNoteHtml(h)}
          </span>
          <span class="hi-tools">
            <button type="button" class="download-btn hi-copy-btn" data-copy="${escapeHtml(h.filename)}">Copy</button>
            <button type="button" class="download-btn" data-download="${escapeHtml(h.filename)}">Download .txt</button>
            ${formatTimestamp(h.timestamp)}
          </span>
        </div>
        <div class="hi-preview">${escapeHtml(h.preview || '')}</div>
        <div class="hi-full"></div>
        <div class="hi-actions" hidden>
          <button type="button" class="request-changes-btn" data-filename="${escapeHtml(h.filename)}">Request Changes</button>
          ${h.status === 'ready'
            ? `<button type="button" class="secondary-btn hi-unready-btn" data-filename="${escapeHtml(h.filename)}">Move back to draft</button>`
            : `<button type="button" class="secondary-btn hi-ready-btn" data-filename="${escapeHtml(h.filename)}">Use this as is</button>`}
          ${sched.linked && h.status === 'ready' && !['waiting', 'scheduled', 'sent'].includes(h.stage) ? `<button type="button" class="secondary-btn hi-schedule-btn" data-filename="${escapeHtml(h.filename)}">Schedule…</button>` : ''}
          ${STUDIO_SKILLS.has(h.skillName) ? `<button type="button" class="secondary-btn hi-studio-btn" data-filename="${escapeHtml(h.filename)}">Make this in Photos &amp; videos</button>` : ''}
          ${h.stage === 'waiting' ? '<a class="hi-outbox-link" href="#/approvals">Waiting in the Outbox →</a>' : ''}
          ${h.stage === 'scheduled' ? '<a class="hi-outbox-link" href="#/approvals">Scheduled: see the Outbox →</a>' : ''}
          ${h.stage === 'failed' ? '<a class="hi-outbox-link" href="#/approvals">Failed to post: see the Outbox →</a>' : ''}
          ${h.sends && h.sends.sent ? '<a class="hi-outbox-link" href="#/approvals">Sent from the Outbox →</a>' : ''}
        </div>
        <div class="hi-revise-form" hidden>
          <div class="revise-step-notes">
            <label class="brief-label">
              What would you like changed? A few words is enough — the AI rewrites the draft and remembers this for next time.
              <textarea class="revise-notes-textarea" rows="3" placeholder="e.g. shorter, drop the pricing mention, more casual tone"></textarea>
            </label>
            <div class="panel-actions">
              <button type="button" class="generate-revision-btn" data-filename="${escapeHtml(h.filename)}">Generate Revision</button>
              <button type="button" class="cancel-revise-btn">Cancel</button>
            </div>
          </div>
          <div class="revise-loading" hidden>Generating revision<span class="dots"><span>.</span><span>.</span><span>.</span></span></div>
          <div class="revise-step-review" hidden>
            <label class="brief-label">
              Change anything, then use it:
              <textarea class="revise-final-textarea" rows="6"></textarea>
            </label>
            <div class="panel-actions">
              <button type="button" class="save-final-btn" data-filename="${escapeHtml(h.filename)}">Use this</button>
              <button type="button" class="back-to-notes-btn">Back</button>
            </div>
          </div>
        </div>
      </div>
    `).join('') || `<div class="empty-state">${history.length ? 'No drafts match these filters.' : 'No drafts yet. Start a post from Home.'}</div>`;

    list.querySelectorAll('.history-item').forEach((el) => {
      el.addEventListener('click', async (e) => {
        if (e.target.closest('.download-btn') || e.target.closest('.star-btn') || e.target.closest('.hi-actions') || e.target.closest('.hi-revise-form')) return;
        // Let the owner highlight and copy part of an open draft: clicks in
        // the draft text, or a click that ends a text selection, don't close
        // it. Clicking the title row still does.
        const selection = window.getSelection ? String(window.getSelection()) : '';
        if (selection.trim() && el.contains(window.getSelection().anchorNode)) return;
        if (el.classList.contains('expanded') && e.target.closest('.hi-full')) return;
        const filename = el.getAttribute('data-filename');
        if (el.classList.contains('expanded')) {
          el.classList.remove('expanded');
          el.querySelector('.hi-actions').hidden = true;
          el.querySelector('.hi-revise-form').hidden = true;
          return;
        }
        const fullEl = el.querySelector('.hi-full');
        if (!fullEl.textContent) {
          try {
            const data = await fetchJson(`/history/${encodeURIComponent(filename)}`);
            fullEl.textContent = data.apps ? `Data used: ${data.apps}\n\n${data.content}` : data.content;
          } catch (err) {
            fullEl.textContent = 'Could not load full output.';
          }
        }
        el.classList.add('expanded');
        el.querySelector('.hi-actions').hidden = false;
      });
    });

    list.querySelectorAll('.request-changes-btn').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const item = btn.closest('.history-item');
        const form = item.querySelector('.hi-revise-form');
        form.querySelector('.revise-step-notes').hidden = false;
        form.querySelector('.revise-step-review').hidden = true;
        form.querySelector('.revise-loading').hidden = true;
        form.hidden = false;
      });
    });

    list.querySelectorAll('.cancel-revise-btn').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        btn.closest('.hi-revise-form').hidden = true;
      });
    });

    list.querySelectorAll('.back-to-notes-btn').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const form = btn.closest('.hi-revise-form');
        form.querySelector('.revise-step-review').hidden = true;
        form.querySelector('.revise-step-notes').hidden = false;
      });
    });

    list.querySelectorAll('.generate-revision-btn').forEach((btn) => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const filename = btn.getAttribute('data-filename');
        const form = btn.closest('.hi-revise-form');
        const notes = form.querySelector('.revise-notes-textarea').value.trim();
        if (!notes) {
          showToast('Describe what you want changed first.', 'error');
          return;
        }
        form.querySelector('.revise-step-notes').hidden = true;
        form.querySelector('.revise-loading').hidden = false;
        try {
          const res = await fetch(`/history/${encodeURIComponent(filename)}/revise`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ notes }),
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || 'Could not generate a revision.');
          form.querySelector('.revise-final-textarea').value = data.revised;
          form.querySelector('.revise-loading').hidden = true;
          form.querySelector('.revise-step-review').hidden = false;
        } catch (err) {
          form.querySelector('.revise-loading').hidden = true;
          form.querySelector('.revise-step-notes').hidden = false;
          showToast(err.message || 'Something went wrong.', 'error');
        }
      });
    });

    list.querySelectorAll('.save-final-btn').forEach((btn) => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const filename = btn.getAttribute('data-filename');
        const form = btn.closest('.hi-revise-form');
        const notes = form.querySelector('.revise-notes-textarea').value.trim();
        const finalText = form.querySelector('.revise-final-textarea').value.trim();
        if (!finalText) {
          showToast('The final version is empty.', 'error');
          return;
        }
        try {
          const res = await fetch(`/history/${encodeURIComponent(filename)}/finalize`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ finalText, notes }),
          });
          if (!res.ok) throw new Error('Could not save the final version.');
          form.hidden = true;
          showToast('Saved. Future drafts will apply this.', 'success');
          reloadAndReopen(filename);
        } catch (err) {
          showToast(err.message || 'Something went wrong.', 'error');
        }
      });
    });

    list.querySelectorAll('.hi-studio-btn').forEach((btn) => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const h = history.find((x) => x.filename === btn.dataset.filename) || {};
        try {
          const data = await fetchJson(`/history/${encodeURIComponent(btn.dataset.filename)}`);
          const card = (data.make || []).find((c) => c.type === 'photo' || c.type === 'video');
          openStudioFrom({ text: data.content, skillName: h.skillName, draft: btn.dataset.filename, taskId: (h.post && h.post.id) || '', postTopic: (h.post && h.post.topic) || '', card });
        } catch (err) { showToast('Could not open this draft.', 'error'); }
      });
    });

    list.querySelectorAll('.hi-schedule-btn').forEach((btn) => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        try {
          const data = await fetchJson(`/history/${encodeURIComponent(btn.dataset.filename)}`);
          const h = history.find((x) => x.filename === btn.dataset.filename) || {};
          openScheduleForm(btn.dataset.filename, data.content, { mediaId: (h.post && h.post.media) || '' });
        } catch (err) { showToast('Could not open this draft.', 'error'); }
      });
    });

    // Mark ready without changes, or move a ready draft back to draft.
    list.querySelectorAll('.hi-ready-btn, .hi-unready-btn').forEach((btn) => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const filename = btn.getAttribute('data-filename');
        const toReady = btn.classList.contains('hi-ready-btn');
        btn.disabled = true;
        try {
          const res = await fetch(`/history/${encodeURIComponent(filename)}/${toReady ? 'finalize' : 'status'}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(toReady ? {} : { status: 'draft' }),
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok) throw new Error(data.error || 'Could not change this draft.');
          showToast(toReady ? 'Saved as ready to use.' : 'Moved back to draft.', 'success');
          reloadAndReopen(filename);
        } catch (err) {
          btn.disabled = false;
          showToast(err.message || 'Something went wrong.', 'error');
        }
      });
    });

    list.querySelectorAll('.star-btn').forEach((btn) => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const filename = btn.getAttribute('data-star');
        const entry = history.find((h) => h.filename === filename);
        const starred = !(entry && entry.starred);
        try {
          const res = await fetch(`/history/${encodeURIComponent(filename)}/star`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ starred }),
          });
          if (!res.ok) throw new Error();
          if (entry) entry.starred = starred;
          history = sortStarredFirst(history);
          renderList();
          showToast(starred ? 'Starred. Pinned to the top.' : 'Unstarred.', 'success');
        } catch (err) {
          showToast('Could not update the star. Try again.', 'error');
        }
      });
    });

    list.querySelectorAll('.hi-copy-btn').forEach((btn) => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        try {
          const data = await fetchJson(`/history/${encodeURIComponent(btn.getAttribute('data-copy'))}`);
          copyText(data.content.trim(), btn);
        } catch (err) {
          showToast('Could not copy this draft.', 'error');
        }
      });
    });

    list.querySelectorAll('.download-btn[data-download]').forEach((btn) => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const filename = btn.getAttribute('data-download');
        try {
          const data = await fetchJson(`/history/${encodeURIComponent(filename)}`);
          const blob = new Blob([data.content], { type: 'text/plain' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = filename.replace(/\.md$/, '.txt');
          a.click();
          URL.revokeObjectURL(url);
        } catch (err) {
          showToast('Could not download this file.', 'error');
        }
      });
    });
  }

  document.getElementById('history-filter-tabs').addEventListener('click', (e) => {
    const btn = e.target.closest('.filter-tab');
    if (!btn) return;
    activeDomain = btn.getAttribute('data-filter');
    document.querySelectorAll('#history-filter-tabs .filter-tab').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    renderList();
  });

  document.getElementById('history-stage-tabs').addEventListener('click', (e) => {
    const btn = e.target.closest('.filter-tab');
    if (!btn) return;
    activeStage = btn.getAttribute('data-stage');
    document.querySelectorAll('#history-stage-tabs .filter-tab').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    renderList();
  });

  function openItem(filename) {
    const el = document.querySelector(`#history-list .history-item[data-filename="${CSS.escape(filename)}"]`);
    if (!el) return;
    if (!el.classList.contains('expanded')) el.click();
    el.scrollIntoView({ block: 'center' });
  }

  async function reloadAndReopen(filename) {
    history = await loadHistory();
    renderList();
    openItem(filename);
  }

  renderList();
  // #/history?open=<file> (from the Outbox or the weekly plan) opens that draft.
  const openFile = new URLSearchParams(location.hash.split('?')[1] || '').get('open');
  if (openFile) openItem(openFile);
}

/* ---------- My business: Profile, Apps, Settings ---------- */

function businessTabs(active) {
  const tabs = [['/profile', 'Brand profile'], ['/shop', 'Shop'], ['/apps', 'Connected apps'], ['/settings', 'Settings'], ['/more', 'More']];
  return `<nav class="sub-tabs" aria-label="My business">${tabs.map(([route, label]) => `<a href="#${route}" class="sub-tab${route === active ? ' active' : ''}">${escapeHtml(label)}</a>`).join('')}<a href="#/onboard" class="sub-tab sub-tab-add">+ Add a business</a></nav>`;
}

/* ---------- Business library ---------- */
// Facts, products, contacts and standard answers the owner checks once.
// Every draft for this business reads them (library.js on the server).
const LIBRARY_SECTIONS = [
  {
    key: 'facts', title: 'Facts we can say', add: '+ Add a fact',
    hint: 'Things that are true and fine to say in public, in your own words. Say where each one comes from, so you can check it later.',
    fields: [
      { key: 'text', label: 'What we can say', placeholder: 'e.g. Based in Ipoh, Perak', wide: true },
      { key: 'source', label: 'Where it comes from', placeholder: 'e.g. company website, annual report 2025' },
    ],
  },
  {
    key: 'products', title: 'Products and services', add: '+ Add a product',
    hint: 'Drafts use these prices and links exactly as typed. A price in a post that is not here gets a warning before it goes out.',
    fields: [
      { key: 'name', label: 'Name', placeholder: 'e.g. Frizz-care kit' },
      { key: 'for', label: 'Who or what it is for', placeholder: 'e.g. frizzy or damaged hair' },
      { key: 'price', label: 'Price', placeholder: 'e.g. RM89' },
      { key: 'link', label: 'Link', placeholder: 'https://' },
    ],
  },
  {
    key: 'contacts', title: 'How to reach us', add: '+ Add a contact',
    hint: 'Where people should go: ordering, salon or trade enquiries, suppliers, investors, media.',
    fields: [
      { key: 'label', label: 'For', placeholder: 'e.g. Order on WhatsApp' },
      { key: 'value', label: 'Number, email or link', placeholder: 'e.g. +60 12-345 6789', wide: true },
    ],
  },
  {
    key: 'answers', title: 'Standard answers', add: '+ Add an answer',
    hint: 'How you answer questions people often ask. Replies to customers start from these.',
    fields: [
      { key: 'question', label: 'When someone asks', placeholder: 'e.g. Do you sell to salons?', wide: true },
      { key: 'answer', label: 'We answer', placeholder: 'e.g. Yes. WhatsApp us for salon prices.', wide: true, long: true },
    ],
  },
];

// Facts, contacts and standard answers: a section of the Brand profile.
// Products are the Shop's (shop.js); they are not sent back on save.
const KNOW_SECTIONS = LIBRARY_SECTIONS.filter((sec) => sec.key !== 'products');
const KNOW_ICONS = { facts: 'badge-check', contacts: 'phone', answers: 'message-square-quote' };
async function renderLibrary(host) {
  host.innerHTML = `<div class="empty-state">Loading${DOTS}</div>`;
  const client = state.activeClient;
  const lib = await fetchJson(`/library?client=${encodeURIComponent(client)}`);
  delete lib.products;
  let saved = JSON.stringify(lib);

  host.innerHTML = `
    <div id="lib-tools"></div>
    <div class="onboard-form profile-form" id="lib-form"></div>
    <div class="onboard-actions lib-actions">
      <button type="button" class="run-btn" id="lib-save" disabled>${licon('check', 16)} Save</button>
      <button type="button" class="secondary-btn" id="lib-reset" disabled>${licon('undo-2', 16)} Undo</button>
    </div>`;

  const form = document.getElementById('lib-form');
  const saveBtn = document.getElementById('lib-save');
  const resetBtn = document.getElementById('lib-reset');
  const syncDirty = () => {
    const dirty = JSON.stringify(lib) !== saved;
    saveBtn.disabled = !dirty;
    resetBtn.disabled = !dirty;
  };

  const draw = () => {
    form.innerHTML = KNOW_SECTIONS.map((sec) => `
      <div class="onboard-section lib-section" id="know-${sec.key}">
        <h2>${licon(KNOW_ICONS[sec.key], 20)} ${escapeHtml(sec.title)} <span class="lib-count">${lib[sec.key].length || ''}</span></h2>
        <p class="onboard-hint">${escapeHtml(sec.hint)}</p>
        ${lib[sec.key].length ? '' : '<p class="lib-empty">Nothing here yet.</p>'}
        <ul class="lib-list">
          ${lib[sec.key].map((item, i) => `
            <li class="lib-row lib-${sec.key}">
              ${sec.fields.map((f) => {
                const id = `lib-${sec.key}-${i}-${f.key}`;
                const val = escapeHtml(item[f.key] || '');
                const attrs = `id="${id}" data-sec="${sec.key}" data-i="${i}" data-f="${f.key}" placeholder="${escapeHtml(f.placeholder)}" autocomplete="off"`;
                return `<label class="brief-label lib-field${f.wide ? ' lib-wide' : ''}" for="${id}">${escapeHtml(f.label)}
                  ${f.long ? `<textarea class="brief-input" rows="2" ${attrs}>${val}</textarea>` : `<input type="text" ${attrs} value="${val}">`}
                </label>`;
              }).join('')}
              <button type="button" class="secondary-btn lib-remove" data-sec="${sec.key}" data-i="${i}" aria-label="Remove this ${escapeHtml(sec.title.toLowerCase())} item">Remove</button>
            </li>`).join('')}
        </ul>
        <button type="button" class="secondary-btn lib-add" data-add="${sec.key}">${escapeHtml(sec.add)}</button>
      </div>`).join('');
    syncDirty();
  };
  draw();

  form.addEventListener('input', (e) => {
    const { sec, i, f } = e.target.dataset;
    if (!sec || !f) return;
    lib[sec][Number(i)][f] = e.target.value;
    syncDirty();
  });
  form.addEventListener('click', (e) => {
    const add = e.target.closest('[data-add]');
    if (add) {
      const sec = KNOW_SECTIONS.find((s) => s.key === add.dataset.add);
      lib[sec.key].push(Object.fromEntries(sec.fields.map((f) => [f.key, ''])));
      draw();
      document.getElementById(`lib-${sec.key}-${lib[sec.key].length - 1}-${sec.fields[0].key}`).focus();
      return;
    }
    const rm = e.target.closest('.lib-remove');
    if (rm) {
      lib[rm.dataset.sec].splice(Number(rm.dataset.i), 1);
      draw();
    }
  });
  resetBtn.addEventListener('click', () => {
    Object.assign(lib, JSON.parse(saved));
    draw();
  });
  saveBtn.addEventListener('click', async () => {
    saveBtn.disabled = true;
    try {
      const res = await fetch('/library', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clientName: client, library: lib }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not save your library.');
      // The server drops empty rows: show what was kept.
      for (const sec of KNOW_SECTIONS) lib[sec.key] = data[sec.key];
      saved = JSON.stringify(lib);
      draw();
      showToast('Saved. New drafts will use it.', 'success');
    } catch (err) {
      showToast(err.message || 'Something went wrong.', 'error');
      syncDirty();
    }
  });
  libraryTools(host, client, () => JSON.stringify(lib) !== saved);
}

/* Library: health, what drafts asked for, and the two imports. */
async function libraryTools(host, client, isDirty) {
  const box = document.getElementById('lib-tools');
  if (!box) return;
  let data;
  try { data = await fetchJson(`/library/gaps?client=${encodeURIComponent(client)}`); } catch (err) { return; }
  const c = data.counts;
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  const readOn = data.website && data.website.readAt ? new Date(data.website.readAt).toLocaleDateString('en-MY', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
  const reload = () => { if (host.isConnected) renderLibrary(host); };
  const guard = () => !isDirty() || window.confirm('You have unsaved edits below. Importing reloads the page and loses them. Go on?');

  box.innerHTML = `
    <section class="lib-health onboard-section">
      <div class="know-stats">
        <button type="button" data-jump="know-facts">${licon('badge-check', 18)}<b>${c.facts}</b><small>${c.facts === 1 ? 'fact' : 'facts'}</small></button>
        <button type="button" data-jump="know-contacts">${licon('phone', 18)}<b>${c.contacts}</b><small>${c.contacts === 1 ? 'contact' : 'contacts'}</small></button>
        <button type="button" data-jump="know-answers">${licon('message-square-quote', 18)}<b>${c.answers}</b><small>${c.answers === 1 ? 'answer' : 'answers'}</small></button>
        <a href="#/shop">${licon('store', 18)}<b>${c.products}</b><small>in the shop</small></a>
      </div>
      <div class="lib-import-btns">
        <button type="button" class="secondary-btn" id="lib-imp-site">${licon('globe', 16)} ${data.website ? 'Read my website again' : 'Fill from my website'}</button>
        ${data.website ? `<small class="onboard-hint">${escapeHtml(data.website.url)}${readOn ? ` · read ${escapeHtml(readOn)}` : ''}</small>` : ''}
      </div>
      <div id="lib-imp-panel" hidden></div>
      ${data.gaps.length ? `
        <h3 class="lib-gaps-h">Missing answers, most asked first</h3>
        <p class="onboard-hint">Your drafts and customer replies had to leave these blank. Answer one once and every new draft can use it.</p>
        <ul class="lib-gaps">${data.gaps.map((g, i) => `
          <li class="lib-gap" data-i="${i}"${i >= 5 ? ' hidden' : ''}>
            <div class="lib-gap-head"><b>${escapeHtml(g.text.charAt(0).toUpperCase() + g.text.slice(1))}</b> <span class="lib-gap-count">asked ${g.count === 1 ? 'once' : `${g.count} times`}${g.fromReplies ? ', by customers too' : ''}</span></div>
            <div class="inbox-learn-row">
              <input type="text" class="brief-input lib-gap-a" maxlength="${g.section === 'contacts' ? 200 : 600}" placeholder="${g.section === 'contacts' ? 'e.g. +60 12-345 6789 or name@email.com' : 'Type the answer'}">
              <button type="button" class="secondary-btn lib-gap-save">Save</button>
              <button type="button" class="link-btn lib-gap-skip">Not needed</button>
            </div>
          </li>`).join('')}
        </ul>${data.gaps.length > 5 ? `<button type="button" class="link-btn" id="lib-gaps-more">Show ${data.gaps.length - 5} more</button>` : ''}` : '<p class="onboard-hint lib-gaps-none">Nothing your drafts asked for is missing right now.</p>'}
    </section>`;

  const more = document.getElementById('lib-gaps-more');
  if (more) more.addEventListener('click', () => { box.querySelectorAll('.lib-gap[hidden]').forEach((li) => { li.hidden = false; }); more.remove(); });
  box.querySelectorAll('.lib-gap').forEach((li) => {
    const g = data.gaps[Number(li.dataset.i)];
    li.querySelector('.lib-gap-save').addEventListener('click', async () => {
      const v = li.querySelector('.lib-gap-a').value.trim();
      if (!v) { showToast('Type the answer first.', 'error'); return; }
      if (!guard()) return;
      const item = g.section === 'contacts' ? { label: g.text.slice(0, 80), value: v } : { question: g.text, answer: v };
      try {
        await postDashboard('/library/add', { clientName: client, section: g.section, item });
        showToast('Saved. New drafts will use it.', 'success');
        reload();
      } catch (err) { showToast(err.message, 'error'); }
    });
    li.querySelector('.lib-gap-skip').addEventListener('click', async () => {
      try { await postDashboard('/library/gaps/dismiss', { clientName: client, text: g.text }); li.remove(); } catch (err) { showToast(err.message, 'error'); }
    });
  });

  const panel = document.getElementById('lib-imp-panel');
  document.getElementById('lib-imp-site').addEventListener('click', () => websiteImport(panel, client, data.website, guard, reload));
}

// Price list import, in Twenty's steps: file, sheet and heading row, match
// the columns, check the rows, import. Cells are copied as typed.
function priceListImport(panel, client, guard, reload) {
  panel.hidden = false;
  panel.innerHTML = `
    <div class="lib-imp">
      <h3>Import a price list</h3>
      <p class="onboard-hint"><b>1.</b> Pick your Excel (.xlsx) or CSV file. Nothing is saved until you check the rows.</p>
      <input type="file" id="lib-sheet-file" accept=".xlsx,.csv">
      <div id="lib-sheet-steps"></div>
    </div>`;
  const steps = panel.querySelector('#lib-sheet-steps');
  panel.querySelector('#lib-sheet-file').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    steps.innerHTML = '<p class="onboard-hint">Reading the file…</p>';
    let read;
    try {
      read = await postDashboard('/library/import/sheet', { clientName: client, name: file.name, data: await readFileBase64(file) });
    } catch (err) { steps.innerHTML = `<p class="inbox-note">${escapeHtml(err.message)}</p>`; return; }
    let sheet = read.sheets[0];
    let header = sheet.header;
    let map = { ...sheet.columns };
    let ringgit = true;
    const colOptions = (sel) => `<option value="-1">(none)</option>${(sheet.rows[header] || []).map((h, i) => `<option value="${i}"${sel === i ? ' selected' : ''}>${escapeHtml(String(h || `Column ${i + 1}`))}</option>`).join('')}`;
    const drawMatch = () => {
      steps.innerHTML = `
        ${read.sheets.length > 1 ? `<label class="brief-label"><b>2.</b> Which sheet? <select id="lib-sh">${read.sheets.map((sh, i) => `<option value="${i}"${sh === sheet ? ' selected' : ''}>${escapeHtml(sh.name)} (${sh.rows.length} rows)</option>`).join('')}</select></label>` : ''}
        <label class="brief-label"><b>${read.sheets.length > 1 ? 3 : 2}.</b> Which row has the headings?
          <select id="lib-hd">${sheet.rows.slice(0, 10).map((r, i) => `<option value="${i}"${i === header ? ' selected' : ''}>Row ${i + 1}: ${escapeHtml(r.filter(Boolean).slice(0, 5).join(' · ').slice(0, 80) || '(empty)')}</option>`).join('')}</select></label>
        <p class="onboard-hint"><b>${read.sheets.length > 1 ? 4 : 3}.</b> Which column is which?</p>
        <div class="lib-match">
          <label class="brief-label">Product name <span class="onboard-required">*</span><select data-k="name">${colOptions(map.name)}</select></label>
          <label class="brief-label">Price<select data-k="price">${colOptions(map.price)}</select></label>
          <label class="brief-label">Who or what it is for<select data-k="for">${colOptions(map.for)}</select></label>
          <label class="brief-label">Link<select data-k="link">${colOptions(map.link)}</select></label>
        </div>
        <label class="app-toggle"><input type="checkbox" id="lib-rm" ${ringgit ? 'checked' : ''}> <span>Prices typed as plain numbers are in Ringgit (59 becomes RM59)</span></label>
        <button type="button" class="run-btn" id="lib-check">Check the rows</button>
        <div id="lib-rows"></div>`;
      const sh = steps.querySelector('#lib-sh');
      if (sh) sh.addEventListener('change', () => { sheet = read.sheets[Number(sh.value)]; header = sheet.header; map = { ...sheet.columns }; drawMatch(); });
      steps.querySelector('#lib-hd').addEventListener('change', (ev) => { header = Number(ev.target.value); drawMatch(); });
      steps.querySelectorAll('.lib-match select').forEach((sel) => sel.addEventListener('change', () => { map[sel.dataset.k] = Number(sel.value); }));
      steps.querySelector('#lib-rm').addEventListener('change', (ev) => { ringgit = ev.target.checked; });
      steps.querySelector('#lib-check').addEventListener('click', checkRows);
    };
    const checkRows = async () => {
      const out = steps.querySelector('#lib-rows');
      let pre;
      try { pre = await postDashboard('/library/import/preview', { clientName: client, rows: sheet.rows, header, map, ringgit }); } catch (err) { out.innerHTML = `<p class="inbox-note">${escapeHtml(err.message)}</p>`; return; }
      const good = pre.rows.filter((r) => !r.skip);
      const updates = good.filter((r) => r.updates).length;
      out.innerHTML = `
        <p class="onboard-hint"><b>${read.sheets.length > 1 ? 5 : 4}.</b> Check the rows. ${good.length} product${good.length === 1 ? '' : 's'} to import${updates ? `, ${updates} already in your library` : ''}${pre.rows.length - good.length ? `, ${pre.rows.length - good.length} skipped` : ''}.</p>
        <div class="lib-rows-wrap"><table class="lib-rows">
          <thead><tr><th>Row</th><th>Name</th><th>For</th><th>Price</th><th>Link</th><th></th></tr></thead>
          <tbody>${pre.rows.map((r) => `<tr class="${r.skip ? 'is-skip' : r.problem ? 'is-warn' : ''}"><td>${r.row}</td><td>${escapeHtml(r.item.name)}</td><td>${escapeHtml(r.item.for)}</td><td>${escapeHtml(r.item.price)}</td><td>${escapeHtml(r.item.link)}</td><td>${escapeHtml(r.problem || (r.updates ? 'Updates the one in your library' : 'New'))}</td></tr>`).join('')}</tbody>
        </table></div>
        ${updates ? '<label class="app-toggle"><input type="checkbox" id="lib-over" checked> <span>Update items already in your shop (same name) with these prices</span></label>' : ''}
        <button type="button" class="run-btn" id="lib-go" ${good.length ? '' : 'disabled'}>Import ${good.length} product${good.length === 1 ? '' : 's'}</button>`;
      out.querySelector('#lib-go').addEventListener('click', async () => {
        if (!guard()) return;
        const over = out.querySelector('#lib-over');
        try {
          const r = await postDashboard('/library/import/products', { clientName: client, items: good.map((x) => x.item), overwrite: over ? over.checked : true });
          showToast(`Imported: ${r.added} new, ${r.updated} updated${r.unchanged ? `, ${r.unchanged} left as they were` : ''}${r.full ? `, ${r.full} did not fit (the library holds 300)` : ''}.`, 'success');
          reload();
        } catch (err) { showToast(err.message, 'error'); }
      });
    };
    drawMatch();
  });
}

// Website: the assistant suggests, each suggestion quotes the page, the
// owner ticks what to keep.
function websiteImport(panel, client, website, guard, reload) {
  panel.hidden = false;
  panel.innerHTML = `
    <div class="lib-imp">
      <h3>Fill it from your website</h3>
      <p class="onboard-hint">The assistant reads your home page and up to 4 pages like About, Products and Contact, then suggests facts, products and contacts. Each one shows the words on your site it came from. You tick what to keep.</p>
      <div class="inbox-learn-row">
        <input type="url" class="brief-input" id="lib-site-url" placeholder="e.g. www.yourshop.com.my" value="${escapeHtml(website ? website.url : '')}">
        <button type="button" class="run-btn" id="lib-site-go">Read it</button>
      </div>
      <div id="lib-site-out"></div>
    </div>`;
  const out = panel.querySelector('#lib-site-out');
  panel.querySelector('#lib-site-go').addEventListener('click', async () => {
    const url = panel.querySelector('#lib-site-url').value.trim();
    if (!url) { showToast('Type your website address.', 'error'); return; }
    const btn = panel.querySelector('#lib-site-go');
    btn.disabled = true;
    out.innerHTML = '<div class="loading-state">Reading your website and picking out facts<span class="dots"><span>.</span><span>.</span><span>.</span></span> This takes about a minute.</div>';
    let r;
    try { r = await postDashboard('/library/import/website/read', { clientName: client, url }); } catch (err) { out.innerHTML = `<p class="inbox-note">${escapeHtml(err.message)}</p>`; btn.disabled = false; return; }
    btn.disabled = false;
    const groups = [['facts', 'Facts', (x) => x.text], ['products', 'Products', (x) => [x.name, x.for, x.price].filter(Boolean).join(' · ')], ['contacts', 'Contacts', (x) => `${x.label}: ${x.value}`]];
    const total = r.facts.length + r.products.length + r.contacts.length;
    out.innerHTML = total ? `
      <p class="onboard-hint">Read ${r.pages.length} page${r.pages.length === 1 ? '' : 's'}. ${total} suggestion${total === 1 ? '' : 's'}${r.dropped ? `; ${r.dropped} more were left out because their words were not on your site` : ''}. Untick anything that is wrong or out of date.</p>
      ${groups.filter(([k]) => r[k].length).map(([k, title, line]) => `
        <h4>${title}</h4>
        <ul class="lib-sugg">${r[k].map((x, i) => `<li><label><input type="checkbox" checked data-k="${k}" data-i="${i}"> <span><b>${escapeHtml(line(x))}</b><small>From the page: “${escapeHtml(x.quote.slice(0, 220))}”</small></span></label></li>`).join('')}</ul>`).join('')}
      <button type="button" class="run-btn" id="lib-site-save">Add the ticked ones</button>`
      : '<p class="inbox-note">Nothing on those pages could be used. Try the address of your About or Products page.</p>';
    const save = out.querySelector('#lib-site-save');
    if (save) save.addEventListener('click', async () => {
      if (!guard()) return;
      const pick = { facts: [], products: [], contacts: [] };
      out.querySelectorAll('input[type=checkbox][data-k]').forEach((cb) => {
        if (!cb.checked) return;
        const { quote, ...item } = r[cb.dataset.k][Number(cb.dataset.i)];
        if (cb.dataset.k !== 'facts') delete item.source;
        pick[cb.dataset.k].push(item);
      });
      try {
        const s = await postDashboard('/library/import/website/save', { clientName: client, url: r.url, ...pick });
        showToast(`Added ${s.added}${s.updated ? `, updated ${s.updated}` : ''}. New drafts will use them.`, 'success');
        reload();
      } catch (err) { showToast(err.message, 'error'); }
    });
  });
}

/* ---------- Settings ---------- */

async function renderSettingsPage(view) {
  view.innerHTML = `<div class="empty-state">Loading settings...</div>`;
  const q = encodeURIComponent(state.activeClient || '');
  const [settings, skills, history] = await Promise.all([fetchJson(`/settings?client=${q}`), loadSkills().catch(() => []), loadHistory().catch(() => [])]);
  state.settings = settings;
  view.innerHTML = `
    ${businessTabs('/settings')}
    <div class="hero">
      <h1>Settings</h1>
      <p>Choices for how the dashboard works for you.</p>
    </div>
    <div class="settings-grid">
      <div class="settings-card">
        <h2>Language</h2>
        <p>The words on the dashboard. Drafts stay in the language you write them in.</p>
        ${langPickerHtml()}
      </div>
      <div class="settings-card">
        <h2>This business</h2>
        <p><b>${escapeHtml(settings.businessName || 'Not available')}</b></p>
        <p>${escapeHtml(settings.brandVoiceSummary || 'No voice written yet.')}</p>
        <p><a href="#/profile">Change how it sounds in Brand profile</a></p>
      </div>
      ${(settings.activeTodos || []).length ? `<div class="settings-card">
        <h2>On the to-do list</h2>
        <ul>${settings.activeTodos.map((t) => `<li>${escapeHtml(t)}</li>`).join('')}</ul>
      </div>` : ''}
    </div>
    <details class="settings-tech" style="margin-top:28px">
      <summary>Technical details (for the project report)</summary>
      <div class="settings-grid" style="margin-top:16px">
        <div class="settings-card">
          <h2>System status</h2>
          <p>Tools (skills) loaded: ${settings.skillCount}</p>
          <p>Stages: ${settings.domainCount}</p>
          <p>Last run, any business: ${settings.lastInvocation ? formatTimestamp(settings.lastInvocation) : 'No runs yet'}</p>
        </div>
        <div class="settings-card">
          <h2>Source code</h2>
          <p><a href="https://github.com/junleaw7-ui/pixel-and-co-agent-os" target="_blank" rel="noopener">github.com/junleaw7-ui/pixel-and-co-agent-os</a></p>
        </div>
      </div>
      <div id="settings-usage" style="margin-top:28px"></div>
    </details>
  `;
  wireLangPicker();
  renderCommandCenters(document.getElementById('settings-usage'), history, Object.fromEntries(skills.map((s) => [s.skillName, s])));
}

/* ---------- Onboarding (SME owner adds their business) ---------- */

// Platforms offered at set up, by kind of business (most used first).
const ONBOARD_CHANNELS = {
  shop: ['Instagram', 'Facebook', 'TikTok', 'WhatsApp', 'Online store', 'Shopee', 'Lazada', 'Xiaohongshu', 'Google Business', 'Email newsletter', 'LinkedIn'],
  company: ['LinkedIn', 'Email newsletter', 'Company website', 'Facebook', 'Instagram', 'YouTube', 'WhatsApp'],
};
const ONBOARD_KINDS = [
  { value: 'shop', label: 'A shop or service', hint: 'You sell to the public: customers walk in, order online or message you.' },
  { value: 'company', label: 'A company selling to other businesses', hint: 'Your readers are buyers, suppliers, partners or investors.' },
];
const ONBOARD_INDUSTRIES = ['Retail', 'F&B', 'Education', 'Wellness', 'Beauty', 'Services', 'Manufacturing', 'Agriculture & plantations', 'Other'];
const ONBOARD_LANGUAGES = ['English', 'BM', 'Mixed (English + BM)', 'Chinese', 'Mixed (English + Chinese)'];

function onboardField(id, label, { required, placeholder, multiline } = {}) {
  const req = required ? ' <span class="onboard-required">*</span>' : '';
  const input = multiline
    ? `<textarea class="brief-input" id="ob-${id}" rows="3" placeholder="${escapeHtml(placeholder || '')}"></textarea>`
    : `<input type="text" id="ob-${id}" placeholder="${escapeHtml(placeholder || '')}" autocomplete="off">`;
  return `<label class="brief-label">${escapeHtml(label)}${req}${input}</label>`;
}

// A brand profile (BRAND.md) as a card an owner can read: headings, points
// and paragraphs, with **bold** kept. The markdown is still what gets saved.
function brandCardHtml(md) {
  const inline = (t) => escapeHtml(t).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  const out = [];
  let list = false;
  let para = [];
  // Lines wrapped in the file belong to one paragraph.
  const closePara = () => { if (para.length) { out.push(`<p>${inline(para.join(' '))}</p>`); para = []; } };
  const closeList = () => { closePara(); if (list) { out.push('</ul>'); list = false; } };
  String(md || '').replace(/\r\n/g, '\n').split('\n').forEach((line) => {
    const t = line.trim();
    if (!t) { closeList(); return; }
    let m;
    if ((m = t.match(/^#\s+(.*)/))) { closeList(); out.push(`<h3 class="brand-card-title">${inline(m[1])}</h3>`); return; }
    if ((m = t.match(/^#{2,}\s+(.*)/))) { closeList(); out.push(`<h4>${inline(m[1])}</h4>`); return; }
    if ((m = t.match(/^[-*]\s+(.*)/))) { if (!list) { out.push('<ul>'); list = true; } out.push(`<li>${inline(m[1])}</li>`); return; }
    // A wrapped line under a point continues that point.
    if (list) { out[out.length - 1] = out[out.length - 1].replace(/<\/li>$/, ` ${inline(t)}</li>`); return; }
    para.push(t);
  });
  closeList();
  return out.join('') || '<p>Empty.</p>';
}

function renderOnboard(view) {
  view.innerHTML = `
    <div class="hero">
      <h1>Set up my business</h1>
      <p>Tell us about your business in your own words. About 5 minutes. The assistant drafts a short profile of how your business sounds, you check it, and every post is then written in that voice.</p>
      ${state.businessChosen ? '' : '<p><a href="#/welcome" class="link-btn own-back">Back to the start</a></p>'}
    </div>
    <div class="onboard-form" id="onboard-step-answers">
      <div class="onboard-section">
        <h2>1. The basics</h2>
        <p class="onboard-hint">What you'd tell a new customer.</p>
        <fieldset class="onboard-kind" id="ob-kind">
          <legend class="brief-label">What kind of business is it? <span class="onboard-required">*</span></legend>
          ${ONBOARD_KINDS.map((k, i) => `
            <label class="kind-option"><input type="radio" name="ob-kind" value="${k.value}"${i === 0 ? ' checked' : ''}>
              <span><strong>${escapeHtml(k.label)}</strong><small>${escapeHtml(k.hint)}</small></span>
            </label>`).join('')}
          <label class="need-save" id="ob-listed-wrap" hidden><input type="checkbox" id="ob-listed"> Listed on Bursa Malaysia</label>
        </fieldset>
        <div class="onboard-grid">
          ${onboardField('businessName', 'Business name', { required: true, placeholder: 'e.g. Sweet Home Bakery' })}
          ${onboardField('location', 'Town / area', { required: true, placeholder: 'e.g. Shah Alam' })}
        </div>
        <label class="brief-label">Industry <span class="onboard-required">*</span>
          <select id="ob-industry">
            ${ONBOARD_INDUSTRIES.map((i) => `<option value="${escapeHtml(i)}">${escapeHtml(i)}</option>`).join('')}
          </select>
        </label>
        <label class="brief-label" id="ob-industry-other-wrap" hidden>Describe your industry
          <input type="text" id="ob-industry-other" autocomplete="off" placeholder="e.g. Tuition centre, car workshop">
        </label>
        ${onboardField('offerings', 'What do you sell?', { required: true, multiline: true, placeholder: 'e.g. Homemade layer cakes and festive cookies, order via WhatsApp' })}
      </div>

      <div class="onboard-section">
        <h2>2. Customers & channels</h2>
        <p class="onboard-hint">Who buys from you, and where they find you.</p>
        ${onboardField('customers', 'Who are your customers?', { required: true, multiline: true, placeholder: 'e.g. Working parents and families ordering for festivals and birthdays' })}
        <div class="brief-label">Platforms you use <span class="onboard-required">*</span>
          <div class="onboard-checks" id="ob-channels"></div>
        </div>
        ${onboardField('orderContact', 'Where customers order or ask (optional)', { placeholder: 'e.g. WhatsApp 012-345 6789, or orders@yourshop.my' })}
        ${onboardField('website', 'Your website (optional)', { placeholder: 'e.g. www.yourshop.com.my' })}
        <p class="onboard-hint">These two go straight into your brand profile, so drafts never have to ask for them. With a website, you can fill your profile from it later in one click.</p>
      </div>

      <div class="onboard-section">
        <h2>3. Voice & language</h2>
        <p class="onboard-hint">How you want to sound.</p>
        ${onboardField('vibe', 'Three words for your vibe', { required: true, placeholder: 'e.g. homely, honest, cheerful' })}
        <label class="brief-label">Language <span class="onboard-required">*</span>
          <select id="ob-language">
            ${ONBOARD_LANGUAGES.map((l) => `<option value="${escapeHtml(l)}">${escapeHtml(l)}</option>`).join('')}
          </select>
        </label>
        ${onboardField('avoidWords', 'Words or phrases to avoid (optional)', { placeholder: 'e.g. "cheapest", "viral", "guaranteed"' })}
      </div>

      <div class="onboard-section">
        <h2>4. Examples & no-go (optional)</h2>
        <p class="onboard-hint">Real examples help most. Paste a post or add a screenshot, and say why you liked or disliked it.</p>
        <div class="panel-files panel-files-top">
          <button type="button" class="reference-toggle" id="ob-file-add">+ Add file</button>
          <input type="file" id="ob-file-input" multiple hidden accept=".jpg,.jpeg,.png,.webp,.gif,.pdf,.docx,.txt,.md,.mp4,.mov,.webm,.m4v">
          <ul class="file-chips" id="ob-file-list" aria-live="polite" hidden></ul>
          <p class="file-hint">Screenshots or photos of posts you liked or disliked. The assistant looks at them when it drafts your profile.</p>
        </div>
        ${onboardField('likedExample', 'A post you liked, and why', { multiline: true })}
        ${onboardField('dislikedExample', 'A post you disliked, and why', { multiline: true })}
        ${onboardField('noGo', 'Things you never want said (one per line)', { multiline: true, placeholder: 'e.g. Never say we are the cheapest in town' })}
      </div>

      <div class="onboard-actions">
        <button type="button" class="run-btn" id="ob-draft">Draft my brand profile</button>
      </div>
      <div class="loading-state" id="ob-loading" hidden>
        Drafting your brand profile — this can take up to two minutes<span class="dots"><span>.</span><span>.</span><span>.</span></span>
      </div>
    </div>

    <div class="onboard-form onboard-review" id="onboard-step-review" hidden>
      <div class="onboard-section">
        <h2>Does this sound like you?</h2>
        <p class="onboard-hint">This is how the assistant will write for your business. Read it through. If something is wrong, click <strong>Change the wording</strong>. Nothing is saved until you click the button at the bottom.</p>
        <div class="onboard-notes" id="ob-notes"></div>
        <div class="brand-card" id="ob-brand-card"></div>
        <details class="brand-edit" id="ob-brand-edit">
          <summary>Change the wording</summary>
          <p class="onboard-hint">Type straight into the text. Lines starting with # are headings and lines starting with - are points.</p>
          <label class="brief-label">Brand profile text
            <textarea class="brief-input" id="ob-brand"></textarea>
          </label>
        </details>
      </div>
      <div class="onboard-actions">
        <button type="button" class="run-btn" id="ob-create">Sounds like me: create my business</button>
        <button type="button" class="secondary-btn" id="ob-back">Back to my answers</button>
      </div>
    </div>
  `;

  const industrySelect = document.getElementById('ob-industry');
  industrySelect.addEventListener('change', () => {
    document.getElementById('ob-industry-other-wrap').hidden = industrySelect.value !== 'Other';
  });

  // The platform list follows the kind of business; ticks already made stay.
  const kindValue = () => (document.querySelector('input[name="ob-kind"]:checked') || {}).value || 'shop';
  const paintChannels = () => {
    const box = document.getElementById('ob-channels');
    const ticked = new Set(Array.from(box.querySelectorAll('input:checked')).map((c) => c.value));
    box.innerHTML = ONBOARD_CHANNELS[kindValue()].map((c) => `<label><input type="checkbox" value="${escapeHtml(c)}"${ticked.has(c) ? ' checked' : ''}> ${escapeHtml(c)}</label>`).join('');
    document.getElementById('ob-listed-wrap').hidden = kindValue() !== 'company';
  };
  paintChannels();
  document.querySelectorAll('input[name="ob-kind"]').forEach((r) => r.addEventListener('change', paintChannels));
  const businessTypeAnswer = () => ({ type: kindValue(), listed: kindValue() === 'company' && document.getElementById('ob-listed').checked });

  // Step 4 files: screenshots of liked or disliked posts, sent with the draft.
  const obFiles = [];
  const obFileList = document.getElementById('ob-file-list');
  const paintObFiles = () => {
    obFileList.innerHTML = obFiles.map((f, i) => `
      <li class="file-chip${f.uploading ? ' is-uploading' : ''}">
        <span class="file-chip-name">${escapeHtml(f.name)}</span>
        <span class="file-chip-meta">${f.uploading ? 'Adding…' : escapeHtml([f.label, f.note].filter(Boolean).join(' · '))}</span>
        ${f.uploading ? '' : `<button type="button" class="file-chip-remove" data-i="${i}" aria-label="Remove ${escapeHtml(f.name)}">×</button>`}
      </li>`).join('');
    obFileList.hidden = !obFiles.length;
    document.getElementById('ob-file-add').textContent = obFiles.length ? '+ Add another file' : '+ Add file';
    obFileList.querySelectorAll('.file-chip-remove').forEach((b) => b.addEventListener('click', () => {
      const [f] = obFiles.splice(Number(b.dataset.i), 1);
      paintObFiles();
      if (f && f.id) postDashboard(`/onboard/files/${encodeURIComponent(f.id)}/delete`, {}).catch(() => {});
    }));
  };
  const obFileInput = document.getElementById('ob-file-input');
  document.getElementById('ob-file-add').addEventListener('click', () => obFileInput.click());
  obFileInput.addEventListener('change', async () => {
    for (const file of Array.from(obFileInput.files || [])) {
      if (obFiles.length >= PANEL_FILE_LIMIT) { showToast(`Up to ${PANEL_FILE_LIMIT} files.`, 'error'); break; }
      const entry = { name: file.name, uploading: true };
      obFiles.push(entry);
      paintObFiles();
      try {
        // eslint-disable-next-line no-await-in-loop
        const out = await postDashboard('/onboard/files/upload', { name: file.name, data: await readFileBase64(file) });
        Object.assign(entry, out.file, { uploading: false });
      } catch (err) {
        obFiles.splice(obFiles.indexOf(entry), 1);
        showToast(err.message || `${file.name} could not be added.`, 'error');
      }
      paintObFiles();
    }
    obFileInput.value = '';
  });

  function collectAnswers() {
    const val = (id) => document.getElementById(`ob-${id}`).value.trim();
    const industry = industrySelect.value === 'Other' ? (val('industry-other') || 'Other') : industrySelect.value;
    const channels = Array.from(document.querySelectorAll('#ob-channels input:checked')).map((c) => c.value).join(', ');
    return {
      businessName: val('businessName'),
      industry,
      location: val('location'),
      offerings: val('offerings'),
      customers: val('customers'),
      channels,
      orderContact: val('orderContact'),
      website: val('website'),
      vibe: val('vibe'),
      language: document.getElementById('ob-language').value,
      avoidWords: val('avoidWords'),
      likedExample: val('likedExample'),
      dislikedExample: val('dislikedExample'),
      noGo: val('noGo'),
      kind: kindValue() === 'company'
        ? `A company selling to other businesses${businessTypeAnswer().listed ? ', listed on Bursa Malaysia' : ''}`
        : 'A shop or service selling to the public',
    };
  }

  const missingLabels = {
    businessName: 'business name', location: 'town / area', offerings: 'what you sell',
    customers: 'your customers', channels: 'at least one platform', vibe: 'three words for your vibe',
  };

  document.getElementById('ob-draft').addEventListener('click', async () => {
    const answers = collectAnswers();
    const missing = Object.keys(missingLabels).filter((k) => !answers[k]);
    if (missing.length) {
      showToast(`Please fill in: ${missing.map((k) => missingLabels[k]).join(', ')}.`, 'error');
      return;
    }
    if (obFiles.some((f) => f.uploading)) {
      showToast('Wait a moment: a file is still being added.', 'error');
      return;
    }
    const draftBtn = document.getElementById('ob-draft');
    const loading = document.getElementById('ob-loading');
    draftBtn.disabled = true;
    draftBtn.classList.add('pulsing');
    loading.hidden = false;
    try {
      const res = await fetch('/onboard/draft', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answers, files: obFiles.map((f) => f.id).filter(Boolean) }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not draft your brand profile.');
      document.getElementById('ob-brand').value = data.brandMd;
      document.getElementById('ob-brand-card').innerHTML = brandCardHtml(data.brandMd);
      // Only notes the owner can act on: drop "Flags: None", "Missing info:
      // None" and the draft footer, and say "Worth adding:" instead of
      // "Missing info:".
      const notes = String(data.notes || '').split('\n')
        .filter((l) => l.trim() && !/^\s*(flags|missing info)\s*:\s*none\.?\s*$/i.test(l) && !/^\s*(note:\s*)?draft only/i.test(l))
        .map((l) => l.replace(/^\s*missing info\s*:/i, 'Worth adding:').replace(/^\s*flags\s*:/i, 'Check this:'))
        .join('\n');
      const notesEl = document.getElementById('ob-notes');
      notesEl.textContent = notes;
      notesEl.hidden = !notes;
      document.getElementById('onboard-step-answers').hidden = true;
      document.getElementById('onboard-step-review').hidden = false;
      window.scrollTo(0, 0);
    } catch (err) {
      showToast(err.message || 'Something went wrong.', 'error');
    } finally {
      draftBtn.disabled = false;
      draftBtn.classList.remove('pulsing');
      loading.hidden = true;
    }
  });

  document.getElementById('ob-brand').addEventListener('input', (e) => {
    document.getElementById('ob-brand-card').innerHTML = brandCardHtml(e.target.value);
  });

  document.getElementById('ob-back').addEventListener('click', () => {
    document.getElementById('onboard-step-review').hidden = true;
    document.getElementById('onboard-step-answers').hidden = false;
  });

  document.getElementById('ob-create').addEventListener('click', async () => {
    const brandMd = document.getElementById('ob-brand').value.trim();
    if (!brandMd) {
      showToast('Your brand profile is empty.', 'error');
      return;
    }
    const createBtn = document.getElementById('ob-create');
    createBtn.disabled = true;
    try {
      const res = await fetch('/clients', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answers: collectAnswers(), brandMd, businessType: businessTypeAnswer() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not create your profile.');
      setActiveClient(data.clientName);
      await renderBusinessSelect();
      showToast(`Profile created. Now drafting for ${clientLabel(data.clientName)}.`, 'success');
      location.hash = '#/';
    } catch (err) {
      showToast(err.message || 'Something went wrong.', 'error');
      createBtn.disabled = false;
    }
  });
}

/* ---------- Connected apps ---------- */

const APP_STATUS = {
  ready: { label: 'Ready', cls: 'ready' },
  'needs-setup': { label: 'Needs setup', cls: 'setup' },
  'coming-next': { label: 'Coming next', cls: 'soon' },
};

async function loadConnectors() {
  return fetchJson(`/connectors?client=${encodeURIComponent(state.activeClient)}`);
}

function accessLabel(access) {
  return access.includes('draft') ? 'Read + save drafts' : 'Read only';
}

/* ---------- Approvals: nothing is sent or published until you say yes ---------- */

const ACTION_STATUS = {
  pending: 'Waiting for your OK', running: 'Sending…', done: 'Sent', failed: 'Failed',
  scheduled: 'Scheduled', published: 'Published', cancelled: 'Cancelled',
  rejected: 'Rejected', expired: 'Expired',
};

async function refreshApprovalsCount() {
  const el = document.getElementById('approvals-count');
  if (!el) return;
  // Messages tab: messages still to answer plus Outbox items waiting for an OK.
  try {
    const client = encodeURIComponent(state.activeClient);
    const [data, inbox] = await Promise.all([
      fetchJson(`/actions?client=${client}`),
      fetchJson(`/inbox?client=${client}`).catch(() => ({ messages: [] })),
    ]);
    const n = data.actions.filter((a) => a.status === 'pending').length
      + (inbox.messages || []).filter((m) => m.status === 'new' || m.status === 'drafted').length;
    el.textContent = n;
    el.hidden = !n;
  } catch (err) { el.hidden = true; }
}

function postDashboard(url, body) {
  return fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'dashboard' },
    body: JSON.stringify(body),
  }).then(async (res) => {
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Something went wrong.');
    return data;
  });
}

/* ---------- Inbox ---------- */
// Messages people sent the business. reply-and-route says what each one is
// and who handles it, and drafts a reply; nothing is sent from here.
function messageTabs(active) {
  const tabs = [['/inbox', 'Inbox'], ['/approvals', 'Outbox'], ['/customers', 'Customers']];
  return `<nav class="sub-tabs" aria-label="Messages">${tabs.map(([route, label]) => `<a href="#${route}" class="sub-tab${route === active ? ' active' : ''}">${escapeHtml(label)}</a>`).join('')}</nav>`;
}

// WhatsApp post: who may get it, split into broadcast lists of 256 to save
// on the phone as contacts files. Loaded when the owner opens it.
document.addEventListener('toggle', (e) => {
  const d = e.target;
  if (!(d instanceof HTMLElement) || !d.classList.contains('post-bcast') || !d.open) return;
  loadBroadcastLists(d, '');
}, true);
async function loadBroadcastLists(d, tag) {
  const box = d.querySelector('.post-bcast-body');
  const client = state.activeClient;
  const taskId = (d.closest('[data-task]') || {}).dataset ? d.closest('[data-task]').dataset.task : '';
  let r;
  let sm;
  try {
    [r, { summary: sm }] = await Promise.all([fetchJson(`/customers/lists?client=${encodeURIComponent(client)}&tag=${encodeURIComponent(tag)}`), fetchJson(`/customers?client=${encodeURIComponent(client)}`)]);
  } catch (err) { box.textContent = err.message; return; }
  if (!sm.total) {
    box.innerHTML = '<p>No customer list yet. <a href="#/customers">Import your customers</a> (Excel or CSV) and mark who agreed to updates. Then this splits them into broadcast lists for you.</p>';
    return;
  }
  box.innerHTML = `
    ${sm.tags.length ? `<label class="brief-label">Send to <select class="bc-tag"><option value="">Everyone who agreed</option>${sm.tags.map((t) => `<option value="${escapeHtml(t.tag)}"${t.tag === tag ? ' selected' : ''}>Group: ${escapeHtml(t.tag)}</option>`).join('')}</select></label>` : ''}
    <p><b>${r.count}</b> ${r.count === 1 ? 'customer' : 'customers'} can get it${r.left.notAgreed || r.left.stopped ? ` (left out: ${r.left.notAgreed} not agreed yet, ${r.left.stopped} said STOP)` : ''}.</p>
    ${r.lists.length ? `
      <ol class="bc-lists">${r.lists.map((l) => `<li><b>List ${l.n}</b>: ${l.size} ${l.size === 1 ? 'person' : 'people'} (${escapeHtml(l.names.join(', '))}${l.size > l.names.length ? ', …' : ''})
        <a class="link-btn" href="/customers/lists/${l.n}.vcf?client=${encodeURIComponent(client)}&tag=${encodeURIComponent(tag)}" download>Download as phone contacts</a></li>`).join('')}</ol>
      <p class="post-hint">On your phone: open each file to save the contacts, then in WhatsApp Business tap ⋮ → New broadcast and pick that list's people. Broadcasts only reach people who saved your number too.</p>
      ${taskId ? `<button type="button" class="secondary-btn bc-sent">I sent it to all ${r.count}</button>` : ''}` : '<p class="post-hint"><a href="#/customers">Mark who agreed to updates</a> first.</p>'}`;
  const sel = box.querySelector('.bc-tag');
  if (sel) sel.addEventListener('change', () => loadBroadcastLists(d, sel.value));
  const sent = box.querySelector('.bc-sent');
  if (sent) sent.addEventListener('click', async () => {
    try {
      await postDashboard(`/plan/tasks/${encodeURIComponent(taskId)}/results`, { clientName: client, results: { views: r.count } });
      showToast(`Noted: sent to ${r.count}. Tick the post when it is out, and add replies and orders later.`, 'success');
      sent.disabled = true;
    } catch (err) { showToast(err.message, 'error'); }
  });
}

/* ---------- Customers: who may get a broadcast (customers.js) ---------- */
// listmonk-style list: each contact says whether they agreed to updates;
// STOP puts them on a do-not-send list. Nothing is sent from here: the
// list is split into WhatsApp broadcast lists of 256 to save on the phone.
const AGREED_LABEL = { yes: 'Agreed', no: 'Said no', unknown: 'Not asked yet' };
async function renderCustomers(view) {
  view.innerHTML = '<div class="empty-state">Loading customers...</div>';
  const client = state.activeClient;
  const data = await fetchJson(`/customers?client=${encodeURIComponent(client)}`);
  const sm = data.summary;
  let filter = '';
  view.innerHTML = `
    ${messageTabs('/customers')}
    <div class="hero hero-wide">
      <h1>Customers</h1>
      <p>Who may get your WhatsApp broadcasts and emails. Only people who agreed get them, and anyone who replies STOP goes on the do-not-send list by themselves. Nothing is sent from here: on a WhatsApp post, the list is split into broadcast lists of 256 to save on your phone.</p>
    </div>
    <section class="onboard-section">
      <p class="lib-health-line"><b>${sm.total}</b> customers · <b>${sm.agreed}</b> agreed to updates (${sm.whatsapp} on WhatsApp, ${sm.email} by email) · ${sm.unknown} not asked yet · ${sm.stopped} on the do-not-send list</p>
      ${sm.tags.length ? `<p class="onboard-hint">Groups: ${sm.tags.map((t) => `${escapeHtml(t.tag)} (${t.count})`).join(' · ')}</p>` : ''}
      <div class="lib-import-btns">
        <button type="button" class="secondary-btn" id="cu-imp">Import a customer list (Excel or CSV)</button>
        <button type="button" class="secondary-btn" id="cu-add-open">+ Add one customer</button>
      </div>
      <form id="cu-add" class="lib-imp" hidden>
        <div class="lib-match">
          <label class="brief-label">Name<input type="text" class="brief-input" id="cu-name" maxlength="100"></label>
          <label class="brief-label">Phone<input type="tel" class="brief-input" id="cu-phone" placeholder="e.g. 012-345 6789"></label>
          <label class="brief-label">Email<input type="email" class="brief-input" id="cu-email"></label>
          <label class="brief-label">Groups<input type="text" class="brief-input" id="cu-tags" placeholder="e.g. salon, ipoh"></label>
        </div>
        <label class="app-toggle"><input type="checkbox" id="cu-agreed"> <span>They agreed to get updates from us</span></label>
        <button type="submit" class="run-btn">Add</button>
      </form>
      <div id="cu-imp-panel" hidden></div>
    </section>
    <section class="onboard-section">
      <input type="search" class="brief-input" id="cu-search" placeholder="Find a name, number, email or group">
      <div class="lib-rows-wrap cu-table"><table class="lib-rows">
        <thead><tr><th>Name</th><th>Phone</th><th>Email</th><th>Groups</th><th>Updates</th><th></th></tr></thead>
        <tbody id="cu-body"></tbody>
      </table></div>
    </section>`;
  const body = document.getElementById('cu-body');
  const keyOf = (c) => c.phone || c.email;
  const draw = () => {
    const f = filter.toLowerCase();
    const rows = data.contacts.filter((c) => !f || [c.name, c.phone, c.email, c.tags.join(' ')].join(' ').toLowerCase().includes(f)).slice(0, 300);
    body.innerHTML = rows.map((c) => `
      <tr data-key="${escapeHtml(keyOf(c))}" class="${c.stopped ? 'is-skip' : ''}">
        <td>${escapeHtml(c.name)}</td><td>${c.phone ? `+${escapeHtml(c.phone)}` : ''}</td><td>${escapeHtml(c.email)}</td><td>${escapeHtml(c.tags.join(', '))}</td>
        <td>${c.stopped ? 'Do not send (said STOP)' : `<select class="cu-agreed" aria-label="Updates for ${escapeHtml(c.name || keyOf(c))}">${Object.entries(AGREED_LABEL).map(([k, v]) => `<option value="${k}"${c.agreed === k ? ' selected' : ''}>${v}</option>`).join('')}</select>`}</td>
        <td class="cu-acts">${c.stopped ? '<button type="button" class="link-btn cu-unstop">They asked again</button>' : '<button type="button" class="link-btn cu-stop">Do not send</button>'} <button type="button" class="link-btn cu-del">Delete</button></td>
      </tr>`).join('') || '<tr><td colspan="6">No customers yet. Import your list, or add one.</td></tr>';
  };
  draw();
  document.getElementById('cu-search').addEventListener('input', (e) => { filter = e.target.value; draw(); });
  const call = async (url, payload, msg) => {
    try { await postDashboard(url, { clientName: client, ...payload }); if (msg) showToast(msg, 'success'); renderCustomers(view); } catch (err) { showToast(err.message, 'error'); }
  };
  body.addEventListener('change', (e) => {
    const sel = e.target.closest('.cu-agreed');
    if (sel) call('/customers/update', { key: sel.closest('tr').dataset.key, changes: { agreed: sel.value } }, 'Saved.');
  });
  body.addEventListener('click', (e) => {
    const key = (e.target.closest('tr') || {}).dataset ? e.target.closest('tr').dataset.key : '';
    if (e.target.closest('.cu-stop')) call('/customers/update', { key, changes: { stopped: true } }, 'On the do-not-send list.');
    else if (e.target.closest('.cu-unstop')) call('/customers/update', { key, changes: { stopped: false, agreed: 'yes' } }, 'They get updates again.');
    else if (e.target.closest('.cu-del') && window.confirm('Delete this customer from the list?')) call('/customers/delete', { key }, 'Deleted.');
  });
  const addForm = document.getElementById('cu-add');
  document.getElementById('cu-add-open').addEventListener('click', () => { addForm.hidden = !addForm.hidden; });
  addForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const v = (id) => document.getElementById(id).value.trim();
    call('/customers/add', { contact: { name: v('cu-name'), phone: v('cu-phone'), email: v('cu-email'), tags: v('cu-tags'), agreed: document.getElementById('cu-agreed').checked ? 'yes' : 'unknown' } }, 'Added.');
  });
  document.getElementById('cu-imp').addEventListener('click', () => customerImport(document.getElementById('cu-imp-panel'), client, () => renderCustomers(view)));
}

// Customer list import: file, heading row and columns, check, import.
function customerImport(panel, client, reload) {
  panel.hidden = false;
  panel.innerHTML = `
    <div class="lib-imp">
      <h3>Import a customer list</h3>
      <p class="onboard-hint"><b>1.</b> Pick your Excel (.xlsx) or CSV file, for example contacts exported from your phone or a sheet of salon customers. It stays on this computer. Nothing is saved until you check it.</p>
      <input type="file" id="cu-file" accept=".xlsx,.csv">
      <div id="cu-steps"></div>
    </div>`;
  const steps = panel.querySelector('#cu-steps');
  panel.querySelector('#cu-file').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    steps.innerHTML = '<p class="onboard-hint">Reading the file…</p>';
    let read;
    try { read = await postDashboard('/customers/import/sheet', { clientName: client, name: file.name, data: await readFileBase64(file) }); } catch (err) { steps.innerHTML = `<p class="inbox-note">${escapeHtml(err.message)}</p>`; return; }
    let sheet = read.sheets[0];
    let header = sheet.header;
    let map = { ...sheet.columns };
    const opts = (sel) => `<option value="-1">(none)</option>${(sheet.rows[header] || []).map((h, i) => `<option value="${i}"${sel === i ? ' selected' : ''}>${escapeHtml(String(h || `Column ${i + 1}`))}</option>`).join('')}`;
    const drawMatch = () => {
      steps.innerHTML = `
        ${read.sheets.length > 1 ? `<label class="brief-label">Which sheet? <select id="cu-sh">${read.sheets.map((sh, i) => `<option value="${i}"${sh === sheet ? ' selected' : ''}>${escapeHtml(sh.name)}</option>`).join('')}</select></label>` : ''}
        <label class="brief-label"><b>2.</b> Which row has the headings?
          <select id="cu-hd">${sheet.rows.slice(0, 10).map((r, i) => `<option value="${i}"${i === header ? ' selected' : ''}>Row ${i + 1}: ${escapeHtml(r.filter(Boolean).slice(0, 5).join(' · ').slice(0, 80) || '(empty)')}</option>`).join('')}</select></label>
        <p class="onboard-hint"><b>3.</b> Which column is which? A phone or an email is needed for each customer.</p>
        <div class="lib-match">
          <label class="brief-label">Name<select data-k="name">${opts(map.name)}</select></label>
          <label class="brief-label">Phone<select data-k="phone">${opts(map.phone)}</select></label>
          <label class="brief-label">Email<select data-k="email">${opts(map.email)}</select></label>
          <label class="brief-label">Groups<select data-k="tags">${opts(map.tags)}</select></label>
          <label class="brief-label">Agreed to updates (yes/no)<select data-k="agreed">${opts(map.agreed)}</select></label>
        </div>
        <label class="app-toggle"><input type="checkbox" id="cu-all"> <span>Everyone in this file agreed to get updates from us (unless their row says no)</span></label>
        <label class="app-toggle"><input type="checkbox" id="cu-over"> <span>Update customers already in the list (same phone or email)</span></label>
        <button type="button" class="run-btn" id="cu-check">Check the list</button>
        <div id="cu-pre"></div>`;
      const sh = steps.querySelector('#cu-sh');
      if (sh) sh.addEventListener('change', () => { sheet = read.sheets[Number(sh.value)]; header = sheet.header; map = { ...sheet.columns }; drawMatch(); });
      steps.querySelector('#cu-hd').addEventListener('change', (ev) => { header = Number(ev.target.value); drawMatch(); });
      steps.querySelectorAll('.lib-match select').forEach((sel) => sel.addEventListener('change', () => { map[sel.dataset.k] = Number(sel.value); }));
      steps.querySelector('#cu-check').addEventListener('click', check);
    };
    const opt = () => ({ clientName: client, rows: sheet.rows, header, map, allAgreed: steps.querySelector('#cu-all').checked, overwrite: steps.querySelector('#cu-over').checked });
    const check = async () => {
      const out = steps.querySelector('#cu-pre');
      let p;
      try { p = await postDashboard('/customers/import/preview', opt()); } catch (err) { out.innerHTML = `<p class="inbox-note">${escapeHtml(err.message)}</p>`; return; }
      out.innerHTML = `
        <p class="onboard-hint"><b>4.</b> ${p.total} rows: ${p.added} new, ${p.existing} already in your list${p.stopped ? ` (${p.stopped} on the do-not-send list stay there)` : ''}, ${p.skipped} skipped with no phone or email. ${p.agreed} agreed to updates.${p.agreed ? '' : ' <b>Nobody here can get a broadcast yet</b>: tick "Everyone in this file agreed" only if they really did.'}</p>
        <div class="lib-rows-wrap"><table class="lib-rows"><thead><tr><th>Name</th><th>Phone</th><th>Email</th><th>Updates</th><th></th></tr></thead>
        <tbody>${p.sample.map((r) => `<tr class="${/skipped/.test(r.status) ? 'is-skip' : ''}"><td>${escapeHtml(r.name)}</td><td>${escapeHtml(r.phone)}</td><td>${escapeHtml(r.email)}</td><td>${escapeHtml(AGREED_LABEL[r.agreed])}</td><td>${escapeHtml(r.status)}</td></tr>`).join('')}</tbody></table></div>
        ${p.total > 100 ? `<p class="onboard-hint">Showing the first 100 of ${p.total}.</p>` : ''}
        <button type="button" class="run-btn" id="cu-go" ${p.added || (p.existing && opt().overwrite) ? '' : 'disabled'}>Import</button>`;
      out.querySelector('#cu-go').addEventListener('click', async () => {
        try {
          const r = await postDashboard('/customers/import', opt());
          showToast(`Imported: ${r.added} new, ${r.updated} updated${r.skipped ? `, ${r.skipped} skipped` : ''}.`, 'success');
          reload();
        } catch (err) { showToast(err.message, 'error'); }
      });
    };
    drawMatch();
  });
}

const INBOX_CHANNELS = ['WhatsApp', 'Email', 'Instagram DM', 'Facebook Messenger', 'LinkedIn message', 'Phone call', 'Website form', 'Other'];
const INBOX_STATUS = { new: 'New', drafted: 'Reply drafted', waiting: 'Waiting for your OK', replied: 'Replied', done: 'Done' };

// The Reply part of a reply-and-route draft.
function replyFromDraft(body) {
  const m = String(body || '').match(/^\s*\**Reply\**\s*:\s*\n?([\s\S]*?)(?=^\s*\**(?:Why|Watch out|Save to library)\**\s*:|$(?![\s\S]))/im);
  return m ? m[1].trim() : '';
}
function noteFromDraft(body, label) {
  const m = String(body || '').match(new RegExp(`^\\s*\\**${label}\\**\\s*:\\s*(.+)$`, 'im'));
  return m && !/^none\.?$/i.test(m[1].trim()) ? m[1].trim() : '';
}

async function renderInbox(view, opts = {}) {
  view.innerHTML = `<div class="empty-state">Loading your inbox...</div>`;
  const client = state.activeClient;
  const [{ messages, gmail, gmailReady }] = await Promise.all([
    fetchJson(`/inbox?client=${encodeURIComponent(client)}`),
    state.clients ? null : loadClients().catch(() => []),
  ]);
  const open = messages.filter((m) => m.status !== 'done');
  const done = messages.filter((m) => m.status === 'done');
  const when = (iso) => formatTimestamp(Date.parse(iso));

  const card = (m) => `
    <article class="inbox-card${m.urgency === 'high' ? ' is-urgent' : ''}" data-id="${escapeHtml(m.id)}">
      <header class="inbox-head">
        <div>
          <strong>${escapeHtml(m.from || 'Someone')}</strong>
          <span class="inbox-meta">${escapeHtml(m.channel)} · ${escapeHtml(when(m.receivedAt))}${m.subject ? ` · ${escapeHtml(m.subject)}` : ''}</span>
        </div>
        <span class="inbox-status s-${escapeHtml(m.status)}">${escapeHtml(INBOX_STATUS[m.status] || m.status)}</span>
      </header>
      <p class="inbox-text">${escapeHtml(m.text)}</p>
      ${m.type ? `<p class="inbox-route"><span class="inbox-chip">${escapeHtml(m.type)}</span>${m.urgency ? `<span class="inbox-chip u-${escapeHtml(m.urgency)}">${escapeHtml(m.urgency === 'high' ? 'Urgent' : m.urgency === 'low' ? 'Low priority' : 'Normal')}</span>` : ''}${m.handler ? `<span class="inbox-handler">Who handles it: ${escapeHtml(m.handler)}</span>` : ''}</p>` : ''}
      <div class="inbox-reply" hidden>
        <label class="brief-label" for="reply-${escapeHtml(m.id)}">Reply</label>
        <textarea class="brief-input inbox-reply-text" id="reply-${escapeHtml(m.id)}" rows="5"></textarea>
        <p class="inbox-note" hidden></p>
        <p class="inbox-how">${['gmail', 'whatsapp'].includes(m.source)
          ? 'How it goes out: <b>Send reply…</b> puts it in the Outbox. It is sent only when you approve it there.'
          : `How it goes out: copy the reply and send it yourself in ${escapeHtml(m.channel && m.channel !== 'Pasted' ? m.channel : 'the app it came from')}. Messages you pasted in can't be sent from here. Then click <b>Done, I replied myself</b>.`}</p>
        <div class="inbox-learn" hidden>
          <p class="inbox-learn-q"></p>
          <div class="inbox-learn-row">
            <input type="text" class="brief-input inbox-learn-a" maxlength="600" placeholder="Type the answer once. Future replies will use it.">
            <button type="button" class="secondary-btn inbox-learn-save">Save to library</button>
          </div>
        </div>
      </div>
      <div class="loading-state inbox-loading" hidden>Reading the message and drafting a reply<span class="dots"><span>.</span><span>.</span><span>.</span></span></div>
      <div class="approval-actions inbox-actions">
        <button type="button" class="run-btn inbox-draft">${m.draft ? 'Draft again' : 'Draft a reply'}</button>
        ${['gmail', 'whatsapp'].includes(m.source) && m.status !== 'waiting' && m.status !== 'replied' ? '<button type="button" class="confirm-btn inbox-send" hidden>Send reply…</button>' : ''}
        ${m.status === 'waiting' ? '<a class="secondary-btn" href="#/approvals">Open Outbox</a>' : ''}
        <button type="button" class="secondary-btn inbox-copy" hidden>Copy reply</button>
        ${m.status === 'done' ? '<button type="button" class="secondary-btn inbox-reopen">Open again</button>' : `<button type="button" class="secondary-btn inbox-done">${m.status === 'replied' ? 'Done' : 'Done, I replied myself'}</button>`}
        <button type="button" class="reject-btn inbox-delete">Delete</button>
      </div>
    </article>`;

  view.innerHTML = `
    ${messageTabs('/inbox')}
    <div class="hero hero-wide">
      <h1>Inbox</h1>
      <p>Messages people sent ${escapeHtml(clientLabel(client))}. For each one the assistant says what it is and who should handle it, and drafts a reply from your brand profile. Nothing is sent from here: you copy the reply, or send it through the Outbox once you approve it.</p>
    </div>
    <div class="inbox-sources">
      ${gmail
        ? '<button type="button" class="secondary-btn" id="ib-gmail">Check Gmail now</button><span class="inbox-meta" id="ib-gmail-note">New emails also come in by themselves every 15 minutes while this dashboard is open. Nothing in Gmail is marked read.</span>'
        : `<span class="inbox-meta">${gmailReady ? 'Gmail is set up: switch it on for this business in <a href="#/apps">Connected apps</a> to see emails here.' : 'Emails can come in here once Gmail is set up in <a href="#/apps">Connected apps</a>.'}</span>`}
    </div>
    <details class="inbox-add" ${messages.length ? '' : 'open'}>
      <summary>+ Add a message</summary>
      <form id="inbox-form" class="onboard-section" novalidate>
        <p class="onboard-hint">Paste a message you got anywhere: a WhatsApp chat, a DM, an email, notes from a call.</p>
        <div class="onboard-grid">
          <label class="brief-label">From <input type="text" id="ib-from" autocomplete="off" placeholder="e.g. Sarah, or Bright Hair Salon"></label>
          <label class="brief-label">Came in through
            <select id="ib-channel">${INBOX_CHANNELS.map((c) => `<option>${escapeHtml(c)}</option>`).join('')}</select>
          </label>
        </div>
        <label class="brief-label">The message <span class="onboard-required">*</span>
          <textarea class="brief-input" id="ib-text" rows="4" placeholder="Paste the message here"></textarea>
        </label>
        <div class="onboard-actions"><button type="submit" class="run-btn" id="ib-add">Add and draft a reply</button></div>
      </form>
    </details>
    <h2 class="approvals-h2">Open (${open.length})</h2>
    <div class="inbox-list">${open.map(card).join('') || '<div class="empty-state">No open messages.</div>'}</div>
    ${done.length ? `<details class="approvals-past"><summary>Done (${done.length})</summary><div class="inbox-list">${done.map(card).join('')}</div></details>` : ''}
  `;

  const show = (el, draftBody, replyText) => {
    const reply = replyText || replyFromDraft(draftBody);
    if (!reply) return;
    el.querySelector('.inbox-reply').hidden = false;
    el.querySelector('.inbox-reply-text').value = reply;
    el.querySelector('.inbox-copy').hidden = /^none\b/i.test(reply);
    const send = el.querySelector('.inbox-send');
    if (send) send.hidden = /^none\b/i.test(reply);
    const watch = noteFromDraft(draftBody, 'Watch out');
    const missing = noteFromDraft(draftBody, 'Save to library');
    const gaps = needsInText(reply).length;
    const note = el.querySelector('.inbox-note');
    note.textContent = [gaps ? `Fill in the ${gaps === 1 ? 'gap' : `${gaps} gaps`} in [brackets] before sending.` : '', watch ? `Watch out: ${watch}` : ''].filter(Boolean).join(' ');
    note.hidden = !note.textContent;
    // The library had no answer for part of this message: one box to add it.
    const learn = el.querySelector('.inbox-learn');
    if (missing && !/^none/i.test(missing)) {
      learn.hidden = false;
      learn.querySelector('.inbox-learn-q').textContent = `Your library has no answer for: ${missing}`;
      learn.dataset.question = missing;
    }
  };

  const draftReply = async (el) => {
    const id = el.dataset.id;
    const btn = el.querySelector('.inbox-draft');
    btn.disabled = true;
    el.querySelector('.inbox-loading').hidden = false;
    try {
      const out = await postDashboard(`/inbox/${encodeURIComponent(id)}/reply`, { clientName: client });
      showToast('Reply drafted. Check it before you send it.', 'success');
      state.history = null;
      await renderInbox(view);
      const fresh = view.querySelector(`.inbox-card[data-id="${CSS.escape(id)}"]`);
      if (fresh) { show(fresh, out.output, out.reply); fresh.scrollIntoView({ block: 'center' }); }
    } catch (err) {
      showToast(err.message || 'Could not draft a reply.', 'error');
      btn.disabled = false;
      el.querySelector('.inbox-loading').hidden = true;
    }
  };

  // Replies drafted earlier: read back from All drafts.
  messages.filter((m) => m.draft).forEach(async (m) => {
    const el = view.querySelector(`.inbox-card[data-id="${CSS.escape(m.id)}"]`);
    try { const d = await fetchJson(`/history/${encodeURIComponent(m.draft)}`); show(el, d.content); } catch (err) { /* draft deleted */ }
  });

  view.querySelectorAll('.inbox-card').forEach((el) => {
    const id = el.dataset.id;
    el.querySelector('.inbox-draft').addEventListener('click', () => draftReply(el));
    el.querySelector('.inbox-copy').addEventListener('click', (e) => copyText(el.querySelector('.inbox-reply-text').value, e.currentTarget));
    const sendBtn = el.querySelector('.inbox-send');
    if (sendBtn) sendBtn.addEventListener('click', async () => {
      const text = el.querySelector('.inbox-reply-text').value.trim();
      if (needsInText(text).length) { showToast('Fill in every gap in [brackets] first.', 'error'); return; }
      sendBtn.disabled = true;
      try {
        await postDashboard(`/inbox/${encodeURIComponent(id)}/send`, { clientName: client, text });
        showToast('Reply is waiting for your OK in the Outbox. Nothing is sent until you approve it.', 'success');
        refreshApprovalsCount();
        renderInbox(view);
      } catch (err) { showToast(err.message, 'error'); sendBtn.disabled = false; }
    });
    const setStatus = async (status, msg) => {
      try { await postDashboard(`/inbox/${encodeURIComponent(id)}/status`, { clientName: client, status }); showToast(msg, 'success'); renderInbox(view); } catch (err) { showToast(err.message, 'error'); }
    };
    const learnBtn = el.querySelector('.inbox-learn-save');
    if (learnBtn) learnBtn.addEventListener('click', async () => {
      const box = el.querySelector('.inbox-learn');
      const answer = el.querySelector('.inbox-learn-a').value.trim();
      if (!answer) { showToast('Type the answer first.', 'error'); return; }
      learnBtn.disabled = true;
      try {
        await postDashboard('/library/add', { clientName: client, section: 'answers', item: { question: box.dataset.question, answer } });
        box.innerHTML = '<p class="inbox-learn-q">Saved to your brand profile. Click <b>Draft again</b> to use it in this reply.</p>';
        showToast('Saved to your brand profile.', 'success');
      } catch (err) { showToast(err.message, 'error'); learnBtn.disabled = false; }
    });
    const doneBtn = el.querySelector('.inbox-done');
    if (doneBtn) doneBtn.addEventListener('click', () => setStatus('done', 'Moved to Done.'));
    const reopen = el.querySelector('.inbox-reopen');
    if (reopen) reopen.addEventListener('click', () => setStatus('new', 'Opened again.'));
    el.querySelector('.inbox-delete').addEventListener('click', async () => {
      if (!confirm('Delete this message from the Inbox?')) return;
      try { await postDashboard(`/inbox/${encodeURIComponent(id)}/delete`, { clientName: client }); showToast('Deleted.', 'success'); renderInbox(view); } catch (err) { showToast(err.message, 'error'); }
    });
  });

  // Gmail: checked when the page opens (the server asks Gmail at most once a
  // minute) and with the button.
  const checkGmail = async (fromButton) => {
    const btn = document.getElementById('ib-gmail');
    const note = document.getElementById('ib-gmail-note');
    if (!btn) return;
    btn.disabled = true;
    note.textContent = 'Checking Gmail…';
    try {
      const out = await postDashboard('/inbox/check-gmail', { clientName: client });
      if (out.added) {
        showToast(`${out.added} new email${out.added === 1 ? '' : 's'} in the Inbox.`, 'success');
        if (currentRoute() === '/inbox') renderInbox(view, { skipGmail: true });
        return;
      }
      note.textContent = out.skipped ? 'Checked less than a minute ago.' : 'No new emails.';
      if (fromButton) showToast('No new emails.', 'success');
    } catch (err) {
      note.textContent = err.message;
      if (fromButton) showToast(err.message, 'error');
    } finally {
      btn.disabled = false;
    }
  };
  const gmailBtn = document.getElementById('ib-gmail');
  if (gmailBtn) {
    gmailBtn.addEventListener('click', () => checkGmail(true));
    if (!opts.skipGmail) checkGmail(false);
  }

  document.getElementById('inbox-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const text = document.getElementById('ib-text').value.trim();
    if (!text) { showToast('Paste the message first.', 'error'); document.getElementById('ib-text').focus(); return; }
    const btn = document.getElementById('ib-add');
    btn.disabled = true;
    try {
      const { message } = await postDashboard('/inbox', {
        clientName: client, text, from: document.getElementById('ib-from').value, channel: document.getElementById('ib-channel').value,
      });
      await renderInbox(view);
      const el = view.querySelector(`.inbox-card[data-id="${CSS.escape(message.id)}"]`);
      if (el) { el.scrollIntoView({ block: 'center' }); draftReply(el); }
    } catch (err) {
      showToast(err.message, 'error');
      btn.disabled = false;
    }
  });
}

async function renderApprovals(view) {
  view.innerHTML = `<div class="empty-state">Loading approvals...</div>`;
  const business = clientLabel(state.activeClient);
  const [data, log] = await Promise.all([
    fetchJson(`/actions?client=${encodeURIComponent(state.activeClient)}`),
    fetchJson(`/actions/log?client=${encodeURIComponent(state.activeClient)}`).catch(() => []),
  ]);
  const waiting = data.actions.filter((a) => a.status === 'pending');
  // Approved posts pendpost will publish later, and ones it couldn't post.
  const scheduled = data.actions.filter((a) => a.status === 'scheduled' || (a.status === 'failed' && a.connector === 'pendpost' && a.updatedAt));
  const decided = data.actions.filter((a) => !waiting.includes(a) && !scheduled.includes(a));
  const pp = data.pendpost || {};
  const when = (iso) => formatTimestamp(Date.parse(iso));

  const card = (a) => `
    <div class="approval-card" data-id="${escapeHtml(a.id)}">
      <div class="approval-head">
        <div>
          <h3>${escapeHtml(a.summary || a.action)}</h3>
          <div class="approval-meta">For ${escapeHtml(business)} · ${a.source === 'owner' ? 'Prepared by you' : 'Prepared by the assistant'} · ${escapeHtml(a.connectorName || a.connector)} · prepared ${escapeHtml(when(a.createdAt))}${a.status === 'pending' ? ` · expires ${escapeHtml(when(a.expiresAt))}` : ''}</div>
        </div>
        <span class="approval-status s-${escapeHtml(a.status)}">${escapeHtml(ACTION_STATUS[a.status] || a.status)}</span>
      </div>
      ${a.draft ? `<a class="approval-draft-link" href="#/history?open=${encodeURIComponent(a.draft)}">Open the draft this came from</a>` : ''}
      <div class="approval-preview-label">Exactly what will go out</div>
      <pre class="approval-preview">${escapeHtml(a.preview)}</pre>
      ${a.warnings && a.warnings.length ? `
        <div class="approval-warnings">
          <strong>Brand check</strong>
          <ul>${a.warnings.map((w) => `<li>${escapeHtml(w)}</li>`).join('')}</ul>
        </div>` : (a.status === 'pending' ? '<div class="approval-ok">Brand check: nothing flagged.</div>' : '')}
      ${a.result ? `<div class="approval-result">${escapeHtml(a.result)}</div>` : ''}
      ${a.decidedAt ? `<div class="approval-meta">${escapeHtml(a.status === 'rejected' ? 'Rejected' : 'Approved')} by ${escapeHtml(a.decidedBy || 'owner')} · ${escapeHtml(when(a.decidedAt))}</div>` : ''}
      ${a.status === 'pending' ? `
        <div class="approval-actions">
          <button type="button" class="approve-btn" data-step="ask">Approve…</button>
          <button type="button" class="reject-btn">Reject</button>
        </div>
        <div class="approval-confirm" hidden>
          ${a.warnings && a.warnings.length ? `<label class="approval-ack"><input type="checkbox" class="ack-box"> I've read the brand check and still want to send this.</label>` : ''}
          ${a.signOff ? `<label class="approval-ack signoff-ack"><input type="checkbox" class="signoff-box"> ${escapeHtml(a.signOff)}</label>` : ''}
          <p>${a.connector === 'pendpost' ? (pp.mode === 'mock' ? 'Mock mode: nothing goes live. You can cancel it until then.' : 'It will be posted for real at its time. You can cancel it until then.') : "This will be sent for real. It can't be undone."}</p>
          <div class="approval-actions">
            <button type="button" class="confirm-btn">${a.connector === 'pendpost' ? 'Yes, schedule it' : 'Yes, send it now'}</button>
            <button type="button" class="cancel-btn">Cancel</button>
          </div>
        </div>` : ''}
      ${(a.status === 'scheduled' || (a.status === 'failed' && a.updatedAt)) && a.connector === 'pendpost' ? `
        <div class="approval-actions sched-actions">
          <button type="button" class="secondary-btn resched-toggle">${a.status === 'failed' ? 'Try again at a new time' : 'Change time'}</button>
          <button type="button" class="reject-btn cancel-post-btn">Cancel post</button>
        </div>
        <div class="resched-box" hidden>
          <label class="brief-label">New time
            <input type="datetime-local" class="resched-time" value="${escapeHtml(toLocalInput(Date.now() + 24 * 3600 * 1000))}">
          </label>
          <button type="button" class="run-btn resched-go">Move it</button>
        </div>` : ''}
    </div>`;

  view.innerHTML = `
    ${messageTabs('/approvals')}
    <div class="hero hero-wide">
      <h1>Outbox</h1>
      <p>Anything a connected app would post or send waits here for your OK. Scheduled posts stay here until they go out. Anything not approved within 72 hours expires. Posts you copy and post yourself don't come here.</p>
      ${pp.enabled ? `<p class="pp-mode pp-${escapeHtml(pp.mode)}">pendpost: ${pp.mode === 'mock' ? 'MOCK (simulated, nothing goes live)' : 'LIVE (posts for real)'}${pp.allowed ? '' : ` · ${escapeHtml(pp.reason || '')}`}</p>` : ''}
    </div>
    <div class="approval-pause ${data.paused ? 'is-paused' : ''}">
      <div>
        <strong>${data.paused ? 'Sending is paused' : 'Sending is on'}</strong>
        <span>${data.paused ? 'Nothing can be approved or sent for any business until you resume.' : 'Pause stops every approval and send at once, for all businesses.'}</span>
      </div>
      <button type="button" id="pause-toggle">${data.paused ? 'Resume sending' : 'Pause all sending'}</button>
    </div>
    <h2 class="approvals-h2">Waiting for your OK <span class="approvals-n">(${waiting.length})</span></h2>
    <div class="approvals-list">${waiting.map(card).join('') || '<div class="empty-state">Nothing is waiting for your OK.</div>'}</div>
    ${scheduled.length ? `<h2 class="approvals-h2">Scheduled <span class="approvals-n">(${scheduled.length})</span></h2><div class="approvals-list">${scheduled.map(card).join('')}</div>` : ''}
    ${decided.length ? `<details class="approvals-past"><summary>Decided <span class="approvals-n">(${decided.length})</span></summary><div class="approvals-list">${decided.map(card).join('')}</div></details>` : ''}
    <details class="approvals-past">
      <summary>Activity log <span class="approvals-n">(${log.length})</span></summary>
      <div class="table-scroll" tabindex="0" role="region" aria-label="Activity log">
        <table class="activity-table">
          <thead><tr><th>Time</th><th>Event</th><th>Made with</th><th>App</th><th>What</th><th>By</th><th>Result</th></tr></thead>
          <tbody>${log.map((e) => `<tr><td>${escapeHtml(formatTimestamp(Date.parse(e.time)))}</td><td>${escapeHtml(e.event)}</td><td>${escapeHtml(e.skill ? toLabel(e.skill) : '')}</td><td>${escapeHtml(e.connector || '')}</td><td>${escapeHtml(e.summary || '')}</td><td>${escapeHtml(e.by || '')}</td><td>${escapeHtml(e.result || '')}</td></tr>`).join('') || '<tr><td colspan="7">No activity yet.</td></tr>'}</tbody>
        </table>
      </div>
    </details>
  `;

  document.getElementById('pause-toggle').addEventListener('click', async () => {
    try {
      await postDashboard('/actions/pause', { paused: !data.paused });
      showToast(data.paused ? 'Sending resumed.' : 'All sending paused.', 'success');
      renderApprovals(view);
    } catch (err) { showToast(err.message, 'error'); }
  });

  view.querySelectorAll('.approval-card').forEach((el) => {
    const id = el.dataset.id;
    const confirmBox = el.querySelector('.approval-confirm');
    const decide = async (decision) => {
      const ack = el.querySelector('.ack-box');
      const signOff = el.querySelector('.signoff-box');
      try {
        const out = await postDashboard(`/actions/${encodeURIComponent(id)}/decide`, {
          decision, confirm: true, acknowledgeWarnings: Boolean(ack && ack.checked), signedOff: Boolean(signOff && signOff.checked),
        });
        const a = out.action;
        showToast(a.status === 'done' ? 'Sent.' : a.status === 'scheduled' ? 'Scheduled. pendpost posts it at its time.' : a.status === 'rejected' ? 'Rejected. Nothing was sent.' : `Not sent: ${a.result || a.status}`, a.status === 'failed' ? 'error' : 'success');
      } catch (err) { showToast(err.message, 'error'); }
      refreshApprovalsCount();
      renderApprovals(view);
    };
    const approveBtn = el.querySelector('.approve-btn');
    if (approveBtn) approveBtn.addEventListener('click', () => { confirmBox.hidden = false; approveBtn.disabled = true; });
    const cancel = el.querySelector('.cancel-btn');
    if (cancel) cancel.addEventListener('click', () => { confirmBox.hidden = true; approveBtn.disabled = false; });
    const confirmBtn = el.querySelector('.confirm-btn');
    if (confirmBtn) confirmBtn.addEventListener('click', () => {
      const ack = el.querySelector('.ack-box');
      if (ack && !ack.checked) { fieldError(ack, 'Tick the box to confirm you read the brand check.'); return; }
      const signOff = el.querySelector('.signoff-box');
      if (signOff && !signOff.checked) { fieldError(signOff, 'Tick the sign-off box first.'); return; }
      confirmBtn.disabled = true;
      decide('approve');
    });
    const reject = el.querySelector('.reject-btn:not(.cancel-post-btn)');
    if (reject) reject.addEventListener('click', () => decide('reject'));
    // Scheduled pendpost posts: cancel, or move to a new time.
    const cancelPost = el.querySelector('.cancel-post-btn');
    if (cancelPost) {
      cancelPost.addEventListener('click', async () => {
        if (cancelPost.dataset.armed !== '1') { cancelPost.dataset.armed = '1'; cancelPost.textContent = 'Click again to cancel it'; return; }
        cancelPost.disabled = true;
        try {
          await postDashboard(`/actions/${encodeURIComponent(id)}/cancel`, { confirm: true });
          showToast('Cancelled. Nothing will be posted.', 'success');
        } catch (err) { showToast(err.message, 'error'); }
        renderApprovals(view);
      });
    }
    const reschedToggle = el.querySelector('.resched-toggle');
    if (reschedToggle) {
      reschedToggle.addEventListener('click', () => { el.querySelector('.resched-box').hidden = false; });
      el.querySelector('.resched-go').addEventListener('click', async (e) => {
        const value = el.querySelector('.resched-time').value;
        if (!value) { showToast('Pick a new time.', 'error'); return; }
        e.target.disabled = true;
        try {
          await postDashboard(`/actions/${encodeURIComponent(id)}/reschedule`, { confirm: true, scheduledAt: new Date(value).toISOString() });
          showToast('Moved to the new time.', 'success');
        } catch (err) { showToast(err.message, 'error'); e.target.disabled = false; return; }
        renderApprovals(view);
      });
    }
  });
  refreshApprovalsCount();
}

async function renderApps(view) {
  view.innerHTML = `<div class="empty-state">Loading apps...</div>`;
  const [apps, sched] = await Promise.all([loadConnectors(), loadScheduleStatus()]);
  const business = clientLabel(state.activeClient);

  view.innerHTML = `
    ${businessTabs('/apps')}
    <div class="hero hero-wide">
      <h1>Connected apps</h1>
      <p>Switch an app on and the assistant can read your real numbers, messages and designs for ${escapeHtml(business)}. Apps can never post, send or spend money on their own: anything that goes out waits for your OK in the Outbox.</p>
    </div>
    <div class="apps-list" id="apps-list">
      ${apps.map((a) => {
        const st = APP_STATUS[a.status] || APP_STATUS['coming-next'];
        const skills = Object.entries(a.skills);
        return `
          <article class="app-card" data-app="${escapeHtml(a.id)}">
            <div class="app-head">
              <div>
                <h2>${escapeHtml(a.name)}</h2>
                <p class="app-summary">${escapeHtml(a.summary || '')}</p>
              </div>
              <span class="app-status ${st.cls}">${st.label}</span>
            </div>
            ${a.status === 'ready' ? `
              <label class="app-toggle">
                <input type="checkbox" class="app-link" id="app-link-${escapeHtml(a.id)}" data-app="${escapeHtml(a.id)}" ${a.linked ? 'checked' : ''}>
                <span>Use for ${escapeHtml(business)}</span>
              </label>` : ''}
            ${a.id === 'pendpost' && sched.enabled ? `<p class="pp-mode pp-${escapeHtml(sched.mode)}">${sched.mode === 'mock' ? 'MOCK: simulated, nothing goes live. Any business can try it.' : `LIVE: posts for real. Only ${escapeHtml(sched.liveBusiness || 'Pixel & Co.')} can schedule.`}${sched.allowed ? '' : ` ${escapeHtml(sched.reason || '')}`}</p>` : ''}
            ${a.id === 'pendpost' ? '<p class="app-summary">Switch it on, then use Schedule… on a post that is ready.</p>' : ''}
            ${(a.tokens || []).map((t) => `<p class="app-token app-token-${escapeHtml(t.level)}">${escapeHtml(t.text)}</p>`).join('')}
            ${a.missing.length ? `<p class="app-missing">Still needed: ${escapeHtml(a.missing.join(', '))}</p>` : ''}
            ${a.status !== 'ready' && a.setup.length ? `
              <details class="app-setup">
                <summary>How to set it up</summary>
                <ol>${a.setup.map((step) => `<li>${escapeHtml(step)}</li>`).join('')}</ol>
              </details>` : ''}
            ${a.status === 'ready' ? `
              <div class="app-actions">
                <button type="button" class="secondary-btn app-test" data-app="${escapeHtml(a.id)}">Check it works</button>
                <span class="app-test-result" id="app-test-${escapeHtml(a.id)}" aria-live="polite"></span>
              </div>` : ''}
            ${skills.length || a.credit ? `
              <details class="app-setup app-tech">
                <summary>Technical details</summary>
                ${skills.length ? `<div class="app-skills">
                  <span class="app-skills-label">Tools that use it</span>
                  ${skills.map(([skill, access]) => `<span class="app-skill" title="${escapeHtml(accessLabel(access))}">${escapeHtml(toLabel(skill))} · ${escapeHtml(accessLabel(access))}</span>`).join('')}
                </div>` : ''}
                ${a.credit ? `<p class="app-credit">${escapeHtml(a.credit)}</p>` : ''}
              </details>` : ''}
          </article>`;
      }).join('')}
    </div>
  `;

  view.querySelectorAll('.app-link').forEach((box) => {
    box.addEventListener('change', async () => {
      box.disabled = true;
      try {
        const res = await fetch(`/connectors/${encodeURIComponent(box.dataset.app)}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ clientName: state.activeClient, linked: box.checked }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Could not change this app.');
        state.scheduleStatus = null;
        showToast(box.checked ? `Switched on for ${business}.` : `Switched off for ${business}.`, 'success');
      } catch (err) {
        box.checked = !box.checked;
        showToast(err.message, 'error');
      } finally {
        box.disabled = false;
      }
    });
  });

  view.querySelectorAll('.app-test').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const out = document.getElementById(`app-test-${btn.dataset.app}`);
      btn.disabled = true;
      out.className = 'app-test-result';
      out.textContent = 'Checking — this can take up to a minute...';
      try {
        const res = await fetch(`/connectors/${encodeURIComponent(btn.dataset.app)}/test`, { method: 'POST' });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'The check failed.');
        out.classList.add(data.ok ? 'ok' : 'bad');
        out.textContent = data.ok ? `Connected. ${data.summary}` : `Started, but no data came back. ${data.summary}`;
      } catch (err) {
        out.classList.add('bad');
        out.textContent = err.message;
      } finally {
        btn.disabled = false;
      }
    });
  });
}

/* ---------- Edit my profile ---------- */

// Jump within a page without touching the hash (the router owns it).
document.addEventListener('click', (e) => {
  const j = e.target.closest('[data-jump]');
  if (!j) return;
  const el = document.getElementById(j.dataset.jump);
  if (el) { e.preventDefault(); el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
});

async function renderProfile(view, { focus = '' } = {}) {
  view.innerHTML = `<div class="empty-state">Loading profile...</div>`;
  const client = state.activeClient;
  const [profile, kind] = await Promise.all([fetchJson(`/profile?client=${encodeURIComponent(client)}`), loadBusinessType(client)]);
  let savedText = profile.brandMd.trim();

  view.innerHTML = `
    ${businessTabs('/profile')}
    <div class="page-head">
      <div>
        <div class="ds-eyebrow">Brand profile</div>
        <h1 class="page-title">${escapeHtml(profile.label)}</h1>
        <p class="page-sub">Every draft reads this first. Nothing changes until you save.</p>
      </div>
    </div>
    <nav class="jump-chips" aria-label="On this page">
      <button type="button" class="chip-btn" data-jump="pf-voice">${licon('audio-lines', 15)} Voice</button>
      <button type="button" class="chip-btn" data-jump="pf-know">${licon('book-open-check', 15)} What we know</button>
      <a class="chip-btn" href="#/shop">${licon('store', 15)} Shop</a>
      <button type="button" class="chip-btn" data-jump="pf-kind-sec">${licon('building-2', 15)} Kind of business</button>
      <button type="button" class="chip-btn" data-jump="pf-ai">${licon('sparkles', 15)} Improve with AI</button>
    </nav>
    <div class="onboard-form profile-form">
      <div class="onboard-section onboard-review" id="pf-voice">
        <h2 id="pf-brand-title">${licon('audio-lines', 20)} How your business sounds</h2>
        <div class="brand-card" id="pf-brand-card"></div>
        <details class="brand-edit" id="pf-brand-edit">
          <summary>Change the wording</summary>
          <p class="onboard-hint">Lines starting with # are headings and lines starting with - are points.</p>
          <textarea class="brief-input" id="pf-brand" aria-labelledby="pf-brand-title"></textarea>
        </details>
        <div class="onboard-actions">
          <button type="button" class="run-btn" id="pf-save" disabled>${licon('check', 16)} Save</button>
          <button type="button" class="secondary-btn" id="pf-reset" disabled>${licon('undo-2', 16)} Undo</button>
        </div>
      </div>

      <section class="know-wrap" id="pf-know">
        <h2 class="know-h">${licon('book-open-check', 22)} What we know</h2>
        <p class="onboard-hint">Facts, contacts and answers drafts may use as written. Anything missing shows as [NEED: ...], never a guess.</p>
        <div id="pf-know-host"></div>
      </section>

      <div class="onboard-section" id="pf-kind-sec">
        <h2>${licon('building-2', 20)} Kind of business</h2>
        <p class="onboard-hint">Sets the choices on Home and who drafts are written for. For a company, someone ticks a sign-off box before anything goes out.</p>
        <fieldset class="onboard-kind" id="pf-kind">
          <legend class="visually-hidden">Kind of business</legend>
          ${ONBOARD_KINDS.map((k) => `
            <label class="kind-option"><input type="radio" name="pf-kind" value="${k.value}"${kind.type === k.value ? ' checked' : ''}>
              <span><strong>${escapeHtml(k.label)}</strong><small>${escapeHtml(k.hint)}</small></span>
            </label>`).join('')}
          <label class="need-save" id="pf-listed-wrap"${kind.type === 'company' ? '' : ' hidden'}><input type="checkbox" id="pf-listed"${kind.listed ? ' checked' : ''}> Listed on Bursa Malaysia</label>
        </fieldset>
        <button type="button" class="secondary-btn" id="pf-kind-save" disabled>Save kind of business</button>
      </div>

      <div class="onboard-section" id="pf-ai">
        <h2>${licon('sparkles', 20)} Improve with AI</h2>
        <p class="onboard-hint">Fill in at least one. The AI suggests an updated profile for you to review — it never saves on its own.</p>
        <label class="brief-label">A post you liked, and why
          <textarea class="brief-input" id="pf-liked" rows="3"></textarea>
        </label>
        <label class="brief-label">A post you disliked, and why
          <textarea class="brief-input" id="pf-disliked" rows="3"></textarea>
        </label>
        <label class="brief-label">What do you want to change?
          <input type="text" id="pf-notes" autocomplete="off" placeholder="e.g. less formal, shorter sentences, stop using emoji">
        </label>
        <div class="onboard-actions">
          <button type="button" class="run-btn" id="pf-refine">Suggest changes</button>
        </div>
        <div class="loading-state" id="pf-loading" hidden>
          Suggesting changes — this can take up to two minutes<span class="dots"><span>.</span><span>.</span><span>.</span></span>
        </div>
      </div>

      <div class="onboard-section onboard-review" id="pf-suggestion" hidden>
        <h2>Suggested profile</h2>
        <div class="onboard-notes" id="pf-summary"></div>
        <textarea class="brief-input" id="pf-suggested"></textarea>
        <div class="onboard-actions" style="margin-top:12px">
          <button type="button" class="run-btn" id="pf-use">Use this version</button>
          <button type="button" class="secondary-btn" id="pf-discard">Discard</button>
        </div>
      </div>
    </div>
  `;

  let savedKind = JSON.stringify(kind);
  const kindNow = () => {
    const type = view.querySelector('input[name="pf-kind"]:checked').value;
    return { type, listed: type === 'company' && document.getElementById('pf-listed').checked };
  };
  const kindSave = document.getElementById('pf-kind-save');
  document.getElementById('pf-kind').addEventListener('change', () => {
    document.getElementById('pf-listed-wrap').hidden = kindNow().type !== 'company';
    kindSave.disabled = JSON.stringify(kindNow()) === savedKind;
  });
  kindSave.addEventListener('click', async () => {
    kindSave.disabled = true;
    try {
      const res = await fetch('/business-type', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clientName: client, ...kindNow() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not save.');
      savedKind = JSON.stringify(data);
      showToast('Saved. Home shows the choices for this kind of business.', 'success');
    } catch (err) {
      showToast(err.message || 'Something went wrong.', 'error');
      kindSave.disabled = false;
    }
  });

  const editor = document.getElementById('pf-brand');
  const saveBtn = document.getElementById('pf-save');
  const resetBtn = document.getElementById('pf-reset');
  editor.value = savedText;
  const syncDirty = () => {
    const dirty = editor.value.trim() !== savedText;
    saveBtn.disabled = !dirty;
    resetBtn.disabled = !dirty;
    document.getElementById('pf-brand-card').innerHTML = brandCardHtml(editor.value);
  };
  syncDirty();
  editor.addEventListener('input', syncDirty);

  const knowHost = document.getElementById('pf-know-host');
  renderLibrary(knowHost).then(() => {
    if (focus === 'know') document.getElementById('pf-know').scrollIntoView({ block: 'start' });
  }).catch((err) => { knowHost.innerHTML = `<p class="inbox-note">${escapeHtml(err.message)}</p>`; });

  resetBtn.addEventListener('click', () => {
    editor.value = savedText;
    syncDirty();
  });

  saveBtn.addEventListener('click', async () => {
    const brandMd = editor.value.trim();
    if (!brandMd) {
      showToast('Your brand profile is empty.', 'error');
      return;
    }
    saveBtn.disabled = true;
    try {
      const res = await fetch('/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clientName: client, brandMd }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not save your profile.');
      savedText = brandMd;
      syncDirty();
      showToast('Profile saved. New drafts will use it.', 'success');
    } catch (err) {
      showToast(err.message || 'Something went wrong.', 'error');
      syncDirty();
    }
  });

  document.getElementById('pf-refine').addEventListener('click', async () => {
    const likedExample = document.getElementById('pf-liked').value.trim();
    const dislikedExample = document.getElementById('pf-disliked').value.trim();
    const notes = document.getElementById('pf-notes').value.trim();
    if (!likedExample && !dislikedExample && !notes) {
      showToast('Add a post you liked or disliked, or say what you want to change.', 'error');
      return;
    }
    const refineBtn = document.getElementById('pf-refine');
    const loading = document.getElementById('pf-loading');
    refineBtn.disabled = true;
    refineBtn.classList.add('pulsing');
    loading.hidden = false;
    try {
      const res = await fetch('/profile/refine', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clientName: client, brandMd: editor.value, likedExample, dislikedExample, notes }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not suggest changes.');
      document.getElementById('pf-summary').textContent = data.summary || 'No summary.';
      document.getElementById('pf-suggested').value = data.brandMd;
      document.getElementById('pf-suggestion').hidden = false;
      document.getElementById('pf-suggestion').scrollIntoView({ behavior: 'smooth' });
    } catch (err) {
      showToast(err.message || 'Something went wrong.', 'error');
    } finally {
      refineBtn.disabled = false;
      refineBtn.classList.remove('pulsing');
      loading.hidden = true;
    }
  });

  document.getElementById('pf-use').addEventListener('click', () => {
    editor.value = document.getElementById('pf-suggested').value.trim();
    document.getElementById('pf-suggestion').hidden = true;
    syncDirty();
    document.getElementById('pf-brand-card').scrollIntoView({ behavior: 'smooth' });
    showToast('Suggestion put into your profile. Read it, then click Save profile.', 'success');
  });

  document.getElementById('pf-discard').addEventListener('click', () => {
    document.getElementById('pf-suggestion').hidden = true;
  });
}

/* ---------- Skill panel ---------- */

let activeSkill = null;

// "Build on an earlier draft": this skill's drafts for this business, or
// every skill's when "Show other skills' drafts" is ticked. Each row shows
// what the draft was about (the owner's brief) and when it was made.
function renderReferenceList() {
  const listEl = document.getElementById('ref-list');
  if (!listEl || !activeSkill) return;
  const showOther = document.getElementById('ref-show-other').checked;
  const selected = document.getElementById('panel-reference').value;
  const drafts = (state.referenceDrafts || [])
    .filter((h) => showOther || h.skillName === activeSkill.skillName)
    .slice(0, showOther ? 30 : 20);
  if (selected && !drafts.some((h) => h.filename === selected)) {
    document.getElementById('panel-reference').value = '';
  }
  const current = document.getElementById('panel-reference').value;
  const none = `
    <div class="ref-item">
      <label class="ref-pick"><input type="radio" name="ref-pick" value=""${current ? '' : ' checked'}> <span class="ref-topic">None</span></label>
    </div>`;
  const rows = drafts.map((h) => {
    const topic = h.title || toLabel(h.skillName);
    const meta = showOther ? `${toLabel(h.skillName)} · ${formatTimestamp(h.timestamp)}` : formatTimestamp(h.timestamp);
    return `
    <div class="ref-item" data-file="${escapeHtml(h.filename)}">
      <label class="ref-pick" title="Use this draft"><input type="radio" name="ref-pick" value="${escapeHtml(h.filename)}"${h.filename === current ? ' checked' : ''} aria-label="Use this draft"></label>
      <button type="button" class="ref-toggle" aria-haspopup="dialog" title="Open this draft">
        <span class="ref-text">
          <span class="ref-topic">${h.starred ? '<span class="ref-star" aria-label="Starred">★</span> ' : ''}${escapeHtml(topic)}</span>
          <span class="ref-meta">${escapeHtml(meta)}</span>
        </span>
        <span class="ref-chevron" aria-hidden="true">›</span>
      </button>
    </div>`;
  });
  const empty = drafts.length ? '' : `<div class="ref-empty">${showOther
    ? `No earlier drafts for ${escapeHtml(clientLabel(state.activeClient))} yet.`
    : `No earlier ${escapeHtml(toLabel(activeSkill.skillName))} drafts for ${escapeHtml(clientLabel(state.activeClient))} yet.`}</div>`;
  listEl.innerHTML = none + rows.join('') + empty;
}

// Opening a reference draft shows it in a centred pop-up over the page:
// topic, skill and date, the full draft, and "Use this draft".
async function openReferenceModal(filename) {
  const h = (state.referenceDrafts || []).find((d) => d.filename === filename);
  if (!h) return;
  const modal = document.getElementById('ref-modal');
  modal.dataset.file = filename;
  document.getElementById('ref-modal-title').textContent = h.title || toLabel(h.skillName);
  document.getElementById('ref-modal-meta').textContent = `${h.starred ? '★ Starred · ' : ''}${toLabel(h.skillName)} · ${formatTimestamp(h.timestamp)}`;
  const briefEl = document.getElementById('ref-modal-brief');
  briefEl.textContent = h.brief ? `You asked: ${h.brief}` : '';
  briefEl.hidden = !h.brief;
  const textEl = document.getElementById('ref-modal-text');
  const cache = state.refDetails || (state.refDetails = {});
  textEl.textContent = cache[filename] === undefined ? 'Loading draft…' : cache[filename];
  modal.hidden = false;
  if (state.releaseRefModal) state.releaseRefModal();
  state.releaseRefModal = trapDialog(modal.querySelector('.ref-modal-box'), { onEscape: closeReferenceModal, initialFocus: '#ref-modal-close' });
  if (cache[filename] === undefined) {
    try {
      cache[filename] = (await fetchJson(`/history/${encodeURIComponent(filename)}`)).content.trim();
    } catch (err) {
      cache[filename] = 'Could not load this draft.';
    }
    if (modal.dataset.file === filename) textEl.textContent = cache[filename];
  }
}

function closeReferenceModal() {
  const modal = document.getElementById('ref-modal');
  modal.hidden = true;
  if (state.releaseRefModal) { state.releaseRefModal(); state.releaseRefModal = null; }
  const back = document.querySelector(`#ref-list .ref-item[data-file="${CSS.escape(modal.dataset.file || '')}"] .ref-toggle`);
  if (back) back.focus();
}

const LADDER_LABELS = { 'human-led': 'Human-led', 'human-assisted': 'Human-assisted', 'fully-autonomous': 'Fully autonomous' };
const LADDER_KEYS = Object.keys(LADDER_LABELS);

function parseLadder(raw) {
  if (!raw) return [];
  const rungs = [];
  const re = /-\s*\*\*(Human-led|Human-assisted|Fully autonomous)\*\*[^:]*:\s*([\s\S]*?)(?=\n-\s*\*\*|$)/g;
  let m;
  while ((m = re.exec(raw))) {
    rungs.push({ label: m[1], text: m[2].replace(/\s+/g, ' ').trim() });
  }
  return rungs;
}

// opts: { reference: draft filename to build on, brief: text to start the
// brief with, taskId: weekly-plan task this run is for }.
async function openSkillPanel(skillName, opts = {}) {
  const skills = await loadSkills();
  const skill = skills.find((s) => s.skillName === skillName);
  if (!skill) return;
  // One tool opened from another (a Next chip): remember where we were, so
  // Back reopens that tool with its draft. A fresh open starts a new trail.
  const panelOpen = document.getElementById('skill-overlay').classList.contains('open');
  if (!panelOpen) state.panelStack = [];
  else if (activeSkill && !opts.fromBack) {
    (state.panelStack = state.panelStack || []).push({
      skillName: activeSkill.skillName,
      opts: state.panelOpts || {},
      brief: document.getElementById('panel-brief').value,
      filename: panelDraft.filename,
      stage: panelDraft.stage,
    });
  }
  state.panelOpts = opts;
  const backBtn = document.getElementById('panel-back');
  const prevPanel = (state.panelStack || [])[(state.panelStack || []).length - 1];
  backBtn.hidden = !prevPanel;
  backBtn.innerHTML = prevPanel ? `${icon('chevron-left', 16)}<span>Back to ${escapeHtml(toLabel(prevPanel.skillName))}</span>` : '';
  activeSkill = skill;
  state.panelTaskId = opts.taskId || '';
  state.panelTaskTopic = opts.taskTopic || '';

  document.getElementById('panel-domain-badge').textContent = domainShort(skill.domain);
  document.getElementById('panel-skill-name').textContent = toLabel(skill.skillName);
  document.getElementById('panel-when').textContent = skill.summary || skill.whenToUse || skill.description || '';
  const exampleEl = document.getElementById('panel-example');
  document.getElementById('panel-example-text').textContent = skill.example || '';
  // Opened from a post, the request is already filled in for that post, so a
  // generic example (often about something else) only confuses.
  exampleEl.hidden = !skill.example || Boolean(opts.taskId);

  const ladderEl = document.getElementById('panel-ladder');
  if (skill.tier || skill.ladder) {
    const tierInfo = TIER_META[skill.tier] || null;
    const rungs = parseLadder(skill.ladder);
    ladderEl.innerHTML = `
      ${tierInfo ? `<span class="tier-badge tier-${escapeHtml(skill.tier)}">${escapeHtml(tierInfo.label)}</span>` : ''}
      <details class="ladder-details">
      <summary>How this tool works</summary>
      ${skill.replaces ? `<div class="ladder-replaces"><strong>Replaces:</strong> ${escapeHtml(skill.replaces)}</div>` : ''}
      ${skill.buildsOn ? `<div class="ladder-buildson"><strong>Builds on:</strong> ${escapeHtml(toLabel(skill.buildsOn))}</div>` : ''}
      ${rungs.length ? `
        <div class="ladder-table">
          <div class="ladder-table-title">The maturity ladder</div>
          ${LADDER_KEYS.map((key) => {
            const rung = rungs.find((r) => r.label.toLowerCase() === key.replace('-', ' ').toLowerCase() || r.label.toLowerCase().replace(/[^a-z]/g, '') === key.replace(/-/g, ''));
            if (!rung) return '';
            const isActive = key === skill.tier;
            return `
              <div class="ladder-rung${isActive ? ' active' : ''}">
                <div class="ladder-rung-label">${escapeHtml(LADDER_LABELS[key])}</div>
                <div class="ladder-rung-text">${escapeHtml(rung.text)}</div>
              </div>
            `;
          }).join('')}
        </div>
      ` : ''}
      </details>
    `;
    ladderEl.hidden = false;
  } else {
    ladderEl.hidden = true;
    ladderEl.innerHTML = '';
  }
  document.getElementById('panel-brief').value = '';
  document.getElementById('panel-brief').placeholder = `Describe what you need for ${clientLabel(state.activeClient)} in a sentence or two...`;
  document.getElementById('panel-loading').hidden = true;
  document.getElementById('panel-error').hidden = true;
  document.getElementById('panel-output').hidden = true;
  runToken += 1; // a run still going for the previous skill must not write here
  resetPanelDraft();
  if (opts.brief) document.getElementById('panel-brief').value = opts.brief;
  const runBtn = document.getElementById('panel-run');
  runBtn.disabled = false;
  runBtn.textContent = 'Run';
  runBtn.classList.remove('pulsing');

  state.panelFiles = [];
  renderPanelFiles();
  document.getElementById('reference-picker').hidden = true;
  document.getElementById('reference-toggle').textContent = '+ Reference a prior draft';
  document.getElementById('panel-reference').value = '';
  document.getElementById('ref-show-other').checked = false;
  state.referenceDrafts = [];
  state.refDetails = {};
  document.getElementById('ref-modal').hidden = true;
  renderReferenceList();
  loadHistory().then((history) => {
    if (!activeSkill || activeSkill.skillName !== skill.skillName) return;
    state.referenceDrafts = history;
    // Opened from a next-step chip: the earlier draft is already picked.
    const ref = opts.reference && history.find((h) => h.filename === opts.reference);
    if (ref) {
      document.getElementById('ref-show-other').checked = ref.skillName !== skill.skillName;
      document.getElementById('panel-reference').value = ref.filename;
      document.getElementById('reference-picker').hidden = false;
      document.getElementById('reference-toggle').textContent = '− Hide reference picker';
    }
    renderReferenceList();
  }).catch(() => {});

  // Which apps this skill will use for this business (switched on, set up).
  const appsEl = document.getElementById('panel-apps');
  appsEl.hidden = true;
  appsEl.innerHTML = '';
  // One plain line about apps: on for this business, could be switched on,
  // coming later, or not needed at all.
  const statusEl = document.getElementById('panel-apps-status');
  statusEl.hidden = true;
  statusEl.innerHTML = '';
  loadConnectors().then((apps) => {
    if (!activeSkill || activeSkill.skillName !== skill.skillName) return;
    const forSkill = apps.filter((a) => a.skills[skill.skillName]);
    const using = forSkill.filter((a) => a.linked);
    const canUse = forSkill.filter((a) => !a.linked && a.status !== 'coming-next');
    const later = forSkill.filter((a) => a.status === 'coming-next');
    const business = clientLabel(state.activeClient);
    const names = (list) => list.map((a) => escapeHtml(a.name)).join(', ');
    const parts = [];
    if (using.length) {
      appsEl.innerHTML = `<span class="app-skills-label">Uses your apps</span>${using.map((a) => `<span class="app-skill">${escapeHtml(a.name)} · ${escapeHtml(accessLabel(a.skills[skill.skillName]))}</span>`).join('')}`;
      appsEl.hidden = false;
    }
    if (canUse.length) parts.push(`Can also read ${names(canUse)}: switch ${canUse.length > 1 ? 'them' : 'it'} on for ${escapeHtml(business)} in <a href="#/apps">Apps</a>.`);
    if (later.length) parts.push(`Coming later: ${names(later)}.`);
    if (!forSkill.length) parts.push('No app needed: it works from what you type.');
    else if (!using.length) parts.push('Works from what you type until then.');
    if (parts.length) {
      statusEl.innerHTML = parts.join(' ');
      statusEl.hidden = false;
    }
  }).catch(() => {});

  const overlay = document.getElementById('skill-overlay');
  const wasOpen = overlay.classList.contains('open');
  overlay.inert = false;
  overlay.classList.add('open');
  if (!wasOpen) state.releaseSkillPanel = trapDialog(document.getElementById('skill-panel'), { onEscape: closeSkillPanel, initialFocus: '#panel-brief' });
  else document.getElementById('panel-brief').focus({ preventScroll: true });
}

function renderAppCalls(el, calls) {
  if (!calls || !calls.length) {
    el.hidden = true;
    el.textContent = '';
    return;
  }
  el.textContent = `Data used: ${calls.map((c) => `${c.app} (${c.tool.replace(/_/g, ' ')}${c.ok ? '' : ', failed'})`).join(', ')}`;
  el.hidden = false;
}

// Back in the panel: reopen the tool this one was opened from, with the
// request and the draft it had (read again from All drafts).
async function panelGoBack() {
  const prev = (state.panelStack || []).pop();
  if (!prev) return;
  await openSkillPanel(prev.skillName, { ...prev.opts, fromBack: true });
  document.getElementById('panel-brief').value = prev.brief || '';
  if (!prev.filename) return;
  try {
    const data = await fetchJson(`/history/${encodeURIComponent(prev.filename)}`);
    if (!activeSkill || activeSkill.skillName !== prev.skillName) return;
    document.getElementById('panel-output').hidden = false;
    document.getElementById('panel-output-text').value = showPanelDraftText(data.content);
    panelDraft.filename = prev.filename;
    setPanelStage(prev.stage || 'draft');
    panelDraft.make = Array.isArray(data.make) ? data.make : [];
    renderMakeCards(prev.skillName, prev.filename);
    renderNeedFill();
    renderNextSteps(prev.skillName, prev.filename);
  } catch (err) { showToast('That draft could not be opened again. It is still in All drafts.', 'error'); }
}

function closeSkillPanel() {
  state.panelStack = [];
  if (!document.getElementById('ref-modal').hidden) closeReferenceModal();
  const overlay = document.getElementById('skill-overlay');
  overlay.classList.remove('open');
  overlay.inert = true;
  activeSkill = null;
  if (state.releaseSkillPanel) { state.releaseSkillPanel(); state.releaseSkillPanel = null; }
}

async function typewrite(el, text, myToken, isCurrentToken) {
  const prop = el.tagName === 'TEXTAREA' ? 'value' : 'textContent';
  el[prop] = '';
  const chunkSize = 3;
  for (let i = 0; i < text.length; i += chunkSize) {
    if (!isCurrentToken(myToken)) return; // a newer run superseded this one — stop writing
    el[prop] += text.slice(i, i + chunkSize);
    if (prop === 'value') el.scrollTop = el.scrollHeight;
    // eslint-disable-next-line no-await-in-loop
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  if (prop === 'value') el.scrollTop = 0;
}

/* ---------- Finishing a draft in the panel ---------- */

// The draft just written in the panel: its file, the changes the owner
// asked for (sent with Mark ready so memory knows why), and its stage.
const panelDraft = { filename: '', notes: [], stage: 'draft', busy: false, split: null, make: [] };

// Shows a draft in the panel editor: for a caption draft only the post text,
// with the notes for the owner listed under it (splitPostText).
function showPanelDraftText(body) {
  panelDraft.split = splitPostText(body);
  const notesEl = document.getElementById('panel-output-notes');
  const notes = panelDraft.split ? panelDraft.split.notes : [];
  notesEl.innerHTML = notes.map((n) => `<dt>${escapeHtml(n.label)}</dt><dd>${escapeHtml(n.value)}</dd>`).join('');
  notesEl.hidden = !notes.length;
  document.getElementById('panel-output-text').setAttribute('aria-label', panelDraft.split ? 'Post text' : 'Draft text');
  return panelDraft.split ? panelDraft.split.post : String(body || '');
}

// The whole draft as it now stands: the edited post text put back into the
// draft's format when the editor shows only the post.
function panelFullText() {
  const value = document.getElementById('panel-output-text').value;
  return panelDraft.split ? panelDraft.split.merge(value) : value;
}

const STAGE_LABELS = { draft: 'Draft', ready: 'Ready', waiting: 'Waiting for your OK', scheduled: 'Scheduled', sent: 'Sent', failed: 'Failed to post' };

function stageChip(stage) {
  return `<span class="stage-chip stage-${escapeHtml(stage)}">${escapeHtml(STAGE_LABELS[stage] || stage)}</span>`;
}

function setPanelStage(stage) {
  panelDraft.stage = stage;
  const chip = document.getElementById('panel-stage');
  chip.className = `stage-chip stage-${stage}`;
  chip.textContent = STAGE_LABELS[stage] || stage;
  const readyBtn = document.getElementById('panel-ready');
  readyBtn.textContent = stage === 'ready' ? 'Ready ✓' : 'Use this';
  readyBtn.disabled = stage === 'ready' || panelDraft.busy;
  const schedBtn = document.getElementById('panel-schedule');
  schedBtn.hidden = true;
  if (stage === 'ready') loadScheduleStatus().then((st) => { if (panelDraft.stage === 'ready') schedBtn.hidden = !st.linked; });
  document.getElementById('panel-hint').textContent = stage === 'ready'
    ? 'Saved as ready in All drafts. Copy it to post it yourself. If you edit it again, click Save changes.'
    : 'You can edit the text here. When it\'s how you\'d post it, click Use this: your edits are remembered for next time.';
}

function setPanelBusy(busy) {
  panelDraft.busy = busy;
  ['panel-changes', 'panel-revise-go'].forEach((id) => { document.getElementById(id).disabled = busy; });
  document.getElementById('panel-ready').disabled = busy || panelDraft.stage === 'ready';
  document.getElementById('panel-output-text').readOnly = busy;
}

function resetPanelDraft() {
  panelDraft.filename = '';
  panelDraft.notes = [];
  panelDraft.split = null;
  panelDraft.make = [];
  document.getElementById('panel-make').hidden = true;
  document.getElementById('panel-make').innerHTML = '';
  document.getElementById('panel-needs').hidden = true;
  document.getElementById('panel-needs').innerHTML = '';
  document.getElementById('panel-output-notes').hidden = true;
  document.getElementById('panel-output-notes').innerHTML = '';
  document.getElementById('panel-revise').hidden = true;
  document.getElementById('panel-revise-notes').value = '';
  document.getElementById('panel-revise-loading').hidden = true;
  document.getElementById('panel-next').hidden = true;
  document.getElementById('panel-next').innerHTML = '';
  setPanelBusy(false);
  setPanelStage('draft');
}

// Guards against a slow/late response from a previous run overwriting the
// panel after the user has already closed it and started a different skill
// — without this, two responses can both call typewrite() on the same
// output element and interleave their text into visible garbage.
let runToken = 0;

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('panel-run').addEventListener('click', async () => {
    if (!activeSkill) return;
    const brief = document.getElementById('panel-brief').value.trim();
    if (!brief) {
      showToast('Please describe what you need first.', 'error');
      return;
    }
    if ((state.panelFiles || []).some((f) => f.uploading)) {
      showToast('Wait a moment: a file is still being added.', 'error');
      return;
    }

    const myToken = ++runToken;
    const isCurrentToken = (t) => t === runToken;

    const runBtn = document.getElementById('panel-run');
    const loading = document.getElementById('panel-loading');
    const outputArea = document.getElementById('panel-output');

    runBtn.disabled = true;
    runBtn.textContent = 'Writing...';
    runBtn.classList.add('pulsing');
    loading.hidden = false;
    document.getElementById('panel-error').hidden = true;
    outputArea.hidden = true;
    resetPanelDraft();
    // What's happening, in plain words, and how long it has been going.
    const startedAt = Date.now();
    const loadingText = document.getElementById('panel-loading-text');
    const loadingTime = document.getElementById('panel-loading-time');
    const tick = () => {
      const secs = Math.round((Date.now() - startedAt) / 1000);
      loadingText.textContent = secs < 6 ? 'Reading your brand profile and notes'
        : secs < 60 ? 'Writing your draft'
          : 'Still writing. Longer drafts can take up to two minutes';
      loadingTime.textContent = `${secs} s`;
    };
    tick();
    const ticker = setInterval(() => { if (isCurrentToken(myToken)) tick(); else clearInterval(ticker); }, 1000);

    try {
      const referenceFile = document.getElementById('panel-reference').value;
      const response = await fetch('/run-skill', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          skillName: activeSkill.skillName, brief, clientName: state.activeClient, referenceFile, taskId: panelTaskId(),
          files: (state.panelFiles || []).filter((f) => f.id).map((f) => f.id),
        }),
      });
      const data = await response.json();
      if (!isCurrentToken(myToken)) return;
      if (!response.ok) throw new Error(data.error || 'Something went wrong.');

      loading.hidden = true;
      outputArea.hidden = false;
      panelDraft.filename = data.filename || '';
      const outputText = document.getElementById('panel-output-text');
      renderAppCalls(document.getElementById('panel-output-apps'), data.appCalls);
      setPanelBusy(true);
      await typewrite(outputText, showPanelDraftText(data.output), myToken, isCurrentToken);
      if (!isCurrentToken(myToken)) return;
      setPanelBusy(false);
      panelDraft.make = Array.isArray(data.make) ? data.make : [];
      renderMakeCards(activeSkill.skillName, panelDraft.filename);
      renderNeedFill();
      renderNextSteps(activeSkill.skillName, panelDraft.filename);
      showToast('Draft written. It\'s saved in All drafts.', 'success');
      state.history = null; // invalidate cache so History/Home reflect the new run
      onDraftWritten();
    } catch (err) {
      if (!isCurrentToken(myToken)) return;
      loading.hidden = true;
      // Shown in the panel, next to Try again; the brief is still in the box.
      document.getElementById('panel-error-text').textContent = err.message || 'Something went wrong. Nothing was saved. Please try again.';
      document.getElementById('panel-error').hidden = false;
    } finally {
      clearInterval(ticker);
      if (isCurrentToken(myToken)) {
        runBtn.disabled = false;
        runBtn.textContent = 'Run';
        runBtn.classList.remove('pulsing');
      }
    }
  });

  document.getElementById('panel-retry').addEventListener('click', () => {
    document.getElementById('panel-run').click();
  });

  document.getElementById('panel-copy').addEventListener('click', () => {
    copyText(document.getElementById('panel-output-text').value, document.getElementById('panel-copy'));
  });

  // Editing a draft that was already marked ready: offer to save the edit.
  document.getElementById('panel-output-text').addEventListener('input', () => {
    if (panelDraft.stage !== 'ready') return;
    const readyBtn = document.getElementById('panel-ready');
    readyBtn.disabled = false;
    readyBtn.textContent = 'Save changes';
  });

  document.getElementById('panel-schedule').addEventListener('click', () => {
    openScheduleForm(panelDraft.filename, panelFullText());
  });

  document.getElementById('panel-changes').addEventListener('click', () => {
    const box = document.getElementById('panel-revise');
    box.hidden = !box.hidden;
    if (!box.hidden) document.getElementById('panel-revise-notes').focus();
  });

  const reviseInPanel = async () => {
    const notesInput = document.getElementById('panel-revise-notes');
    const notes = notesInput.value.trim();
    if (!notes) { showToast('Say what you want changed first.', 'error'); return; }
    if (!panelDraft.filename) { showToast('This draft was not saved, so it can\'t be changed here.', 'error'); return; }
    const editor = document.getElementById('panel-output-text');
    const loading = document.getElementById('panel-revise-loading');
    const file = panelDraft.filename;
    setPanelBusy(true);
    loading.hidden = false;
    try {
      const res = await fetch(`/history/${encodeURIComponent(file)}/revise`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notes, currentText: panelFullText() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not rewrite the draft.');
      if (panelDraft.filename !== file) return; // a new run replaced this draft
      editor.value = showPanelDraftText(String(data.revised || '').trim());
      renderNeedFill();
      panelDraft.notes.push(notes);
      notesInput.value = '';
      document.getElementById('panel-revise').hidden = true;
      if (panelDraft.stage === 'ready') setPanelStage('draft');
      showToast('Rewritten. Check it, then click Use this.', 'success');
    } catch (err) {
      showToast(err.message || 'Something went wrong.', 'error');
    } finally {
      loading.hidden = true;
      if (panelDraft.filename === file) setPanelBusy(false);
    }
  };
  document.getElementById('panel-revise-go').addEventListener('click', reviseInPanel);
  document.getElementById('panel-revise-notes').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); reviseInPanel(); }
  });

  document.getElementById('panel-ready').addEventListener('click', async () => {
    const finalText = panelFullText().trim();
    if (!finalText) { showToast('The draft is empty.', 'error'); return; }
    if (!panelDraft.filename) { showToast('This draft was not saved, so it can\'t be used from here.', 'error'); return; }
    setPanelBusy(true);
    try {
      const res = await fetch(`/history/${encodeURIComponent(panelDraft.filename)}/finalize`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ finalText, notes: panelDraft.notes.join('; ') }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not save it.');
      panelDraft.notes = [];
      state.history = null;
      setPanelBusy(false);
      setPanelStage('ready');
      showToast(data.learned ? 'Saved. Your changes will shape future drafts.' : 'Saved as ready to use.', 'success');
      onDraftWritten();
    } catch (err) {
      setPanelBusy(false);
      showToast(err.message || 'Something went wrong.', 'error');
    }
  });
});

// Next steps after a draft: the skills whose SKILL.md says they build on
// this one (buildsOn), plus Final Publish Approval for anything written to
// go out. Each opens with this draft attached as the reference.
function nextSkillsFor(skillName, skills) {
  const next = skills.filter((s) => s.buildsOn === skillName).map((s) => s.skillName);
  const me = skills.find((s) => s.skillName === skillName);
  if (me && me.stage === 'generate' && !next.includes('final-publish-approval')) next.push('final-publish-approval');
  return next;
}

/* ---------- Insights (insights.js, dashboards.js) ---------- */

// Insights is a set of dashboards over one date range, compared with
// another (the same picker as Ad results). The server counts every number
// from the business's own records; the assistant only writes the note under
// a tab, when the owner clicks Write the note. The reading skills' older
// text reports stay under Past reports.
const INS_TABS = [
  ['numbers', 'chart', 'Numbers'],
  ['customers', 'users', 'Customers'],
  ['competitors', 'eye', 'Competitors'],
  ['campaigns', 'layers', 'Post campaigns'],
  ['trends', 'trending', 'Trends'],
];
const INS_PERIODS = [['last_7', 'Last 7 days'], ['last_30', 'Last 30 days'], ['this_month', 'This month'], ['last_month', 'Last month'], ['this_quarter', 'This quarter'], ['custom', 'Custom range']];
const INS_RANGE_KEYS = ['period', 'since', 'until', 'compare', 'cSince', 'cUntil'];

function insightsQuery() {
  if (!state.insQuery) state.insQuery = { period: 'this_month', since: '', until: '', compare: 'previous', cSince: '', cUntil: '' };
  return state.insQuery;
}
function insParams() {
  const q = insightsQuery();
  const p = new URLSearchParams({ client: state.activeClient || '' });
  for (const k of INS_RANGE_KEYS) if (q[k]) p.set(k, q[k]);
  return p;
}
const insRangeBody = () => Object.fromEntries(INS_RANGE_KEYS.map((k) => [k, insightsQuery()[k] || '']));
const insNeedsDates = (q) => (q.period === 'custom' && !(q.since && q.until)) || (q.compare === 'custom' && !(q.cSince && q.cUntil));

async function getDash(url) {
  const res = await fetch(url);
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error || `Request failed: ${res.status}`);
  return body;
}
function putDashboard(url, body) {
  return fetch(url, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'dashboard' },
    body: JSON.stringify(body),
  }).then(async (res) => {
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Something went wrong.');
    return data;
  });
}

const parseNum = (s) => {
  const t = String(s ?? '').replace(/RM|MYR|\$|%|,|\s/gi, '');
  if (!t || !/^-?\d*\.?\d+$/.test(t)) return null;
  return Number(t);
};
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const shortX = (s) => {
  const m = String(s).match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${Number(m[3])} ${MONTHS[Number(m[2]) - 1]}` : String(s);
};
// Column headings as plain words for the chart (tables keep them as they are).
const prettyCol = (c) => { const t = String(c || '').replace(/_/g, ' ').replace(/\s+/g, ' ').trim(); return t.charAt(0).toUpperCase() + t.slice(1); };
const fmtNum = (n) => (n === null ? '–' : Math.abs(n) >= 10000 ? `${Math.round(n / 100) / 10}K` : n.toLocaleString('en-MY', { maximumFractionDigits: 2 }));

function niceScale(max) {
  if (!(max > 0)) return { top: 1, step: 0.25 };
  const raw = max / 4;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw);
  return { top: step * Math.ceil(max / step), step };
}

// One chart: line (change over time) or bar (compare), up to 3 series on one
// axis. Colours, mark sizes and the hover layer follow the dataviz rules.
function insightChartSvg(data, width = 640) {
  const xs = data.rows.map((r) => r[0]);
  const series = data.columns.slice(1).map((name, i) => ({ name: prettyCol(name), i, values: data.rows.map((r) => parseNum(r[i + 1])) }))
    .filter((s) => s.values.some((v) => v !== null));
  if (!xs.length || !series.length) return null;
  const W = Math.round(Math.max(300, Math.min(1200, width))); const H = W < 480 ? 200 : 240; const L = 40; const R = 16; const T = 14; const B = 34;
  const pw = W - L - R; const ph = H - T - B;
  const max = Math.max(...series.flatMap((s) => s.values.filter((v) => v !== null)));
  const { top, step } = niceScale(max);
  const y = (v) => T + ph - (v / top) * ph;
  const band = pw / xs.length;
  const cx = (i) => L + band * i + band / 2;
  const every = Math.ceil(xs.length / Math.max(2, Math.floor(pw / 70)));
  const ticks = [];
  for (let v = 0; v <= top + 1e-9; v += step) ticks.push(v);
  const grid = ticks.map((v) => `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" class="ic-grid"/><text x="${L - 8}" y="${y(v) + 4}" class="ic-tick" text-anchor="end">${escapeHtml(fmtNum(v))}</text>`).join('');
  const xLabels = xs.map((x, i) => (i % every === 0 ? `<text x="${cx(i)}" y="${H - 12}" class="ic-tick" text-anchor="middle">${escapeHtml(shortX(x))}</text>` : '')).join('');
  let marks = '';
  if (data.kind === 'line') {
    series.forEach((s) => {
      const pts = s.values.map((v, i) => (v === null ? null : [cx(i), y(v)]));
      let d = '';
      pts.forEach((p, i) => { if (p) d += `${d && pts[i - 1] ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`; });
      marks += `<path d="${d}" class="ic-line ic-s${s.i + 1}${s.i ? ' ic-dash' : ''}"/>`;
      if (xs.length <= 45) marks += pts.map((p) => (p ? `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${xs.length > 20 ? 2.5 : 4}" class="ic-dot ic-s${s.i + 1}"/>` : '')).join('');
    });
  } else {
    const n = series.length;
    const bw = Math.min(24, (band * 0.7 - (n - 1) * 2) / n);
    series.forEach((s, k) => {
      s.values.forEach((v, i) => {
        if (v === null || v <= 0) return;
        const x0 = cx(i) - (n * bw + (n - 1) * 2) / 2 + k * (bw + 2);
        const y0 = y(v); const h = T + ph - y0; const r = Math.min(4, h, bw / 2);
        marks += `<path class="ic-bar ic-s${s.i + 1}" d="M${x0},${T + ph}V${y0 + r}Q${x0},${y0} ${x0 + r},${y0}H${x0 + bw - r}Q${x0 + bw},${y0} ${x0 + bw},${y0 + r}V${T + ph}Z"/>`;
      });
    });
  }
  // Last value of a single line series is labelled; the rest is in the tooltip and table.
  let endLabel = '';
  if (data.kind === 'line' && series.length === 1) {
    const s = series[0]; const i = s.values.map((v) => v !== null).lastIndexOf(true);
    if (i >= 0) endLabel = `<text x="${Math.min(cx(i), W - R - 4)}" y="${y(s.values[i]) - 10}" class="ic-label" text-anchor="middle">${escapeHtml(fmtNum(s.values[i]))}</text>`;
  }
  const hits = xs.map((x, i) => `<rect class="ic-hit" x="${L + band * i}" y="${T}" width="${band}" height="${ph}" data-i="${i}"/>`).join('');
  const svg = `<svg viewBox="0 0 ${W} ${H}" class="ic-svg" role="img" aria-label="${escapeHtml(data.title)}">
    ${grid}<line x1="${L}" x2="${W - R}" y1="${T + ph}" y2="${T + ph}" class="ic-axis"/>${xLabels}
    <line class="ic-cross" x1="0" x2="0" y1="${T}" y2="${T + ph}" visibility="hidden"/>${marks}${endLabel}${hits}</svg>`;
  return { svg, series, xs, cx, W };
}

function insightTableHtml(data) {
  return `<div class="ic-table-wrap"><table class="ic-table"><thead><tr>${data.columns.map((c) => `<th scope="col">${escapeHtml(c)}</th>`).join('')}</tr></thead>
    <tbody>${data.rows.map((r) => `<tr>${r.map((c, i) => `<td${i && parseNum(c) !== null ? ' class="num"' : ''}>${escapeHtml(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
    ${data.truncated ? '<p class="ic-note">Showing the first 200 rows.</p>' : ''}`;
}

// Draws one chart card (title, legend, chart with hover, the numbers as a
// table) into el. xLabel: how the hover names a point (e.g. the compare
// range's day for the second line).
function drawInsightChart(el, data, { sub = '', foot = '', tipLabel } = {}) {
  const head = `<div class="ic-head"><h3 class="ic-title">${escapeHtml(data.title)}</h3></div>`;
  if (!data.rows.length) { el.innerHTML = `${head}<p class="ic-note">No rows yet.</p>${foot}`; return; }
  const chart = insightChartSvg(data, el.clientWidth - 24);
  if (!chart) { el.innerHTML = `${head}<p class="ic-note">These columns have no numbers to chart, so here they are as a table.</p>${insightTableHtml(data)}${foot}`; return; }
  const legend = chart.series.length > 1
    ? `<ul class="ic-legend">${chart.series.map((s) => `<li><span class="ic-key ic-s${s.i + 1}${data.kind === 'line' ? ' line' : ''}${s.i && data.kind === 'line' ? ' dash' : ''}"></span>${escapeHtml(s.name)}</li>`).join('')}</ul>` : '';
  const subLine = sub || (chart.series.length === 1 ? `${chart.series[0].name} by ${prettyCol(data.columns[0]).toLowerCase()}` : '');
  el.innerHTML = `${head}
    ${subLine ? `<p class="ic-sub">${escapeHtml(subLine)}</p>` : ''}
    ${legend}
    <div class="ic-plot">${chart.svg}<div class="ic-tip" hidden></div></div>
    <details class="ic-numbers"><summary>Show the numbers</summary>${insightTableHtml(data)}</details>
    ${foot}`;
  // Hover: crosshair + one tooltip listing every series at that point.
  const plot = el.querySelector('.ic-plot');
  const tip = plot.querySelector('.ic-tip');
  const cross = plot.querySelector('.ic-cross');
  const svg = plot.querySelector('svg');
  plot.querySelectorAll('.ic-hit').forEach((hit) => {
    const show = () => {
      const i = Number(hit.dataset.i);
      tip.innerHTML = `<strong>${escapeHtml(tipLabel ? tipLabel(i) : shortX(chart.xs[i]))}</strong>${chart.series.map((s) => `<span><i class="ic-key ic-s${s.i + 1}"></i>${escapeHtml(s.name)}: ${escapeHtml(fmtNum(s.values[i]))}</span>`).join('')}`;
      tip.hidden = false;
      const x = chart.cx(i);
      cross.setAttribute('x1', x); cross.setAttribute('x2', x); cross.setAttribute('visibility', 'visible');
      const scale = svg.getBoundingClientRect().width / chart.W;
      tip.style.left = `${Math.min(Math.max(x * scale, 70), plot.clientWidth - 70)}px`;
    };
    hit.addEventListener('mouseenter', show);
    hit.addEventListener('focus', show);
    hit.addEventListener('mouseleave', () => { tip.hidden = true; cross.setAttribute('visibility', 'hidden'); });
  });
}

// A past report's chart or table card: the rows are read now by the server.
async function loadInsightCard(el, file, i) {
  let data;
  try {
    const res = await fetch(`/insights/card?${mediaQ()}&file=${encodeURIComponent(file)}&i=${i}`);
    data = await res.json();
  } catch (err) { data = { error: 'Could not load this chart.' }; }
  if (data.error) {
    el.innerHTML = `<p class="ic-error">${escapeHtml(data.error)}</p>`;
    return;
  }
  const foot = `<p class="ic-source">From ${escapeHtml(data.source)} · read ${escapeHtml(formatTimestamp(data.readAt))}</p>`;
  if (data.type === 'table') {
    el.innerHTML = `<div class="ic-head"><h3 class="ic-title">${escapeHtml(data.title)}</h3></div>${data.rows.length ? insightTableHtml(data) : '<p class="ic-note">No rows yet.</p>'}${foot}`;
    return;
  }
  drawInsightChart(el, data, { foot });
}

function insightCalendarHtml(card) {
  return `<div class="ic-head"><h3 class="ic-title">${card.rows.length} planned ${card.rows.length === 1 ? 'post' : 'posts'}</h3></div>
    <div class="ic-table-wrap"><table class="ic-table"><thead><tr><th scope="col">Date</th><th scope="col">Platform</th><th scope="col">Format</th><th scope="col">Post idea</th></tr></thead>
    <tbody>${card.rows.map((r) => `<tr><td>${escapeHtml(shortX(r.date))}</td><td>${escapeHtml(r.platform)}</td><td>${escapeHtml(r.format || '')}</td><td>${escapeHtml(r.post_idea)}${r.notes ? `<br><small>${escapeHtml(r.notes)}</small>` : ''}</td></tr>`).join('')}</tbody></table></div>`;
}

// A report's text, escaped, with the model's **bold** shown as bold and
// "---" rules and the draft footer dropped.
function findingsHtml(body) {
  return escapeHtml(String(body || '').trim()
    .split('\n').filter((l) => !/^\s*-{3,}\s*$/.test(l) && !/^\s*(Note:\s*)?Draft only/i.test(l)).join('\n')
    .replace(/\n{3,}/g, '\n\n'))
    .replace(/\*\*([^*\n]+)\*\*/g, '<b>$1</b>')
    .replace(/^#{1,4}\s+(.+)$/gm, '<b>$1</b>');
}

/* Range bar: the same choices and wording as Ad results. */
function insRangeBarHtml(q, { compare = true } = {}) {
  const today = toLocalInput(Date.now()).slice(0, 10);
  const dates = (prefix, since, until, hidden) => `
    <div class="range-dates" id="${prefix}-dates"${hidden ? ' hidden' : ''}>
      <label>From <input type="date" id="${prefix}-since" max="${today}" value="${escapeHtml(since || '')}"></label>
      <label>To <input type="date" id="${prefix}-until" max="${today}" value="${escapeHtml(until || '')}"></label>
      <button type="button" class="secondary-btn" id="${prefix}-apply">Apply</button>
    </div>`;
  return `
    <div class="results-bar ins-range">
      <div class="range-pick">
        <div class="filter-tabs" id="ins-period" role="group" aria-label="Date range">
          ${INS_PERIODS.map(([p, label]) => `<button type="button" class="filter-tab${q.period === p ? ' active' : ''}" data-p="${p}" aria-pressed="${q.period === p}">${label}</button>`).join('')}
        </div>
        ${dates('ins-rg', q.since, q.until, q.period !== 'custom')}
      </div>
      ${compare ? `<div class="range-pick">
        <label class="range-compare">Compare with
          <select id="ins-compare">
            <option value="previous"${q.compare === 'previous' ? ' selected' : ''}>Previous period</option>
            <option value="custom"${q.compare === 'custom' ? ' selected' : ''}>Custom range</option>
            <option value="none"${q.compare === 'none' ? ' selected' : ''}>No comparison</option>
          </select>
        </label>
        ${dates('ins-cp', q.cSince, q.cUntil, q.compare !== 'custom')}
      </div>` : ''}
    </div>`;
}

function bindInsRangeBar(view, rerender) {
  const q = insightsQuery();
  view.querySelectorAll('#ins-period .filter-tab').forEach((b) => b.addEventListener('click', () => {
    q.period = b.dataset.p;
    rerender();
  }));
  const apply = (prefix, a, b) => {
    const btn = view.querySelector(`#${prefix}-apply`);
    if (!btn) return;
    btn.addEventListener('click', () => {
      const since = view.querySelector(`#${prefix}-since`).value;
      const until = view.querySelector(`#${prefix}-until`).value;
      if (!since || !until) { showToast('Pick both dates.', 'error'); return; }
      if (since > until) { showToast('The start date is after the end date.', 'error'); return; }
      q[a] = since; q[b] = until;
      rerender();
    });
  };
  apply('ins-rg', 'since', 'until');
  apply('ins-cp', 'cSince', 'cUntil');
  const cmp = view.querySelector('#ins-compare');
  if (cmp) cmp.addEventListener('change', () => { q.compare = cmp.value; rerender(); });
}

const insRangeLine = (v) => `<p class="range-line">Showing <b>${escapeHtml(v.range.label)}</b> (${v.range.days} day${v.range.days === 1 ? '' : 's'})${v.compare ? ` · compared with <b>${escapeHtml(v.compare.label)}</b>` : ''}</p>`;

// The day the compare line stands for at point i (day 1 with day 1).
function compareTip(v) {
  return (i) => {
    const d = v.perDay ? v.perDay.rows[i] : null;
    if (!d) return '';
    if (!v.compare) return shortX(d[0]);
    const c = new Date(`${v.compare.since}T00:00:00`);
    c.setDate(c.getDate() + i);
    const iso = `${c.getFullYear()}-${String(c.getMonth() + 1).padStart(2, '0')}-${String(c.getDate()).padStart(2, '0')}`;
    return `${shortX(d[0])} (vs ${shortX(iso)})`;
  };
}

/* The note under a tab ("What this means"): written only on click. */
const INS_NOTE_SKILL = { numbers: 'performance-mining', customers: 'audience-analysis', competitors: 'competitor-analysis' };
function insNoteHtml(tab) {
  const key = `${state.activeClient}|${tab}|${JSON.stringify(insRangeBody())}`;
  const saved = (state.insNotes || {})[key];
  return `
    <section class="ins-note" data-tab="${tab}">
      <div class="ins-note-head">
        <div><h3 class="ic-title">What this means</h3>
        <p class="ins-report-meta">A short note about the numbers above, for this range only. It uses no other numbers.</p></div>
        <button type="button" class="secondary-btn" data-note-run>${saved ? 'Write it again' : 'Write the note'}</button>
      </div>
      <div class="ins-note-body">${saved ? `<div class="ins-body">${findingsHtml(saved.output)}</div><p class="ins-report-meta">Written ${escapeHtml(formatTimestamp(saved.at))} · kept under Past reports.</p>` : ''}</div>
    </section>`;
}
function bindInsNote(root, tab) {
  const box = root.querySelector('.ins-note');
  if (!box) return;
  const btn = box.querySelector('[data-note-run]');
  btn.addEventListener('click', async () => {
    btn.disabled = true;
    btn.textContent = 'Writing…';
    box.querySelector('.ins-note-body').innerHTML = '<p class="ic-note">Reading the numbers on this page. This takes about a minute.</p>';
    try {
      const out = await postDashboard('/dash/note', { clientName: state.activeClient, tab, ...insRangeBody() });
      state.insNotes = state.insNotes || {};
      state.insNotes[`${state.activeClient}|${tab}|${JSON.stringify(insRangeBody())}`] = { output: out.output, at: Date.now() };
      box.querySelector('.ins-note-body').innerHTML = `<div class="ins-body">${findingsHtml(out.output)}</div><p class="ins-report-meta">Written just now · kept under Past reports.</p>`;
      btn.textContent = 'Write it again';
    } catch (err) {
      box.querySelector('.ins-note-body').innerHTML = `<p class="ic-error">${escapeHtml(err.message)}</p>`;
      btn.textContent = 'Write the note';
    }
    btn.disabled = false;
  });
}

/* ---------- Insights page ---------- */

async function renderInsights(view) {
  const params = new URLSearchParams(location.hash.split('?')[1] || '');
  const open = params.get('open');
  const asked = params.get('tab');
  if (INS_TABS.some(([t]) => t === asked)) state.insTab = asked;
  if (!state.insTab) state.insTab = 'numbers';
  const business = clientLabel(state.activeClient);
  view.innerHTML = '<div class="empty-state">Loading insights...</div>';
  let reports = [];
  try { reports = (await fetchJson(`/insights?${mediaQ()}`)).reports; } catch (err) { reports = []; }
  if (open) {
    const r = reports.find((x) => x.filename === open);
    if (r && r.skill === 'trend-monitoring') state.insTab = 'trends';
  }
  const tab = state.insTab;
  const q = insightsQuery();
  const ranged = !['trends'].includes(tab);
  view.innerHTML = `
    <div class="hero hero-wide">
      <h1>Insights</h1>
      <p>What ${escapeHtml(business)}'s numbers, customers and competitors are showing. Every number is counted from your own records when you open this page, never typed by the assistant.</p>
    </div>
    <div class="ins-tabs filter-tabs" role="tablist" aria-label="Insights">
      ${INS_TABS.map(([t, ic, label]) => `<button type="button" role="tab" class="filter-tab ins-tab${t === tab ? ' active' : ''}" aria-selected="${t === tab}" data-tab="${t}">${icon(ic, 15)}<span>${label}</span></button>`).join('')}
      <a class="filter-tab ins-tab" href="#/results">${icon('target', 15)}<span>Ad results</span></a>
    </div>
    ${ranged ? insRangeBarHtml(q, { compare: tab !== 'campaigns' }) : ''}
    <div id="ins-body" role="tabpanel"><div class="empty-state">Loading...</div></div>
    ${insPastReportsHtml(reports, open)}`;
  view.querySelectorAll('.ins-tab').forEach((b) => b.addEventListener('click', () => {
    state.insTab = b.dataset.tab;
    if (params.get('tab') || open) history.replaceState(null, '', '#/insights');
    renderInsights(view);
  }));
  if (ranged) bindInsRangeBar(view, () => renderInsights(view));
  bindPastReports(view);
  const body = view.querySelector('#ins-body');
  if (ranged && insNeedsDates(tab === 'campaigns' ? { ...q, compare: 'none' } : q)) {
    body.innerHTML = '<div class="empty-state">Pick the dates, then Apply.</div>';
  } else if (tab === 'numbers') await renderInsNumbers(body);
  else if (tab === 'customers') await renderInsCustomers(body);
  else if (tab === 'competitors') await renderInsCompetitors(body);
  else if (tab === 'campaigns') await loadPostCampaigns(body);
  else renderInsTrends(body, reports, open);
  const target = open && view.querySelector('.ins-report.is-open');
  if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/* Shared pieces of every Insights tab, in the same order on each:
   headline → filter chips → number cards → main chart → ranked lists →
   What to do next → details → the note. */

// A tiny bar trend for a number card (Tremor's spark chart): one bar per
// day of the range, no axes. A day with no numbers has no bar (never 0).
function sparkSvg(values) {
  const vals = (values || []).map((v) => (v === null || v === undefined || v === '' ? null : Number(v)));
  const nums = vals.filter((v) => v !== null && !Number.isNaN(v));
  if (vals.length < 2 || !nums.some((v) => v > 0)) return '';
  const W = 120; const H = 26; const max = Math.max(...nums);
  const bw = W / vals.length;
  const gap = bw > 3 ? 1 : 0;
  const bars = vals.map((v, i) => {
    if (!v || v <= 0) return '';
    const h = Math.max(1.5, (v / max) * (H - 2));
    return `<rect x="${(i * bw).toFixed(2)}" y="${(H - h).toFixed(2)}" width="${Math.max(0.6, bw - gap).toFixed(2)}" height="${h.toFixed(2)}" rx="${bw > 4 ? 1 : 0}"/>`;
  }).join('');
  return `<svg class="kpi-spark" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><line x1="0" x2="${W}" y1="${H - 0.5}" y2="${H - 0.5}"/>${bars}</svg>`;
}

// A number card: the number, its change as a badge, what it was before, a
// small trend. "No numbers yet" instead of 0 when there were none.
function insKpi({ label, pair, fmt = NUM, better = 'up', sub = '', spark = null }) {
  const none = pair.now === null || pair.now === undefined;
  const hasBefore = !none && pair.before !== null && pair.before !== undefined;
  const meta = none ? 'No numbers yet' : [hasBefore ? `${fmt(pair.before)} before` : '', sub].filter(Boolean).join(' · ');
  return `
    <div class="kpi ins-kpi">
      <div class="l">${label}</div>
      <div class="ins-kpi-row"><span class="n">${none ? '–' : fmt(pair.now)}</span>${hasBefore ? changePill(pair.now, pair.before, better) : ''}</div>
      ${meta ? `<div class="t">${meta}</div>` : ''}
      ${none ? '' : sparkSvg(spark)}
    </div>`;
}

// The sentence at the top of a tab (nextsteps.js, counted by the server)
// and the range line under it.
function insHeadHtml(v) {
  return `<div class="ins-head">${v.headline ? `<p class="ins-headline">${escapeHtml(v.headline)}</p>` : ''}${v.range && v.range.days ? insRangeLine(v) : ''}</div>`;
}

// Filters: a clicked row narrows the tab to it (Plausible's filters). Kept
// per tab, and cleared when the business changes.
function insFilter(tab) {
  if (state.insFilterClient !== state.activeClient) { state.insFilter = {}; state.insFilterClient = state.activeClient; }
  if (!state.insFilter) state.insFilter = {};
  if (!state.insFilter[tab]) state.insFilter[tab] = {};
  return state.insFilter[tab];
}
const INS_FILTER_LABEL = { platform: 'Platform', topic: 'Topic', channel: 'Channel', who: 'Competitor', campaign: 'Campaign' };
function insChipsHtml(f, names = {}) {
  const on = Object.entries(f).filter(([, val]) => val);
  if (!on.length) return '';
  return `<div class="ins-filters" role="group" aria-label="Filters">
    <span class="ins-report-meta">Showing only</span>
    ${on.map(([k, val]) => `<button type="button" class="ins-chip" data-clear="${escapeHtml(k)}" aria-label="Show all, not only ${escapeHtml(names[val] || val)}">${escapeHtml(INS_FILTER_LABEL[k] || k)}: <b>${escapeHtml(names[val] || val)}</b><span aria-hidden="true">×</span></button>`).join('')}
  </div>`;
}
function bindInsFilters(el, tab, rerender) {
  const f = insFilter(tab);
  el.querySelectorAll('[data-filter]').forEach((b) => b.addEventListener('click', () => {
    const k = b.dataset.filter;
    f[k] = f[k] === b.dataset.value ? '' : b.dataset.value;
    rerender();
  }));
  el.querySelectorAll('[data-clear]').forEach((b) => b.addEventListener('click', () => { f[b.dataset.clear] = ''; rerender(); }));
}

// Ranked rows with a bar behind each label (Plausible and Umami's lists):
// long names stay readable. With filter set, each row is a button.
// rows: [{ key, label, value, before?, sub? }]
function barListHtml({ title, rows, fmt = NUM, valueHead = '', filter = '', active = '', empty = '' }) {
  const max = Math.max(1, ...rows.map((r) => r.value || 0));
  const items = rows.map((r) => {
    const w = r.value ? Math.max(2, Math.round((r.value / max) * 100)) : 0;
    const before = r.before !== null && r.before !== undefined ? `<small>${fmt(r.before)} before</small>` : '';
    const inner = `<span class="bl-bar" style="width:${w}%"></span>
      <span class="bl-label">${escapeHtml(r.label)}${r.sub ? `<small>${escapeHtml(r.sub)}</small>` : ''}</span>
      <span class="bl-val">${r.value === null || r.value === undefined ? '–' : fmt(r.value)}${before}</span>`;
    return filter
      ? `<li><button type="button" class="bl-row is-btn${active === r.key ? ' active' : ''}" data-filter="${escapeHtml(filter)}" data-value="${escapeHtml(r.key)}" aria-pressed="${active === r.key}">${inner}</button></li>`
      : `<li><div class="bl-row">${inner}</div></li>`;
  }).join('');
  return `
    <section class="ic-card bl-card">
      <div class="bl-head"><h3 class="ic-title">${escapeHtml(title)}</h3>${valueHead ? `<span class="bl-vh">${escapeHtml(valueHead)}</span>` : ''}</div>
      ${rows.length ? `<ul class="bar-list">${items}</ul>` : `<p class="ic-note">${escapeHtml(empty)}</p>`}
      ${filter && rows.length > 1 ? `<p class="ic-sub">${active ? 'Click it again to see all.' : 'Click a row to see only that.'}</p>` : ''}
    </section>`;
}

// What to do next (nextsteps.js): fixed rules over the numbers above, as
// GrowthBook's decision statuses. Each button opens a page where the owner
// still decides; nothing is made or sent from here.
const NEXT_KIND = { fix: 'Fix this', keep: 'Keep doing', try: 'Try this', wait: 'Check later' };
function insNextHtml(next) {
  if (!next || !next.length) return '';
  const act = (a, primary) => {
    if (!a) return '';
    const cls = primary ? 'run-btn' : 'link-btn';
    return a.run
      ? `<button type="button" class="${cls}" data-next-run="${escapeHtml(a.run)}">${escapeHtml(a.label)}</button>`
      : `<a class="${cls}" href="${escapeHtml(a.href)}"${a.href.startsWith('#ins-') ? ` data-next-jump="${escapeHtml(a.href.slice(1))}"` : ''}>${escapeHtml(a.label)}</a>`;
  };
  return `
    <section class="ins-next" aria-labelledby="ins-next-title">
      <div class="ins-next-head">
        <h3 class="ic-title" id="ins-next-title">What to do next</h3>
        <p class="ins-report-meta">Picked by fixed rules from the numbers on this page. Nothing happens until you click.</p>
      </div>
      <div class="ins-next-grid">${next.map((c) => `
        <article class="next-card next-${escapeHtml(c.kind)}">
          <span class="next-kind">${escapeHtml(NEXT_KIND[c.kind] || '')}</span>
          <h4>${escapeHtml(c.title)}</h4>
          <p>${escapeHtml(c.why)}</p>
          ${c.action || c.action2 ? `<div class="next-actions">${act(c.action, true)}${act(c.action2, false)}</div>` : ''}
        </article>`).join('')}
      </div>
    </section>`;
}
function bindInsNext(el, { tag } = {}) {
  el.querySelectorAll('[data-next-jump]').forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault();
    const target = el.querySelector(`#${CSS.escape(a.dataset.nextJump)}`);
    if (!target) return;
    if (target.tagName === 'DETAILS') target.open = true;
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }));
  el.querySelectorAll('[data-next-run="tag"]').forEach((b) => b.addEventListener('click', async () => {
    b.disabled = true;
    try { await postDashboard('/dash/topics/tag', { clientName: state.activeClient }); if (tag) tag(); } catch (err) { showToast(err.message, 'error'); b.disabled = false; }
  }));
}

// A sheet's or count's day-by-day numbers from a { columns, rows } table.
const sparkOf = (table) => (table && table.rows ? table.rows.map((r) => parseNum(r[1])) : null);

/* Numbers: posts, messages, enquiries and the owner's own sheets. */
async function renderInsNumbers(el) {
  const f = insFilter('numbers');
  let v;
  try { v = await getDash(`/dash/numbers?${insParams()}${f.platform ? `&platform=${encodeURIComponent(f.platform)}` : ''}`); } catch (err) { el.innerHTML = `<div class="empty-state">${escapeHtml(err.message)}</div>`; return; }
  const p = v.posts;
  const sp = v.spark || {};
  const kpis = [
    insKpi({ label: 'Posts out', pair: p.out, sub: p.out.now ? `${p.measured} with numbers` : '', spark: sp.out }),
    insKpi({ label: 'Views', pair: p.views, spark: sp.views }),
    insKpi({ label: 'Likes', pair: p.likes, spark: sp.likes }),
    insKpi({ label: 'Comments', pair: p.comments, spark: sp.comments }),
    insKpi({ label: 'Customer messages', pair: v.messages, spark: sp.messages, sub: '<a href="#/insights?tab=customers">By topic</a>' }),
    ...(v.hasEnquiries ? [insKpi({ label: 'Enquiries recorded', pair: v.enquiries, spark: sp.enquiries })] : []),
    ...v.sheets.map((s) => (s.error
      ? `<div class="kpi ins-kpi"><div class="l">${escapeHtml(s.label)}</div><div class="n">–</div><div class="t bad">${escapeHtml(s.error)}</div></div>`
      : insKpi({ label: escapeHtml(s.label), pair: { now: s.now, before: s.before }, fmt: s.money ? RM : NUM, sub: escapeHtml(s.from), spark: sparkOf(s.perDay) }))),
  ].join('');
  const hasViews = p.views.now !== null && p.views.now !== undefined;
  const charts = [
    hasViews ? { id: 'views', kind: 'bar', title: 'Views per day', sub: 'Views of posts, on the day each went out', data: v.viewsPerDay } : null,
    (v.messages.now || v.messages.before || v.enquiries.now || v.enquiries.before) ? { id: 'msgs', kind: 'line', title: 'Customer messages per day', data: v.perDay, compare: true } : null,
    ...v.sheets.filter((s) => !s.error && (s.now !== null || s.before !== null)).map((s) => ({ id: `s-${s.id}`, kind: 'line', title: `${s.label} per day`, data: s.perDay, compare: true })),
  ].filter(Boolean);
  const lists = [
    v.byPlatform.length > 1 || f.platform ? barListHtml({
      title: 'Views by platform', valueHead: 'Views', filter: 'platform', active: f.platform,
      rows: v.byPlatform.map((x) => ({ key: x.name, label: x.name, value: x.views, sub: `${x.posts} post${x.posts === 1 ? '' : 's'}${x.avgViews !== null ? ` · ${NUM(x.avgViews)} a post${x.measured < x.posts ? ` (${x.measured} with views)` : ''}` : ' · no numbers yet'}` })),
    }) : '',
    p.top.length ? barListHtml({
      title: 'Most-seen posts', valueHead: 'Views',
      rows: p.top.map((x) => ({ key: x.topic, label: x.topic, value: x.views, sub: [x.platform, shortX(x.day), x.campaign, `${NUM(x.likes)} likes`].filter(Boolean).join(' · ') })),
    }) : '',
  ].filter(Boolean);
  el.innerHTML = `
    ${insHeadHtml(v)}
    ${insChipsHtml(f)}
    <div class="kpis ins-kpis">${kpis}</div>
    ${charts.length ? `<div class="ins-charts">${charts.map((c) => `<div class="ic-card" data-chart="${escapeHtml(c.id)}"></div>`).join('')}</div>` : '<p class="ic-note">No posts with numbers, messages or sheet rows in this range yet, so there is nothing to chart.</p>'}
    ${lists.length ? `<div class="ins-lists">${lists.join('')}</div>` : ''}
    ${insNextHtml(v.next)}
    ${insSheetsHtml(v.sources)}
    <p class="ins-report-meta ins-ads-link">Ad spend and ad results are on the <a href="#/results">Ad results</a> page.</p>
    ${insNoteHtml('numbers')}`;
  charts.forEach((c) => drawInsightChart(el.querySelector(`[data-chart="${CSS.escape(c.id)}"]`), { kind: c.kind, title: c.title, columns: c.data.columns, rows: c.data.rows }, { sub: c.sub, tipLabel: c.compare ? compareTip({ ...v, perDay: c.data }) : undefined }));
  bindInsFilters(el, 'numbers', () => renderInsNumbers(el));
  bindInsNext(el);
  bindInsSheets(el, () => renderInsNumbers(el));
  bindInsNote(el, 'numbers');
}

// The owner's own sheets: picked once (which column is the date, which is
// the number), then read every time the page opens.
function insSheetsHtml(sources) {
  return `
    <details class="ins-findings ins-sheets"${sources.length ? '' : ' open'}>
      <summary>Your own sheets (${sources.length}) · sales, orders, walk-ins</summary>
      ${sources.length ? `<ul class="ins-source-list">${sources.map((s) => `
        <li><span><b>${escapeHtml(s.label)}</b> <span class="ins-report-meta">${escapeHtml(s.app)} › ${escapeHtml(s.table)} · date: ${escapeHtml(s.dateCol)} · ${s.how === 'sum' ? `adds up: ${escapeHtml(s.valueCol)}` : 'counts the rows'}</span></span>
        <button type="button" class="link-btn" data-src-del="${escapeHtml(s.id)}">Remove</button></li>`).join('')}</ul>` : '<p class="ins-report-meta">Add a sheet once: pick it, then say which column has the date and which has the number. It is read again each time you open Insights.</p>'}
      <div class="ins-src-form">
        <div class="ins-form-row">
          <label>Where is it?<select class="src-app"><option value="">Pick…</option></select></label>
          <label class="src-table-wrap">Sheet<select class="src-table"></select><input type="text" class="src-table-text" placeholder="Spreadsheet name › tab" hidden></label>
          <button type="button" class="secondary-btn src-load">Show its columns</button>
        </div>
        <div class="src-cols" hidden></div>
      </div>
    </details>`;
}

function bindInsSheets(el, reload) {
  const box = el.querySelector('.ins-sheets');
  if (!box) return;
  box.querySelectorAll('[data-src-del]').forEach((b) => b.addEventListener('click', async () => {
    try { await postDashboard(`/dash/numbers/sources/${encodeURIComponent(b.dataset.srcDel)}/delete`, { clientName: state.activeClient }); showToast('Removed.', 'success'); reload(); } catch (err) { showToast(err.message, 'error'); }
  }));
  const appSel = box.querySelector('.src-app');
  const tableSel = box.querySelector('.src-table');
  const tableText = box.querySelector('.src-table-text');
  const cols = box.querySelector('.src-cols');
  let choices = null;
  getDash(`/dash/numbers/choices?${mediaQ()}`).then((c) => {
    choices = c;
    const opts = [
      c.files.length ? '<option value="file">Attached file</option>' : '',
      c.records.length ? '<option value="sample-data">Business records</option>' : '',
      c.googleSheets ? '<option value="google-sheets">Google Sheets</option>' : '',
    ].join('');
    appSel.innerHTML = opts ? `<option value="">Pick…</option>${opts}` : '<option value="">Nothing to pick yet</option>';
    if (!opts) cols.hidden = false, cols.innerHTML = '<p class="ic-note">Attach a sales sheet (Excel or CSV) with Add file on any brief, or switch on Google Sheets or Business records in Connected apps.</p>';
  }).catch(() => {});
  appSel.addEventListener('change', () => {
    const a = appSel.value;
    tableText.hidden = a !== 'google-sheets';
    tableSel.hidden = a === 'google-sheets';
    const list = !choices ? [] : a === 'file' ? choices.files : a === 'sample-data' ? choices.records : [];
    tableSel.innerHTML = list.map((n) => `<option value="${escapeHtml(n)}">${escapeHtml(n)}</option>`).join('');
  });
  box.querySelector('.src-load').addEventListener('click', async () => {
    const app = appSel.value;
    const table = app === 'google-sheets' ? tableText.value.trim() : tableSel.value;
    if (!app || !table) { showToast('Pick the sheet first.', 'error'); return; }
    cols.hidden = false;
    cols.innerHTML = '<p class="ic-note">Reading the sheet…</p>';
    let c;
    try { c = await getDash(`/dash/numbers/columns?${mediaQ()}&app=${encodeURIComponent(app)}&table=${encodeURIComponent(table)}`); } catch (err) { cols.innerHTML = `<p class="ic-error">${escapeHtml(err.message)}</p>`; return; }
    const opt = (pick) => c.columns.map((n) => `<option${pick(n) ? ' selected' : ''}>${escapeHtml(n)}</option>`).join('');
    const guessDate = (n) => /date|day|week|tarikh|日期/i.test(n);
    cols.innerHTML = `
      <p class="ins-report-meta">${escapeHtml(c.label)}. First rows: ${c.sample.map((r) => escapeHtml(r.slice(0, 4).join(' · '))).join(' | ')}</p>
      <div class="ins-form-row">
        <label>Name it<input type="text" class="src-label" maxlength="40" placeholder="e.g. Sales (RM)"></label>
        <label>Date column<select class="src-date">${opt(guessDate)}</select></label>
        <label>What to count<select class="src-how"><option value="sum">Add up a number column</option><option value="count">Count the rows (one row = one order)</option></select></label>
        <label class="src-val-wrap">Number column<select class="src-val">${opt((n) => !guessDate(n) && /sales|rm|amount|total|revenue|orders|qty|jualan/i.test(n))}</select></label>
        <label class="ins-check"><input type="checkbox" class="src-money"> It's money (RM)</label>
      </div>
      <button type="button" class="run-btn src-save">Add this sheet</button>`;
    const how = cols.querySelector('.src-how');
    how.addEventListener('change', () => { cols.querySelector('.src-val-wrap').hidden = how.value === 'count'; });
    cols.querySelector('.src-save').addEventListener('click', async () => {
      try {
        await postDashboard('/dash/numbers/sources', {
          clientName: state.activeClient, app, table, label: cols.querySelector('.src-label').value.trim(),
          dateCol: cols.querySelector('.src-date').value, valueCol: cols.querySelector('.src-val').value, how: how.value, money: cols.querySelector('.src-money').checked,
        });
        showToast('Added. Its numbers now show at the top.', 'success');
        reload();
      } catch (err) { showToast(err.message, 'error'); }
    });
  });
}

/* Customers: what people ask, by topic, channel and day. */
async function renderInsCustomers(el) {
  const f = insFilter('customers');
  const fq = ['topic', 'channel'].filter((k) => f[k]).map((k) => `&${k}=${encodeURIComponent(f[k])}`).join('');
  let v;
  try { v = await getDash(`/dash/customers?${insParams()}${fq}`); } catch (err) { el.innerHTML = `<div class="empty-state">${escapeHtml(err.message)}</div>`; return; }
  const k = v.kpis;
  const topicsBox = !v.topics.length ? `
    <section class="ins-report ins-topics-setup">
      <h3 class="ic-title">Sort messages by topic</h3>
      <p class="ins-report-meta">Pick 5 to 7 topics your customers ask about (Price, Booking, Delivery…). The assistant suggests a list from your brand profile and library; you edit it and save. After that each message gets one topic, and you can change it.</p>
      <div class="studio-row"><button type="button" class="run-btn" data-topics-draft>Suggest topics</button><button type="button" class="secondary-btn" data-topics-own>Type my own</button></div>
      <div class="ins-topics-edit" hidden></div>
    </section>` : '';
  const tagLine = v.topics.length && v.untagged && v.tagging
    ? `<div class="ins-banner">Sorting ${v.untagged} message${v.untagged === 1 ? '' : 's'} into your topics… This page updates by itself.</div>` : '';
  const kpis = [
    insKpi({ label: 'Customer messages', pair: k.messages, better: '', spark: sparkOf(v.perDay) }),
    `<div class="kpi ins-kpi"><div class="l">Not replied yet</div><div class="ins-kpi-row"><span class="n">${NUM(k.waiting)}</span></div><div class="t">${k.waiting ? '<a href="#/inbox">Open the Inbox</a>' : 'In this range, from the Inbox'}</div></div>`,
    `<div class="kpi ins-kpi"><div class="l">Asked about most</div><div class="n ins-kpi-word">${k.topTopic ? escapeHtml(k.topTopic.name) : '–'}</div><div class="t">${k.topTopic ? `${k.topTopic.now} message${k.topTopic.now === 1 ? '' : 's'}${k.topTopic.before !== null ? ` · ${k.topTopic.before} before` : ''}` : (v.topics.length ? 'No topics in this range yet' : 'Set your topics above')}</div></div>`,
    `<div class="kpi ins-kpi"><div class="l">Busiest channel</div><div class="n ins-kpi-word">${k.topChannel ? escapeHtml(k.topChannel.name) : '–'}</div><div class="t">${k.topChannel ? `${k.topChannel.now} message${k.topChannel.now === 1 ? '' : 's'}` : 'No messages in this range'}</div></div>`,
  ].join('');
  const hasAny = k.messages.now || k.messages.before;
  const lists = hasAny ? [
    v.topics.length ? barListHtml({
      title: 'What they asked about', valueHead: 'Messages', filter: 'topic', active: f.topic, empty: 'No sorted messages in this range yet.',
      rows: v.byTopic.filter((t) => t.now || t.before).map((t) => ({ key: t.name, label: t.name, value: t.now, before: v.compare ? (t.before ?? 0) : null })),
    }) : '',
    barListHtml({
      title: 'By channel', valueHead: 'Messages', filter: 'channel', active: f.channel,
      rows: v.byChannel.filter((c) => c.now || c.before).map((c) => ({ key: c.name, label: c.name, value: c.now, before: v.compare ? (c.before ?? 0) : null })),
    }),
  ].filter(Boolean) : [];
  const opt = (sel) => v.topics.map((t) => `<option${t === sel ? ' selected' : ''}>${escapeHtml(t)}</option>`).join('');
  el.innerHTML = `
    ${insHeadHtml(v)}
    ${insChipsHtml(f)}
    ${topicsBox}${tagLine}
    <div class="kpis ins-kpis">${kpis}</div>
    ${hasAny ? '<div class="ins-charts"><div class="ic-card" data-chart="day"></div></div>'
    : '<div class="empty-state">No customer messages in this range. Messages come from the <a href="#/inbox">Inbox</a> (pasted, Gmail or WhatsApp) and the enquiries table in Business records.</div>'}
    ${lists.length ? `<div class="ins-lists">${lists.join('')}</div>` : ''}
    ${insNextHtml(v.next)}
    ${v.latest.length ? `<details class="ins-findings" id="ins-msgs"${v.latest.length <= 8 || f.topic || f.channel ? ' open' : ''}><summary>Messages in this range (${v.latest.length}${k.messages.now > v.latest.length ? ` of ${k.messages.now}` : ''})</summary>
      <ul class="ins-msg-list">${v.latest.map((m) => `
        <li>
          <div class="ins-msg-meta">${escapeHtml(shortX(m.day))} · ${escapeHtml(m.channel)}${m.from ? ` · ${escapeHtml(m.from)}` : ''}${m.source === 'records' ? ' · recorded enquiry' : ''}</div>
          <div class="ins-msg-text">${escapeHtml(m.text)}</div>
          ${v.topics.length ? `<label class="ins-msg-topic">Topic <select data-tag="${escapeHtml(m.key)}">${m.topic ? '' : '<option value="" selected>Not sorted yet</option>'}${opt(m.topic)}</select></label>` : ''}
        </li>`).join('')}</ul>
    </details>` : ''}
    ${v.topics.length ? `<details class="ins-findings"><summary>Your topics: ${escapeHtml(v.topics.join(', '))}</summary><div class="ins-topics-edit"></div></details>` : ''}
    ${v.sources.length ? `<p class="ins-report-meta">From: ${escapeHtml(v.sources.join(', '))}.</p>` : ''}
    ${insNoteHtml('customers')}`;
  if (hasAny) {
    drawInsightChart(el.querySelector('[data-chart="day"]'), { kind: 'line', title: 'Messages per day', columns: v.perDay.columns, rows: v.perDay.rows }, { tipLabel: compareTip(v) });
  }
  el.querySelectorAll('[data-tag]').forEach((s) => s.addEventListener('change', async () => {
    if (!s.value) return;
    try { await postDashboard('/dash/tag', { clientName: state.activeClient, key: s.dataset.tag, topic: s.value }); showToast('Topic saved.', 'success'); renderInsCustomers(el); } catch (err) { showToast(err.message, 'error'); }
  }));
  // While messages are being sorted, look again every 8 seconds.
  if (v.tagging) setTimeout(() => { if (document.body.contains(el) && state.insTab === 'customers') renderInsCustomers(el); }, 8000);
  bindInsFilters(el, 'customers', () => renderInsCustomers(el));
  bindInsNext(el, { tag: () => renderInsCustomers(el) });
  bindTopicEditor(el, v.topics, () => renderInsCustomers(el));
  bindInsNote(el, 'customers');
}

function bindTopicEditor(el, topics, reload) {
  const box = el.querySelector('.ins-topics-edit');
  if (!box) return;
  const show = (list) => {
    box.hidden = false;
    box.innerHTML = `
      <label class="ins-topics-label">One topic per line (at most 7; "Other" is always added)
        <textarea rows="7" class="ins-topics-text">${escapeHtml(list.filter((t) => t !== 'Other').join('\n'))}</textarea></label>
      <div class="studio-row"><button type="button" class="run-btn" data-topics-save>Save topics</button></div>
      ${topics.length ? '<p class="ins-report-meta">Messages under a topic you take off move to Other.</p>' : '<p class="ins-report-meta">When you save, the messages you already have are sorted into these topics.</p>'}`;
    box.querySelector('[data-topics-save]').addEventListener('click', async () => {
      const list2 = box.querySelector('.ins-topics-text').value.split('\n').map((t) => t.trim()).filter(Boolean);
      try { await putDashboard('/dash/topics', { clientName: state.activeClient, topics: list2 }); showToast('Topics saved.', 'success'); reload(); } catch (err) { showToast(err.message, 'error'); }
    });
  };
  if (topics.length) { show(topics); return; }
  const draft = el.querySelector('[data-topics-draft]');
  const own = el.querySelector('[data-topics-own]');
  own.addEventListener('click', () => show([]));
  draft.addEventListener('click', async () => {
    draft.disabled = true;
    draft.textContent = 'Suggesting…';
    try { const out = await postDashboard('/dash/topics/draft', { clientName: state.activeClient }); show(out.topics); } catch (err) { showToast(err.message, 'error'); }
    draft.disabled = false;
    draft.textContent = 'Suggest topics';
  });
}

/* Competitors: dated notes of what the owner saw. */
async function renderInsCompetitors(el) {
  const f = insFilter('competitors');
  let v;
  try { v = await getDash(`/dash/competitors?${insParams()}`); } catch (err) { el.innerHTML = `<div class="empty-state">${escapeHtml(err.message)}</div>`; return; }
  if (f.who && !v.competitors.some((c) => c.id === f.who)) f.who = '';
  const names = Object.fromEntries(v.competitors.map((c) => [c.id, c.name]));
  const today = toLocalInput(Date.now()).slice(0, 10);
  const shown = f.who ? v.competitors.filter((c) => c.id === f.who) : v.competitors;
  const timeline = f.who ? v.timeline.filter((x) => x.competitor === f.who) : v.timeline;
  const counted = v.competitors.filter((c) => c.posts.now !== null || c.posts.before !== null);
  el.innerHTML = `
    ${insHeadHtml(v)}
    ${insChipsHtml(f, names)}
    <p class="ins-report-meta">Only what you wrote down is shown; nothing is read from their pages.</p>
    ${shown.length ? `<div class="kpis ins-kpis">${shown.map((c) => `
      <div class="kpi ins-kpi">
        <div class="l">${c.link ? `<a href="${escapeHtml(c.link)}" target="_blank" rel="noopener noreferrer">${escapeHtml(c.name)}</a>` : escapeHtml(c.name)}</div>
        <div class="ins-kpi-row"><span class="n">${c.posts.now === null ? '–' : NUM(c.posts.now)}</span>${c.posts.now !== null && c.posts.before !== null ? changePill(c.posts.now, c.posts.before, '') : ''}</div>
        <div class="t">${c.posts.now === null ? 'Posts not counted' : 'posts seen'}${c.posts.now !== null && c.posts.before !== null ? ` · ${NUM(c.posts.before)} before` : ''}</div>
        <div class="t">${c.lastPrice ? `Last price or promo (${escapeHtml(shortX(c.lastPrice.day))}): ${escapeHtml(c.lastPrice.text)}` : 'No price or promo written down'}</div>
        <div class="t">${c.notes} note${c.notes === 1 ? '' : 's'} in this range${c.lastSeen ? ` · last ${escapeHtml(shortX(c.lastSeen))}` : ''}</div>
      </div>`).join('')}</div>` : ''}
    ${counted.length ? `<div class="ins-lists">${barListHtml({
      title: 'Posts you saw', valueHead: 'Posts', filter: 'who', active: f.who,
      rows: [
        ...counted.map((c) => ({ key: c.id, label: c.name, value: c.posts.now, before: v.compare ? c.posts.before : null })),
      ],
    })}${v.ownPosts && v.ownPosts.now !== null ? barListHtml({
      title: 'Your posts, for reference', valueHead: 'Posts',
      rows: [{ key: 'you', label: clientLabel(state.activeClient), value: v.ownPosts.now, before: v.compare ? v.ownPosts.before : null, sub: 'Counted from your Posts page' }],
    }) : ''}</div>` : ''}
    ${insNextHtml(v.next)}
    <details class="ins-report ins-comp-forms" id="ins-comp-forms"${!v.competitors.length || !v.timeline.length ? ' open' : ''}>
      <summary class="ic-title">${v.competitors.length ? 'Write down what you saw' : 'Add a competitor to follow'}</summary>
      ${v.competitors.length ? `
      <div class="ins-form-row">
        <label>Competitor<select class="cn-who">${v.competitors.map((c) => `<option value="${escapeHtml(c.id)}"${c.id === f.who ? ' selected' : ''}>${escapeHtml(c.name)}</option>`).join('')}</select></label>
        <label>Date seen<input type="date" class="cn-date" max="${today}" value="${today}"></label>
        <label>Posts seen since last time<input type="number" min="0" step="1" class="cn-posts" placeholder="leave empty if you didn't count"></label>
      </div>
      <div class="ins-form-row">
        <label class="grow">Price or promo seen<input type="text" class="cn-price" maxlength="200" placeholder="e.g. Breakfast set RM15, weekdays"></label>
        <label class="grow">Link<input type="url" class="cn-link" placeholder="https://"></label>
      </div>
      <label class="grow">Note<input type="text" class="cn-note" maxlength="300" placeholder="One line about what you noticed"></label>
      <div class="studio-row"><button type="button" class="run-btn" data-cn-save>Save the note</button></div>` : ''}
      <details${v.competitors.length ? '' : ' open'}><summary>${v.competitors.length ? 'Add or remove a competitor' : 'Add one'}</summary>
        <div class="ins-form-row">
          <label class="grow">Name<input type="text" class="cc-name" maxlength="60"></label>
          <label class="grow">Their page (optional)<input type="url" class="cc-link" placeholder="https://"></label>
          <button type="button" class="secondary-btn" data-cc-add>Add</button>
        </div>
        ${v.competitors.length ? `<ul class="ins-source-list">${v.competitors.map((c) => `<li><span>${escapeHtml(c.name)}</span><button type="button" class="link-btn" data-cc-del="${escapeHtml(c.id)}">Remove with its notes</button></li>`).join('')}</ul>` : ''}
      </details>
    </details>
    ${timeline.length ? `<details class="ins-report ins-tl-box" open><summary class="ic-title">What you saw in this range (${timeline.length})</summary>
      <ul class="ins-timeline">${timeline.map((x) => `
        <li><span class="ins-tl-day">${escapeHtml(shortX(x.day))}</span>
          <div><b>${escapeHtml(x.name)}</b>${x.posts !== null ? ` · ${x.posts} post${x.posts === 1 ? '' : 's'} seen` : ''}
            ${x.price ? `<div>Price or promo: ${escapeHtml(x.price)}</div>` : ''}
            ${x.note ? `<div>${escapeHtml(x.note)}</div>` : ''}
            ${x.link ? `<div><a href="${escapeHtml(x.link)}" target="_blank" rel="noopener noreferrer">${escapeHtml(x.link)}</a></div>` : ''}
          </div>
          <button type="button" class="link-btn" data-cn-del="${escapeHtml(x.id)}">Delete</button></li>`).join('')}</ul>
    </details>` : (v.competitors.length ? '<p class="ic-note">No notes in this range yet.</p>' : '')}
    ${v.competitors.length ? insNoteHtml('competitors') : ''}`;
  const reload = () => renderInsCompetitors(el);
  const val = (s) => { const x = el.querySelector(s); return x ? x.value.trim() : ''; };
  const add = el.querySelector('[data-cc-add]');
  add.addEventListener('click', async () => {
    try { await postDashboard('/dash/competitors', { clientName: state.activeClient, name: val('.cc-name'), link: val('.cc-link') }); showToast('Added.', 'success'); reload(); } catch (err) { showToast(err.message, 'error'); }
  });
  const save = el.querySelector('[data-cn-save]');
  if (save) save.addEventListener('click', async () => {
    try {
      await postDashboard('/dash/competitor-notes', { clientName: state.activeClient, competitor: val('.cn-who'), date: val('.cn-date'), posts: val('.cn-posts'), price: val('.cn-price'), link: val('.cn-link'), note: val('.cn-note') });
      showToast('Saved.', 'success'); reload();
    } catch (err) { showToast(err.message, 'error'); }
  });
  el.querySelectorAll('[data-cn-del]').forEach((b) => b.addEventListener('click', async () => {
    try { await postDashboard(`/dash/competitor-notes/${encodeURIComponent(b.dataset.cnDel)}/delete`, { clientName: state.activeClient }); reload(); } catch (err) { showToast(err.message, 'error'); }
  }));
  el.querySelectorAll('[data-cc-del]').forEach((b) => b.addEventListener('click', async () => {
    if (!window.confirm('Remove this competitor and every note about it?')) return;
    try { await postDashboard(`/dash/competitors/${encodeURIComponent(b.dataset.ccDel)}/delete`, { clientName: state.activeClient }); reload(); } catch (err) { showToast(err.message, 'error'); }
  }));
  bindInsFilters(el, 'competitors', reload);
  bindInsNext(el);
  bindInsNote(el, 'competitors');
}

/* Trends: each trend check as a scorecard. */
const SCORE_CLASS = { Yes: 'yes', Partly: 'partly', No: 'no', 'Use it': 'yes', Maybe: 'partly', Skip: 'no' };
function renderInsTrends(el, reports, open) {
  const checks = reports.filter((r) => r.skill === 'trend-monitoring');
  el.innerHTML = `
    <div class="ins-trends-head">
      <p class="ins-report-meta">Paste a trend you spotted (a TikTok format, a sound, a viral post). You get a scorecard: does it fit your brand and customers, is it easy to make, is the timing right.</p>
      <button type="button" class="run-btn" data-trend-run>${icon('trending', 16)} Is this trend for us?</button>
    </div>
    ${checks.length ? checks.map((r) => {
      const s = r.scorecard;
      return `<article class="ins-report ins-score${r.filename === open ? ' is-open' : ''}">
        <header class="ins-score-head">
          <div><h3 class="ic-title">${escapeHtml((s && s.trend) || r.brief || 'Trend check')}</h3>
          <p class="ins-report-meta">${escapeHtml(formatTimestamp(r.timestamp))}</p></div>
          ${s && s.verdict ? `<span class="score-pill big ${SCORE_CLASS[s.verdict] || ''}">${escapeHtml(s.verdict)}</span>` : ''}
        </header>
        ${s && s.rows.length ? `<ul class="score-rows">${s.rows.map((x) => `<li><span class="score-label">${escapeHtml(x.label)}</span><span class="score-pill ${SCORE_CLASS[x.score] || ''}">${escapeHtml(x.score)}</span><span class="score-why">${escapeHtml(x.why)}</span></li>`).join('')}</ul>` : '<p class="ic-note">This check was written before scorecards. Its text is below.</p>'}
        ${s && s.why ? `<p><b>Why:</b> ${escapeHtml(s.why)}</p>` : ''}
        ${s && s.how ? `<p><b>How to join in:</b> ${escapeHtml(s.how)}</p>` : ''}
        <details class="ins-findings"${s && s.rows.length ? '' : ' open'}><summary>Read the full check</summary><div class="ins-body">${findingsHtml(r.body)}</div></details>
      </article>`;
    }).join('') : '<div class="empty-state">No trend checks yet.</div>'}`;
  el.querySelector('[data-trend-run]').addEventListener('click', () => openSkillPanel('trend-monitoring'));
}

/* Past reports: the reading skills' text reports and notes, newest first. */
function insPastReportsHtml(reports, open) {
  const list = reports.filter((r) => r.skill !== 'trend-monitoring');
  if (!list.length) return '';
  const items = list.map((r) => {
    const visual = r.cards.map((c, i) => (c.type === 'chart' || c.type === 'table'
      ? `<div class="ic-card" data-file="${escapeHtml(r.filename)}" data-i="${i}"><p class="ic-note">Reading the numbers...</p></div>`
      : c.type === 'calendar_rows' ? `<div class="ic-card">${insightCalendarHtml(c)}</div>` : '')).join('');
    const appNames = [...new Set(String(r.apps || '').split(';').map((a) => a.split(':')[0].trim()).filter(Boolean))];
    const extras = [r.files ? `Files: ${r.files}` : '', appNames.length ? `Data from: ${appNames.join(', ')}` : ''].filter(Boolean).join(' · ');
    return `
      <article class="ins-report${r.filename === open ? ' is-open' : ''}" id="ins-${escapeHtml(r.filename.replace(/[^a-z0-9-]/gi, '-'))}">
        <header class="ins-report-head">
          <span class="make-icon" aria-hidden="true">${skillIcon(r.skill, 18)}</span>
          <div>
            <h2 class="ins-report-title">${escapeHtml(toLabel(r.skill))}</h2>
            <p class="ins-report-meta">${escapeHtml(formatTimestamp(r.timestamp))}${r.brief ? ` · “${escapeHtml(r.brief.length > 160 ? `${r.brief.slice(0, 160)}…` : r.brief)}”` : ''}</p>
            ${extras ? `<p class="ins-report-meta">${escapeHtml(extras)}</p>` : ''}
          </div>
        </header>
        ${visual ? `<div class="ins-visuals" data-lazy>${visual}</div>` : ''}
        <details class="ins-findings"${r.filename === open && !visual ? ' open' : ''}><summary>Read the findings</summary><div class="ins-body">${findingsHtml(r.body)}</div></details>
      </article>`;
  }).join('');
  const isOpen = open && list.some((r) => r.filename === open);
  return `<details class="ins-past"${isOpen ? ' open' : ''}><summary><h2 class="ins-past-title">Past reports (${list.length})</h2></summary>${items}</details>`;
}

// Past reports' charts are read only once the list is opened.
function bindPastReports(view) {
  const past = view.querySelector('.ins-past');
  if (!past) return;
  const load = () => past.querySelectorAll('.ic-card[data-file]:not([data-done])').forEach((el) => { el.dataset.done = '1'; loadInsightCard(el, el.dataset.file, el.dataset.i); });
  if (past.open) load();
  past.addEventListener('toggle', () => { if (past.open) load(); });
}

// Post campaigns: views, likes and comments added up per campaign (the name
// given to posts on the Posts page; not Meta ad campaigns). Numbers come from
// Meta for posts pendpost published, or from the owner on each post card.
async function loadPostCampaigns(el, fresh) {
  let data = fresh;
  if (!data) {
    try { data = await getDash(`/results/campaigns?${insParams()}`); } catch (err) { el.innerHTML = `<div class="empty-state">${escapeHtml(err.message)}</div>`; return; }
  }
  const f = insFilter('campaigns');
  if (f.campaign && !data.campaigns.some((c) => c.name === f.campaign)) f.campaign = '';
  const n = (v) => (v === null || v === undefined ? '–' : Number(v).toLocaleString('en-MY'));
  const posts = f.campaign ? data.posts.filter((p) => p.campaign === f.campaign) : data.posts;
  // The number cards add up the posts shown (one campaign when filtered).
  const has = (p, k) => p.results && p.results[k] !== null && p.results[k] !== undefined;
  const total = (k) => (posts.some((p) => has(p, k)) ? posts.reduce((s, p) => s + (has(p, k) ? p.results[k] : 0), 0) : null);
  const withViews = posts.filter((p) => has(p, 'views'));
  const views = total('views');
  const kpis = [
    insKpi({ label: 'Posts out', pair: { now: posts.length, before: null } }),
    insKpi({ label: 'With numbers', pair: { now: posts.filter((p) => p.results).length, before: null }, sub: posts.length ? `of ${posts.length}` : '' }),
    insKpi({ label: 'Views', pair: { now: views, before: null } }),
    insKpi({ label: 'Views per post', pair: { now: withViews.length ? Math.round(views / withViews.length) : null, before: null }, sub: withViews.length ? `${withViews.length} post${withViews.length === 1 ? '' : 's'} with views` : '' }),
    insKpi({ label: 'Likes', pair: { now: total('likes'), before: null } }),
    insKpi({ label: 'Comments', pair: { now: total('comments'), before: null } }),
  ].join('');
  const named = data.campaigns.filter((c) => c.name);
  const list = named.length ? barListHtml({
    title: 'Views per post, by campaign', valueHead: 'Views a post', filter: 'campaign', active: f.campaign,
    rows: named.map((c) => ({ key: c.name, label: c.name, value: c.avgViews, sub: `${c.measured} of ${c.posts} post${c.posts === 1 ? '' : 's'} with numbers${c.orders ? ` · ${n(c.orders)} orders or enquiries` : ''}` })),
  }) : '';
  const rows = data.campaigns.map((c) => `
    <tr${f.campaign && c.name === f.campaign ? ' class="is-picked"' : ''}>
      <td>${c.name ? escapeHtml(c.name) : '<i>No campaign</i>'}</td>
      <td class="num">${c.posts}</td>
      <td class="num">${c.measured}</td>
      <td class="num">${n(c.views)}</td>
      <td class="num"><b>${n(c.avgViews)}</b></td>
      <td class="num">${n(c.likes)}</td>
      <td class="num">${n(c.comments)}</td>
      <td class="num">${n(c.replies)}</td>
      <td class="num">${n(c.orders)}</td>
    </tr>`).join('');
  const when = data.meta && data.meta.lastFetch ? new Date(data.meta.lastFetch).toLocaleString('en-MY', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '';
  const metaLine = data.meta && data.meta.live
    ? `<div class="studio-row"><button type="button" class="secondary-btn" id="ins-campaigns-refresh">Get the latest numbers from Meta</button><span class="ins-report-meta">${when ? `Last read ${escapeHtml(when)}.` : 'Not read yet.'}</span></div>`
    : '';
  el.innerHTML = `
    ${insHeadHtml({ headline: data.headline, range: data.range || { label: 'all time', days: 0 }, compare: null })}
    ${insChipsHtml(f)}
    ${data.posts.length ? `<div class="kpis ins-kpis">${kpis}</div>` : `<p class="ic-note">${data.range ? 'No posts went out in this range. Pick a longer range, or tick a post as posted on the Posts page.' : 'No posts are out yet. Once you tick a post as posted, or pendpost publishes it, it shows here.'}</p>`}
    ${list ? `<div class="ins-lists ins-lists-one">${list}</div>` : ''}
    ${insNextHtml(data.next)}
    ${data.note ? `<p class="ic-note">${escapeHtml(data.note)}</p>` : ''}
    ${metaLine}
    ${data.campaigns.length ? `<details class="ins-report ins-campaigns">
      <summary class="ic-title">All the numbers, by campaign</summary>
      <p class="ins-report-meta">Posts whose Post on date is in this range. Numbers come from Meta for posts scheduled here, or from what you typed on each post. Posts with no numbers yet are not counted as 0.</p>
      <div class="table-scroll res-table" tabindex="0" role="region" aria-label="Post campaigns">
        <table>
          <thead><tr><th>Campaign</th><th class="num">Posts out</th><th class="num">With numbers</th><th class="num">Views</th><th class="num">Views per post</th><th class="num">Likes</th><th class="num">Comments</th><th class="num">Replies</th><th class="num">Orders or enquiries</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    </details>` : ''}
    ${posts.length ? `<details class="ins-report ins-findings ins-posts" id="ins-posts"${posts.some((x) => !x.results) || f.campaign ? ' open' : ''}>
      <summary class="ic-title">Posts that are out (${posts.length}) · add or change their numbers</summary>
      <ul class="ins-post-list">${posts.map((x) => {
        const r = x.results;
        const own = r && r.source === 'owner' ? r : {};
        const v = (k) => (own[k] === null || own[k] === undefined ? '' : escapeHtml(String(own[k])));
        const wk = x.week ? new Date(`${x.week}T00:00:00`).toLocaleDateString('en-MY', { day: 'numeric', month: 'short' }) : '';
        return `<li data-id="${escapeHtml(x.id)}">
          <div class="ins-post-row">
            <div><b>${x.platform ? `${escapeHtml(x.platform)} · ` : ''}${escapeHtml(x.topic)}</b>
              <div class="ins-report-meta">${x.campaign ? `Campaign: ${escapeHtml(x.campaign)}` : 'No campaign'}${wk ? ` · week of ${escapeHtml(wk)}` : ''}</div>
              <div>${r ? `${escapeHtml(resultsLine(r))} <span class="ins-report-meta">(${r.source === 'meta' ? 'from Meta' : 'you typed'})</span>` : '<span class="ins-report-meta">No numbers yet</span>'}</div>
            </div>
            ${r && r.source === 'meta' ? '' : `<button type="button" class="secondary-btn" data-pr-open>${r ? 'Change' : 'Add the numbers'}</button>`}
          </div>
          <div class="post-results-form" hidden>
            <div class="post-results-fields">
              ${resultFieldsHtml(x.platform, v)}
            </div>
            <label class="pr-link-label">Link to the post (optional)<input type="url" class="pr-link" placeholder="https://" value="${escapeHtml(own.link || '')}"></label>
            <div class="studio-row"><button type="button" class="run-btn" data-pr-save>Save</button>${r ? '<button type="button" class="link-btn" data-pr-clear>Take the numbers off</button>' : ''}</div>
          </div>
        </li>`;
      }).join('')}</ul>
    </details>` : ''}`;
  el.querySelectorAll('.ins-post-list li').forEach((li) => {
    const form = li.querySelector('.post-results-form');
    const save = async (results) => {
      try {
        await postDashboard(`/plan/tasks/${encodeURIComponent(li.dataset.id)}/results`, { clientName: state.activeClient, results });
        showToast(results ? 'Saved. The campaign totals are updated.' : 'Numbers taken off.', 'success');
        loadPostCampaigns(el);
      } catch (err) { showToast(err.message, 'error'); }
    };
    const open = li.querySelector('[data-pr-open]');
    if (open) open.addEventListener('click', () => { form.hidden = !form.hidden; if (!form.hidden) form.querySelector('input').focus(); });
    li.querySelector('[data-pr-save]').addEventListener('click', () => save(readResultFields(li)));
    const clear = li.querySelector('[data-pr-clear]');
    if (clear) clear.addEventListener('click', () => save(null));
  });
  bindInsFilters(el, 'campaigns', () => loadPostCampaigns(el, data));
  bindInsNext(el);
  const btn = el.querySelector('#ins-campaigns-refresh');
  if (btn) {
    btn.addEventListener('click', async () => {
      btn.disabled = true;
      btn.textContent = 'Reading the numbers from Meta…';
      try {
        const out = await postDashboard('/results/refresh', { clientName: state.activeClient, ...insRangeBody() });
        loadPostCampaigns(el, out);
        showToast('Got the latest numbers from Meta.', 'success');
      } catch (err) {
        showToast(err.message, 'error');
        btn.disabled = false;
        btn.textContent = 'Get the latest numbers from Meta';
      }
    });
  }
}

/* ---------- Make cards (makecards.js) ---------- */

// What a skill asked the system to make from its draft, checked by the
// server against a fixed catalog. Each card is a button: the server makes it
// only when the owner clicks. Charts, tables and calendar rows belong on the
// Insights page; photos, videos and Canva designs stay with the draft.
const MAKE_PRESETS = { clean: 'Clean shop photo', lifestyle: 'In a real setting', festive: 'Festive season', flatlay: 'Flat lay', banner: 'Space for text', custom: 'Your own setting' };
const MAKE_MOTIONS = { push: 'Slow zoom in', orbit: 'Turn around it', ambient: 'Still camera, gentle movement' };
const MAKE_CANVA = {
  instagram_post: 'Instagram post', instagram_carousel: 'Instagram carousel', story: 'Story', presentation: 'Presentation',
  document: 'Document', youtube_thumbnail: 'YouTube thumbnail', facebook_post: 'Facebook post', shop_product_image: 'Shop product image',
};
const MAKE_APPS = { 'google-sheets': 'Google Sheets', meta: 'Meta (Facebook and Instagram)', 'sample-data': 'Business records', file: 'Attached file' };

function makeCardView(c) {
  switch (c.type) {
    case 'photo':
      return {
        icon: 'image', title: 'Photo from your real product photo',
        detail: [MAKE_PRESETS[c.preset] || c.preset, c.aspect, c.count > 1 ? `${c.count} photos` : '', c.scene].filter(Boolean).join(' · '),
        button: 'Make photo', note: 'Pick your real product photo below. Nothing is made until you click Make.',
      };
    case 'video':
      return {
        icon: 'video', title: 'Short video from a checked photo',
        detail: [MAKE_MOTIONS[c.motion] || c.motion, c.aspect, c.note].filter(Boolean).join(' · '),
        button: 'Make video', note: 'You see the price before anything is made.',
      };
    case 'canva_design':
      return {
        icon: 'layers', title: `Canva ${MAKE_CANVA[c.format] || c.format}: ${c.title}`,
        detail: `${c.pages.length} ${c.pages.length === 1 ? 'page' : 'pages'}${c.uses_product_photo ? ' · leaves space for your product photo' : ''}`,
        button: 'Make in Canva', note: 'A new design in your own Canva, with this draft\'s text. Takes about 1 to 2 minutes.',
      };
    case 'chart':
    case 'table': {
      const src = c.source || {};
      return {
        icon: 'chart', title: `${c.type === 'chart' ? 'Chart' : 'Table'}: ${c.title}`,
        detail: `From ${MAKE_APPS[src.app] || src.app}${src.table ? ` › ${src.table}` : ''}`,
        button: 'Show on Insights', note: 'Drawn from the real rows when you open it.', insights: true,
      };
    }
    case 'calendar_rows':
      return {
        icon: 'calendar', title: `${c.rows.length} planned ${c.rows.length === 1 ? 'post' : 'posts'} for your calendar`,
        detail: c.rows.slice(0, 3).map((r) => `${r.date} ${r.platform}: ${r.post_idea}`).join(' · ') + (c.rows.length > 3 ? ` · and ${c.rows.length - 3} more` : ''),
        button: 'Show on Insights', insights: true,
      };
    default:
      return null;
  }
}

/* ---------- Fill in what's missing ([NEED: ...]) ---------- */
// A draft writes [NEED: ...] where it would otherwise have to guess (a price,
// the order WhatsApp number). Each one gets a box under the draft: the answer
// goes into the text, and with Save to library ticked, into the business
// library so later drafts already know it.
// Also plain placeholders such as "[WhatsApp number]" or "[your name]",
// but not markdown links, tick boxes or [EXTERNAL ...] labels.
const NEED_RE = /\[(NEED:\s*)?([^[\]\n]{2,120})\](?!\()/gi;

// [{ label, raws }]: one entry per missing detail, with every way it was written.
function needsInText(text) {
  const byLabel = new Map();
  for (const m of String(text || '').matchAll(NEED_RE)) {
    const label = m[2].trim();
    if (!m[1] && (!/[a-z]/.test(label) || /^external\b/i.test(label) || label.length > 60)) continue;
    const key = label.toLowerCase();
    if (!byLabel.has(key)) byLabel.set(key, { label, raws: new Set() });
    byLabel.get(key).raws.add(m[0]);
  }
  return [...byLabel.values()];
}

// Contact details go under How to reach us; anything else is a fact.
function librarySectionFor(need) {
  return /whatsapp|phone|number|e-?mail|link|url|website|contact|address|shop page|store page/i.test(need) ? 'contacts' : 'facts';
}

function renderNeedFill() {
  const el = document.getElementById('panel-needs');
  const editor = document.getElementById('panel-output-text');
  const needs = panelDraft.filename ? needsInText(editor.value) : [];
  if (!needs.length) { el.hidden = true; el.innerHTML = ''; return; }
  el.innerHTML = `
    <h3 class="make-head">Fill in what's missing</h3>
    <p class="output-hint">The draft left these blank instead of guessing. Type the answer to put it in the draft. Keep Save to library ticked so new drafts already know it.</p>
    <ul class="need-list">
      ${needs.map((n, i) => `
        <li class="need-row">
          <label class="brief-label" for="need-${i}">${escapeHtml(n.label.charAt(0).toUpperCase() + n.label.slice(1))}</label>
          <div class="panel-revise-row">
            <input type="text" id="need-${i}" autocomplete="off">
            <button type="button" class="run-btn" data-need="${i}">Fill in</button>
          </div>
          <label class="need-save"><input type="checkbox" id="need-save-${i}" checked> Save to library</label>
        </li>`).join('')}
    </ul>`;
  el.hidden = false;
  const fill = async (i) => {
    const need = needs[i].label;
    const value = document.getElementById(`need-${i}`).value.trim();
    if (!value) { fieldError(document.getElementById(`need-${i}`), 'Type the answer first.'); return; }
    for (const raw of needs[i].raws) editor.value = editor.value.split(raw).join(value);
    editor.dispatchEvent(new Event('input'));
    let saved = false;
    if (document.getElementById(`need-save-${i}`).checked) {
      const section = librarySectionFor(need);
      const label = need.charAt(0).toUpperCase() + need.slice(1);
      const item = section === 'contacts' ? { label, value } : { text: `${label}: ${value}`, source: 'Owner, filled in a draft' };
      try {
        const res = await fetch('/library/add', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ clientName: state.activeClient, section, item }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Could not save it to your brand profile.');
        saved = true;
      } catch (err) {
        showToast(`Put in the draft, but not saved to your brand profile: ${err.message}`, 'error');
      }
    }
    if (saved) showToast('Put in the draft and saved to your brand profile.', 'success');
    else if (!document.getElementById(`need-save-${i}`).checked) showToast('Put in the draft.', 'success');
    renderNeedFill();
  };
  el.querySelectorAll('[data-need]').forEach((btn) => btn.addEventListener('click', () => fill(Number(btn.dataset.need))));
  el.querySelectorAll('input[type="text"]').forEach((input, i) => input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); fill(i); }
  }));
}

function renderMakeCards(skillName, filename) {
  const el = document.getElementById('panel-make');
  const cards = filename ? panelDraft.make : [];
  const views = cards.map((c, i) => ({ c, i, v: makeCardView(c) })).filter((x) => x.v);
  if (!views.length) { el.hidden = true; el.innerHTML = ''; return; }
  el.innerHTML = `
    <h3 class="make-head">Make from this draft</h3>
    <ul class="make-list">
      ${views.map(({ i, v }) => `
        <li class="make-card">
          <span class="make-icon" aria-hidden="true">${icon(v.icon, 18)}</span>
          <div class="make-body">
            <p class="make-title">${escapeHtml(v.title)}</p>
            ${v.detail ? `<p class="make-detail">${escapeHtml(v.detail)}</p>` : ''}
            ${v.note && !v.disabled ? `<p class="make-note">${escapeHtml(v.note)}</p>` : ''}
          </div>
          <button type="button" class="${v.disabled ? 'secondary-btn' : 'run-btn'} make-btn" data-make="${i}"${v.disabled ? ` disabled title="${escapeHtml(v.disabled)}"` : ''}>${escapeHtml(v.button)}</button>
          ${v.disabled ? `<span class="make-soon">${escapeHtml(v.disabled)}</span>` : ''}
        </li>`).join('')}
    </ul>
    <div class="make-photo" id="make-photo" hidden></div>
    <div class="make-canva" id="make-canva" hidden></div>`;
  el.hidden = false;
  if (cards.some((c) => c.type === 'canva_design')) renderCanvaDesigns(filename);
  // Photos already made for this draft open the maker straight away.
  const photoCard = cards.find((c) => c.type === 'photo');
  if (photoCard) openMakePhoto(photoCard, filename, { onlyIfMade: true });
  el.querySelectorAll('.make-btn:not([disabled])').forEach((btn) => {
    btn.addEventListener('click', () => {
      const card = cards[Number(btn.dataset.make)];
      if (card && makeCardView(card).insights) {
        closeSkillPanel();
        location.hash = `#/insights?open=${encodeURIComponent(filename)}`;
        return;
      }
      if (card && card.type === 'photo') {
        openMakePhoto(card, filename);
        return;
      }
      if (card && card.type === 'canva_design') {
        makeInCanva(btn, filename, Number(btn.dataset.make));
        return;
      }
      if (card && card.type === 'video') {
        openStudioFrom({ text: panelFullText(), skillName, draft: filename, taskId: panelTaskId(), postTopic: state.panelTaskTopic || '', card });
      }
    });
  });
}

/* ---------- Make in Canva, under the draft ---------- */

// One click makes a new design in the owner's Canva (canva.js); the designs
// made from this draft are listed with their preview and an Open in Canva link.
// The design is made as a background job on the server; while one is
// running, this asks again every 5 seconds. A failure stays shown here
// (not a passing toast) until the owner tries again.
let canvaPoll = null;
async function renderCanvaDesigns(filename) {
  const box = document.getElementById('make-canva');
  if (!box) return;
  let items = [];
  let jobs = [];
  try { ({ items, jobs = [] } = await fetchJson(`/canva/designs?${mediaQ()}&draft=${encodeURIComponent(filename)}`)); } catch (err) { return; }
  if (panelDraft.filename !== filename || !document.body.contains(box)) return;
  const making = jobs.filter((j) => j.state === 'making');
  const failed = jobs.filter((j) => j.state === 'failed');
  document.querySelectorAll('.make-btn').forEach((b) => {
    const card = panelDraft.make[Number(b.dataset.make)];
    if (!card || card.type !== 'canva_design') return;
    const busy = making.some((j) => j.index === Number(b.dataset.make));
    b.disabled = busy;
    b.textContent = busy ? 'Making…' : 'Make in Canva';
  });
  clearTimeout(canvaPoll);
  if (making.length) canvaPoll = setTimeout(() => { if (panelDraft.filename === filename) renderCanvaDesigns(filename); }, 5000);
  if (box.dataset.wasMaking && !making.length && !failed.length && items.length) showToast(items[items.length - 1].thumb ? 'Your Canva design is ready below.' : 'Your Canva design is ready. Open it in Canva to see it.', 'success');
  box.dataset.wasMaking = making.length ? '1' : '';
  if (!items.length && !making.length && !failed.length) { box.hidden = true; box.innerHTML = ''; return; }
  const mins = (j) => Math.max(0, Math.round((Date.now() - j.startedAt) / 60000));
  box.innerHTML = `
    <p class="mp-step">Canva designs from this draft</p>
    ${making.map((j) => `<p class="mc-making" role="status">Making the design in your Canva… usually 1 to 3 minutes${mins(j) ? ` (${mins(j)} min so far)` : ''}. You can keep editing the text or close this box.</p>`).join('')}
    ${failed.map((j) => `<p class="ic-error" role="alert">${escapeHtml(j.error)}</p>`).join('')}
    <ul class="mp-grid">
      ${items.map((d, n) => `
        <li class="mp-item">
          ${d.thumb
            ? `<img src="${escapeHtml(`${d.thumb}&${mediaQ()}`)}" alt="Design ${n + 1}: ${escapeHtml(d.title)}">`
            : `<div class="mc-nothumb">${icon('layers', 26)}<span>Canva draws the preview after you open the design once.</span>
                ${d.pageText.length ? `<ol class="mc-pages">${d.pageText.map((t) => `<li>${escapeHtml(t)}</li>`).join('')}</ol>` : ''}</div>`}
          <div class="mp-item-head"><b>Design ${n + 1}</b><span class="mp-cost">${d.pages} ${d.pages === 1 ? 'page' : 'pages'}</span></div>
          <div class="mp-actions">
            <a class="run-btn" href="${escapeHtml(d.editUrl)}" target="_blank" rel="noopener noreferrer">Open in Canva</a>
            ${d.thumb ? '' : `<button type="button" class="secondary-btn" data-refresh="${escapeHtml(d.id)}">Refresh preview</button>`}
          </div>
        </li>`).join('')}
    </ul>
    ${items.length ? '<p class="mp-note">It\'s a draft in your Canva: change anything there, then download or share it from Canva. Nothing is posted.</p>' : ''}`;
  box.hidden = false;
  box.querySelectorAll('[data-refresh]').forEach((b) => b.addEventListener('click', async () => {
    b.disabled = true;
    b.textContent = 'Asking Canva…';
    try {
      const out = await postDashboard(`/canva/${encodeURIComponent(b.dataset.refresh)}/refresh`, { clientName: state.activeClient });
      showToast(out.ready ? 'Preview updated.' : 'Canva has no preview yet. Open the design in Canva once, then try again.', out.ready ? 'success' : 'error');
    } catch (err) { showToast(err.message, 'error'); }
    if (panelDraft.filename === filename) renderCanvaDesigns(filename);
  }));
}

async function makeInCanva(btn, filename, index) {
  const box = document.getElementById('make-canva');
  btn.disabled = true;
  btn.textContent = 'Making…';
  try {
    await postDashboard('/canva/make', { clientName: state.activeClient, draft: filename, i: index });
  } catch (err) {
    // e.g. Canva not switched on for this business: keep the reason in view.
    btn.disabled = false;
    btn.textContent = 'Make in Canva';
    if (box) {
      box.hidden = false;
      box.innerHTML = `<p class="mp-step">Canva designs from this draft</p><p class="ic-error" role="alert">${escapeHtml(err.message)}${/Connected apps/.test(err.message) ? ' <a href="#/apps">Open Connected apps</a>' : ''}</p>`;
    }
    return;
  }
  renderCanvaDesigns(filename);
}

/* ---------- Make photo, under the draft ---------- */

// The photo card's settings, the owner's real product photo, one click: the
// server asks Gemini (media.js, same prompt and daily limits as Photos &
// videos). Every photo made for this draft stays here as a version
// (Photo 1, Photo 2...) and needs the owner's product check before use.
async function openMakePhoto(card, filename, { onlyIfMade = false } = {}) {
  const box = document.getElementById('make-photo');
  if (!box || !filename) return;
  let st;
  let items;
  try {
    [st, { items }] = await Promise.all([fetchJson(`/media/status?${mediaQ()}`), fetchJson(`/media?${mediaQ()}`)]);
  } catch (err) {
    if (!onlyIfMade) showToast('Photos & videos could not be loaded. Try again.', 'error');
    return;
  }
  if (panelDraft.filename !== filename || !document.body.contains(box)) return;
  const madeFor = (list) => list.filter((i) => i.kind === 'photo' && i.source === 'gemini' && i.fromDraft === filename).sort((a, b) => a.createdAt - b.createdAt);
  if (onlyIfMade && !madeFor(items).length) return;

  if (!state.makePhoto || state.makePhoto.filename !== filename) {
    state.makePhoto = { filename, sourceId: '', imported: {}, preset: card.preset, scene: card.scene || '', aspect: card.aspect, count: card.count || 1 };
  }
  const mp = state.makePhoto;
  const realPhotos = () => items.filter((i) => i.kind === 'photo' && i.source === 'upload' && i.file);
  if (!mp.sourceId && realPhotos().length === 1) mp.sourceId = realPhotos()[0].id;
  let busy = false;

  const reload = async () => {
    try { ({ items } = await fetchJson(`/media?${mediaQ()}`)); } catch (err) { /* keep what is shown */ }
    if (panelDraft.filename === filename && document.body.contains(box)) render();
  };

  function render() {
    const made = madeFor(items);
    const attached = (state.panelFiles || []).filter((f) => f.id && f.kind === 'image' && !mp.imported[f.id]);
    const preset = st.presets[mp.preset] || {};
    const cost = (st.gemini.priceUsd || 0) * mp.count;
    const left = Math.max(0, st.limits.images - st.used.images);
    const option = (value, label, on) => `<option value="${escapeHtml(value)}"${on ? ' selected' : ''}>${escapeHtml(label)}</option>`;
    box.innerHTML = `
      <h4 class="mp-head">Make the photo</h4>
      <p class="mp-step">1. Your real product photo</p>
      <div class="mp-sources" role="radiogroup" aria-label="Your real product photo">
        ${realPhotos().map((i) => `
          <button type="button" class="mp-src${i.id === mp.sourceId ? ' is-on' : ''}" role="radio" aria-checked="${i.id === mp.sourceId}" data-src="${escapeHtml(i.id)}">
            <img src="${escapeHtml(mediaSrc(i))}" alt=""><span>${escapeHtml(i.title)}</span>
          </button>`).join('')}
        ${attached.map((f) => `
          <button type="button" class="mp-src mp-attached" data-file="${escapeHtml(f.id)}">
            <span class="mp-ph" aria-hidden="true">${icon('image', 20)}</span><span>Use ${escapeHtml(f.name)} (attached)</span>
          </button>`).join('')}
        <button type="button" class="mp-src mp-upload" id="mp-upload"><span class="mp-ph" aria-hidden="true">+</span><span>Upload a photo</span></button>
        <input type="file" id="mp-upload-input" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" hidden>
      </div>
      <p class="mp-step">2. The new photo</p>
      <div class="mp-settings">
        <label>Kind <select id="mp-preset">${Object.entries(st.presets).map(([id, p]) => option(id, p.label, id === mp.preset)).join('')}</select></label>
        <label>Size <select id="mp-aspect">${Object.entries(st.aspects).map(([a, l]) => option(a, `${a} · ${l}`, a === mp.aspect)).join('')}</select></label>
        <label>How many <select id="mp-count">${[1, 2, 3, 4].map((n) => option(String(n), String(n), n === mp.count)).join('')}</select></label>
        <label class="mp-scene">Setting${preset.needsScene ? ' (needed for this kind)' : ''}
          <input type="text" id="mp-scene" maxlength="400" value="${escapeHtml(mp.scene)}" placeholder="${escapeHtml(preset.hint || 'Where the product is, the light, a few props')}">
        </label>
      </div>
      ${st.gemini.ready ? '' : '<p class="ic-error">Photos are not set up: add GEMINI_API_KEY to .env and restart the dashboard.</p>'}
      <div class="mp-go">
        <button type="button" class="run-btn" id="mp-make"${!st.gemini.ready || busy ? ' disabled' : ''}>${busy ? 'Making… about 10 to 30 seconds' : `Make ${mp.count} photo${mp.count === 1 ? '' : 's'}`}</button>
        <span class="mp-cost">About US$${cost.toFixed(2)} with Gemini · ${left} of today's ${st.limits.images} photos left</span>
      </div>
      ${made.length ? `
        <p class="mp-step">Photos for this draft</p>
        <ul class="mp-grid">
          ${made.map((i, n) => `
            <li class="mp-item">
              <img src="${escapeHtml(mediaSrc(i))}" alt="Photo ${n + 1}: ${escapeHtml(i.title)}">
              <div class="mp-item-head"><b>Photo ${n + 1}</b><span class="mp-chip ${i.check === 'ok' ? 'ok' : 'todo'}">${i.check === 'ok' ? 'Checked ✓' : 'Needs your check'}</span></div>
              <div class="mp-actions">
                <button type="button" class="${i.check === 'ok' ? 'secondary-btn' : 'run-btn'}" data-check="${escapeHtml(i.id)}">${i.check === 'ok' ? 'Compare' : 'Compare and check'}</button>
                ${panelTaskId() ? `<button type="button" class="secondary-btn" data-post="${escapeHtml(i.id)}">Add to this post</button>` : ''}
                <button type="button" class="link-btn" data-del="${escapeHtml(i.id)}">Delete</button>
              </div>
            </li>`).join('')}
        </ul>
        <p class="mp-note">Only photos you've checked can be scheduled or turned into a video. Look at the shape, colours, label and any printed words.</p>` : ''}`;
    box.hidden = false;
    wire();
  }

  function wire() {
    box.querySelectorAll('[data-src]').forEach((b) => b.addEventListener('click', () => { mp.sourceId = b.dataset.src; render(); }));
    box.querySelectorAll('[data-file]').forEach((b) => b.addEventListener('click', async () => {
      b.disabled = true;
      try {
        const out = await postDashboard('/media/from-file', { clientName: state.activeClient, fileId: b.dataset.file });
        mp.imported[b.dataset.file] = out.item.id;
        items = [out.item, ...items];
        mp.sourceId = out.item.id;
        render();
      } catch (err) { b.disabled = false; showToast(err.message, 'error'); }
    }));
    const input = box.querySelector('#mp-upload-input');
    box.querySelector('#mp-upload').addEventListener('click', () => input.click());
    input.addEventListener('change', async () => {
      const file = input.files && input.files[0];
      if (!file) return;
      try {
        const out = await postDashboard('/media/upload', { clientName: state.activeClient, name: file.name.replace(/\.[^.]+$/, ''), base64: await readFileBase64(file) });
        items = [out.item, ...items];
        mp.sourceId = out.item.id;
        render();
      } catch (err) { showToast(err.message, 'error'); }
    });
    box.querySelector('#mp-preset').addEventListener('change', (e) => { mp.preset = e.target.value; render(); });
    box.querySelector('#mp-aspect').addEventListener('change', (e) => { mp.aspect = e.target.value; });
    box.querySelector('#mp-count').addEventListener('change', (e) => { mp.count = Number(e.target.value); render(); });
    box.querySelector('#mp-scene').addEventListener('input', (e) => { mp.scene = e.target.value; });
    box.querySelector('#mp-make').addEventListener('click', async () => {
      if (!mp.sourceId) { showToast('Pick your real product photo first (step 1).', 'error'); return; }
      if ((st.presets[mp.preset] || {}).needsScene && !mp.scene.trim()) { showToast('Describe the setting for this kind of photo.', 'error'); return; }
      busy = true;
      render();
      try {
        const out = await postDashboard('/media/images', {
          clientName: state.activeClient, sourceId: mp.sourceId, preset: mp.preset, scene: mp.scene, aspect: mp.aspect, count: mp.count,
          draft: filename, postId: panelTaskId(),
        });
        if (out.items.length) showToast(`${out.items.length} new photo${out.items.length === 1 ? '' : 's'} below. Compare and check before using.`, 'success');
        if (out.errors && out.errors.length) showToast(out.errors.join(' '), 'error');
        st = await fetchJson(`/media/status?${mediaQ()}`).catch(() => st);
      } catch (err) { showToast(err.message, 'error'); }
      busy = false;
      await reload();
    });
    box.querySelectorAll('[data-check]').forEach((b) => b.addEventListener('click', () => {
      const item = items.find((i) => i.id === b.dataset.check);
      if (item) openMediaCompare(item, items, reload);
    }));
    box.querySelectorAll('[data-post]').forEach((b) => b.addEventListener('click', async () => {
      const item = items.find((i) => i.id === b.dataset.post);
      try {
        await planFetch(`/plan/tasks/${encodeURIComponent(panelTaskId())}`, 'PATCH', { clientName: state.activeClient, media: b.dataset.post });
        showToast(item && item.check !== 'ok' ? 'Added to the post. Compare and check it before it can be posted.' : 'Added to the post.', 'success');
      } catch (err) { showToast(err.message, 'error'); }
    }));
    box.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', async () => {
      if (!confirm('Delete this AI photo?')) return;
      try {
        await postDashboard(`/media/${encodeURIComponent(b.dataset.del)}/delete`, { clientName: state.activeClient });
        await reload();
      } catch (err) { showToast(err.message, 'error'); }
    }));
  }

  render();
  if (!onlyIfMade) box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

async function renderNextSteps(skillName, filename) {
  const el = document.getElementById('panel-next');
  const skills = await loadSkills().catch(() => []);
  const next = filename ? nextSkillsFor(skillName, skills) : [];
  // A photo or video make card replaces the older "Make this in Photos &
  // videos" chip, which guessed the settings from the draft's text.
  const studio = Boolean(filename) && STUDIO_SKILLS.has(skillName)
    && !panelDraft.make.some((c) => c.type === 'photo' || c.type === 'video');
  // Opened from a post: the first thing offered is that post's next step,
  // back on its card. Other tools are extras for the same post.
  // A short reply ending in "?" is the tool asking for something missing,
  // not a draft: the post can't move on until the owner answers it.
  const reply = panelFullText().trim();
  const asking = reply.length < 600 && reply.endsWith('?');
  const postId = filename && !asking ? panelTaskId() : '';
  const postStep = !postId ? ''
    : PICTURE_STEP_SKILLS.has(skillName) ? 'Next: pick the time'
      : skillName === 'publishing' ? 'Next: schedule it'
        : skillName === 'final-publish-approval' ? 'Back to this post'
          : 'Next: add the picture';
  if ((!next.length && !studio && !postStep) || !activeSkill || activeSkill.skillName !== skillName) { el.hidden = true; return; }
  el.innerHTML = `
    ${postStep ? `<button type="button" class="next-chip next-post" id="panel-to-post">${escapeHtml(postStep)} →</button>` : ''}
    ${studio || next.length ? `<span class="next-label">${postStep ? 'More for this post:' : 'Next, using this draft:'}</span>` : ''}
    ${studio ? '<button type="button" class="next-chip next-studio" id="panel-studio">Make this in Photos &amp; videos</button>' : ''}
    ${next.map((n) => `<button type="button" class="next-chip" data-next="${escapeHtml(n)}">${skillIcon(n, 13)} ${escapeHtml(toLabel(n))}</button>`).join('')}`;
  el.hidden = false;
  const toPost = el.querySelector('#panel-to-post');
  if (toPost) {
    toPost.addEventListener('click', () => {
      state.focusPostId = postId;
      closeSkillPanel();
      if (location.hash === '#/posts') window.dispatchEvent(new HashChangeEvent('hashchange'));
      else location.hash = '#/posts';
    });
  }
  const studioBtn = el.querySelector('#panel-studio');
  if (studioBtn) {
    const taskId = panelTaskId();
    studioBtn.addEventListener('click', () => openStudioFrom({
      text: panelFullText(), skillName, draft: filename, taskId, postTopic: state.panelTaskTopic || '',
    }));
  }
  el.querySelectorAll('.next-chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      const from = toLabel(skillName);
      openSkillPanel(btn.dataset.next, { reference: filename, brief: `Build on my ${from} draft (attached).`, taskId: panelTaskId(), taskTopic: state.panelTaskTopic || '' });
    });
  });
}

function panelTaskId() { return state.panelTaskId || ''; }
// Tools that fill a post's Picture step (same list as plans.js PICTURE_SKILLS).
const PICTURE_STEP_SKILLS = new Set(['image-generation', 'thumbnail-and-cover-design', 'video-production']);

/* ---------- This week (Home) ---------- */

const TASK_STAGE_LABELS = { todo: 'To do', draft: 'Drafted', ready: 'Ready', waiting: 'Waiting for your OK', scheduled: 'Scheduled', sent: 'Sent', failed: 'Failed to post', done: 'Done' };

function taskStageChip(stage) {
  return `<span class="stage-chip stage-${escapeHtml(stage)}">${escapeHtml(TASK_STAGE_LABELS[stage] || stage)}</span>`;
}

function planFetch(url, method, body) {
  return fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  }).then(async (res) => {
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Something went wrong.');
    return data;
  });
}

/* ---------- Post cards (Home) ---------- */
// Each planned task is one post with four steps: Words (the skill drafts
// it), Picture (a brief, then Photos & videos on the owner's click), When
// (Schedule… or post it yourself) and Check (the brand check, plus an
// optional deeper check by Final Publish Approval). Nothing here sends or
// makes anything by itself: every button opens a skill, a page or a form.

const STEP_TONE = { done: 'Done', now: 'Now', wait: 'Later', off: '' };

function skillOfDraft(file) {
  const m = String(file || '').match(/^(?:[a-z0-9-]+__)?([a-z0-9-]+)-\d+\.md$/);
  return m ? m[1] : '';
}

function postStepHtml(name, tone, body) {
  return `
    <div class="post-step post-step-${tone}">
      <div class="post-step-head"><b>${escapeHtml(name)}</b>${STEP_TONE[tone] ? `<span class="post-tone">${STEP_TONE[tone]}</span>` : ''}</div>
      ${body}
    </div>`;
}

const draftLink = (file, label) => `<a class="post-link" href="#/history?open=${encodeURIComponent(file)}">${escapeHtml(label)}</a>`;
const postBtn = (act, label, primary) => `<button type="button" class="${primary ? 'run-btn' : 'secondary-btn'} post-btn" data-act="${act}">${escapeHtml(label)}</button>`;

// Words: written, read, changed and used right here on the card. Use this
// saves the owner's edits (they shape later drafts) and opens the next step.
function postWordsStep(t) {
  const w = t.post.words;
  const writing = (state.postWriting || {})[t.id];
  if (!w.needed) return postStepHtml('Words', 'off', '<p>This post is a picture. Its plan is under Picture.</p>');
  if (writing) {
    return postStepHtml('Words', 'now', `<p class="pw-loading" aria-live="polite">Writing it in your voice<span class="dots"><span>.</span><span>.</span><span>.</span></span> <span class="pw-time" data-started="${writing}"></span></p><p class="post-hint">Up to two minutes. You can leave this page; it is saved to this post.</p>`);
  }
  if (!w.draft) return postStepHtml('Words', 'now', `<p>Not written yet.</p>${postBtn('write', 'Write it', true)}`);
  const editing = w.stage === 'draft' || (state.postEditing || {})[t.id];
  if (editing) {
    return postStepHtml('Words', 'now', `
      <label class="pw-label" for="pw-${escapeHtml(t.id)}">The words that go out. Change anything.</label>
      <textarea class="pw-editor output-editor" id="pw-${escapeHtml(t.id)}" data-file="${escapeHtml(w.draft)}" rows="7" spellcheck="true" readonly>Loading…</textarea>
      <dl class="output-notes pw-notes" hidden></dl>
      <div class="pw-needs" hidden></div>
      <div class="pw-revise" hidden>
        <label class="pw-label" for="pwr-${escapeHtml(t.id)}">What should change? A few words is enough.</label>
        <div class="panel-revise-row"><input type="text" class="pw-revise-notes" id="pwr-${escapeHtml(t.id)}" autocomplete="off" placeholder="e.g. shorter, drop the price, more casual">${postBtn('rewrite', 'Rewrite', true)}</div>
      </div>
      <div class="studio-row">${postBtn('use-words', w.stage === 'draft' ? 'Use this' : 'Use the changes', true)}${postBtn('ask-changes', 'Ask for changes')}<button type="button" class="link-btn" data-act="write">Write again</button></div>`)
      // The editor gets the card's full width.
      .replace('class="post-step ', 'class="post-step post-step-wide ');
  }
  // Once it is waiting for an OK, scheduled or out, the words are fixed here.
  const canChange = w.stage === 'ready' && !t.done;
  return postStepHtml('Words', 'done', `<p class="pw-preview" data-file="${escapeHtml(w.draft)}">…</p>${canChange ? '<button type="button" class="link-btn" data-act="edit-words">Change the words</button>' : ''}`);
}

function postPictureStep(t) {
  const pic = t.post.picture;
  const m = pic.media;
  const poster = pic.poster;
  const thumb = m && m.url ? (m.kind === 'video'
    ? `<video class="post-thumb" src="${escapeHtml(mediaSrc(m))}" muted playsinline preload="metadata"></video>`
    : `<img class="post-thumb" src="${escapeHtml(mediaSrc(m))}" alt="${escapeHtml(m.title)}" loading="lazy">`) : '';
  const canvaLinks = m && m.source === 'canva'
    ? `${m.editUrl ? `<a class="post-link" href="${escapeHtml(m.editUrl)}" target="_blank" rel="noopener">Open in Canva</a>` : ''}<button type="button" class="link-btn" data-act="canva-refresh" data-media="${escapeHtml(m.id)}">Get the latest from Canva</button>`
    : '';
  if (poster && poster.state === 'making') return postStepHtml('Picture', 'wait', `<p>Canva is making the picture for this post and bringing it back here. This takes a few minutes; you can leave this page.</p>`);
  if (m && m.making) return postStepHtml('Picture', 'wait', '<p>Your video is being made. It shows here when it is ready.</p>');
  if (m && m.usable) {
    const what = m.source === 'upload' ? 'Your own photo.' : m.source === 'canva' ? 'Canva poster, checked by you.' : `AI ${m.kind}, checked by you.`;
    return postStepHtml('Picture', 'done', `${thumb}<p>${what}</p>${postBtn('make-picture', 'Change')}${canvaLinks}`);
  }
  if (m) {
    return m.source === 'canva'
      ? postStepHtml('Picture', 'now', `${thumb}<p>Check every word, price and picture on it before using it.</p>${postBtn('check-media', 'Check it', true)}${canvaLinks}`)
      : postStepHtml('Picture', 'now', `${thumb}<p>Compare it with your real product before using it.</p>${postBtn('studio', 'Compare and check', true)}`);
  }
  const failed = poster && poster.state === 'failed' ? `<p class="post-hint">${escapeHtml(poster.error || 'Canva could not make the poster.')}</p>` : '';
  const choices = postBtn('make-picture', 'Make the picture', true);
  if (pic.draft) {
    return postStepHtml('Picture', 'now', `<p>The picture prompt is written.</p>${postBtn('studio-brief', 'Make it in Photos & videos', true)}${draftLink(pic.draft, 'Open prompt')}${failed}`);
  }
  if (!pic.needed) return postStepHtml('Picture', 'off', `<p>Not needed for this post.</p><button type="button" class="link-btn" data-act="make-picture">Add one anyway</button>`);
  return postStepHtml('Picture', 'now', `<p>No picture yet.</p>${failed}${choices}`);
}

// How a post leaves the business, in one line: pendpost posts it after the
// owner approves (Facebook and Instagram, when switched on), or the owner
// posts or sends it in the app itself.
function goesOut(t, sched) {
  const pf = t.platform || '';
  if (/facebook|instagram/i.test(pf) && sched && sched.linked) {
    return { system: true, how: 'pendpost posts it at the time you pick, only after you approve it.', doIt: 'post it' };
  }
  if (/whatsapp/i.test(pf)) {
    return { system: false, how: 'You send it yourself: copy it into your broadcast lists in the WhatsApp Business app (up to 256 contacts a list; only people who saved your number get it).', doIt: 'paste it into your WhatsApp broadcast lists and send it' };
  }
  if (/email|newsletter/i.test(pf)) return { system: false, how: 'You send it yourself from your email or newsletter tool.', doIt: 'send it from your email tool' };
  return { system: false, how: `You post it yourself${pf ? ` on ${pf}` : ''}: copy the words and add the picture there.`, doIt: 'post it yourself' };
}

// When: the owner picks the date and time. With pendpost (Facebook,
// Instagram) Schedule… starts at that time; otherwise it is a reminder in
// Needs you on the day.
function postWhenStep(t, sched) {
  const stage = t.post.words.needed ? t.post.words.stage : (t.post.picture.media && t.post.picture.media.usable ? 'ready' : 'todo');
  const advice = t.post.when.draft ? draftLink(t.post.when.draft, 'See time advice') : '';
  const picker = `<label class="post-when"><span>Post on</span><input type="datetime-local" class="post-when-input" value="${t.post.when.postAt ? escapeHtml(toLocalInput(Date.parse(t.post.when.postAt))) : ''}" aria-label="Post on: ${escapeHtml(t.topic)}"></label>`;
  if (t.done) return postStepHtml('When', 'done', '<p>You ticked it as posted.</p>');
  if (stage === 'sent') return postStepHtml('When', 'done', '<p>Posted.</p>');
  if (stage === 'scheduled') {
    const at = t.post.when.scheduledAt ? new Date(t.post.when.scheduledAt).toLocaleString('en-MY', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '';
    return postStepHtml('When', 'done', `<p>Scheduled${at ? ` for ${escapeHtml(at)}` : ''}.</p><a class="post-link" href="#/approvals">Change in the Outbox</a>`);
  }
  if (stage === 'waiting') return postStepHtml('When', 'now', '<p>Waiting for your OK.</p><a class="post-link" href="#/approvals">Open the Outbox</a>');
  if (stage === 'failed') return postStepHtml('When', 'now', '<p>It failed to post.</p><a class="post-link" href="#/approvals">See why in the Outbox</a>');
  if (stage === 'ready' && t.post.words.needed) {
    return sched.linked
      ? postStepHtml('When', 'now', `${picker}<p>Pick the time, then check what goes out.</p>${postBtn('schedule', 'Schedule…', true)}${advice}`)
      : postStepHtml('When', 'now', `${picker}<p>On the day, Needs you reminds you. Copy it, ${escapeHtml(goesOut(t, sched).doIt)}, then tick Posted.</p>${/facebook|instagram/i.test(t.platform || '') && sched.enabled ? '<p class="post-hint">Want Facebook or Instagram posts scheduled for you? Switch on pendpost in <a href="#/apps">Connected apps</a>.</p>' : ''}${advice}`);
  }
  if (stage === 'ready') return postStepHtml('When', 'now', `${picker}<p>Download the picture, post it yourself, then tick Posted.</p>`);
  return postStepHtml('When', 'wait', `${picker}<p>Pick a day now if you like. You can post once the ${t.post.words.needed ? 'words are' : 'picture is'} ready.</p>${advice}`);
}

function postCheckStep(t) {
  const c = t.post.check;
  const deeper = c.deeper ? draftLink(c.deeper, 'See the deeper check') : (t.post.words.draft ? '<button type="button" class="link-btn" data-act="deeper">Deeper check</button>' : '');
  if (!c.ran && !c.warnings.length) return postStepHtml('Check', 'wait', '<p>Runs once the words are written.</p>');
  if (c.warnings.length) {
    return postStepHtml('Check', 'now', `<p>${c.warnings.length} thing${c.warnings.length === 1 ? '' : 's'} to look at:</p><ul class="post-warnings">${c.warnings.map((w) => `<li>${escapeHtml(w)}</li>`).join('')}</ul>${deeper}`);
  }
  return postStepHtml('Check', 'done', `<p>Brand check found nothing. It runs again before anything is sent.</p>${deeper}`);
}

// Results: once a post is out, how many people saw it. From Meta for posts
// pendpost published, or typed in by the owner. Adds up by campaign on the
// Insights page.
const fmtCount = (n) => Number(n).toLocaleString('en-MY');
// The numbers an owner types for a post. A WhatsApp broadcast or email has
// no views or likes: how many it went to, replies and orders instead.
function resultFieldsHtml(platform, v) {
  const f = (cls, key, label) => `<label>${label}<input type="number" min="0" step="1" class="${cls}" value="${v(key)}"></label>`;
  if (/whatsapp|email|newsletter/i.test(platform || '')) {
    return `${f('pr-views', 'views', 'Sent to (people)')}${f('pr-replies', 'replies', 'Replies')}${f('pr-orders', 'orders', 'Orders or enquiries')}<input type="hidden" class="pr-likes" value=""><input type="hidden" class="pr-comments" value="">`;
  }
  return `${f('pr-views', 'views', 'Views')}${f('pr-likes', 'likes', 'Likes')}${f('pr-comments', 'comments', 'Comments')}${f('pr-orders', 'orders', 'Orders or enquiries (optional)')}<input type="hidden" class="pr-replies" value="${v('replies')}">`;
}
function readResultFields(root) {
  const val = (c) => { const el = root.querySelector(c); return el ? el.value.trim() : ''; };
  return { views: val('.pr-views'), likes: val('.pr-likes'), comments: val('.pr-comments'), replies: val('.pr-replies'), orders: val('.pr-orders'), link: val('.pr-link') };
}
function resultsLine(r) {
  const parts = [];
  if (r.views !== null && r.views !== undefined) parts.push(`${fmtCount(r.views)} views`);
  if (r.likes !== null && r.likes !== undefined) parts.push(`${fmtCount(r.likes)} likes`);
  if (r.comments !== null && r.comments !== undefined) parts.push(`${fmtCount(r.comments)} comments`);
  if (r.replies !== null && r.replies !== undefined) parts.push(`${fmtCount(r.replies)} replies`);
  if (r.orders !== null && r.orders !== undefined) parts.push(`${fmtCount(r.orders)} orders or enquiries`);
  return parts.join(' · ');
}
function postResultsStep(t) {
  const res = t.post.results;
  if (!res || !res.posted) return '';
  const r = res.results;
  const own = r && r.source === 'owner' ? r : {};
  const v = (k) => (own[k] === null || own[k] === undefined ? '' : escapeHtml(String(own[k])));
  const form = `
    <div class="post-results-form" hidden>
      <div class="post-results-fields">
        ${resultFieldsHtml(t.platform, v)}
      </div>
      <label class="pr-link-label">Link to the post (optional)<input type="url" class="pr-link" placeholder="https://" value="${escapeHtml(own.link || '')}"></label>
      <div class="studio-row">${postBtn('results-save', 'Save', true)}${r && r.source === 'owner' ? '<button type="button" class="link-btn" data-act="results-clear">Take the numbers off</button>' : ''}</div>
    </div>`;
  const when = r && r.at ? new Date(r.at).toLocaleDateString('en-MY', { day: 'numeric', month: 'short' }) : '';
  if (r && r.source === 'meta') {
    return postStepHtml('Results', 'done', `<p><b>${escapeHtml(resultsLine(r))}</b></p><p class="post-hint">From Meta${when ? `, read ${escapeHtml(when)}` : ''}. Get newer numbers on the <a href="#/insights">Insights</a> page.</p>`);
  }
  if (r) {
    return postStepHtml('Results', 'done', `<p><b>${escapeHtml(resultsLine(r))}</b></p><p class="post-hint">You typed these${when ? ` on ${escapeHtml(when)}` : ''}.${own.link ? ` <a href="${escapeHtml(own.link)}" target="_blank" rel="noopener">Open the post</a>` : ''}</p><button type="button" class="link-btn" data-act="results">Change the numbers</button>${form}`);
  }
  const intro = res.scheduledByPendpost
    ? '<p>Meta’s numbers show here once they are read. Get them on the <a href="#/insights">Insights</a> page, a day or two after it went out.</p>'
    : '<p>After a few days, type the views, likes and comments from the app you posted on, so this post’s campaign can be compared.</p>';
  return postStepHtml('Results', 'now', `${intro}<button type="button" class="${res.scheduledByPendpost ? 'link-btn' : 'secondary-btn post-btn'}" data-act="results">${res.scheduledByPendpost ? 'Type them myself' : 'Add the numbers'}</button>${form}`);
}

// One status ladder for every post. The Approve rung is the only place
// anything can leave the business (Schedule… or the Outbox).
const LADDER = [['words', 'Words'], ['picture', 'Picture'], ['when', 'When'], ['approve', 'Approve'], ['scheduled', 'Scheduled'], ['out', 'Out'], ['results', 'Results']];
function postRung(t) {
  const p = t.post;
  if (t.done || t.stage === 'sent' || t.stage === 'done') return p.results && p.results.results ? 'results' : 'out';
  if (t.stage === 'scheduled') return 'scheduled';
  if (t.stage === 'waiting' || t.stage === 'failed') return 'approve';
  const wordsOk = !p.words.needed || p.words.stage === 'ready';
  if (!wordsOk) return 'words';
  const picOk = !p.picture.needed || (p.picture.media && p.picture.media.usable);
  if (!picOk) return 'picture';
  return p.when.postAt ? 'approve' : 'when';
}
function postLadderHtml(t, sched) {
  // A post the owner sends themselves never passes Approve or Scheduled:
  // its gate is "Ready", and the owner ticks it once it is out.
  const self = !goesOut(t, sched).system && !['waiting', 'scheduled', 'failed'].includes(t.stage);
  const ladder = self ? LADDER.filter(([k]) => k !== 'scheduled').map(([k, l]) => (k === 'approve' ? [k, 'Ready to send'] : [k, l])) : LADDER;
  const now = postRung(t);
  const at = ladder.findIndex(([k]) => k === now);
  return `<ol class="post-ladder" aria-label="Where this post is">${ladder.map(([k, label], i) => `<li class="${i < at ? 'is-done' : i === at ? 'is-now' : ''}${k === 'approve' ? ' is-gate' : ''}"${i === at ? ' aria-current="step"' : ''}>${escapeHtml(t.stage === 'failed' && k === 'approve' ? 'Failed: see Outbox' : t.stage === 'waiting' && k === 'approve' ? 'Waiting for your OK' : label)}</li>`).join('')}</ol>`;
}

function postCardHtml(t, sched) {
  return `
    <li class="post-card stage-row-${escapeHtml(t.stage)}" data-task="${escapeHtml(t.id)}">
      <div class="post-head">
        <label class="week-check" title="Tick when it's posted">
          <input type="checkbox" class="week-done" ${t.done ? 'checked' : ''} aria-label="Posted: ${escapeHtml(t.topic)}"> <span class="week-check-text">Posted</span>
        </label>
        <div class="week-task-body">
          <div class="week-task-topic">${t.platform ? `<span class="week-platform">${escapeHtml(t.platform)}</span> ` : ''}${escapeHtml(t.topic)}</div>
          <div class="week-task-meta">
            <button type="button" class="link-btn post-campaign-btn" data-act="campaign">${t.campaign ? `Campaign: ${escapeHtml(t.campaign)}` : '+ Campaign'}</button>
          </div>
          <div class="post-campaign-edit" hidden>
            <input type="text" class="post-campaign-input" list="week-campaigns" maxlength="60" value="${escapeHtml(t.campaign || '')}" placeholder="e.g. Christmas brunch" aria-label="Campaign for ${escapeHtml(t.topic)}">
            <button type="button" class="secondary-btn post-btn" data-act="campaign-save">Save</button>
          </div>
        </div>
        <button type="button" class="week-remove" aria-label="Remove this post" title="Remove">&times;</button>
      </div>
      ${postLadderHtml(t, sched)}
      <p class="post-how"><b>How it goes out:</b> ${escapeHtml(goesOut(t, sched).how)}</p>
      ${/whatsapp/i.test(t.platform || '') ? '<details class="post-bcast"><summary>Who gets it: your broadcast lists</summary><div class="post-bcast-body">Loading…</div></details>' : ''}
      ${t.why ? `<p class="post-why"><b>Why this post:</b> ${escapeHtml(t.why)}</p>` : ''}
      <div class="post-steps">
        ${postWordsStep(t)}${postPictureStep(t)}${postCheckStep(t)}${postWhenStep(t, sched)}${postResultsStep(t)}
      </div>
    </li>`;
}

// Posts grouped by campaign (in the order campaigns first appear), then the
// rest.
function postGroupsHtml(plan, sched) {
  const campaigns = plan.campaigns || [];
  const list = (tasks) => `<ul class="week-tasks">${tasks.map((t) => postCardHtml(t, sched)).join('')}</ul>`;
  if (!campaigns.length) return list(plan.tasks);
  const rest = plan.tasks.filter((t) => !t.campaign);
  return [
    ...campaigns.map((c) => {
      const tasks = plan.tasks.filter((t) => t.campaign === c);
      return `<div class="post-group"><h3 class="post-group-title">${escapeHtml(c)} <span>${tasks.length} post${tasks.length === 1 ? '' : 's'}</span></h3>${list(tasks)}</div>`;
    }),
    rest.length ? `<div class="post-group"><h3 class="post-group-title">Other posts <span>${rest.length}</span></h3>${list(rest)}</div>` : '',
  ].join('');
}

/* ---------- Words step on the card ---------- */

// Writes a post's words with its tool, from the brief the owner gave on Home
// (or the plan's line). Runs in the background: the card shows it is
// writing, and the draft is linked to the post by the server either way.
async function writePostWords(t, client, rerender, files = []) {
  state.postWriting = state.postWriting || {};
  if (state.postWriting[t.id]) return;
  state.postWriting[t.id] = Date.now();
  if (state.postEditing) delete state.postEditing[t.id];
  // Writing again replaces the words, so edits to the old ones are dropped.
  dropUnsavedWords(client, t.id);
  rerender();
  tickPostWriting();
  try {
    const res = await fetch('/run-skill', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        skillName: t.skill, clientName: client, taskId: t.id, referenceFile: '', files,
        brief: t.brief || (t.platform ? `${t.platform} — ${t.topic}` : t.topic),
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'The words could not be written. Try again.');
    state.history = null;
    if (state.activeClient === client) showToast('Written. Read it, change anything, then click Use this.', 'success');
  } catch (err) {
    showToast(err.message || 'Something went wrong.', 'error');
  } finally {
    delete state.postWriting[t.id];
    // The Posts page may have been opened again meanwhile: redraw the one on screen.
    const live = document.getElementById('posts-week');
    if (state.activeClient === client && currentRoute() === '/posts' && live) {
      state.focusPostId = t.id;
      renderHomeWeek(live);
    }
  }
}

// The seconds counter on cards that are writing.
function tickPostWriting() {
  clearInterval(state.postWritingTimer);
  state.postWritingTimer = setInterval(() => {
    const els = document.querySelectorAll('.pw-time[data-started]');
    if (!els.length && !Object.keys(state.postWriting || {}).length) { clearInterval(state.postWritingTimer); return; }
    els.forEach((el) => { el.textContent = `${Math.round((Date.now() - Number(el.dataset.started)) / 1000)} s`; });
  }, 1000);
}

// Unused edits in the words editors of a Posts list, kept per business and
// post before the list is drawn again (Canva poll, a finished write).
const unsavedKey = (client, taskId) => `${client}:${taskId}`;
function keepUnsavedWords(root) {
  if (!root || root.dataset.client === undefined) return;
  root.querySelectorAll('.post-card').forEach((card) => {
    const ed = card.querySelector('.pw-editor');
    if (!ed || ed.readOnly || card.pwOriginal === undefined) return;
    const key = unsavedKey(root.dataset.client, card.dataset.task);
    state.unsavedWords = state.unsavedWords || {};
    // Being written again: the old words and their edits are replaced.
    if ((state.postWriting || {})[card.dataset.task]) delete state.unsavedWords[key];
    else if (ed.value !== card.pwOriginal) state.unsavedWords[key] = ed.value;
    else delete state.unsavedWords[key];
  });
}
function dropUnsavedWords(client, taskId) {
  if (state.unsavedWords) delete state.unsavedWords[unsavedKey(client, taskId)];
}

// Fills a card's words editor or preview from its draft.
async function loadPostWords(card) {
  const target = card.querySelector('.pw-editor[data-file], .pw-preview[data-file]');
  if (!target) return;
  let data;
  try { data = await fetchJson(`/history/${encodeURIComponent(target.dataset.file)}`); } catch (err) { target.textContent = 'Could not load the words.'; return; }
  const split = splitPostText(data.content);
  const post = split ? split.post : String(data.content || '');
  if (target.classList.contains('pw-preview')) {
    const text = post.trim();
    target.textContent = text.length > 220 ? `${text.slice(0, 217)}…` : text;
    return;
  }
  card.pwSplit = split;
  card.pwNotes = [];
  card.pwOriginal = post;
  const kept = (state.unsavedWords || {})[unsavedKey(state.activeClient, card.dataset.task)];
  target.value = kept !== undefined ? kept : post;
  target.readOnly = false;
  const notesEl = card.querySelector('.pw-notes');
  const notes = split ? split.notes : [];
  notesEl.innerHTML = notes.map((n) => `<dt>${escapeHtml(n.label)}</dt><dd>${escapeHtml(n.value)}</dd>`).join('');
  notesEl.hidden = !notes.length;
  renderPostNeeds(card);
}

// The whole draft as edited on the card (post text put back into its format).
const postWordsFull = (card) => {
  const value = card.querySelector('.pw-editor').value;
  return card.pwSplit ? card.pwSplit.merge(value) : value;
};

// [NEED: ...] gaps on the card: fill them in, and keep them in the library.
function renderPostNeeds(card) {
  const el = card.querySelector('.pw-needs');
  const editor = card.querySelector('.pw-editor');
  if (!el || !editor) return;
  const needs = needsInText(editor.value);
  if (!needs.length) { el.hidden = true; el.innerHTML = ''; return; }
  const key = card.dataset.task;
  el.innerHTML = `
    <p class="pw-label">Fill in what's missing. It was left blank instead of guessed.</p>
    <ul class="need-list">${needs.map((n, i) => `
      <li class="need-row">
        <label class="brief-label" for="pn-${escapeHtml(key)}-${i}">${escapeHtml(n.label.charAt(0).toUpperCase() + n.label.slice(1))}</label>
        <div class="panel-revise-row"><input type="text" id="pn-${escapeHtml(key)}-${i}" autocomplete="off"><button type="button" class="run-btn" data-pn="${i}">Fill in</button></div>
        <label class="need-save"><input type="checkbox" class="pn-save" checked> Save to library</label>
      </li>`).join('')}</ul>`;
  el.hidden = false;
  const fill = async (i) => {
    const row = el.querySelectorAll('.need-row')[i];
    const value = row.querySelector('input[type="text"]').value.trim();
    if (!value) { fieldError(row.querySelector('input[type="text"]'), 'Type the answer first.'); return; }
    for (const raw of needs[i].raws) editor.value = editor.value.split(raw).join(value);
    if (row.querySelector('.pn-save').checked) {
      const need = needs[i].label;
      const section = librarySectionFor(need);
      const label = need.charAt(0).toUpperCase() + need.slice(1);
      const item = section === 'contacts' ? { label, value } : { text: `${label}: ${value}`, source: 'Owner, filled in a draft' };
      try {
        await postDashboard('/library/add', { clientName: state.activeClient, section, item });
        showToast('Put in the words and saved to your brand profile.', 'success');
      } catch (err) { showToast(`Put in the words, but not saved to your brand profile: ${err.message}`, 'error'); }
    }
    renderPostNeeds(card);
  };
  el.querySelectorAll('[data-pn]').forEach((b) => b.addEventListener('click', () => fill(Number(b.dataset.pn))));
  el.querySelectorAll('input[type="text"]').forEach((input, i) => input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); fill(i); }
  }));
}

async function revisePostWords(card) {
  const input = card.querySelector('.pw-revise-notes');
  const editor = card.querySelector('.pw-editor');
  const notes = input.value.trim();
  if (!notes) { fieldError(input, 'Say what you want changed first.'); return; }
  const btn = card.querySelector('[data-act="rewrite"]');
  btn.disabled = true;
  btn.textContent = 'Rewriting…';
  editor.readOnly = true;
  try {
    const res = await fetch(`/history/${encodeURIComponent(editor.dataset.file)}/revise`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ notes, currentText: postWordsFull(card) }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Could not rewrite it.');
    const revised = String(data.revised || '').trim();
    card.pwSplit = splitPostText(revised);
    editor.value = card.pwSplit ? card.pwSplit.post : revised;
    (card.pwNotes = card.pwNotes || []).push(notes);
    input.value = '';
    card.querySelector('.pw-revise').hidden = true;
    renderPostNeeds(card);
    showToast('Rewritten. Check it, then click Use this.', 'success');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Rewrite';
    editor.readOnly = false;
  }
}

// Use this: the words as they stand become the post's words. Edits are
// learned for later drafts (finalize), and the next step opens.
async function usePostWords(card, t, rerender) {
  const editor = card.querySelector('.pw-editor');
  const finalText = postWordsFull(card).trim();
  if (!finalText || editor.readOnly) { showToast('Wait for the words to load.', 'error'); return; }
  if (needsInText(editor.value).some((n) => /^NEED/i.test([...n.raws][0].slice(1)))) {
    showToast('Fill in what is missing first.', 'error');
    card.querySelector('.pw-needs input').focus();
    return;
  }
  const res = await fetch(`/history/${encodeURIComponent(editor.dataset.file)}/finalize`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ finalText, notes: (card.pwNotes || []).join('; ') }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Could not save the words.');
  if (state.postEditing) delete state.postEditing[t.id];
  dropUnsavedWords(state.activeClient, t.id);
  card.pwOriginal = editor.value; // used: nothing unsaved left on this card
  state.history = null;
  state.focusPostId = t.id;
  showToast(data.learned ? 'Saved. Your changes will shape later drafts. Next: the picture.' : 'Saved. Next: the picture.', 'success');
  rerender();
}

function wirePostCards(el, plan, client, rerender, sched = {}) {
  const patch = (id, body) => planFetch(`/plan/tasks/${encodeURIComponent(id)}`, 'PATCH', { clientName: client, ...body });
  el.querySelectorAll('.post-card').forEach((card) => {
    const t = plan.tasks.find((x) => x.id === card.dataset.task);
    if (!t) return;
    const brief = t.platform ? `${t.platform} — ${t.topic}` : t.topic;
    const fromPost = { taskId: t.id, taskTopic: t.topic };
    const wordsDraft = t.post.words.draft;
    const actions = {
      draft: () => openSkillPanel(t.skill, { brief, ...fromPost }),
      // Photos & videos with "Your idea" filled in from this post: the owner
      // picks the product photo, clicks Write the prompt, then Make.
      'make-picture': () => {
        const tall = /stor(y|ies)|reel|tiktok/i.test(t.platform || '');
        state.studioHandoff = { client, taskId: t.id, postTopic: t.topic, skillName: '', draft: '', idea: t.topic, ...(tall ? { aspect: '9:16' } : {}) };
        openStudioSheet(rerender);
      },
      write: () => writePostWords(t, client, rerender),
      'edit-words': () => {
        (state.postEditing = state.postEditing || {})[t.id] = true;
        rerender();
      },
      'ask-changes': () => {
        const box = card.querySelector('.pw-revise');
        box.hidden = !box.hidden;
        if (!box.hidden) box.querySelector('input').focus();
      },
      rewrite: () => revisePostWords(card, client),
      'use-words': () => usePostWords(card, t, rerender),
      'check-media': async () => {
        const { items } = await fetchJson(`/media?${mediaQ()}`);
        const item = items.find((i) => i.id === t.post.picture.media.id);
        if (item) openMediaCompare(item, items, rerender);
      },
      'canva-refresh': async () => {
        const btn = card.querySelector('[data-act="canva-refresh"]');
        btn.disabled = true;
        btn.textContent = 'Getting it from Canva…';
        try {
          await postDashboard(`/media/${encodeURIComponent(btn.dataset.media)}/canva-refresh`, { clientName: client });
          showToast('The latest poster is on this post. Check it again before using it.', 'success');
          rerender();
        } catch (err) { btn.disabled = false; btn.textContent = 'Get the latest from Canva'; throw err; }
      },
      deeper: () => openSkillPanel('final-publish-approval', { brief: `Give this post a last check before it goes out: ${brief}`, reference: wordsDraft, ...fromPost }),
      studio: () => {
        state.studioHandoff = { client, taskId: t.id, postTopic: t.topic, skillName: '', draft: '' };
        openStudioSheet(rerender);
      },
      'studio-brief': async () => {
        const file = t.post.picture.draft;
        const data = await fetchJson(`/history/${encodeURIComponent(file)}`);
        openStudioFrom({ text: data.content, skillName: skillOfDraft(file), draft: file, taskId: t.id, postTopic: t.topic, sheet: rerender });
      },
      schedule: async () => {
        const data = await fetchJson(`/history/${encodeURIComponent(wordsDraft)}`);
        const m = t.post.picture.media;
        openScheduleForm(wordsDraft, data.content, { mediaId: m && m.usable ? m.id : '', platform: t.platform, postAt: t.post.when.postAt });
      },
      campaign: () => {
        const box = card.querySelector('.post-campaign-edit');
        box.hidden = !box.hidden;
        if (!box.hidden) box.querySelector('input').focus();
      },
      'campaign-save': async () => {
        await patch(t.id, { campaign: card.querySelector('.post-campaign-input').value });
        rerender();
      },
      results: () => {
        const box = card.querySelector('.post-results-form');
        box.hidden = !box.hidden;
        if (!box.hidden) box.querySelector('input').focus();
      },
      'results-save': async () => {
        await postDashboard(`/plan/tasks/${encodeURIComponent(t.id)}/results`, { clientName: client, results: readResultFields(card) });
        showToast('Saved. It counts towards this post’s campaign on the Insights page.', 'success');
        rerender();
      },
      'results-clear': async () => {
        await postDashboard(`/plan/tasks/${encodeURIComponent(t.id)}/results`, { clientName: client, results: null });
        rerender();
      },
    };
    card.addEventListener('click', async (e) => {
      const btn = e.target.closest('[data-act]');
      if (!btn || !actions[btn.dataset.act]) return;
      try { await actions[btn.dataset.act](); } catch (err) { showToast(err.message || 'Something went wrong.', 'error'); }
    });
    loadPostWords(card);
    const reviseInput = card.querySelector('.pw-revise-notes');
    if (reviseInput) {
      reviseInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); revisePostWords(card, client).catch((err) => showToast(err.message, 'error')); }
      });
    }
    // Post on: saved as soon as the owner picks a date and time.
    const whenInput = card.querySelector('.post-when-input');
    if (whenInput) {
      whenInput.addEventListener('change', async () => {
        try {
          await patch(t.id, { postAt: whenInput.value ? new Date(whenInput.value).toISOString() : '' });
          // Facebook and Instagram with pendpost linked go out by Schedule…;
          // everything else gets a reminder in Needs you.
          const msg = goesOut(t, sched).system ? 'Date saved. Schedule it once the words and picture are ready.' : 'Date saved. Needs you reminds you on the day.';
          showToast(whenInput.value ? msg : 'Date taken off.', 'success');
        } catch (err) { showToast(err.message, 'error'); }
      });
    }
    card.querySelector('.post-campaign-input').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); actions['campaign-save']().catch((err) => showToast(err.message, 'error')); }
    });
    card.querySelector('.week-done').addEventListener('change', async (e) => {
      try {
        await patch(t.id, { done: e.target.checked });
        rerender();
      } catch (err) { showToast(err.message, 'error'); }
    });
    // Remove waits 8 s with an Undo, so a slip of the mouse loses nothing.
    // The post is only deleted on the server once the Undo has gone.
    // Meanwhile the post is kept off any redraw of the list (removingPosts).
    card.querySelector('.week-remove').addEventListener('click', () => {
      const key = `${client}:${t.id}`;
      (state.removingPosts = state.removingPosts || new Set()).add(key);
      card.hidden = true;
      // Draw the Posts list on screen now, whichever render it came from.
      const redraw = () => {
        const live = document.getElementById('posts-week');
        if (live && currentRoute() === '/posts' && state.activeClient === client) renderHomeWeek(live);
      };
      let undone = false;
      showToast('Post removed. Its drafts stay in All drafts.', '', {
        label: 'Undo',
        ms: 8000,
        onClick: () => { undone = true; state.removingPosts.delete(key); card.hidden = false; redraw(); },
      });
      setTimeout(async () => {
        if (undone) return;
        try {
          await planFetch(`/plan/tasks/${encodeURIComponent(t.id)}?client=${encodeURIComponent(client)}`, 'DELETE');
        } catch (err) { showToast(err.message, 'error'); }
        state.removingPosts.delete(key);
        redraw();
      }, 8300);
    });
  });
}

// A week's plan made by Content Strategy & Bets, or the form to make one.
// Each task opens its skill with the task as the brief; the draft made is
// linked back, so the task's stage follows it.
// The week plan and its post cards (Words, Picture, When, Check), shown on
// the Posts page (off Home since 29 Nov 2026, Posts page since 30 Nov).
// Saved plans stay in Drafts.
// Add a post on the Posts page: the kind of post, in an owner's words (the
// tool behind each stays hidden).
const POST_KINDS = [
  ['caption-writing', 'Photo post'],
  ['script-writing', 'Short video'],
  ['carousel-production', 'Carousel'],
  ['newsletter-and-broadcast', 'WhatsApp broadcast or newsletter'],
  ['image-generation', 'Picture only, no words'],
  ['ad-creative', 'Ad'],
];

// What the last 4 weeks show (learn.js): counted by the server from this
// business's posts, results and customer messages. Open before planning,
// folded once the week has a plan.
function learnHtml(learn, open) {
  if (!learn) return '';
  const body = `
    ${learn.facts.length ? `<ul class="learn-facts">${learn.facts.map((f) => `<li>${escapeHtml(f.text)}</li>`).join('')}</ul>` : ''}
    ${learn.hint ? '<p class="learn-note">Only a few posts have numbers, so treat these as hints, not rules.</p>' : ''}
    ${learn.empty ? `<p class="learn-note">${escapeHtml(learn.empty)}</p>` : ''}
    <p class="learn-src">Counted from your own posts and customer messages. Plan my week builds on these, and each planned post says why.</p>`;
  return open
    ? `<section class="learn-box"><h3>What your last ${learn.weeks} weeks show</h3>${body}</section>`
    : `<details class="learn-box"><summary>What your last ${learn.weeks} weeks show</summary>${body}</details>`;
}

// Plans, reports and checks: advice to read, not posts. Read-only, newest
// first, folded under the posts.
const ADVICE_SKILLS = new Set(['content-strategy-and-bets', 'performance-mining', 'audience-analysis', 'competitor-analysis', 'trend-monitoring', 'final-publish-approval', 'publishing']);
const ADVICE_NAMES = {
  'content-strategy-and-bets': 'Plan', 'performance-mining': 'What is working', 'audience-analysis': 'About your customers',
  'competitor-analysis': 'About a competitor', 'trend-monitoring': 'Trend check', 'final-publish-approval': 'Last check', publishing: 'When to post',
};
async function renderPostsAdvice(el) {
  if (!el) return;
  const history = await loadHistory().catch(() => []);
  const items = history.filter((h) => ADVICE_SKILLS.has(h.skillName || h.skill)).slice(0, 8);
  el.innerHTML = `
    <details class="learn-box advice-box">
      <summary>Advice and plans${items.length ? ` <span class="ny-count">${items.length}</span>` : ''}</summary>
      ${items.length ? `<ul class="advice-list">${items.map((h) => `<li><a href="#/history?open=${encodeURIComponent(h.filename)}">${escapeHtml(ADVICE_NAMES[h.skillName || h.skill] || 'Advice')}</a> <span>${escapeHtml(h.brief ? oneLineText(h.brief, 90) : '')}</span></li>`).join('')}</ul>` : '<p class="learn-note">Plans, reports and checks show here. They are for reading, not posting.</p>'}
      <p class="learn-src">Every draft, in or out of a post, is in <a href="#/history">All drafts</a>.</p>
    </details>`;
}
const oneLineText = (v, max) => { const t = String(v || '').replace(/\s+/g, ' ').trim(); return t.length > max ? `${t.slice(0, max - 1)}…` : t; };

async function renderHomeWeek(el) {
  const client = state.activeClient;
  let data;
  try {
    data = await fetchJson(`/plan?client=${encodeURIComponent(client)}`);
  } catch (err) {
    el.innerHTML = '';
    return;
  }
  if (client !== state.activeClient) return;
  const [skills, sched] = await Promise.all([loadSkills().catch(() => []), loadScheduleStatus()]);
  if (client !== state.activeClient) return;
  const plan = data.plan;
  // A post being removed (its Undo still showing) stays off the list, so a
  // redraw in those seconds never brings it back.
  if (plan && state.removingPosts) plan.tasks = plan.tasks.filter((t) => !state.removingPosts.has(`${client}:${t.id}`));
  // Words typed on a card but not used yet survive this redraw.
  keepUnsavedWords(el);
  el.dataset.client = client;

  const planForm = (again) => `
    <div class="week-form" id="week-form"${again ? ' hidden' : ''}>
      <div class="week-form-row">
        <label class="brief-label week-hours">How many posts this week?
          <input type="number" id="week-hours" min="1" max="14" step="1" value="${escapeHtml(String((plan && plan.posts) || 3))}">
        </label>
        <label class="brief-label week-notes">Anything happening that week? (optional)
          <input type="text" id="week-notes" autocomplete="off" placeholder="e.g. new Christmas brunch set from 1 Dec, closed 25 Dec" value="${escapeHtml((plan && plan.notes) || '')}">
        </label>
      </div>
      ${again ? '<p class="week-note">Planning again adds new posts. Posts you already started or ticked as posted are kept.</p>' : ''}
      <button type="button" class="run-btn" id="week-plan-btn">${again ? 'Plan again' : 'Plan my week'}</button>
      <p class="week-note">Uses what your last 4 weeks show, your note and the festive and sales dates ahead. Takes up to two minutes.</p>
      <div class="loading-state" id="week-loading" hidden>Planning your week<span class="dots"><span>.</span><span>.</span><span>.</span></span></div>
    </div>`;

  if (!plan || !plan.tasks.length) {
    el.innerHTML = `
      <section class="week-card">
        <div class="week-head">
          <div>
            <div class="ds-eyebrow">${data.upcoming ? 'Next week' : 'This week'}</div>
            <h2 class="week-title">${escapeHtml(data.label)}</h2>
          </div>
        </div>
        <p class="week-intro">Plan ${data.upcoming ? 'next' : 'this'} week's posts around the time you actually have. You get a short list of posts, and each one is written, given a picture and approved right here.</p>
        ${learnHtml(data.learn, true)}
        ${planForm(false)}
        <div id="week-result"></div>
      </section>`;
  } else {
    const finished = plan.tasks.filter((t) => ['ready', 'sent', 'done'].includes(t.stage)).length;
    const pct = Math.round((finished / plan.tasks.length) * 100);
    el.innerHTML = `
      <section class="week-card">
        <div class="week-head">
          <div>
            <div class="ds-eyebrow">${data.upcoming ? 'Next week' : 'This week'}</div>
            <h2 class="week-title">${escapeHtml(data.label)}</h2>
          </div>
          <div class="week-progress" aria-label="${finished} of ${plan.tasks.length} ready or done">
            <span><strong>${finished}</strong> of ${plan.tasks.length} ready or done</span>
            <span class="week-bar"><span style="width:${pct}%"></span></span>
          </div>
        </div>
        ${learnHtml(data.learn, false)}
        ${postGroupsHtml(plan, sched)}
        ${plan.review ? `<p class="week-review"><strong>At the end of the week:</strong> ${escapeHtml(plan.review.replace(/^\s*at the end of the week[,:]?\s*/i, ''))}</p>` : ''}
        <div class="week-foot">
          ${plan.planDraft ? `<a href="#/history?open=${encodeURIComponent(plan.planDraft)}">See the full plan</a>` : ''}
          <button type="button" class="link-btn" id="week-add-toggle">+ Add a post</button>
          <button type="button" class="link-btn" id="week-again-toggle">Plan again</button>
        </div>
        <div class="week-add" id="week-add" hidden>
          <label class="brief-label">What kind of post?
            <select id="week-add-skill">${POST_KINDS.filter(([k]) => skills.some((s) => s.skillName === k)).map(([k, label]) => `<option value="${escapeHtml(k)}">${escapeHtml(label)}</option>`).join('')}</select>
          </label>
          <label class="brief-label">Platform (optional)<input type="text" id="week-add-platform" autocomplete="off" placeholder="e.g. Instagram"></label>
          <label class="brief-label">What it's about<input type="text" id="week-add-topic" autocomplete="off" placeholder="e.g. weekend opening hours"></label>
          <label class="brief-label">Campaign (optional)<input type="text" id="week-add-campaign" autocomplete="off" list="week-campaigns" maxlength="60" placeholder="e.g. Christmas brunch"></label>
          <button type="button" class="run-btn" id="week-add-btn">Add post</button>
        </div>
        ${planForm(true)}
        <div id="week-result"></div>
        <datalist id="week-campaigns">${(plan.campaigns || []).map((c) => `<option value="${escapeHtml(c)}"></option>`).join('')}</datalist>
      </section>`;
  }

  const rerender = () => renderHomeWeek(el);

  const planBtn = el.querySelector('#week-plan-btn');
  planBtn.addEventListener('click', async () => {
    const posts = Number(el.querySelector('#week-hours').value);
    const notes = el.querySelector('#week-notes').value.trim();
    const loading = el.querySelector('#week-loading');
    planBtn.disabled = true;
    planBtn.classList.add('pulsing');
    loading.hidden = false;
    try {
      const out = await planFetch('/plan', 'POST', { clientName: client, posts, notes });
      state.history = null;
      if (client !== state.activeClient) return;
      if (!out.found) {
        el.querySelector('#week-result').innerHTML = `
          <div class="week-empty">
            <p>The plan has no posts yet, usually because it needs more details. Here's what it said:</p>
            <pre class="output-text">${escapeHtml(out.output || '')}</pre>
          </div>`;
        return;
      }
      showToast(`Planned ${out.found} post${out.found === 1 ? '' : 's'} for this week.`, 'success');
      rerender();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      planBtn.disabled = false;
      planBtn.classList.remove('pulsing');
      loading.hidden = true;
    }
  });

  if (!plan || !plan.tasks.length) return;

  el.querySelector('#week-again-toggle').addEventListener('click', () => {
    const form = el.querySelector('#week-form');
    form.hidden = !form.hidden;
  });
  el.querySelector('#week-add-toggle').addEventListener('click', () => {
    const box = el.querySelector('#week-add');
    box.hidden = !box.hidden;
  });
  el.querySelector('#week-add-btn').addEventListener('click', async () => {
    try {
      await planFetch('/plan/tasks', 'POST', {
        clientName: client,
        skill: el.querySelector('#week-add-skill').value,
        platform: el.querySelector('#week-add-platform').value,
        topic: el.querySelector('#week-add-topic').value,
        campaign: el.querySelector('#week-add-campaign').value,
      });
      rerender();
    } catch (err) { showToast(err.message, 'error'); }
  });

  wirePostCards(el, plan, client, rerender, sched);
  // While Canva makes a poster for a post, look again every 10 seconds.
  clearTimeout(state.postsTimer);
  if (plan.tasks.some((t) => t.post && t.post.picture.poster && t.post.picture.poster.state === 'making')) {
    const route = currentRoute();
    const tick = () => {
      if (currentRoute() !== route || state.activeClient !== client || !document.body.contains(el)) return;
      // The owner is typing or picking on this page: look again later.
      const a = document.activeElement;
      if (a && el.contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) { state.postsTimer = setTimeout(tick, 10000); return; }
      rerender();
    };
    state.postsTimer = setTimeout(tick, 10000);
  }
  // Came back from a tool panel's "Next" button: bring that post into view.
  if (state.focusPostId) {
    const card = el.querySelector(`.post-card[data-task="${CSS.escape(state.focusPostId)}"]`);
    state.focusPostId = '';
    if (card) {
      card.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      card.classList.add('post-focus');
      setTimeout(() => card.classList.remove('post-focus'), 2400);
    }
  }
}
// Refresh whatever page is behind the panel that shows drafts.
function onDraftWritten() {
  if (['/', '/posts', '/history'].includes(currentRoute())) router();
}

/* ---------- Schedule a Ready draft with pendpost (owner only) ---------- */

// Value for a datetime-local input, in this computer's time zone.
function toLocalInput(ms) {
  const d = new Date(ms);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

// Whether the Schedule button shows for this business: pendpost switched on
// for it (Connected apps), and whether it may schedule now (LIVE is Pixel &
// Co. only). Cached per business.
async function loadScheduleStatus() {
  const client = state.activeClient;
  if (state.scheduleStatus && state.scheduleStatus.client === client) return state.scheduleStatus.data;
  let data = { linked: false };
  try { data = await fetchJson(`/schedule/status?client=${encodeURIComponent(client)}`); } catch (err) { /* off */ }
  state.scheduleStatus = { client, data };
  return data;
}

// The text that would actually be posted, picked out of a draft: a Caption
// Writing draft's Caption (plus Hashtags), else the whole draft without its
// "Note:" and "Draft only" lines. The owner edits it on the form anyway.
function postableText(body) {
  const lines = String(body || '').replace(/\r\n/g, '\n').split('\n');
  const LABEL = /^\s*\**\s*(Platform|Language|Caption|Hashtags|Alternative first line|Check before posting|Note|Facts kept|Original)\s*\**\s*:/i;
  const grab = (name) => {
    const re = new RegExp(`^\\s*\\**\\s*${name}\\s*\\**\\s*:`, 'i');
    const i = lines.findIndex((l) => re.test(l));
    if (i < 0) return '';
    const out = [lines[i].replace(/^[^:]*:\s*\**\s*/, '')];
    for (let j = i + 1; j < lines.length && !LABEL.test(lines[j]); j++) out.push(lines[j]);
    return out.join('\n').trim();
  };
  const caption = grab('Caption');
  const tags = grab('Hashtags');
  const alt = grab('Alternative first line');
  if (caption) return { text: tags && !/^(none|n\/a|-)$/i.test(tags) ? `${caption}\n\n${tags}` : caption, alt };
  return { text: lines.filter((l) => !/draft only/i.test(l) && !/^\s*Note:/i.test(l)).join('\n').trim(), alt: '' };
}

// Splits a draft that has a "Caption:" section into the post itself (caption,
// a blank line, hashtags) and the notes for the owner (platform, language,
// alternative first line, what to check). merge(edited) puts edited post text
// back into the full draft in the same format, so Mark ready, Rewrite,
// Schedule and memory still get the whole draft. Unchanged text gives back
// the original draft exactly, so no false "edit" reaches memory.
// Returns null for drafts without a Caption section (they show as before).
const DRAFT_LABEL = /^\s*\**\s*(Platform|Language|Caption|Hashtags|Alternative first line|Check before posting|Note|Facts kept|Original)\s*\**\s*:/i;
function splitPostText(body) {
  const full = String(body || '').replace(/\r\n/g, '\n');
  const lines = full.split('\n');
  const section = (name) => {
    const re = new RegExp(`^\\s*\\**\\s*${name}\\s*\\**\\s*:`, 'i');
    const start = lines.findIndex((l) => re.test(l));
    if (start < 0) return null;
    let end = start + 1;
    while (end < lines.length && !DRAFT_LABEL.test(lines[end])) end += 1;
    const label = lines[start].match(/^[^:]*:\s*/)[0];
    const value = [lines[start].slice(label.length), ...lines.slice(start + 1, end)].join('\n').trim();
    return { start, end, label, value };
  };
  const cap = section('Caption');
  if (!cap || !cap.value) return null;
  const tags = section('Hashtags');
  const hasTags = Boolean(tags && tags.value && !/^(none|n\/a|-)$/i.test(tags.value));
  const post = hasTags ? `${cap.value}\n\n${tags.value}` : cap.value;
  const notes = [];
  lines.forEach((l, i) => {
    const m = l.match(DRAFT_LABEL);
    if (!m || /^(caption|hashtags|note)$/i.test(m[1])) return;
    const s = section(m[1]);
    if (s && s.start === i && s.value) notes.push({ label: m[1], value: s.value });
  });
  const merge = (edited) => {
    const text = String(edited || '').replace(/\r\n/g, '\n').trim();
    if (text === post) return full;
    // A last paragraph made only of #tags is the Hashtags section.
    const paras = text.split(/\n\s*\n/);
    const last = paras[paras.length - 1] || '';
    const isTags = Boolean(tags) && paras.length > 1 && /^(\s*#[^\s#]+)+\s*$/.test(last);
    const newCaption = isTags ? paras.slice(0, -1).join('\n\n').trim() : text;
    const newTags = isTags ? last.trim() : (tags ? 'none' : '');
    const out = lines.slice();
    // Replace the later section first so the earlier one's line numbers hold.
    const parts = [{ s: cap, v: newCaption }];
    if (tags) parts.push({ s: tags, v: newTags });
    parts.sort((a, b) => b.s.start - a.s.start).forEach(({ s, v }) => {
      out.splice(s.start, s.end - s.start, ...`${s.label}${v}`.split('\n'));
    });
    return out.join('\n');
  };
  return { post, notes, merge };
}

/* ---------- Add file (files.js) ---------- */

// Files attached to the brief in the skill panel. Each is uploaded as soon
// as it is picked, so Run only sends their ids.
const PANEL_FILE_LIMIT = 8;
const PANEL_FILE_MAX_MB = 50;

function panelFileSize(bytes) {
  return bytes >= 1024 * 1024 ? `${Math.round(bytes / 1024 / 1024 * 10) / 10} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function renderPanelFiles() {
  const list = document.getElementById('panel-files-list');
  const files = state.panelFiles || [];
  list.innerHTML = files.map((f, i) => `
    <li class="file-chip${f.uploading ? ' is-uploading' : ''}">
      <span class="file-chip-name">${escapeHtml(f.name)}</span>
      <span class="file-chip-meta">${f.uploading ? 'Adding…' : escapeHtml([f.label, f.note || panelFileSize(f.size)].filter(Boolean).join(' · '))}</span>
      ${f.uploading ? '' : `<button type="button" class="file-chip-remove" data-i="${i}" aria-label="Remove ${escapeHtml(f.name)}">×</button>`}
    </li>`).join('');
  list.hidden = !files.length;
  document.getElementById('panel-files-add').textContent = files.length ? '+ Add another file' : '+ Add file';
  list.querySelectorAll('.file-chip-remove').forEach((btn) => {
    btn.addEventListener('click', () => {
      const [f] = state.panelFiles.splice(Number(btn.dataset.i), 1);
      renderPanelFiles();
      // Removed from this brief and from this computer.
      if (f && f.id) postDashboard(`/files/${encodeURIComponent(f.id)}/delete`, { clientName: state.activeClient }).catch(() => {});
    });
  });
}

async function addPanelFiles(fileList) {
  state.panelFiles = state.panelFiles || [];
  for (const file of Array.from(fileList)) {
    if (state.panelFiles.length >= PANEL_FILE_LIMIT) { showToast(`Up to ${PANEL_FILE_LIMIT} files per request.`, 'error'); break; }
    if (file.size > PANEL_FILE_MAX_MB * 1024 * 1024) { showToast(`${file.name} is over ${PANEL_FILE_MAX_MB} MB.`, 'error'); continue; }
    const entry = { name: file.name, size: file.size, uploading: true };
    state.panelFiles.push(entry);
    renderPanelFiles();
    const skillAtStart = activeSkill && activeSkill.skillName;
    try {
      // eslint-disable-next-line no-await-in-loop
      const data = await readFileBase64(file);
      // eslint-disable-next-line no-await-in-loop
      const out = await postDashboard('/files/upload', { clientName: state.activeClient, name: file.name, data });
      Object.assign(entry, out.file, { uploading: false });
    } catch (err) {
      state.panelFiles = state.panelFiles.filter((f) => f !== entry);
      showToast(err.message || `${file.name} could not be added.`, 'error');
    }
    if (!activeSkill || activeSkill.skillName !== skillAtStart) return;
    renderPanelFiles();
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const input = document.getElementById('panel-files-input');
  document.getElementById('panel-files-add').addEventListener('click', () => input.click());
  input.addEventListener('change', () => {
    if (input.files && input.files.length) addPanelFiles(input.files);
    input.value = '';
  });
});

function readFileBase64(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).split(',')[1] || '');
    r.onerror = () => reject(new Error('Could not read that file.'));
    r.readAsDataURL(file);
  });
}

async function openScheduleForm(draftFile, body, opts = {}) {
  const [st, library] = await Promise.all([loadScheduleStatus(), postableMedia()]);
  const { text, alt } = postableText(body);
  let actionId = '';
  const old = document.getElementById('sched-modal');
  if (old) old.remove();
  const wrap = document.createElement('div');
  wrap.className = 'sched-modal';
  wrap.id = 'sched-modal';
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "this computer's time";
  const tomorrow9 = new Date();
  tomorrow9.setDate(tomorrow9.getDate() + 1);
  tomorrow9.setHours(9, 0, 0, 0);
  // The time the owner picked on the post card, if it is still ahead.
  const picked = Date.parse(opts.postAt || '');
  const startAt = picked > Date.now() + 10 * 60 * 1000 ? picked : tomorrow9.getTime();
  // Tick the platform(s) the post was written for: the post card's platform,
  // else the draft's own "Platform:" line. Neither named: Facebook, as before.
  const platformLine = opts.platform || ((String(body || '').match(/^\s*\**\s*Platform\s*\**\s*:\s*(.+)$/im) || [])[1] || '');
  let pf = { facebook: /facebook|\bfb\b/i.test(platformLine), instagram: /instagram|\big\b/i.test(platformLine) };
  if (!pf.facebook && !pf.instagram) pf = { facebook: true, instagram: false };
  const modeLine = st.enabled
    ? `<p class="pp-mode pp-${escapeHtml(st.mode)}">pendpost: ${st.mode === 'mock' ? 'MOCK, simulated: nothing goes live' : 'LIVE: this posts for real'}</p>`
    : '';
  const form = `
      <div id="sched-edit">
        <label class="brief-label" for="sched-text">Text to post <span class="sched-count" id="sched-count"></span></label>
        <textarea class="brief-input" id="sched-text" rows="7">${escapeHtml(text)}</textarea>
        ${alt ? `<label class="sched-alt"><input type="checkbox" id="sched-use-alt"> Use the alternative first line: “${escapeHtml(alt)}”</label>` : ''}
        <div class="sched-row">
          <div class="brief-label">Where
            <div class="sched-checks">
              <label><input type="checkbox" class="sched-pf" value="facebook"${pf.facebook ? ' checked' : ''}> Facebook</label>
              <label><input type="checkbox" class="sched-pf" value="instagram"${pf.instagram ? ' checked' : ''}> Instagram</label>
            </div>
          </div>
          <label class="brief-label" for="sched-when">When (${escapeHtml(tz)})
            <input type="datetime-local" id="sched-when" value="${escapeHtml(toLocalInput(startAt))}">
          </label>
        </div>
        <label class="brief-label" for="sched-media">Photo or video
          <input type="file" id="sched-media" accept=".jpg,.jpeg,.png,.mp4,.mov">
        </label>
        ${library.length ? `<label class="brief-label" for="sched-library">Or one from <a href="#/studio">Photos &amp; videos</a>
          <select id="sched-library"><option value="">None</option>${library.map((i) => `<option value="${escapeHtml(i.id)}"${i.id === opts.mediaId ? ' selected' : ''}>${escapeHtml(`${i.source === 'upload' ? 'Your photo' : i.kind === 'video' ? 'AI video (checked)' : 'AI photo (checked)'}: ${i.title}`)}</option>`).join('')}</select>
        </label>` : ''}
        <p class="sched-note">Facebook and Instagram posts need one. Photos up to 4 MB (.jpg, .png), videos up to 50 MB (.mp4, .mov, posted as a Reel). Instagram photos also need a public media host, set once in pendpost's Settings.</p>
        <label class="brief-label" for="sched-alttext">Describe the photo (optional, for people using screen readers)
          <input type="text" id="sched-alttext" autocomplete="off">
        </label>
        <button type="button" class="run-btn" id="sched-check-btn">Check</button>
        <div class="loading-state" id="sched-loading" hidden>Checking with pendpost<span class="dots"><span>.</span><span>.</span><span>.</span></span></div>
      </div>
      <div id="sched-check" hidden></div>`;
  wrap.innerHTML = `
    <div class="sched-backdrop"></div>
    <div class="sched-box" role="dialog" aria-modal="true" aria-labelledby="sched-title">
      <div class="sched-head">
        <h3 id="sched-title">Schedule this post</h3>
        <button type="button" class="ref-modal-close" id="sched-close" aria-label="Close">&times;</button>
      </div>
      ${modeLine}
      ${st.allowed ? form : `<p class="sched-blocked">${escapeHtml(st.reason || 'pendpost is not available for this business.')}</p>`}
    </div>`;
  layerHost().appendChild(wrap);

  // Leaving after Check: the prepared post is removed from pendpost again.
  const discard = async () => {
    if (!actionId) return;
    const id = actionId;
    actionId = '';
    try { await postDashboard(`/actions/${encodeURIComponent(id)}/decide`, { decision: 'reject', confirm: true }); } catch (err) { /* already gone */ }
    refreshApprovalsCount();
  };
  let release = () => {};
  const close = async () => { await discard(); wrap.remove(); release(); };
  release = trapDialog(wrap.querySelector('.sched-box'), { onEscape: close });
  wrap.querySelector('#sched-close').addEventListener('click', close);
  wrap.querySelector('.sched-backdrop').addEventListener('click', close);
  if (!st.allowed) return;

  const textEl = wrap.querySelector('#sched-text');
  const countEl = wrap.querySelector('#sched-count');
  const count = () => {
    countEl.textContent = `${textEl.value.length} / 2,200`;
    countEl.classList.toggle('over', textEl.value.length > 2200);
  };
  textEl.addEventListener('input', count);
  count();
  const altBox = wrap.querySelector('#sched-use-alt');
  if (altBox) {
    const original = textEl.value;
    altBox.addEventListener('change', () => {
      const parts = original.split('\n');
      textEl.value = altBox.checked ? [alt, ...parts.slice(1)].join('\n') : original;
      count();
    });
  }

  const editEl = wrap.querySelector('#sched-edit');
  const checkEl = wrap.querySelector('#sched-check');
  const checkBtn = wrap.querySelector('#sched-check-btn');
  checkBtn.addEventListener('click', async () => {
    const platforms = [...wrap.querySelectorAll('.sched-pf:checked')].map((c) => c.value);
    const whenVal = wrap.querySelector('#sched-when').value;
    const file = wrap.querySelector('#sched-media').files[0];
    const libSel = wrap.querySelector('#sched-library');
    const fromLibrary = !file && libSel && library.find((i) => i.id === libSel.value);
    if (!platforms.length) { showToast('Pick Facebook, Instagram, or both.', 'error'); return; }
    if (!whenVal) { showToast('Pick a date and time.', 'error'); return; }
    if (!file && !fromLibrary) { showToast('Add a photo or video.', 'error'); return; }
    const loading = wrap.querySelector('#sched-loading');
    checkBtn.disabled = true;
    loading.hidden = false;
    try {
      const media = file ? { name: file.name, base64: await readFileBase64(file) } : await mediaAsUpload(fromLibrary);
      const out = await postDashboard('/schedule/prepare', {
        clientName: state.activeClient,
        draft: draftFile || '',
        text: textEl.value,
        platforms,
        scheduledAt: new Date(whenVal).toISOString(),
        media,
        altText: wrap.querySelector('#sched-alttext').value,
      });
      actionId = out.action.id;
      renderCheck(out);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      checkBtn.disabled = false;
      loading.hidden = true;
    }
  });

  function renderCheck(out) {
    const a = out.action;
    const warnings = a.warnings || [];
    const blockers = out.blockers || [];
    editEl.hidden = true;
    checkEl.hidden = false;
    const results = [
      ...(blockers.length ? blockers.map((b) => `<li class="bad">✕ ${escapeHtml(b)}</li>`) : ['<li class="good">✓ pendpost: ready to post once you confirm</li>']),
      ...(warnings.length ? warnings.map((w) => `<li class="warn">! ${escapeHtml(w)}</li>`) : ['<li class="good">✓ Brand check: nothing flagged</li>']),
    ].join('');
    checkEl.innerHTML = `
      <div class="sched-summary">${escapeHtml(a.summary || '')}</div>
      <ul class="sched-results">${results}</ul>
      <div class="approval-preview-label">Exactly what will go out</div>
      <pre class="approval-preview">${escapeHtml(a.preview || '')}</pre>
      ${blockers.length ? `<p class="sched-note">Fix these first: go back and change the platforms or the photo, or finish the setup in pendpost.${blockers.some((b) => /instagram/i.test(b) && /public (image|media)/i.test(b)) ? ' <b>Instagram:</b> Instagram fetches the photo from a public web address, so pendpost needs a public media host, set once in pendpost\'s own Settings. Until then, untick Instagram and schedule to Facebook, or post to Instagram yourself.' : ''}</p>` : ''}
      ${!blockers.length && warnings.length ? "<label class=\"approval-ack\"><input type=\"checkbox\" id=\"sched-ack\"> I've read the brand check and still want to schedule this.</label>" : ''}
      ${!blockers.length && a.signOff ? `<label class="approval-ack signoff-ack"><input type="checkbox" id="sched-signoff"> ${escapeHtml(a.signOff)}</label>` : ''}
      <div class="approval-actions">
        ${blockers.length ? '' : '<button type="button" class="confirm-btn" id="sched-go">Approve and schedule</button>'}
        <button type="button" class="secondary-btn" id="sched-back">Back to edit</button>
      </div>`;
    checkEl.querySelector('#sched-back').addEventListener('click', async () => {
      await discard();
      checkEl.hidden = true;
      editEl.hidden = false;
    });
    const go = checkEl.querySelector('#sched-go');
    if (!go) return;
    go.addEventListener('click', async () => {
      const ack = checkEl.querySelector('#sched-ack');
      if (ack && !ack.checked) { fieldError(ack, 'Tick the box to confirm you read the brand check.'); return; }
      const signOff = checkEl.querySelector('#sched-signoff');
      if (signOff && !signOff.checked) { fieldError(signOff, 'Tick the sign-off box first.'); return; }
      go.disabled = true;
      try {
        const res = await postDashboard(`/actions/${encodeURIComponent(actionId)}/decide`, {
          decision: 'approve', confirm: true, acknowledgeWarnings: Boolean(ack && ack.checked), signedOff: Boolean(signOff && signOff.checked),
        });
        actionId = '';
        if (res.action.status !== 'scheduled') throw new Error(res.action.result || 'pendpost did not schedule it.');
        showToast('Scheduled. pendpost posts it at its time; follow it in the Outbox.', 'success');
        wrap.remove();
        release();
        state.history = null;
        refreshApprovalsCount();
        router();
      } catch (err) {
        go.disabled = false;
        showToast(err.message, 'error');
        if (!actionId) { checkEl.hidden = true; editEl.hidden = false; }
      }
    });
  }
}

/* ---------- Ad results (Home summary and the Results page) ---------- */
// Every number comes from /ads/results, worked out by ads.js on the server.
// The page only formats it. Advice only: budgets are changed in Ads Manager.

const RM = (v) => (v === null || v === undefined || Number.isNaN(Number(v)) ? '–' : `RM ${Number(v).toLocaleString('en-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);
const NUM = (v) => (v === null || v === undefined ? '–' : Number(v).toLocaleString('en-MY'));
const VERDICT_CLASS = { good: 'v-good', warn: 'v-warn', bad: 'v-bad', wait: 'v-wait', none: 'v-none' };

function sourceBadge(source) {
  if (source === 'meta') return '<span class="src-badge src-meta">Meta ad account</span>';
  if (source === 'sample') return '';
  return '';
}

// The range the Results page shows, kept while the dashboard is open.
function resultsQuery() {
  if (!state.resultsQuery) state.resultsQuery = { period: 'this_month', since: '', until: '', compare: 'previous', cSince: '', cUntil: '' };
  return state.resultsQuery;
}

async function loadAdResults(query) {
  const q = { period: 'this_month', compare: 'previous', ...(query || {}) };
  const params = new URLSearchParams({ client: state.activeClient || '' });
  for (const k of ['period', 'since', 'until', 'compare', 'cSince', 'cUntil']) if (q[k]) params.set(k, q[k]);
  const res = await fetch(`/ads/results?${params}`);
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error || `Request failed: ${res.status}`);
  return body;
}

// "+12%" against the compare range. better: 'up', 'down', or '' (neither is
// good or bad, e.g. spend): only then is the change coloured.
function changePill(now, before, better) {
  if (now == null || before == null) return '';
  if (!before) return now ? '<span class="dl">new</span>' : '';
  const pct = Math.round(((now - before) / before) * 100);
  const cls = !pct || !better ? '' : ((pct > 0) === (better === 'up') ? ' up' : ' down');
  return `<span class="dl${cls}">${pct > 0 ? '+' : ''}${pct}%</span>`;
}

function kpiCard({ label, value, before, fmt, better, sub, cls = '' }) {
  const hasCmp = before !== undefined;
  return `
    <div class="kpi ${cls}">
      <div class="l">${label}</div>
      <div class="n">${fmt(value)}</div>
      ${sub ? `<div class="t">${sub}</div>` : ''}
      ${hasCmp ? `<div class="cmp">vs ${fmt(before)} ${changePill(value, before, better)}</div>` : ''}
    </div>`;
}

const PCT = (v) => (v === null || v === undefined ? '–' : `${Number(v).toFixed(2)}%`);

// Home: a short version, with what needs attention and a link to the page.
async function renderHomeAds(el) {
  if (!el) return;
  let r;
  try { r = await loadAdResults({ period: 'this_month', compare: 'previous' }); } catch (err) { el.innerHTML = ''; return; }
  if (r.source === 'none') {
    el.innerHTML = `
      <section class="ads-home ads-empty">
        <div><div class="ds-eyebrow">Ads</div><h2 class="week-title">See what your ads earn</h2>
        <p class="week-intro">Connect your Meta ad account to see spend, sales, leads and which campaigns work. Or switch on Business records in Connected apps.</p></div>
        <a class="secondary-btn" href="#/results">Open Results</a>
      </section>`;
    return;
  }
  const t = r.totals, c = r.compareTotals;
  el.innerHTML = `
    <section class="ads-home">
      <div class="ads-home-head">
        <div><div class="ds-eyebrow">Ads · ${escapeHtml(r.range.label)}</div><h2 class="week-title">How your ads are doing</h2></div>
        ${sourceBadge(r.source)}
      </div>
      <div class="kpis">
        ${kpiCard({ label: 'Total Ads Spend', value: t.spend, before: c ? c.spend : undefined, fmt: RM, better: '' })}
        ${kpiCard({ label: 'Total Sales', value: t.totalSales, before: c ? c.totalSales : undefined, fmt: RM, better: 'up', sub: `ROAS ${t.roas ?? '–'}` })}
        ${kpiCard({ label: 'Total Leads', value: t.leads, before: c ? c.leads : undefined, fmt: NUM, better: 'up', sub: t.cpl != null ? `${RM(t.cpl)} per lead` : '' })}
      </div>
      <div class="ads-home-foot"><a class="secondary-btn" href="#/results">See full results</a></div>
    </section>`;
}

function campaignsCsv(r) {
  const head = ['Campaign', 'Campaign ID', 'Goal', 'Spend (RM)', 'Results', 'Cost per result (RM)', 'CTR (%)', 'ROAS', 'Frequency', 'Check', 'Why'];
  const cell = (v) => {
    const s = v === null || v === undefined ? '' : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = r.campaigns.map((c) => [c.name, c.id, r.goalDefs[c.goal].label, c.spend, c.goal === 'views' ? c.reach : c.results, c.costPerResult, c.ctr, c.goal === 'sales' ? c.roas : '', c.frequency, c.check.label, c.check.why]);
  return [head, ...lines].map((row) => row.map(cell).join(',')).join('\r\n');
}

async function renderResults(view) {
  const q = resultsQuery();
  let r = null;
  const business = clientLabel(state.activeClient);
  const today = toLocalInput(Date.now()).slice(0, 10);
  const tab = (p, label) => `<button type="button" class="filter-tab${q.period === p ? ' active' : ''}" data-p="${p}">${label}</button>`;
  const dates = (prefix, since, until, hidden) => `
    <div class="range-dates" id="${prefix}-dates"${hidden ? ' hidden' : ''}>
      <label>From <input type="date" id="${prefix}-since" max="${today}" value="${escapeHtml(since || '')}"></label>
      <label>To <input type="date" id="${prefix}-until" max="${today}" value="${escapeHtml(until || '')}"></label>
      <button type="button" class="secondary-btn" id="${prefix}-apply">Apply</button>
    </div>`;
  const controls = (badge) => `
    <button type="button" class="secondary-btn back-btn" id="res-back">← Back</button>
    <div class="hero hero-wide">
      <h1>Results</h1>
      <p>What ${escapeHtml(business)}'s ads spent and brought in, and which campaigns work. The system only advises: you change ads and budgets in Meta Ads Manager.</p>
    </div>
    <div class="results-bar">
      <div class="range-pick">
        <div class="filter-tabs" id="res-period">
          ${tab('this_month', 'This month')}${tab('last_month', 'Last month')}${tab('this_quarter', 'This quarter')}${tab('last_quarter', 'Last quarter')}${tab('custom', 'Custom range')}
        </div>
        ${dates('rg', q.since, q.until, q.period !== 'custom')}
      </div>
      <div class="range-pick">
        <label class="range-compare">Compare with
          <select id="res-compare">
            <option value="previous"${q.compare === 'previous' ? ' selected' : ''}>Previous period</option>
            <option value="custom"${q.compare === 'custom' ? ' selected' : ''}>Custom range</option>
            <option value="none"${q.compare === 'none' ? ' selected' : ''}>No comparison</option>
          </select>
        </label>
        ${dates('cp', q.cSince, q.cUntil, q.compare !== 'custom')}
      </div>
      ${badge || ''}
    </div>`;

  // Custom ranges wait for Apply; presets load straight away.
  const needsDates = (q.period === 'custom' && !(q.since && q.until)) || (q.compare === 'custom' && !(q.cSince && q.cUntil));
  view.innerHTML = `${controls()}<div class="empty-state">${needsDates ? 'Pick the dates, then Apply.' : 'Loading ad results...'}</div>`;
  bindControls();
  if (needsDates) return;

  try { r = await loadAdResults(q); } catch (err) {
    view.innerHTML = `${controls()}<div class="empty-state">${escapeHtml(err.message)}</div>`;
    bindControls();
    return;
  }

  if (r.source === 'none') {
    view.innerHTML = `${controls()}
      <div class="empty-state">
        <p><b>No ad account connected for ${escapeHtml(business)}.</b></p>
        <p>Pixel &amp; Co.: add <code>META_AD_ACCOUNT_ID</code> and <code>META_ADS_ACCESS_TOKEN</code> (with <code>ads_read</code> only) to .env, and switch Meta on in <a href="#/apps">Connected apps</a>. Or switch on <b>Business records</b> in Connected apps to use the ad results kept on this computer.</p>
      </div>`;
    bindControls();
    return;
  }

  const t = r.totals, c = r.compareTotals;
  const goals = r.goalDefs;
  const was = (k) => (c ? c[k] : undefined);
  const s = r.settings;

  const rangeLine = `
    <p class="range-line">Showing <b>${escapeHtml(r.range.label)}</b> (${r.range.days} day${r.range.days === 1 ? '' : 's'})${r.compare ? ` · compared with <b>${escapeHtml(r.compare.label)}</b>` : ''}</p>`;

  const top = `
    <div class="kpis res-kpis res-top">
      ${kpiCard({ label: 'Total Ads Spend', value: t.spend, before: was('spend'), fmt: RM, better: '', sub: `${t.campaigns} campaign${t.campaigns === 1 ? '' : 's'}`, cls: 'kpi-big' })}
      ${kpiCard({
        label: 'Total Sales', value: t.totalSales, before: was('totalSales'), fmt: RM, better: 'up', cls: 'kpi-big',
        sub: `${t.roas == null ? 'ROAS – (no ad spend in this range)' : `ROAS ${t.roas} (RM ${t.roas} of sales for each RM 1 spent)`}<br>${RM(t.trackedRevenue)} Meta tracked on your website${t.enteredSales ? ` + ${RM(t.enteredSales)} you entered` : ''}`,
      })}
    </div>`;

  const leadNote = t.leadCampaigns ? `from ${t.leadCampaigns} lead and chat campaign${t.leadCampaigns === 1 ? '' : 's'}` : 'no lead or chat campaigns in this range';
  const leads = `
    <h2 class="res-h2">Leads</h2>
    <div class="kpis res-leads">
      ${kpiCard({ label: 'Total Leads', value: t.leads, before: was('leads'), fmt: NUM, better: 'up', sub: 'Form leads and chats started' })}
      ${kpiCard({ label: 'Total Cost', value: t.leadCost, before: was('leadCost'), fmt: RM, better: '', sub: `Spend ${leadNote}` })}
      ${kpiCard({ label: 'Cost per Lead (CPL)', value: t.cpl, before: was('cpl'), fmt: RM, better: 'down', sub: 'Total Cost ÷ Total Leads' })}
      ${kpiCard({ label: 'CTR', value: t.ctr, before: was('ctr'), fmt: PCT, better: 'up', sub: 'Clicks ÷ times shown, all campaigns' })}
    </div>`;

  const rows = r.campaigns.map((x) => `
    <tr>
      <td>${escapeHtml(x.name)}</td>
      <td>${escapeHtml(goals[x.goal].label)}</td>
      <td class="num">${RM(x.spend)}</td>
      <td class="num">${x.goal === 'views' ? `${NUM(x.reach)} reached` : NUM(x.results)}</td>
      <td class="num">${x.costPerResult == null ? '–' : RM(x.costPerResult)}</td>
      <td class="num">${PCT(x.ctr)}</td>
      <td class="num">${x.goal === 'sales' ? (x.roas ?? '–') : '–'}</td>
      <td><span class="verdict ${VERDICT_CLASS[x.check.status]}" title="${escapeHtml(x.check.why)}">${escapeHtml(x.check.label)}</span></td>
    </tr>`).join('');

  // Approve (working campaigns only): opens the campaign in Facebook Ads
  // Manager and copies its name; the owner clicks Duplicate there, which keeps
  // the same budget, audience and placements. The dashboard never writes to Meta.
  const approvedAt = Object.fromEntries((s.approved || []).map((a) => [a.id, a.at]));
  const approveHtml = (x) => {
    if (x.status !== 'good') return '';
    const when = approvedAt[x.id];
    return `
      <div class="rec-approve">
        <button type="button" class="run-btn approve-btn" data-approve="${escapeHtml(x.id)}" data-name="${escapeHtml(x.campaign)}">${when ? 'Open again in Ads Manager' : 'Approve and copy in Ads Manager'}</button>
        ${when ? `<span class="muted-note">Approved ${escapeHtml(new Date(when).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }))}</span>` : ''}
        <ol class="approve-steps" hidden>
          <li>Ads Manager opened in a new tab${r.source === 'meta' ? ' with this campaign selected' : ''}. Its name is copied: paste it in the search box if you can't see it.</li>
          <li>Tick the campaign and click <b>Duplicate</b>. Keep it as a whole campaign: the copy keeps the same budget, audience, ads and Facebook/Instagram placements.</li>
          <li>Check it, then <b>Publish</b>. The copy starts spending only when you publish it.</li>
        </ol>
      </div>`;
  };
  const recItem = (x) => `
    <li class="rec ${VERDICT_CLASS[x.status]}">
      <div class="rec-head"><b>${escapeHtml(x.campaign)}</b></div>
      <div><span class="verdict ${VERDICT_CLASS[x.status]}">${escapeHtml(x.label)}</span> ${escapeHtml(x.why)}</div>
      <div class="rec-todo">${escapeHtml(x.todo)}</div>
      ${x.flags.map((f) => `<div class="rec-flag">${escapeHtml(f.text)} <button type="button" class="link-btn" data-open-skill="ad-creative">Write a new ad</button></div>`).join('')}
      ${approveHtml(x)}
    </li>`;
  const rec = r.recommendations;
  const recs = `
    <h2 class="res-h2">Recommendations</h2>
    <div class="rec-cols">
      <section><h3 class="rec-title v-good">Working well (${rec.good.length})</h3>
        <ul class="recs">${rec.good.map(recItem).join('') || '<li class="rec v-none">None stands out yet.</li>'}</ul></section>
      <section><h3 class="rec-title v-bad">Needs attention (${rec.attention.length})</h3>
        <ul class="recs">${rec.attention.map(recItem).join('') || '<li class="rec v-none">Nothing needs your attention.</li>'}</ul></section>
    </div>
    ${rec.ok.length ? `<details class="res-more"><summary>About average (${rec.ok.length})</summary><ul class="recs">${rec.ok.map(recItem).join('')}</ul></details>` : ''}
    ${rec.wait.length ? `<details class="res-more"><summary>Too early to judge (${rec.wait.length})</summary><ul class="recs">${rec.wait.map(recItem).join('')}</ul></details>` : ''}
    <details class="res-rules"><summary>How campaigns are judged</summary>
      <ul>
        <li>Each campaign is compared with your <b>other campaigns with the same goal</b> in this range (cost per order, click, chat, lead or 1,000 reached; ROAS for sales). If it's the only one, with the same goal in the compare range.</li>
        <li><b>Working well</b>: at most ${Math.round(r.rules.better * 100)}% of their cost (or that much better ROAS). <b>Costing more than the rest</b>: ${Math.round(r.rules.worse * 100)}% of their cost or more.</li>
        <li><b>Losing money</b>: a sales campaign whose tracked sales are less than its spend (ROAS below 1).</li>
        <li><b>No results</b>: RM ${r.rules.noResultSpend} spent with nothing to show. <b>Too early to judge</b>: fewer than ${r.rules.minResults} results.</li>
        <li><b>Tiring</b>: the average person has seen it more than ${r.rules.tiringFrequency} times. <b>Few clicks</b>: CTR below ${Math.round(r.rules.lowCtr * 100)}% of your account's CTR, after ${NUM(r.rules.minImpressions)} views.</li>
      </ul>
    </details>
    <div class="res-next">
      <p><strong>Next:</strong> plan this week's posts with these results. Plan my week reads this month's ad results and what you posted last week, then suggests a short list of posts.</p>
      <a class="run-btn" href="#/posts?plan=1">Plan my week from these results</a>
    </div>`;

  view.innerHTML = `${controls(sourceBadge(r.source))}
    ${rangeLine}
    ${top}
    ${leads}
    <div class="res-h2-row"><h2 class="res-h2">Campaigns</h2><button type="button" class="secondary-btn" id="res-csv">Download CSV</button></div>
    <div class="table-scroll res-table" tabindex="0" role="region" aria-label="Campaigns">
      <table>
        <thead><tr><th>Campaign</th><th>Goal</th><th class="num">Spend</th><th class="num">Results</th><th class="num">Cost / result</th><th class="num">CTR</th><th class="num">ROAS</th><th>Check</th></tr></thead>
        <tbody>${rows || '<tr><td colspan="8">No campaigns in this range.</td></tr>'}</tbody>
      </table>
    </div>
    <p class="muted-note">Results are orders (sales), link clicks (visits), chats, leads, or people reached (views). ROAS is per campaign only for sales Meta can see on your website.</p>
    ${recs}`;

  bindControls();
  view.querySelectorAll('[data-approve]').forEach((btn) => btn.addEventListener('click', async () => {
    const id = btn.dataset.approve;
    // Open the tab first, while it still counts as the owner's click (pop-up blockers).
    const url = r.adAccountId
      ? `https://adsmanager.facebook.com/adsmanager/manage/campaigns?act=${encodeURIComponent(r.adAccountId)}&selected_campaign_ids=${encodeURIComponent(id)}`
      : 'https://adsmanager.facebook.com/adsmanager/manage/campaigns';
    window.open(url, '_blank', 'noopener');
    btn.closest('.rec-approve').querySelector('.approve-steps').hidden = false;
    try { await navigator.clipboard.writeText(btn.dataset.name); } catch (err) { /* the steps still say what to search */ }
    if (r.source !== 'meta') showToast('Ads Manager is open: find this campaign there to duplicate it.', 'info');
    try {
      const res = await fetch('/ads/approve', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ clientName: state.activeClient, campaignId: id, name: btn.dataset.name }) });
      if (!res.ok) throw new Error((await res.json()).error || 'Could not save.');
      btn.textContent = 'Open again in Ads Manager';
    } catch (err) { showToast(err.message, 'error'); }
  }));
  document.getElementById('res-csv').addEventListener('click', () => {
    const blob = new Blob([`﻿${campaignsCsv(r)}`], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `ad-campaigns-${r.range.since}-to-${r.range.until}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
  function bindControls() {
    // Back to the page Results was opened from (Home or More), else Home.
    // Not the browser's back: date changes add history entries, so that
    // would only step through old ranges.
    const back = view.querySelector('#res-back');
    if (back) {
      const trail = state.trail || [];
      const from = trail.length > 1 ? trail[trail.length - 2] : '/';
      back.addEventListener('click', () => { location.hash = `#${from}`; });
    }
    view.querySelectorAll('#res-period .filter-tab').forEach((btn) => btn.addEventListener('click', () => {
      q.period = btn.dataset.p;
      if (q.period === 'custom') {
        // Start from the range on screen, so the owner only adjusts it.
        if (!q.since && r && r.range) { q.since = r.range.since; q.until = r.range.until; }
      }
      renderResults(view);
    }));
    const apply = (prefix, a, b) => {
      const btn = document.getElementById(`${prefix}-apply`);
      if (!btn) return;
      btn.addEventListener('click', () => {
        const since = document.getElementById(`${prefix}-since`).value;
        const until = document.getElementById(`${prefix}-until`).value;
        if (!since || !until) { showToast('Pick both dates.', 'error'); return; }
        if (since > until) { showToast('The start date is after the end date.', 'error'); return; }
        q[a] = since; q[b] = until;
        renderResults(view);
      });
    };
    apply('rg', 'since', 'until');
    apply('cp', 'cSince', 'cUntil');
    const cmp = document.getElementById('res-compare');
    cmp.addEventListener('change', () => {
      q.compare = cmp.value;
      if (q.compare === 'custom' && !q.cSince && r && r.compare) { q.cSince = r.compare.since; q.cUntil = r.compare.until; }
      renderResults(view);
    });
  }
}

/* ---------- Photos & videos (Gemini photos, Higgsfield videos) ---------- */
// The owner uploads a real product photo; the server asks Gemini for new
// scenes around that product and Higgsfield for short clips (media.js).
// Every AI result starts as "needs check": only after the owner ticks that
// the product looks the same can it be used in a post or a video.

const mediaQ = () => `client=${encodeURIComponent(state.activeClient)}`;
const mediaSrc = (item, download) => `${item.url}?${mediaQ()}${download ? '&download=1' : ''}`;
const mediaUsable = (i) => i.kind === 'photo' && (i.check === 'real' || i.check === 'ok');
const mediaMaking = (i) => i.kind === 'video' && (i.status === 'queued' || i.status === 'in_progress');
const usd = (n) => `US$${n < 0.01 ? n.toFixed(3) : n.toFixed(2)}`;
const DOTS = '<span class="dots"><span>.</span><span>.</span><span>.</span></span>';

function mediaBadge(i) {
  if (i.source === 'upload') return '<span class="media-badge real">Your photo</span>';
  if (mediaMaking(i)) {
    const part = i.partsTotal > 1 ? ` · part ${Math.min(i.partsDone + 1, i.partsTotal)} of ${i.partsTotal}` : '';
    return `<span class="media-badge making">${i.status === 'queued' && !i.partsDone ? 'Waiting to start' : 'Making video'}${escapeHtml(part)}${DOTS}</span>`;
  }
  if (i.status === 'failed' || i.status === 'canceled') return `<span class="media-badge failed">${i.status === 'canceled' ? 'Canceled' : 'Not made'}</span>`;
  const what = i.source === 'canva' ? (i.canvaKind && i.canvaKind.startsWith('ai') ? 'Canva AI picture' : 'Canva design') : i.kind === 'video' ? 'AI video' : 'AI photo';
  return i.check === 'ok' ? `<span class="media-badge ok">${what} · checked</span>` : `<span class="media-badge pending">${what} · needs your check</span>`;
}

function mediaCardHtml(i, selId, forPost) {
  let media;
  if (!i.file) media = `<div class="media-thumb media-empty">${mediaMaking(i) ? 'Usually a few minutes. You can leave this page.' : escapeHtml(i.error || '')}</div>`;
  else if (i.kind === 'video') media = `<video class="media-thumb" src="${escapeHtml(mediaSrc(i))}" controls muted playsinline preload="metadata"></video>`;
  else media = `<img class="media-thumb" src="${escapeHtml(mediaSrc(i))}" alt="${escapeHtml(i.title)}" loading="lazy">`;
  const btns = [];
  const canva = i.source === 'canva';
  if (i.source !== 'upload' && i.file) btns.push(`<button type="button" class="${i.check === 'ok' ? 'secondary-btn' : 'run-btn'}" data-m-check="${i.id}">${canva && i.canvaKind !== 'ai-product' ? (i.check === 'ok' ? 'Look again' : 'Check it') : (i.check === 'ok' ? 'Compare' : 'Compare and check')}</button>`);
  // Canva: change it in Canva, then bring the new version back here.
  if (canva && i.editUrl) btns.push(`<a class="secondary-btn" href="${escapeHtml(i.editUrl)}" target="_blank" rel="noopener">Edit in Canva</a>`);
  if (canva && i.canvaId) btns.push(`<button type="button" class="secondary-btn" data-m-refresh="${i.id}">Get the latest from Canva</button>`);
  if (forPost && i.file) btns.push(`<button type="button" class="secondary-btn" data-m-post="${i.id}">Add to this post</button>`);
  if (i.kind === 'video' && i.status === 'queued') btns.push(`<button type="button" class="secondary-btn" data-m-cancel="${i.id}">Cancel</button>`);
  if (i.file) btns.push(`<a class="secondary-btn" href="${escapeHtml(mediaSrc(i, true))}" download>Download</a>`);
  if (!mediaMaking(i)) btns.push(`<button type="button" class="media-del" data-m-del="${i.id}">Delete</button>`);
  return `
    <article class="media-card${i.id === selId ? ' selected' : ''}">
      ${media}
      <div class="media-meta">
        ${mediaBadge(i)}
        <div class="media-title">${escapeHtml(i.title)}</div>
        <div class="media-date">${escapeHtml(formatTimestamp(i.createdAt))}${i.aspect ? ` · ${escapeHtml(i.aspect)}` : ''}</div>
        ${i.file && i.error ? `<div class="media-error">${escapeHtml(i.error)}</div>` : ''}
        <div class="media-actions">${btns.join('')}</div>
      </div>
    </article>`;
}

const VIDEO_SHAPES = {
  adaptive: 'Same shape as the photo',
  auto: 'Same shape as the photo',
  '9:16': 'Tall 9:16: Reels, TikTok, Stories',
  '1:1': 'Square 1:1: feed',
  '3:4': 'Portrait 3:4',
  '4:3': 'Landscape 4:3',
  '16:9': 'Wide 16:9: YouTube, website',
  '21:9': 'Cinema 21:9',
};

const STUDIO_PLACEHOLDERS = {
  clean: 'Optional, e.g. "slight reflection on the surface"',
  lifestyle: 'Optional, e.g. "on a wooden coffee shop table with a cup of coffee beside it"',
  festive: 'e.g. "festive open house table with green and gold decorations"',
  flatlay: 'Optional, e.g. "on light marble with a few green leaves and cookies"',
  banner: 'Optional, e.g. "soft pastel pink background"',
  custom: 'Describe the setting, e.g. "on a shelf in a bright, modern pharmacy"',
};

/* ---------- A skill's brief → Photos & videos ---------- */
// Image Generation and Video Production end with one line for the Photos &
// videos page ("Photos & videos scene:", "Animate a photo:"). The owner
// opens the page with that line filled in, picks the real product photo and
// clicks Make. Skills still never make photos or videos themselves.
const STUDIO_SKILLS = new Set(['image-generation', 'video-production']);
const STUDIO_MOTIONS = { 'slow zoom in': 'push', 'turn around it': 'orbit', 'still camera, gentle movement': 'ambient', 'still camera': 'ambient' };

function studioBriefFrom(text) {
  const body = String(text || '').replace(/\r\n/g, '\n').replace(/[*_`]/g, '');
  const field = (re) => ((body.match(re) || [])[1] || '').trim();
  const none = (v) => !v || /^(not needed|none|n\/a|-)\.?$/i.test(v);
  const out = {};
  // Image Generation writes "Prompt:" (older drafts: "Photos & videos scene:").
  const scene = field(/^\s*Prompt:\s*(.+)$/im) || field(/^\s*Photos\s*(?:&|and)\s*videos scene:\s*(.+)$/im);
  if (!none(scene) && !/^not needed/i.test(scene)) out.scene = scene.slice(0, 400);
  const kind = field(/^\s*Kind of photo:\s*(.+)$/im).toLowerCase();
  const KINDS = { 'clean shop photo': 'clean', 'in a real setting': 'lifestyle', 'festive season': 'festive', 'flat lay': 'flatlay', 'space for text': 'banner', 'describe it yourself': 'custom' };
  if (KINDS[kind]) out.preset = KINDS[kind];
  // The words for a Canva design (Image Generation's Headline and Short line).
  const headline = field(/^\s*Headline:\s*(.+)$/im);
  if (!none(headline)) out.headline = headline.slice(0, 120);
  const line = field(/^\s*Short line:\s*(.+)$/im);
  if (!none(line)) out.line = line.slice(0, 300);
  const ratio = field(/^\s*Size:[^\n]*?\b(\d{1,2}:\d{1,2})\b/im) || field(/Format:[^\n]*?\b(\d{1,2}:\d{1,2})\b/i);
  if (ratio) out.aspect = ratio;
  const animate = field(/^\s*Animate a photo:\s*(.+)$/im);
  if (!none(animate)) {
    const [move, ...rest] = animate.split(/\s+[—–-]\s+/);
    const motion = STUDIO_MOTIONS[move.trim().toLowerCase().replace(/\.$/, '')];
    if (motion) {
      out.motion = motion;
      if (rest.length) out.note = rest.join(' — ').slice(0, 300);
    }
  }
  return out.scene || out.motion ? out : null;
}

// Opens Photos & videos filled in from a draft's text. taskId/postTopic tie
// what is made there to a post on Home.
// A make card (checked by the server) gives the exact settings; older
// drafts without one fall back to reading the draft's text.
function studioBriefFromCard(card) {
  if (!card) return null;
  if (card.type === 'photo') return { preset: card.preset, scene: card.scene, aspect: card.aspect, count: card.count };
  if (card.type === 'video') return { motion: card.motion, note: card.note, aspect: card.aspect };
  return null;
}

function openStudioFrom({ text, skillName, draft, taskId, postTopic, card, sheet }) {
  // The make card gives the exact photo settings; the text adds the Canva words.
  const fromText = studioBriefFrom(text);
  const fromCard = studioBriefFromCard(card);
  const brief = fromCard || fromText ? { ...(fromText || {}), ...(fromCard || {}) } : null;
  if (!brief) showToast('This draft has no Photos & videos line (older drafts don\'t), so fill in the page yourself.', 'error');
  state.studioHandoff = { ...(brief || {}), client: state.activeClient, skillName, draft, taskId: taskId || '', postTopic: postTopic || '' };
  if (document.getElementById('skill-overlay').classList.contains('open')) closeSkillPanel();
  // From a post card: over the card, then back to it.
  if (typeof sheet === 'function') { openStudioSheet(sheet); return; }
  if (currentRoute() === '/studio') router(); else location.hash = '#/studio';
}

// Photos & videos over a post card (its Picture step), so the owner never
// leaves the post. Closing it shows the card again with what was made.
async function openStudioSheet(onClosed) {
  const old = document.getElementById('studio-sheet');
  if (old) old.remove();
  const wrap = document.createElement('div');
  wrap.className = 'studio-sheet';
  wrap.id = 'studio-sheet';
  wrap.innerHTML = `
    <div class="studio-sheet-backdrop"></div>
    <div class="studio-sheet-box" role="dialog" aria-modal="true" aria-label="Picture for this post">
      <button type="button" class="ref-modal-close studio-sheet-close" aria-label="Back to the post">&times;</button>
      <div class="studio-sheet-body"><div class="empty-state">Loading...</div></div>
    </div>`;
  document.body.appendChild(wrap);
  document.body.classList.add('sheet-open');
  let release = () => {};
  const close = () => {
    if (!wrap.isConnected) return;
    wrap.remove();
    document.body.classList.remove('sheet-open');
    release();
    state.studioHandoff = null;
    if (typeof onClosed === 'function') onClosed();
  };
  release = trapDialog(wrap.querySelector('.studio-sheet-box'), { onEscape: close });
  wrap.querySelector('.studio-sheet-close').addEventListener('click', close);
  wrap.querySelector('.studio-sheet-backdrop').addEventListener('click', close);
  try {
    await renderStudio(wrap.querySelector('.studio-sheet-body'), { sheet: true, onClose: close });
  } catch (err) {
    wrap.querySelector('.studio-sheet-body').innerHTML = `<div class="empty-state">Couldn't open Photos &amp; videos: ${escapeHtml(err.message)}</div>`;
  }
}

// opts.sheet: shown over a post card (Picture step) instead of as a page;
// opts.onClose takes the owner back to the card.
async function renderStudio(view, opts = {}) {
  const tabsHtml = opts.sheet ? '' : createTabs('/studio');
  view.innerHTML = `${tabsHtml}<div class="empty-state">Loading...</div>`;
  const [st, data] = await Promise.all([fetchJson(`/media/status?${mediaQ()}`), fetchJson(`/media?${mediaQ()}`)]);
  const business = clientLabel(state.activeClient);
  state.studioSel = state.studioSel || {};
  let items = data.items;
  const pick = () => {
    const chosen = items.find((i) => i.id === state.studioSel[state.activeClient]);
    return chosen && mediaUsable(chosen) && chosen.source !== 'canva' ? chosen : items.find((i) => i.source === 'upload') || null;
  };
  const vModel = st.higgsfield.models[0] || {};
  const hand = state.studioHandoff && state.studioHandoff.client === state.activeClient ? state.studioHandoff : null;
  const handBanner = hand ? `
    <div class="studio-handoff" role="status">
      <p>${hand.draft
        ? `Filled in from your <a href="#/history?open=${encodeURIComponent(hand.draft)}">${escapeHtml(toLabel(hand.skillName || 'skill'))} draft</a>${hand.postTopic ? ` for the post “${escapeHtml(hand.postTopic)}”` : ''}. Pick your real product photo in step 1, check the settings, then click Make.`
        : `Making a picture for the post “${escapeHtml(hand.postTopic)}”. Pick your product photo in step 1, check the idea in step 2 and click <b>Write the prompt</b>, then Make. Already have the picture? Click <b>Add to this post</b> on it below.`}
        ${hand.taskId ? 'What you make here is added to that post.' : ''}</p>
      <div class="studio-row">${hand.taskId ? (opts.sheet ? '<button type="button" class="secondary-btn" id="st-hand-back">Back to this post</button>' : '<a class="secondary-btn" href="#/posts">Back to this post</a>') : ''}${opts.sheet ? '' : '<button type="button" class="link-btn" id="st-hand-clear">Clear</button>'}</div>
    </div>` : '';
  const setup = (ok, name, env) => `<span class="studio-chip ${ok ? 'ok' : 'off'}">${escapeHtml(name)}: ${ok ? 'ready' : `not set up <small>(${escapeHtml(env)} in .env)</small>`}</span>`;
  const radio = (name, entries) => entries.map(([id, label], n) => `<label class="studio-pick"><input type="radio" name="${name}" value="${escapeHtml(id)}"${n === 0 ? ' checked' : ''}><span>${escapeHtml(label)}</span></label>`).join('');

  view.innerHTML = `
    ${tabsHtml}
    <div class="hero hero-wide">
      <h1>${opts.sheet ? 'Picture for this post' : 'Photos &amp; videos'}</h1>
      <p>Upload a real photo of ${escapeHtml(business)}'s product. Gemini puts that same product in a new scene, and Higgsfield turns a photo into a short clip. Everything made here is a draft: compare it with your real product before you post it.</p>
    </div>
    ${handBanner}
    <div class="studio-status">
      ${setup(st.gemini.ready, 'Photos (Gemini)', 'GEMINI_API_KEY')}
      ${setup(st.higgsfield.ready, 'Videos (Higgsfield)', 'HIGGSFIELD_API_KEY_ID and _SECRET')}
      <span class="studio-chip">Today: ${st.used.images}/${st.limits.images} photos · ${st.used.videos}/${st.limits.videos} videos (${Math.round((st.used.videoSeconds || 0) / 60 * 10) / 10}/${Math.round(st.limits.videoSeconds / 60)} min)</span>
    </div>
    <div class="studio-grid">
      <section class="studio-card">
        <h2><span class="studio-step">1</span> Your product photo</h2>
        <div id="st-selected"></div>
        <label class="studio-drop">
          <input type="file" id="st-file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp">
          <span><b>Upload a product photo</b><br><small>JPG, PNG or WebP, up to 7 MB</small></span>
        </label>
        <p class="studio-note">A clear photo of the real product works best: good light, the whole product in view, nothing covering the label. Every new photo is made from this one.</p>
      </section>
      <section class="studio-card">
        <h2><span class="studio-step">2</span> New picture</h2>
        <div class="studio-which">
          <p><b>Which one?</b> Only the product needs to look good: <b>Gemini photo</b> (it redraws the scene around your product, no words). Needs words, a price or your logo: <b>Canva</b> (real text you can edit in Canva, with your own photo placed as it is). Best of both: make a Gemini photo, check it, pick it in step 1, then make a Canva design with it.</p>
        </div>
        <div class="studio-chips" role="radiogroup" aria-label="Kind of photo">${radio('st-preset', Object.entries(st.presets).map(([id, p]) => [id, p.label]))}</div>
        <p class="studio-hint" id="st-preset-hint"></p>
        <label class="brief-label" for="st-idea">Your idea, in a few words
          <textarea class="brief-input" id="st-idea" rows="2" maxlength="500" placeholder='e.g. "on a cafe table by a sunny window, cosy morning feel"'></textarea>
        </label>
        <div class="studio-row"><button type="button" class="secondary-btn" id="st-idea-go">Write the prompt</button></div>
        <div class="loading-state" id="st-idea-loading" hidden>Writing the prompt${DOTS}</div>
        <label class="brief-label" for="st-scene">Prompt <span id="st-scene-need"></span>
          <textarea class="brief-input" id="st-scene" rows="3" maxlength="400"></textarea>
        </label>
        <p class="studio-hint">Written from your idea. Change anything you like before you make it. Your real product is kept as it is.</p>
        <div class="studio-row">
          <label class="brief-label">Headline (Canva)
            <input type="text" class="brief-input" id="st-headline" maxlength="120" placeholder="A few words on the design">
          </label>
          <label class="brief-label">Short line (Canva, optional)
            <input type="text" class="brief-input" id="st-line" maxlength="300" placeholder="A date, price or what to do">
          </label>
        </div>
        <div class="studio-row">
          <label class="brief-label">Size
            <select id="st-aspect">${Object.entries(st.aspects).map(([v, l]) => `<option value="${escapeHtml(v)}">${escapeHtml(l)}</option>`).join('')}</select>
          </label>
          <label class="brief-label">How many
            <select id="st-count">${[1, 2, 3, 4].map((n) => `<option value="${n}"${n === 2 ? ' selected' : ''}>${n}</option>`).join('')}</select>
          </label>
        </div>
        <fieldset class="studio-canva-modes"${st.canva && st.canva.ready ? '' : ' disabled'}>
          <legend class="brief-label">What should Canva make?</legend>
          ${[
            ['photo-design', 'Design with my photo', 'Your photo from step 1, placed as it is, with the headline and line.'],
            ['words-design', 'Design with words only', 'No product photo: for opening hours, closures, notices.'],
            ['ai', 'AI picture, no product', 'A Canva AI picture from the prompt: backgrounds, festive scenes. Uses Canva AI credits.'],
            ['ai-product', 'AI picture of my product', 'Canva AI redraws your photo from step 1, like Gemini. Check the product closely.'],
          ].map(([v, l, h], n) => `<label class="studio-mode"><input type="radio" name="st-canva-mode" value="${v}"${n === 0 ? ' checked' : ''}><span><b>${escapeHtml(l)}</b><small>${escapeHtml(h)}</small></span></label>`).join('')}
        </fieldset>
        <div class="studio-make-row">
          <button type="button" class="run-btn" id="st-make"></button>
          <button type="button" class="run-btn studio-canva-btn" id="st-canva"${st.canva && st.canva.ready ? '' : ' disabled'}>Make in Canva</button>
        </div>
        ${st.canva && st.canva.ready ? '' : `<p class="studio-hint">Canva is ${st.canva && st.canva.setUp ? 'not switched on for this business' : 'not set up'}: switch it on in <a href="#/apps">Connected apps</a> to make Canva designs here.</p>`}
        <div class="loading-state" id="st-make-loading" hidden>Gemini is making your photos (about 10–30 seconds)${DOTS}</div>
        <div class="loading-state" id="st-canva-loading" hidden>Canva is making it and bringing it back here (usually 1–3 minutes; you can leave this page)${DOTS}</div>
        <p class="studio-note">Gemini redraws the whole picture, so a label, logo or text can come out slightly wrong, and it adds no words. Canva designs keep your photo as it is and are made in your own Canva account: click <b>Edit in Canva</b> on one below to change anything. Everything made here needs your check before it can be posted.</p>
      </section>
      <section class="studio-card">
        <h2><span class="studio-step">3</span> Video</h2>
        <div class="studio-chips" role="radiogroup" aria-label="Camera movement">${radio('st-motion', Object.entries(st.motions))}</div>
        <div class="studio-row">
          <label class="brief-label">Length
            <select id="st-dur">${Object.entries(st.lengths).map(([v, l]) => `<option value="${escapeHtml(v)}">${escapeHtml(l)}</option>`).join('')}</select>
          </label>
          <label class="brief-label">Shape
            <select id="st-vshape">${(vModel.aspects || []).map((a) => `<option value="${escapeHtml(a)}">${escapeHtml(VIDEO_SHAPES[a] || a)}</option>`).join('')}</select>
          </label>
        </div>
        ${vModel.alwaysSound ? '<p class="studio-hint"><b>Sound: on.</b> Every video comes with soft background sound made by the model (no talking or music with words), included in the price.</p>' : vModel.sound ? '<label class="media-confirm studio-sound"><input type="checkbox" id="st-vsound"> With sound (made by the model, included in the price)</label>' : ''}
        <p class="studio-hint">Video model: <b>${escapeHtml(vModel.label || '')}</b>${vModel.rateUsd ? ` · ${escapeHtml(usd(vModel.rateUsd))} a second` : ''}</p>
        <p class="studio-hint" id="st-dur-hint"></p>
        <label class="brief-label" for="st-videa">Your idea, in a few words (optional)
          <textarea class="brief-input" id="st-videa" rows="2" maxlength="500" placeholder='e.g. "steam rising from the cup, morning light moving across the table"'></textarea>
        </label>
        <div class="studio-row"><button type="button" class="secondary-btn" id="st-videa-go">Write the prompt</button></div>
        <div class="loading-state" id="st-videa-loading" hidden>Writing the prompt${DOTS}</div>
        <label class="brief-label" for="st-vnote">Prompt (optional)
          <textarea class="brief-input" id="st-vnote" rows="3" maxlength="300"></textarea>
        </label>
        <p class="studio-hint">Written from your idea. Change anything you like before you check the price. Your real product stays still and unchanged.</p>
        <button type="button" class="run-btn" id="st-video">Check the price</button>
        <div id="st-video-confirm" hidden></div>
        <p class="studio-note">Starts from the photo in step 1 (your own, or an AI photo you've checked). It usually takes a few minutes; you can leave this page. Failed or blocked videos are not charged.</p>
      </section>
    </div>
    <div class="studio-lib-head">
      <h2>${escapeHtml(business)}'s photos and videos</h2>
      <span class="studio-lib-count" id="st-lib-count"></span>
    </div>
    <div class="media-grid" id="st-lib"></div>`;

  const libEl = view.querySelector('#st-lib');
  const selEl = view.querySelector('#st-selected');
  const makeBtn = view.querySelector('#st-make');
  const videoBtn = view.querySelector('#st-video');
  const confirmEl = view.querySelector('#st-video-confirm');
  const sceneEl = view.querySelector('#st-scene');
  const preset = () => (view.querySelector('input[name="st-preset"]:checked') || {}).value;
  const motion = () => (view.querySelector('input[name="st-motion"]:checked') || {}).value;
  // Which draft and post the next photo or video is made for (stored only).
  const madeFor = () => (hand ? { draft: hand.draft || '', postId: hand.taskId || '' } : {});
  const setRadio = (name, value) => {
    const r = value && view.querySelector(`input[name="${name}"][value="${CSS.escape(value)}"]`);
    if (r) r.checked = true;
  };
  const setSelect = (sel, value) => {
    const el = view.querySelector(sel);
    if (el && value && [...el.options].some((o) => o.value === value)) el.value = value;
  };
  if (hand) {
    if (hand.preset) setRadio('st-preset', hand.preset);
    if (hand.scene) { if (!hand.preset) setRadio('st-preset', 'lifestyle'); sceneEl.value = hand.scene; }
    if (hand.count) setSelect('#st-count', String(hand.count));
    setSelect('#st-aspect', hand.aspect);
    setSelect('#st-vshape', hand.aspect);
    setRadio('st-motion', hand.motion);
    if (hand.note) view.querySelector('#st-vnote').value = hand.note;
    if (hand.idea) { view.querySelector('#st-idea').value = hand.idea; view.querySelector('#st-videa').value = hand.idea; }
    if (hand.headline) view.querySelector('#st-headline').value = hand.headline;
    if (hand.line) view.querySelector('#st-line').value = hand.line;
    const clearBtn = view.querySelector('#st-hand-clear');
    if (clearBtn) clearBtn.addEventListener('click', () => { state.studioHandoff = null; router(); });
    const backBtn = view.querySelector('#st-hand-back');
    if (backBtn && opts.onClose) backBtn.addEventListener('click', () => opts.onClose());
  }

  function paint() {
    const sel = pick();
    const choices = items.filter((i) => mediaUsable(i) && i.source !== 'canva' && i.kind !== 'video');
    selEl.innerHTML = sel
      ? `<div class="studio-selected"><img src="${escapeHtml(mediaSrc(sel))}" alt="${escapeHtml(sel.title)}"><div><div class="media-title">${escapeHtml(sel.title)}</div>${mediaBadge(sel)}<p class="studio-hint">Steps 2 and 3 start from this photo.</p>${choices.length > 1 ? `<label class="studio-change"><span>Change photo</span><select id="st-sel-change">${choices.map((c) => `<option value="${escapeHtml(c.id)}"${c.id === sel.id ? ' selected' : ''}>${escapeHtml(c.title)}</option>`).join('')}</select></label>` : ''}</div></div>`
      : '';
    libEl.innerHTML = items.length ? items.map((i) => mediaCardHtml(i, sel && sel.id, Boolean(hand && hand.taskId))).join('') : '<div class="empty-state">Nothing here yet. Upload a product photo to start.</div>';
    view.querySelector('#st-lib-count').textContent = items.length ? `${items.length} item${items.length === 1 ? '' : 's'} · kept on this computer, only for ${business}` : '';
    const changeEl = selEl.querySelector('#st-sel-change');
    if (changeEl) changeEl.addEventListener('change', () => { state.studioSel[state.activeClient] = changeEl.value; resetVideo(); paint(); });
    makeBtn.disabled = !sel || !st.gemini.ready;
    videoBtn.disabled = !sel || !st.higgsfield.ready;
  }
  function paintPreset() {
    const p = st.presets[preset()];
    view.querySelector('#st-preset-hint').textContent = p.hint;
    view.querySelector('#st-scene-need').textContent = p.needsScene ? '(needed)' : '(optional)';
    sceneEl.placeholder = STUDIO_PLACEHOLDERS[preset()] || '';
    const n = Number(view.querySelector('#st-count').value);
    makeBtn.textContent = `Make ${n} photo${n === 1 ? '' : 's'} with Gemini (about ${usd(n * st.gemini.priceUsd)})`;
  }
  async function reload() {
    items = (await fetchJson(`/media?${mediaQ()}`)).items;
    paint();
    watch();
  }
  // While a video is being made, look again every 8 seconds on this page.
  function watch() {
    clearTimeout(state.studioTimer);
    if (!items.some(mediaMaking)) return;
    const client = state.activeClient;
    state.studioTimer = setTimeout(() => {
      if (currentRoute() === '/studio' && state.activeClient === client && document.body.contains(libEl)) reload().catch(() => watch());
    }, 8000);
  }
  const resetVideo = () => { confirmEl.hidden = true; videoBtn.hidden = false; };

  view.querySelectorAll('input[name="st-preset"]').forEach((r) => r.addEventListener('change', paintPreset));
  view.querySelector('#st-count').addEventListener('change', paintPreset);
  view.querySelectorAll('input[name="st-motion"], #st-dur, #st-vnote').forEach((el) => el.addEventListener('change', resetVideo));

  // Your idea → Write the prompt: Claude writes the scene (photo) or the
  // movement (video) into the Prompt box, which the owner can still edit.
  const wirePromptWriter = (kind, ideaSel, goSel, loadingSel, targetEl) => {
    const go = view.querySelector(goSel);
    go.addEventListener('click', async () => {
      const idea = view.querySelector(ideaSel).value.trim();
      if (!idea) { showToast('Describe your idea first, in a few words.', 'error'); view.querySelector(ideaSel).focus(); return; }
      const loading = view.querySelector(loadingSel);
      go.disabled = true;
      loading.hidden = false;
      try {
        const out = await postDashboard('/media/prompt', { clientName: state.activeClient, kind, idea, preset: preset(), motion: motion(), sourceId: (pick() || {}).id });
        targetEl.value = out.prompt;
        if (kind === 'photo') {
          if (out.headline !== undefined) view.querySelector('#st-headline').value = out.headline;
          if (out.line !== undefined) view.querySelector('#st-line').value = out.line;
        }
        targetEl.dispatchEvent(new Event('change'));
        targetEl.focus();
        showToast('Prompt written. Check it, change anything you like, then make it.', 'success');
      } catch (err) { showToast(err.message, 'error'); }
      finally { go.disabled = false; loading.hidden = true; }
    });
  };
  wirePromptWriter('photo', '#st-idea', '#st-idea-go', '#st-idea-loading', sceneEl);
  wirePromptWriter('video', '#st-videa', '#st-videa-go', '#st-videa-loading', view.querySelector('#st-vnote'));

  // Make in Canva: runs on the server in the background (1–3 minutes). The
  // page asks every 6 seconds until the job is gone (done) or failed.
  const canvaBtn = view.querySelector('#st-canva');
  const canvaLoading = view.querySelector('#st-canva-loading');
  const canvaJobsUrl = () => `/media/canva/jobs?${mediaQ()}${hand && hand.taskId ? `&post=${encodeURIComponent(hand.taskId)}` : ''}`;
  const watchCanva = () => {
    clearTimeout(state.studioCanvaTimer);
    const client = state.activeClient;
    state.studioCanvaTimer = setTimeout(async () => {
      if (currentRoute() !== '/studio' || state.activeClient !== client || !document.body.contains(canvaBtn)) return;
      try {
        const { jobs } = await fetchJson(canvaJobsUrl());
        const job = jobs[0];
        if (job && job.state === 'making') { watchCanva(); return; }
        canvaLoading.hidden = true;
        canvaBtn.disabled = false;
        if (job && job.state === 'failed') { showToast(job.error || 'Canva could not make it.', 'error'); return; }
        await reload();
        showToast('Made in Canva: it is below. Check it, or click Edit in Canva to change it.', 'success');
      } catch (err) { watchCanva(); }
    }, 6000);
  };
  canvaBtn.addEventListener('click', async () => {
    const mode = (view.querySelector('input[name="st-canva-mode"]:checked') || {}).value;
    if ((mode === 'photo-design' || mode === 'ai-product') && !pick()) { showToast('Pick or upload your product photo in step 1 first.', 'error'); return; }
    canvaBtn.disabled = true;
    try {
      await postDashboard('/media/canva', {
        clientName: state.activeClient, mode, prompt: sceneEl.value,
        headline: view.querySelector('#st-headline').value, line: view.querySelector('#st-line').value,
        aspect: view.querySelector('#st-aspect').value, sourceId: (pick() || {}).id, ...madeFor(),
      });
      canvaLoading.hidden = false;
      watchCanva();
    } catch (err) { canvaBtn.disabled = false; showToast(err.message, 'error'); }
  });
  // Came back while Canva is still making one: keep watching.
  if (st.canva && st.canva.ready) {
    fetchJson(canvaJobsUrl()).then(({ jobs }) => {
      if (jobs[0] && jobs[0].state === 'making') { canvaBtn.disabled = true; canvaLoading.hidden = false; watchCanva(); }
    }).catch(() => {});
  }

  view.querySelector('#st-file').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 7 * 1024 * 1024) { showToast('That photo is over 7 MB. Send a smaller copy.', 'error'); return; }
    try {
      const out = await postDashboard('/media/upload', { clientName: state.activeClient, name: file.name.replace(/\.[^.]+$/, ''), base64: await readFileBase64(file) });
      state.studioSel[state.activeClient] = out.item.id;
      await reload();
      showToast('Photo added. Now pick the kind of photo you want.', 'success');
    } catch (err) { showToast(err.message, 'error'); }
  });

  makeBtn.addEventListener('click', async () => {
    const sel = pick();
    if (!sel) return;
    const loading = view.querySelector('#st-make-loading');
    makeBtn.disabled = true;
    loading.hidden = false;
    try {
      const out = await postDashboard('/media/images', {
        clientName: state.activeClient, sourceId: sel.id, preset: preset(), scene: sceneEl.value,
        aspect: view.querySelector('#st-aspect').value, count: Number(view.querySelector('#st-count').value),
        ...madeFor(),
      });
      await reload();
      if (out.items.length) showToast(`${out.items.length} new photo${out.items.length === 1 ? '' : 's'} below. Compare and check each one before using it.`, 'success');
      if (out.errors && out.errors.length) showToast(out.errors[0], 'error');
    } catch (err) { showToast(err.message, 'error'); }
    finally { loading.hidden = true; paint(); }
  });

  const videoBody = () => ({ clientName: state.activeClient, sourceId: (pick() || {}).id, motion: motion(), duration: Number(view.querySelector('#st-dur').value), model: vModel.id, aspect: (view.querySelector('#st-vshape') || {}).value, sound: Boolean((view.querySelector('#st-vsound') || {}).checked), note: view.querySelector('#st-vnote').value, ...madeFor() });
  // Longer than the model's longest clip: say it is made in parts.
  const durHint = () => {
    const secs = Number(view.querySelector('#st-dur').value);
    const m = vModel;
    view.querySelector('#st-dur-hint').textContent = m.maxSecs && secs > m.maxSecs
      ? `${m.label} makes up to ${m.maxSecs} seconds at a time, so this is made as ${Math.ceil(secs / m.maxSecs)} parts of ${m.maxSecs} seconds. Each part starts from the last frame of the one before, then they are joined into one video.`
      : '';
  };
  view.querySelectorAll('#st-dur, #st-vshape, #st-vsound').forEach((el) => el.addEventListener('change', () => { durHint(); resetVideo(); }));
  durHint();
  videoBtn.addEventListener('click', async () => {
    videoBtn.disabled = true;
    try {
      const est = await postDashboard('/media/video/estimate', videoBody());
      const len = st.lengths[est.seconds] || `${est.seconds} seconds`;
      const parts = est.parts > 1 ? ` It is made as ${est.parts} parts of ${est.partSeconds} seconds, so it takes longer (roughly a few minutes per part).` : '';
      const price = est.usd === null
        ? (est.note ? `Higgsfield's price: ${escapeHtml(est.note)}` : "Higgsfield didn't give a price for this one. Check it in the Higgsfield console first if you're unsure.")
        : `This ${escapeHtml(len)} video with ${escapeHtml(est.modelLabel)} costs about <b>${escapeHtml(usd(est.usd))}</b> from your Higgsfield balance${est.rate ? ` (${escapeHtml(usd(est.rate))} a second${est.listed ? ', Higgsfield\'s listed price' : ''})` : ''}.`;
      confirmEl.innerHTML = `
        <p class="studio-price">${price}${escapeHtml(parts)}</p>
        <div class="studio-row"><button type="button" class="run-btn" id="st-video-go">Make the video</button><button type="button" class="secondary-btn" id="st-video-back">Not now</button></div>`;
      confirmEl.hidden = false;
      videoBtn.hidden = true;
      confirmEl.querySelector('#st-video-back').addEventListener('click', resetVideo);
      confirmEl.querySelector('#st-video-go').addEventListener('click', async (ev) => {
        ev.target.disabled = true;
        try {
          await postDashboard('/media/video', videoBody());
          resetVideo();
          await reload();
          showToast('Video started. It will appear below when it is ready.', 'success');
        } catch (err) { showToast(err.message, 'error'); ev.target.disabled = false; }
      });
    } catch (err) { showToast(err.message, 'error'); }
    finally { videoBtn.disabled = !pick() || !st.higgsfield.ready; }
  });

  libEl.addEventListener('click', async (e) => {
    const t = e.target.closest('[data-m-check], [data-m-cancel], [data-m-del], [data-m-post], [data-m-refresh]');
    if (!t) return;
    const item = items.find((i) => i.id === (t.dataset.mCheck || t.dataset.mCancel || t.dataset.mDel || t.dataset.mPost || t.dataset.mRefresh));
    if (!item) return;
    try {
      if (t.dataset.mRefresh) {
        t.disabled = true;
        t.textContent = 'Getting it from Canva…';
        try {
          await postDashboard(`/media/${item.id}/canva-refresh`, { clientName: state.activeClient });
          await reload();
          showToast('The latest version is below. Check it again before using it.', 'success');
        } finally { t.disabled = false; t.textContent = 'Get the latest from Canva'; }
        return;
      }
      if (t.dataset.mPost) {
        await planFetch(`/plan/tasks/${encodeURIComponent(hand.taskId)}`, 'PATCH', { clientName: state.activeClient, media: item.id });
        showToast(item.check === 'pending' ? 'Added to the post. Compare and check it before it can be posted.' : 'Added to the post.', 'success');
        if (opts.onClose) { opts.onClose(); return; }
      } else if (t.dataset.mCheck) {
        openMediaCompare(item, items, reload);
      } else if (t.dataset.mCancel) {
        await postDashboard(`/media/${item.id}/cancel`, { clientName: state.activeClient });
        await reload();
        showToast('Canceled. You were not charged.', 'success');
      } else if (t.dataset.mDel) {
        if (!confirm(`Delete "${item.title}" from ${business}'s photos and videos?`)) return;
        await postDashboard(`/media/${item.id}/delete`, { clientName: state.activeClient });
        await reload();
      }
    } catch (err) { showToast(err.message, 'error'); }
  });

  paintPreset();
  paint();
  watch();
}

// Side by side with the owner's real photo; the owner ticks that the
// product matches before the AI photo or video can be used.
function openMediaCompare(item, items, onDone) {
  const real = items.find((i) => i.id === item.rootId) || items.find((i) => i.id === item.parentId);
  const old = document.getElementById('media-modal');
  if (old) old.remove();
  const wrap = document.createElement('div');
  wrap.className = 'sched-modal';
  wrap.id = 'media-modal';
  const show = (i) => (i.kind === 'video'
    ? `<video src="${escapeHtml(mediaSrc(i))}" controls autoplay muted loop playsinline></video>`
    : `<img src="${escapeHtml(mediaSrc(i))}" alt="${escapeHtml(i.title)}">`);
  // A Canva poster has no product photo to compare with: check its words.
  wrap.innerHTML = item.source === 'canva' && item.canvaKind !== 'ai-product' ? `
    <div class="sched-backdrop"></div>
    <div class="sched-box media-compare-box" role="dialog" aria-modal="true" aria-labelledby="mc-title">
      <div class="sched-head">
        <h3 id="mc-title">Is everything on it right?</h3>
        <button type="button" class="ref-modal-close" id="mc-close" aria-label="Close">&times;</button>
      </div>
      <div class="media-compare media-compare-one">
        <figure>${show(item)}<figcaption>Canva: ${escapeHtml(item.title)}</figcaption></figure>
      </div>
      <p class="studio-note">Read every word, price and date. Canva's AI may have added a picture: make sure it doesn't show a product you don't sell or look like your product when it isn't. To change anything, click Edit in Canva, then Get the latest from Canva.</p>
      <label class="media-confirm"><input type="checkbox" id="mc-ok"${item.check === 'ok' ? ' checked' : ''}> The words, prices and pictures are right</label>
      <div class="studio-row"><button type="button" class="run-btn" id="mc-save">Save</button></div>
    </div>` : `
    <div class="sched-backdrop"></div>
    <div class="sched-box media-compare-box" role="dialog" aria-modal="true" aria-labelledby="mc-title">
      <div class="sched-head">
        <h3 id="mc-title">Does the product still look like yours?</h3>
        <button type="button" class="ref-modal-close" id="mc-close" aria-label="Close">&times;</button>
      </div>
      <div class="media-compare">
        <figure>${real ? show(real) : '<div class="media-empty">Your original photo was deleted.</div>'}<figcaption>Your real photo</figcaption></figure>
        <figure>${show(item)}<figcaption>${item.kind === 'video' ? 'AI video' : 'AI photo'}: ${escapeHtml(item.title)}</figcaption></figure>
      </div>
      <p class="studio-note">Look closely at the shape, colours, label, logo and any printed words. Customers must get exactly what the picture shows. If anything changed, delete it and make another.</p>
      <label class="media-confirm"><input type="checkbox" id="mc-ok"${item.check === 'ok' ? ' checked' : ''}> The product looks the same as my real one</label>
      <div class="studio-row"><button type="button" class="run-btn" id="mc-save">Save</button></div>
    </div>`;
  layerHost().appendChild(wrap);
  let release = () => {};
  const close = () => { wrap.remove(); release(); };
  release = trapDialog(wrap.querySelector('.sched-box'), { onEscape: close, initialFocus: '#mc-close' });
  wrap.querySelector('#mc-close').addEventListener('click', close);
  wrap.querySelector('.sched-backdrop').addEventListener('click', close);
  wrap.querySelector('#mc-save').addEventListener('click', async () => {
    const ok = wrap.querySelector('#mc-ok').checked;
    try {
      await postDashboard(`/media/${item.id}/check`, { clientName: state.activeClient, ok });
      close();
      await onDone();
      showToast(ok ? 'Checked. You can now use it in a post or as the start of a video.' : 'Saved as not checked.', 'success');
    } catch (err) { showToast(err.message, 'error'); }
  });
}

// Photos and videos the Schedule form may use: the owner's own photos and
// AI ones the owner has checked.
async function postableMedia() {
  try {
    const { items } = await fetchJson(`/media?${mediaQ()}`);
    return items.filter((i) => i.file && (i.check === 'real' || i.check === 'ok') && ['jpg', 'jpeg', 'png', 'mp4'].includes(i.ext));
  } catch (err) { return []; }
}

async function mediaAsUpload(item) {
  const res = await fetch(mediaSrc(item));
  if (!res.ok) throw new Error('Could not open that photo or video.');
  const blob = await res.blob();
  const ext = item.kind === 'video' ? 'mp4' : ({ 'image/png': 'png', 'image/webp': 'webp' }[blob.type] || 'jpg');
  return { name: `${item.kind}-${item.id}.${ext}`, base64: await readFileBase64(blob) };
}
