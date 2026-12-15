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

// '' means the root profile (AP Hair: root CLAUDE.md/BRAND.md); anything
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
// one that is already set up, instead of landing on the root profile.
function readBusinessChosen() {
  try { return localStorage.getItem('businessChosen') === '1'; } catch (e) { return false; }
}


async function loadClients() {
  state.clients = await fetchJson('/clients');
  return state.clients;
}

// The business being worked on is the signed-in profile: the row at the
// bottom of the menu (shell.js) shows it and switches it.
async function renderBusinessSelect() {
  let clients = [];
  try { clients = await loadClients(); } catch (e) { clients = []; }
  if (state.activeClient && !clients.some((c) => c.name === state.activeClient)) {
    state.activeClient = '';
    state.businessChosen = false;
    try { localStorage.removeItem('activeClient'); localStorage.removeItem('businessChosen'); } catch (e) { /* storage blocked */ }
  }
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
  refreshMenuCounts();
}

/* ---------- Global search (opened from the menu or Ctrl K) ---------- */

// Search suggestions: skills whose name (or, after those, description)
// matches what's typed. Picking one opens that skill.
async function renderSearchResults() {
  const resultsEl = document.getElementById('search-results');
  const input = document.getElementById('global-search');
  const term = (input.value || '').trim().toLowerCase();
  // Clicked but nothing typed yet: open with quick actions and the pages.
  if (!term) {
    const quick = [
      { action: 'new-post', name: 'New post', kind: 'Action', desc: 'Pick the apps and what to post' },
      ...SEARCH_PAGES.map(([href, name, desc]) => ({ href, name, kind: 'Page', desc })),
    ];
    state.searchIndex = 0;
    resultsEl.innerHTML = `<div class="sr-group">Jump to</div>${quick.map((x, i) => `
      <div class="search-result" role="option" ${x.action ? `data-action="${x.action}"` : `data-href="${escapeHtml(x.href)}"`} aria-selected="${i === 0}">
        <div class="sr-name"><span class="sr-tag sr-tag-${x.kind.toLowerCase()}">${escapeHtml(x.kind)}</span> ${escapeHtml(x.name)}</div>
      </div>`).join('')}`;
    resultsEl.hidden = false;
    input.setAttribute('aria-expanded', 'true');
    return;
  }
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
          ${x.desc && ['Post', 'Shop item'].includes(x.kind) ? `<div class="sr-desc">${escapeHtml(x.desc)}</div>` : ''}
        </div>`),
    ...scored.map(({ s }, i) => {
      return `
        <div class="search-result" role="option" data-skill="${escapeHtml(s.skillName)}" aria-selected="${i + extra.length === 0}">
          <div class="sr-name"><span class="sr-tag sr-tag-tool">Tool</span> ${escapeHtml(toLabel(s.skillName))}</div>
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
  ['#/calendar', 'Calendar', 'Every post on its day: planned, scheduled and posted'],
  ['#/studio', 'Photos & videos', 'Product photos, AI photos and videos'],
  ['#/results', 'Ads', 'Facebook and Instagram ads'],
  ['#/profile', 'Brand profile', 'How your business sounds, facts, contacts and standard answers'],
  ['#/shop', 'Shop', 'Your products and prices, from files and screenshots'],
  ['#/sales', 'Sales', 'Units and sales per item from Shopee, Lazada and your website'],
  ['#/settings', 'Settings', 'Language, speech, pause sending'],
  ['#/history', 'All drafts', 'Everything written so far'],
];

function pickSearchResult(item) {
  const input = document.getElementById('global-search');
  input.value = '';
  state.globalSearch = '';
  closeSearch();
  if (item.dataset.action === 'new-post') openNewPost();
  else if (item.dataset.href) location.hash = item.dataset.href;
  else openSkillPanel(item.dataset.skill);
}

// The business the root profile ('') belongs to.
const ROOT_LABEL = 'AP Hair';

function clientLabel(clientName) {
  if (!clientName) return ROOT_LABEL;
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

// Escapes quotes too: the result often goes inside an attribute (value="",
// data-tips=""), where a bare " cut the chart tooltips off (12 Dec 2026).
const HTML_ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
function escapeHtml(str) {
  return (str == null ? '' : String(str)).replace(/[&<>"']/g, (c) => HTML_ESC[c]);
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

// View as (admins): pages are drawn for another role; the server still
// checks every change against the real one. Lasts until the page reloads.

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

// Back button on a page reached by a link on another page: it goes back to
// where the owner came from. Pages opened from the menu, and pages the
// breadcrumbs already link to, need none.
const PAGE_NAMES = {
  '/': 'Home', '/posts': 'Posts', '/insights': 'Insights', '/profile': 'Brand profile', '/more': 'More',
  '/create': 'All tools', '/studio': 'Photos & videos', '/results': 'Ads', '/how': 'Help',
  '/history': 'All drafts', '/calendar': 'Calendar', '/ideas': 'Ideas', '/activity': 'Activity', '/settings': 'Settings', '/library': 'Brand profile', '/inbox': 'Messages', '/customers': 'Customers', '/shop': 'Shop', '/sales': 'Sales',
  '/onboard': 'Set up my business', '/welcome': 'Welcome',
};
function addBackButton(view, route, prev, viaNav) {
  if (route === '/welcome') return;
  // The breadcrumbs (shell.js) already link to every page above this one.
  const trail = crumbsOf(route);
  let target = '';
  // The page has its own Back (Results, Set up my business), or it was
  // opened from the menu: no Back button.
  if (!view.querySelector('.back-btn, .own-back') && !viaNav) {
    target = prev && prev !== route && prev !== '/welcome' && PAGE_NAMES[prev] ? prev : '';
    // Just created a business (or arrived from Welcome): Home is the start,
    // going back to the finished setup form makes no sense.
    if (route === '/' && target === '/onboard') target = '';
    if (!target && route === '/onboard' && !trail.length) target = '/welcome';
    if (trail.some((c) => c.href === `#${target}`)) target = '';
  }
  if (!target) return;
  document.getElementById('crumbbar').hidden = false;
  document.getElementById('crumbbar').insertAdjacentHTML('beforeend', `<button type="button" class="page-back" id="page-back">${icon('chevron-left', 16)}<span>Back to ${escapeHtml(PAGE_NAMES[target])}</span></button>`);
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

// Each page draws into a fresh view element: a slower earlier page that
// finishes late writes into its own detached copy, never over this one.
let routeSeq = 0;
async function router() {
  const seq = ++routeSeq;
  const route = currentRoute();
  const viaNav = Boolean(state.viaNav);
  state.viaNav = false;
  const prev = stepTrail(route, viaNav);
  // No business picked yet in this browser: Welcome first.
  if (!state.businessChosen && route !== '/welcome' && route !== '/onboard') {
    location.hash = '#/welcome';
    return;
  }
  const oldBack = document.getElementById('page-back');
  if (oldBack) oldBack.remove();
  renderSidebar(route); // at once, so the menu answers the click
  const old = document.getElementById('view');
  const view = old.cloneNode(false);
  old.replaceWith(view);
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
    } else if (['/more', '/how', '/create'].includes(route)) {
      // Help, More and All tools were removed (15 Dec 2026): each page has its own ? guide.
      location.hash = '#/';
      return;
    } else if (route === '/results') {
      await renderResults(view);
    } else if (route === '/insights') {
      await renderInsights(view);
    } else if (route === '/studio') {
      await renderStudio(view);
    } else if (route === '/calendar') {
      await renderCalendar(view);
    } else if (route === '/ideas') {
      await renderIdeas(view);
    } else if (route === '/history') {
      await renderHistory(view);
    } else if (route === '/settings') {
      await renderSettingsPage(view);
    } else if (route === '/onboard') {
      renderOnboard(view);
    } else if (route === '/approvals') {
      // The old Outbox address, e.g. a bookmark.
      location.hash = '#/activity';
      return;
    } else if (route === '/activity') {
      await renderActivity(view);
    } else if (route === '/shop') {
      await renderShop(view);
    } else if (route === '/sales') {
      await renderShopSales(view);
    } else if (route === '/profile' || route === '/library') {
      await renderProfile(view);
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
  // A page that sent the owner elsewhere (e.g. Home → Welcome), or a newer
  // page already started, stops here.
  if (seq !== routeSeq || currentRoute() !== route) return;
  addBackButton(view, route, prev, viaNav);
  renderSidebar(route);
  hydrateIcons(view);
  // Replays the page entrance on every route change.
  view.classList.remove('ios-enter');
  void view.offsetWidth;
  view.classList.add('ios-enter');
}

window.addEventListener('hashchange', router);
document.addEventListener('DOMContentLoaded', () => {
  // A page opened from the menu (or the logo) needs no Back button.
  document.querySelectorAll('.sidebar').forEach((bar) => bar.addEventListener('click', (e) => {
    if (!e.target.closest('a[href^="#/"]')) return;
    state.viaNav = true;
    // Clicking the page already open changes nothing: forget it again.
    setTimeout(() => { state.viaNav = false; }, 800);
  }));
  router();
  renderBusinessSelect();
  refreshMenuCounts();
  // New emails come in by themselves: Gmail is checked every 15 minutes
  // while the dashboard is open, for the business picked (only if Gmail is
  // switched on for it; the server asks Gmail at most once a minute).
  setInterval(async () => {
    if (!state.businessChosen || document.hidden) return;
    try {
      const out = await postDashboard('/inbox/check-gmail', { clientName: state.activeClient });
      if (out.added) {
        showToast(`${out.added} new email${out.added === 1 ? '' : 's'} in Messages.`, 'success');
        refreshMenuCounts();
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
    renderSearchResults();
  });
  globalSearch.addEventListener('focus', renderSearchResults);
  // Clicking it again after the list was closed (Escape) opens it again.
  globalSearch.addEventListener('click', () => { if (resultsEl.hidden) renderSearchResults(); });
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

// Bars and donuts only, no line charts (charts.js, after Living Charts).
function rankedBars(entries, max) {
  const top = entries.slice(0, max).filter(([, v]) => v > 0);
  return top.length ? CHARTS.rankBars(top.map(([label, value]) => ({ label, value }))) : '<div class="empty-state">No runs yet.</div>';
}
const USAGE_COLORS = ['var(--ink)', '#b08d57', '#c9b99a', '#8a8a8a'];
function usageDonut(entries, sub) {
  const parts = entries.map(([label, value], i) => ({ label, value, color: USAGE_COLORS[i % USAGE_COLORS.length] }));
  const total = parts.reduce((n, p) => n + p.value, 0);
  return total ? CHARTS.donut(parts, { center: String(total), sub }) : '<div class="empty-state">No runs yet.</div>';
}
function dayLabels(days) {
  const out = [];
  for (let i = days - 1; i >= 0; i--) out.push(new Date(Date.now() - i * 864e5).toLocaleDateString('en-MY', { day: 'numeric', month: 'short' }));
  return out;
}

const DASHBOARD_RANGES = [7, 14, 30, 90];

const DASHBOARD_DEFS = [
  {
    key: 'pipeline', icon: 'shield', title: 'Publishing Pipeline', subtitle: 'Drafts you chose to use, and what Marketing OS sent or posted',
    compute(h, skillMap, days) {
      const count = (stage) => h.filter((x) => x.stage === stage).length;
      // "Marked ready" counts every draft the owner finished, including ones
      // later sent; "Sent" counts only sends and posts the owner approved.
      const markedReady = h.filter((x) => x.status === 'ready').length;
      return {
        stats: [['Used', markedReady], ['Sent or posted', count('sent')], ['Still drafts', count('draft')], ['Waiting for your OK', count('waiting')]],
        body: `<div class="ac-title">Runs, last ${days} days</div><div class="ac-chart">${CHARTS.barChart(dayBuckets(h, days), dayLabels(days), { height: 160 })}</div>
          <div class="ac-title" style="margin-top:14px">Where the drafts are</div>${usageDonut([['Used', markedReady], ['Sent or posted', count('sent')], ['Still drafts', count('draft')], ['Waiting for an OK', count('waiting')]], 'drafts')}
          <p class="ac-note">Total drafted: ${h.length}. Posts you copy and post yourself count as ready, not sent: Marketing OS only counts what it sent or posted.</p>`,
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
        body: `<div class="ac-title">Runs by tier</div>${usageDonut(tierBars, 'runs')}<div class="ac-title" style="margin-top:14px">Runs by pipeline stage</div>${rankedBars(stageBars, 4)}`,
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

  // Home is This week (12 Dec 2026): Needs you, then this week's posts with
  // the step each is on, then posts that are out and still need their
  // numbers. Every kind of post starts from the one New post button.
  view.innerHTML = `
    <div class="home-head">
      <div>
        <h1 class="home-title">${escapeHtml(business)}</h1>
      </div>
      <div class="posts-acts">
        <button type="button" class="run-btn home-create" data-new-post>${licon('plus', 18)} New post</button>
      </div>
    </div>
    <section class="needs-you" id="home-needs" aria-labelledby="needs-you-title" aria-busy="true"></section>
    <section class="home-week" id="home-week" aria-busy="true"></section>
  `;
  // ?start=<card>&what=<text>: opened from Insights' What to do next. The
  // picker opens with its first answer filled in; the owner edits and sends.
  const params = new URLSearchParams(location.hash.split('?')[1] || '');
  if (params.get('start')) {
    const ok = postStartsFor(bizType.type).some((s) => s.id === params.get('start') && !s.link);
    history.replaceState(null, '', '#/');
    openNewPost({ start: ok ? params.get('start') : (company ? 'company-news' : 'news'), what: params.get('what') || '' });
  }
  renderHomeNeeds(document.getElementById('home-needs'));
  renderHomeThisWeek(document.getElementById('home-week'));
}

// This week on Home: each post is a short row that opens it on Posts. The
// rows reuse the Posts list (post row, step dots), which follows the
// Component Library's App Shell list and Stepper.
async function renderHomeThisWeek(el) {
  const client = state.activeClient;
  let data;
  try { data = await fetchJson(`/plan?client=${encodeURIComponent(client)}`); } catch (err) { el.hidden = true; return; }
  const sched = await loadScheduleStatus().catch(() => null);
  if (client !== state.activeClient || !document.body.contains(el)) return;
  el.removeAttribute('aria-busy');
  const tasks = (data.plan && data.plan.tasks) || [];
  const row = (t, words, tone) => `
    <li class="post-card">
      <a class="post-row" href="#/posts?open=${encodeURIComponent(t.id)}">
        <span class="post-apps">${postApps(t.platform).slice(0, 2).map((a) => brandIcon(a, 26)).join('')}</span>
        <span class="post-name"><b>${escapeHtml(t.topic)}</b>${t.platform ? `<small>${escapeHtml(t.platform)}</small>` : ''}</span>
        ${postDotsHtml(t, sched)}
        <span class="post-state is-${tone}">${escapeHtml(words)}</span>
        ${licon('chevron-right', 18, 'post-chev')}
      </a>
    </li>`;
  // Still to do first (a failed one at the top), then scheduled.
  const order = { bad: 0, todo: 1, busy: 2, ready: 3, set: 4 };
  const open = tasks.map((t) => [t, ...postStatus(t)]).filter(([t]) => !['results', 'done'].includes(postRung(t)))
    .sort((a, b) => (order[a[2]] ?? 5) - (order[b[2]] ?? 5));
  // Out, with no numbers yet: how did it do?
  const noNumbers = tasks.filter((t) => postRung(t) === 'results');
  const week = `<span>${data.upcoming ? 'Next week' : 'This week'}</span>${data.label ? `: ${escapeHtml(data.label)}` : ''}`;
  el.innerHTML = `
    <h2 class="home-week-title">${week}</h2>
    ${open.length ? `<ul class="week-tasks">${open.map(([t, w, tone]) => row(t, w, tone)).join('')}</ul>`
      : `<p class="ny-clear">${tasks.length ? 'Every post this week is out.' : 'No posts planned yet.'}</p>`}
    <div class="studio-row home-week-acts">
      ${tasks.length ? '<a class="secondary-btn" href="#/posts">All posts</a>' : '<a class="run-btn" href="#/posts?plan=1">Plan my week</a>'}
    </div>
    ${noNumbers.length ? `
      <h2 class="home-week-title">How did it do?</h2>
      ${quickResultsHtml()}
      <ul class="week-tasks">${noNumbers.map((t) => (t.post.results && t.post.results.auto ? row(t, 'Comes by itself', 'busy') : row(t, 'Add the numbers', 'todo'))).join('')}</ul>` : ''}`;
  const qr = el.querySelector('.qr');
  if (qr) bindQuickResults(qr, tasks.filter((t) => ['results', 'done'].includes(postRung(t))), () => renderHomeThisWeek(el));
}

/* ---------- Quick results: one line of numbers (public/quick-results.js) ----------
 * "serum post 1.2k views 40 likes" is read by fixed rules, shown back as
 * what was read and which post, and saved only on Save. A number with no
 * word beside it, or a line that fits no post, is not saved.
 */
const QR_LABEL = { views: 'views', likes: 'likes', comments: 'comments', replies: 'replies', orders: 'orders' };
function quickResultsHtml() {
  return `<div class="qr">
    <form class="qr-form">
      <input type="text" class="qr-input" aria-label="Type a post's numbers" placeholder="e.g. serum post 1.2k views 40 likes" autocomplete="off" maxlength="200">
      <button type="submit" class="secondary-btn">Read it</button>
    </form>
    <div class="qr-check" aria-live="polite" hidden></div>
  </div>`;
}
function bindQuickResults(box, outPosts, done) {
  const input = box.querySelector('.qr-input');
  const check = box.querySelector('.qr-check');
  const close = () => { check.hidden = true; check.innerHTML = ''; };
  const nameOf = (t) => `${t.topic}${t.platform ? ` (${t.platform})` : ''}`;
  box.querySelector('.qr-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const text = input.value.trim();
    if (!text) { input.focus(); return; }
    const r = window.QUICK_RESULTS.parseQuickResults(text, outPosts.map((t) => ({ id: t.id, topic: t.topic, platform: t.platform })));
    const read = Object.entries(r.numbers).map(([k, v]) => `<b>${v.toLocaleString('en-MY')}</b> ${QR_LABEL[k]}`).join(' · ');
    if (!read) { check.hidden = false; check.innerHTML = `<p class="qr-problem">${escapeHtml(r.problem)}</p>`; return; }
    const choices = r.matches.length ? r.matches : outPosts;
    const pick = choices.length === 1
      ? `<p class="qr-post">${licon('check', 16)} ${escapeHtml(nameOf(outPosts.find((t) => t.id === choices[0].id)))}</p><input type="hidden" class="qr-pick" value="${escapeHtml(choices[0].id)}">`
      : `<label class="qr-post"><span>${r.matches.length ? 'Which one?' : escapeHtml(r.problem)}</span>
          <select class="qr-pick"><option value="">Pick the post</option>${choices.map((c) => `<option value="${escapeHtml(c.id)}">${escapeHtml(nameOf(outPosts.find((t) => t.id === c.id)))}</option>`).join('')}</select></label>`;
    check.hidden = false;
    check.innerHTML = `<p class="qr-read">${read}</p>${pick}
      <div class="qr-acts"><button type="button" class="ghost-btn" data-qr="cancel">Cancel</button><button type="button" class="run-btn" data-qr="save">Save</button></div>`;
    check.querySelector('[data-qr="cancel"]').addEventListener('click', () => { close(); input.focus(); });
    check.querySelector('[data-qr="save"]').addEventListener('click', async (ev) => {
      const id = check.querySelector('.qr-pick').value;
      if (!id) { fieldError(check.querySelector('.qr-pick'), 'Pick the post first.'); return; }
      const t = outPosts.find((x) => x.id === id);
      // Numbers typed before stay unless this line gives a new one.
      const kept = {};
      ['views', 'likes', 'comments', 'replies', 'orders', 'link'].forEach((k) => { if (t.results && t.results[k] !== undefined && t.results[k] !== null) kept[k] = t.results[k]; });
      const btn = ev.currentTarget;
      btn.disabled = true;
      try {
        await postDashboard(`/plan/tasks/${encodeURIComponent(id)}/results`, { clientName: state.activeClient, results: { ...kept, ...r.numbers } });
        showToast(`Saved the numbers for ${t.topic}.`, 'success');
        input.value = '';
        done();
      } catch (err) {
        showToast(err.message || 'Could not save the numbers.', 'error');
        btn.disabled = false;
      }
    });
  });
}

/* ---------- Needs you (needs.js) ---------- */

// The things only the owner can do, most urgent first, each with the one
// button that does it: approve on the post, check an AI photo right here,
// finish a Canva design, renew a Meta token.
const NEEDS_ICON = { inbox: 'message', outbox: 'send', failed: 'shield', paused: 'bolt', check: 'image', canva: 'layers', token: 'shield', post: 'send', week: 'layers' };

async function renderHomeNeeds(el) {
  const client = state.activeClient;
  let data;
  try { data = await fetchJson(`/needs?${mediaQ()}`); } catch (err) { el.hidden = true; return; }
  if (client !== state.activeClient || !document.body.contains(el)) return;
  el.removeAttribute('aria-busy');
  // This week's posts have their own list under Needs you on Home.
  const weekLines = data.items.filter((n) => n.kind === 'week').length;
  data = { ...data, items: data.items.filter((n) => n.kind !== 'week'), total: data.total - weekLines };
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
          </div>
          ${n.go.type === 'link' ? `<a class="secondary-btn ny-go" href="${escapeHtml(n.go.href)}">${escapeHtml(n.go.label)}</a>` : ''}
          ${n.go.type === 'open' ? `<a class="secondary-btn ny-go" href="${escapeHtml(n.go.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(n.go.label)}</a>` : ''}
          ${n.go.type === 'check' ? `<button type="button" class="run-btn ny-go" data-ny="${i}">${escapeHtml(n.go.label)}</button>` : ''}
        </li>`).join('')}
    </ul>
    ${data.total > data.items.length ? `<p class="ny-more">And ${data.total - data.items.length} more</p>` : ''}`;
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
    id: 'video', icon: 'video', title: 'Make a short video', hint: 'AI shots from your product photo, clips you film, or both.',
    platforms: PLATFORMS_VIDEO,
    fields: [
      { id: 'what', label: 'What is the video about?', required: true, placeholder: 'e.g. how we make our coconut jam from scratch' },
      { id: 'length', label: 'How long?', options: ['15 seconds', '30 seconds', '60 seconds'] },
      { id: 'extra', label: 'Anything you want said or shown?', multiline: true, placeholder: 'e.g. end on the finished jar, mention we open at 8 am' },
    ],
    // The words are the video's caption (15 Dec 2026); the lines said in the
    // video are written in its Video step.
    skill: () => 'caption-writing',
    video: true,
    brief: (v) => [
      `A caption for a ${v.length || '30 seconds'} ${v.platform} video about: ${v.what}.`,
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
  // Every business already set up on this computer, the root profile first.
  const own = [];
  const demos = [{ name: '', label: ROOT_LABEL }, ...clients];
  view.innerHTML = `
    <section class="welcome">
      <div class="welcome-head">
        <label class="welcome-lang" data-no-i18n>Language / Bahasa / 语言 ${langPickerHtml()}</label>
        <h1>Your marketing assistant</h1>
      </div>
      <ol class="welcome-steps">
        <li><strong>Tell it about your business</strong></li>
        <li><strong>Make a post</strong></li>
        <li><strong>Check, then post</strong></li>
      </ol>
      <div class="welcome-actions">
        <a href="#/onboard" class="run-btn welcome-primary">Set up my business</a>
        ${own.length ? `<div class="welcome-own"><span>Or open your business:</span>${own.map((c) => `<button type="button" class="secondary-btn" data-open-business="${escapeHtml(c.name)}">${escapeHtml(c.label)}</button>`).join('')}</div>` : ''}
      </div>
      <div class="welcome-demos">
        <h2>Or open a business</h2>
        <div class="welcome-demo-grid">
          ${demos.map((d) => `
            <button type="button" class="welcome-demo" data-open-business="${escapeHtml(d.name)}">
              <span class="welcome-demo-name">${escapeHtml(d.label)}</span>
            </button>`).join('')}
        </div>
      </div>
    </section>`;
  wireLangPicker();
  view.querySelectorAll('[data-open-business]').forEach((btn) => btn.addEventListener('click', async () => {
    setActiveClient(btn.dataset.openBusiness);
    state.scheduleStatus = null;
    await renderBusinessSelect();
    refreshMenuCounts();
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
        <h1 class="home-title">Posts</h1>
      </div>
      <div class="posts-acts">
        <button type="button" class="secondary-btn" id="plan-again" hidden>Plan my week</button>
        <button type="button" class="run-btn home-create" data-new-post>${licon('plus', 18)} New post</button>
      </div>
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
    const again = document.getElementById('plan-again');
    const hours = el.querySelector('#week-hours');
    if (hours) hours.focus(); else if (again && !again.hidden) again.click();
  }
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
        <div class="ds-title">How the tool is used</div>
        <div class="dashboard-picker">
          ${DASHBOARD_DEFS.map((d, i) => {
            const r = d.compute(preview, skillMap, 30);
            return `
              <div class="picker-card" data-index="${i}">
                <div class="picker-icon">${icon(d.icon, 18)}</div>
                <div class="picker-title">${escapeHtml(d.title)}</div>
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




// Any element with data-open-skill opens that skill's panel.
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-open-skill]');
  if (!el) return;
  e.preventDefault();
  openSkillPanel(el.getAttribute('data-open-skill'));
});

/* ---------- History ---------- */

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
          ${sched.linked && h.status === 'ready' && !['waiting', 'scheduled', 'sent'].includes(h.stage) ? `<button type="button" class="secondary-btn hi-schedule-btn" data-filename="${escapeHtml(h.filename)}">Post…</button>` : ''}
          ${STUDIO_SKILLS.has(h.skillName) ? `<button type="button" class="secondary-btn hi-studio-btn" data-filename="${escapeHtml(h.filename)}">Make this in Photos &amp; videos</button>` : ''}
          ${h.stage === 'waiting' ? '<a class="hi-outbox-link" href="#/posts">Waiting for your OK on its post →</a>' : ''}
          ${h.stage === 'scheduled' ? '<a class="hi-outbox-link" href="#/calendar">Scheduled: see the calendar →</a>' : ''}
          ${h.stage === 'failed' ? '<a class="hi-outbox-link" href="#/calendar">Did not go out: see why on the calendar →</a>' : ''}
          ${h.sends && h.sends.sent ? '<span class="hi-outbox-link">Sent from Marketing OS</span>' : ''}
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
        RUNS.clear(rewriteKey(btn.closest('.history-item').dataset.filename));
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

    // A rewrite asked for earlier: still going, or waiting to be used.
    const bindRewrite = (filename, form) => {
      const step = (name) => {
        form.hidden = false;
        form.querySelector('.revise-step-notes').hidden = name !== 'notes';
        form.querySelector('.revise-loading').hidden = name !== 'loading';
        form.querySelector('.revise-step-review').hidden = name !== 'review';
      };
      RUNS.bind(rewriteKey(filename), () => form.isConnected && !panelIsOpen(), {
        busy: (run) => { form.querySelector('.revise-notes-textarea').value = run.meta.notes; step('loading'); },
        done: (data, { run }) => {
          form.querySelector('.revise-notes-textarea').value = run.meta.notes;
          form.querySelector('.revise-final-textarea').value = data.revised;
          step('review');
        },
        fail: (err) => { step('notes'); showToast(err.message || 'Something went wrong.', 'error'); },
      });
    };
    list.querySelectorAll('.history-item').forEach((item) => {
      if (RUNS.get(rewriteKey(item.dataset.filename))) bindRewrite(item.dataset.filename, item.querySelector('.hi-revise-form'));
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
        bindRewrite(filename, form);
        startRewrite(rewriteKey(filename), filename, { notes });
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
          RUNS.clear(rewriteKey(filename));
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
          const card = studioCardOf(data.make);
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
  // #/history?open=<file> (from a post or the weekly plan) opens that draft.
  const openFile = new URLSearchParams(location.hash.split('?')[1] || '').get('open');
  if (openFile) openItem(openFile);
}

/* ---------- My business: Profile, Apps, Settings ---------- */

function businessTabs(active) {
  const tabs = [['/profile', 'Brand profile'], ['/shop', 'Shop'], ['/settings', 'Settings']];
  return `<nav class="sub-tabs" aria-label="My business">${tabs.map(([route, label]) => `<a href="#${route}" class="sub-tab${route === active ? ' active' : ''}">${escapeHtml(label)}</a>`).join('')}<a href="#/onboard" class="sub-tab sub-tab-add">+ Add a business</a></nav>`;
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
          const r = await postDashboard('/library/import/products', { clientName: client, items: good.map((x) => x.item), problems: pre.rows.filter((x) => x.skip), overwrite: over ? over.checked : true });
          showToast(`Imported: ${r.added} new, ${r.updated} updated${r.unchanged ? `, ${r.unchanged} left as they were` : ''}${r.full ? `, ${r.full} did not fit (the library holds 300)` : ''}${r.toFix ? `; ${r.toFix} with no name kept in Rows to fix on Shop` : ''}.`, 'success');
          reload();
        } catch (err) { showToast(err.message, 'error'); }
      });
    };
    drawMatch();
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
    </div>
    <div class="settings-grid">
      <div class="settings-card">
        <h2>Language</h2>
        ${langPickerHtml()}
      </div>
      <div class="settings-card">
        <h2>This business</h2>
        <p><b>${escapeHtml(settings.businessName || 'Not available')}</b></p>
        <p>${escapeHtml(settings.brandVoiceSummary || 'No voice written yet.')}</p>
        <p><a href="#/profile">Change how it sounds in Brand profile</a></p>
        <div id="settings-instagram"></div>
      </div>
      <div class="settings-card" id="settings-goal">
        <h2>Main goal</h2>
        <p>Loading…</p>
      </div>
      <div class="settings-card" id="settings-sla">
        <h2>Reply standard</h2>
        <p>Loading…</p>
      </div>
      <div class="settings-card" id="settings-sending">
        <h2>Sending and posting</h2>
        <p>Loading…</p>
      </div>
      <div class="settings-card" id="settings-ads">
        <h2>Ads</h2>
        <p>Loading…</p>
      </div>
      <div class="settings-card" id="settings-films"></div>
      <div class="settings-card" id="settings-apps">
        <h2>Connected apps</h2>
        <p>Loading…</p>
      </div>
      <div class="settings-card" id="settings-team">
        <h2>Team</h2>
        <p>Loading…</p>
      </div>
      <div class="settings-card" id="settings-backup">
        <h2>Daily backup</h2>
        <p>Loading…</p>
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
          <p><a href="https://github.com/junleaw7-ui/marketing-os" target="_blank" rel="noopener">github.com/junleaw7-ui/marketing-os</a></p>
        </div>
      </div>
      <div id="settings-usage" style="margin-top:28px"></div>
    </details>
  `;
  wireLangPicker();
  renderCommandCenters(document.getElementById('settings-usage'), history, Object.fromEntries(skills.map((s) => [s.skillName, s])));
  renderSendingCard(document.getElementById('settings-sending'));
  renderAdsCard(document.getElementById('settings-ads'));
  if (typeof renderFilmLimitCard === 'function') renderFilmLimitCard(document.getElementById('settings-films'));
  renderBackupCard(document.getElementById('settings-backup'));
  renderTeamCard(document.getElementById('settings-team'));
  renderAppsCard(document.getElementById('settings-apps'));
  if (state.settingsFocus) {
    const card = document.getElementById(state.settingsFocus);
    state.settingsFocus = '';
    if (card) requestAnimationFrame(() => card.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }
  loadBusinessType().then((t) => {
    const box = document.getElementById('settings-goal');
    if (!box) return;
    box.innerHTML = goalSettingsHtml(t.goal || '', typeof isOwner !== 'function' || isOwner());
    bindGoalSettings(box, state.activeClient);
    const slaBox = document.getElementById('settings-sla');
    if (slaBox) renderSlaCard(slaBox, t.sla, typeof isOwner !== 'function' || isOwner());
    const ig = document.getElementById('settings-instagram');
    if (ig) { ig.innerHTML = instagramSettingsHtml(t.instagram || '', typeof isOwner !== 'function' || isOwner()); bindInstagramSettings(ig, state.activeClient); }
  });
}

// The service standard All messages is counted against (sla.js): one
// "reply within" time, counted only in opening hours. The owner's to change.
function renderSlaCard(box, sla, owner) {
  const s = sla || { minutes: 60, days: [1, 2, 3, 4, 5, 6], start: '09:00', end: '18:00' };
  const MINS = [[15, '15 minutes'], [30, '30 minutes'], [60, '1 hour'], [120, '2 hours'], [240, '4 hours'], [480, '8 hours'], [1440, '1 day']];
  if (!MINS.some(([m]) => m === s.minutes)) MINS.push([s.minutes, `${s.minutes} minutes`]);
  const DAYS = [[1, 'Mon'], [2, 'Tue'], [3, 'Wed'], [4, 'Thu'], [5, 'Fri'], [6, 'Sat'], [0, 'Sun']];
  const dis = owner ? '' : ' disabled';
  box.innerHTML = `
    <h2>Reply standard</h2>
    <form class="sla-form">
      <label class="brief-label"><span>Reply within</span><select name="minutes"${dis}>${MINS.map(([m, l]) => `<option value="${m}"${m === s.minutes ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
      <fieldset class="sla-days"><legend>Open on</legend>${DAYS.map(([d, l]) => `<label><input type="checkbox" name="day" value="${d}"${s.days.includes(d) ? ' checked' : ''}${dis}> ${l}</label>`).join('')}</fieldset>
      <div class="sla-hours"><label class="brief-label"><span>From</span><input type="time" name="start" value="${escapeHtml(s.start)}"${dis}></label><label class="brief-label"><span>To</span><input type="time" name="end" value="${escapeHtml(s.end)}"${dis}></label></div>
      ${owner ? '<button type="submit" class="secondary-btn">Save</button>' : '<p class="ic-note">Only the owner can change this.</p>'}
    </form>`;
  if (!owner) return;
  box.querySelector('form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.currentTarget;
    const days = [...f.querySelectorAll('[name=day]:checked')].map((x) => Number(x.value));
    if (!days.length) { showToast('Pick at least one day.', 'error'); return; }
    if (f.start.value >= f.end.value) { showToast('The closing time must be after the opening time.', 'error'); return; }
    try {
      await putDashboard('/business-sla', { clientName: state.activeClient, sla: { minutes: Number(f.minutes.value), days, start: f.start.value, end: f.end.value } });
      showToast('Reply standard saved.', 'success');
    } catch (err) { showToast(err.message, 'error'); }
  });
}

// What Marketing OS can send or post for this business, and the one switch
// that stops all of it (scheduled posts wait; nothing is sent).
async function renderSendingCard(box) {
  const client = state.activeClient;
  const q = encodeURIComponent(client || '');
  const [acts, st] = await Promise.all([fetchJson(`/actions?client=${q}`), fetchJson(`/schedule/status?client=${q}`)]);
  if (!box.isConnected) return;
  const blocks = Object.values(st.blockers || {}).filter(Boolean);
  const perms = blocks.map((b) => (b.match(/"([a-z_]+)" permission/) || [])[1]).filter(Boolean);
  const meta = !st.allowed ? st.reason
    : perms.length === blocks.length && perms.length ? `Can't post yet: the Page token needs ${perms.join(' and ')}. The steps are in docs/APP_SETUP.md.`
      : blocks.length ? blocks.join(' ') : `Posts to your Page${st.instagram ? ' and Instagram' : ''} after you approve each post.`;
  const line = (ok, icon, name, text) => `<li class="send-row${ok ? '' : ' is-off'}">${licon(ok ? 'circle-check' : 'circle-alert', 16)}<span>${icon}<b>${escapeHtml(name)}</b> ${escapeHtml(text)}</span></li>`;
  const metaOk = st.allowed && !Object.values(st.blockers || {}).some(Boolean);
  box.innerHTML = `
    <h2>Sending and posting</h2>
    <ul class="send-list">
      ${line(metaOk, `${brandIcon('facebook', 18)}${brandIcon('instagram', 18)}`, 'Facebook and Instagram:', meta)}
      ${line(st.email && st.email.ready, brandIcon('gmail', 18), 'Email posts and replies:', st.email && st.email.ready ? `Sent from ${st.email.from} after you approve. ${st.email.count} customer${st.email.count === 1 ? '' : 's'} agreed to emails.` : (st.email && st.email.reason) || '')}
      ${line(false, brandIcon('whatsapp', 18), 'WhatsApp posts:', 'You send them from the WhatsApp Business app with your broadcast lists (Messages → Customers).')}
    </ul>
    <label class="send-pause"><input type="checkbox" id="send-pause"${acts.paused ? ' checked' : ''}> <span><b>Pause all sending</b></span></label>`;
  box.querySelector('#send-pause').addEventListener('change', async (e) => {
    try {
      const out = await postDashboard('/actions/pause', { paused: e.target.checked });
      if (out.ads && out.ads.failed) showToast('Paused, but an ad could not be stopped. Stop it in Ads Manager now.', 'error');
      else showToast(out.paused ? 'Paused. Nothing will be sent or posted.' : 'Sending is back on.', 'success');
    } catch (err) { e.target.checked = !e.target.checked; showToast(err.message, 'error'); }
  });
}

// The daily copy of everything on this computer (backup.js).
async function renderBackupCard(box) {
  const st = await fetchJson('/backups').catch(() => null);
  if (!box || !box.isConnected || !st) return;
  if (st.off) { box.hidden = true; return; }
  const size = st.last ? `${(st.last.bytes / 1048576).toFixed(st.last.bytes < 10485760 ? 1 : 0)} MB` : '';
  box.innerHTML = `
    <h2>Daily backup</h2>
    <ul class="send-list">
      <li class="send-row${st.error ? ' is-off' : ''}">${licon(st.error ? 'circle-alert' : 'circle-check', 16)}<span><b>Last backup:</b> ${st.last ? `${escapeHtml(formatTimestamp(Date.parse(st.last.at)))} · ${st.last.files} files, ${size}` : 'None yet'}</span></li>
      ${st.error ? `<li class="send-row is-off">${licon('circle-alert', 16)}<span>${escapeHtml(st.error)}</span></li>` : ''}
      <li class="send-row">${licon('history', 16)}<span><b>Days kept:</b> ${st.count} of ${st.keep}</span></li>
      <li class="send-row">${licon('folder-open', 16)}<span class="backup-dir">${escapeHtml(st.dir)}</span></li>
    </ul>
    <button type="button" class="secondary-btn" id="backup-now">Back up now</button>`;
  box.querySelector('#backup-now').addEventListener('click', async (e) => {
    e.target.disabled = true;
    e.target.textContent = 'Backing up…';
    try {
      await postDashboard('/backups/run', {});
      showToast('Backed up.', 'success');
    } catch (err) { showToast(err.message, 'error'); }
    renderBackupCard(box);
  });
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

/* ---------- Tell us about your business: files or the website ----------
 * Set up my business and the Brand profile share one box: drop photos,
 * screenshots, a PDF or a price list, or paste the website. The server
 * (business-read.js) reads them and the owner ticks what to keep: facts go
 * into "How your business sounds", items into the Shop.
 */
function aboutDropHtml(p) {
  return `
    <div class="about-drop">
      <label class="drop-zone" id="${p}-drop">
        <input type="file" id="${p}-files" multiple hidden accept=".jpg,.jpeg,.png,.webp,.pdf,.docx,.xlsx,.csv">
        <span class="dz-icons">${licon('camera', 22)}${licon('scan-line', 22)}${licon('file-spreadsheet', 22)}</span>
        <span class="dz-main"><b>Drop photos, screenshots, a PDF or a price list</b></span>
        <span class="secondary-btn">${licon('upload', 16)} Choose files</span>
      </label>
      <div class="about-site">
        ${licon('globe', 18)}
        <input type="text" id="${p}-url" placeholder="Or paste your website, e.g. www.yourshop.com.my" aria-label="Your website" autocomplete="off">
        <button type="button" class="secondary-btn" id="${p}-site">Read my website</button>
      </div>
      <div id="${p}-read"></div>
    </div>`;
}

// upload(file) -> file id; run: how to start the reading (key, url, body);
// onRead(findings, box) draws what was read for the owner to tick. What was
// read stays (RUNS keep) until the owner uses it or closes it.
function wireAboutDrop(root, p, { upload, run: spec, onRead }) {
  const drop = root.querySelector(`#${p}-drop`);
  const input = root.querySelector(`#${p}-files`);
  const box = root.querySelector(`#${p}-read`);
  const urlIn = root.querySelector(`#${p}-url`);
  const siteBtn = root.querySelector(`#${p}-site`);
  const note = (html) => { box.innerHTML = `<div class="panel-card">${html}</div>`; };
  let adding = false;
  const run = async (label, getBody) => {
    if (adding || RUNS.running(spec.key)) { showToast('Still reading. Wait a moment.', 'error'); return; }
    adding = true;
    siteBtn.disabled = true;
    try {
      const body = await getBody();
      if (body) RUNS.start({ ...spec, body: { ...spec.body, ...body }, keep: true, label, detail: body.url || '' });
    } catch (err) {
      note(`<p class="inbox-note">${escapeHtml(err.message)}</p>`);
    } finally {
      adding = false;
      siteBtn.disabled = Boolean(RUNS.running(spec.key));
    }
  };
  const takeFiles = (list) => run('Reading your files', async () => {
    const files = Array.from(list || []).slice(0, 8);
    if (!files.length) return null;
    note(`<div class="loading-state">Adding ${files.length} file${files.length === 1 ? '' : 's'}${DOTS}</div>`);
    const ids = [];
    for (const f of files) {
      // eslint-disable-next-line no-await-in-loop
      try { ids.push(await upload(f)); } catch (err) { showToast(`${f.name}: ${err.message}`, 'error'); }
    }
    if (!ids.length) { box.innerHTML = ''; return null; }
    return { files: ids };
  });
  ['dragenter', 'dragover'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add('is-over'); }));
  ['dragleave', 'drop'].forEach((ev) => drop.addEventListener(ev, () => drop.classList.remove('is-over')));
  drop.addEventListener('drop', (e) => { e.preventDefault(); takeFiles(e.dataTransfer.files); });
  input.addEventListener('change', () => { takeFiles(input.files); input.value = ''; });
  siteBtn.addEventListener('click', () => run('Reading your website', async () => {
    const url = urlIn.value.trim();
    if (!url) { fieldError(urlIn, 'Paste your website address.'); return null; }
    return { url };
  }));
  urlIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); siteBtn.click(); } });
  RUNS.bind(spec.key, box, {
    busy: (r) => {
      siteBtn.disabled = true;
      if (r.detail) urlIn.value = r.detail;
      note(`<div class="loading-state"><span>${escapeHtml(r.label)}</span>${DOTS} <span>This can take a few minutes. You can open other pages; it keeps going.</span></div>`);
    },
    idle: () => { siteBtn.disabled = false; },
    done: (r) => {
      if (!r.facts.length && !r.items.length && !Object.keys(r.fields || {}).length) {
        RUNS.clear(spec.key);
        note('<p class="inbox-note">Nothing could be read. Try a sharper photo, a screenshot where the words are readable, or another page of your website.</p>');
        return;
      }
      onRead(r, box);
    },
    fail: (err) => note(`<p class="inbox-note">${escapeHtml(err.message)}</p>`),
  });
}

// What was read, each line with a tick. fields: [{ key, label, value }].
function aboutFindingsHtml(r, { fields = [], button }) {
  const fieldRows = fields.map((f) => `
    <li><label class="read-tick"><input type="checkbox" checked data-field="${escapeHtml(f.key)}"></label>
      <span class="about-line"><b>${escapeHtml(f.label)}:</b> ${escapeHtml(f.value)}</span></li>`).join('');
  const factRows = r.facts.map((f, i) => `
    <li><label class="read-tick"><input type="checkbox" checked data-fact="${i}"></label>
      <span class="about-line">${escapeHtml(f.text)}<small class="ri-quote">Read: “${escapeHtml(f.quote)}”</small></span></li>`).join('');
  // A product read from its own web page shows that page's photo, kept with
  // the item unless the owner unticks it.
  const photos = r.items.some((it) => it.imageUrl);
  const photoCell = (it, i) => (!photos ? '' : it.imageUrl
    ? `<label class="ri-photo" title="Keep this photo for the Shop"><img src="${escapeHtml(it.imageUrl)}" alt="" loading="lazy" referrerpolicy="no-referrer"><input type="checkbox" checked class="ri-photo-tick" data-i="${i}" aria-label="Keep the photo of ${escapeHtml(it.name)}"></label>`
    : '<span class="ri-photo is-empty"></span>');
  const itemRows = r.items.map((it, i) => `
    <li><label class="read-tick"><input type="checkbox" checked data-item="${i}"></label>
      ${photoCell(it, i)}
      <input type="text" class="ri-name" data-i="${i}" value="${escapeHtml(it.name)}" aria-label="Name">
      <input type="text" class="ri-price" data-i="${i}" value="${escapeHtml(it.price)}" aria-label="Price" placeholder="Price">
      <input type="text" class="ri-cat" data-i="${i}" value="${escapeHtml(it.category)}" aria-label="Category" placeholder="Category">
      <small class="ri-quote">${it.fromSheet ? `From ${escapeHtml(it.quote)}` : `Read: “${escapeHtml(it.quote)}”`}${it.inShop ? ' · <b>already in your shop</b>' : ''}</small></li>`).join('');
  return `
    <div class="panel-card about-found">
      <div class="pc-head"><h3>What we read</h3><button type="button" class="icon-btn about-x" aria-label="Close">${licon('x', 18)}</button></div>
      <p class="onboard-hint">Check each line against your files or website. Untick anything wrong.${r.dropped ? ` ${r.dropped} more were left out because the words could not be found.` : ''}</p>
      ${fieldRows ? `<h4 class="about-h">${licon('list-checks', 16)} Answers for the form</h4><ul class="about-list">${fieldRows}</ul>` : ''}
      ${factRows ? `<h4 class="about-h">${licon('audio-lines', 16)} For how your business sounds</h4><ul class="about-list">${factRows}</ul>` : ''}
      ${itemRows ? `<h4 class="about-h">${licon('store', 16)} For your Shop (${r.items.length})</h4>${photos ? '<p class="onboard-hint">Photos come from each product\'s page on your website. Untick a photo to leave it out.</p>' : ''}<ul class="read-list${photos ? ' has-photos' : ''}">${itemRows}</ul>` : ''}
      <button type="button" class="run-btn about-use">${licon('check', 16)} ${escapeHtml(button)}</button>
    </div>`;
}

function aboutPicked(box, r) {
  const ticked = (attr) => Array.from(box.querySelectorAll(`[${attr}]:checked`)).map((cb) => cb.getAttribute(attr));
  return {
    fields: ticked('data-field'),
    facts: ticked('data-fact').map((i) => r.facts[Number(i)].text),
    items: ticked('data-item').map((i) => {
      const v = (c) => box.querySelector(`.${c}[data-i="${i}"]`).value.trim();
      const it = r.items[Number(i)];
      const photo = box.querySelector(`.ri-photo-tick[data-i="${i}"]`);
      return {
        name: v('ri-name'), price: v('ri-price'), category: v('ri-cat'), for: it.for || '', link: it.link || '',
        imageUrl: photo && photo.checked ? it.imageUrl : '',
      };
    }).filter((it) => it.name),
  };
}

// Ticked facts go under "## About the business" (same rule as the server's
// business-read.js): facts the profile already says are not added twice.
function addFactsToBrand(md, facts) {
  const squash = (s) => String(s || '').toLowerCase().replace(/\s+/g, ' ').trim();
  const text = String(md || '').replace(/\r\n/g, '\n');
  const have = new Set(text.split('\n').map((l) => squash(l.replace(/^\s*[-*]\s+/, ''))));
  const fresh = [...new Set(facts.map((f) => f.trim()).filter(Boolean))].filter((f) => !have.has(squash(f)));
  if (!fresh.length) return text;
  const bullets = fresh.map((f) => `- ${f}`);
  const lines = text.split('\n');
  const h = lines.findIndex((l) => /^##\s+about the business\s*$/i.test(l.trim()));
  if (h < 0) return `${text.trimEnd()}\n\n## About the business\n\n${bullets.join('\n')}\n`;
  let end = h + 1;
  while (end < lines.length && !/^#{1,2}\s/.test(lines[end])) end += 1;
  let at = end;
  while (at > h + 1 && !lines[at - 1].trim()) at -= 1;
  lines.splice(at, 0, ...bullets);
  return lines.join('\n');
}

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

const OB_READ = 'onboard|read';
const OB_DRAFT = 'onboard|draft';
const OB_FORM = 'obForm';
function renderOnboard(view) {
  view.innerHTML = `
    <div class="hero">
      <h1>Set up my business</h1>
      ${state.businessChosen ? '' : '<p><a href="#/welcome" class="link-btn own-back">Back to the start</a></p>'}
    </div>
    <div class="onboard-form" id="onboard-step-answers">
      <div class="onboard-section">
        <h2>Start from what you have (optional)</h2>
        ${aboutDropHtml('ob-about')}
      </div>

      <div class="onboard-section">
        <h2>1. The basics</h2>
        <fieldset class="onboard-kind" id="ob-kind">
          <legend class="brief-label">What kind of business is it? <span class="onboard-required">*</span></legend>
          ${ONBOARD_KINDS.map((k, i) => `
            <label class="kind-option"><input type="radio" name="ob-kind" value="${k.value}"${i === 0 ? ' checked' : ''}>
              <span><strong>${escapeHtml(k.label)}</strong><small>${escapeHtml(k.hint)}</small></span>
            </label>`).join('')}
          <label class="need-save" id="ob-listed-wrap" hidden><input type="checkbox" id="ob-listed"> Listed on Bursa Malaysia</label>
        </fieldset>
        <fieldset class="onboard-kind goal-pick" id="ob-goal">
          <legend class="brief-label">What do you want most from marketing right now?</legend>
          ${Object.entries(LEAD_GOALS).map(([k, [label, sub]]) => `
            <label class="kind-option goal-option"><input type="radio" name="ob-goal" value="${k}">
              <span><strong>${escapeHtml(label)}</strong><small>${escapeHtml(sub)}</small></span>
            </label>`).join('')}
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
        ${onboardField('customers', 'Who are your customers?', { required: true, multiline: true, placeholder: 'e.g. Working parents and families ordering for festivals and birthdays' })}
        <div class="brief-label">Platforms you use <span class="onboard-required">*</span>
          <div class="onboard-checks" id="ob-channels"></div>
        </div>
        ${onboardField('orderContact', 'Where customers order or ask (optional)', { placeholder: 'e.g. WhatsApp 012-345 6789, or orders@yourshop.my' })}
        ${onboardField('website', 'Your website (optional)', { placeholder: 'e.g. www.yourshop.com.my' })}
      </div>

      <div class="onboard-section">
        <h2>3. Voice & language</h2>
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
        <div class="panel-files panel-files-top">
          <button type="button" class="reference-toggle" id="ob-file-add">+ Add file</button>
          <input type="file" id="ob-file-input" multiple hidden accept=".jpg,.jpeg,.png,.webp,.gif,.pdf,.docx,.txt,.md,.mp4,.mov,.webm,.m4v">
          <ul class="file-chips" id="ob-file-list" aria-live="polite" hidden></ul>
        </div>
        ${onboardField('likedExample', 'A post you liked, and why', { multiline: true })}
        ${onboardField('dislikedExample', 'A post you disliked, and why', { multiline: true })}
        ${onboardField('noGo', 'Things you never want said (one per line)', { multiline: true, placeholder: 'e.g. Never say we are the cheapest in town' })}
      </div>

      <div class="onboard-actions">
        <button type="button" class="run-btn" id="ob-draft">Draft my brand profile</button>
        <button type="button" class="link-btn" id="ob-restart" hidden>Clear the form</button>
      </div>
      <div class="loading-state" id="ob-loading" hidden>
        Drafting your brand profile. This can take up to two minutes, and you can open other pages meanwhile<span class="dots"><span>.</span><span>.</span><span>.</span></span>
      </div>
    </div>

    <div class="onboard-form onboard-review" id="onboard-step-review" hidden>
      <div class="onboard-section">
        <h2>Does this sound like you?</h2>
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
  const businessTypeAnswer = () => ({
    type: kindValue(), listed: kindValue() === 'company' && document.getElementById('ob-listed').checked,
    goal: (document.querySelector('input[name="ob-goal"]:checked') || {}).value || '',
  });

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
      saveForm();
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
      saveForm();
    }
    obFileInput.value = '';
  });

  // What the owner kept from their files or website: facts go into the
  // brand profile, items into the Shop when the business is created.
  const obKept = { facts: [], items: [] };
  const OB_FIELD_LABELS = {
    businessName: 'Business name', location: 'Town / area', industry: 'Industry', offerings: 'What you sell',
    customers: 'Your customers', channels: 'Platforms', orderContact: 'Where customers order or ask', website: 'Website',
  };
  const fillField = (key, value) => {
    if (key === 'industry') {
      const hit = ONBOARD_INDUSTRIES.find((i) => i.toLowerCase() === value.toLowerCase());
      industrySelect.value = hit || 'Other';
      document.getElementById('ob-industry-other-wrap').hidden = industrySelect.value !== 'Other';
      if (!hit) document.getElementById('ob-industry-other').value = value;
    } else if (key === 'channels') {
      const want = value.toLowerCase().split(/\s*,\s*/);
      document.querySelectorAll('#ob-channels input').forEach((c) => { if (want.includes(c.value.toLowerCase())) c.checked = true; });
    } else {
      const el = document.getElementById(`ob-${key}`);
      if (el) el.value = value;
    }
  };
  const aboutBox = document.getElementById('ob-about-read');
  const paintKept = () => {
    if (!obKept.facts.length && !obKept.items.length) { aboutBox.innerHTML = ''; return; }
    aboutBox.innerHTML = `
      <div class="panel-card about-kept">
        <p>${licon('check', 16)} Kept ${obKept.facts.length} ${obKept.facts.length === 1 ? 'fact' : 'facts'} for your brand profile and ${obKept.items.length} ${obKept.items.length === 1 ? 'item' : 'items'} for your Shop. They are saved when you create your business.</p>
        <button type="button" class="link-btn" id="ob-about-clear">Clear</button>
      </div>`;
    document.getElementById('ob-about-clear').addEventListener('click', () => { obKept.facts = []; obKept.items = []; saveForm(); paintKept(); });
  };

  // The answers are kept in this tab, so opening another page (or a
  // refresh) while the profile is being drafted never empties the form.
  const formEl = document.getElementById('onboard-step-answers');
  const formFields = () => Array.from(formEl.querySelectorAll('input[id]:not([type="file"]), textarea[id], select[id]')).filter((i) => !i.id.startsWith('ob-about'));
  let brandEdit = '';
  const saveForm = () => {
    if (!formEl.isConnected) return; // left already: what was saved stays
    const values = Object.fromEntries(formFields().map((i) => [i.id, i.type === 'checkbox' ? i.checked : i.value]));
    const channels = Array.from(document.querySelectorAll('#ob-channels input:checked')).map((c) => c.value);
    try {
      sessionStorage.setItem(OB_FORM, JSON.stringify({
        values, channels, kind: kindValue(), kept: obKept, files: obFiles.filter((f) => f.id), brandEdit,
      }));
    } catch (e) { /* storage blocked: the form just starts empty next time */ }
  };
  const forgetForm = () => {
    try { sessionStorage.removeItem(OB_FORM); } catch (e) { /* storage blocked */ }
    RUNS.clear(OB_READ);
    RUNS.clear(OB_DRAFT);
  };
  let saved = null;
  try { saved = JSON.parse(sessionStorage.getItem(OB_FORM) || 'null'); } catch (e) { saved = null; }
  if (saved && saved.values) {
    const kind = document.querySelector(`input[name="ob-kind"][value="${CSS.escape(saved.kind || '')}"]`);
    if (kind) { kind.checked = true; paintChannels(); }
    formFields().forEach((i) => {
      const v = saved.values[i.id];
      if (v === undefined) return;
      if (i.type === 'checkbox') i.checked = v; else i.value = v;
    });
    document.querySelectorAll('#ob-channels input').forEach((c) => { c.checked = (saved.channels || []).includes(c.value); });
    document.getElementById('ob-industry-other-wrap').hidden = industrySelect.value !== 'Other';
    obKept.facts = (saved.kept && saved.kept.facts) || [];
    obKept.items = (saved.kept && saved.kept.items) || [];
    obFiles.push(...(saved.files || []));
    brandEdit = saved.brandEdit || '';
    paintObFiles();
    paintKept();
    const again = document.getElementById('ob-restart');
    again.hidden = false;
    again.addEventListener('click', () => { forgetForm(); renderOnboard(view); });
  }
  formEl.addEventListener('input', saveForm);
  formEl.addEventListener('change', saveForm);
  wireAboutDrop(view, 'ob-about', {
    upload: async (f) => (await postDashboard('/onboard/files/upload', { name: f.name, data: await readFileBase64(f) })).file.id,
    run: { key: OB_READ, url: '/onboard/read', href: '#/onboard' },
    onRead: (r, box) => {
      const fields = Object.entries(r.fields || {}).filter(([k]) => OB_FIELD_LABELS[k]).map(([key, value]) => ({ key, label: OB_FIELD_LABELS[key], value }));
      box.innerHTML = aboutFindingsHtml(r, { fields, button: 'Use the ticked ones' });
      box.querySelector('.about-x').addEventListener('click', () => { RUNS.clear(OB_READ); paintKept(); });
      box.querySelector('.about-use').addEventListener('click', () => {
        const pick = aboutPicked(box, r);
        pick.fields.forEach((k) => fillField(k, r.fields[k]));
        obKept.facts = [...new Set([...obKept.facts, ...pick.facts])];
        const names = new Set(obKept.items.map((i) => i.name.toLowerCase()));
        obKept.items.push(...pick.items.filter((i) => !names.has(i.name.toLowerCase())));
        RUNS.clear(OB_READ);
        saveForm();
        paintKept();
        showToast(pick.fields.length ? 'Filled in. Check the answers below.' : 'Kept.', 'success');
      });
    },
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
      readFacts: obKept.facts.map((f) => `- ${f}`).join('\n'),
      kind: kindValue() === 'company'
        ? `A company selling to other businesses${businessTypeAnswer().listed ? ', listed on Bursa Malaysia' : ''}`
        : 'A shop or service selling to the public',
    };
  }

  const missingLabels = {
    businessName: 'business name', location: 'town / area', offerings: 'what you sell',
    customers: 'your customers', channels: 'at least one platform', vibe: 'three words for your vibe',
  };

  document.getElementById('ob-draft').addEventListener('click', () => {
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
    brandEdit = '';
    saveForm();
    RUNS.start({
      key: OB_DRAFT, label: 'Drafting your brand profile', detail: answers.businessName, href: '#/onboard', keep: true,
      url: '/onboard/draft', body: { answers, files: obFiles.map((f) => f.id).filter(Boolean) },
    });
  });

  RUNS.bind(OB_DRAFT, formEl, {
    busy: () => {
      document.getElementById('ob-draft').disabled = true;
      document.getElementById('ob-draft').classList.add('pulsing');
      document.getElementById('ob-loading').hidden = false;
    },
    idle: () => {
      document.getElementById('ob-draft').disabled = false;
      document.getElementById('ob-draft').classList.remove('pulsing');
      document.getElementById('ob-loading').hidden = true;
    },
    done: (data) => {
      const text = brandEdit || data.brandMd;
      document.getElementById('ob-brand').value = text;
      document.getElementById('ob-brand-card').innerHTML = brandCardHtml(text);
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
    },
    fail: (err) => showToast(err.message || 'Could not draft your brand profile.', 'error'),
  });

  document.getElementById('ob-brand').addEventListener('input', (e) => {
    document.getElementById('ob-brand-card').innerHTML = brandCardHtml(e.target.value);
    brandEdit = e.target.value;
    saveForm();
  });

  document.getElementById('ob-back').addEventListener('click', () => {
    document.getElementById('onboard-step-review').hidden = true;
    document.getElementById('onboard-step-answers').hidden = false;
    RUNS.clear(OB_DRAFT);
    brandEdit = '';
    saveForm();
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
        body: JSON.stringify({ answers: collectAnswers(), brandMd, businessType: businessTypeAnswer(), products: obKept.items }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not create your profile.');
      forgetForm();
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

async function loadConnectors() {
  return fetchJson(`/connectors?client=${encodeURIComponent(state.activeClient)}`);
}

function accessLabel(access) {
  return access.includes('draft') ? 'Read + save drafts' : 'Read only';
}

// Each app's badge: its own logo where there is a free one, else a letter
// or a plain icon on its colour (icons.js).
const APP_BADGE = {
  'sample-data': 'records', 'google-sheets': 'sheets', meta: 'meta', canva: 'canva',
  'web-search': 'websearch', 'web-page': 'website', 'meta-post': 'facebook', gmail: 'gmail',
  whatsapp: 'whatsapp', 'tiktok-post': 'tiktok', 'youtube-post': 'youtube',
};

// The Connected apps menu (shell.js): one row per app, with its badge,
// name and on/off switch.
function appRowsHtml(apps) {
  return `<div class="app-rows">${apps.map((a) => `
    <label class="app-row">
      ${brandIcon(APP_BADGE[a.id] || 'website', 28)}
      <span class="app-row-name">${escapeHtml(a.name)}</span>
      <input type="checkbox" role="switch" data-app-switch="${escapeHtml(a.id)}" ${a.linked ? 'checked' : ''}>
    </label>`).join('')}</div>`;
}

// Settings → Connected apps (15 Dec 2026: moved out of the menu).
async function renderAppsCard(box) {
  if (!box) return;
  const client = state.activeClient;
  try {
    const apps = await loadConnectors();
    if (!box.isConnected || state.activeClient !== client) return;
    box.innerHTML = `<h2>Connected apps</h2>${appRowsHtml(apps)}`;
    wireAppRows(box);
  } catch (err) {
    box.innerHTML = `<h2>Connected apps</h2><p>${escapeHtml(err.message || 'Could not load your apps.')}</p>`;
  }
}

// An app that is not set up cannot go on: the server says why and the
// switch goes back.
function wireAppRows(root) {
  const client = state.activeClient;
  const business = clientLabel(client);
  root.querySelectorAll('[data-app-switch]').forEach((box) => {
    box.addEventListener('change', async () => {
      const on = box.checked;
      const name = box.closest('.app-row').querySelector('.app-row-name').textContent;
      box.disabled = true;
      try {
        const res = await fetch(`/connectors/${encodeURIComponent(box.dataset.appSwitch)}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ clientName: client, linked: on }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Could not change this app.');
        state.scheduleStatus = null;
        showToast(`${name} is ${on ? 'on' : 'off'} for ${business}.`, 'success');
      } catch (err) {
        box.checked = !on;
        showToast(err.message, 'error');
      } finally {
        box.disabled = false;
        // Disabling drops the focus; put it back for keyboard users.
        if (document.activeElement === document.body && box.isConnected) box.focus({ preventScroll: true });
      }
    });
  });
}

/* ---------- Approvals: nothing is sent or published until you say yes ---------- */

const ACTION_STATUS = {
  pending: 'Waiting for your OK', running: 'Sending…', done: 'Sent', failed: 'Failed',
  scheduled: 'Scheduled', published: 'Published', cancelled: 'Cancelled',
  rejected: 'Rejected', expired: 'Expired',
};

// The menu's counts, each on its own page (after DLMI's shell): messages
// still to answer (in all and per app) on Messages, this week's posts that
// need a step on Posts, sends waiting for an OK on Activity, and unread
// alerts on the bell. One call: GET /counts.
// Called after anything that changes them; a burst of calls makes one read.
let menuCountsTimer = null;
function refreshMenuCounts() {
  clearTimeout(menuCountsTimer);
  menuCountsTimer = setTimeout(loadMenuCounts, 150);
}
async function loadMenuCounts() {
  const business = state.activeClient;
  startLive();
  try {
    const c = await fetchJson(`/counts?client=${encodeURIComponent(business)}`);
    if (business !== state.activeClient) return; // switched meanwhile
    paintMenuCounts({ ...c.messages, posts: c.posts, waiting: c.waiting });
    if (window.NOTICES) NOTICES.paint(c.notices);
  } catch (err) { paintMenuCounts({}); }
}

// Live updates (live.js): the server says when something changed for this
// business; the counts and the bell are fetched again, and Needs you on
// Home. Pages being worked on are not redrawn under the owner's hands.
// If the line drops, the browser reconnects, and the minute refresh stays.
let liveSource = null;
let liveClient = null;
let liveTimer = null;
function startLive() {
  if (typeof EventSource === 'undefined' || !state.businessChosen) return;
  if (liveSource && liveClient === state.activeClient) return;
  if (liveSource) liveSource.close();
  liveClient = state.activeClient;
  liveSource = new EventSource(`/live?client=${encodeURIComponent(liveClient)}`);
  liveSource.addEventListener('change', () => {
    clearTimeout(liveTimer);
    liveTimer = setTimeout(() => {
      refreshMenuCounts();
      const needs = document.getElementById('home-needs');
      if (needs && !needs.contains(document.activeElement)) renderHomeNeeds(needs);
    }, 400);
  });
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

/* ---------- Customers: who may get a broadcast (customers.js) ---------- */
// listmonk-style list: each contact says whether they agreed to updates;
// STOP puts them on a do-not-send list. Nothing is sent from here: the
// list is split into WhatsApp broadcast lists of 256 to save on the phone.
const AGREED_LABEL = { yes: 'Agreed', no: 'Said no', unknown: 'Not asked yet' };
async function renderCustomers(view) {
  view.innerHTML = '<div class="empty-state">Loading customers...</div>';
  const client = state.activeClient;
  const data = await fetchJson(`/customers?client=${encodeURIComponent(client)}`);
  // The table follows the Component Library's Data Table (15 Dec 2026): the
  // title with Import and Add on its right, then a toolbar of icons (search
  // that grows into a box, filter, sort, download), each opening its own
  // drop-down; what is applied shows as chips under it. The heading row
  // stays on top inside the table's own scroll box, above every cell.
  const ui = state.cuTable = state.cuTable && state.cuTable.client === client ? state.cuTable
    : { client, q: '', status: [], apps: [], updates: [], hint: '', sort: 'last', dir: -1, page: 0 };
  const PAGE = 25;
  const UPDATES = { yes: 'Agreed', unknown: 'Not asked yet', no: 'Said no', stop: 'Do not send' };
  const HINTS = { quiet: 'No reply for 30 days', twins: 'Same person?' };
  const SORTS = { last: 'Last message', name: 'Name', status: 'Status', added: 'Date added' };
  view.innerHTML = `
    <div class="hero hero-wide hero-actions">
      <h1>Customers</h1>
      <div class="hero-btns">
        <button type="button" class="secondary-btn" id="cu-imp">${licon('upload', 16)} Import</button>
        <button type="button" class="run-btn" id="cu-add-open">${licon('user-plus', 16)} Add customer</button>
      </div>
    </div>
    <div id="cu-fix" hidden></div>
    <section class="dt" aria-label="Customers">
      <div class="dt-bar">
        <div class="dt-search${ui.q ? ' is-open' : ''}">
          <button type="button" class="dt-icon" id="cu-q-btn" aria-label="Search">${licon('search', 17)}</button>
          <input type="search" id="cu-search" placeholder="Name, number, email or group" value="${escapeHtml(ui.q)}" aria-label="Search customers">
        </div>
        <span class="dt-count" id="cu-count"></span>
        <div class="dt-tools">
          <div class="dt-menu"><button type="button" class="dt-icon" data-pop="filter" aria-expanded="false" aria-label="Filter" title="Filter">${licon('filter', 17)}<span class="dt-dot" hidden></span></button><div class="dt-pop" data-pop-box="filter" hidden></div></div>
          <div class="dt-menu"><button type="button" class="dt-icon" data-pop="sort" aria-expanded="false" aria-label="Sort" title="Sort">${licon('arrow-up-down', 17)}</button><div class="dt-pop" data-pop-box="sort" hidden></div></div>
          <button type="button" class="dt-icon" id="cu-csv" aria-label="Download as CSV" title="Download as CSV">${licon('download', 17)}</button>
        </div>
      </div>
      <div class="dt-chips" id="cu-chips"></div>
      <div class="dt-scroll">
        <table class="dt-table cu-list">
          <thead><tr><th scope="col">Customer</th><th scope="col">Apps</th><th scope="col">Status</th><th scope="col">Groups</th><th scope="col">Last message</th><th scope="col">Updates</th></tr></thead>
          <tbody id="cu-body"></tbody>
        </table>
      </div>
      <div class="dt-foot" id="cu-pager"></div>
    </section>
    <div class="cu-sheet" id="cu-sheet" hidden>
      <div class="cu-sheet-scrim" data-close></div>
      <aside class="cu-sheet-panel" role="dialog" aria-modal="true" aria-labelledby="cu-sheet-name" tabindex="-1"></aside>
    </div>`;
  mountIssues(document.getElementById('cu-fix'), { client, source: 'customers', onFixed: () => renderCustomers(view) });
  const body = document.getElementById('cu-body');
  const byKey = (k) => data.contacts.find((c) => c.key === k);
  const day = (iso) => (iso ? new Date(iso).toLocaleDateString('en-MY', { day: 'numeric', month: 'short' }) : '');
  const appIcons = (c, size = 22) => c.apps.map((a) => brandIcon(a === 'email' ? 'gmail' : a, size, { label: LEAD_FOUND[a] || a })).join('');
  const who = (c) => c.name || (c.phone ? `+${c.phone}` : c.email) || 'Customer';
  const contactLine = (c) => [c.phone ? `+${c.phone}` : '', c.email].filter(Boolean).join(' · ');
  const updatesKey = (c) => (c.stopped ? 'stop' : c.agreed);
  const updatesText = (c) => UPDATES[updatesKey(c)] || '';
  const allApps = [...new Set(data.contacts.flatMap((c) => c.apps))];
  const STAGE_ORDER = Object.keys(LEAD_STAGES);
  const collator = new Intl.Collator('en', { sensitivity: 'base', numeric: true });

  const kept = () => {
    const f = ui.q.toLowerCase();
    return data.contacts.filter((c) => (!ui.status.length || ui.status.includes(c.stage || ''))
      && (!ui.apps.length || c.apps.some((a) => ui.apps.includes(a)))
      && (!ui.updates.length || ui.updates.includes(updatesKey(c)))
      && (!ui.hint || (ui.hint === 'quiet' ? c.lostHint : c.mergeWith))
      && (!f || [c.name, c.phone, c.email, c.tags.join(' '), c.topics.join(' ')].join(' ').toLowerCase().includes(f)));
  };
  const sorted = (rows) => {
    const by = {
      last: (a, b) => String(a.lastAt || a.addedAt).localeCompare(String(b.lastAt || b.addedAt)),
      added: (a, b) => String(a.addedAt || '').localeCompare(String(b.addedAt || '')),
      name: (a, b) => collator.compare(who(a), who(b)),
      status: (a, b) => STAGE_ORDER.indexOf(a.stage) - STAGE_ORDER.indexOf(b.stage),
    }[ui.sort];
    return rows.slice().sort((a, b) => by(a, b) * ui.dir);
  };

  // The filter drop-down: Status, App, Updates, and the two hints.
  const checks = (group, entries) => entries.map(([k, label, n]) => `<label class="dt-opt"><input type="checkbox" data-f="${group}" value="${escapeHtml(k)}"${ui[group].includes(k) ? ' checked' : ''}><span>${group === 'status' && k ? `<span class="lead-dot tp-${escapeHtml(k)}" aria-hidden="true"></span>` : ''}${escapeHtml(label)}</span><b>${n}</b></label>`).join('');
  const count = (fn) => data.contacts.filter(fn).length;
  const filterHtml = () => `
    <div class="dt-pop-sec"><h4>Status</h4>${checks('status', Object.entries(LEAD_STAGES).map(([k, l]) => [k, l, count((c) => c.stage === k)]))}</div>
    ${allApps.length ? `<div class="dt-pop-sec"><h4>App</h4>${checks('apps', allApps.map((a) => [a, LEAD_FOUND[a] || a, count((c) => c.apps.includes(a))]))}</div>` : ''}
    <div class="dt-pop-sec"><h4>Updates</h4>${checks('updates', Object.entries(UPDATES).map(([k, l]) => [k, l, count((c) => updatesKey(c) === k)]))}</div>
    <div class="dt-pop-sec"><h4>Needs a look</h4>${Object.entries(HINTS).map(([k, l]) => `<label class="dt-opt"><input type="radio" name="cu-hint" data-f="hint" value="${k}"${ui.hint === k ? ' checked' : ''}><span>${escapeHtml(l)}</span><b>${count((c) => (k === 'quiet' ? c.lostHint : c.mergeWith))}</b></label>`).join('')}</div>
    <button type="button" class="link-btn dt-clear" data-clear>Clear all</button>`;
  const sortHtml = () => `${Object.entries(SORTS).map(([k, l]) => `<button type="button" class="dt-opt dt-sort${ui.sort === k ? ' on' : ''}" data-sort="${k}">${escapeHtml(l)}${ui.sort === k ? licon(ui.dir < 0 ? 'arrow-down' : 'arrow-up', 15) : ''}</button>`).join('')}`;

  const drawChips = () => {
    const chips = [
      ...ui.status.map((k) => ['status', k, LEAD_STAGES[k]]),
      ...ui.apps.map((k) => ['apps', k, LEAD_FOUND[k] || k]),
      ...ui.updates.map((k) => ['updates', k, UPDATES[k]]),
      ...(ui.hint ? [['hint', ui.hint, HINTS[ui.hint]]] : []),
    ];
    document.getElementById('cu-chips').innerHTML = chips.map(([g, k, l]) => `<button type="button" class="dt-chip" data-chip="${g}" data-v="${escapeHtml(k)}" aria-label="Remove filter ${escapeHtml(l)}">${escapeHtml(l)} ${licon('x', 13)}</button>`).join('');
    view.querySelector('[data-pop="filter"] .dt-dot').hidden = !chips.length;
  };
  const draw = () => {
    drawChips();
    const rows = sorted(kept());
    const pages = Math.max(1, Math.ceil(rows.length / PAGE));
    ui.page = Math.min(ui.page, pages - 1);
    const shown = rows.slice(ui.page * PAGE, ui.page * PAGE + PAGE);
    document.getElementById('cu-count').textContent = `${rows.length} of ${data.contacts.length}`;
    body.innerHTML = shown.map((c, i) => `
      <tr data-key="${escapeHtml(c.key)}" class="cu-row${c.stopped ? ' is-skip' : ''}" style="--i:${Math.min(i, 12)}" tabindex="0">
        <td><b class="cu-who">${escapeHtml(who(c))}</b>${contactLine(c) && c.name ? `<small class="cu-sub">${escapeHtml(contactLine(c))}</small>` : ''}
          ${c.lostHint ? '<span class="cu-hint">No reply for 30 days <button type="button" class="link-btn cu-lost">Mark Lost</button></span>' : ''}
          ${c.mergeWith ? `<span class="cu-hint">Same as ${escapeHtml(who(byKey(c.mergeWith) || {}))}? <button type="button" class="link-btn cu-merge">Merge</button></span>` : ''}
          ${c.boughtHint ? `<span class="cu-hint">${escapeHtml(c.boughtHint)} <button type="button" class="link-btn cu-bought">Mark Bought</button></span>` : ''}</td>
        <td><span class="cu-apps">${appIcons(c)}</span></td>
        <td>${leadPickHtml('stage', c.stage || '', c.name)}${c.stageBy && c.stageBy !== 'person' ? `<small class="cu-auto" title="${escapeHtml(c.stageWhy || '')}">${licon('sparkle', 11)} by itself</small>` : ''}</td>
        <td>${c.tags.length ? c.tags.map((t) => `<span class="dt-tag">${escapeHtml(t)}</span>`).join('') : '<small class="cu-none">–</small>'}</td>
        <td class="cu-last">${c.lastAt ? `<small>${escapeHtml(day(c.lastAt))}</small><span>${escapeHtml(c.lastText)}</span>` : '<small>No messages yet</small>'}</td>
        <td><span class="cu-upd is-${c.stopped ? 'stop' : c.agreed}">${escapeHtml(updatesText(c))}</span></td>
      </tr>`).join('') || `<tr><td colspan="6" class="dt-empty">${data.contacts.length ? 'Nobody matches.' : 'No customers yet. They appear here when someone messages you in the Inbox, or import your list.'}</td></tr>`;
    document.getElementById('cu-pager').innerHTML = rows.length > PAGE ? `
      <span>${ui.page * PAGE + 1}–${Math.min(rows.length, ui.page * PAGE + PAGE)} of ${rows.length}</span>
      <button type="button" class="dt-icon" data-page="-1" aria-label="Previous page"${ui.page ? '' : ' disabled'}>${licon('chevron-left', 16)}</button>
      <button type="button" class="dt-icon" data-page="1" aria-label="Next page"${ui.page < pages - 1 ? '' : ' disabled'}>${licon('chevron-right', 16)}</button>` : '';
  };
  draw();

  const save = async (key, changes, msg = 'Saved.') => {
    try {
      const out = await postDashboard('/customers/update', { clientName: client, key, changes });
      const c = byKey(key);
      if (c && out.contact) Object.assign(c, out.contact, { lostHint: out.contact.stage === 'talking' && c.lostHint && !('stage' in changes) });
      if (msg) showToast(msg, 'success');
      return true;
    } catch (err) { showToast(err.message, 'error'); return false; }
  };
  const reload = () => renderCustomers(view);

  /* ---- The side sheet: one customer (Component Library's Sheet, right side) ---- */
  const sheet = document.getElementById('cu-sheet');
  const panel = sheet.querySelector('.cu-sheet-panel');
  let lastFocus = null;
  const closeSheet = () => {
    sheet.classList.remove('open');
    setTimeout(() => { sheet.hidden = true; }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 300);
    document.removeEventListener('keydown', onKey);
    if (lastFocus) lastFocus.focus();
  };
  const onKey = (e) => { if (e.key === 'Escape') closeSheet(); };
  const openSheet = (key) => {
    const c = byKey(key);
    if (!c) return;
    lastFocus = document.activeElement;
    panel.innerHTML = `
      <button type="button" class="panel-close" data-close aria-label="Close">×</button>
      <header class="cu-sheet-head">
        <h2 id="cu-sheet-name">${escapeHtml(who(c))}</h2>
        <p class="cu-sub">${escapeHtml(contactLine(c) || (c.handle ? `${LEAD_FOUND[c.handle.split(':')[0]] || 'Message'} name only` : ''))}</p>
        <span class="cu-apps">${appIcons(c, 24)}</span>
      </header>
      <div class="cu-sheet-grid">
        <label class="brief-label">Status${leadPickHtml('stage', c.stage || '', c.name)}</label>
        <label class="brief-label">Found us on${leadPickHtml('found', c.found || '', c.name)}</label>
        <label class="brief-label">Updates
          ${c.stopped ? '<span class="cu-upd is-stop">Do not send (said STOP)</span>' : `<select class="cu-agreed">${Object.entries(AGREED_LABEL).map(([k, v]) => `<option value="${k}"${c.agreed === k ? ' selected' : ''}>${v}</option>`).join('')}</select>`}</label>
        <label class="brief-label">Groups<input type="text" class="brief-input cu-tags" value="${escapeHtml(c.tags.join(', '))}" placeholder="e.g. salon, ipoh"></label>
      </div>
      ${c.topics.length ? `<div class="cu-topics">${c.topics.map((t) => `<span class="chip-btn is-static">${escapeHtml(t)}</span>`).join('')}</div>` : ''}
      <label class="brief-label">Note<textarea class="brief-input cu-note" rows="2" maxlength="500" placeholder="e.g. prefers the 400 ml bottle">${escapeHtml(c.note || '')}</textarea></label>
      <h3 class="cu-sheet-sub">Messages <b>${c.count}</b></h3>
      ${c.messages.length ? `<ol class="cu-msgs">${c.messages.map((m) => `<li><small>${escapeHtml(day(m.at))} · ${escapeHtml(m.channel || '')}${m.topic ? ` · ${escapeHtml(m.topic)}` : ''}${m.status === 'replied' ? ' · Replied' : ''}</small><p>${escapeHtml(m.text)}</p></li>`).join('')}</ol>
        <a class="secondary-btn" href="#/inbox">Open the Inbox</a>` : '<p class="ins-report-meta">No messages yet.</p>'}
      <footer class="cu-sheet-foot">
        ${c.stopped ? '<button type="button" class="link-btn cu-unstop">They asked again</button>' : '<button type="button" class="link-btn cu-stop">Do not send</button>'}
        <button type="button" class="link-btn cu-del">Delete</button>
      </footer>`;
    sheet.hidden = false;
    requestAnimationFrame(() => { sheet.classList.add('open'); panel.focus(); });
    document.addEventListener('keydown', onKey);
    panel.dataset.key = key;
  };
  sheet.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) closeSheet(); });
  panel.addEventListener('change', async (e) => {
    const key = panel.dataset.key;
    const lead = e.target.closest('[data-lead]');
    if (lead) { leadPickPaint(lead); if (await save(key, { [lead.dataset.lead]: lead.value })) draw(); return; }
    if (e.target.closest('.cu-agreed')) { if (await save(key, { agreed: e.target.value })) draw(); return; }
    if (e.target.closest('.cu-tags')) { if (await save(key, { tags: e.target.value })) draw(); return; }
    if (e.target.closest('.cu-note')) save(key, { note: e.target.value });
  });
  panel.addEventListener('click', async (e) => {
    const key = panel.dataset.key;
    if (e.target.closest('.cu-stop')) { if (await save(key, { stopped: true }, 'On the do-not-send list.')) { closeSheet(); reload(); } }
    else if (e.target.closest('.cu-unstop')) { if (await save(key, { stopped: false, agreed: 'yes' }, 'They get updates again.')) { closeSheet(); reload(); } }
    else if (e.target.closest('.cu-del')) {
      const c = byKey(key);
      const ok = await confirmDelete({
        title: 'Delete this customer?', confirmLabel: 'Delete', fields: [{ expect: confirmWord(who(c)) }],
        warnings: ['If they said STOP, deleting them also forgets that. Use Do not send instead to keep them off every broadcast.'],
      });
      if (!ok) return;
      try { await postDashboard('/customers/delete', { clientName: client, key }); showToast('Deleted.', 'success'); closeSheet(); reload(); } catch (err) { showToast(err.message, 'error'); }
    }
  });

  /* ---- The toolbar: search grows from its icon; filter and sort drop down ---- */
  const searchBox = view.querySelector('.dt-search');
  const searchIn = document.getElementById('cu-search');
  document.getElementById('cu-q-btn').addEventListener('click', () => { searchBox.classList.add('is-open'); searchIn.focus(); });
  searchIn.addEventListener('input', () => { ui.q = searchIn.value; ui.page = 0; draw(); });
  searchIn.addEventListener('blur', () => { if (!searchIn.value) searchBox.classList.remove('is-open'); });
  const pops = [...view.querySelectorAll('[data-pop]')];
  const closePops = (except) => pops.forEach((b) => {
    if (b === except) return;
    b.setAttribute('aria-expanded', 'false');
    b.nextElementSibling.hidden = true;
  });
  pops.forEach((b) => b.addEventListener('click', (e) => {
    e.stopPropagation();
    const box = b.nextElementSibling;
    const open = box.hidden;
    closePops(b);
    if (open) box.innerHTML = b.dataset.pop === 'filter' ? filterHtml() : sortHtml();
    box.hidden = !open;
    b.setAttribute('aria-expanded', String(open));
    if (open) { const first = box.querySelector('input, button'); if (first) first.focus(); }
  }));
  const outside = (e) => { if (!document.body.contains(body)) { document.removeEventListener('click', outside); return; } if (!e.target.closest('.dt-menu')) closePops(); };
  document.addEventListener('click', outside);
  view.addEventListener('keydown', (e) => { if (e.key === 'Escape' && pops.some((b) => b.getAttribute('aria-expanded') === 'true')) { closePops(); e.stopPropagation(); } });
  view.querySelector('[data-pop-box="filter"]').addEventListener('change', (e) => {
    const g = e.target.dataset.f;
    if (!g) return;
    if (g === 'hint') ui.hint = e.target.value;
    else ui[g] = [...view.querySelectorAll(`[data-pop-box="filter"] input[data-f="${g}"]:checked`)].map((x) => x.value);
    ui.page = 0;
    draw();
  });
  view.querySelector('[data-pop-box="filter"]').addEventListener('click', (e) => {
    if (!e.target.closest('[data-clear]')) return;
    Object.assign(ui, { status: [], apps: [], updates: [], hint: '', page: 0 });
    e.currentTarget.innerHTML = filterHtml();
    draw();
  });
  view.querySelector('[data-pop-box="sort"]').addEventListener('click', (e) => {
    const b = e.target.closest('[data-sort]');
    if (!b) return;
    if (ui.sort === b.dataset.sort) ui.dir = -ui.dir;
    else { ui.sort = b.dataset.sort; ui.dir = b.dataset.sort === 'name' || b.dataset.sort === 'status' ? 1 : -1; }
    e.currentTarget.innerHTML = sortHtml();
    draw();
  });
  document.getElementById('cu-chips').addEventListener('click', (e) => {
    const b = e.target.closest('[data-chip]');
    if (!b) return;
    const g = b.dataset.chip;
    if (g === 'hint') ui.hint = ''; else ui[g] = ui[g].filter((k) => k !== b.dataset.v);
    ui.page = 0;
    draw();
  });
  document.getElementById('cu-pager').addEventListener('click', (e) => {
    const b = e.target.closest('[data-page]');
    if (!b) return;
    ui.page += Number(b.dataset.page);
    draw();
    view.querySelector('.dt-scroll').scrollTop = 0;
  });
  // Download what is on screen (after the filters), as CSV. A cell that
  // starts like a formula is quoted so a spreadsheet does not run it.
  document.getElementById('cu-csv').addEventListener('click', () => {
    const cell = (v) => { let s = String(v == null ? '' : v); if (/^[=+\-@]/.test(s)) s = `'${s}`; return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
    const rows = sorted(kept()).map((c) => [c.name, c.phone ? `+${c.phone}` : '', c.email, c.apps.map((a) => LEAD_FOUND[a] || a).join(' '), LEAD_STAGES[c.stage] || '', c.tags.join(', '), c.lastAt ? c.lastAt.slice(0, 10) : '', updatesText(c)]);
    const csv = [['Name', 'Phone', 'Email', 'Apps', 'Status', 'Groups', 'Last message', 'Updates'], ...rows].map((r) => r.map(cell).join(',')).join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([`﻿${csv}`], { type: 'text/csv' }));
    a.download = `customers-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });

  /* ---- The rows ---- */
  body.addEventListener('change', async (e) => {
    const lead = e.target.closest('[data-lead]');
    if (!lead) return;
    leadPickPaint(lead);
    if (await save(lead.closest('tr').dataset.key, { stage: lead.value })) draw();
  });
  body.addEventListener('click', async (e) => {
    const tr = e.target.closest('tr[data-key]');
    if (!tr) return;
    const key = tr.dataset.key;
    if (e.target.closest('.cu-lost')) { if (await save(key, { stage: 'lost' }, 'Marked Lost.')) { byKey(key).lostHint = false; draw(); } return; }
    if (e.target.closest('.cu-bought')) { if (await save(key, { stage: 'bought' }, 'Marked Bought.')) { byKey(key).boughtHint = ''; draw(); } return; }
    if (e.target.closest('.cu-merge')) {
      const c = byKey(key);
      try {
        await postDashboard('/customers/merge', { clientName: client, keep: c.mergeWith, other: key });
        showToast('Merged into one customer.', 'success');
        reload();
      } catch (err) { showToast(err.message, 'error'); }
      return;
    }
    if (e.target.closest('select, button, a, input')) return;
    openSheet(key);
  });
  body.addEventListener('keydown', (e) => {
    const tr = e.target.closest('tr[data-key]');
    if (tr && e.target === tr && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openSheet(tr.dataset.key); }
  });

  /* ---- Add and Import open over the page ---- */
  document.getElementById('cu-add-open').addEventListener('click', () => {
    const mdl = openModal({
      title: 'Add customer', size: 'md',
      html: `<form id="cu-add" class="cu-add-form">
        <label class="brief-label">Name<input type="text" class="brief-input" id="cu-name" maxlength="100" autocomplete="off"></label>
        <label class="brief-label">Phone<input type="tel" class="brief-input" id="cu-phone" placeholder="e.g. 012-345 6789"></label>
        <label class="brief-label">Email<input type="email" class="brief-input" id="cu-email"></label>
        <label class="brief-label">Groups<input type="text" class="brief-input" id="cu-tags" placeholder="e.g. salon, ipoh"></label>
        <label class="app-toggle"><input type="checkbox" id="cu-agreed"> <span>They agreed to get updates from us</span></label>
        <div class="modal-acts"><button type="submit" class="run-btn">Add</button></div>
      </form>`,
    });
    const form = mdl.body.querySelector('#cu-add');
    mdl.body.querySelector('#cu-name').focus();
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const v = (id) => mdl.body.querySelector(`#${id}`).value.trim();
      try {
        await postDashboard('/customers/add', { clientName: client, contact: { name: v('cu-name'), phone: v('cu-phone'), email: v('cu-email'), tags: v('cu-tags'), agreed: mdl.body.querySelector('#cu-agreed').checked ? 'yes' : 'unknown' } });
        showToast('Added.', 'success');
        mdl.close();
        reload();
      } catch (err) { showToast(err.message, 'error'); }
    });
  });
  document.getElementById('cu-imp').addEventListener('click', () => {
    const mdl = openModal({ title: 'Import customers', size: 'lg', html: '<div id="cu-imp-panel"></div>' });
    customerImport(mdl.body.querySelector('#cu-imp-panel'), client, () => { mdl.close(); reload(); });
  });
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
    const opt = () => ({ clientName: client, fileName: file.name, rows: sheet.rows, header, map, allAgreed: steps.querySelector('#cu-all').checked, overwrite: steps.querySelector('#cu-over').checked });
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
          showToast(`Imported: ${r.added} new, ${r.updated} updated${r.toFix ? `; ${r.toFix} with no phone or email kept in Rows to fix` : r.skipped ? `, ${r.skipped} skipped` : ''}.`, 'success');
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

// renderInbox: inbox-view.js (each app in its own look).

/* ---------- Edit my profile ---------- */

// Jump within a page without touching the hash (the router owns it).
document.addEventListener('click', (e) => {
  const j = e.target.closest('[data-jump]');
  if (!j) return;
  const el = document.getElementById(j.dataset.jump);
  if (el) { e.preventDefault(); el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
});

/* ---- Brand profile versions (brand-versions.js) ----
 * After DLMI Spare Parts' procedures library: each save is a numbered
 * version that goes live at once; each shows what changed, line by line. */
function lineDiff(a, b) {
  const A = String(a || '').split('\n'); const B = String(b || '').split('\n');
  const n = A.length; const m = B.length;
  if (n * m > 400000) return [...A.map((x) => ['-', x]), ...B.map((x) => ['+', x])];
  const L = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = A[i] === B[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const out = []; let i = 0; let j = 0;
  while (i < n && j < m) {
    if (A[i] === B[j]) { out.push([' ', A[i]]); i++; j++; } else if (L[i + 1][j] >= L[i][j + 1]) out.push(['-', A[i++]]); else out.push(['+', B[j++]]);
  }
  while (i < n) out.push(['-', A[i++]]);
  while (j < m) out.push(['+', B[j++]]);
  return out;
}
function diffHtml(before, after) {
  const rows = lineDiff(before, after).filter(([k, x]) => k !== ' ' || x.trim());
  const changed = rows.filter(([k]) => k !== ' ');
  if (!changed.length) return '<p class="ins-report-meta">No change.</p>';
  return `<ol class="pf-diff">${rows.map(([k, x]) => (k === ' ' ? '' : `<li class="${k === '+' ? 'is-add' : 'is-del'}"><span aria-hidden="true">${k}</span>${escapeHtml(x) || '&nbsp;'}</li>`)).join('')}</ol>`;
}
const whoShort = (by) => String(by || '').replace(/^owner \(dashboard\)$/i, 'You').replace(/,\s*signed off$/i, '');
async function renderBrandVersions(client, liveText) {
  const list = document.getElementById('pf-version-list');
  if (!list) return;
  let versions = [];
  try { versions = (await fetchJson(`/profile/versions?client=${encodeURIComponent(client)}`)).versions; } catch (err) { list.innerHTML = `<p class="ins-report-meta">${escapeHtml(err.message)}</p>`; return; }
  if (!list.isConnected) return;
  if (!versions.length) { list.innerHTML = '<p class="ins-report-meta">No changes saved yet. Each save becomes a version here.</p>'; return; }
  const LABEL = { approved: ['Used before', 'off'], rejected: ['Not used', 'off'], replaced: ['Not used', 'off'] };
  list.innerHTML = `<ol class="pf-versions">${versions.map((v, i) => {
    const [label, tone] = v.live ? ['In use', 'good'] : LABEL[v.status] || [v.status, 'off'];
    const prev = versions.slice(i + 1).find((x) => x.status === 'approved' || x.live);
    const day = v.at ? new Date(v.at).toLocaleDateString('en-MY', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Before versions';
    return `<li><details><summary><b>Version ${v.version}</b><span class="post-state is-${tone}">${label}</span><small>${escapeHtml(day)}${v.by ? ` · ${escapeHtml(whoShort(v.by))}` : ''}</small></summary>
      ${prev ? diffHtml(prev.text, v.text) : `<pre class="pf-version-text">${escapeHtml(v.text)}</pre>`}</details></li>`;
  }).join('')}</ol>`;
}

async function renderProfile(view) {
  view.innerHTML = `<div class="empty-state">Loading profile...</div>`;
  const client = state.activeClient;
  const profile = await fetchJson(`/profile?client=${encodeURIComponent(client)}`);
  let savedText = profile.brandMd.trim();

  view.innerHTML = `
    ${businessTabs('/profile')}
    <div class="page-head">
      <div>
        <h1 class="page-title">Brand profile</h1>
      </div>
    </div>
    <nav class="jump-chips" aria-label="On this page">
      <button type="button" class="chip-btn" data-jump="pf-voice">${licon('audio-lines', 15)} Voice</button>
      <a class="chip-btn" href="#/shop">${licon('store', 15)} Shop</a>
      <button type="button" class="chip-btn" data-jump="pf-ai">${licon('sparkles', 15)} Improve with AI</button>
      <button type="button" class="chip-btn" data-jump="pf-versions">${licon('history', 15)} Versions</button>
    </nav>
    <div class="onboard-form profile-form">
      <div class="onboard-section onboard-review" id="pf-voice">
        <h2 id="pf-brand-title">${licon('audio-lines', 20)} How your business sounds</h2>
        ${aboutDropHtml('pf-about')}
        <div class="brand-card" id="pf-brand-card"></div>
        <div class="onboard-actions">
          <button type="button" class="run-btn" id="pf-save" disabled>${licon('check', 16)} Save</button>
          <button type="button" class="secondary-btn" id="pf-reset" disabled>${licon('undo-2', 16)} Undo</button>
        </div>
      </div>

      <div class="onboard-section" id="pf-ai">
        <h2>${licon('sparkles', 20)} Improve with AI</h2>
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

      <div class="onboard-section" id="pf-logo"></div>

      <div class="onboard-section" id="pf-versions">
        <h2>${licon('history', 20)} Versions</h2>
        <div id="pf-version-list"><p class="ins-report-meta">Loading…</p></div>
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

  renderBrandVersions(client, savedText);
  if (typeof renderLogoCard === 'function') renderLogoCard(document.getElementById('pf-logo'));

  // The profile text on the page: changed by ticked facts or an AI
  // suggestion, and kept only when the owner clicks Save.
  const editor = { value: savedText };
  const saveBtn = document.getElementById('pf-save');
  const resetBtn = document.getElementById('pf-reset');
  const syncDirty = () => {
    const dirty = editor.value.trim() !== savedText;
    saveBtn.disabled = !dirty;
    resetBtn.disabled = !dirty;
    document.getElementById('pf-brand-card').innerHTML = brandCardHtml(editor.value);
  };
  syncDirty();

  // Files or the website: ticked facts go into the text above (saved with
  // Save), ticked items straight into the Shop.
  const readKey = `${client}|about`;
  wireAboutDrop(view, 'pf-about', {
    upload: async (f) => (await postDashboard('/files/upload', { clientName: client, name: f.name, data: await readFileBase64(f) })).file.id,
    run: { key: readKey, url: '/profile/read', body: { clientName: client }, client, href: '#/profile' },
    onRead: (r, box) => {
      box.innerHTML = aboutFindingsHtml(r, { button: 'Add to my profile and Shop' });
      box.querySelector('.about-x').addEventListener('click', () => { RUNS.clear(readKey); box.innerHTML = ''; });
      box.querySelector('.about-use').addEventListener('click', async () => {
        const pick = aboutPicked(box, r);
        if (!pick.facts.length && !pick.items.length) { showToast('Tick at least one line.', 'error'); return; }
        const said = [];
        if (pick.items.length) {
          try {
            const s = await postDashboard('/shop/items/save', { clientName: client, items: pick.items });
            if (typeof SHOP_CACHE !== 'undefined') delete SHOP_CACHE[client];
            said.push(`${s.added || 0} added to your Shop${s.updated ? `, ${s.updated} updated` : ''}${s.photos ? ` with ${s.photos} ${s.photos === 1 ? 'photo' : 'photos'}` : ''}${s.photosFailed ? ` (${s.photosFailed} ${s.photosFailed === 1 ? 'photo' : 'photos'} could not be downloaded)` : ''}`);
          } catch (err) { showToast(err.message, 'error'); return; }
        }
        if (pick.facts.length) {
          editor.value = addFactsToBrand(editor.value, pick.facts);
          syncDirty();
          said.push(saveBtn.disabled ? 'your profile already says these' : 'facts added below: read them, then click Save');
        }
        RUNS.clear(readKey);
        box.innerHTML = '';
        showToast(`${said.join('; ')}.`.replace(/^./, (c) => c.toUpperCase()), 'success');
        document.getElementById('pf-brand-card').scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    },
  });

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
      renderBrandVersions(client, profile.brandMd.trim());
      refreshMenuCounts();
    } catch (err) {
      showToast(err.message || 'Something went wrong.', 'error');
      syncDirty();
    }
  });

  document.getElementById('pf-refine').addEventListener('click', () => {
    const likedExample = document.getElementById('pf-liked').value.trim();
    const dislikedExample = document.getElementById('pf-disliked').value.trim();
    const notes = document.getElementById('pf-notes').value.trim();
    if (!likedExample && !dislikedExample && !notes) {
      showToast('Add a post you liked or disliked, or say what you want to change.', 'error');
      return;
    }
    RUNS.start({
      key: refineKey, label: 'Improving your brand profile', href: '#/profile', client, keep: true,
      url: '/profile/refine', body: { clientName: client, brandMd: editor.value, likedExample, dislikedExample, notes },
      meta: { likedExample, dislikedExample, notes },
    });
  });
  const refineKey = `${client}|refine`;
  const refineBusy = (on) => {
    document.getElementById('pf-refine').disabled = on;
    document.getElementById('pf-refine').classList.toggle('pulsing', on);
    document.getElementById('pf-loading').hidden = !on;
  };
  RUNS.bind(refineKey, document.getElementById('pf-refine'), {
    busy: (run) => {
      document.getElementById('pf-liked').value = run.meta.likedExample;
      document.getElementById('pf-disliked').value = run.meta.dislikedExample;
      document.getElementById('pf-notes').value = run.meta.notes;
      refineBusy(true);
    },
    idle: () => refineBusy(false),
    done: (data) => {
      document.getElementById('pf-summary').textContent = data.summary || 'No summary.';
      document.getElementById('pf-suggested').value = data.brandMd;
      document.getElementById('pf-suggestion').hidden = false;
      document.getElementById('pf-suggestion').scrollIntoView({ behavior: 'smooth' });
    },
    fail: (err) => showToast(err.message || 'Could not suggest changes.', 'error'),
  });

  document.getElementById('pf-use').addEventListener('click', () => {
    editor.value = document.getElementById('pf-suggested').value.trim();
    RUNS.clear(refineKey);
    document.getElementById('pf-suggestion').hidden = true;
    syncDirty();
    document.getElementById('pf-brand-card').scrollIntoView({ behavior: 'smooth' });
    showToast('Suggestion put into your profile. Read it, then click Save profile.', 'success');
  });

  document.getElementById('pf-discard').addEventListener('click', () => {
    RUNS.clear(refineKey);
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
  state.panelRunKey = '';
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
    if (canUse.length) parts.push(`Can also read ${names(canUse)}: switch ${canUse.length > 1 ? 'them' : 'it'} on for ${escapeHtml(business)} with Connected apps in the menu.`);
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
  // One run per tool and what it was opened for: shown again if it is still
  // going, or finished while the panel was closed.
  state.panelRunKey = [state.activeClient, 'tool', skill.skillName, opts.taskId || '', opts.brief || '', opts.reference || ''].join('|');
  bindPanelRun(state.panelRunKey);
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
// not its labels and notes, which stay in the saved draft (splitPostText).
function showPanelDraftText(body) {
  panelDraft.split = splitPostText(body);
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

const panelIsOpen = () => document.getElementById('skill-overlay').classList.contains('open');

// Shows this tool's run in the panel: still writing, or the draft it wrote.
// Closing the panel or opening another page never stops a run; opening the
// tool again (or Open in the list at the bottom right) shows it here.
function bindPanelRun(key) {
  const $ = (id) => document.getElementById(id);
  let ticker = null;
  RUNS.bind(key, () => panelIsOpen() && state.panelRunKey === key, {
    busy: (run) => {
      const runBtn = $('panel-run');
      runBtn.disabled = true;
      runBtn.textContent = 'Writing...';
      runBtn.classList.add('pulsing');
      $('panel-loading').hidden = false;
      $('panel-error').hidden = true;
      $('panel-output').hidden = true;
      resetPanelDraft();
      if (run.meta && run.meta.brief) $('panel-brief').value = run.meta.brief;
      // What's happening, in plain words, and how long it has been going.
      const tick = () => {
        const secs = Math.round((Date.now() - run.startedAt) / 1000);
        $('panel-loading-text').textContent = secs < 60 ? 'Writing your draft' : 'Still writing. You can close this and carry on';
        $('panel-loading-time').textContent = `${secs} s`;
      };
      $('panel-steps').innerHTML = RUNS.stepsHtml(run);
      tick();
      clearInterval(ticker);
      ticker = setInterval(() => { if (state.panelRunKey === key && RUNS.running(key)) tick(); else clearInterval(ticker); }, 1000);
    },
    idle: () => {
      clearInterval(ticker);
      $('panel-loading').hidden = true;
      $('panel-steps').innerHTML = '';
      const runBtn = $('panel-run');
      runBtn.disabled = false;
      runBtn.textContent = 'Run';
      runBtn.classList.remove('pulsing');
    },
    done: async (data, { late, run }) => {
      const myToken = ++runToken;
      const isCurrentToken = (t) => t === runToken;
      const skillName = activeSkill.skillName;
      if (late && run.meta && run.meta.brief) $('panel-brief').value = run.meta.brief;
      $('panel-error').hidden = true;
      $('panel-output').hidden = false;
      panelDraft.filename = data.filename || '';
      renderAppCalls($('panel-output-apps'), data.appCalls);
      const text = showPanelDraftText(data.output);
      if (late) $('panel-output-text').value = text;
      else {
        setPanelBusy(true);
        await typewrite($('panel-output-text'), text, myToken, isCurrentToken);
        if (!isCurrentToken(myToken)) return;
        setPanelBusy(false);
      }
      panelDraft.make = Array.isArray(data.make) ? data.make : [];
      renderMakeCards(skillName, panelDraft.filename);
      renderNeedFill();
      renderNextSteps(skillName, panelDraft.filename);
      if (!late) showToast('Draft written. It\'s saved in All drafts.', 'success');
      onDraftWritten();
    },
    fail: (err, { run }) => {
      // Shown in the panel, next to Try again; the brief is still in the box.
      if (run.meta && run.meta.brief) $('panel-brief').value = run.meta.brief;
      $('panel-error-text').textContent = err.message || 'Something went wrong. Nothing was saved. Please try again.';
      $('panel-error').hidden = false;
    },
  });
}

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('panel-run').addEventListener('click', () => {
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

    runToken += 1; // a draft still being typed out stops here
    RUNS.start({
      key: state.panelRunKey,
      label: toLabel(activeSkill.skillName),
      detail: state.panelTaskTopic || brief.slice(0, 60),
      href: '#/history',
      client: state.activeClient,
      url: '/run-skill',
      body: {
        skillName: activeSkill.skillName, brief, clientName: state.activeClient,
        referenceFile: document.getElementById('panel-reference').value, taskId: panelTaskId(),
        files: (state.panelFiles || []).filter((f) => f.id).map((f) => f.id),
      },
      meta: { brief, panel: { skillName: activeSkill.skillName, opts: state.panelOpts || {} } },
    });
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

  const reviseInPanel = () => {
    const notesInput = document.getElementById('panel-revise-notes');
    const notes = notesInput.value.trim();
    if (!notes) { showToast('Say what you want changed first.', 'error'); return; }
    if (!panelDraft.filename) { showToast('This draft was not saved, so it can\'t be changed here.', 'error'); return; }
    const editor = document.getElementById('panel-output-text');
    const loading = document.getElementById('panel-revise-loading');
    const file = panelDraft.filename;
    const key = rewriteKey(file);
    RUNS.bind(key, () => panelIsOpen() && panelDraft.filename === file, {
      busy: () => { setPanelBusy(true); loading.hidden = false; },
      idle: () => { setPanelBusy(false); loading.hidden = true; },
      done: (data) => {
        editor.value = showPanelDraftText(String(data.revised || '').trim());
        renderNeedFill();
        panelDraft.notes.push(notes);
        notesInput.value = '';
        document.getElementById('panel-revise').hidden = true;
        if (panelDraft.stage === 'ready') setPanelStage('draft');
        showToast('Rewritten. Check it, then click Use this.', 'success');
      },
      fail: (err) => showToast(err.message || 'Something went wrong.', 'error'),
    });
    startRewrite(key, file, { notes, currentText: panelFullText() });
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
      RUNS.clear(rewriteKey(panelDraft.filename));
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
// Tabs (12 Dec 2026, for a marketing team): Overview first, then every
// post, customers, competitors and trends; Sales and Ad results are their
// own pages, reached from the same tab strip.
// 15 Dec 2026: Overview, Posts and Customer topics are one page with three
// sections (the owner's choice); the old tab names open their section.
const INS_TABS = [
  ['numbers', 'chart', 'Overview'],
  ['competitors', 'eye', 'Competitors'],
  ['trends', 'trending', 'Trends'],
];
const INS_PERIODS = [['last_7', 'Last 7 days'], ['last_30', 'Last 30 days'], ['this_month', 'This month'], ['last_month', 'Last month'], ['this_quarter', 'This quarter'], ['custom', 'Custom range']];
const INS_RANGE_KEYS = ['period', 'since', 'until', 'compare', 'cSince', 'cUntil'];

function insightsQuery() {
  if (!state.insQuery) state.insQuery = { period: 'last_7', since: '', until: '', compare: 'previous', cSince: '', cUntil: '' };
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
  // Living Charts layout: no y axis or grid lines (the exact numbers are in
  // the hover and under Show the numbers); a line runs edge to edge.
  const line = data.kind === 'line';
  const W = Math.round(Math.max(300, Math.min(1200, width))); const H = W < 480 ? 210 : 260; const L = line ? 6 : 4; const R = line ? 6 : 4; const T = 14; const B = 28;
  const pw = W - L - R; const ph = H - T - B;
  const max = Math.max(...series.flatMap((s) => s.values.filter((v) => v !== null)));
  const { top } = niceScale(max);
  const y = (v) => T + ph - (v / top) * ph;
  const band = pw / xs.length;
  const cx = line ? (i) => (xs.length > 1 ? L + (pw * i) / (xs.length - 1) : L + pw / 2) : (i) => L + band * i + band / 2;
  const every = Math.ceil(xs.length / Math.max(2, Math.floor(pw / 70)));
  const xLabels = xs.map((x, i) => {
    if (i % every) return '';
    // The first and last labels sit inside the card, not half off it.
    const anchor = line && xs.length > 1 && i === 0 ? 'start' : line && i === xs.length - 1 ? 'end' : 'middle';
    return `<text x="${cx(i)}" y="${H - 8}" class="ic-tick lv-x" data-i="${i}" text-anchor="${anchor}">${escapeHtml(shortX(x))}</text>`;
  }).join('');
  // Living Charts (Component Library): the first line gets a soft fill and
  // a light that travels it; points breathe one after another; bars get a
  // sweeping shimmer. Every mark rests at its real value.
  const id = `ic${Math.random().toString(36).slice(2, 8)}`;
  const tops = xs.map(() => T + ph);
  let marks = '';
  let glow = '';
  let fills = '';
  if (data.kind === 'line') {
    series.forEach((s) => {
      const pts = s.values.map((v, i) => (v === null ? null : [cx(i), y(v)]));
      pts.forEach((p, i) => { if (p) tops[i] = Math.min(tops[i], p[1]); });
      const d = CHARTS.pathOf(pts);
      if (!s.i && xs.length > 1) {
        // The fill only under a run with no gaps, from the first point to the last.
        const run = pts.filter(Boolean);
        if (run.length === pts.length) fills += `<path class="ic-area" d="${d} L${run[run.length - 1][0].toFixed(1)} ${T + ph} L${run[0][0].toFixed(1)} ${T + ph} Z" fill="url(#${id}-fill)"/>`;
      }
      marks += `<path d="${d}" class="ic-line lv-base ic-s${s.i + 1}${s.i ? ' ic-dash' : ''}"/>`;
      if (!s.i) glow += `<path d="${d}" class="ic-line lv-halo ic-s1"/><path d="${d}" class="ic-line lv-core ic-s1"/>`;
      if (xs.length <= 45) marks += pts.map((p, i) => (p ? `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${xs.length > 20 ? 3 : 4.5}" class="ic-dot lv-pt ic-s${s.i + 1}" data-i="${i}" style="--i:${i % 16}"/>` : '')).join('');
    });
  } else {
    const n = series.length;
    const bw = Math.max(3, Math.min(64, (band * 0.72 - (n - 1) * 4) / n));
    series.forEach((s, k) => {
      s.values.forEach((v, i) => {
        if (v === null || v <= 0) return;
        const x0 = cx(i) - (n * bw + (n - 1) * 4) / 2 + k * (bw + 4);
        const y0 = y(v); const h = T + ph - y0; const r = Math.min(7, h, bw / 2);
        tops[i] = Math.min(tops[i], y0);
        const d = `M${x0},${T + ph}V${y0 + r}Q${x0},${y0} ${x0 + r},${y0}H${x0 + bw - r}Q${x0 + bw},${y0} ${x0 + bw},${y0 + r}V${T + ph}Z`;
        marks += `<g class="ch-bar-g" style="--i:${i % 24}"><path class="ic-bar ic-s${s.i + 1}" data-i="${i}" d="${d}" style="fill:url(#${id}-b${s.i + 1})"/></g>`;
        glow += `<path class="lv-bar-lit" d="${d}" fill="#fff"/>`;
      });
    });
  }
  const defs = `<defs>
    <linearGradient id="${id}-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--series-1)" stop-opacity="0.42"/><stop offset="1" stop-color="var(--series-1)" stop-opacity="0.03"/></linearGradient>
    ${[1, 2, 3].map((k) => `<linearGradient id="${id}-b${k}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--series-${k})" stop-opacity="0.92"/><stop offset="1" stop-color="var(--series-${k})" stop-opacity="0.32"/></linearGradient>`).join('')}
    ${CHARTS.sweepDefs(id, W, H, data.kind === 'line' ? {} : { frac: 0.3, dur: 3.6 })}</defs>`;
  const glowLayer = glow ? `<g class="lv-glow${data.kind === 'line' ? '' : ' lv-shimmer'}" mask="url(#${id}-sm)">${glow}</g>` : '';
  const svg = `<svg viewBox="0 0 ${W} ${H}" class="ic-svg" role="img" aria-label="${escapeHtml(data.title)}">
    ${defs}${line ? '' : `<line x1="${L}" x2="${W - R}" y1="${T + ph}" y2="${T + ph}" class="ic-axis"/>`}${xLabels}
    <line class="ic-cross lv-cross" x1="0" x2="0" y1="${T}" y2="${T + ph}" visibility="hidden"/>${fills}${marks}${glowLayer}</svg>`;
  return { svg, series, xs, cx, W, H, tops };
}

function insightTableHtml(data) {
  return `<div class="ic-table-wrap"><table class="ic-table"><thead><tr>${data.columns.map((c) => `<th scope="col">${escapeHtml(c)}</th>`).join('')}</tr></thead>
    <tbody>${data.rows.map((r) => `<tr>${r.map((c, i) => `<td${i && parseNum(c) !== null ? ' class="num"' : ''}>${escapeHtml(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
    ${data.truncated ? '<p class="ic-note">Showing the first 200 rows.</p>' : ''}`;
}

// Draws one chart card (title, legend, chart with hover, the numbers as a
// table) into el. xLabel: how the hover names a point (e.g. the compare
// range's day for the second line).
function drawInsightChart(el, data, { sub = '', foot = '', tipLabel, showTotal = true } = {}) {
  const head = `<div class="ic-head"><h3 class="ic-title">${escapeHtml(data.title)}</h3></div>`;
  if (!data.rows.length) { el.innerHTML = `${head}<p class="ic-note">No rows yet.</p>${foot}`; return; }
  const chart = insightChartSvg(data, el.clientWidth - 24);
  if (!chart) { el.innerHTML = `${head}<p class="ic-note">These columns have no numbers to chart, so here they are as a table.</p>${insightTableHtml(data)}${foot}`; return; }
  const legend = chart.series.length > 1
    ? `<ul class="ic-legend">${chart.series.map((s) => `<li><span class="ic-key ic-s${s.i + 1}${data.kind === 'line' ? ' line' : ''}${s.i && data.kind === 'line' ? ' dash' : ''}"></span>${escapeHtml(s.name)}</li>`).join('')}</ul>` : '';
  const subLine = sub || (chart.series.length === 1 ? `${chart.series[0].name} by ${prettyCol(data.columns[0]).toLowerCase()}` : '');
  // Living Charts card head: the title small, the range's total large, the
  // change against the compare range in the corner. The total is the sum
  // of the rows the server counted; nothing new is made up.
  const sum = (s) => (s && s.values.some((x) => x !== null) ? s.values.reduce((a, x) => a + (x || 0), 0) : null);
  const total = showTotal ? sum(chart.series[0]) : null;
  const before = showTotal && tipLabel && chart.series[1] ? sum(chart.series[1]) : null;
  const top = `<div class="lv-card-head"><div><h3 class="ic-title lv-eyebrow">${escapeHtml(data.title)}</h3>${total !== null ? `<div class="lv-total">${escapeHtml(fmtNum(total))}</div>` : ''}</div>${total !== null && before !== null ? `<div class="lv-change">${changePill(total, before, 'up')}</div>` : ''}</div>`;
  // Hover (charts.js): the crosshair snaps to the nearest day and one
  // tooltip lists every series there, gliding from day to day.
  const tips = chart.xs.map((x, i) => CHARTS.tipHtml(tipLabel ? tipLabel(i) : shortX(x),
    chart.series.map((s) => ({ name: s.name, color: `var(--series-${s.i + 1})`, value: fmtNum(s.values[i]) }))));
  el.classList.add('lv-card', `lv-card-${data.kind}`);
  el.innerHTML = `${top}
    ${subLine ? `<p class="ic-sub">${escapeHtml(subLine)}</p>` : ''}
    ${legend}
    <div class="ic-plot lv-plot" ${CHARTS.plotAttrs({ w: chart.W, h: chart.H, xs: chart.xs.map((_, i) => chart.cx(i)), ys: chart.tops, tips })}>${chart.svg}<div class="lv-tip" hidden></div></div>
    <details class="ic-numbers"><summary>Show the numbers</summary>${insightTableHtml(data)}</details>
    ${foot}`;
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
  // A past report's columns may be levels (followers), not counts: no total.
  drawInsightChart(el, data, { foot, showTotal: false });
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
        <div><h3 class="ic-title">What this means</h3></div>
        <button type="button" class="secondary-btn" data-note-run>${saved ? 'Write it again' : 'Write the note'}</button>
      </div>
      <div class="ins-note-body">${saved ? `<div class="ins-body">${findingsHtml(saved.output)}</div><p class="ins-report-meta">Written ${escapeHtml(formatTimestamp(saved.at))} · kept under Past reports.</p>` : ''}</div>
    </section>`;
}
function bindInsNote(root, tab) {
  const box = root.querySelector('.ins-note');
  if (!box) return;
  const btn = box.querySelector('[data-note-run]');
  // One note per tab and range, so a note never lands under other numbers.
  const client = state.activeClient;
  const noteKey = `${client}|${tab}|${JSON.stringify(insRangeBody())}`;
  const key = `${client}|note|${tab}|${JSON.stringify(insRangeBody())}`;
  btn.addEventListener('click', () => RUNS.start({
    key, label: 'Writing a note on your numbers', detail: (INS_TABS.find(([t]) => t === tab) || [])[2] || '',
    href: `#/insights?tab=${tab}`, client, url: '/dash/note', body: { clientName: client, tab, ...insRangeBody() },
    meta: { insQuery: { ...insightsQuery() } },
  }));
  RUNS.bind(key, box, {
    busy: () => {
      btn.disabled = true;
      btn.textContent = 'Writing…';
      box.querySelector('.ins-note-body').innerHTML = '<p class="ic-note">Reading the numbers on this page. This takes about a minute. You can open other pages meanwhile.</p>';
    },
    idle: () => { btn.disabled = false; },
    done: (out) => {
      state.insNotes = state.insNotes || {};
      state.insNotes[noteKey] = { output: out.output, at: Date.now() };
      box.querySelector('.ins-note-body').innerHTML = `<div class="ins-body">${findingsHtml(out.output)}</div><p class="ins-report-meta">Written just now · kept under Past reports.</p>`;
      btn.textContent = 'Write it again';
    },
    fail: (err) => {
      box.querySelector('.ins-note-body').innerHTML = `<p class="ic-error">${escapeHtml(err.message)}</p>`;
      btn.textContent = 'Try again';
    },
  });
}

/* ---------- Insights page ---------- */

async function renderInsights(view) {
  const params = new URLSearchParams(location.hash.split('?')[1] || '');
  const open = params.get('open');
  const asked = params.get('tab');
  if (INS_TABS.some(([t]) => t === asked)) state.insTab = asked;
  // The old Posts, Post campaigns and Customer topics tabs: their section.
  const SECTION = { posts: 'ins-sec-posts', campaigns: 'ins-sec-posts', customers: 'ins-sec-topics' };
  if (SECTION[asked]) { state.insTab = 'numbers'; state.insJump = SECTION[asked]; }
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
      <h1>${escapeHtml((INS_TABS.find(([t]) => t === tab) || [])[2] || 'Insights')}</h1>
    </div>
    <div class="ins-tabs filter-tabs" role="tablist" aria-label="Insights">
      ${INS_TABS.map(([t, ic, label]) => `<button type="button" role="tab" class="filter-tab ins-tab${t === tab ? ' active' : ''}" aria-selected="${t === tab}" data-tab="${t}">${icon(ic, 15)}<span>${label}</span></button>`).join('')}
    </div>
    ${ranged ? insRangeBarHtml(q) : ''}
    <div id="ins-body" role="tabpanel"><div class="empty-state">Loading...</div></div>
    ${insPastReportsHtml(reports, open)}`;
  view.querySelectorAll('button.ins-tab').forEach((b) => b.addEventListener('click', () => {
    state.insTab = b.dataset.tab;
    if (params.get('tab') || open) history.replaceState(null, '', '#/insights');
    renderInsights(view);
  }));
  if (ranged) bindInsRangeBar(view, () => renderInsights(view));
  bindPastReports(view);
  const body = view.querySelector('#ins-body');
  if (ranged && insNeedsDates(q)) {
    body.innerHTML = '<div class="empty-state">Pick the dates, then Apply.</div>';
  } else if (tab === 'numbers') await renderInsOverview(body);
  else if (tab === 'competitors') await renderInsCompetitors(body);
  else renderInsTrends(body, reports, open);
  const target = open && view.querySelector('.ins-report.is-open');
  if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/* Shared pieces of every Insights tab, in the same order on each:
   filter chips → number cards → main chart → ranked lists →
   What to do next → details → the note. */

// A number card: the number, its change as a badge and what it was before.
// "No numbers yet" instead of 0 when there were none. Only the few numbers a
// team must see get a card (at most 4 a tab); the rest are in charts and
// tables. No trend lines (12 Dec 2026: bars, donuts and tables only).
function insKpi({ label, pair, fmt = NUM, better = 'up', sub = '' }) {
  const none = pair.now === null || pair.now === undefined;
  const hasBefore = !none && pair.before !== null && pair.before !== undefined;
  const meta = none ? (sub || 'No numbers yet') : [hasBefore ? `${fmt(pair.before)} before` : '', sub].filter(Boolean).join(' · ');
  return `
    <div class="kpi ins-kpi${none ? ' is-none' : ''}">
      <div class="l">${label}</div>
      <div class="ins-kpi-row"><span class="n">${none ? '–' : fmt(pair.now)}</span>${hasBefore ? changePill(pair.now, pair.before, better) : ''}</div>
      ${meta ? `<div class="t">${meta}</div>` : ''}
    </div>`;
}
const PCT1 = (v) => (v === null || v === undefined ? '–' : `${Number(v).toLocaleString('en-MY', { maximumFractionDigits: 1 })}%`);
const HOURS = (h) => (h === null || h === undefined ? '–' : h < 1 ? `${Math.max(1, Math.round(h * 60))} min` : h < 48 ? `${Math.round(h * 10) / 10} h` : `${Math.round(h / 24)} days`);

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

// A share card (Living Charts donut): the biggest share in the middle, each
// part's count and share beside it. Counts come from the server.
function insDonutHtml({ title, parts, unit }) {
  const all = parts.filter((x) => x.value > 0).sort((x, y) => y.value - x.value);
  // Past 6 parts the smallest are added up as one, so shares stay of the whole.
  const shown = all.length > 6 ? [...all.slice(0, 5), { label: 'The rest', value: all.slice(5).reduce((a, x) => a + x.value, 0) }] : all;
  const total = shown.reduce((a, x) => a + x.value, 0);
  if (shown.length < 2 || !total) return '';
  const lead = shown.reduce((a, x) => (x.value > a.value ? x : a));
  return `<section class="ic-card lv-card lv-card-donut">
      <div class="lv-card-head"><div><h3 class="ic-title lv-eyebrow">${escapeHtml(title)}</h3></div></div>
      ${CHARTS.donut(shown.map((x, i) => ({ label: x.label, value: x.value, color: `var(--series-${i + 1})` })), { size: 156, center: `${Math.round((lead.value / total) * 100)}%`, sub: lead.label })}
      <p class="ic-sub">${NUM(total)} ${escapeHtml(unit)} in this range</p>
    </section>`;
}

// A share bar: one 100% bar split by part, 2px gaps between parts, each part
// keeping its colour by its place in the fixed list (never by rank), and a
// labelled key with count and share, so colour is never alone.
function insShareBarHtml({ title, parts, unit }) {
  const coloured = parts.map((x, i) => ({ ...x, color: `var(--series-${(i % 6) + 1})` })).filter((x) => x.value > 0);
  const total = coloured.reduce((a, x) => a + x.value, 0);
  if (coloured.length < 2 || !total) return '';
  const pct = (n) => Math.round((n / total) * 100);
  const ranked = coloured.slice().sort((a, b) => b.value - a.value);
  return `<section class="ic-card lv-card share-card">
      <div class="lv-card-head"><div><h3 class="ic-title lv-eyebrow">${escapeHtml(title)}</h3><div class="lv-total">${pct(ranked[0].value)}%</div><p class="ic-sub">${escapeHtml(ranked[0].label)}</p></div></div>
      <div class="share-bar" role="img" aria-label="${escapeHtml(ranked.map((x) => `${x.label} ${pct(x.value)}%`).join(', '))}">${coloured.map((x, i) => `<i style="flex:${x.value};background:${x.color};--i:${i}" title="${escapeHtml(x.label)}: ${NUM(x.value)} (${pct(x.value)}%)"></i>`).join('')}</div>
      <ul class="share-key">${ranked.map((x) => `<li><i style="background:${x.color}"></i><span>${escapeHtml(x.label)}</span><b>${NUM(x.value)}</b><small>${pct(x.value)}%</small></li>`).join('')}</ul>
      <p class="ic-sub">${NUM(total)} ${escapeHtml(unit)} in this range</p>
    </section>`;
}

// Ranked rows with a bar behind each label (Plausible and Umami's lists):
// long names stay readable. With filter set, each row is a button.
// rows: [{ key, label, value, before?, sub? }]
function barListHtml({ title, rows, fmt = NUM, valueHead = '', filter = '', active = '', empty = '' }) {
  const max = Math.max(1, ...rows.map((r) => r.value || 0));
  const items = rows.map((r, idx) => {
    const w = r.value ? Math.max(2, Math.round((r.value / max) * 100)) : 0;
    const before = r.before !== null && r.before !== undefined ? `<small>${fmt(r.before)} before</small>` : '';
    const inner = `<span class="bl-bar" style="width:${w}%;--i:${idx}"></span>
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
    </section>`;
}

// A table a column header sorts (the Component Library's Data Table, in
// plain JS): numbers right-aligned, "–" for no numbers yet, which always
// sorts last. cols: [{ key, label, num?, fmt?, html? }]
/* ---- Tables: CSV download and a remembered sort ----
 * After the Component Library's Data Table (export, views kept per table):
 * each Insights table downloads exactly the rows it shows, in the order it
 * shows them, and keeps the sort the team last picked on this computer. */
function csvText(head, rows) {
  const cell = (v) => {
    const t = v === null || v === undefined ? '' : String(v);
    return /[",\r\n]/.test(t) || /^[=+\-@]/.test(t) ? `"${(/^[=+\-@]/.test(t) ? `'${t}` : t).replace(/"/g, '""')}"` : t;
  };
  return [head, ...rows].map((r) => r.map(cell).join(',')).join('\r\n');
}
function downloadCsv(name, head, rows) {
  const blob = new Blob([`\ufeff${csvText(head, rows)}`], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `${String(name).replace(/[^\w.-]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'table'}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
const tableSorts = {
  get(id) { try { return JSON.parse(localStorage.getItem(`tableSort:${state.activeClient}:${id}`) || 'null'); } catch (e) { return null; } },
  set(id, v) { try { localStorage.setItem(`tableSort:${state.activeClient}:${id}`, JSON.stringify(v)); } catch (e) { /* storage blocked */ } },
};
const plainOf = (html) => { const d = document.createElement('div'); d.innerHTML = html; return d.textContent.trim(); };
function sortRows(rows, cols, sort, dir) {
  if (!sort) return rows;
  const col = cols.find((c) => c.key === sort);
  return rows.slice().sort((a, b) => {
    const x = a[col.key]; const y = b[col.key];
    if (x === null || x === undefined || x === '') return 1;
    if (y === null || y === undefined || y === '') return -1;
    const d = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y));
    return dir === 'asc' ? d : -d;
  });
}

function insTableHtml(spec) {
  // The sort picked last time for this table, if it still has that column.
  if (!spec.restored) {
    spec.restored = true;
    const kept = tableSorts.get(spec.id);
    if (kept && spec.cols.some((c) => c.key === kept.sort)) Object.assign(spec, kept);
  }
  const { id, title, cols, rows, sort = '', dir = 'desc', empty = '', foot = '' } = spec;
  const val = (r, c) => r[c.key];
  const sorted = sortRows(rows, cols, sort, dir);
  const head = cols.map((c) => {
    const on = c.key === sort;
    return `<th scope="col"${c.num ? ' class="num"' : ''} aria-sort="${on ? (dir === 'asc' ? 'ascending' : 'descending') : 'none'}"><button type="button" class="th-sort${on ? ' on' : ''}" data-sort="${escapeHtml(c.key)}">${escapeHtml(c.label)}<span aria-hidden="true">${on ? (dir === 'asc' ? '↑' : '↓') : '↕'}</span></button></th>`;
  }).join('');
  const body = sorted.map((r, i) => `<tr style="--i:${Math.min(i, 20)}">${cols.map((c) => {
    const v = val(r, c);
    const shown = c.html ? c.html(r) : escapeHtml(c.fmt ? c.fmt(v) : (v === null || v === undefined || v === '' ? '–' : String(v)));
    return `<td${c.num ? ' class="num"' : ''}>${shown}</td>`;
  }).join('')}</tr>`).join('');
  return `<section class="ic-card ins-table-card" data-table="${escapeHtml(id)}">
    <div class="bl-head"><h3 class="ic-title">${escapeHtml(title)}</h3><span class="bl-vh">${rows.length} row${rows.length === 1 ? '' : 's'}</span>${rows.length ? `<button type="button" class="icon-btn tbl-csv" data-csv aria-label="Download ${escapeHtml(title)} as CSV" title="Download as CSV">${licon('download', 16)}</button>` : ''}</div>
    ${rows.length ? `<div class="ic-table-wrap"><table class="ic-table ins-dt"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>` : `<p class="ic-note">${escapeHtml(empty)}</p>`}
    ${foot}
  </section>`;
}
// Sorting only re-orders what the server counted.
function bindInsTable(el, id, spec) {
  const card = el.querySelector(`[data-table="${CSS.escape(id)}"]`);
  if (!card) return;
  card.querySelectorAll('[data-sort]').forEach((b) => b.addEventListener('click', () => {
    const k = b.dataset.sort;
    spec.dir = spec.sort === k && spec.dir === 'desc' ? 'asc' : 'desc';
    spec.sort = k;
    tableSorts.set(id, { sort: spec.sort, dir: spec.dir });
    card.outerHTML = insTableHtml(spec);
    bindInsTable(el, id, spec);
  }));
  const csv = card.querySelector('[data-csv]');
  if (csv) csv.addEventListener('click', () => {
    const rows = sortRows(spec.rows, spec.cols, spec.sort, spec.dir).map((r) => spec.cols.map((c) => {
      const v = r[c.key];
      if (typeof v === 'number' || (v !== null && v !== undefined && typeof v !== 'object' && !c.html)) return v;
      const t = c.html ? plainOf(c.html(r)) : c.fmt ? c.fmt(v) : '';
      return t === '–' || t === '—' ? '' : t;
    }));
    const q = insightsQuery();
    downloadCsv(`${spec.title} ${q.since && q.until ? `${q.since} to ${q.until}` : String(q.period || '').replace(/_/g, ' ')}`, spec.cols.map((c) => c.label), rows);
  });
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
      </div>
      <div class="ins-next-grid">${next.map((c) => `
        <article class="next-card next-${escapeHtml(c.kind)}">
          <span class="next-kind">${escapeHtml(NEXT_KIND[c.kind] || '')}</span>
          <h4>${escapeHtml(c.title)}</h4>
          <dl class="next-lines">
            <dt>What happened</dt><dd>${escapeHtml(c.why)}</dd>
            ${c.matters ? `<dt>Why it matters</dt><dd>${escapeHtml(c.matters)}</dd>` : ''}
          </dl>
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

// When Meta's numbers were last read (every hour, by the server).
function insReadLine(v) {
  if (!v.lastRead) return '';
  const when = new Date(v.lastRead).toLocaleString('en-MY', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
  return `<p class="ins-report-meta ins-read">Facebook and Instagram numbers are read every hour. Last read ${escapeHtml(when)}.</p>`;
}
const postDay = (d) => shortX(d);
const POST_COLS = [
  { key: 'day', label: 'Out on', fmt: postDay },
  { key: 'platform', label: 'App' },
  { key: 'topic', label: 'Post' },
  { key: 'format', label: 'Kind' },
  { key: 'views', label: 'Views', num: true, fmt: (v) => NUM(v) },
  { key: 'likes', label: 'Likes', num: true, fmt: (v) => NUM(v) },
  { key: 'comments', label: 'Comments', num: true, fmt: (v) => NUM(v) },
  { key: 'rate', label: 'Engagement', num: true, fmt: (v) => PCT1(v) },
  { key: 'source', label: 'From', fmt: (s) => (s === 'meta' ? 'Meta' : s === 'page' ? 'Your Page' : s === 'owner' ? 'Typed' : '–') },
];

/* Overview (15 Dec 2026): one page, three sections. A jump bar on top;
   an app picked in By app filters the Overview and Posts sections. */
const INS_SECTIONS = [['ins-sec-over', 'Overview'], ['ins-sec-posts', 'Posts'], ['ins-sec-topics', 'Customer topics']];
async function renderInsOverview(body) {
  const again = () => renderInsOverview(body);
  body.innerHTML = `
    <nav class="ins-jump" aria-label="Sections">${INS_SECTIONS.map(([id, l]) => `<a href="#${id}" data-jump="${id}">${l}</a>`).join('')}</nav>
    ${INS_SECTIONS.map(([id, l]) => `<section class="ins-sec" id="${id}"><h2 class="ins-sec-h">${l}</h2><div class="ins-sec-body"><div class="empty-state">Loading...</div></div></section>`).join('')}`;
  body.querySelectorAll('[data-jump]').forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault();
    const t = body.querySelector(`#${a.dataset.jump}`);
    if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }));
  const box = (id) => body.querySelector(`#${id} .ins-sec-body`);
  await Promise.all([renderInsNumbers(box('ins-sec-over'), again), renderInsPosts(box('ins-sec-posts'), again), renderInsCustomers(box('ins-sec-topics'))]);
  if (state.insJump) {
    const t = body.querySelector(`#${state.insJump}`);
    state.insJump = '';
    if (t) requestAnimationFrame(() => t.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }
}

// What step a post is on, in the words the Posts page uses.
const POST_STATUS = [
  ['out', 'Out', (p) => p.done || p.stage === 'sent' || p.stage === 'done'],
  ['scheduled', 'Scheduled', (p) => p.stage === 'scheduled' || p.stage === 'waiting'],
  ['failed', 'Did not go out', (p) => p.stage === 'failed'],
  ['making', 'Being made', (p) => p.stage === 'draft' || p.stage === 'ready'],
  ['todo', 'Not started', () => true],
];
const postStatusOf = (p) => POST_STATUS.find(([, , test]) => test(p));
const sameApp = (a, b) => String(a || '').toLowerCase().trim() === String(b || '').toLowerCase().trim();

// By app: one row an app (Component Library Data Table's row, as a chart).
// The bar is that app's posts by step, in fixed colours (one per step, never
// by rank); the number is views a post. Clicking the row filters the page;
// the list icon opens the posts behind it with their step.
function appChartHtml(byPlatform, posts, active) {
  const names = [...new Set([...byPlatform.map((x) => x.name), ...posts.map((p) => p.platform).filter(Boolean)])];
  if (!names.length) return '';
  const rows = names.map((name) => {
    const stats = byPlatform.find((x) => sameApp(x.name, name)) || {};
    const mine = posts.filter((p) => sameApp(p.platform, name));
    const counts = POST_STATUS.map(([k, l]) => ({ k, l, n: mine.filter((p) => postStatusOf(p)[0] === k).length }));
    return { name, stats, mine, counts };
  }).sort((a, b) => b.mine.length - a.mine.length || (b.stats.avgViews || 0) - (a.stats.avgViews || 0));
  const max = Math.max(1, ...rows.map((r) => r.mine.length));
  return `<section class="ic-card lv-card app-chart">
    <div class="lv-card-head"><div><h3 class="ic-title lv-eyebrow">By app</h3></div><span class="bl-vh">Views a post</span></div>
    <ul class="ac-rows">${rows.map((r, i) => `<li style="--i:${i}">
      <button type="button" class="ac-row${sameApp(active, r.name) ? ' active' : ''}" data-filter="platform" data-value="${escapeHtml(r.name)}" aria-pressed="${sameApp(active, r.name)}">
        <span class="ac-name">${escapeHtml(r.name)}<small>${r.mine.length} post${r.mine.length === 1 ? '' : 's'}</small></span>
        <span class="ac-bar" style="--w:${(r.mine.length / max) * 100}%">${r.counts.filter((c) => c.n).map((c) => `<i class="ac-seg st-${c.k}" style="flex:${c.n}" title="${c.l}: ${c.n}"></i>`).join('')}</span>
        <span class="ac-val">${r.stats.avgViews === null || r.stats.avgViews === undefined ? '–' : NUM(r.stats.avgViews)}</span>
      </button>
      <button type="button" class="dt-icon ac-list" data-app-posts="${escapeHtml(r.name)}" aria-label="See the ${escapeHtml(r.name)} posts" title="See the posts">${licon('list', 16)}</button>
    </li>`).join('')}</ul>
    <div class="ms-legend ac-legend">${POST_STATUS.filter(([k]) => rows.some((r) => r.counts.find((c) => c.k === k).n)).map(([k, l]) => `<span><i class="st-${k}"></i>${l}</span>`).join('')}</div>
  </section>`;
}
function bindAppChart(el, byPlatform, posts) {
  el.querySelectorAll('[data-app-posts]').forEach((b) => b.addEventListener('click', () => {
    const name = b.dataset.appPosts;
    const mine = posts.filter((p) => sameApp(p.platform, name));
    const stats = byPlatform.find((x) => sameApp(x.name, name)) || {};
    const sorted = mine.slice().sort((a, c) => String(c.at || c.week || '').localeCompare(String(a.at || a.week || '')));
    openModal({
      title: `${name} posts`, size: 'md',
      html: `${stats.posts ? `<p class="ins-report-meta">${NUM(stats.posts)} out in this range${stats.avgViews !== null && stats.avgViews !== undefined ? `, ${NUM(stats.avgViews)} views a post` : ''}.</p>` : ''}
        ${sorted.length ? `<ul class="ac-posts">${sorted.map((p) => { const [k, l] = postStatusOf(p); return `<li><a href="#/posts?open=${encodeURIComponent(p.id)}"><span class="ac-st st-${k}">${l}</span><b>${escapeHtml(p.topic || 'Untitled post')}</b><small>${escapeHtml(p.at ? shortX(String(p.at).slice(0, 10)) : p.week ? `Week of ${shortX(p.week)}` : '')}</small></a></li>`; }).join('')}</ul>` : '<p class="ic-note">No posts for this app yet.</p>'}`,
    });
  }));
}

/* Overview: the few numbers a team checks first. */
async function renderInsNumbers(el, again = () => renderInsNumbers(el)) {
  const f = insFilter('numbers');
  let v; let cal;
  try {
    [v, cal] = await Promise.all([
      getDash(`/dash/numbers?${insParams()}${f.platform ? `&platform=${encodeURIComponent(f.platform)}` : ''}`),
      fetchJson(`/calendar?client=${encodeURIComponent(state.activeClient || '')}`).catch(() => ({ posts: [] })),
    ]);
  } catch (err) { el.innerHTML = `<div class="empty-state">${escapeHtml(err.message)}</div>`; return; }
  const allPosts = cal.posts || [];
  const p = v.posts;
  const fol = v.followers;
  const kpis = [
    insKpi({ label: 'Views', pair: p.views, sub: p.out.now ? `${NUM(p.out.now)} post${p.out.now === 1 ? '' : 's'} out, ${NUM(p.measured)} with numbers` : '' }),
    insKpi({ label: 'Likes and comments', pair: v.engagement, sub: v.engagementRate.now !== null ? `${PCT1(v.engagementRate.now)} of views` : '' }),
    fol ? insKpi({ label: 'Followers', pair: { now: fol.now, before: null }, sub: fol.change !== null ? `${fol.change >= 0 ? '+' : ''}${NUM(fol.change)} since ${shortX(fol.since)}` : `Facebook and Instagram, ${shortX(fol.day)}` })
      : insKpi({ label: 'Posts out', pair: p.out }),
    insKpi({ label: 'Customer messages', pair: v.messages, better: '', sub: '<a href="#/insights?tab=customers">By topic</a>' }),
  ].join('');
  // The chart only when this range has views (a range of zero bars would
  // read as 0 views, while the card says there are no numbers yet).
  const hasViews = p.views.now !== null && p.views.now !== undefined;
  const best = v.table.filter((x) => x.views !== null).sort((a, b) => b.views - a.views).slice(0, 5);
  const bestSpec = { id: 'best', title: 'Best posts', cols: POST_COLS.filter((c) => ['day', 'platform', 'topic', 'views', 'likes', 'comments', 'rate'].includes(c.key)), rows: best, sort: 'views', empty: '' };
  el.innerHTML = `
    ${insChipsHtml(f)}
    <div class="kpis ins-kpis">${kpis}</div>
    ${hasViews || v.byPlatform.length || allPosts.length ? `<div class="ins-charts">
      ${hasViews ? '<div class="ic-card" data-chart="views"></div>' : ''}
      ${appChartHtml(v.byPlatform, allPosts, f.platform)}
    </div>` : '<p class="ic-note">No posts went out in this range yet, so there is nothing to chart.</p>'}
    ${f.platform ? '' : `<div class="ins-charts fn-row">${funnelHtml(v.funnel)}${foundListHtml(v.funnel)}</div>`}
    ${best.length ? insTableHtml(bestSpec) : ''}
    ${insReadLine(v)}
    ${insNextHtml(v.next)}
    ${insSheetsHtml(v.sources, v.sheets)}
    ${insNoteHtml('numbers')}`;
  if (hasViews) drawInsightChart(el.querySelector('[data-chart="views"]'), { kind: 'line', title: 'Views per day', columns: v.viewsPerDay.columns, rows: v.viewsPerDay.rows }, { sub: 'Views of posts, on the day each went out', tipLabel: compareTip({ ...v, perDay: v.viewsPerDay }) });
  el.querySelectorAll('[data-chart^="s-"]').forEach((c) => {
    const s = v.sheets.find((x) => `s-${x.id}` === c.dataset.chart);
    if (s) drawInsightChart(c, { kind: 'bar', title: `${s.label} per day`, columns: s.perDay.columns, rows: s.perDay.rows }, { tipLabel: compareTip({ ...v, perDay: s.perDay }) });
  });
  if (best.length) bindInsTable(el, 'best', bestSpec);
  bindInsFilters(el, 'numbers', again);
  bindAppChart(el, v.byPlatform, allPosts);
  bindInsNext(el);
  bindInsSheets(el, again);
  bindInsNote(el, 'numbers');
}

/* Posts: every post that went out, with its numbers. */
async function renderInsPosts(el, again = () => renderInsPosts(el)) {
  // The app picked in By app (Overview) filters this section too.
  const f = insFilter('numbers');
  let v; let c;
  try {
    [v, c] = await Promise.all([
      getDash(`/dash/numbers?${insParams()}${f.platform ? `&platform=${encodeURIComponent(f.platform)}` : ''}`),
      getDash(`/results/campaigns?${insParams()}`),
    ]);
  } catch (err) { el.innerHTML = `<div class="empty-state">${escapeHtml(err.message)}</div>`; return; }
  const p = v.posts;
  const waiting = v.table.filter((x) => !x.source).length;
  const kpis = [
    insKpi({ label: 'Posts out', pair: p.out }),
    insKpi({ label: 'Views a post', pair: v.viewsPerPost }),
    insKpi({ label: 'Engagement', pair: v.engagementRate, fmt: PCT1, sub: 'Likes and comments, of views' }),
    `<div class="kpi ins-kpi"><div class="l">Waiting for numbers</div><div class="ins-kpi-row"><span class="n">${NUM(waiting)}</span></div><div class="t">${waiting ? '<a href="#ins-edit" data-next-jump="ins-edit">Add them</a>' : 'Every post has numbers'}</div></div>`,
  ].join('');
  const days = v.byWeekday.filter((d) => d.posts);
  const tableSpec = { id: 'posts', title: 'Every post', cols: POST_COLS, rows: v.table, sort: 'day', empty: 'No posts went out in this range.' };
  el.innerHTML = `
    <div class="kpis ins-kpis">${kpis}</div>
    ${days.length >= 2 || v.byFormat.length > 1 ? `<div class="ins-charts">
      ${days.length >= 2 ? '<div class="ic-card" data-chart="weekday"></div>' : ''}
      ${insDonutHtml({ title: 'Posts by kind', unit: 'posts', parts: v.byFormat.map((x) => ({ label: x.name, value: x.posts })) })}
      ${v.byFormat.filter((x) => x.avgViews !== null).length > 1 ? barListHtml({ title: 'Views a post, by kind', valueHead: 'Views a post', rows: v.byFormat.map((x) => ({ key: x.name, label: x.name, value: x.avgViews, sub: `${x.measured} of ${x.posts} with views` })) }) : ''}
    </div>` : ''}
    ${insTableHtml(tableSpec)}
    ${insReadLine(v)}
    ${insNextHtml(c.next)}
    <div id="ins-edit-box"></div>`;
  if (days.length >= 2) {
    drawInsightChart(el.querySelector('[data-chart="weekday"]'), { kind: 'bar', title: 'Views a post, by day of the week', columns: ['Day', 'Views a post'], rows: v.byWeekday.map((d) => [d.name, d.avgViews === null ? '' : String(d.avgViews)]) }, { sub: 'Posts with views, by the day each went out', showTotal: false, tipLabel: (i) => `${v.byWeekday[i].name} · ${v.byWeekday[i].posts} post${v.byWeekday[i].posts === 1 ? '' : 's'}` });
  }
  bindInsTable(el, 'posts', tableSpec);
  bindInsFilters(el, 'numbers', again);
  bindInsNext(el);
  renderPostNumbersEdit(el.querySelector('#ins-edit-box'), c.posts, () => renderInsPosts(el));
}

// Posts the team put out themselves: type their numbers here (posts that
// Marketing OS put on Facebook or Instagram get theirs from Meta).
function renderPostNumbersEdit(box, posts, reload) {
  if (!posts.length) { box.innerHTML = ''; return; }
  box.innerHTML = `<details class="ins-report ins-findings ins-posts" id="ins-edit"${posts.some((x) => !x.results) ? ' open' : ''}>
      <summary class="ic-title">Add or change numbers (${posts.length})</summary>
      <ul class="ins-post-list">${posts.map((x) => {
        const r = x.results;
        const own = r && r.source === 'owner' ? r : {};
        const val = (k) => (own[k] === null || own[k] === undefined ? '' : escapeHtml(String(own[k])));
        const wk = x.week ? new Date(`${x.week}T00:00:00`).toLocaleDateString('en-MY', { day: 'numeric', month: 'short' }) : '';
        return `<li data-id="${escapeHtml(x.id)}">
          <div class="ins-post-row">
            <div><b>${x.platform ? `${escapeHtml(x.platform)} · ` : ''}${escapeHtml(x.topic)}</b>
              ${wk ? `<div class="ins-report-meta">Week of ${escapeHtml(wk)}</div>` : ''}
              <div>${r ? `${escapeHtml(resultsLine(r))} <span class="ins-report-meta">(${r.source === 'meta' ? 'read by itself' : 'typed'})</span>` : '<span class="ins-report-meta">No numbers yet</span>'}</div>
            </div>
            ${r && r.source === 'meta' ? '' : `<button type="button" class="secondary-btn" data-pr-open>${r ? 'Change' : 'Add the numbers'}</button>`}
          </div>
          <div class="post-results-form" hidden>
            <div class="post-results-fields">${resultFieldsHtml(x.platform, val)}</div>
            <label class="pr-link-label">Link to the post (optional)<input type="url" class="pr-link" placeholder="https://" value="${escapeHtml(own.link || '')}"></label>
            <div class="studio-row"><button type="button" class="run-btn" data-pr-save>Save</button>${r ? '<button type="button" class="link-btn" data-pr-clear>Take the numbers off</button>' : ''}</div>
          </div>
        </li>`;
      }).join('')}</ul>
    </details>`;
  box.querySelectorAll('.ins-post-list li').forEach((li) => {
    const form = li.querySelector('.post-results-form');
    const save = async (results) => {
      try {
        await postDashboard(`/plan/tasks/${encodeURIComponent(li.dataset.id)}/results`, { clientName: state.activeClient, results });
        showToast(results ? 'Saved.' : 'Numbers taken off.', 'success');
        reload();
      } catch (err) { showToast(err.message, 'error'); }
    };
    const open = li.querySelector('[data-pr-open]');
    if (open) open.addEventListener('click', () => { form.hidden = !form.hidden; if (!form.hidden) form.querySelector('input').focus(); });
    li.querySelector('[data-pr-save]').addEventListener('click', () => save(readResultFields(li)));
    const clear = li.querySelector('[data-pr-clear]');
    if (clear) clear.addEventListener('click', () => save(null));
  });
}

// The owner's own sheets: picked once (which column is the date, which is
// the number), then read every time the page opens.
function insSheetsHtml(sources, sheets = []) {
  const shown = sheets.filter((x) => !x.error && (x.now !== null || x.before !== null));
  const broken = sheets.filter((x) => x.error);
  return `
    ${shown.length || broken.length ? `<div class="ins-charts ins-sheet-charts">${shown.map((x) => `<div class="ic-card" data-chart="s-${escapeHtml(x.id)}"></div>`).join('')}${broken.map((x) => `<section class="ic-card"><h3 class="ic-title">${escapeHtml(x.label)}</h3><p class="ic-error">${escapeHtml(x.error)}</p></section>`).join('')}</div>` : ''}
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
    if (!opts) cols.hidden = false, cols.innerHTML = '<p class="ic-note">Attach a sales sheet (Excel or CSV) with Add file on any brief, or switch on Google Sheets or Business records with Connected apps in the menu.</p>';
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
        <label>Who bought (optional)<select class="src-cust"><option value="">No customer column</option>${opt((n) => /phone|mobile|email|e-mail|customer|buyer|pelanggan|telefon|电话|客户/i.test(n))}</select></label>
        <label class="ins-check"><input type="checkbox" class="src-money"> It's money (RM)</label>
      </div>
      <button type="button" class="run-btn src-save">Add this sheet</button>`;
    const how = cols.querySelector('.src-how');
    how.addEventListener('change', () => { cols.querySelector('.src-val-wrap').hidden = how.value === 'count'; });
    cols.querySelector('.src-save').addEventListener('click', async () => {
      try {
        await postDashboard('/dash/numbers/sources', {
          clientName: state.activeClient, app, table, label: cols.querySelector('.src-label').value.trim(),
          dateCol: cols.querySelector('.src-date').value, valueCol: cols.querySelector('.src-val').value, customerCol: cols.querySelector('.src-cust').value, how: how.value, money: cols.querySelector('.src-money').checked,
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
    insKpi({ label: 'Customer messages', pair: k.messages, better: '' }),
    `<div class="kpi ins-kpi"><div class="l">Not replied yet</div><div class="ins-kpi-row"><span class="n">${NUM(k.waiting)}</span></div><div class="t">${k.waiting ? '<a href="#/inbox">Open the Inbox</a>' : 'In this range, from the Inbox'}</div></div>`,
    `<div class="kpi ins-kpi${k.replyHours === null ? ' is-none' : ''}"><div class="l">Typical reply time</div><div class="ins-kpi-row"><span class="n">${HOURS(k.replyHours)}</span></div><div class="t">${k.replyHours === null ? 'No replies in this range yet' : `Middle of ${k.replied} repl${k.replied === 1 ? 'y' : 'ies'}`}</div></div>`,
    `<div class="kpi ins-kpi"><div class="l">Asked about most</div><div class="n ins-kpi-word">${k.topTopic ? escapeHtml(k.topTopic.name) : '–'}</div><div class="t">${k.topTopic ? `${k.topTopic.now} message${k.topTopic.now === 1 ? '' : 's'}${k.topTopic.before !== null ? ` · ${k.topTopic.before} before` : ''}` : (v.topics.length ? 'No topics in this range yet' : 'Set your topics above')}</div></div>`,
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
    ${insChipsHtml(f)}
    ${topicsBox}${tagLine}
    <div class="kpis ins-kpis">${kpis}</div>
    ${hasAny ? `<div class="ins-charts"><div class="ic-card" data-chart="day"></div>${v.topics.length && v.byTopic.some((t) => t.now) ? insShareBarHtml({ title: 'Share of messages, by topic', unit: 'sorted messages', parts: v.byTopic.map((t) => ({ label: t.name, value: t.now || 0 })) }) : insShareBarHtml({ title: 'Share of messages, by channel', unit: 'messages', parts: v.byChannel.map((c) => ({ label: c.name, value: c.now || 0 })) })}</div>`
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
    drawInsightChart(el.querySelector('[data-chart="day"]'), { kind: 'bar', title: 'Messages per day', columns: v.perDay.columns, rows: v.perDay.rows }, { tipLabel: compareTip(v) });
  }
  el.querySelectorAll('[data-tag]').forEach((s) => s.addEventListener('change', async () => {
    if (!s.value) return;
    try { await postDashboard('/dash/tag', { clientName: state.activeClient, key: s.dataset.tag, topic: s.value }); showToast('Topic saved.', 'success'); renderInsCustomers(el); } catch (err) { showToast(err.message, 'error'); }
  }));
  // While messages are being sorted, look again every 8 seconds.
  if (v.tagging) setTimeout(() => { if (document.body.contains(el) && state.insTab === 'numbers') renderInsCustomers(el); }, 8000);
  bindInsFilters(el, 'customers', () => renderInsCustomers(el));
  bindInsNext(el, { tag: () => renderInsCustomers(el) });
  bindTopicEditor(el, v.topics, () => renderInsCustomers(el));
  bindInsNote(el, 'customers');
}

function bindTopicEditor(el, topics, reload) {
  const box = el.querySelector('.ins-topics-edit');
  if (!box) return;
  const topicsKey = `${state.activeClient}|topics`;
  const show = (list) => {
    box.hidden = false;
    box.innerHTML = `
      <label class="ins-topics-label">One topic per line (at most 7; "Other" is always added)
        <textarea rows="7" class="ins-topics-text">${escapeHtml(list.filter((t) => t !== 'Other').join('\n'))}</textarea></label>
      <div class="studio-row"><button type="button" class="run-btn" data-topics-save>Save topics</button></div>
      ${topics.length ? '<p class="ins-report-meta">Messages under a topic you take off move to Other.</p>' : '<p class="ins-report-meta">When you save, the messages you already have are sorted into these topics.</p>'}`;
    box.querySelector('[data-topics-save]').addEventListener('click', async () => {
      const list2 = box.querySelector('.ins-topics-text').value.split('\n').map((t) => t.trim()).filter(Boolean);
      try { await putDashboard('/dash/topics', { clientName: state.activeClient, topics: list2 }); RUNS.clear(topicsKey); showToast('Topics saved.', 'success'); reload(); } catch (err) { showToast(err.message, 'error'); }
    });
  };
  if (topics.length) { show(topics); return; }
  const draft = el.querySelector('[data-topics-draft]');
  const own = el.querySelector('[data-topics-own]');
  own.addEventListener('click', () => { if (!RUNS.running(topicsKey)) RUNS.clear(topicsKey); show([]); });
  const client = state.activeClient;
  draft.addEventListener('click', () => RUNS.start({
    key: topicsKey, label: 'Suggesting topics', href: '#/insights?tab=customers', client, keep: true,
    url: '/dash/topics/draft', body: { clientName: client },
  }));
  RUNS.bind(topicsKey, draft, {
    busy: () => { draft.disabled = true; draft.textContent = 'Suggesting…'; },
    idle: () => { draft.disabled = false; draft.textContent = 'Suggest topics'; },
    done: (out) => show(out.topics),
    fail: (err) => showToast(err.message, 'error'),
  });
}

/* Competitors: dated notes of what the owner saw. */
// Competitors and Trends tabs: public/scout-view.js.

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

/* ---------- Make cards (makecards.js) ---------- */

// What a skill asked the system to make from its draft, checked by the
// server against a fixed catalog. Each card is a button: the server makes it
// only when the owner clicks. Charts, tables and calendar rows belong on the
// Insights page; photos and videos stay with the draft.
const MAKE_PRESETS = { clean: 'Clean shop photo', lifestyle: 'In a real setting', festive: 'Festive season', flatlay: 'Flat lay', banner: 'Space for text', custom: 'Your own setting' };
const MAKE_MOTIONS = { push: 'Slow zoom in', orbit: 'Turn around it', ambient: 'Still camera, gentle movement' };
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
    case 'video_plan':
      return {
        icon: 'video', title: `${c.shots.length * 5}-second video in ${c.shots.length} shots`,
        detail: c.shots.map((x) => `${x.role[0].toUpperCase()}${x.role.slice(1)}: ${x.maker === 'ai' ? 'AI' : 'you film it'}`).join(' · '),
        button: 'Plan this video', note: 'Each AI shot shows its price before it is made.',
      };
    case 'canva_design': // retired: older drafts may still carry one
      return null;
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
    <div class="make-photo" id="make-photo" hidden></div>`;
  el.hidden = false;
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
      if (card && (card.type === 'video' || card.type === 'video_plan')) {
        openStudioFrom({ text: panelFullText(), skillName, draft: filename, taskId: panelTaskId(), postTopic: state.panelTaskTopic || '', card });
      }
    });
  });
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
  const photoKey = `${state.activeClient}|draft-photos|${filename}`;
  if (onlyIfMade && !madeFor(items).length && !RUNS.get(photoKey)) return;

  if (!state.makePhoto || state.makePhoto.filename !== filename) {
    state.makePhoto = { filename, sourceId: '', imported: {}, preset: card.preset, scene: card.scene || '', aspect: card.aspect, count: card.count || 1 };
  }
  const mp = state.makePhoto;
  const realPhotos = () => items.filter((i) => i.kind === 'photo' && i.source === 'upload' && i.file);
  if (!mp.sourceId && realPhotos().length === 1) mp.sourceId = realPhotos()[0].id;
  let busy = Boolean(RUNS.running(photoKey));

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
    box.querySelector('#mp-make').addEventListener('click', () => {
      if (!mp.sourceId) { showToast('Pick your real product photo first (step 1).', 'error'); return; }
      if ((st.presets[mp.preset] || {}).needsScene && !mp.scene.trim()) { showToast('Describe the setting for this kind of photo.', 'error'); return; }
      RUNS.start({
        key: photoKey, label: 'Making your photos', href: '#/studio', client: state.activeClient, dropOnOpen: true,
        url: '/media/images',
        body: {
          clientName: state.activeClient, sourceId: mp.sourceId, preset: mp.preset, scene: mp.scene, aspect: mp.aspect, count: mp.count,
          draft: filename, postId: panelTaskId(),
        },
      });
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
      if (!(await confirmDelete({ title: 'Delete this photo?' }))) return;
      try {
        await postDashboard(`/media/${encodeURIComponent(b.dataset.del)}/delete`, { clientName: state.activeClient });
        await reload();
      } catch (err) { showToast(err.message, 'error'); }
    }));
  }

  render();
  RUNS.bind(photoKey, () => panelIsOpen() && panelDraft.filename === filename, {
    busy: () => { busy = true; render(); },
    done: async (out) => {
      if (out.items.length) showToast(`${out.items.length} new photo${out.items.length === 1 ? '' : 's'} below. Compare and check before using.`, 'success');
      if (out.errors && out.errors.length) showToast(out.errors.join(' '), 'error');
      busy = false;
      st = await fetchJson(`/media/status?${mediaQ()}`).catch(() => st);
      await reload();
    },
    fail: (err) => { busy = false; showToast(err.message, 'error'); render(); },
  });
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
// it), Picture (added in the preview, made in Photos & videos), Post (or
// Who gets it: now or at a time) and Check (the brand check, plus an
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
  const job = RUNS.running(wordsKey(state.activeClient, t.id));
  const writing = job && job.startedAt;
  if (!w.needed) return postStepHtml('Words', 'off', '<p>This post is a picture. Its plan is under Picture.</p>');
  if (writing) {
    return postStepHtml('Words', 'now', `<p class="pw-loading" aria-live="polite">Writing<span class="dots"><span>.</span><span>.</span><span>.</span></span> <span class="pw-time" data-started="${writing}"></span></p>${RUNS.stepsHtml(job)}`);
  }
  if (!w.draft) return postStepHtml('Words', 'now', `<p>Not written yet.</p>${postBtn('write', 'Write it', true)}`);
  const editing = w.stage === 'draft' || (state.postEditing || {})[t.id];
  if (editing) {
    return postStepHtml('Words', 'now', `
      <textarea class="pw-editor output-editor" id="pw-${escapeHtml(t.id)}" data-file="${escapeHtml(w.draft)}" rows="7" spellcheck="true" readonly>Loading…</textarea>
      <div class="pw-needs" hidden></div>
      <div class="pw-revise" hidden>
        <label class="pw-label" for="pwr-${escapeHtml(t.id)}">What should change?</label>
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

// Only shown once there is a picture: the empty photo area in the preview is
// where one is added. An AI picture still has to be checked here first.
function postPictureStep(t) {
  const pic = t.post.picture;
  const m = pic.media;
  if ((pic.poster && pic.poster.state === 'making') || (m && m.making) || !m) return '';
  const canvaLinks = m.source === 'canva'
    ? `${m.editUrl ? `<a class="post-link" href="${escapeHtml(m.editUrl)}" target="_blank" rel="noopener">Open in Canva</a>` : ''}<button type="button" class="link-btn" data-act="canva-refresh" data-media="${escapeHtml(m.id)}">Get the latest from Canva</button>`
    : '';
  const main = m.usable ? postBtn('make-picture', 'Change')
    : m.source === 'canva' ? postBtn('check-media', 'Check it', true) : postBtn('studio', 'Compare and check', true);
  return `<div class="post-pic-step">${main}${canvaLinks}</div>`;
}

// How a post leaves the business: Marketing OS posts or sends it after the
// owner approves (Facebook and Instagram with the business's own Page, email
// with its Gmail), or a person pressed Post for an app they post on by hand.
function goesOut(t, sched) {
  const pf = t.platform || '';
  if (/facebook|instagram/i.test(pf) && sched && sched.linked) return { system: true, kind: 'meta' };
  if (/email|newsletter/i.test(pf) && sched && sched.email && sched.email.ready) return { system: true, kind: 'email' };
  return { system: false };
}

// WhatsApp and email posts go to people on the customer list, so their step
// asks who gets it; everything else is posted on a page or profile.
const isSendPost = (t) => /whatsapp|email|newsletter/i.test(t.platform || '');
// Now, or at a time: what the owner picked, else a time still ahead.
function postMode(t) {
  const kept = (state.postMode || {})[t.id];
  if (kept) return kept;
  return Date.parse(t.post.when.postAt || '') > Date.now() ? 'later' : 'now';
}

// Post (or Send): one button. Now goes out after one last check; At a time
// puts it on the calendar, and the server sends it when the time comes.
// Apps Marketing OS can't post to open with the words ready instead.
function postWhenStep(t, sched) {
  const stage = t.post.words.needed ? t.post.words.stage : (t.post.picture.media && t.post.picture.media.usable ? 'ready' : 'todo');
  const advice = t.post.when.draft ? draftLink(t.post.when.draft, 'See time advice') : '';
  const out = t.post.when.out;
  const fmt = (iso) => new Date(iso).toLocaleString('en-MY', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
  const links = out && out.links && out.links.length ? `<p>${out.links.map((u) => `<a class="post-link" href="${escapeHtml(u)}" target="_blank" rel="noopener">${/instagram/.test(u) ? 'Open on Instagram' : 'Open on Facebook'}</a>`).join(' ')}</p>` : '';
  const send = isSendPost(t);
  const verb = send ? 'Send' : 'Post';
  // Once it is out on Facebook or Instagram it can be advertised.
  // On any app (13 Dec 2026): Facebook and Instagram from the Page, the
  // others once the post's link is in (TikTok, YouTube) or straight away
  // (Shopee, Lazada, Xiaohongshu, where the money is put in by hand).
  const boost = !send && /facebook|instagram|tiktok|youtube|shopee|lazada|xiaohongshu|rednote|小红书/i.test(t.platform || '') ? `<button type="button" class="secondary-btn post-btn bo-open" data-act="advertise">${licon('megaphone', 15)} <span>Advertise</span></button>` : '';
  const typed = t.post.when.link ? `<p><a class="post-link" href="${escapeHtml(t.post.when.link)}" target="_blank" rel="noopener">Open the post</a></p>` : '';
  const name = send ? 'Who gets it' : 'Post';
  if (t.done) return postStepHtml(verb, 'done', `<p>${send ? 'Sent.' : 'Posted.'}</p>${links}${typed}${boost}`);
  if (stage === 'sent') return postStepHtml(verb, 'done', `<p>${out && out.connector === 'gmail' ? escapeHtml(out.result || 'Sent.') : 'Posted.'}</p>${links}${boost}`);
  if (stage === 'scheduled') {
    const at = t.post.when.scheduledAt ? fmt(t.post.when.scheduledAt) : '';
    return postStepHtml(verb, 'done', `<p>Scheduled${at ? ` for ${escapeHtml(at)}` : ''}.</p><div class="studio-row">${out ? `<button type="button" class="link-btn" data-act="out-move" data-id="${escapeHtml(out.id)}">Change the time</button><button type="button" class="link-btn" data-act="out-cancel" data-id="${escapeHtml(out.id)}">Cancel it</button>` : ''}<a class="post-link" href="#/calendar">See the calendar</a></div>`);
  }
  const failed = stage === 'failed' ? `<p class="post-bad">It did not go out.${out && out.result ? ` ${escapeHtml(out.result)}` : ''}</p>${links}` : '';
  if (failed && out && out.scheduledAt) {
    return postStepHtml(verb, 'now', `${failed}<button type="button" class="run-btn post-btn" data-act="out-move" data-id="${escapeHtml(out.id)}">Try again at a new time</button>`);
  }
  const mode = postMode(t);
  const tab = (key, label) => `<button type="button" class="po-tab${mode === key ? ' on' : ''}" data-act="mode-${key}" aria-pressed="${mode === key}">${label}</button>`;
  const controls = `
    <div class="po is-${mode}">
      <div class="po-mode" role="group" aria-label="When">${tab('now', 'Now')}${tab('later', 'At a time')}</div>
      <label class="post-when"><input type="datetime-local" class="post-when-input" value="${t.post.when.postAt ? escapeHtml(toLocalInput(Date.parse(t.post.when.postAt))) : ''}" aria-label="Post on: ${escapeHtml(t.topic)}"></label>
      <button type="button" class="run-btn po-go" data-act="post">${licon(send ? 'send-horizontal' : 'send', 16)} <span>${verb}</span></button>
      ${goesOut(t, sched).system ? '<p class="post-hint po-later-note">It goes out at that time only while Marketing OS is running on this computer.</p>' : ''}
    </div>`;
  const tone = ['ready', 'waiting', 'failed'].includes(stage) ? 'now' : 'wait';
  return postStepHtml(name, tone, `${failed}${postCheckNote(t)}${send ? `<div class="au" data-channel="${/whatsapp/i.test(t.platform) ? 'whatsapp' : 'email'}"></div>` : ''}${controls}${advice}`);
}

// The brand check is part of the Post step (12 Dec 2026): what it found shows
// above the Post button, and it runs again on the words and picture together
// before anything goes out. Deeper check stays a link here.
const isOut = (t) => t.done || ['sent', 'done', 'scheduled'].includes(t.stage);
function postCheckNote(t) {
  const c = t.post.check;
  if (isOut(t) || (!t.post.words.needed && !c.warnings.length)) return '';
  const deeper = c.deeper ? draftLink(c.deeper, 'See the deeper check') : (t.post.words.draft && t.post.words.stage !== 'draft' ? '<button type="button" class="link-btn" data-act="deeper">Deeper check</button>' : '');
  if (!c.warnings.length) return deeper ? `<p class="post-check-ok">${deeper}</p>` : '';
  return `<div class="post-check"><p>${c.warnings.length} thing${c.warnings.length === 1 ? '' : 's'} to look at before it goes out:</p><ul class="post-warnings">${c.warnings.map((w) => `<li>${escapeHtml(w)}</li>`).join('')}</ul>${deeper}</div>`;
}

// Results: once a post is out, how many people saw it. From Meta for posts
// Marketing OS published, or typed in by the owner. Adds up by campaign on the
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
    return postStepHtml('Results', 'done', `<p><b>${escapeHtml(resultsLine(r))}</b></p><p class="post-hint">From ${/youtube|tiktok/i.test(t.platform || '') ? escapeHtml(/youtube/i.test(t.platform) ? 'YouTube' : 'TikTok') : 'your Page'}${when ? `, read ${escapeHtml(when)}` : ''}. Read again every hour.${r.link ? ` <a href="${escapeHtml(r.link)}" target="_blank" rel="noopener">Open the post</a>` : ''}</p>`);
  }
  if (r) {
    return postStepHtml('Results', 'done', `<p><b>${escapeHtml(resultsLine(r))}</b></p><p class="post-hint">You typed these${when ? ` on ${escapeHtml(when)}` : ''}.${own.link ? ` <a href="${escapeHtml(own.link)}" target="_blank" rel="noopener">Open the post</a>` : ''}</p><button type="button" class="link-btn" data-act="results">Change the numbers</button>${form}`);
  }
  // Facebook and Instagram with the Page connected: read every hour, also
  // when it was posted from the phone (found by its words and day, or by
  // the link pasted here).
  if (res.auto === 'link') {
    return postStepHtml('Results', 'now', `<p>Paste the video’s link on the Post step. Its views, likes and comments then come by themselves, every hour.</p><button type="button" class="link-btn" data-act="results">Type them myself</button>${form}`);
  }
  if (res.auto) {
    const linkBox = res.postedHere ? '' : `
      <div class="pr-find">
        <label class="pr-link-label">Not showing after a day? Paste the post’s link<input type="url" class="pr-find-link" placeholder="https://" value="${escapeHtml(t.post.when.link || '')}"></label>
        <div class="studio-row">${postBtn('results-link', 'Save the link', false)}</div>
      </div>`;
    return postStepHtml('Results', 'now', `<p>Its views, likes and comments come from your Page by themselves, every hour.</p>${linkBox}<button type="button" class="link-btn" data-act="results">Type them myself</button>${form}`);
  }
  const intro = '<p>After a few days, type the views, likes and comments from the app you posted on.</p>';
  return postStepHtml('Results', 'now', `${intro}<button type="button" class="secondary-btn post-btn" data-act="results">Add the numbers</button>${form}`);
}

// One status ladder for every post, four steps (12 Dec 2026): Words, Picture
// (or video), Post (the check, Now or At a time, Approve; scheduled is a state
// of this step) and Results. The Post rung is the only place anything can
// leave the business. 'done' means it is out and has its numbers.
const LADDER = [['words', 'Words'], ['picture', 'Picture'], ['post', 'Post'], ['results', 'Results']];
function postRung(t) {
  const p = t.post;
  if (t.done || t.stage === 'sent' || t.stage === 'done') return p.results && p.results.results ? 'done' : 'results';
  if (t.stage === 'scheduled' || t.stage === 'waiting' || t.stage === 'failed') return 'post';
  const wordsOk = !p.words.needed || p.words.stage === 'ready';
  if (!wordsOk) return 'words';
  const picOk = !p.picture.needed || (p.picture.media && p.picture.media.usable);
  return picOk ? 'post' : 'picture';
}
function postRungs(t) {
  // A post that needs no picture has no Picture rung.
  return LADDER.filter(([k]) => !(k === 'picture' && !t.post.picture.needed))
    .map(([k, l]) => (k === 'post' && isSendPost(t) ? [k, 'Send'] : [k, l]))
    .map(([k, l]) => (k === 'picture' && isVideoTask(t) ? [k, 'Video'] : [k, l]));
}
// The ladder as joined dots on the post's row: done, now, still to come.
function postDotsHtml(t, sched) {
  const rungs = postRungs(t, sched);
  const now = postRung(t);
  const at = now === 'done' ? rungs.length : rungs.findIndex(([k]) => k === now);
  const bad = t.stage === 'failed';
  return `<span class="pdots${bad ? ' is-bad' : ''}" role="img" aria-label="${rungs[at] ? `Step ${at + 1} of ${rungs.length}: ${escapeHtml(rungs[at][1])}` : 'All steps done'}">${rungs.map(([k, label], i) => {
    const done = i < at && trailOf(t, k);
    return `<i class="${i < at ? 'is-done' : i === at ? 'is-now' : ''}"><span>${escapeHtml(label)}${done ? ` · ${escapeHtml(trailWords(done))}` : ''}</span></i>`;
  }).join('')}</span>`;
}

/* ---- Who did each step, and when (after DLMI's restock progress) ----
 * The server's t.trail holds only what was recorded: the words' Use this,
 * the picture's check, the send's approval and outcome, the results. */
const trailDay = (at) => (at ? new Date(at).toLocaleDateString('en-MY', { day: 'numeric', month: 'short' }) : '');
function trailOf(t, k) {
  const tr = t.trail || {};
  if (k === 'words') return tr.words && { verb: 'Used', ...tr.words };
  if (k === 'picture') return tr.picture && { verb: 'Checked', ...tr.picture };
  if (k === 'post') {
    const p = tr.post || {};
    if (p.out) return { verb: isSendPost(t) ? 'Sent' : 'Posted', at: p.out.at, by: p.approved ? p.approved.by : '' };
    if (p.approved) return { verb: 'Approved', ...p.approved };
    if (p.prepared) return { verb: 'Sent for an OK', ...p.prepared };
    return null;
  }
  if (k === 'results') return tr.results && { verb: tr.results.by === 'Meta' ? 'From Meta' : 'Typed', at: tr.results.at, by: tr.results.by === 'Meta' ? '' : tr.results.by };
  return null;
}
const trailWords = (x) => [x.verb, trailDay(x.at), x.by].filter(Boolean).join(' · ');
// The open card's stepper (Component Library's Stepper: the line fills to the
// step it is on, a tick on each step done), with a date and a name under
// every step that has them.
function postTrailHtml(t) {
  const rungs = postRungs(t);
  const now = postRung(t);
  const at = now === 'done' ? rungs.length : rungs.findIndex(([k]) => k === now);
  const start = t.trail && t.trail.start ? `<p class="ptrail-start">Started by ${escapeHtml(t.trail.start.by)}</p>` : '';
  return `${start}<ol class="ptrail${t.stage === 'failed' ? ' is-bad' : ''}" style="--fill:${rungs.length > 1 ? Math.min(1, at / (rungs.length - 1)) : 1}" aria-label="Steps">${rungs.map(([k, label], i) => {
    const x = i < at || (k === 'post' && i === at) ? trailOf(t, k) : null;
    const state = i < at ? 'is-done' : i === at ? 'is-now' : '';
    return `<li class="${state}"${i === at ? ' aria-current="step"' : ''}><span class="ptrail-dot">${i < at ? licon('check', 12) : ''}</span><b>${escapeHtml(label)}</b>${x ? `<small>${escapeHtml([trailDay(x.at), x.by].filter(Boolean).join(' · ') || x.verb)}</small>` : ''}</li>`;
  }).join('')}</ol>`;
}
// What this post is waiting for, in a few words: [words, tone].
function postStatus(t) {
  if (RUNS.running(wordsKey(state.activeClient, t.id))) return ['Writing…', 'busy'];
  const send = isSendPost(t);
  if (t.stage === 'failed') return ['Did not go out', 'bad'];
  if (t.stage === 'scheduled') {
    const at = t.post.when.scheduledAt;
    return [at ? new Date(at).toLocaleString('en-MY', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : 'Scheduled', 'set'];
  }
  const rung = postRung(t);
  if (rung === 'done' || rung === 'results') return [send ? 'Sent' : 'Posted', 'good'];
  if (t.stage === 'waiting') return ['Waiting for your OK', 'todo'];
  if (rung === 'words') return [t.post.words.draft ? 'Read the words' : 'Write the words', 'todo'];
  if (rung === 'picture') {
    const pic = t.post.picture;
    if ((pic.poster && pic.poster.state === 'making') || (pic.media && pic.media.making)) return ['Making the picture', 'busy'];
    return [pic.media ? 'Check the picture' : 'Add a photo', 'todo'];
  }
  if (t.post.check.warnings.length) return ['Things to check', 'todo'];
  return [send ? 'Ready to send' : 'Ready to post', 'ready'];
}
// Nothing left to do before it goes out (or it already has).
const postIsReady = (t) => t.stage !== 'failed' && (['results', 'done'].includes(postRung(t)) || t.stage === 'scheduled'
  || (postRung(t) === 'post' && !t.post.check.warnings.length));

// The apps a post is for, as brand icon ids.
function postApps(platform) {
  const s = String(platform || '').toLowerCase();
  const ids = ['instagram', 'facebook', 'whatsapp', 'tiktok', 'linkedin', 'youtube', 'xiaohongshu', 'shopee', 'lazada'].filter((k) => s.includes(k));
  if (/email|newsletter|gmail/.test(s)) ids.push('email');
  return ids.length ? ids : ['website'];
}

// A post is one short row; clicking it opens the post under the row, and the
// one that was open closes.
function postCardHtml(t, sched) {
  const open = (state.openPost || {})[state.activeClient] === t.id;
  const [words, tone] = postStatus(t);
  return `
    <li class="post-card stage-row-${escapeHtml(t.stage)}${open ? ' is-open' : ''}" data-task="${escapeHtml(t.id)}">
      <button type="button" class="post-row" aria-expanded="${open}" aria-controls="post-${escapeHtml(t.id)}">
        <span class="post-apps">${postApps(t.platform).slice(0, 2).map((a) => brandIcon(a, 26)).join('')}</span>
        <span class="post-name"><b>${escapeHtml(t.topic)}</b>${t.platform ? `<small>${escapeHtml(t.platform)}</small>` : ''}</span>
        ${postDotsHtml(t, sched)}
        <span class="post-state is-${tone}">${escapeHtml(words)}</span>
        ${licon('chevron-down', 18, 'post-chev')}
      </button>
      <div class="post-body" id="post-${escapeHtml(t.id)}">${open ? postBodyHtml(t, sched) : ''}</div>
    </li>`;
}
function postBodyHtml(t, sched) {
  return `
    <div class="post-inner">
      <div class="post-split">
        <div class="post-left">
          ${postPreviewHtml(t)}
          ${postPictureStep(t)}
        </div>
        <div class="post-right">
          ${postTrailHtml(t)}
          <div class="post-steps">
            ${postWordsStep(t)}${postWhenStep(t, sched)}${postResultsStep(t)}
          </div>
          <div class="post-foot">
            <button type="button" class="link-btn week-remove">Remove this post</button>
          </div>
        </div>
      </div>
    </div>`;
}

// Whole days from today to a date (YYYY-MM-DD); null without one.
function daysUntil(date) {
  if (!date) return null;
  const today = new Date();
  return Math.round((Date.parse(`${date}T00:00:00Z`) - Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())) / 864e5);
}

// Posts in one list (13 Dec 2026: posts have no campaign; a campaign is a
// group of ads): the soonest post day first, then posts with no day, then
// the ones whose day has passed.
function postListHtml(plan, sched) {
  const at = (t) => {
    const left = daysUntil(t.postAt);
    return left === null ? 1e6 : left < 0 ? 3e6 - left : left;
  };
  const tasks = plan.tasks.map((t, i) => ({ t, at: at(t), i }))
    .sort((a, b) => a.at - b.at || a.i - b.i).map((x) => x.t);
  return `<ul class="week-tasks">${tasks.map((t) => postCardHtml(t, sched)).join('')}</ul>`;
}

/* ---------- Words step on the card ---------- */

// Writes a post's words with its tool, from the brief the owner gave on Home
// (or the plan's line). Runs in the background (runs.js): the card shows it
// is writing, and the draft is linked to the post by the server either way.
const wordsKey = (client, taskId) => `${client}|words|${taskId}`;
function writePostWords(t, client, rerender, files = []) {
  const key = wordsKey(client, t.id);
  if (RUNS.running(key)) return;
  if (state.postEditing) delete state.postEditing[t.id];
  // Writing again replaces the words, so edits to the old ones are dropped.
  dropUnsavedWords(client, t.id);
  RUNS.start({
    key, label: 'Writing a post', detail: t.topic, href: '#/posts', client, dropOnOpen: true, meta: { postId: t.id },
    url: '/run-skill',
    body: {
      skillName: t.skill, clientName: client, taskId: t.id, referenceFile: '', files,
      brief: t.brief || (t.platform ? `${t.platform} — ${t.topic}` : t.topic),
    },
  });
  rerender();
}
// Posts being written on this list: redraw each card when its words arrive.
function bindPostWords(el, plan, client, rerender) {
  plan.tasks.forEach((t) => RUNS.bind(wordsKey(client, t.id), () => el.isConnected && el.dataset.client === client && state.activeClient === client, {
    busy: tickPostWriting,
    done: (data, { late }) => {
      if (late) return; // the list was just drawn with the words in it
      showToast('Written. Read it, change anything, then click Use this.', 'success');
      state.focusPostId = t.id;
      rerender();
    },
    fail: (err, { late }) => {
      showToast(err.message || 'The words could not be written. Try again.', 'error');
      if (!late) rerender();
    },
  }));
}

// The seconds counter on cards that are writing.
function tickPostWriting() {
  clearInterval(state.postWritingTimer);
  state.postWritingTimer = setInterval(() => {
    const els = document.querySelectorAll('.pw-time[data-started]');
    if (!els.length) { clearInterval(state.postWritingTimer); return; }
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
    if (RUNS.running(wordsKey(root.dataset.client, card.dataset.task))) delete state.unsavedWords[key];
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
  if (!target) { paintPostPreview(card, ''); return; }
  let data;
  try { data = await fetchJson(`/history/${encodeURIComponent(target.dataset.file)}`); } catch (err) { target.textContent = 'Could not load the words.'; return; }
  const split = splitPostText(data.content);
  const post = split ? split.post : String(data.content || '');
  paintPostPreview(card, post.trim());
  if (target.classList.contains('pw-preview')) {
    const text = isSendPost(card.pvTask) ? broadcastText(post) : post.trim();
    target.textContent = text.length > 220 ? `${text.slice(0, 217)}…` : text;
    return;
  }
  card.pwSplit = split;
  card.pwNotes = [];
  card.pwOriginal = post;
  const kept = (state.unsavedWords || {})[unsavedKey(state.activeClient, card.dataset.task)];
  target.value = kept !== undefined ? kept : post;
  target.readOnly = false;
  renderPostNeeds(card);
  bindCardRewrite(card);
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
    <p class="pw-label">Fill in what's missing</p>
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

const cardRewriteKey = (card) => `${state.activeClient}|card-rewrite|${card.querySelector('.pw-editor').dataset.file}`;
function revisePostWords(card) {
  const input = card.querySelector('.pw-revise-notes');
  const editor = card.querySelector('.pw-editor');
  const notes = input.value.trim();
  if (!notes) { fieldError(input, 'Say what you want changed first.'); return; }
  RUNS.start({
    key: cardRewriteKey(card), label: 'Rewriting a post', detail: notes.slice(0, 60), href: '#/posts', client: state.activeClient,
    url: `/history/${encodeURIComponent(editor.dataset.file)}/revise`, body: { notes, currentText: postWordsFull(card) },
    meta: { notes, postId: card.dataset.task },
  });
}
// A rewrite of this card's words: still going, or done while away.
function bindCardRewrite(card) {
  const input = card.querySelector('.pw-revise-notes');
  const editor = card.querySelector('.pw-editor');
  const btn = card.querySelector('[data-act="rewrite"]');
  if (!input || !btn) return;
  RUNS.bind(cardRewriteKey(card), card, {
    busy: (run) => {
      card.querySelector('.pw-revise').hidden = false;
      input.value = run.meta.notes;
      btn.disabled = true;
      btn.textContent = 'Rewriting…';
      editor.readOnly = true;
    },
    idle: () => {
      btn.disabled = false;
      btn.textContent = 'Rewrite';
      editor.readOnly = false;
    },
    done: (data, { run }) => {
      const revised = String(data.revised || '').trim();
      card.pwSplit = splitPostText(revised);
      editor.value = card.pwSplit ? card.pwSplit.post : revised;
      (card.pwNotes = card.pwNotes || []).push(run.meta.notes);
      input.value = '';
      card.querySelector('.pw-revise').hidden = true;
      renderPostNeeds(card);
      showToast('Rewritten. Check it, then click Use this.', 'success');
    },
    fail: (err, { run }) => {
      card.querySelector('.pw-revise').hidden = false;
      input.value = run.meta.notes;
      showToast(err.message || 'Could not rewrite it.', 'error');
    },
  });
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
  const next = t.post.picture.needed && !(t.post.picture.media && t.post.picture.media.usable) ? 'the picture' : isSendPost(t) ? 'send it' : 'post it';
  showToast(`${data.learned ? 'Saved. Your changes will shape later drafts.' : 'Saved.'} Next: ${next}.`, 'success');
  rerender();
}

// Now or At a time, switched on the card without drawing it again.
function setPostMode(card, t, mode) {
  (state.postMode = state.postMode || {})[t.id] = mode;
  const box = card.querySelector('.po');
  box.classList.toggle('is-now', mode === 'now');
  box.classList.toggle('is-later', mode === 'later');
  box.querySelectorAll('.po-tab').forEach((b) => {
    const on = b.dataset.act === `mode-${mode}`;
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', String(on));
  });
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
      // Photos & videos over this post: the owner picks the product photo,
      // types an idea, then clicks Make.
      'make-picture': () => {
        const tall = /stor(y|ies)|reel|tiktok/i.test(t.platform || '');
        state.studioHandoff = { client, taskId: t.id, postTopic: t.topic, skillName: '', draft: '', ...(tall ? { aspect: '9:16' } : {}) };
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
        openStudioFrom({ text: data.content, skillName: skillOfDraft(file), draft: file, taskId: t.id, postTopic: t.topic, card: studioCardOf(data.make), sheet: rerender });
      },
      'mode-now': () => setPostMode(card, t, 'now'),
      'mode-later': () => setPostMode(card, t, 'later'),
      post: async () => {
        const stage = t.post.words.stage;
        if (t.post.words.needed && !['ready', 'waiting', 'failed'].includes(stage)) {
          showToast(t.post.words.draft ? 'Click Use this on the words first.' : 'Write the words first.', 'error');
          return;
        }
        let at = '';
        if (postMode(t) === 'later') {
          const input = card.querySelector('.post-when-input');
          if (!input.value) { showToast('Pick a date and time.', 'error'); return; }
          if (Date.parse(input.value) < Date.now() + 2 * 60 * 1000) { showToast('That time has passed. Pick a later one, or choose Now.', 'error'); return; }
          at = new Date(input.value).toISOString();
        }
        const btn = card.querySelector('.po-go');
        btn.disabled = true;
        try { await sendPost({ t, at, sched, client, card, done: rerender }); } finally { btn.disabled = false; }
      },
      // A scheduled post: a new time (also how a failed one is tried again), or cancel.
      'out-move': () => openMoveScheduled(t.post.when.out, rerender),
      'out-cancel': () => cancelScheduled(t.post.when.out, rerender),
      // Pay to show this post to more people (boost-view.js).
      advertise: () => openAdvertise({ links: [...((t.post.when.out && t.post.when.out.links) || []), ...(t.post.when.link ? [t.post.when.link] : [])], draft: wordsDraft || '', app: adAppOf(t.platform), text: t.topic || '' }),
      results: () => {
        const box = card.querySelector('.post-results-form');
        box.hidden = !box.hidden;
        if (!box.hidden) box.querySelector('input').focus();
      },
      'results-save': async () => {
        await postDashboard(`/plan/tasks/${encodeURIComponent(t.id)}/results`, { clientName: client, results: readResultFields(card) });
        showToast('Saved. It counts on the Insights page.', 'success');
        rerender();
      },
      'results-link': async () => {
        const link = card.querySelector('.pr-find-link').value.trim();
        await patch(t.id, { link });
        showToast(link ? 'Saved. Its numbers show here after the next hourly read.' : 'Link taken off.', 'success');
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
    card.querySelector('.post-row').addEventListener('click', () => {
      const now = !card.classList.contains('is-open');
      const top = card.getBoundingClientRect().top;
      keepUnsavedWords(el);
      el.querySelectorAll('.post-card.is-open').forEach((x) => setPostOpen(x, false));
      (state.openPost = state.openPost || {})[client] = now ? t.id : '';
      if (now) setPostOpen(card, true);
      // A post closing above must not move the row that was clicked.
      window.scrollBy({ top: card.getBoundingClientRect().top - Math.max(top, 72), behavior: 'instant' });
    });
    // The post is only drawn (and its words only loaded) once it is opened.
    card.fillPost = () => {
      card.querySelector('.post-body').innerHTML = postBodyHtml(t, sched);
      wireBody();
      tickPostWriting();
    };
    const wireBody = () => {
      card.pvTask = t;
      loadPostWords(card);
      loadAudience(card, t);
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
            t.post.when.postAt = whenInput.value ? new Date(whenInput.value).toISOString() : '';
            // Facebook, Instagram and email go out by themselves once the
            // owner presses Post; everything else is a reminder in Needs you.
            const msg = goesOut(t, sched).system ? `Date saved. Press ${isSendPost(t) ? 'Send' : 'Post'} to put it on the calendar.` : 'Date saved. Needs you reminds you on the day.';
            showToast(whenInput.value ? msg : 'Date taken off.', 'success');
          } catch (err) { showToast(err.message, 'error'); }
        });
      }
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
    };
    if (card.classList.contains('is-open')) wireBody();
  });
}
// Opens or closes one post in place. The panel grows from its row.
function setPostOpen(card, open) {
  if (!card || card.classList.contains('is-open') === open) return;
  const body = card.querySelector('.post-body');
  card.classList.toggle('is-open', open);
  card.querySelector('.post-row').setAttribute('aria-expanded', String(open));
  if (!open) { body.innerHTML = ''; return; }
  card.fillPost();
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  body.animate([{ height: '0px', opacity: 0 }, { height: `${Math.min(body.scrollHeight, 700)}px`, opacity: 1 }], { duration: 260, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
}

// A week's plan made by Content Strategy & Bets, or the form to make one.
// Each task opens its skill with the task as the brief; the draft made is
// linked back, so the task's stage follows it.
// The week plan and its post cards (Words, Picture, When, Check), shown on
// the Posts page (off Home since 29 Nov 2026, Posts page since 30 Nov).
// Saved plans stay in Drafts.
// What past posts show (learn.js): counted by the server from this business's
// posts, results and customer messages, the last 4 weeks and all time. Open
// before planning, folded once the week has a plan.
function learnHtml(learn, open) {
  if (!learn) return '';
  const body = `
    ${[['Last 4 weeks', learn.facts], ['All time', learn.all || []]].filter(([, list]) => list.length).map(([title, list]) => `<h4 class="learn-h">${title}</h4><ul class="learn-facts">${list.map((f) => `<li>${escapeHtml(f.text)}</li>`).join('')}</ul>`).join('')}
    ${learn.hint ? '<p class="learn-note">Only a few posts have numbers, so treat these as hints, not rules.</p>' : ''}
    ${learn.empty ? `<p class="learn-note">${escapeHtml(learn.empty)}</p>` : ''}`;
  return open
    ? `<section class="learn-box"><h3>What your posts show</h3>${body}</section>`
    : `<details class="learn-box"><summary>What your posts show</summary>${body}</details>`;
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

// The form that plans the week (Content Strategy & Bets, in the background).
const planRunKey = (client) => `${client}|plan`;
function planFormHtml(plan, again) {
  return `
    <div class="week-form" id="week-form">
      <div class="week-form-row">
        <label class="brief-label week-hours">How many posts this week?
          <input type="number" id="week-hours" min="1" max="14" step="1" value="${escapeHtml(String((plan && plan.posts) || 3))}">
        </label>
        <label class="brief-label week-notes">Anything happening that week? (optional)
          <input type="text" id="week-notes" autocomplete="off" placeholder="e.g. new Christmas brunch set from 1 Dec, closed 25 Dec" value="${escapeHtml((plan && plan.notes) || '')}">
        </label>
      </div>
      ${again ? '<p class="week-note">Planning again adds new posts. Posts you already started or posted are kept.</p>' : ''}
      <button type="button" class="run-btn" id="week-plan-btn">Plan my week</button>
      <div class="loading-state" id="week-loading" hidden>Planning your week<span class="dots"><span>.</span><span>.</span><span>.</span></span></div>
      <div id="week-steps"></div>
    </div>`;
}
// Make the videos for me: an Ad film for each video post of the week that
// has no video, planned and drawn up to its one stop (ad-film.js). No clip
// is made and nothing is paid until the owner opens each one.
const isVideoTask = (t) => Boolean(t.video) || /script-writing|video-production/.test(t.skill || '') || /reels|tiktok|youtube|shorts|video/i.test(`${t.platform || ''} ${t.topic || ''}`);
function filmWeekHtml(plan) {
  const n = plan.tasks.filter((t) => isVideoTask(t) && !t.testOf && !t.done && !t.media).length;
  if (!n) return '';
  return `<div class="week-films" id="week-films">${licon('clapperboard', 16)} <span>${n} video ${n === 1 ? 'post has' : 'posts have'} no video yet.</span>
    <button type="button" class="secondary-btn" data-film-week>Make the videos for me</button><div data-film-week-step></div></div>`;
}
function wireFilmWeek(el, client, rerender) {
  const box = el.querySelector('#week-films');
  if (!box) return;
  const key = `${client}|film-week`;
  const btn = box.querySelector('[data-film-week]');
  btn.addEventListener('click', () => RUNS.start({ key, client, label: 'Making this week\'s Ad films', href: '#/posts', url: '/films/week', body: { clientName: client } }));
  RUNS.bind(key, box, {
    busy: (run) => { btn.disabled = true; box.querySelector('[data-film-week-step]').innerHTML = run ? RUNS.stepsHtml(run) : ''; },
    idle: () => { btn.disabled = false; box.querySelector('[data-film-week-step]').innerHTML = ''; },
    done: (out) => {
      const n = (out.films || []).length;
      showToast(`${n} Ad film${n === 1 ? '' : 's'} drawn. Open each video post's Add a video to check the pictures and the cost.${out.stopped ? ` One stopped: ${out.stopped}` : ''}`, 'success');
      rerender();
    },
    fail: (err) => { btn.disabled = false; showToast(err.message, 'error'); },
  });
}
function wirePlanForm(root, client) {
  root.querySelector('#week-plan-btn').addEventListener('click', () => {
    const posts = Number(root.querySelector('#week-hours').value);
    const notes = root.querySelector('#week-notes').value.trim();
    RUNS.start({
      key: planRunKey(client), label: 'Planning your week', detail: notes.slice(0, 60), href: '#/posts', client,
      url: '/plan', body: { clientName: client, posts, notes }, meta: { posts, notes },
    });
  });
}
// Shows the run in the form, or the form ready again when there is none.
function planFormBusy(root, run) {
  const btn = root.querySelector('#week-plan-btn');
  btn.disabled = Boolean(run);
  btn.classList.toggle('pulsing', Boolean(run));
  root.querySelector('#week-loading').hidden = !run;
  root.querySelector('#week-steps').innerHTML = run ? RUNS.stepsHtml(run) : '';
  if (!run) return;
  root.querySelector('#week-hours').value = run.meta.posts;
  root.querySelector('#week-notes').value = run.meta.notes;
}
function openPlanAgain(client, plan) {
  if (state.planModal) return;
  const m = openModal({
    title: 'Plan my week', size: 'lg', html: `${planFormHtml(plan, true)}<div id="week-result"></div>`,
    onClose: () => { state.planModal = null; },
  });
  state.planModal = m;
  wirePlanForm(m.body, client);
  const run = RUNS.running(planRunKey(client));
  if (run) planFormBusy(m.body, run);
}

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
  const sched = await loadScheduleStatus();
  if (client !== state.activeClient) return;
  const plan = data.plan;
  // A post being removed (its Undo still showing) stays off the list, so a
  // redraw in those seconds never brings it back.
  if (plan && state.removingPosts) plan.tasks = plan.tasks.filter((t) => !state.removingPosts.has(`${client}:${t.id}`));
  // Words typed on a card but not used yet survive this redraw.
  keepUnsavedWords(el);
  el.dataset.client = client;
  // Which post is open: the one just asked for, else the one left open. A
  // plan with one post shows it straight away.
  const opened = (state.openPost = state.openPost || {});
  const focusId = state.focusPostId;
  state.focusPostId = '';
  if (plan && focusId && plan.tasks.some((t) => t.id === focusId)) opened[client] = focusId;
  if (plan && opened[client] === undefined && plan.tasks.length === 1) opened[client] = plan.tasks[0].id;

  if (!plan || !plan.tasks.length) {
    el.innerHTML = `
      <section class="week-card">
        <div class="week-head">
          <div>
            <h2 class="week-title"><span>${data.upcoming ? 'Next week' : 'This week'}</span>: ${escapeHtml(data.label)}</h2>
          </div>
        </div>
        ${learnHtml(data.learn, true)}
        ${planFormHtml(plan, false)}
        <div id="week-result"></div>
      </section>`;
  } else {
    const finished = plan.tasks.filter(postIsReady).length;
    const pct = Math.round((finished / plan.tasks.length) * 100);
    el.innerHTML = `
      <section class="week-card">
        <div class="week-head">
          <div>
            <h2 class="week-title"><span>${data.upcoming ? 'Next week' : 'This week'}</span>: ${escapeHtml(data.label)}</h2>
          </div>
          <div class="week-progress" aria-label="${finished} of ${plan.tasks.length} ready or done">
            <span><strong>${finished}</strong> of ${plan.tasks.length} ready or done</span>
            <span class="week-bar"><span style="width:${pct}%"></span></span>
          </div>
        </div>
        ${learnHtml(data.learn, false)}
        ${filmWeekHtml(plan)}
        ${postListHtml(plan, sched)}
      </section>`;
  }

  const rerender = () => renderHomeWeek(el);

  // The first plan has its form on the page; after that Plan my week (beside
  // New post) opens it over the page. Closing it never stops the planning.
  const hasPlan = Boolean(plan && plan.tasks.length);
  const againBtn = document.getElementById('plan-again');
  const form = () => (hasPlan ? state.planModal && state.planModal.body : el);
  if (againBtn) {
    againBtn.hidden = !hasPlan;
    againBtn.onclick = () => openPlanAgain(client, plan);
  }
  if (!hasPlan) wirePlanForm(el, client);
  const planBusy = (run) => {
    if (againBtn) againBtn.textContent = run ? 'Planning…' : 'Plan my week';
    if (form()) planFormBusy(form(), run);
  };
  RUNS.bind(planRunKey(client), () => el.isConnected && el.dataset.client === client && state.activeClient === client, {
    busy: planBusy,
    idle: () => planBusy(null),
    done: (out, { late }) => {
      if (!out.found) {
        if (hasPlan) openPlanAgain(client, plan);
        form().querySelector('#week-result').innerHTML = `
          <div class="week-empty">
            <p>The plan has no posts yet, usually because it needs more details. Here's what it said:</p>
            <pre class="output-text">${escapeHtml(out.output || '')}</pre>
          </div>`;
        return;
      }
      if (state.planModal) state.planModal.close();
      showToast(`Planned ${out.found} post${out.found === 1 ? '' : 's'} for this week.`, 'success');
      if (!late) rerender();
    },
    fail: (err) => showToast(err.message, 'error'),
  });

  if (!hasPlan) return;

  wireFilmWeek(el, client, rerender);
  wirePostCards(el, plan, client, rerender, sched);
  bindPostWords(el, plan, client, rerender);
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
  if (focusId) {
    const card = el.querySelector(`.post-card[data-task="${CSS.escape(focusId)}"]`);
    if (card) {
      card.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      card.classList.add('post-focus');
      setTimeout(() => card.classList.remove('post-focus'), 2400);
    }
  }
}
// Refresh whatever page is behind the panel that shows drafts.
// A rewrite asked for in the panel or in All drafts. It is not saved until
// the owner clicks Use this, so it is held (keep) until then.
const rewriteKey = (file) => `${state.activeClient}|rewrite|${file}`;
function startRewrite(key, file, body) {
  RUNS.start({
    key, label: 'Rewriting a draft', detail: String(body.notes).slice(0, 60), href: `#/history?open=${encodeURIComponent(file)}`,
    client: state.activeClient, url: `/history/${encodeURIComponent(file)}/revise`, body, keep: true, meta: { notes: body.notes },
  });
}
function onDraftWritten() {
  if (['/', '/posts', '/history'].includes(currentRoute())) router();
}

/* ---------- Post a Ready draft to Facebook and Instagram (owner only) ---------- */

// Value for a datetime-local input, in this computer's time zone.
function toLocalInput(ms) {
  const d = new Date(ms);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

// Whether this business can post to Facebook and Instagram (its own Page
// connected) and send email posts (Gmail on). Cached per business.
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

// The online copy may sit behind a host with a small request limit: a big photo is
// made smaller first (longest side 2400 px, JPEG). On the owner's computer
// every file goes as it is.
const ONLINE_MAX_BYTES = 3 * 1024 * 1024;
async function smallerPhoto(file) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 2400 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise((r) => { canvas.toBlob(r, 'image/jpeg', 0.86); });
  return blob ? new File([blob], file.name.replace(/\.[^.]+$/, '.jpg'), { type: 'image/jpeg' }) : file;
}
async function readFileBase64(file) {
  if (state.team && state.team.online && file && file.size > ONLINE_MAX_BYTES && /^image\/(jpeg|png|webp|heic|heif)$/i.test(file.type || '')) {
    try { file = await smallerPhoto(file); } catch (err) { /* sent as it is */ }
  }
  if (state.team && state.team.online && file && file.size > ONLINE_MAX_BYTES) {
    throw new Error('This file is too big for the online copy (3 MB at most). On your own computer there is no such limit.');
  }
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
  wrap.className = `sched-modal${opts.now ? ' is-now' : ''}`;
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
  const modeLine = `${st.allowed ? '<p class="pp-mode pp-live">Posts for real on your Page, only after you approve it below.</p>' : ''}${opts.ai ? '<p class="pp-mode">Made with AI. Posting from here can\'t switch on Meta\'s "AI info" label: to show it, post this one from the Facebook or Instagram app and turn the label on there.</p>' : ''}`;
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
          <div class="brief-label">When
            <div class="sched-checks">
              <label><input type="radio" name="sched-mode" value="later"${opts.now ? '' : ' checked'}> At a time</label>
              <label><input type="radio" name="sched-mode" value="now"${opts.now ? ' checked' : ''}> Now</label>
            </div>
            <input type="datetime-local" id="sched-when" value="${escapeHtml(toLocalInput(startAt))}" aria-label="Date and time (${escapeHtml(tz)})">
          </div>
        </div>
        <label class="brief-label" for="sched-media">Photo or video
          <input type="file" id="sched-media" accept=".jpg,.jpeg,.png,.mp4,.mov">
        </label>
        ${library.length ? `<label class="brief-label" for="sched-library">Or one from <a href="#/studio">Photos &amp; videos</a>
          <select id="sched-library"><option value="">None</option>${library.map((i) => `<option value="${escapeHtml(i.id)}"${i.id === opts.mediaId ? ' selected' : ''}>${escapeHtml(`${i.source === 'upload' ? 'Your photo' : i.kind === 'video' ? 'AI video (checked)' : 'AI photo (checked)'}: ${i.title}`)}</option>`).join('')}</select>
        </label>` : ''}
        <p class="sched-note">Facebook and Instagram posts need one. Photos up to 8 MB (.jpg, .png), videos up to 100 MB (.mp4, .mov; a Reel on Instagram). Marketing OS must be running at the post time.</p>
        <label class="brief-label" for="sched-alttext">Describe the photo (optional, for people using screen readers)
          <input type="text" id="sched-alttext" autocomplete="off">
        </label>
        <button type="button" class="run-btn" id="sched-check-btn">Check</button>
        <div class="loading-state" id="sched-loading" hidden>Checking with Meta<span class="dots"><span>.</span><span>.</span><span>.</span></span></div>
      </div>
      <div id="sched-check" hidden></div>`;
  wrap.innerHTML = `
    <div class="sched-backdrop"></div>
    <div class="sched-box" role="dialog" aria-modal="true" aria-labelledby="sched-title">
      <div class="sched-head">
        <h3 id="sched-title">Post this</h3>
        <button type="button" class="ref-modal-close" id="sched-close" aria-label="Close">&times;</button>
      </div>
      ${modeLine}
      ${st.allowed ? form : `<p class="sched-blocked">${escapeHtml(st.reason || 'Facebook and Instagram posting is not set up for this business.')}</p>`}
    </div>`;
  layerHost().appendChild(wrap);

  // Leaving after Check: the prepared post is dropped again.
  const discard = async () => {
    if (!actionId) return;
    const id = actionId;
    actionId = '';
    try { await postDashboard(`/actions/${encodeURIComponent(id)}/decide`, { decision: 'reject', confirm: true }); } catch (err) { /* already gone */ }
    refreshMenuCounts();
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
  wrap.querySelectorAll('input[name="sched-mode"]').forEach((r) => r.addEventListener('change', () => {
    wrap.classList.toggle('is-now', r.value === 'now' && r.checked);
  }));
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
    const postNow = (wrap.querySelector('input[name="sched-mode"]:checked') || {}).value === 'now';
    const file = wrap.querySelector('#sched-media').files[0];
    const libSel = wrap.querySelector('#sched-library');
    const fromLibrary = !file && libSel && library.find((i) => i.id === libSel.value);
    if (!platforms.length) { showToast('Pick Facebook, Instagram, or both.', 'error'); return; }
    if (!postNow && !whenVal) { showToast('Pick a date and time.', 'error'); return; }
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
        scheduledAt: postNow ? '' : new Date(whenVal).toISOString(),
        postNow,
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
      wrap.classList.remove('is-auto');
    }
  });
  // From a post that has its words, photo and time: straight to the check.
  const lib = wrap.querySelector('#sched-library');
  if (opts.auto && textEl.value.trim() && opts.mediaId && lib && lib.value === opts.mediaId) {
    wrap.classList.add('is-auto');
    checkBtn.click();
  }

  function renderCheck(out) {
    const a = out.action;
    const warnings = a.warnings || [];
    const blockers = out.blockers || [];
    editEl.hidden = true;
    checkEl.hidden = false;
    const results = [
      ...(blockers.length ? blockers.map((b) => `<li class="bad">✕ ${escapeHtml(b)}</li>`) : ['<li class="good">✓ Meta: ready to post once you approve</li>']),
      ...(warnings.length ? warnings.map((w) => `<li class="warn">! ${escapeHtml(w)}</li>`) : ['<li class="good">✓ Brand check: nothing flagged</li>']),
    ].join('');
    checkEl.innerHTML = `
      <div class="sched-summary">${escapeHtml(a.summary || '')}</div>
      <ul class="sched-results">${results}</ul>
      <div class="approval-preview-label">Exactly what will go out</div>
      <pre class="approval-preview">${escapeHtml(a.preview || '')}</pre>
      ${blockers.length ? '<p class="sched-note">Fix these first, or go back and untick the app that can\'t be posted to yet. How to make a Page token with the right permissions: docs/APP_SETUP.md, under Facebook and Instagram posting.</p>' : ''}
      ${!blockers.length && warnings.length ? "<label class=\"approval-ack\"><input type=\"checkbox\" id=\"sched-ack\"> I've read the brand check and still want to post this.</label>" : ''}
      ${!blockers.length && a.signOff ? `<label class="approval-ack signoff-ack"><input type="checkbox" id="sched-signoff"> ${escapeHtml(a.signOff)}</label>` : ''}
      <div class="approval-actions">
        ${blockers.length ? '' : `<button type="button" class="confirm-btn" id="sched-go">${a.summary && / now$/.test(a.summary) ? 'Post now' : 'Schedule it'}</button>`}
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
        const st2 = res.action.status;
        if (!['scheduled', 'published'].includes(st2)) {
          wrap.remove();
          release();
          state.history = null;
          router();
          throw new Error(res.action.result || 'It was not posted.');
        }
        if (st2 === 'published') showToast(res.action.result || 'Posted.', 'success');
        else showToast('Scheduled. It goes out at its time.', 'success', { label: 'See the calendar', ms: 6000, onClick: () => { location.hash = '#/calendar'; } });
        wrap.remove();
        release();
        state.history = null;
        refreshMenuCounts();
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
  if (!state.resultsQuery) state.resultsQuery = { period: 'last_7', since: '', until: '', compare: 'previous', cSince: '', cUntil: '' };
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

function campaignsCsv(r) {
  const head = ['Campaign', 'Campaign ID', 'Goal', 'Spend (RM)', 'Results', 'Cost per result (RM)', 'CTR (%)', 'ROAS', 'Frequency', 'Check', 'Why'];
  const cell = (v) => {
    const s = v === null || v === undefined ? '' : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = r.campaigns.map((c) => [c.name, c.id, r.goalDefs[c.goal].label, c.spend, c.goal === 'views' ? c.reach : c.results, c.costPerResult, c.ctr, c.goal === 'sales' ? c.roas : '', c.frequency, c.check.label, c.check.why]);
  return [head, ...lines].map((row) => row.map(cell).join(',')).join('\r\n');
}

// The Ad results page itself is in ads-view.js.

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

// What the owner can do with one AI photo or video, under its preview.
function mediaActionsHtml(i, forPost) {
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
  return `${mediaBadge(i)}
    ${i.error ? `<div class="media-error">${escapeHtml(i.error)}</div>` : ''}
    <div class="media-actions">${btns.join('')}</div>`;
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
  clean: 'e.g. "slight reflection on the surface"',
  lifestyle: 'e.g. "on a wooden coffee shop table with a cup of coffee beside it"',
  festive: 'e.g. "festive open house table with green and gold decorations"',
  flatlay: 'e.g. "on light marble with a few green leaves and cookies"',
  banner: 'e.g. "soft pastel pink background"',
  custom: 'e.g. "on a shelf in a bright, modern pharmacy"',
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
// The card a draft's Photos & videos button opens with: a video plan first.
const studioCardOf = (make) => (make || []).find((c) => c.type === 'video_plan') || (make || []).find((c) => c.type === 'photo' || c.type === 'video');

// Opens Photos & videos filled in from a draft's text. taskId/postTopic tie
// what is made there to a post on Home.
// A make card (checked by the server) gives the exact settings; older
// drafts without one fall back to reading the draft's text.
function studioBriefFromCard(card) {
  if (!card) return null;
  if (card.type === 'photo') return { preset: card.preset, scene: card.scene, aspect: card.aspect, count: card.count };
  if (card.type === 'video') return { motion: card.motion, note: card.note, aspect: card.aspect };
  if (card.type === 'video_plan') return { videoPlan: card };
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

// A product photo picker after the Component Library's Combobox: the
// chosen photo with its name on a button; the list shows a small picture
// and the name of each, with search once there are more than 6.
function photoPickerHtml(choices, sel) {
  return `<div class="photo-pick">
    <button type="button" class="photo-pick-btn" aria-haspopup="listbox" aria-expanded="false"><img src="${escapeHtml(mediaSrc(sel))}" alt=""><span>${escapeHtml(sel.title)}</span>${licon('chevrons-up-down', 16)}</button>
    <div class="photo-pick-pop" hidden>
      ${choices.length > 6 ? '<input type="search" class="photo-pick-q" placeholder="Search photos" aria-label="Search photos" autocomplete="off">' : ''}
      <ul class="photo-pick-list" role="listbox" aria-label="Your product photo">${choices.map((c, n) => `<li role="option" class="photo-pick-opt${c.id === sel.id ? ' on' : ''}" data-pick="${escapeHtml(c.id)}" data-name="${escapeHtml(String(c.title || '').toLowerCase())}" aria-selected="${c.id === sel.id}" tabindex="-1" style="--i:${Math.min(n, 10)}"><img src="${escapeHtml(mediaSrc(c))}" alt="" loading="lazy"><span>${escapeHtml(c.title)}</span>${licon('check', 15)}</li>`).join('')}</ul>
      <p class="photo-pick-none" hidden>No photo with that name.</p>
    </div>
  </div>`;
}
function wirePhotoPicker(root, onPick) {
  const box = root.querySelector('.photo-pick');
  if (!box) return;
  const btn = box.querySelector('.photo-pick-btn');
  const pop = box.querySelector('.photo-pick-pop');
  const q = box.querySelector('.photo-pick-q');
  const opts = () => [...box.querySelectorAll('.photo-pick-opt:not([hidden])')];
  const close = () => { pop.hidden = true; btn.setAttribute('aria-expanded', 'false'); document.removeEventListener('pointerdown', outside); };
  const outside = (e) => { if (!box.contains(e.target)) close(); };
  const open = () => {
    pop.hidden = false;
    btn.setAttribute('aria-expanded', 'true');
    document.addEventListener('pointerdown', outside);
    (q || box.querySelector('.photo-pick-opt.on') || opts()[0]).focus();
  };
  btn.addEventListener('click', () => (pop.hidden ? open() : close()));
  if (q) q.addEventListener('input', () => {
    const t = q.value.trim().toLowerCase();
    box.querySelectorAll('.photo-pick-opt').forEach((o) => { o.hidden = Boolean(t) && !o.dataset.name.includes(t); });
    box.querySelector('.photo-pick-none').hidden = opts().length > 0;
  });
  box.addEventListener('click', (e) => { const o = e.target.closest('[data-pick]'); if (o) { close(); onPick(o.dataset.pick); } });
  box.addEventListener('keydown', (e) => {
    const list = opts();
    const i = list.indexOf(document.activeElement);
    if (e.key === 'Escape') { e.preventDefault(); close(); btn.focus(); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); if (pop.hidden) open(); else (list[i + 1] || list[0]).focus(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); (list[i - 1] || list.at(-1)).focus(); }
    else if (e.key === 'Enter' && i >= 0) { e.preventDefault(); close(); onPick(list[i].dataset.pick); }
  });
}

// See a photo or video big over a blurred page. Click outside, the close
// button or Escape closes it.
function openZoom(src, kind) {
  if (!src) return;
  const wrap = document.createElement('div');
  wrap.className = 'zoom-view';
  wrap.setAttribute('role', 'dialog');
  wrap.setAttribute('aria-modal', 'true');
  wrap.setAttribute('aria-label', 'Picture, big');
  wrap.innerHTML = `<button type="button" class="zoom-x" aria-label="Close">${licon('x', 22)}</button>${kind === 'video'
    ? `<video class="zoom-media" src="${escapeHtml(src)}" controls autoplay playsinline></video>`
    : `<img class="zoom-media" src="${escapeHtml(src)}" alt="">`}`;
  document.body.appendChild(wrap);
  const prev = document.activeElement;
  const close = () => {
    wrap.classList.remove('is-open');
    document.removeEventListener('keydown', onKey);
    setTimeout(() => wrap.remove(), 200);
    if (prev && prev.focus) prev.focus();
  };
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', onKey);
  wrap.addEventListener('click', (e) => { if (!e.target.closest('.zoom-media') || e.target.closest('.zoom-x')) close(); });
  requestAnimationFrame(() => wrap.classList.add('is-open'));
  wrap.querySelector('.zoom-x').focus();
}

// opts.sheet: shown over a post card (Picture step) instead of as a page;
// opts.onClose takes the owner back to the card.
async function renderStudio(view, opts = {}) {
  const tabsHtml = '';
  view.innerHTML = `${tabsHtml}<div class="empty-state">Loading...</div>`;
  const [st, data] = await Promise.all([fetchJson(`/media/status?${mediaQ()}`), fetchJson(`/media?${mediaQ()}`)]);
  state.studioSel = state.studioSel || {};
  let items = data.items;
  const pick = () => {
    const chosen = items.find((i) => i.id === state.studioSel[state.activeClient]);
    // A product photo only: an uploaded video clip is never the product photo.
    return chosen && mediaUsable(chosen) && chosen.source !== 'canva' && chosen.kind !== 'video' ? chosen : items.find((i) => i.source === 'upload' && i.kind !== 'video') || null;
  };
  // Canva is retired (connectors.json): its controls show only if it returns.
  const useCanva = Boolean(st.canva && st.canva.offered);
  const vModel = st.higgsfield.models[0] || {};
  const hand = state.studioHandoff && state.studioHandoff.client === state.activeClient ? state.studioHandoff : null;
  const handBanner = hand ? `
    <div class="studio-handoff" role="status">
      <p>${hand.draft
        ? `Filled in from your <a href="#/history?open=${encodeURIComponent(hand.draft)}">${escapeHtml(toLabel(hand.skillName || 'skill'))} draft</a>${hand.postTopic ? ` for the post “${escapeHtml(hand.postTopic)}”` : ''}. `
        : `For the post “${escapeHtml(hand.postTopic)}”`}</p>
      <div class="studio-row">${hand.taskId ? (opts.sheet ? '<button type="button" class="secondary-btn" id="st-hand-back">Back to this post</button>' : '<a class="secondary-btn" href="#/posts">Back to this post</a>') : ''}${opts.sheet ? '' : '<button type="button" class="link-btn" id="st-hand-clear">Clear</button>'}</div>
    </div>` : '';
  // Shown only when something is in the way: not set up, or today's limit is used.
  const photoLimit = () => st.used.images >= st.limits.images;
  const videoLimit = () => st.used.videos >= st.limits.videos || (st.used.videoSeconds || 0) >= st.limits.videoSeconds;
  const statusHtml = () => [
    st.gemini.ready ? '' : 'Photos (Gemini): not set up',
    st.higgsfield.ready ? '' : 'Videos (Higgsfield): not set up',
    st.gemini.ready && photoLimit() ? `Photo limit reached today (${st.limits.images})` : '',
    st.higgsfield.ready && videoLimit() ? `Video limit reached today (${st.limits.videos} videos or ${Math.round(st.limits.videoSeconds / 60)} minutes)` : '',
  ].filter(Boolean).map((x) => `<span class="studio-chip off">${escapeHtml(x)}</span>`).join('');
  const radio = (name, entries) => entries.map(([id, label], n) => `<label class="studio-pick"><input type="radio" name="${name}" value="${escapeHtml(id)}"${n === 0 ? ' checked' : ''}><span>${escapeHtml(label)}</span></label>`).join('');

  view.innerHTML = `
    ${tabsHtml}
    <div class="hero hero-wide">
      <h1>${opts.sheet ? 'Picture for this post' : 'Photos &amp; videos'}</h1>
    </div>
    ${handBanner}
    <div class="studio-status" id="st-status" role="status"></div>
    <div class="studio-grid">
      <section class="studio-card" data-st-step="1">
        <h2><span class="studio-step">1</span> Your product photo</h2>
        <div class="studio-source">
        <div id="st-selected"></div>
        <label class="studio-drop">
          <input type="file" id="st-file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp">
          <span><b>Upload a product photo</b><br><small>JPG, PNG or WebP, up to 7 MB</small></span>
        </label>
        </div>
      </section>
      <section class="studio-card" data-st-step="2">
        <h2><span class="studio-step">2</span> New picture<span class="studio-lock" hidden>${licon('lock', 14)} Finish step 1 first</span></h2>
        <div class="studio-split">
        <div class="studio-show" id="st-show-photo"></div>
        <div class="studio-form">
        <div class="studio-chips" role="radiogroup" aria-label="Kind of photo">${radio('st-preset', Object.entries(st.presets).map(([id, p]) => [id, p.label]))}</div>
        <label class="brief-label" for="st-scene">Your idea, in a few words (optional)
          <textarea class="brief-input" id="st-scene" rows="4" maxlength="400"></textarea>
        </label>
        ${useCanva ? `<div class="studio-row">
          <label class="brief-label">Headline (Canva)
            <input type="text" class="brief-input" id="st-headline" maxlength="120" placeholder="A few words on the design">
          </label>
          <label class="brief-label">Short line (Canva, optional)
            <input type="text" class="brief-input" id="st-line" maxlength="300" placeholder="A date, price or what to do">
          </label>
        </div>` : ''}
        <div class="studio-row">
          <label class="brief-label">Size
            <select id="st-aspect">${Object.entries(st.aspects).map(([v, l]) => `<option value="${escapeHtml(v)}">${escapeHtml(l)}</option>`).join('')}</select>
          </label>
          <label class="brief-label">How many
            <select id="st-count">${[1, 2, 3, 4].map((n) => `<option value="${n}"${n === 2 ? ' selected' : ''}>${n}</option>`).join('')}</select>
          </label>
          ${st.exact ? `<label class="brief-label">Your product
            <select id="st-pose"><option value="exact">Keep it exact</option><option value="ai">Let the AI pose it</option></select>
          </label>` : ''}
        </div>
        ${useCanva ? `<fieldset class="studio-canva-modes"${st.canva.ready ? '' : ' disabled'}>
          <legend class="brief-label">What should Canva make?</legend>
          ${[
            ['photo-design', 'Design with my photo'],
            ['words-design', 'Design with words only'],
            ['ai', 'AI picture, no product (uses Canva AI credits)'],
            ['ai-product', 'AI picture of my product'],
          ].map(([v, l], n) => `<label class="studio-mode"><input type="radio" name="st-canva-mode" value="${v}"${n === 0 ? ' checked' : ''}><span><b>${escapeHtml(l)}</b></span></label>`).join('')}
        </fieldset>` : ''}
        <div class="studio-make-row">
          <button type="button" class="run-btn" id="st-make"></button>
          ${useCanva ? `<button type="button" class="run-btn studio-canva-btn" id="st-canva"${st.canva.ready ? '' : ' disabled'}>Make in Canva</button>` : ''}
        </div>
        ${!useCanva || st.canva.ready ? '' : `<p class="studio-hint">Canva is ${st.canva.setUp ? 'not switched on for this business' : 'not set up'}: switch it on with Connected apps in the menu to make Canva designs here.</p>`}
        <div class="loading-state" id="st-make-loading" hidden>Making your photos (up to a minute; you can leave this page)${DOTS}</div>
        <div id="st-make-steps"></div>
        <div class="studio-side" id="st-side-photo"></div>
        ${useCanva ? `<div class="loading-state" id="st-canva-loading" hidden>Canva is making it and bringing it back here (usually 1–3 minutes; you can leave this page)${DOTS}</div>` : ''}
        </div>
        </div>
      </section>
      <section class="studio-card" data-st-step="3">
        <h2><span class="studio-step">3</span> Video<span class="studio-lock" hidden>${licon('lock', 14)} Finish step 2 first</span></h2>
        <div class="studio-split">
        <div class="studio-show" id="st-show-video"></div>
        <div class="studio-form">
        ${st.shots ? `<div class="studio-chips vp-mode" role="radiogroup" aria-label="Kind of video">${radio('st-vmode', [['plan', `${st.shots.secs * 3}-second video`], ['film', 'Ad film'], ['one', 'One clip']])}</div>
        <div id="st-vplan"></div><div id="st-vfilm" hidden></div>` : ''}
        <div id="st-vone">
        <div class="studio-chips" role="radiogroup" aria-label="Camera movement">${radio('st-motion', Object.entries(st.motions))}</div>
        <div class="studio-row">
          <label class="brief-label">Length
            <select id="st-dur">${Object.entries(st.lengths).map(([v, l]) => `<option value="${escapeHtml(v)}">${escapeHtml(l)}</option>`).join('')}</select>
          </label>
          <label class="brief-label"${(vModel.aspects || []).length ? '' : ' hidden'}>Shape
            <select id="st-vshape">${(vModel.aspects || []).map((a) => `<option value="${escapeHtml(a)}">${escapeHtml(VIDEO_SHAPES[a] || a)}</option>`).join('')}</select>
          </label>
        </div>
        ${vModel.sound && !vModel.alwaysSound ? '<label class="media-confirm studio-sound"><input type="checkbox" id="st-vsound"> With sound (made by the model, included in the price)</label>' : ''}
        <p class="studio-hint" id="st-dur-hint"></p>
        <label class="brief-label" for="st-vnote">Your idea, in a few words (optional)
          <textarea class="brief-input" id="st-vnote" rows="3" maxlength="300" placeholder='e.g. "morning light moving slowly across the shelf, leaves swaying a little"'></textarea>
        </label>
        <button type="button" class="run-btn" id="st-video">Check the price</button>
        <div id="st-video-confirm" hidden></div>
        </div>
        <div class="studio-side" id="st-side-video"></div>
        </div>
        </div>
      </section>
    </div>`;

  // What is being made here is for this post or draft (or the page itself).
  const client = state.activeClient;
  const forWhat = hand ? hand.taskId || hand.draft || '' : '';
  const photosKey = `${client}|photos|${forWhat}`;
  const runFor = { client, href: opts.sheet ? '#/posts' : '#/studio', detail: (hand && hand.postTopic) || '', meta: { postId: (opts.sheet && hand && hand.taskId) || '' } };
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
    if (useCanva && hand.headline) view.querySelector('#st-headline').value = hand.headline;
    if (useCanva && hand.line) view.querySelector('#st-line').value = hand.line;
    const clearBtn = view.querySelector('#st-hand-clear');
    if (clearBtn) clearBtn.addEventListener('click', () => { state.studioHandoff = null; router(); });
    const backBtn = view.querySelector('#st-hand-back');
    if (backBtn && opts.onClose) backBtn.addEventListener('click', () => opts.onClose());
  }

  // Left of the controls: the newest photo or video inside the app it is for,
  // small pictures of the others to switch to, and what to do with it.
  const postCard = hand && hand.taskId ? document.querySelector(`.post-card[data-task="${CSS.escape(hand.taskId)}"]`) : null;
  const shown = { photo: { id: '', app: 'instagram' }, video: { id: '', app: 'instagram' } };
  function paintShow(kind) {
    const now = shown[kind];
    const made = items.filter((i) => i.source !== 'upload' && (i.kind === 'video') === (kind === 'video'))
      .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    const cur = made.find((i) => i.id === now.id) || (hand && hand.taskId ? made.find((i) => i.postId === hand.taskId) : made[0]) || null;
    const making = kind === 'photo' ? Boolean(RUNS.running(photosKey)) : Boolean(cur && mediaMaking(cur));
    const shape = (!making && cur && cur.aspect) || view.querySelector(kind === 'photo' ? '#st-aspect' : '#st-vshape').value || (pick() || {}).aspect;
    const picture = making ? { poster: { state: 'making' } }
      : cur && cur.file ? { media: { url: cur.url, kind: cur.kind } }
        : { hint: cur ? 'Not made' : kind === 'photo' ? 'Your new picture shows here' : 'Your new video shows here' };
    const app = now.app === 'instagram' && shape === '9:16' ? 'vertical' : now.app;
    // Left: only the picture in its app, no caption (13 Dec 2026, the
    // owner's choice). Click it to see it big. Right, under the controls:
    // what to do with it, then the earlier ones.
    const zoomable = !making && cur && cur.file;
    const html = `
      <div class="pv-tabs" role="group" aria-label="See it in">${[['instagram', 'Instagram'], ['facebook', 'Facebook']].map(([id, label]) => `<button type="button" class="pv-tab${now.app === id ? ' on' : ''}" data-show-app="${id}" aria-pressed="${now.app === id}">${brandIcon(id, 18)}<span>${label}</span></button>`).join('')}</div>
      <div class="pv-stage no-cap${zoomable ? ' can-zoom' : ''}"${zoomable ? ` data-zoom-src="${escapeHtml(cur.url)}" data-zoom-kind="${escapeHtml(cur.kind)}"` : ''}>${appFrameHtml(app, { post: { picture } }, '', 'Instagram')}</div>`;
    const sideHtml = cur || made.length > 1 ? `
      ${cur && !(making && kind === 'photo') ? `<div class="studio-side-now"><h3>${kind === 'video' ? 'This video' : 'This photo'}</h3>${mediaActionsHtml(cur, Boolean(hand && hand.taskId))}</div>` : ''}
      ${made.length > 1 ? `<div class="studio-side-earlier"><h3>Earlier ones <span class="cal-count">${made.length}</span></h3><div class="studio-strip">${made.map((i) => `<button type="button" class="studio-thumb${i === cur ? ' on' : ''}" data-show-id="${escapeHtml(i.id)}" aria-pressed="${i === cur}" aria-label="${escapeHtml(i.title)}" title="${escapeHtml(i.title)}">${i.file && i.kind !== 'video' ? `<img src="${escapeHtml(mediaSrc(i))}" alt="" loading="lazy">` : licon(i.kind === 'video' ? 'video' : 'image-plus', 20)}</button>`).join('')}</div></div>` : ''}` : '';
    const side = view.querySelector(`#st-side-${kind}`);
    if (side && side.dataset.html !== sideHtml) { side.dataset.html = sideHtml; side.innerHTML = sideHtml; }
    // Drawn again only when something changed, so a playing video goes on.
    const box = view.querySelector(`#st-show-${kind}`);
    if (now.html === html) return;
    now.html = html;
    box.innerHTML = html;
    const video = box.querySelector('video');
    if (video) video.controls = true;
  }
  view.querySelectorAll('.studio-show, .studio-side').forEach((box) => box.addEventListener('click', (e) => {
    const z = e.target.closest('[data-zoom]');
    if (z) { openZoom(z.dataset.zoom, z.dataset.zoomKind); return; }
    const stage = e.target.closest('.can-zoom[data-zoom-src]');
    if (stage && e.target.closest('.pv-media img, img.pv-media')) { openZoom(stage.dataset.zoomSrc, stage.dataset.zoomKind); return; }
    const b = e.target.closest('[data-show-app], [data-show-id]');
    if (!b) return;
    const kind = /video$/.test(box.id) ? 'video' : 'photo';
    if (b.dataset.showApp) shown[kind].app = b.dataset.showApp; else shown[kind].id = b.dataset.showId;
    paintShow(kind);
  }));
  view.querySelector('#st-aspect').addEventListener('change', () => paintShow('photo'));
  view.querySelector('#st-vshape').addEventListener('change', () => paintShow('video'));

  let paint = function paint() {
    const sel = pick();
    const choices = items.filter((i) => mediaUsable(i) && i.source !== 'canva' && i.kind !== 'video');
    // The photo picker follows the Component Library's Combobox: a button
    // showing the chosen photo and its name, opening a list of small
    // pictures with names (search when there are many).
    selEl.innerHTML = sel
      ? `<div class="studio-selected"><button type="button" class="studio-sel-pic" data-zoom="${escapeHtml(mediaSrc(sel))}" data-zoom-kind="photo" aria-label="See ${escapeHtml(sel.title)} big"><img src="${escapeHtml(mediaSrc(sel))}" alt="${escapeHtml(sel.title)}"></button><div class="studio-sel-body">${choices.length > 1 ? photoPickerHtml(choices, sel) : `<div class="media-title">${escapeHtml(sel.title)}</div>`}${mediaBadge(sel)}${sel.source === 'upload' ? `<div class="media-actions">${hand && hand.taskId ? `<button type="button" class="secondary-btn" data-m-post="${sel.id}">Add to this post</button>` : ''}<button type="button" class="media-del" data-m-del="${sel.id}">Delete</button></div>` : ''}</div></div>`
      : '';
    paintShow('photo');
    paintShow('video');
    const zoomSel = selEl.querySelector('.studio-sel-pic');
    if (zoomSel) zoomSel.addEventListener('click', () => openZoom(zoomSel.dataset.zoom, 'photo'));
    wirePhotoPicker(selEl, (id) => { state.studioSel[state.activeClient] = id; resetVideo(); paint(); });
    makeBtn.disabled = !sel || !st.gemini.ready || photoLimit() || Boolean(RUNS.running(photosKey));
    videoBtn.disabled = !sel || !st.higgsfield.ready || videoLimit();
    view.querySelector('#st-status').innerHTML = statusHtml();
    lockSteps(sel);
  };
  // One step at a time (15 Dec 2026, the owner's choice): step 2 opens once
  // there is a product photo, step 3 once a new picture is made and checked.
  // A step still locked is grey and cannot be used.
  function lockSteps(sel) {
    const done = [Boolean(sel), items.some((i) => i.source !== 'upload' && mediaUsable(i))];
    view.querySelectorAll('[data-st-step]').forEach((sec) => {
      const n = Number(sec.dataset.stStep);
      const locked = n > 1 && !done[n - 2];
      const finished = n < 3 && done[n - 1];
      sec.classList.toggle('is-locked', locked);
      sec.classList.toggle('is-done', finished && !locked);
      sec.inert = locked;
      sec.setAttribute('aria-disabled', String(locked));
      const lock = sec.querySelector('.studio-lock');
      if (lock) lock.hidden = !locked;
      const num = sec.querySelector('.studio-step');
      if (num) num.innerHTML = finished && !locked ? licon('check', 13) : String(n);
    });
  }
  function paintPreset() {
    const p = st.presets[preset()];
    sceneEl.placeholder = STUDIO_PLACEHOLDERS[preset()] || '';
    const n = Number(view.querySelector('#st-count').value);
    makeBtn.textContent = `Make ${n} photo${n === 1 ? '' : 's'} with Gemini (about ${usd(n * st.gemini.priceUsd)})`;
  }
  async function reload() {
    const [data2, now] = await Promise.all([fetchJson(`/media?${mediaQ()}`), fetchJson(`/media/status?${mediaQ()}`)]);
    items = data2.items;
    st.used = now.used;
    paint();
    watch();
  }
  // While a video is being made, look again every 8 seconds on this page.
  function watch() {
    clearTimeout(state.studioTimer);
    if (!items.some(mediaMaking)) return;
    const client = state.activeClient;
    state.studioTimer = setTimeout(() => {
      if (state.activeClient === client && document.body.contains(selEl)) reload().catch(() => watch());
    }, 8000);
  }
  const resetVideo = () => { confirmEl.hidden = true; videoBtn.hidden = false; };

  view.querySelectorAll('input[name="st-preset"]').forEach((r) => r.addEventListener('change', paintPreset));
  view.querySelector('#st-count').addEventListener('change', paintPreset);
  view.querySelectorAll('input[name="st-motion"], #st-dur, #st-vnote').forEach((el) => el.addEventListener('change', resetVideo));

  // Make in Canva: runs on the server in the background (1–3 minutes). The
  // page asks every 6 seconds until the job is gone (done) or failed.
  const canvaBtn = view.querySelector('#st-canva');
  const canvaLoading = view.querySelector('#st-canva-loading');
  const canvaJobsUrl = () => `/media/canva/jobs?${mediaQ()}${hand && hand.taskId ? `&post=${encodeURIComponent(hand.taskId)}` : ''}`;
  const watchCanva = () => {
    clearTimeout(state.studioCanvaTimer);
    const client = state.activeClient;
    state.studioCanvaTimer = setTimeout(async () => {
      if (state.activeClient !== client || !document.body.contains(canvaBtn)) return;
      try {
        const { jobs } = await fetchJson(canvaJobsUrl());
        const job = jobs[0];
        if (job && job.state === 'making') { watchCanva(); return; }
        canvaLoading.hidden = true;
        canvaBtn.disabled = false;
        if (job && job.state === 'failed') { showToast(job.error || 'Canva could not make it.', 'error'); return; }
        await reload();
        showToast('Made in Canva. Check it, or click Edit in Canva to change it.', 'success');
      } catch (err) { watchCanva(); }
    }, 6000);
  };
  if (canvaBtn) canvaBtn.addEventListener('click', async () => {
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
  if (useCanva && st.canva.ready) {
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

  makeBtn.addEventListener('click', () => {
    const sel = pick();
    if (!sel) return;
    RUNS.start({
      ...runFor, key: photosKey, label: 'Making your photos', url: '/media/images',
      body: {
        clientName: client, sourceId: sel.id, preset: preset(), scene: sceneEl.value,
        aspect: view.querySelector('#st-aspect').value, count: Number(view.querySelector('#st-count').value),
        pose: (view.querySelector('#st-pose') || {}).value || 'exact',
        ...madeFor(),
      },
      dropOnOpen: Boolean(opts.sheet),
    });
  });
  RUNS.bind(photosKey, makeBtn, {
    busy: (run) => { makeBtn.disabled = true; view.querySelector('#st-make-loading').hidden = false; view.querySelector('#st-make-steps').innerHTML = RUNS.stepsHtml(run); paintShow('photo'); },
    idle: () => { view.querySelector('#st-make-loading').hidden = true; view.querySelector('#st-make-steps').innerHTML = ''; paint(); },
    done: async (out) => {
      if (out.items.length) shown.photo.id = out.items[0].id;
      await reload().catch(() => {});
      if (out.items.length) showToast(`${out.items.length} new photo${out.items.length === 1 ? '' : 's'}. Compare and check each one before using it.`, 'success');
      if (out.errors && out.errors.length) showToast(out.errors[0], 'error');
    },
    fail: (err) => showToast(err.message, 'error'),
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
        ev.target.textContent = 'Starting your video…';
        try {
          await postDashboard('/media/video', videoBody());
          resetVideo();
          shown.video.id = '';
          await reload();
          showToast('Video started. It shows here when it is ready.', 'success');
        } catch (err) { showToast(err.message, 'error'); ev.target.disabled = false; ev.target.textContent = 'Make the video'; }
      });
    } catch (err) { showToast(err.message, 'error'); }
    finally { videoBtn.disabled = !pick() || !st.higgsfield.ready || videoLimit(); }
  });

  const onMediaAction = async (e) => {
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
          showToast('This is the latest version. Check it again before using it.', 'success');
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
        const ok = await confirmDelete({ title: item.kind === 'video' ? 'Delete this video?' : 'Delete this photo?' });
        if (!ok) return;
        await postDashboard(`/media/${item.id}/delete`, { clientName: state.activeClient });
        await reload();
      }
    } catch (err) { showToast(err.message, 'error'); }
  };
  view.querySelector('.studio-grid').addEventListener('click', onMediaAction);

  // One idea, one 15-second video (video-plan.js). It opens first unless a
  // draft brought single-clip settings.
  let plan = null;
  let film = null;
  const planBox = view.querySelector('#st-vplan');
  if (planBox) {
    const oneBox = view.querySelector('#st-vone');
    const filmBox = view.querySelector('#st-vfilm');
    // Ad film (ad-film-view.js): mounted the first time it is picked, or
    // straight away when Make from this on an idea opened this page.
    const mountFilm = () => {
      if (film || typeof AdFilm === 'undefined') return;
      film = AdFilm.mount(filmBox, {
        client, postId: (hand && hand.taskId) || '', hand: hand && hand.adFilm, items: () => items, photo: pick, reload,
        compare: (item) => openMediaCompare(item, items, reload), runFor,
        canMake: () => st.gemini.ready, aiReady: () => st.higgsfield.ready && !videoLimit(),
      });
    };
    // The storyboard needs the whole width: the preview beside it steps aside.
    const setMode = (m) => {
      planBox.hidden = m !== 'plan'; filmBox.hidden = m !== 'film'; oneBox.hidden = m !== 'one';
      const split = filmBox.closest('.studio-split');
      if (split) split.classList.toggle('af-wide', m === 'film');
      if (m === 'film') mountFilm();
    };
    const start = hand && hand.adFilm ? 'film' : hand && hand.videoPlan ? 'plan' : hand && hand.motion ? 'one' : 'plan';
    setRadio('st-vmode', start);
    setMode(start);
    view.querySelectorAll('input[name="st-vmode"]').forEach((r) => r.addEventListener('change', () => setMode(r.value)));
    // A post that already has an Ad film (Make the videos for me) opens on it.
    if (start === 'plan' && hand && hand.taskId && !hand.videoPlan) {
      fetchJson(`/films?${mediaQ()}`).then((d) => {
        if (filmBox.isConnected && d.films.some((f) => f.postId === hand.taskId)) { setRadio('st-vmode', 'film'); setMode('film'); }
      }).catch(() => {});
    }
    plan = VideoPlan.mount(planBox, {
      client, forWhat: forWhat || 'studio', card: hand && hand.videoPlan, postId: (hand && hand.taskId) || '',
      items: () => items, photo: pick, reload, madeFor, runFor, rateUsd: vModel.rateUsd || null,
      canMake: () => st.gemini.ready,
      aiReady: () => st.higgsfield.ready && !videoLimit(),
      showVideo: (id) => { shown.video.id = id; paintShow('video'); },
      compare: (item) => openMediaCompare(item, items, reload),
    });
  }
  // A shot finishing (or being checked) shows on the plan too.
  const paintAll = paint;
  paint = () => { paintAll(); if (plan) plan.paint(); if (film) film.paint(); };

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
      ${item.realProduct ? '<p class="studio-note">Your real product was cut out of your photo and put into this scene. Check its size and place, and that nothing of the AI\'s copy shows around its edges.</p>' : item.realNote ? `<p class="vp-warn">${escapeHtml(item.realNote)}</p>` : ''}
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
