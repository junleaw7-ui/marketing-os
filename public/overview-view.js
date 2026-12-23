/* ---------- Insights → Overview (three views since 15 Dec 2026) ----------
 * One question at a time: Summary (how are we doing?), Posts (which posts
 * worked?) and Customer topics (what do customers ask?). Summary and topics
 * open with the one thing to do first; numbers show once, each with one
 * meaning. Set-up (sheets, topics) and the written notes are behind "…".
 *
 * Built after the Component Library: the switch is its Tabs with a sliding
 * pill, the "…" its Data Table's drop-down, the dark card Home's. Since 23
 * Dec 2026 each view has a row of numbers and its charts open. Every
 * number is counted by the server (GET /dash/overview); the card to do first
 * is picked by fixed rules (overviewSteps in nextsteps.js).
 */
(function () {
  const esc = (s) => escapeHtml(String(s == null ? '' : s));
  const has = (v) => v !== null && v !== undefined;
  const VIEWS = [['summary', 'Summary', 'numbers'], ['posts', 'Posts', 'posts'], ['topics', 'Customer topics', 'customers']];
  const VIEW_OF = { numbers: 'summary', posts: 'posts', campaigns: 'posts', customers: 'topics' };
  const tabOf = (view) => VIEWS.find(([k]) => k === view)[2];
  const MIN_POSTS = 3; // fewer posts with numbers than this: no change, no "best"
  const SHOWN = 10;
  const count = (n, one, many = `${one}s`) => `${NUM(n)} ${n === 1 ? one : many}`;

  /* ---- The page: the switch, then one view ---- */
  async function renderInsOverview(body, { reports = [], open = '' } = {}) {
    const client = state.activeClient;
    const load = () => getDash(`/dash/overview?${insParams()}`);
    let d;
    try { d = await load(); } catch (err) { body.innerHTML = loadErrorHtml(err); return; }
    if (client !== state.activeClient || !document.body.contains(body)) return;
    if (!VIEWS.some(([k]) => k === state.insView)) state.insView = 'summary';

    body.innerHTML = `
      <div class="ov-top">
        <div class="ov-seg" role="tablist" aria-label="Overview">
          <i class="ov-pill" aria-hidden="true"></i>
          ${VIEWS.map(([k, l]) => `<button type="button" role="tab" id="ov-t-${k}" data-view="${k}" aria-controls="ov-pane">${l}</button>`).join('')}
        </div>
        <div class="dt-menu ov-more">
          <button type="button" class="dt-icon" aria-expanded="false" aria-label="More" title="More">${licon('ellipsis', 18)}</button>
          <div class="dt-pop" hidden></div>
        </div>
      </div>
      <div id="ov-pane" class="ov" role="tabpanel"></div>`;
    const pane = body.querySelector('#ov-pane');
    const tabs = [...body.querySelectorAll('[role="tab"]')];
    const pill = body.querySelector('.ov-pill');
    const alive = () => client === state.activeClient && document.body.contains(pane);

    const place = () => {
      const on = tabs.find((t) => t.dataset.view === state.insView);
      pill.style.width = `${on.offsetWidth}px`;
      pill.style.transform = `translateX(${on.offsetLeft}px)`;
    };
    const draw = () => {
      tabs.forEach((t) => {
        const on = t.dataset.view === state.insView;
        t.setAttribute('aria-selected', on);
        t.tabIndex = on ? 0 : -1;
      });
      place();
      pane.setAttribute('aria-labelledby', `ov-t-${state.insView}`);
      ({ summary, posts, topics })[state.insView](pane, ctx);
    };
    const show = (view, focus) => {
      state.insView = view;
      history.replaceState(null, '', `#/insights?tab=${tabOf(view)}`);
      draw();
      if (focus) tabs.find((t) => t.dataset.view === view).focus();
    };
    // Read again after something changed, keeping the view.
    const again = async () => {
      try { d = await load(); } catch (err) { showToast(err.message, 'error'); return; }
      if (alive()) draw();
    };
    const ctx = { get d() { return d; }, show, again, alive, sheets: () => sheetsWindow(d.numbers, again) };

    tabs.forEach((t, i) => {
      t.addEventListener('click', () => show(t.dataset.view));
      t.addEventListener('keydown', (e) => {
        const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
        if (!step) return;
        e.preventDefault();
        show(tabs[(i + step + tabs.length) % tabs.length].dataset.view, true);
      });
    });
    if (window.ResizeObserver) new ResizeObserver(place).observe(tabs[0].parentElement);
    const note = () => noteWindow(state.insView === 'topics' ? 'customers' : 'numbers');
    bindMoreMenu(body.querySelector('.ov-more'), [
      ['table', 'Your sheets', () => ctx.sheets()],
      ['list', 'Your topics', () => topicsWindow(d.customers, again, show)],
      ['pencil', 'Write a note', note],
      ...(reports.some((r) => r.skill !== 'trend-monitoring') ? [['file-text', 'Past reports', () => reportsWindow(reports)]] : []),
    ]);
    draw();
    // A link to one report, or to a note that was just written, opens it.
    if (open && reports.some((r) => r.filename === open)) reportsWindow(reports, open);
    if (new URLSearchParams(location.hash.split('?')[1] || '').has('note')) {
      history.replaceState(null, '', `#/insights?tab=${tabOf(state.insView)}`);
      note();
    }
  }

  /* ---- "…": set-up and notes, out of the way of the numbers ---- */
  function bindMoreMenu(menu, items) {
    const btn = menu.querySelector('.dt-icon');
    const pop = menu.querySelector('.dt-pop');
    pop.innerHTML = items.map(([ic, l], i) => `<button type="button" class="dt-opt" data-i="${i}">${licon(ic, 16)}<span>${l}</span></button>`).join('');
    const set = (on) => { pop.hidden = !on; btn.setAttribute('aria-expanded', on); };
    btn.addEventListener('click', () => set(pop.hidden));
    pop.addEventListener('click', (e) => {
      const b = e.target.closest('[data-i]');
      if (b) { set(false); items[Number(b.dataset.i)][2](); }
    });
    menu.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !pop.hidden) { set(false); btn.focus(); } });
    const outside = (e) => {
      if (!document.body.contains(menu)) document.removeEventListener('click', outside);
      else if (!menu.contains(e.target)) set(false);
    };
    document.addEventListener('click', outside);
  }
  function sheetsWindow(v, again) {
    const m = openModal({ title: 'Your sheets', size: 'lg', html: insSheetsHtml(v.sources) });
    bindInsSheets(m.body, () => { m.close(); again(); }, v.sources);
  }
  function topicsWindow(v, again, show) {
    if (!v.topics.length) { show('topics'); return; }
    const m = openModal({ title: 'Your topics', html: '<div class="ins-topics-edit"></div>' });
    bindTopicEditor(m.body, v.topics, () => { m.close(); again(); });
  }
  function noteWindow(tab) {
    const m = openModal({ title: 'Write a note', html: insNoteHtml(tab) });
    bindInsNote(m.body, tab);
  }
  function reportsWindow(reports, open = '') {
    const m = openModal({ title: 'Past reports', size: 'lg', html: `<div class="ov-reports">${insPastReportsHtml(reports, open)}</div>` });
    const past = m.body.querySelector('.ins-past');
    if (!past) return;
    past.open = true;
    bindPastReports(m.body);
    const target = m.body.querySelector('.ins-report.is-open');
    if (target) requestAnimationFrame(() => target.scrollIntoView({ block: 'start' }));
  }

  // Competitors has the same "…" and past reports.
  window.bindMoreMenu = bindMoreMenu;
  window.pastReportsWindow = reportsWindow;

  /* ---- Shared pieces ---- */
  // Small app logos in a row, each named for screen readers and on hover.
  const logosHtml = (names) => {
    const ids = [...new Map(names.map((n) => [platformId(n), n]))];
    return ids.length ? `<span class="ov-logos">${ids.slice(0, 5).map(([id, n]) => `<span title="${esc(n)}">${brandIcon(id, 18, { label: esc(n) })}</span>`).join('')}${ids.length > 5 ? `<small>+${ids.length - 5}</small>` : ''}</span>` : '';
  };
  // A next step's control. A link to a view of this page only switches it.
  function control(a, cls) {
    if (!a) return '';
    if (a.run) return `<button type="button" class="${cls}" data-run="${esc(a.run)}">${esc(a.label)}</button>`;
    return `<a class="${cls}" href="${esc(a.href)}">${esc(a.label)}</a>`;
  }
  // The dark card of Home: the one thing to do first.
  function firstHtml(c) {
    if (!c) return '';
    return `<section class="hm-first" aria-labelledby="ov-first-t">
      <div><small>Do this first</small><h2 id="ov-first-t">${esc(c.title)}</h2><p>${esc(c.why)}</p></div>
      <div class="ov-first-acts">${control(c.action, 'hm-first-go')}<button type="button" class="link-btn ov-ask" data-ask="${esc(c.title)}">${licon('sparkles', 14)} Ask AI what else</button></div>
    </section>`;
  }
  const stepRow = (x) => `<li><div><b>${esc(x.title)}</b><small>${esc(x.why)}</small></div>${control(x.action, 'secondary-btn')}</li>`;
  function bindControls(el, ctx) {
    // Rules pick the cards; the AI only suggests on top, from the same counted numbers.
    el.querySelectorAll('[data-ask]').forEach((b) => b.addEventListener('click', () => window.ASK_AI && ASK_AI.ask(`The rules say to do this first: "${b.dataset.ask}". Looking at my numbers, is that right, and what else would you do this week?`)));
    el.querySelectorAll('a[href^="#/insights?tab="]').forEach((a) => a.addEventListener('click', (e) => {
      const view = VIEW_OF[new URLSearchParams(a.getAttribute('href').split('?')[1]).get('tab')];
      if (view) { e.preventDefault(); ctx.show(view); }
    }));
    el.querySelectorAll('[data-run="tag"]').forEach((b) => b.addEventListener('click', async () => {
      b.disabled = true;
      try { await postDashboard('/dash/topics/tag', { clientName: state.activeClient }); ctx.again(); } catch (err) { showToast(err.message, 'error'); b.disabled = false; }
    }));
    el.querySelectorAll('[data-sheets]').forEach((b) => b.addEventListener('click', ctx.sheets));
  }
  // 23 Dec 2026 (the owner's choice, "show more data"): the charts are open
  // on the page, no longer behind More charts, and each view has a row of
  // counted numbers. Every number is still the server's.
  const chartsHtml = (inner) => `<div class="ov-charts-in">${inner}</div>`;
  const numCard = (label, value, sub, logos = '') => `<div class="ov-num${has(value) ? '' : ' is-none'}"><span>${label}</span><b>${has(value) ? value : '–'}</b><small>${sub}</small>${logos}</div>`;
  const join = (...bits) => bits.filter(Boolean).join(' · ');
  // A thin bar under a row (From seen to sold, topics).
  const barHtml = (value, max, i) => `<span class="ov-bar" aria-hidden="true"><i style="width:${value ? Math.max(1, (value / max) * 100) : 0}%;--i:${i}"></i></span>`;

  /* ---- Summary: how are we doing? ---- */
  // A change is shown only when both sides rest on enough posts.
  const enoughPosts = (v) => v.posts.withViews >= MIN_POSTS && v.posts.measuredBefore >= MIN_POSTS;

  function summary(el, ctx) {
    const { numbers: v, steps } = ctx.d;
    const p = v.posts;
    const enough = enoughPosts(v);
    const before = (pair, fmt = NUM) => (v.compare && has(pair.before) ? `${fmt(pair.before)} before` : '');
    const from = !p.out.now ? 'No posts went out' : p.withViews === p.out.now ? `From ${count(p.out.now, 'post')}` : `From ${NUM(p.withViews)} of ${count(p.out.now, 'post')}`;
    const money = v.sheets.filter((x) => x.money);
    const readable = money.filter((x) => !x.error);
    const add = (k) => { const l = readable.map((x) => x[k]).filter(has); return l.length ? l.reduce((a, b) => a + b, 0) : null; };
    const sale = { now: add('now'), before: add('before') };
    const RMS = (n) => `RM${Number(n).toLocaleString('en-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    const rate = has(v.engagementRate.now) ? `${PCT1(v.engagementRate.now)} of views` : '';
    const card = numCard;
    const fol = v.followers;
    const ck = ctx.d.customers.kpis;

    const rows = v.funnel.steps.filter((x) => !x.money);
    const max = Math.max(1, ...rows.map((x) => x.value || 0));
    const c = v.funnel.customers || {};
    const known = ['bought', 'repeat', 'talking', 'lost'].filter((k) => c[k]);

    el.innerHTML = `
      ${steps.first ? firstHtml(steps.first) : `<section class="hm-clear">${licon('check', 20)}<b>Nothing to fix</b>${steps.rest ? `<span>${esc(steps.rest.why)}</span>` : ''}</section>`}
      <div class="ov-nums">
        ${card('Views', has(p.views.now) ? NUM(p.views.now) : null, join(from, enough && before(p.views)), logosHtml(v.byPlatform.map((x) => x.name)))}
        ${card('Likes and comments', has(v.engagement.now) ? NUM(v.engagement.now) : null, join(rate, enough && before(v.engagement)) || 'No numbers yet')}
        ${card('Customer messages', NUM(v.asked.now), before(v.asked), logosHtml(ctx.d.customers.byChannel.filter((x) => x.now).map((x) => x.name)))}
        ${card(readable.length === 1 ? esc(readable[0].label.replace(/\s*\(RM\)\s*$/i, '')) : 'Sales', has(sale.now) ? RMS(sale.now) : null,
    !money.length ? '<button type="button" class="link-btn" data-sheets>Add your sales sheet</button>'
      : !readable.length ? '<button type="button" class="link-btn" data-sheets>The sheet can’t be read</button>'
        : has(sale.now) ? before(sale, RMS) : 'No sales in these days')}
        ${card('Posts out', NUM(p.out.now), join(before(p.out), p.out.now ? `${NUM(p.withViews)} with views` : ''))}
        ${card('Followers', fol ? NUM(fol.now) : null, fol ? (fol.change ? `${fol.change >= 0 ? '+' : ''}${NUM(fol.change)} since ${esc(shortX(fol.since))}` : 'Facebook and Instagram') : 'Not read yet')}
        ${card('Views a post', has(v.viewsPerPost.now) ? NUM(v.viewsPerPost.now) : null, has(v.viewsPerPost.now) ? join(`Over ${count(p.withViews, 'post')}`, enough && before(v.viewsPerPost)) : 'No numbers yet')}
        ${card('Typical reply', has(ck.replyHours) ? HOURS(ck.replyHours) : null, ck.replied ? `${count(ck.replied, 'message')} replied` : 'No replies in these days')}
      </div>
      <div class="ov-two${steps.also.length ? '' : ' is-one'}">
        <section class="ov-card"><h3>From seen to sold</h3>
          <ul class="ov-rows">${rows.map((x, i) => `<li><div class="ov-row"><span>${esc(x.key === 'bought' && has(sale.now) ? 'Bought (people in Customers)' : x.label)}</span><b${has(x.value) ? '' : ' class="is-none"'}>${has(x.value) ? NUM(x.value) : x.key === 'bought' ? 'Not marked yet' : 'No numbers yet'}</b>${barHtml(x.value, max, i)}</div></li>`).join('')}</ul>
          ${known.length ? `<p class="ov-foot"><a href="#/customers">Customers</a> ${known.map((k) => `${NUM(c[k])} ${esc(LEAD_STAGES[k].toLowerCase())}`).join(' · ')}</p>` : ''}
        </section>
        ${steps.also.length ? `<section class="ov-card"><h3>Also worth doing</h3><ul class="ov-also">${steps.also.map(stepRow).join('')}</ul></section>` : ''}
      </div>
      ${chartsHtml('')}`;
    bindControls(el, ctx);
    summaryCharts(el.querySelector('.ov-charts-in'), ctx);
  }

  async function summaryCharts(box, ctx) {
    const { numbers: v } = ctx.d;
    const cal = await fetchJson(`/calendar?client=${encodeURIComponent(state.activeClient || '')}`).catch(() => ({ posts: [] }));
    if (!document.body.contains(box)) return;
    const planned = new Map((cal.posts || []).map((x) => [x.id, x]));
    const dayOf = (x) => (x.at ? toLocalInput(x.at).slice(0, 10) : x.week || '');
    // The posts of these days only: the ones that went out, then the ones
    // planned in these days that have not.
    const inDays = [
      ...v.table.map((x) => ({ ...(planned.get(x.id) || {}), id: x.id, platform: x.platform, topic: x.topic, at: x.day, done: true, noCard: !planned.has(x.id) })),
      ...(cal.posts || []).filter((x) => postStatusOf(x)[0] !== 'out' && dayOf(x) >= v.range.since && dayOf(x) <= v.range.until),
    ];
    const hasViews = has(v.posts.views.now);
    const sheets = v.sheets.filter((x) => !x.error && (has(x.now) || has(x.before)));
    box.innerHTML = `
      ${hasViews ? '<div class="ic-card" data-chart="views"></div>' : ''}
      ${sheets.map((x) => `<div class="ic-card" data-chart="s-${esc(x.id)}"></div>`).join('')}
      ${appChartHtml(v.byPlatform, inDays, '')}
      ${foundListHtml(v.funnel)}
      ${!hasViews && !sheets.length && !inDays.length ? '<p class="ic-note">Nothing to chart in these days yet.</p>' : ''}
      ${v.sheets.filter((x) => x.error).map((x) => `<p class="ic-error">${esc(x.label)}: ${esc(x.error)}</p>`).join('')}`;
    if (hasViews) drawInsightChart(box.querySelector('[data-chart="views"]'), { kind: 'line', title: 'Views per day', columns: v.viewsPerDay.columns, rows: v.viewsPerDay.rows }, { sub: 'On the day each post went out', showChange: enoughPosts(v), tipLabel: compareTip({ ...v, perDay: v.viewsPerDay }) });
    sheets.forEach((x) => drawInsightChart(box.querySelector(`[data-chart="s-${CSS.escape(x.id)}"]`), { kind: 'bar', title: `${x.label} per day`, columns: x.perDay.columns, rows: x.perDay.rows }, { tipLabel: compareTip({ ...v, perDay: x.perDay }) }));
    // An app's row opens its posts in the Posts view.
    box.querySelectorAll('[data-filter="platform"]').forEach((b) => b.addEventListener('click', () => { insFilter('numbers').platform = b.dataset.value; ctx.show('posts'); }));
    bindAppChart(box, v.byPlatform, inDays);
  }

  /* ---- Posts: which posts worked? ---- */
  async function posts(el, ctx) {
    const f = insFilter('numbers');
    let v = ctx.d.numbers;
    if (f.platform) {
      const asked = f.platform;
      try { v = await getDash(`/dash/numbers?${insParams()}&platform=${encodeURIComponent(asked)}`); } catch (err) { el.innerHTML = loadErrorHtml(err); return; }
      if (!ctx.alive() || state.insView !== 'posts' || f.platform !== asked) return;
    }
    const c = ctx.d.campaigns;
    const mine = new Map(c.posts.map((x) => [x.id, x]));
    // Best first; posts with no views after them, newest first.
    const list = v.table.slice().sort((a, b) => (has(b.views) - has(a.views)) || (b.views || 0) - (a.views || 0) || b.day.localeCompare(a.day));
    const missing = list.filter((x) => !x.source).length;
    const shown = state.ovAllPosts ? list : list.slice(0, SHOWN);

    const row = (x) => {
      const post = mine.get(x.id);
      const r = post && post.results;
      const typed = r && r.source === 'owner';
      const own = typed ? r : {};
      const val = (k) => { const n = k === 'views' && has(own.sent) ? own.sent : own[k]; return has(n) ? esc(n) : ''; };
      const sub = [`${x.platform || 'Post'}${x.format === 'Words only' ? '' : ` ${x.format.toLowerCase()}`}, ${shortX(x.day)}`, has(x.likes) ? count(x.likes, 'like') : '', has(x.comments) ? count(x.comments, 'comment') : ''].filter(Boolean).join(' · ');
      const views = has(x.sent) ? `<span class="ov-views"><b>${NUM(x.sent)}</b><small>sent to</small></span>`
        : has(x.views) ? `<span class="ov-views"><b>${NUM(x.views)}</b><small>views</small></span>`
        : (x.source || !post) && !/whatsapp|email/i.test(x.platform) ? '<span class="ov-views"><small>No views yet</small></span>' : '';
      // Numbers read from the app are never typed over.
      const edit = !post || (r && !typed) ? '' : r
        ? `<button type="button" class="dt-icon" data-edit aria-expanded="false" aria-label="Change the numbers" title="Change the numbers">${licon('pencil', 15)}</button>`
        : '<button type="button" class="ov-need" data-edit aria-expanded="false">Add the numbers</button>';
      const title = esc(x.topic || 'Untitled post');
      return `<li data-id="${esc(x.id)}">
        <div class="ov-post">
          <span class="post-apps">${postApps(x.platform).slice(0, 2).map((a) => brandIcon(a, 28)).join('')}</span>
          <div class="ov-post-m">${post ? `<a href="#/posts?open=${encodeURIComponent(x.id)}" class="ov-post-t" data-no-i18n>${title}</a>` : `<span class="ov-post-t" data-no-i18n>${title}</span>`}<small>${esc(sub)}</small></div>
          <div class="ov-post-r">${views}${edit}</div>
        </div>
        ${edit ? `<div class="post-results-form" hidden>
          <div class="post-results-fields">${resultFieldsHtml(x.platform, val)}</div>
          <label class="pr-link-label">Link to the post (optional)<input type="url" class="pr-link" placeholder="https://" value="${esc(own.link || '')}"></label>
          <div class="studio-row"><button type="button" class="run-btn" data-save>Save</button>${r ? '<button type="button" class="link-btn" data-clear-nums>Take the numbers off</button>' : ''}</div>
        </div>` : ''}
      </li>`;
    };

    // What the fixed rules say about posts (tests, videos, best app, best post).
    const found = f.platform ? [] : [...(c.next || []), ...(v.next || [])].filter((x) => /^(test|video|platform|views-not-sales|top)(-|$)/.test(x.key));
    const enough = v.posts.withViews >= MIN_POSTS;
    const ranked = (title, rows, apps = false) => (rows.filter((x) => has(x.avgViews)).length > 1
      ? barListHtml({ title, valueHead: 'Views a post', rows: rows.map((x) => ({ key: x.name, label: x.name, app: apps ? platformId(x.name) : '', value: x.avgViews, sub: `${x.measured} of ${x.posts} with views` })) }) : '');
    const groups = [
      f.platform ? '' : ranked('By app', v.byPlatform, true),
      ranked('By kind', v.byFormat),
      v.byWeekday.filter((x) => x.posts).length > 1 ? '<div class="ic-card" data-chart="weekday"></div>' : '',
    ].filter(Boolean);
    const best = !enough
      ? `<p class="ov-card ov-wait">Best day, kind and app show here once ${MIN_POSTS} posts have numbers. ${v.posts.withViews ? `You have ${NUM(v.posts.withViews)}.` : 'None do yet.'}</p>`
      : groups.length ? `<div class="ov-groups">${groups.join('')}</div>`
        : found.length ? '' : '<p class="ov-card ov-wait">Nothing to compare yet: these posts went out on one app, one day and as one kind.</p>';

    const pp = v.posts;
    const kpis = list.length ? `<div class="ov-nums">
      ${numCard('Posts out', NUM(pp.out.now), v.compare && has(pp.out.before) ? `${NUM(pp.out.before)} before` : count(pp.out.now, 'post'))}
      ${numCard('With numbers', `${NUM(pp.measured)} of ${NUM(pp.out.now)}`, missing ? `${NUM(missing)} still to add` : 'All have numbers')}
      ${numCard('Views a post', has(v.viewsPerPost.now) ? NUM(v.viewsPerPost.now) : null, has(v.viewsPerPost.now) ? `Over ${count(pp.withViews, 'post')}` : 'No numbers yet')}
      ${numCard('Likes and comments', has(v.engagement.now) ? NUM(v.engagement.now) : null, has(v.engagementRate.now) ? `${PCT1(v.engagementRate.now)} of views` : 'No numbers yet')}
    </div>` : '';
    // How many went out where and as what: plain counts, so they show
    // before 3 posts have numbers.
    const counted = (title, rows, apps = false) => (rows.filter((x) => x.posts).length
      ? barListHtml({ title, valueHead: 'Posts', rows: rows.filter((x) => x.posts).map((x) => ({ key: x.name, label: x.name, app: apps ? platformId(x.name) : '', value: x.posts, sub: x.measured ? `${x.measured} with views` : 'No views yet' })) }) : '');
    const outWhere = list.length ? [f.platform ? '' : counted('Posts by app', v.byPlatform, true), counted('Posts by kind', v.byFormat)].filter(Boolean) : [];

    el.innerHTML = `
      ${insChipsHtml(f)}
      ${kpis}
      <section class="ov-card">
        <div class="ov-card-h"><h3>${list.length ? `${count(list.length, 'post')} went out` : 'No posts went out in these days'}</h3>
          <span>${missing ? `${NUM(missing)} without numbers` : list.length > 1 ? 'Best first' : ''}</span></div>
        ${list.length ? `<ul class="ov-posts">${shown.map(row).join('')}</ul>` : '<a class="secondary-btn" href="#/posts?plan=1">Plan my week</a>'}
        ${list.length ? `<div class="ov-foot ov-foot-row">
          ${list.length > shown.length ? `<button type="button" class="link-btn" data-all>Show all ${NUM(list.length)}</button>` : ''}
          <button type="button" class="link-btn" data-table-open>See as a table</button>
          ${v.lastRead ? `<span>Facebook and Instagram last read ${esc(new Date(v.lastRead).toLocaleString('en-MY', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }))}</span>` : ''}</div>` : ''}
      </section>
      ${outWhere.length ? chartsHtml(outWhere.join('')) : ''}
      ${list.length ? `<section class="ov-best"><h2 class="hm-h">What works best</h2>
        ${found.length ? `<ul class="ov-card ov-also">${found.map(stepRow).join('')}</ul>` : ''}
        ${best}</section>` : ''}`;

    const chart = el.querySelector('[data-chart="weekday"]');
    if (chart) drawInsightChart(chart, { kind: 'bar', title: 'By day', columns: ['Day', 'Views a post'], rows: v.byWeekday.map((x) => [x.name, has(x.avgViews) ? String(x.avgViews) : '']) }, { sub: 'Views a post', showTotal: false, tipLabel: (i) => `${v.byWeekday[i].name} · ${count(v.byWeekday[i].posts, 'post')}` });
    bindControls(el, ctx);
    bindInsFilters(el, 'numbers', () => posts(el, ctx));
    const more = el.querySelector('[data-all]');
    if (more) more.addEventListener('click', () => { state.ovAllPosts = true; posts(el, ctx); });
    const table = el.querySelector('[data-table-open]');
    if (table) table.addEventListener('click', () => {
      const spec = { id: 'posts', title: 'Every post', cols: POST_COLS, rows: v.table, sort: 'day' };
      const m = openModal({ title: 'Posts as a table', size: 'xl', html: insTableHtml(spec) });
      bindInsTable(m.body, 'posts', spec);
    });
    el.querySelectorAll('.ov-posts > li').forEach((li) => bindNumbers(li, ctx));
  }

  // Type a post's numbers on its own row.
  function bindNumbers(li, ctx) {
    const btn = li.querySelector('[data-edit]');
    if (!btn) return;
    const form = li.querySelector('.post-results-form');
    btn.addEventListener('click', () => {
      form.hidden = !form.hidden;
      btn.setAttribute('aria-expanded', !form.hidden);
      if (!form.hidden) form.querySelector('input').focus();
    });
    const save = async (results, b) => {
      b.disabled = true;
      try {
        await postDashboard(`/plan/tasks/${encodeURIComponent(li.dataset.id)}/results`, { clientName: state.activeClient, results });
        showToast(results ? 'Saved.' : 'Numbers taken off.', 'success');
        ctx.again();
      } catch (err) { b.disabled = false; showToast(err.message, 'error'); }
    };
    const ok = li.querySelector('[data-save]');
    ok.addEventListener('click', () => save(readResultFields(li), ok));
    const clear = li.querySelector('[data-clear-nums]');
    if (clear) clear.addEventListener('click', () => save(null, clear));
  }

  /* ---- Customer topics: what do customers ask? ---- */
  const topicsSetupHtml = () => `
    <section class="ov-card">
      <h3>Sort messages by topic</h3>
      <p class="ins-report-meta">Pick 5 to 7 things your customers ask about, such as Price or Delivery. Each message then gets one topic, and you can change it.</p>
      <div class="studio-row"><button type="button" class="run-btn" data-topics-draft>Suggest topics</button><button type="button" class="secondary-btn" data-topics-own>Type my own</button></div>
      <div class="ins-topics-edit" hidden></div>
    </section>`;

  function topics(el, ctx) {
    const v = ctx.d.customers;
    const k = v.kpis;
    const n = k.messages.now;
    const todo = (v.next || []).filter((x) => x.kind !== 'wait');
    // Sorting has its own row in the list, and a topic to answer its own link.
    const first = todo.find((x) => x.key === 'waiting');
    const answer = new Map(todo.filter((x) => x.topic).map((x) => [x.topic, x.action]));
    const list = v.byTopic.filter((t) => t.now);
    const left = v.topics.length ? v.untaggedNow : 0;
    const max = Math.max(1, left, ...list.map((t) => t.now));
    const open = state.ovTopic;
    const row = (key, label, t, i, extra = '') => `<li>
        <div class="ov-topic">
          <button type="button" class="ov-row" data-topic="${esc(key)}" aria-expanded="${open === key}">
            <span>${licon('chevron-right', 15)}<em>${esc(label)}</em></span><b>${NUM(t.now)}${v.compare && has(t.before) ? `<small>${NUM(t.before)} before</small>` : ''}</b>${barHtml(t.now, max, i)}
          </button>${extra}
        </div>
        <div class="ov-msgs"${open === key ? '' : ' hidden'}></div>
      </li>`;
    const facts = v.compare && has(k.messages.before) ? `${NUM(k.messages.before)} before` : '';
    const kpis = `<div class="ov-nums">
      ${numCard('Customer messages', NUM(n), v.compare && has(k.messages.before) ? `${NUM(k.messages.before)} before` : 'In these days', logosHtml(v.byChannel.filter((x) => x.now).map((x) => x.name)))}
      ${numCard('Waiting for a reply', NUM(k.waiting), k.waiting ? '<a href="#/inbox">Open Messages</a>' : 'None waiting')}
      ${numCard('Replied', NUM(k.replied), 'With a reply sent')}
      ${numCard('Typical reply', has(k.replyHours) ? HOURS(k.replyHours) : null, has(k.replyHours) ? 'In opening hours' : 'No replies in these days')}
    </div>`;
    el.innerHTML = `
      ${v.topics.length ? '' : topicsSetupHtml()}
      ${firstHtml(first)}
      ${kpis}
      ${!n ? '<section class="ov-card"><h3>No customer messages in these days</h3><a class="secondary-btn" href="#/inbox">Open Messages</a></section>' : `
      <section class="ov-card">
        <div class="ov-card-h"><h3>${v.topics.length ? `What ${count(n, 'message was', 'messages were')} about` : count(n, 'customer message')}</h3><span>${esc(facts)}</span></div>
        <ul class="ov-rows">
          ${list.map((t, i) => row(t.name, t.name, t, i, answer.has(t.name) ? `<a class="link-btn" href="${esc(answer.get(t.name).href)}">Answer in a post</a>` : '')).join('')}
          ${left ? row('', 'Not sorted yet', { now: left }, list.length, v.tagging ? '<span class="ov-busy">Sorting…</span>' : '<button type="button" class="link-btn" data-run="tag">Sort them now</button>') : ''}
          ${v.topics.length ? '' : row('*', 'Read the messages', { now: n }, 0)}
        </ul>
      </section>
      ${chartsHtml(`<div class="ic-card" data-chart="day"></div>${barListHtml({ title: 'By app', valueHead: 'Messages', rows: v.byChannel.filter((c) => c.now || c.before).map((c) => ({ key: c.name, label: c.name, app: platformId(c.name), value: c.now, before: v.compare ? (c.before ?? 0) : null })) })}`)}`}`;
    bindControls(el, ctx);
    if (!v.topics.length) bindTopicEditor(el, v.topics, ctx.again);
    const day = el.querySelector('[data-chart="day"]');
    if (day) drawInsightChart(day, { kind: 'bar', title: 'Messages per day', columns: v.perDay.columns, rows: v.perDay.rows }, { tipLabel: compareTip(v) });
    el.querySelectorAll('[data-topic]').forEach((b) => {
      const box = b.closest('li').querySelector('.ov-msgs');
      if (!box.hidden) messages(box, b.dataset.topic, v, ctx);
      b.addEventListener('click', () => {
        const on = box.hidden;
        el.querySelectorAll('.ov-msgs').forEach((x) => { x.hidden = true; });
        el.querySelectorAll('[data-topic]').forEach((x) => x.setAttribute('aria-expanded', 'false'));
        state.ovTopic = on ? b.dataset.topic : null;
        if (!on) return;
        box.hidden = false;
        b.setAttribute('aria-expanded', 'true');
        messages(box, b.dataset.topic, v, ctx);
      });
    });
    // While messages are being sorted, look again every 8 seconds.
    if (v.tagging) setTimeout(() => { if (ctx.alive() && state.insView === 'topics' && ctx.d.customers === v) ctx.again(); }, 8000);
  }

  // The messages behind a row (the newest 40); each one's topic can be changed.
  async function messages(box, topic, v, ctx) {
    let list = topic === '*' ? v.latest : v.latest.filter((m) => !m.topic);
    if (topic && topic !== '*') {
      box.innerHTML = '<p class="ic-note">Loading...</p>';
      try { list = (await getDash(`/dash/customers?${insParams()}&topic=${encodeURIComponent(topic)}`)).latest; } catch (err) { box.innerHTML = `<p class="ic-error">${esc(err.message)}</p>`; return; }
    }
    const opt = (sel) => v.topics.map((t) => `<option${t === sel ? ' selected' : ''}>${esc(t)}</option>`).join('');
    box.innerHTML = `<ul class="ins-msg-list">${list.map((m) => `
      <li>
        <div class="ins-msg-meta ov-msg-meta">${brandIcon(platformId(m.channel), 18)}<span>${esc(shortX(m.day))} · ${esc(m.channel)}${m.from ? ` · ${esc(m.from)}` : ''}${m.source === 'records' ? ' · recorded enquiry' : ''}</span></div>
        <div class="ins-msg-text" data-no-i18n>${esc(m.text)}</div>
        ${v.topics.length ? `<label class="ins-msg-topic">Topic <select data-tag="${esc(m.key)}">${m.topic ? '' : '<option value="" selected>Not sorted yet</option>'}${opt(m.topic)}</select></label>` : ''}
      </li>`).join('')}</ul>`;
    box.querySelectorAll('[data-tag]').forEach((sel) => sel.addEventListener('change', async () => {
      if (!sel.value) return;
      try { await postDashboard('/dash/tag', { clientName: state.activeClient, key: sel.dataset.tag, topic: sel.value }); showToast('Topic saved.', 'success'); ctx.again(); } catch (err) { showToast(err.message, 'error'); }
    }));
  }

  window.renderInsOverview = renderInsOverview;
  window.insViewOf = (tab) => VIEW_OF[tab] || '';
})();
