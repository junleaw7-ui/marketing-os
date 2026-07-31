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

async function renderMap(view) {
  view.innerHTML = `<div class="empty-state">Loading map...</div>`;
  const skills = await loadSkills();
  const stages = Object.keys(DOMAIN_META).sort((a, b) => DOMAIN_META[a].order - DOMAIN_META[b].order);

  const columns = stages.map((stage) => {
    const stageSkills = skills.filter((s) => s.stage === stage);
    return `
      <div class="map-column" data-stage="${escapeHtml(stage)}">
        <div class="map-column-header">
          <div class="map-column-title">${escapeHtml(DOMAIN_META[stage].label)}</div>
          <div class="map-column-subtitle">${escapeHtml(DOMAIN_META[stage].subtitle)}</div>
        </div>
        <div class="map-nodes">
          ${stageSkills.map((s) => `
            <div class="map-node" data-skill="${escapeHtml(s.skillName)}" data-node-id="${escapeHtml(s.skillName)}">
              <div class="map-node-dot tier-${escapeHtml(s.tier || 'human-led')}"></div>
              <div class="map-node-label">${escapeHtml(toLabel(s.skillName))}</div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }).join('');

  view.innerHTML = `
    <div class="hero">
      <h1>Skill Map</h1>
      <p>${skills.length} skills flowing left to right: Foundation &rarr; Capture &rarr; Generate &rarr; Orchestrate. Lines show which skill each one builds on. Click any node to run it.</p>
    </div>
    <div class="map-legend">
      ${TIER_ORDER.map((t) => `<span class="legend-item"><span class="legend-dot tier-${t}"></span>${escapeHtml(TIER_META[t].label)}</span>`).join('')}
    </div>
    <div class="map-wrap">
      <svg class="map-lines" id="map-lines"></svg>
      <div class="map-columns">${columns}</div>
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
    const lines = [];
    skills.forEach((s) => {
      if (!s.buildsOn) return;
      const fromEl = view.querySelector(`.map-node[data-node-id="${CSS.escape(s.buildsOn)}"]`);
      const toEl = view.querySelector(`.map-node[data-node-id="${CSS.escape(s.skillName)}"]`);
      if (!fromEl || !toEl) return;
      const fromRect = fromEl.getBoundingClientRect();
      const toRect = toEl.getBoundingClientRect();
      const x1 = fromRect.right - wrapRect.left;
      const y1 = fromRect.top + fromRect.height / 2 - wrapRect.top;
      const x2 = toRect.left - wrapRect.left;
      const y2 = toRect.top + toRect.height / 2 - wrapRect.top;
      lines.push(`<path d="M ${x1} ${y1} C ${x1 + 40} ${y1}, ${x2 - 40} ${y2}, ${x2} ${y2}" />`);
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

  const autonomousCount = skills.filter((s) => s.tier === 'fully-autonomous').length;
  const assistedCount = skills.filter((s) => s.tier === 'human-assisted').length;
  const ledCount = skills.filter((s) => s.tier === 'human-led').length;
  const trackable = autonomousCount + assistedCount;

  const headerRow = stages.map((stage) => `
    <div class="chart-col-header">
      <div class="chart-col-num">${DOMAIN_META[stage].order}</div>
      <div class="chart-col-title">${escapeHtml(DOMAIN_META[stage].label)}</div>
      <div class="chart-col-subtitle">${escapeHtml(DOMAIN_META[stage].subtitle)}</div>
    </div>
  `).join('');

  const rows = TIER_ORDER.map((tier) => {
    const cells = stages.map((stage) => {
      const cellSkills = skills.filter((s) => s.stage === stage && s.tier === tier);
      return `
        <div class="chart-cell">
          ${cellSkills.map((s) => `
            <div class="chart-job-card" data-skill="${escapeHtml(s.skillName)}">
              <div class="cjc-name">${escapeHtml(toLabel(s.skillName))}</div>
              <div class="cjc-meta">${DOMAIN_META[stage].order} &middot; ${escapeHtml(DOMAIN_META[stage].label)}</div>
            </div>
          `).join('') || '<div class="chart-cell-empty">&mdash;</div>'}
        </div>
      `;
    }).join('');
    const tierCount = skills.filter((s) => s.tier === tier).length;
    return `
      <div class="chart-row">
        <div class="chart-row-label">
          <div class="crl-name">${escapeHtml(TIER_META[tier].label)}</div>
          <div class="crl-desc">${escapeHtml(TIER_META[tier].desc)}</div>
          <div class="crl-count">${tierCount} job${tierCount === 1 ? '' : 's'}</div>
        </div>
        ${cells}
      </div>
    `;
  }).join('');

  view.innerHTML = `
    <div class="hero">
      <h1>Marketing &middot; The AI Rollout</h1>
      <p>${autonomousCount} of ${trackable} jobs run autonomously &middot; ${assistedCount} assisted &middot; ${ledCount} stay human-led.</p>
    </div>
    <div class="chart-grid">
      <div class="chart-row chart-header-row">
        <div class="chart-row-label chart-row-label-spacer"></div>
        ${headerRow}
      </div>
      ${rows}
    </div>
  `;

  view.querySelectorAll('.chart-job-card').forEach((el) => {
    el.addEventListener('click', () => openSkillPanel(el.getAttribute('data-skill')));
  });
}

/* ---------- Dashboards (Command Centers) ---------- */

async function renderDashboards(view) {
  const mockDashboards = [
    {
      title: 'Content Performance',
      subtitle: 'Every post, every hook, one screen',
      stats: [
        ['Posts this month', '12'], ['Avg. engagement', '4.2%'], ['Top format', 'Carousel'], ['Best day', 'Tue'],
      ],
      note: 'Fed by performance-mining once real numbers are logged.',
    },
    {
      title: 'Campaign Overview',
      subtitle: 'Spend, leads, cost per lead — one screen',
      stats: [
        ['Spend', 'RM 0'], ['Leads', '0'], ['Cost per lead', 'RM 0'], ['Status', 'Not yet run'],
      ],
      note: 'Fed by ad-creative and campaign runs once a campaign is logged.',
    },
    {
      title: 'Publishing Pipeline',
      subtitle: 'What is pending vs approved right now',
      stats: [
        ['Pending review', '&mdash;'], ['Approved', '&mdash;'], ['This week', '&mdash;'], ['Clients active', '&mdash;'],
      ],
      note: 'Pulled live from the History page once skills have been run.',
    },
  ];

  view.innerHTML = `
    <div class="hero">
      <h1>Command Centers</h1>
      <p>The output layer — an illustrative preview of what each workflow looks like once it's running. <strong>Sample layout only — not real performance data</strong> until skills have actually been run.</p>
    </div>
    <div class="dashboards-carousel" id="dashboards-carousel"></div>
  `;

  const [live, hist] = await Promise.all([loadSkills().catch(() => []), loadHistory().catch(() => [])]);
  const pending = hist.filter((h) => h.status === 'pending').length;
  const approved = hist.filter((h) => h.status === 'approved').length;
  const today = new Date().toDateString();
  const thisWeek = hist.filter((h) => (Date.now() - h.timestamp) < 7 * 24 * 60 * 60 * 1000).length;
  const clientsActive = new Set(hist.map((h) => h.client).filter(Boolean)).size;

  if (hist.length > 0) {
    mockDashboards[2].stats = [
      ['Pending review', String(pending)], ['Approved', String(approved)],
      ['This week', String(thisWeek)], ['Clients active', String(clientsActive)],
    ];
    mockDashboards[2].note = 'Live from History — reflects actual runs.';
  }

  const carousel = document.getElementById('dashboards-carousel');
  carousel.innerHTML = mockDashboards.map((d) => `
    <div class="dashboard-card">
      <div class="dc-header">
        <div class="dc-title">${escapeHtml(d.title)}</div>
        <div class="dc-subtitle">${escapeHtml(d.subtitle)}</div>
      </div>
      <div class="dc-stats">
        ${d.stats.map(([label, value]) => `
          <div class="dc-stat">
            <div class="dc-stat-value">${value}</div>
            <div class="dc-stat-label">${escapeHtml(label)}</div>
          </div>
        `).join('')}
      </div>
      <div class="dc-note">${escapeHtml(d.note)}</div>
    </div>
  `).join('');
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
    ladderEl.innerHTML = `
      ${tierInfo ? `<span class="tier-badge tier-${escapeHtml(skill.tier)}">${escapeHtml(tierInfo.label)}</span>` : ''}
      ${skill.replaces ? `<div class="ladder-replaces"><strong>Replaces:</strong> ${escapeHtml(skill.replaces)}</div>` : ''}
      ${skill.buildsOn ? `<div class="ladder-buildson"><strong>Builds on:</strong> ${escapeHtml(toLabel(skill.buildsOn))}</div>` : ''}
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
