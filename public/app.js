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

const QUICK_ACTION_SKILLS = [
  'hook-writing', 'script-writing', 'performance-mining', 'ad-creative',
];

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
};

function getCurrentClient() {
  return localStorage.getItem('currentClient') || '';
}

function setCurrentClient(clientName) {
  if (clientName) localStorage.setItem('currentClient', clientName);
  else localStorage.removeItem('currentClient');
}

function clientLabel(clientName) {
  return clientName ? toLabel(clientName) : 'Pixel & Co.';
}

async function loadClients() {
  if (!state.clients) state.clients = await fetchJson('/clients');
  return state.clients;
}

async function initClientSelector() {
  const select = document.getElementById('client-selector');
  const clients = await loadClients().catch(() => []);
  const current = getCurrentClient();
  for (const clientName of clients) {
    const option = document.createElement('option');
    option.value = clientName;
    option.textContent = toLabel(clientName);
    if (clientName === current) option.selected = true;
    select.appendChild(option);
  }
  select.addEventListener('change', () => {
    setCurrentClient(select.value);
    state.history = null;
    router();
  });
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

function showToast(message, type) {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = `toast${type ? ' ' + type : ''}`;
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 3000);
}

async function fetchJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Request failed: ${res.status}`);
  return res.json();
}

async function loadSkills() {
  if (!state.skills) state.skills = await fetchJson('/skills');
  return state.skills;
}

async function loadHistory() {
  state.history = await fetchJson('/history');
  return state.history;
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

async function router() {
  const route = currentRoute();
  document.querySelectorAll('.nav-links a').forEach((a) => {
    a.classList.toggle('active', a.getAttribute('data-route') === route);
  });
  const view = document.getElementById('view');
  view.classList.remove('fade');

  try {
    if (route === '/') {
      await renderHome(view);
    } else if (route === '/skills') {
      await renderSkillsLibrary(view);
    } else if (route === '/map') {
      await renderMap(view);
    } else if (route === '/chart') {
      await renderChart(view);
    } else if (route === '/dashboards') {
      await renderDashboards(view);
    } else if (route === '/history') {
      await renderHistory(view);
    } else if (route === '/settings') {
      await renderSettingsPage(view);
    } else {
      location.hash = '#/';
    }
  } catch (err) {
    view.innerHTML = `<div class="empty-state">Couldn't load this page: ${escapeHtml(err.message)}</div>`;
  }

  document.getElementById('nav-links').classList.remove('open');
}

window.addEventListener('hashchange', router);
document.addEventListener('DOMContentLoaded', () => {
  router();
  initClientSelector();
  document.getElementById('hamburger').addEventListener('click', () => {
    document.getElementById('nav-links').classList.toggle('open');
  });
  document.getElementById('panel-close').addEventListener('click', closeSkillPanel);
  document.getElementById('skill-overlay-backdrop').addEventListener('click', closeSkillPanel);
});

/* ---------- Home ---------- */

async function renderHome(view) {
  view.innerHTML = `<div class="empty-state">Loading dashboard...</div>`;
  const [skills, history, settings] = await Promise.all([
    loadSkills().catch(() => []),
    loadHistory().catch(() => []),
    loadSettings().catch(() => null),
  ]);

  const domainCount = new Set(skills.map((s) => s.domain)).size;
  const today = new Date().toDateString();
  const runsToday = history.filter((h) => new Date(h.timestamp).toDateString() === today).length;

  const quickCards = QUICK_ACTION_SKILLS
    .map((name) => skills.find((s) => s.skillName === name))
    .filter(Boolean)
    .map((s) => `
      <div class="quick-card" data-skill="${escapeHtml(s.skillName)}">
        <div class="qc-title">${escapeHtml(toLabel(s.skillName))}</div>
        <div class="qc-desc">${escapeHtml(s.description || '')}</div>
      </div>
    `).join('');

  const recentItems = history.slice(0, 5).map((h) => `
    <div class="recent-item" data-filename="${escapeHtml(h.filename)}">
      <span class="ri-skill">${escapeHtml(toLabel(h.skillName))}</span>
      <span class="ri-preview">${escapeHtml(h.preview || '')}</span>
      <span class="ri-time">${formatTimestamp(h.timestamp)}</span>
    </div>
  `).join('') || `<div class="empty-state">No runs yet — try a skill from the library.</div>`;

  view.innerHTML = `
    <div class="hero">
      <h1>Your Marketing Assistant</h1>
      <p>${skills.length} skills across ${domainCount} domains. Click a skill, type your brief, get a draft in 30 seconds.</p>
    </div>

    <div class="stats-bar">
      <div class="stat-tile"><div class="value">${skills.length}</div><div class="label">Total Skills</div></div>
      <div class="stat-tile"><div class="value">${domainCount}</div><div class="label">Domains</div></div>
      <div class="stat-tile"><div class="value">${runsToday}</div><div class="label">Runs Today</div></div>
    </div>

    <div class="section-title">Quick actions</div>
    <div class="quick-actions">${quickCards}</div>

    <div class="section-title">Recent outputs</div>
    <div class="recent-list">${recentItems}</div>
  `;

  view.querySelectorAll('.quick-card').forEach((el) => {
    el.addEventListener('click', () => openSkillPanel(el.getAttribute('data-skill')));
  });
  view.querySelectorAll('.recent-item').forEach((el) => {
    el.addEventListener('click', () => {
      location.hash = '#/history';
    });
  });
}

/* ---------- Skills Library ---------- */

async function renderSkillsLibrary(view) {
  view.innerHTML = `<div class="empty-state">Loading skills...</div>`;
  const skills = await loadSkills();
  const domains = Array.from(new Set(skills.map((s) => s.domain)));

  const tabs = ['all', ...domains].map((d) => `
    <button type="button" class="filter-tab${d === state.activeFilter ? ' active' : ''}" data-filter="${escapeHtml(d)}">
      ${d === 'all' ? 'All' : escapeHtml(domainShort(d))}
    </button>
  `).join('');

  view.innerHTML = `
    <div class="hero">
      <h1>Skills Library</h1>
      <p>Browse every skill across ${domains.length} domains, or search by name.</p>
    </div>
    <div class="library-controls">
      <input type="text" class="search-bar" id="skill-search" placeholder="Search skills..." value="${escapeHtml(state.searchTerm)}">
      <div class="filter-tabs" id="filter-tabs">${tabs}</div>
    </div>
    <div class="skills-grid" id="skills-grid"></div>
  `;

  function renderGrid() {
    const term = state.searchTerm.trim().toLowerCase();
    const filtered = skills.filter((s) => {
      const matchesFilter = state.activeFilter === 'all' || s.domain === state.activeFilter;
      const matchesSearch = !term
        || s.skillName.toLowerCase().includes(term)
        || (s.description || '').toLowerCase().includes(term);
      return matchesFilter && matchesSearch;
    });

    const grid = document.getElementById('skills-grid');
    grid.innerHTML = filtered.map((s) => `
      <div class="skill-card-lib" data-skill="${escapeHtml(s.skillName)}">
        <span class="domain-badge">${escapeHtml(domainShort(s.domain))}</span>
        <div class="sc-name">${escapeHtml(toLabel(s.skillName))}</div>
        <div class="sc-desc">${escapeHtml(s.description || '')}</div>
      </div>
    `).join('') || `<div class="empty-state">No skills match your search.</div>`;

    grid.querySelectorAll('.skill-card-lib').forEach((el) => {
      el.addEventListener('click', () => openSkillPanel(el.getAttribute('data-skill')));
    });
  }

  document.getElementById('skill-search').addEventListener('input', (e) => {
    state.searchTerm = e.target.value;
    renderGrid();
  });

  document.querySelectorAll('.filter-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.activeFilter = btn.getAttribute('data-filter');
      document.querySelectorAll('.filter-tab').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      renderGrid();
    });
  });

  renderGrid();
}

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
  const skills = await loadSkills();
  const stages = Object.keys(DOMAIN_META).sort((a, b) => DOMAIN_META[a].order - DOMAIN_META[b].order);

  // Each branch fans out from the hub at a base compass angle (0deg = east,
  // 90deg = north, measured counter-clockwise), with per-node radius growing
  // so dense stages (e.g. Generate's 14 skills) spread out instead of
  // stacking on the same ring. Angular width scales with node count so a
  // 1-skill stage and a 14-skill stage both stay legible.
  // Fixed angle bands (in the upper hemisphere only, 10deg-170deg) so
  // branches never wrap below the hub or collide with each other. Ordered
  // left-to-right to match pipeline order (Foundation -> Orchestrate),
  // sized roughly by how many skills each stage holds.
  const BRANCH_DIR = {
    foundation: { center: 161, spread: 18 },
    capture: { center: 131, spread: 41 },
    generate: { center: 76, spread: 69 },
    orchestrate: { center: 26, spread: 32 },
  };

  const HUB = { x: 50, y: 92 };
  const branches = stages.map((stage) => {
    const stageSkills = skills.filter((s) => s.stage === stage);
    const nodeCount = stageSkills.length || 1;
    const baseAngle = BRANCH_DIR[stage].center;
    const angularSpread = BRANCH_DIR[stage].spread;
    const baseRadius = 30;
    const radiusStep = 46 / Math.max(nodeCount, 5);

    const positions = stageSkills.map((s, j) => {
      const t = nodeCount === 1 ? 0 : (j / (nodeCount - 1)) - 0.5;
      const angle = baseAngle + t * angularSpread;
      const radius = baseRadius + j * radiusStep + (j % 2 === 0 ? 0 : radiusStep * 0.4);
      const rad = (angle * Math.PI) / 180;
      const nx = HUB.x + Math.cos(rad) * radius * 0.86;
      const ny = HUB.y - Math.sin(rad) * radius * 0.95;
      return { skill: s, nx: Math.max(4, Math.min(96, nx)), ny: Math.max(6, Math.min(90, ny)) };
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
      <div class="map-branch" style="left:${Math.max(14, Math.min(86, lx)).toFixed(1)}%; top:${Math.max(2, ly).toFixed(1)}%; transform: translateX(-50%);">
        <div class="map-branch-header">
          <div class="map-branch-title">${escapeHtml(DOMAIN_META[stage].label)}</div>
          <div class="map-branch-subtitle">${escapeHtml(DOMAIN_META[stage].subtitle)}</div>
        </div>
      </div>
      ${nodesHtml}
    `;
  }).join('');

  view.innerHTML = `
    <div class="cosmic-panel">
      <div class="cosmic-stars">${starsHtml(90)}</div>
      <div class="cosmic-eyebrow">Pixel &amp; Co. &middot; Marketing</div>
      <div class="cosmic-title">Skill Map</div>
      <div class="cosmic-subtitle">${skills.length} skills radiating from the brand core through Foundation, Capture, Generate and Orchestrate. Hover a node for its name, click to run it.</div>
      <div class="map-legend">
        ${TIER_ORDER.map((t) => `<span class="legend-item"><span class="legend-dot tier-${t}"></span>${escapeHtml(TIER_META[t].label)}</span>`).join('')}
      </div>
      <div class="map-wrap">
        <svg class="map-lines" id="map-lines"></svg>
        ${branches}
        <div class="map-hub-wrap">
          <div class="map-hub-watermark">MARKETING</div>
          <div class="map-hub-node">${icon('sparkle', 28)}</div>
          <div class="map-hub-title">Marketing</div>
          <div class="map-hub-subtitle">brand &middot; content &middot; distribution</div>
        </div>
      </div>
    </div>
  `;

  view.querySelectorAll('.map-node').forEach((el) => {
    el.addEventListener('click', () => openSkillPanel(el.getAttribute('data-skill')));
  });

  function drawLines() {
    const svg = document.getElementById('map-lines');
    const wrap = view.querySelector('.map-wrap');
    const wrapRect = wrap.getBoundingClientRect();
    svg.setAttribute('width', wrapRect.width);
    svg.setAttribute('height', wrapRect.height);
    const hub = view.querySelector('.map-hub-node');
    const hubRect = hub.getBoundingClientRect();
    const hubX = hubRect.left + hubRect.width / 2 - wrapRect.left;
    const hubY = hubRect.top + hubRect.height / 2 - wrapRect.top;
    const lines = [];

    stages.forEach((stage) => {
      const stageSkills = skills.filter((s) => s.stage === stage);
      stageSkills.forEach((s) => {
        const nodeEl = view.querySelector(`.map-node[data-node-id="${CSS.escape(s.skillName)}"]`);
        if (!nodeEl) return;
        const nodeRect = nodeEl.querySelector('.map-node-dot').getBoundingClientRect();
        const nx = nodeRect.left + nodeRect.width / 2 - wrapRect.left;
        const ny = nodeRect.top + nodeRect.height / 2 - wrapRect.top;

        if (s.buildsOn) {
          const fromEl = view.querySelector(`.map-node[data-node-id="${CSS.escape(s.buildsOn)}"]`);
          if (fromEl) {
            const fromRect = fromEl.querySelector('.map-node-dot').getBoundingClientRect();
            const fx = fromRect.left + fromRect.width / 2 - wrapRect.left;
            const fy = fromRect.top + fromRect.height / 2 - wrapRect.top;
            lines.push(`<path d="M ${fx} ${fy} L ${nx} ${ny}" />`);
            return;
          }
        }
        // No buildsOn (or target not found): connect back toward the hub.
        lines.push(`<path d="M ${hubX} ${hubY} L ${nx} ${ny}" />`);
      });
    });
    svg.innerHTML = lines.join('');
  }

  requestAnimationFrame(drawLines);
  window.addEventListener('resize', drawLines, { once: true });
}

/* ---------- Chart ---------- */

async function renderChart(view) {
  view.innerHTML = `<div class="empty-state">Loading chart...</div>`;
  const skills = await loadSkills();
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
      <div class="chart-grid">
        <div class="chart-stagebar">
          <div class="chart-rollout-label">Rollout order<br><span style="opacity:.6">first <span class="rl-arrow">&rarr;</span> last</span></div>
          ${stageCards}
        </div>
        ${rows}
      </div>
    </div>
  `;

  view.querySelectorAll('.chart-job-card').forEach((el) => {
    el.addEventListener('click', () => openSkillPanel(el.getAttribute('data-skill')));
  });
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

async function renderDashboards(view) {
  view.innerHTML = `<div class="empty-state">Loading dashboards...</div>`;
  const [skills, hist] = await Promise.all([loadSkills().catch(() => []), loadHistory().catch(() => [])]);
  const pending = hist.filter((h) => h.status === 'pending').length;
  const approved = hist.filter((h) => h.status === 'approved').length;
  const thisWeek = hist.filter((h) => (Date.now() - h.timestamp) < 7 * 24 * 60 * 60 * 1000).length;
  const clientsActive = new Set(hist.map((h) => h.client).filter(Boolean)).size;

  const cards = [
    {
      badge: '#8b83ff', tabs: ['7d', '14d', '30d', '90d'], activeTab: 2,
      title: 'Content Performance', platform: 'All channels',
      stats: [['Posts this month', '12'], ['Avg. engagement', '4.2%'], ['Top format', 'Carousel']],
      signals: [
        '<strong>Illustrative</strong> — carousel format is outperforming single-image posts once real numbers are logged here.',
        '<strong>Illustrative</strong> — Tuesday posting slot shown as a placeholder best-day signal.',
      ],
      chart: [3, 5, 4, 7, 6, 9, 8, 10, 9, 12],
      footerTitle: 'CONTENT PERFORMANCE', footerSub: 'Every post, every hook, one screen — sample layout only',
    },
    {
      badge: '#f59e0b', tabs: ['7d', '14d', '30d', '90d'], activeTab: 2,
      title: 'Campaign Overview', platform: 'Paid ads',
      stats: [['Spend', 'RM 0'], ['Leads', '0'], ['Cost / lead', 'RM 0']],
      signals: [
        '<strong>Illustrative</strong> — this panel fills in once ad-creative campaigns are logged.',
        '<strong>Illustrative</strong> — cost-per-lead trend will appear here after real spend data exists.',
      ],
      chart: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      footerTitle: 'CAMPAIGN OVERVIEW', footerSub: 'Spend, leads, cost per lead — sample layout only',
    },
    {
      badge: '#22c55e', tabs: ['7d', '14d', '30d', '90d'], activeTab: 2,
      title: 'Publishing Pipeline', platform: 'Live from History',
      stats: [['Pending review', String(pending)], ['Approved', String(approved)], ['This week', String(thisWeek)]],
      signals: hist.length
        ? [`<strong>Live</strong> — ${clientsActive || 'no'} client context${clientsActive === 1 ? '' : 's'} active across recorded runs.`]
        : ['<strong>Live once run</strong> — this panel reflects actual History data as soon as a skill has been run.'],
      chart: hist.length ? [pending, approved, thisWeek, pending + approved, thisWeek, approved, pending, thisWeek, approved, pending + 1] : [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      footerTitle: 'PUBLISHING PIPELINE', footerSub: 'What is pending vs approved, right now',
    },
  ];

  view.innerHTML = `
    <div class="cosmic-panel dashboards-cosmic">
      <div class="cosmic-stars">${starsHtml(50)}</div>
      <div class="cosmic-eyebrow">The output layer</div>
      <div class="cosmic-title">Command Centers</div>
      <div class="cosmic-subtitle">What Pixel &amp; Co.'s marketing looks like <strong>when the work runs itself</strong> &mdash; sample layout only, not real performance data, until skills have actually been run.</div>
      <div class="coverflow" id="coverflow"></div>
      <div class="coverflow-nav">
        <button type="button" class="coverflow-arrow" id="cf-prev">&#8249;</button>
        <div class="coverflow-dots" id="cf-dots"></div>
        <button type="button" class="coverflow-arrow" id="cf-next">&#8250;</button>
      </div>
      <div class="coverflow-hint">Click a side card to bring it forward &middot; click the front card to open its skill</div>
    </div>
  `;

  const track = document.getElementById('coverflow');
  const dotsEl = document.getElementById('cf-dots');
  let active = 0;

  function cardHtml(d) {
    return `
      <div class="dashboard-card">
        <div class="dc-tabs">
          ${d.tabs.map((t, i) => `<span class="dc-tab${i === d.activeTab ? ' active' : ''}">${t}</span>`).join('')}
        </div>
        <div class="dc-header">
          <div>
            <div class="dc-title">${escapeHtml(d.title)}</div>
            <div class="dc-subtitle">${escapeHtml(d.platform)}</div>
          </div>
        </div>
        <div class="dc-stats">
          ${d.stats.map(([label, value]) => `
            <div class="dc-stat">
              <div class="dc-stat-value">${escapeHtml(value)}</div>
              <div class="dc-stat-label">${escapeHtml(label)}</div>
            </div>
          `).join('')}
        </div>
        <div class="dc-signals">
          ${d.signals.map((s) => `<div class="dc-signal">${s}</div>`).join('')}
        </div>
        <div class="dc-chart">${dcAreaChart(d.chart)}</div>
        <div class="dc-footer">
          <div>
            <div class="dc-footer-title"><span class="dc-dot" style="background:${d.badge}"></span>${escapeHtml(d.footerTitle)}</div>
            <div class="dc-footer-sub">${escapeHtml(d.footerSub)}</div>
          </div>
        </div>
      </div>
    `;
  }

  function render() {
    track.innerHTML = cards.map((d, i) => {
      const offset = i - active;
      let cls = 'is-hidden';
      let transform = 'translateX(0) scale(0.7)';
      if (offset === 0) { cls = 'is-active'; transform = 'translateX(0) scale(1) rotateY(0deg)'; }
      else if (offset === -1 || (offset === cards.length - 1)) { cls = 'is-prev'; transform = 'translateX(-58%) scale(0.82) rotateY(28deg)'; }
      else if (offset === 1 || (offset === -(cards.length - 1))) { cls = 'is-next'; transform = 'translateX(58%) scale(0.82) rotateY(-28deg)'; }
      else { cls = 'is-far'; transform = `translateX(${offset > 0 ? '90%' : '-90%'}) scale(0.65)`; }
      return `<div class="coverflow-card ${cls}" data-index="${i}" style="transform:${transform}">${cardHtml(d)}</div>`;
    }).join('');

    dotsEl.innerHTML = cards.map((_, i) => `<span class="${i === active ? 'active' : ''}" data-index="${i}"></span>`).join('');

    track.querySelectorAll('.coverflow-card').forEach((el) => {
      el.addEventListener('click', () => {
        const idx = Number(el.getAttribute('data-index'));
        if (idx === active) return;
        active = idx;
        render();
      });
    });
    dotsEl.querySelectorAll('span').forEach((el) => {
      el.addEventListener('click', () => {
        active = Number(el.getAttribute('data-index'));
        render();
      });
    });
  }

  document.getElementById('cf-prev').addEventListener('click', () => {
    active = (active - 1 + cards.length) % cards.length;
    render();
  });
  document.getElementById('cf-next').addEventListener('click', () => {
    active = (active + 1) % cards.length;
    render();
  });

  render();
}

/* ---------- History ---------- */

async function renderHistory(view) {
  view.innerHTML = `<div class="empty-state">Loading history...</div>`;
  const [history, skills, clients] = await Promise.all([
    loadHistory(), loadSkills().catch(() => []), loadClients().catch(() => []),
  ]);
  const domains = Array.from(new Set(skills.map((s) => s.domain)));
  let activeDomain = 'all';
  let activeClient = 'all';

  view.innerHTML = `
    <div class="hero">
      <h1>History</h1>
      <p>Every draft produced by the system, most recent first.</p>
    </div>
    <div class="history-controls">
      <div class="filter-tabs" id="history-filter-tabs">
        <button type="button" class="filter-tab active" data-filter="all">All domains</button>
        ${domains.map((d) => `<button type="button" class="filter-tab" data-filter="${escapeHtml(d)}">${escapeHtml(domainShort(d))}</button>`).join('')}
      </div>
      <div class="filter-tabs" id="history-client-tabs">
        <button type="button" class="filter-tab active" data-client-filter="all">All clients</button>
        <button type="button" class="filter-tab" data-client-filter="none">Pixel & Co.</button>
        ${clients.map((c) => `<button type="button" class="filter-tab" data-client-filter="${escapeHtml(c)}">${escapeHtml(toLabel(c))}</button>`).join('')}
      </div>
    </div>
    <div class="history-list" id="history-list"></div>
  `;

  function skillDomain(skillName) {
    const found = skills.find((s) => s.skillName === skillName);
    return found ? found.domain : null;
  }

  function renderList() {
    let filtered = activeDomain === 'all'
      ? history
      : history.filter((h) => skillDomain(h.skillName) === activeDomain);

    if (activeClient === 'none') {
      filtered = filtered.filter((h) => !h.client);
    } else if (activeClient !== 'all') {
      filtered = filtered.filter((h) => h.client === activeClient);
    }

    const list = document.getElementById('history-list');
    list.innerHTML = filtered.map((h) => `
      <div class="history-item" data-filename="${escapeHtml(h.filename)}">
        <div class="hi-top">
          <span class="hi-skill">${escapeHtml(toLabel(h.skillName))}<span class="client-badge">${escapeHtml(clientLabel(h.client))}</span><span class="status-badge ${h.status === 'pending' ? 'pending' : 'approved'}">${h.status === 'pending' ? 'Pending Review' : 'Approved'}</span></span>
          <span>
            <button type="button" class="download-btn" data-download="${escapeHtml(h.filename)}">Download .txt</button>
            ${formatTimestamp(h.timestamp)}
          </span>
        </div>
        <div class="hi-preview">${escapeHtml((h.preview || '').slice(0, 100))}</div>
        <div class="hi-full"></div>
        <div class="hi-actions" hidden>
          ${h.status === 'pending' ? `<button type="button" class="approve-btn" data-filename="${escapeHtml(h.filename)}">Approve</button>` : ''}
          <button type="button" class="finalize-btn" data-filename="${escapeHtml(h.filename)}">Mark as Final</button>
        </div>
        <div class="hi-finalize-form" hidden>
          <label class="brief-label">
            Edit the draft into its final version, then submit — both versions are saved so future drafts learn from the correction.
            <textarea class="finalize-textarea" rows="6"></textarea>
          </label>
          <div class="panel-actions">
            <button type="button" class="submit-final-btn" data-filename="${escapeHtml(h.filename)}">Submit Final Version</button>
            <button type="button" class="cancel-final-btn">Cancel</button>
          </div>
        </div>
      </div>
    `).join('') || `<div class="empty-state">No runs recorded yet.</div>`;

    list.querySelectorAll('.history-item').forEach((el) => {
      el.addEventListener('click', async (e) => {
        if (e.target.closest('.download-btn') || e.target.closest('.hi-actions') || e.target.closest('.hi-finalize-form')) return;
        const filename = el.getAttribute('data-filename');
        if (el.classList.contains('expanded')) {
          el.classList.remove('expanded');
          el.querySelector('.hi-actions').hidden = true;
          el.querySelector('.hi-finalize-form').hidden = true;
          return;
        }
        const fullEl = el.querySelector('.hi-full');
        if (!fullEl.textContent) {
          try {
            const data = await fetchJson(`/history/${encodeURIComponent(filename)}`);
            fullEl.textContent = data.content;
          } catch (err) {
            fullEl.textContent = 'Could not load full output.';
          }
        }
        el.classList.add('expanded');
        el.querySelector('.hi-actions').hidden = false;
      });
    });

    list.querySelectorAll('.approve-btn').forEach((btn) => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const filename = btn.getAttribute('data-filename');
        try {
          const res = await fetch(`/history/${encodeURIComponent(filename)}/approve`, { method: 'POST' });
          if (!res.ok) throw new Error('Could not approve this output.');
          const entry = history.find((h) => h.filename === filename);
          if (entry) entry.status = 'approved';
          state.history = null;
          showToast('Marked as approved.', 'success');
          renderList();
        } catch (err) {
          showToast(err.message || 'Something went wrong.', 'error');
        }
      });
    });

    list.querySelectorAll('.finalize-btn').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const item = btn.closest('.history-item');
        const form = item.querySelector('.hi-finalize-form');
        const textarea = form.querySelector('.finalize-textarea');
        textarea.value = item.querySelector('.hi-full').textContent;
        form.hidden = false;
      });
    });

    list.querySelectorAll('.cancel-final-btn').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        btn.closest('.hi-finalize-form').hidden = true;
      });
    });

    list.querySelectorAll('.submit-final-btn').forEach((btn) => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const filename = btn.getAttribute('data-filename');
        const form = btn.closest('.hi-finalize-form');
        const finalText = form.querySelector('.finalize-textarea').value.trim();
        if (!finalText) {
          showToast('Enter the final version before submitting.', 'error');
          return;
        }
        try {
          const res = await fetch(`/history/${encodeURIComponent(filename)}/finalize`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ finalText }),
          });
          if (!res.ok) throw new Error('Could not save the final version.');
          form.hidden = true;
          showToast('Final version saved — future drafts will learn from this.', 'success');
        } catch (err) {
          showToast(err.message || 'Something went wrong.', 'error');
        }
      });
    });

    list.querySelectorAll('.download-btn').forEach((btn) => {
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

  document.getElementById('history-client-tabs').addEventListener('click', (e) => {
    const btn = e.target.closest('.filter-tab');
    if (!btn) return;
    activeClient = btn.getAttribute('data-client-filter');
    document.querySelectorAll('#history-client-tabs .filter-tab').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    renderList();
  });

  renderList();
}

/* ---------- Settings ---------- */

async function renderSettingsPage(view) {
  view.innerHTML = `<div class="empty-state">Loading settings...</div>`;
  const settings = await loadSettings();

  view.innerHTML = `
    <div class="hero">
      <h1>Settings</h1>
      <p>System configuration, read directly from the project's config files.</p>
    </div>
    <div class="settings-grid">
      <div class="settings-card">
        <h3>Business Name</h3>
        <p>${escapeHtml(settings.businessName || 'Not available')}</p>
      </div>
      <div class="settings-card">
        <h3>Brand Voice Summary</h3>
        <p>${escapeHtml(settings.brandVoiceSummary || 'Not available')}</p>
      </div>
      <div class="settings-card">
        <h3>Recent Memory</h3>
        <ul>${(settings.recentMemory || []).map((m) => `<li>${escapeHtml(m)}</li>`).join('') || '<li>No entries yet</li>'}</ul>
      </div>
      <div class="settings-card">
        <h3>Active TODOs</h3>
        <ul>${(settings.activeTodos || []).map((t) => `<li>${escapeHtml(t)}</li>`).join('') || '<li>No active todos</li>'}</ul>
      </div>
      <div class="settings-card">
        <h3>System Status</h3>
        <p>Skills loaded: ${settings.skillCount}</p>
        <p>Domains: ${settings.domainCount}</p>
        <p>Last run: ${settings.lastInvocation ? formatTimestamp(settings.lastInvocation) : 'No runs yet'}</p>
      </div>
      <div class="settings-card">
        <h3>Repository</h3>
        <p><a href="https://github.com/junleaw7-ui/pixel-and-co-agent-os" target="_blank" rel="noopener">github.com/junleaw7-ui/pixel-and-co-agent-os</a></p>
      </div>
    </div>
  `;
}

/* ---------- Skill panel ---------- */

let activeSkill = null;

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

async function openSkillPanel(skillName) {
  const skills = await loadSkills();
  const skill = skills.find((s) => s.skillName === skillName);
  if (!skill) return;
  activeSkill = skill;

  document.getElementById('panel-domain-badge').textContent = domainShort(skill.domain);
  document.getElementById('panel-skill-name').textContent = toLabel(skill.skillName);
  document.getElementById('panel-when').textContent = skill.whenToUse || skill.description || '';
  document.getElementById('panel-client').textContent = `Drafting for: ${clientLabel(getCurrentClient())}`;

  const ladderEl = document.getElementById('panel-ladder');
  if (skill.tier || skill.ladder) {
    const tierInfo = TIER_META[skill.tier] || null;
    const rungs = parseLadder(skill.ladder);
    ladderEl.innerHTML = `
      ${tierInfo ? `<span class="tier-badge tier-${escapeHtml(skill.tier)}">${escapeHtml(tierInfo.label)}</span>` : ''}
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
    `;
    ladderEl.hidden = false;
  } else {
    ladderEl.hidden = true;
    ladderEl.innerHTML = '';
  }
  document.getElementById('panel-brief').value = '';
  document.getElementById('panel-loading').hidden = true;
  document.getElementById('panel-output').hidden = true;
  const runBtn = document.getElementById('panel-run');
  runBtn.disabled = false;
  runBtn.textContent = 'Run';
  runBtn.classList.remove('pulsing');

  document.getElementById('skill-overlay').classList.add('open');
}

function closeSkillPanel() {
  document.getElementById('skill-overlay').classList.remove('open');
  activeSkill = null;
}

async function typewrite(el, text) {
  el.textContent = '';
  const chunkSize = 3;
  for (let i = 0; i < text.length; i += chunkSize) {
    el.textContent += text.slice(i, i + chunkSize);
    // eslint-disable-next-line no-await-in-loop
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
}

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('panel-run').addEventListener('click', async () => {
    if (!activeSkill) return;
    const brief = document.getElementById('panel-brief').value.trim();
    if (!brief) {
      showToast('Please describe what you need first.', 'error');
      return;
    }

    const runBtn = document.getElementById('panel-run');
    const loading = document.getElementById('panel-loading');
    const outputArea = document.getElementById('panel-output');

    runBtn.disabled = true;
    runBtn.textContent = 'Running...';
    runBtn.classList.add('pulsing');
    loading.hidden = false;
    outputArea.hidden = true;

    try {
      const response = await fetch('/run-skill', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ skillName: activeSkill.skillName, brief, clientName: getCurrentClient() }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Something went wrong.');

      loading.hidden = true;
      outputArea.hidden = false;
      const outputText = document.getElementById('panel-output-text');
      await typewrite(outputText, data.output);
      showToast('Draft ready.', 'success');
      state.history = null; // invalidate cache so History/Home reflect the new run
    } catch (err) {
      loading.hidden = true;
      showToast(err.message || 'Something went wrong. Please try again.', 'error');
    } finally {
      runBtn.disabled = false;
      runBtn.textContent = 'Run';
      runBtn.classList.remove('pulsing');
    }
  });

  document.getElementById('panel-copy').addEventListener('click', () => {
    const text = document.getElementById('panel-output-text').textContent;
    navigator.clipboard.writeText(text).then(() => {
      const btn = document.getElementById('panel-copy');
      const original = btn.textContent;
      btn.textContent = 'Copied!';
      setTimeout(() => { btn.textContent = original; }, 2000);
    });
  });

  document.getElementById('panel-save').addEventListener('click', () => {
    showToast('Every run is saved to History automatically.', 'success');
  });
});
