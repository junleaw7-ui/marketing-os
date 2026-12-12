/* ---------- Ad results page ----------
 * Every number comes from /ads/results, worked out by ads.js on the server;
 * this page only draws them. Advice only: budgets are changed in Ads Manager.
 *
 * Built after the Component Library: Living Charts (cards that lift, bars
 * with a travelling light that rest at their true values, the turning ring),
 * Spotlight Card (a glow under the pointer) and Data Table (filter tabs,
 * sortable columns, a row that opens for the detail) and Search Bar (a box
 * opens under it: last searches, filters that turn into chips, campaigns).
 */
(function () {
  const esc = (s) => escapeHtml(String(s == null ? '' : s));
  const KIND = { good: 'v-good', ok: 'v-none', warn: 'v-warn', bad: 'v-bad', wait: 'v-wait', none: 'v-none' };
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  // What the table remembers while the dashboard is open.
  const table = () => (state.adsTable = state.adsTable || { show: 'all', q: '', chips: [], sort: 'spend', dir: -1, open: '' });

  const FILTERS = [['all', 'All'], ['attention', 'Needs attention'], ['good', 'Working well'], ['rest', 'The rest']];
  const COLS = [
    ['name', 'Campaign', (x) => x.name.toLowerCase(), ''],
    ['spend', 'Spend', (x) => x.spend, 'num'],
    ['results', 'Results', (x) => (x.goal === 'views' ? x.reach : x.results), 'num'],
    ['cost', 'Cost / result', (x) => x.costPerResult, 'num'],
    ['ctr', 'CTR', (x) => x.ctr, 'num'],
    ['roas', 'ROAS', (x) => (x.goal === 'sales' ? x.roas : null), 'num'],
    ['check', 'Check', (x) => x.check.label, ''],
  ];

  /* ---- Cards ---- */
  // Spent against sold, on one scale, with the compare range as a thin mark.
  function moneyCard(t, c) {
    const max = Math.max(1, t.spend, t.totalSales, c ? c.spend : 0, c ? c.totalSales : 0);
    const row = (label, v, was, color, better, i) => `
      <li style="--i:${i}">
        <div class="ar-bar-top"><span>${label}</span><b>${RM(v)}</b>${was !== undefined ? changePill(v, was, better) : ''}</div>
        <div class="ar-track"><span class="lv-fill" style="width:${v ? Math.max(2, (v / max) * 100).toFixed(1) : 0}%;background:${color}"></span>${was ? `<i class="ar-was" style="left:${Math.min(99.4, (was / max) * 100).toFixed(1)}%" title="Before: ${esc(RM(was))}"></i>` : ''}</div>
      </li>`;
    return `
      <section class="lv-card ar-card sp-card">
        <h2 class="lv-eyebrow">Back for every RM 1 spent</h2>
        <div class="ar-big"><b class="lv-total">${t.roas == null ? '–' : RM(t.roas)}</b>${c && t.roas != null ? changePill(t.roas, c.roas, 'up') : ''}</div>
        <ul class="ar-bars">
          ${row('Ad spend', t.spend, c ? c.spend : undefined, 'var(--series-2)', '', 0)}
          ${row('Sales', t.totalSales, c ? c.totalSales : undefined, 'var(--series-3)', 'up', 1)}
        </ul>
        <p class="ar-key">${c ? '<span><i></i>Before</span>' : ''}${t.enteredSales ? `<span>${RM(t.trackedRevenue)} tracked + ${RM(t.enteredSales)} you entered</span>` : ''}</p>
      </section>`;
  }

  // Where the money went: by goal, or by campaign when all share one goal.
  function shareCard(r) {
    const byGoal = {};
    r.campaigns.forEach((x) => { const k = r.goalDefs[x.goal].label; byGoal[k] = (byGoal[k] || 0) + x.spend; });
    let parts = Object.entries(byGoal).map(([label, value]) => ({ label, value }));
    if (parts.length < 2) parts = r.campaigns.map((x) => ({ label: x.name, value: x.spend }));
    parts = parts.filter((x) => x.value > 0).sort((a, b) => b.value - a.value);
    if (parts.length > 6) parts = [...parts.slice(0, 5), { label: 'The rest', value: parts.slice(5).reduce((a, x) => a + x.value, 0) }];
    const total = parts.reduce((a, x) => a + x.value, 0);
    if (parts.length < 2 || !total) return '';
    return `
      <section class="lv-card lv-card-donut ar-card sp-card">
        <h2 class="lv-eyebrow">Where the money went</h2>
        ${CHARTS.donut(parts.map((x, i) => ({ label: x.label, value: x.value, color: `var(--series-${i + 1})` })), { size: 156, center: `${Math.round((parts[0].value / total) * 100)}%`, sub: parts[0].label, money: true })}
      </section>`;
  }

  // Needs attention first, then what is working: at most three of each.
  function nextHtml(r, approveHtml) {
    const card = (x, kind, i) => `
      <article class="next-card next-${kind} ar-next sp-card" style="--i:${i}">
        <span class="next-kind">${kind === 'fix' ? 'Fix this' : 'Keep doing'}</span>
        <h4>${esc(x.campaign)}</h4>
        <p><span class="verdict ${KIND[x.status]}">${esc(x.label)}</span></p>
        <p>${esc(kind === 'fix' && x.flags && x.flags.length ? x.flags[0].text : x.todo)}</p>
        <div class="next-actions">${kind === 'fix' ? '<button type="button" class="run-btn" data-open-skill="ad-creative">Write a new ad</button>' : approveHtml(x)}<button type="button" class="link-btn" data-jump="${esc(x.id)}">See why</button></div>
      </article>`;
    const fix = r.recommendations.attention.slice(0, 3);
    const keep = r.recommendations.good.slice(0, 3);
    if (!fix.length && !keep.length) return '';
    return `
      <section class="ins-next" aria-labelledby="ar-next-title">
        <div class="ins-next-head"><h2 class="ic-title" id="ar-next-title">What to do next</h2></div>
        <div class="ins-next-grid">${[...fix.map((x) => [x, 'fix']), ...keep.map((x) => [x, 'keep'])].map(([x, k], i) => card(x, k, i)).join('')}</div>
      </section>`;
  }

  /* ---- Campaigns table ---- */
  function groupOf(r) {
    const g = {};
    r.recommendations.attention.forEach((x) => { g[x.id] = 'attention'; });
    r.recommendations.good.forEach((x) => { g[x.id] = 'good'; });
    return (x) => g[x.id] || 'rest';
  }

  // Search looks at what a row shows in words: name, goal and check.
  const words = (q) => q.toLowerCase().split(/\s+/).filter(Boolean);
  const labelOf = { goal: (r, x) => r.goalDefs[x.goal].label, check: (r, x) => x.check.label };
  const finds = (r, x, q, chips = table().chips) => {
    const text = `${x.name} ${labelOf.goal(r, x)} ${x.check.label}`.toLowerCase();
    return chips.every((c) => labelOf[c.by](r, x) === c.value) && words(q).every((w) => text.includes(w));
  };
  // The last searches that led somewhere, newest first (this browser only).
  const RECENT = 'adsSearches';
  const recents = () => {
    try { const list = JSON.parse(localStorage.getItem(RECENT) || '[]'); return Array.isArray(list) ? list.filter((x) => typeof x === 'string').slice(0, 4) : []; } catch (e) { return []; }
  };
  const remember = (q) => {
    if (q.length < 2) return;
    try { localStorage.setItem(RECENT, JSON.stringify([q, ...recents().filter((x) => x.toLowerCase() !== q.toLowerCase())].slice(0, 4))); } catch (e) { /* storage blocked */ }
  };
  // The box under the search: what can be picked for these words.
  function choices(r) {
    const { q, chips } = table();
    const left = r.campaigns.filter((x) => finds(r, x, '', chips));
    const filters = ['goal', 'check'].filter((by) => !chips.some((c) => c.by === by)).flatMap((by) => {
      const n = new Map();
      left.forEach((x) => { const v = labelOf[by](r, x); n.set(v, (n.get(v) || 0) + 1); });
      return [...n].filter(([v, k]) => (k < left.length || q) && words(q).every((w) => v.toLowerCase().includes(w))).map(([value, count]) => ({ type: 'filter', by, value, count }));
    });
    const hits = r.campaigns.filter((x) => finds(r, x, q)).sort((a, b) => b.spend - a.spend).slice(0, 6).map((x) => ({ type: 'hit', x }));
    return [
      { title: 'Last searches', list: q || chips.length ? [] : recents().map((text) => ({ type: 'recent', text })) },
      { title: 'Filters', list: filters.slice(0, q ? 3 : 7) },
      { title: 'Campaigns', list: hits },
    ].filter((g) => g.list.length);
  }
  function optionHtml(r, o, i) {
    const { q } = table();
    const open = (body) => `<div class="ar-opt ar-opt-${o.type}" id="ar-opt-${i}" role="option" aria-selected="false" data-i="${i}">${body}</div>`;
    if (o.type === 'recent') return open(`<i>${licon('history', 16)}</i><span><b>${esc(o.text)}</b></span>${licon('arrow-right', 15, 'ar-opt-go')}`);
    if (o.type === 'filter') return open(`<i>${licon('list-filter', 15)}</i><span><em>${o.by === 'goal' ? 'Goal' : 'Check'}</em> <b>${marked(o.value, q)}</b></span><small>${o.count}</small>`);
    return open(`<i>${licon('megaphone', 15)}</i><span><b>${marked(o.x.name, q)}</b><em>${esc(labelOf.goal(r, o.x))}</em></span><small>${RM(o.x.spend)}</small>`);
  }
  // The text with the searched words marked.
  function marked(text, q) {
    const list = words(q).sort((a, b) => b.length - a.length).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    if (!list.length) return esc(text);
    return String(text).split(new RegExp(`(${list.join('|')})`, 'gi')).map((part, i) => (i % 2 ? `<mark>${esc(part)}</mark>` : esc(part))).join('');
  }

  function rowsHtml(r, approveHtml) {
    const s = table();
    const group = groupOf(r);
    const key = COLS.find(([k]) => k === s.sort)[2];
    const empty = (v) => v === null || v === undefined || v === '';
    const list = r.campaigns
      .filter((x) => (s.show === 'all' || group(x) === s.show) && finds(r, x, s.q))
      // Campaigns with no number for this column always go last.
      .sort((a, b) => {
        const x = key(a);
        const y = key(b);
        if (empty(x) || empty(y)) return empty(x) - empty(y);
        return (x < y ? -1 : x > y ? 1 : 0) * s.dir;
      });
    const max = Math.max(1, ...r.campaigns.map((x) => x.spend));
    if (!list.length) {
      const elsewhere = s.show !== 'all' && r.campaigns.filter((x) => finds(r, x, s.q)).length;
      return `<tr><td colspan="7" class="ar-none"><div>${s.q || s.chips.length ? `<p>Nothing found for <b>${esc([...s.chips.map((c) => c.value), s.q].filter(Boolean).join(' · '))}</b></p><button type="button" class="secondary-btn" data-none="${elsewhere ? 'all' : 'clear'}">${elsewhere ? 'Look in all campaigns' : 'Clear the search'}</button>` : 'No campaigns here.'}</div></td></tr>`;
    }
    const fact = (label, v) => `<div><dt>${label}</dt><dd>${v}</dd></div>`;
    return list.map((x, i) => {
      const open = s.open === x.id;
      const good = r.recommendations.good.find((g) => g.id === x.id);
      return `
        <tr class="ar-row${open ? ' is-open' : ''}" data-id="${esc(x.id)}" style="--i:${i}">
          <td><button type="button" class="ar-name" aria-expanded="${open}">${licon('chevron-right', 16)}<span>${marked(x.name, s.q)}<small>${marked(r.goalDefs[x.goal].label, s.q)}</small></span></button></td>
          <td class="num"><b>${RM(x.spend)}</b><span class="ar-mini"><i style="width:${((x.spend / max) * 100).toFixed(1)}%"></i></span></td>
          <td class="num">${x.goal === 'views' ? `${NUM(x.reach)}<small>reached</small>` : NUM(x.results)}</td>
          <td class="num">${x.costPerResult == null ? '–' : RM(x.costPerResult)}</td>
          <td class="num">${PCT(x.ctr)}</td>
          <td class="num">${x.goal === 'sales' ? (x.roas ?? '–') : '–'}</td>
          <td><span class="verdict ${KIND[x.check.status]}">${marked(x.check.label, s.q)}</span></td>
        </tr>
        <tr class="ar-more"${open ? '' : ' hidden'}><td colspan="7"><div class="ar-detail">
          <p>${esc(x.check.why)}</p>
          ${x.check.todo ? `<p class="ar-todo">${licon('arrow-right', 15)} ${esc(x.check.todo)}</p>` : ''}
          ${(x.check.flags || []).map((f) => `<p class="ar-flag">${licon('circle-alert', 15)} ${esc(f.text)}</p>`).join('')}
          <dl>${fact('Reached', NUM(x.reach))}${fact('Times seen each', x.frequency ?? '–')}${fact('Clicks', NUM(x.clicks))}${fact('Times shown', NUM(x.impressions))}</dl>
          ${good ? approveHtml(good) : ''}
        </div></td></tr>`;
    }).join('');
  }

  function tableHtml(r) {
    const s = table();
    const group = groupOf(r);
    const n = (k) => (k === 'all' ? r.campaigns.length : r.campaigns.filter((x) => group(x) === k).length);
    // Another range may not have this goal or check any more.
    s.chips = s.chips.filter((c) => r.campaigns.some((x) => labelOf[c.by](r, x) === c.value));
    if (s.show !== 'all' && !n(s.show)) s.show = 'all';
    return `
      <section class="ar-table" id="ar-table">
        <div class="ar-tools">
          <h2 class="ic-title">Campaigns</h2>
          <div class="ar-tabs" role="group" aria-label="Show">${FILTERS.filter(([k]) => n(k)).map(([k, label]) => `<button type="button" class="ar-tab${s.show === k ? ' on' : ''}" data-show="${k}" aria-pressed="${s.show === k}"><span>${label}</span> <b>${n(k)}</b></button>`).join('')}</div>
          <div class="ar-search" role="search">
            <div class="ar-box">
              ${licon('search', 17)}
              <span class="ar-chips"></span>
              <input type="search" data-no-mic role="combobox" aria-expanded="false" aria-controls="ar-drop" aria-autocomplete="list" enterkeyhint="search" autocomplete="off" spellcheck="false" placeholder="Find a campaign" aria-label="Find a campaign" value="${esc(s.q)}">
              <span class="ar-found" aria-live="polite"></span>
              <button type="button" class="ar-clear" aria-label="Clear the search" title="Clear the search">${licon('x', 15)}</button>
            </div>
            <div class="ar-drop" id="ar-drop" role="listbox" aria-label="Find a campaign"></div>
          </div>
          <button type="button" class="icon-btn" id="res-csv" aria-label="Download CSV" title="Download CSV">${licon('download', 18)}</button>
        </div>
        <div class="table-scroll" tabindex="0" role="region" aria-label="Campaigns">
          <table>
            <thead><tr>${COLS.map(([k, label, , cls]) => `<th class="${cls}" aria-sort="${s.sort === k ? (s.dir > 0 ? 'ascending' : 'descending') : 'none'}"><button type="button" data-sort="${k}"><span>${label}</span>${licon('chevron-down', 13)}</button></th>`).join('')}</tr></thead>
            <tbody></tbody>
          </table>
        </div>
      </section>`;
  }

  function rulesHtml(r) {
    return `
      <details class="res-rules"><summary>How campaigns are judged</summary>
        <ul>
          <li>Each campaign is compared with your <b>other campaigns with the same goal</b> in this range (cost per order, click, chat, lead or 1,000 reached; ROAS for sales). If it's the only one, with the same goal in the compare range.</li>
          <li><b>Working well</b>: at most ${Math.round(r.rules.better * 100)}% of their cost (or that much better ROAS). <b>Costing more than the rest</b>: ${Math.round(r.rules.worse * 100)}% of their cost or more.</li>
          <li><b>Losing money</b>: a sales campaign whose tracked sales are less than its spend (ROAS below 1).</li>
          <li><b>No results</b>: RM ${r.rules.noResultSpend} spent with nothing to show. <b>Too early to judge</b>: fewer than ${r.rules.minResults} results.</li>
          <li><b>Tiring</b>: the average person has seen it more than ${r.rules.tiringFrequency} times. <b>Few clicks</b>: CTR below ${Math.round(r.rules.lowCtr * 100)}% of your account's CTR, after ${NUM(r.rules.minImpressions)} views.</li>
        </ul>
      </details>`;
  }

  /* ---- The page ---- */
  async function renderResults(view) {
    const q = resultsQuery();
    let r = null;
    const client = state.activeClient;
    const today = toLocalInput(Date.now()).slice(0, 10);
    const tab = (p, label) => `<button type="button" class="filter-tab${q.period === p ? ' active' : ''}" data-p="${p}">${label}</button>`;
    const dates = (prefix, since, until, hidden) => `
      <div class="range-dates" id="${prefix}-dates"${hidden ? ' hidden' : ''}>
        <label>From <input type="date" id="${prefix}-since" max="${today}" value="${esc(since)}"></label>
        <label>To <input type="date" id="${prefix}-until" max="${today}" value="${esc(until)}"></label>
        <button type="button" class="secondary-btn" id="${prefix}-apply">Apply</button>
      </div>`;
    const controls = (badge) => `
      <div class="hero hero-wide"><h1>Ads</h1></div>
      <section class="bo" id="my-ads"></section>
      <div class="results-bar">
        <div class="range-pick">
          <div class="filter-tabs" id="res-period">
            ${tab('last_7', 'Last 7 days')}${tab('last_30', 'Last 30 days')}${tab('this_month', 'This month')}${tab('last_month', 'Last month')}${tab('this_quarter', 'This quarter')}${tab('last_quarter', 'Last quarter')}${tab('custom', 'Custom range')}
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

    function bindControls() {
      mountAds(view);
      view.querySelectorAll('#res-period .filter-tab').forEach((btn) => btn.addEventListener('click', () => {
        q.period = btn.dataset.p;
        // Start from the range on screen, so the owner only adjusts it.
        if (q.period === 'custom' && !q.since && r && r.range) { q.since = r.range.since; q.until = r.range.until; }
        renderResults(view);
      }));
      const apply = (prefix, a, b) => view.querySelector(`#${prefix}-apply`).addEventListener('click', () => {
        const since = view.querySelector(`#${prefix}-since`).value;
        const until = view.querySelector(`#${prefix}-until`).value;
        if (!since || !until) { showToast('Pick both dates.', 'error'); return; }
        if (since > until) { showToast('The start date is after the end date.', 'error'); return; }
        q[a] = since;
        q[b] = until;
        renderResults(view);
      });
      apply('rg', 'since', 'until');
      apply('cp', 'cSince', 'cUntil');
      const cmp = view.querySelector('#res-compare');
      cmp.addEventListener('change', () => {
        q.compare = cmp.value;
        if (q.compare === 'custom' && !q.cSince && r && r.compare) { q.cSince = r.compare.since; q.cUntil = r.compare.until; }
        renderResults(view);
      });
    }

    // Custom ranges wait for Apply; presets load straight away. The numbers
    // on screen stay, dimmed, while a new range loads.
    const needsDates = (q.period === 'custom' && !(q.since && q.until)) || (q.compare === 'custom' && !(q.cSince && q.cUntil));
    const shown = view.querySelector('.ar-body');
    const keep = shown && shown.dataset.client === client && !needsDates ? shown : null;
    view.innerHTML = `${controls()}${keep ? '' : `<div class="empty-state">${needsDates ? 'Pick the dates, then Apply.' : 'Loading ad results...'}</div>`}`;
    if (keep) { keep.classList.add('is-stale'); view.appendChild(keep); }
    bindControls();
    if (needsDates) return;
    const asked = JSON.stringify(q);
    try { r = await loadAdResults(q); } catch (err) {
      view.innerHTML = `${controls()}<div class="empty-state">${esc(err.message)}</div>`;
      bindControls();
      return;
    }
    // Another range, page or business was picked meanwhile.
    if (asked !== JSON.stringify(q) || state.activeClient !== client || currentRoute() !== '/results') return;

    if (r.source === 'none') {
      view.innerHTML = `${controls()}
        <div class="empty-state">
          <p><b>No ad account connected for ${esc(clientLabel(client))}.</b></p>
          <p>AP Hair: add <code>META_AD_ACCOUNT_ID</code> and <code>META_ADS_ACCESS_TOKEN</code> (with <code>ads_read</code> only) to .env, and switch Meta on in <button type="button" class="link-btn" data-open-apps>Connected apps</button>. Or switch on <b>Business records</b> there to use the ad results kept on this computer.</p>
        </div>`;
      bindControls();
      return;
    }

    const t = r.totals;
    const c = r.compareTotals;
    const pair = (k) => ({ now: t[k], before: c ? c[k] : null });
    const kpis = [
      insKpi({ label: 'Leads', pair: pair('leads') }),
      insKpi({ label: 'Spent on leads', pair: pair('leadCost'), fmt: RM, better: '' }),
      insKpi({ label: 'Cost per lead', pair: pair('cpl'), fmt: RM, better: 'down' }),
      insKpi({ label: 'Click rate (CTR)', pair: pair('ctr'), fmt: PCT }),
    ].join('');

    // Approve (working campaigns only): opens the campaign in Facebook Ads
    // Manager and copies its name; the owner clicks Duplicate there, which
    // keeps the same budget, audience and placements. The dashboard never
    // writes to Meta.
    const approvedAt = Object.fromEntries((r.settings.approved || []).map((a) => [a.id, a.at]));
    const approveHtml = (x) => {
      if (x.status !== 'good') return '';
      const when = approvedAt[x.id];
      return `
        <div class="rec-approve">
          <button type="button" class="run-btn approve-btn" data-approve="${esc(x.id)}" data-name="${esc(x.campaign)}">${when ? 'Open again in Ads Manager' : 'Approve and copy in Ads Manager'}</button>
          ${when ? `<span class="muted-note">Approved ${esc(new Date(when).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }))}</span>` : ''}
          <ol class="approve-steps" hidden>
            <li>Ads Manager opened in a new tab${r.source === 'meta' ? ' with this campaign selected' : ''}. Its name is copied: paste it in the search box if you can't see it.</li>
            <li>Tick the campaign and click <b>Duplicate</b>. Keep it as a whole campaign: the copy keeps the same budget, audience, ads and Facebook/Instagram placements.</li>
            <li>Check it, then <b>Publish</b>. The copy starts spending only when you publish it.</li>
          </ol>
        </div>`;
    };

    view.innerHTML = `${controls(sourceBadge(r.source))}
      <div class="ar-body" data-client="${esc(client)}">
        ${r.campaigns.length ? `
        <div class="ar-hero">${moneyCard(t, c)}${shareCard(r)}</div>
        <div class="kpis ins-kpis">${kpis}</div>
        ${nextHtml(r, approveHtml)}
        ${tableHtml(r)}
        ${rulesHtml(r)}
        <div class="res-next"><a class="run-btn" href="#/posts?plan=1">Plan my week from these results</a></div>`
        : `<div class="empty-big">${licon('megaphone', 40)}<h3>No campaigns in this range</h3></div>`}
      </div>`;
    bindControls();
    if (!r.campaigns.length) return;

    const tableEl = view.querySelector('#ar-table');
    const searchEl = tableEl.querySelector('.ar-search');
    const input = searchEl.querySelector('input');
    const paint = (animate) => {
      const tb = tableEl.querySelector('tbody');
      tb.classList.toggle('is-in', Boolean(animate));
      tb.innerHTML = rowsHtml(r, approveHtml);
      // The tabs count what the search found; the box says how many are listed.
      const { q } = table();
      const group = groupOf(r);
      const hits = r.campaigns.filter((x) => finds(r, x, q));
      tableEl.querySelectorAll('[data-show]').forEach((b) => {
        const k = b.dataset.show;
        const n = k === 'all' ? hits.length : hits.filter((x) => group(x) === k).length;
        b.querySelector('b').textContent = n;
        b.classList.toggle('is-none', !n);
      });
      const { chips } = table();
      const on = Boolean(q || chips.length);
      searchEl.classList.toggle('has-q', on);
      searchEl.classList.toggle('has-chips', Boolean(chips.length));
      searchEl.querySelector('.ar-chips').innerHTML = chips.map((c) => `<span class="ar-chip">${esc(c.value)}<button type="button" data-chip="${c.by}" aria-label="Remove ${esc(c.value)}">${licon('x', 13)}</button></span>`).join('');
      input.placeholder = chips.length || searchEl.classList.contains('is-open') ? '' : 'Find a campaign';
      searchEl.querySelector('.ar-found').textContent = on ? `${tb.querySelectorAll('.ar-row').length}` : '';
    };
    const search = (q) => {
      table().q = q.trim();
      if (input.value.trim() !== table().q) input.value = table().q;
      paint();
      fillDrop();
    };
    const clearAll = () => { table().chips = []; search(''); };

    // The box under the search. It only lists what is in this table.
    const drop = searchEl.querySelector('.ar-drop');
    let options = [];
    let at = -1;
    const mark = (i) => {
      at = i;
      drop.querySelectorAll('.ar-opt').forEach((el, k) => {
        el.classList.toggle('is-at', k === i);
        el.setAttribute('aria-selected', String(k === i));
        if (k === i) el.scrollIntoView({ block: 'nearest' });
      });
      if (i >= 0) input.setAttribute('aria-activedescendant', `ar-opt-${i}`); else input.removeAttribute('aria-activedescendant');
    };
    function fillDrop() {
      if (!searchEl.classList.contains('is-open')) return;
      const groups = choices(r);
      options = groups.flatMap((g) => g.list);
      let i = 0;
      drop.innerHTML = groups.map((g) => `<div role="group" aria-label="${g.title}"><p class="ar-drop-t">${g.title}</p>${g.list.map((o) => optionHtml(r, o, i++)).join('')}</div>`).join('') || '<p class="ar-drop-none">Nothing found</p>';
      mark(-1);
    }
    const openDrop = (on) => {
      if (searchEl.classList.contains('is-open') === on) return;
      searchEl.classList.toggle('is-open', on);
      input.setAttribute('aria-expanded', String(on));
      input.placeholder = on || table().chips.length ? '' : 'Find a campaign';
      if (on) fillDrop(); else mark(-1);
    };
    const pick = (o) => {
      const s = table();
      if (o.type === 'recent') { input.value = o.text; search(o.text); return; }
      if (o.type === 'filter') {
        s.chips = [...s.chips, { by: o.by, value: o.value }];
        showOnly('all');
        search('');
        return;
      }
      remember(s.q);
      openDrop(false);
      showOnly('all');
      toggle(o.x.id, true);
      tableEl.querySelector(`.ar-row[data-id="${CSS.escape(o.x.id)}"]`).scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'nearest' });
    };
    const showOnly = (k) => {
      table().show = k;
      tableEl.querySelectorAll('[data-show]').forEach((b) => {
        const on = b.dataset.show === k;
        b.classList.toggle('on', on);
        b.setAttribute('aria-pressed', String(on));
      });
    };
    const toggle = (id, force) => {
      const s = table();
      s.open = s.open === id && !force ? '' : id;
      paint();
      const btn = tableEl.querySelector(`.ar-row[data-id="${CSS.escape(id)}"] .ar-name`);
      if (btn) btn.focus({ preventScroll: true });
    };
    paint(true);
    input.addEventListener('input', () => { openDrop(true); search(input.value); });
    input.addEventListener('focus', () => openDrop(true));
    input.addEventListener('click', () => openDrop(true));
    input.addEventListener('keydown', (e) => {
      const isOpen = searchEl.classList.contains('is-open');
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (!isOpen) { openDrop(true); return; }
        if (options.length) mark(e.key === 'ArrowDown' ? (at + 1) % options.length : (at <= 0 ? options.length : at) - 1);
      } else if (e.key === 'Enter') {
        e.preventDefault(); // or the key press would also click the row it lands on
        const first = options.find((o) => o.type === 'hit');
        if (isOpen && options[at]) pick(options[at]);
        else if (table().q && first) pick(first);
      } else if (e.key === 'Escape' && (isOpen || input.value)) {
        e.stopPropagation();
        if (isOpen) openDrop(false); else search('');
      } else if (e.key === 'Backspace' && !input.value && table().chips.length) {
        table().chips = table().chips.slice(0, -1);
        search('');
      }
    });
    // Presses inside the box keep the typing cursor where it is.
    searchEl.addEventListener('pointerdown', (e) => { if (e.target !== input) e.preventDefault(); });
    searchEl.addEventListener('mousedown', (e) => { if (e.target !== input) e.preventDefault(); });
    drop.addEventListener('pointermove', (e) => { const o = e.target.closest('.ar-opt'); if (o && Number(o.dataset.i) !== at && e.pointerType === 'mouse') mark(Number(o.dataset.i)); });
    drop.addEventListener('click', (e) => { const o = e.target.closest('.ar-opt'); if (o) pick(options[Number(o.dataset.i)]); });
    searchEl.querySelector('.ar-box').addEventListener('click', (e) => {
      const off = e.target.closest('[data-chip]');
      if (off) { table().chips = table().chips.filter((c) => c.by !== off.dataset.chip); search(input.value); } else if (e.target.closest('.ar-clear')) clearAll();
      input.focus();
    });
    searchEl.addEventListener('focusout', (e) => {
      if (searchEl.contains(e.relatedTarget)) return;
      if (tableEl.querySelector('.ar-row')) remember(table().q);
      openDrop(false);
    });
    tableEl.addEventListener('click', (e) => {
      const s = table();
      const show = e.target.closest('[data-show]');
      const sort = e.target.closest('[data-sort]');
      const row = e.target.closest('.ar-row');
      const none = e.target.closest('[data-none]');
      if (none) {
        if (none.dataset.none === 'all') { showOnly('all'); paint(true); } else clearAll();
        input.focus();
      } else if (show) {
        showOnly(show.dataset.show);
        paint(true);
      } else if (sort) {
        const k = sort.dataset.sort;
        // First click: biggest first for numbers, A to Z for words.
        s.dir = s.sort === k ? -s.dir : (['name', 'check'].includes(k) ? 1 : -1);
        s.sort = k;
        tableEl.querySelectorAll('[data-sort]').forEach((b) => b.parentElement.setAttribute('aria-sort', b.dataset.sort === k ? (s.dir > 0 ? 'ascending' : 'descending') : 'none'));
        paint(true);
      } else if (row) toggle(row.dataset.id);
    });
    tableEl.querySelector('#res-csv').addEventListener('click', () => {
      const blob = new Blob([`﻿${campaignsCsv(r)}`], { type: 'text/csv;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `ad-campaigns-${r.range.since}-to-${r.range.until}.csv`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    });

    const bodyEl = view.querySelector('.ar-body');
    bodyEl.addEventListener('pointermove', (e) => {
      const card = e.target.closest('.sp-card');
      if (!card) return;
      const b = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - b.left}px`);
      card.style.setProperty('--my', `${e.clientY - b.top}px`);
    });
    bodyEl.addEventListener('click', async (e) => {
      const jump = e.target.closest('[data-jump]');
      if (jump) {
        clearAll();
        showOnly('all');
        toggle(jump.dataset.jump, true);
        const row = tableEl.querySelector(`.ar-row[data-id="${CSS.escape(jump.dataset.jump)}"]`);
        if (row) row.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'center' });
        return;
      }
      const btn = e.target.closest('[data-approve]');
      if (!btn) return;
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
        await postDashboard('/ads/approve', { clientName: client, campaignId: id, name: btn.dataset.name });
        approvedAt[id] = new Date().toISOString();
        btn.textContent = 'Open again in Ads Manager';
      } catch (err) { showToast(err.message, 'error'); }
    });
  }

  window.renderResults = renderResults;
})();
