/* ---------- Home = This week (12 Dec 2026; calmer since 15 Dec 2026) ----------
 * One thing to do first, the rest in up to four boxes, the week as seven
 * days, then this week's posts with their next step in words. What needs the
 * owner is picked and counted by needs.js (buildHome) by fixed rules.
 *
 * Built after the Component Library: the number cards count up like its
 * Stats Counter, the days follow its Calendar View (coloured badges, Add on
 * an empty day) and the post rows its App Shell list. Only New post is a
 * black button here; everything else is a quiet line.
 */
(function () {
  const esc = (s) => escapeHtml(String(s == null ? '' : s));
  const pad = (n) => String(n).padStart(2, '0');
  const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

  async function renderHome(view) {
    view.innerHTML = '<div class="empty-state">Loading dashboard...</div>';
    const [, bizType] = await Promise.all([
      // The heading uses the business's own name, not its folder name.
      state.clients ? null : loadClients().catch(() => []),
      loadBusinessType(),
    ]);
    view.innerHTML = `
      <div class="home-head">
        <div><h1 class="home-title">${esc(clientLabel(state.activeClient))}</h1></div>
        <div class="posts-acts">
          <button type="button" class="run-btn home-create" data-new-post>${licon('plus', 18)} New post</button>
        </div>
      </div>
      <div id="home-body" class="hm" aria-busy="true"></div>`;
    // ?start=<card>&what=<text>: opened from Insights' What to do next. The
    // picker opens with its first answer filled in; the owner edits and sends.
    const params = new URLSearchParams(location.hash.split('?')[1] || '');
    if (params.get('start')) {
      const ok = postStartsFor(bizType.type).some((s) => s.id === params.get('start') && !s.link);
      history.replaceState(null, '', '#/');
      openNewPost({ start: ok ? params.get('start') : (bizType.type === 'company' ? 'company-news' : 'news'), what: params.get('what') || '' });
    }
    await paintHome(document.getElementById('home-body'));
  }

  // Everything under the title. Drawn again after a check, an approval or a
  // live change (app.js, startLive); only the first time moves.
  async function paintHome(el) {
    if (!el) return;
    const client = state.activeClient;
    const q = `client=${encodeURIComponent(client)}`;
    const [needs, plan, weekly] = await Promise.all([
      fetchJson(`/needs?${q}`).catch(() => null),
      fetchJson(`/plan?${q}`).catch(() => null),
      fetchJson(`/weekly?${q}`).catch(() => null),
    ]);
    const home = needs && needs.home;
    const [cal, idea] = await Promise.all([
      plan ? fetchJson(`/calendar?${q}&from=${encodeURIComponent(plan.week)}&days=7`).catch(() => null) : null,
      home && !home.first ? fetchJson(`/ideas?${q}`).then((d) => (d.ideas || []).find((i) => i.status === 'new')).catch(() => null) : null,
    ]);
    if (client !== state.activeClient || !document.body.contains(el)) return;
    if (!home && !plan) {
      el.removeAttribute('aria-busy');
      el.innerHTML = '<div class="empty-state">Could not load this page. Refresh to try again.</div>';
      return;
    }
    const tasks = (plan && plan.plan && plan.plan.tasks) || [];
    const isOutNow = (t) => postRung(t) === 'done';
    const enter = el.hasAttribute('aria-busy') && !still();
    el.removeAttribute('aria-busy');
    el.classList.toggle('is-in', enter);
    el.innerHTML = `
      ${tilesHtml(home, plan, tasks, tasks.filter(isOutNow).length)}
      ${home ? needsHtml(home, idea, tasks.length) : ''}
      ${plan ? weekHtml(plan, cal, tasks, tasks.filter((t) => !isOutNow(t))) : ''}
      ${resultsHtml(tasks)}
      ${weeklyHtml(weekly)}`;
    if (enter) el.querySelectorAll('[data-count]').forEach(countUp);
    wire(el, cal);
  }

  /* ---- The week at a glance: three numbers, all counted by the server ---- */
  function tilesHtml(home, plan, tasks, out) {
    const tile = (href, n, label, of = '') => {
      const inner = `<b><span data-count="${n}">${n}</span>${of}</b> <span>${label}</span>`;
      return href ? `<a class="hm-tile" href="${href}">${inner}</a>` : `<div class="hm-tile">${inner}</div>`;
    };
    return `<div class="hm-tiles">
      ${home ? tile('', home.total, home.total === 1 ? 'needs you' : 'need you') : ''}
      ${plan ? tile('#/posts', out, plan.upcoming ? 'posts out next week' : 'posts out this week', tasks.length ? ` <i>/ ${tasks.length}</i>` : '') : ''}
      ${home ? tile('#/inbox', home.waiting, home.waiting === 1 ? 'customer message waiting' : 'customer messages waiting') : ''}
    </div>`;
  }
  // Stats Counter: up to the number, easing out.
  function countUp(el) {
    const to = Number(el.dataset.count);
    if (!to) return;
    const from = performance.now();
    const step = (now) => {
      const p = Math.max(0, Math.min(1, (now - from) / 600));
      el.textContent = Math.round(to * (1 - (1 - p) ** 3));
      if (p < 1 && el.isConnected) requestAnimationFrame(step); else el.textContent = to;
    };
    requestAnimationFrame(step);
  }

  /* ---- Do this first, then the boxes ---- */
  // The control that does an item: approve over this page, else its page.
  function control(n, cls, inner) {
    const title = `title="${esc(n.title)}"`;
    if (n.go.approve) return `<button type="button" class="${cls}" ${title} data-approve="${esc(n.go.approve)}">${inner}</button>`;
    if (n.go.type === 'open') return `<a class="${cls}" ${title} href="${esc(n.go.url)}" target="_blank" rel="noopener noreferrer">${inner}</a>`;
    return `<a class="${cls}" ${title} href="${esc(n.go.href)}">${inner}</a>`;
  }

  function needsHtml(home, idea, planned) {
    const n = home.first;
    if (!n) {
      const idle = planned ? '' : '<a class="hm-link" href="#/posts?plan=1">Plan my week</a>';
      return `<section class="hm-clear" aria-label="Needs you">
        ${licon('check', 20)}<b>All clear</b>
        ${idea ? `<span><span>An idea to try:</span> <em data-no-i18n>${esc(idea.title)}</em></span><a class="hm-link" href="#/ideas">See ideas</a>` : idle}
      </section>`;
    }
    return `
      <section class="hm-first" aria-labelledby="hm-first-t">
        ${n.thumb ? `<img src="${esc(`${n.thumb}?${mediaQ()}`)}" alt="">` : ''}
        <div>
          <small>Do this first</small>
          <h2 id="hm-first-t">${esc(n.title)}</h2>
          ${n.detail ? `<p>${esc(n.detail)}</p>` : ''}
        </div>
        ${control(n, 'hm-first-go', esc(n.go.label))}
      </section>
      ${home.groups.length ? `<section><h2 class="hm-h">Also needs you</h2><div class="hm-boxes">${home.groups.map(boxHtml).join('')}</div></section>` : ''}`;
  }

  function boxHtml(g) {
    const chev = licon('chevron-right', 16);
    const line = (n) => `<li>${control(n, 'hm-line', `<span>${esc(n.title)}</span>${chev}`)}</li>`;
    const shown = g.items.slice(0, g.items.length > 3 ? 2 : 3);
    const left = g.items.length - shown.length;
    const all = { posts: '#/activity', setup: '#/settings' }[g.id] || '#/inbox';
    const lines = shown.map(line).join('') + (left ? `<li><a class="hm-line" href="${all}"><span>And ${left} more</span>${chev}</a></li>` : '');
    return `<section class="hm-box"><h3><span>${esc(g.title)}</span> <b>${g.count}</b></h3><ul>${lines}</ul></section>`;
  }

  /* ---- The week: seven days, then the posts still to finish ---- */
  function weekHtml(data, cal, tasks, open) {
    const C = window.CALENDAR;
    const today = iso(new Date());
    const mine = new Set(tasks.map((t) => t.id));
    const byDay = {};
    ((cal && cal.posts) || []).filter((p) => p.at).sort((a, b) => (a.at < b.at ? -1 : 1))
      .forEach((p) => { const k = iso(new Date(p.at)); (byDay[k] = byDay[k] || []).push(p); });
    const days = cal ? Array.from({ length: 7 }, (_, i) => { const d = new Date(`${data.week}T00:00`); d.setDate(d.getDate() + i); return d; }) : [];
    const chip = (p) => {
      const st = C.STATUS[C.statusOf(p)];
      const inner = `<span class="cal-ev-dot"></span><span class="cal-ev-apps">${C.appsOf(p.platform).slice(0, 1).map((a) => brandIcon(a, 14)).join('')}</span><span class="cal-ev-t">${esc(p.topic)}</span>`;
      const at = `class="cal-ev ${st.cls}" title="${esc(`${p.topic} · ${st.label}`)}" aria-label="${esc(`${p.topic}, ${st.label}`)}"`;
      // A post not on the Posts page (out more than 7 days ago) opens its card over Home.
      return mine.has(p.id) ? `<a ${at} href="#/posts?open=${encodeURIComponent(p.id)}">${inner}</a>` : `<button type="button" ${at} data-day-post="${esc(p.id)}">${inner}</button>`;
    };
    const dayHtml = (d) => {
      const key = iso(d);
      const list = byDay[key] || [];
      const name = d.toLocaleDateString('en-MY', { weekday: 'long', day: 'numeric', month: 'long' });
      const can = key >= today;
      const tap = list.length ? `data-day-all="${key}"` : `data-day-add="${key}"`;
      return `<li class="hm-day${key === today ? ' is-today' : ''}${key < today ? ' is-past' : ''}"${key === today ? ' aria-current="date"' : ''}>
        <span class="hm-day-n"><span>${d.toLocaleDateString('en-MY', { weekday: 'short' })}</span> <b>${d.getDate()}</b></span>
        ${list.slice(0, 2).map(chip).join('')}
        ${list.length > 2 ? `<button type="button" class="hm-more" data-day-all="${key}">+${list.length - 2} more</button>` : ''}
        ${!list.length && can ? `<button type="button" class="hm-add" data-day-add="${key}" aria-label="Add a post on ${esc(name)}">${licon('plus', 14)}<span>Add</span></button>` : ''}
        ${list.length || can ? `<button type="button" class="hm-tap" ${tap} aria-label="${esc(name)}: ${list.length ? plural(list.length, 'post', 'posts') : 'add a post'}"></button>` : ''}
      </li>`;
    };
    // One that did not go out first, then by day; no day yet last.
    const dayOf = (t) => t.post.when.scheduledAt || t.postAt || '9';
    open.sort((a, b) => ((b.stage === 'failed') - (a.stage === 'failed')) || dayOf(a).localeCompare(dayOf(b)));
    const row = (t) => {
      const [words, tone] = postStatus(t);
      const at = t.post.when.scheduledAt || t.postAt;
      // Its day has passed and it is not out: said plainly (22 Dec 2026).
      const late = tone !== 'set' && tone !== 'good' && t.postAt && Date.parse(t.postAt) < new Date().setHours(0, 0, 0, 0);
      const day = at && tone !== 'set' ? `${new Date(at).toLocaleDateString('en-MY', { weekday: 'short', day: 'numeric', month: 'short' })}${late ? ' · late' : ''}` : '';
      const lead = { todo: '<small>Next</small> ', set: '<small>Goes out</small> ' }[tone] || '';
      return rowHtml(t, [t.platform, day].filter(Boolean).join(' · '), `<span class="hm-step is-${tone}">${lead}<span>${esc(words)}</span></span>`);
    };
    const none = `<p class="hm-none"><span>${tasks.length ? 'Every post this week is out.' : 'No posts planned yet.'}</span>${tasks.length ? '' : ' <a class="hm-link" href="#/posts?plan=1">Plan my week</a>'}</p>`;
    return `
      <section class="home-week">
        <div class="hm-h-row"><h2 class="hm-h">${data.upcoming ? 'Next week' : 'This week'}</h2>${tasks.length ? '<a class="hm-link" href="#/posts">All posts</a>' : ''}</div>
        ${days.length ? `<ol class="hm-days">${days.map(dayHtml).join('')}</ol>` : ''}
        ${open.length ? `<ul class="week-tasks">${open.map(row).join('')}</ul>` : none}
      </section>`;
  }
  const rowHtml = (t, small, right, href) => `
    <li class="post-card">
      <a class="post-row hm-row" href="${href || `#/posts?open=${encodeURIComponent(t.id)}`}">
        <span class="post-apps">${postApps(t.platform).slice(0, 2).map((a) => brandIcon(a, 26)).join('')}</span>
        <span class="post-name"><b>${esc(t.topic)}</b>${small ? `<small>${esc(small)}</small>` : ''}</span>
        ${right}
        ${licon('chevron-right', 18, 'post-chev')}
      </a>
    </li>`;

  /* ---- Out, and a person has to type the numbers ---- */
  // Posts whose numbers come by themselves ask for nothing, so they are not
  // here. The numbers are typed on Insights → Overview → Posts (22 Dec 2026:
  // a post has no Results step).
  function resultsHtml(tasks) {
    const list = tasks.filter((t) => postRung(t) === 'done' && !(t.post.results && (t.post.results.auto || t.post.results.results)));
    if (!list.length) return '';
    return `<section><h2 class="hm-h">How did it do?</h2><ul class="week-tasks">${list.map((t) => rowHtml(t, t.platform, '<span class="hm-step is-link">Add the numbers</span>', '#/insights?tab=posts')).join('')}</ul></section>`;
  }

  /* ---- Last week in one look (weekly.js; 21 Dec 2026) ----
   * Monday to Sunday before this week beside the week before, counted by the
   * server. A number no record gave says "no numbers yet", never 0. */
  function weeklyHtml(w) {
    if (!w || w.error || w.empty || !Array.isArray(w.rows)) return '';
    const fmt = (r, v) => (v === null || v === undefined ? '' : r.money ? Number(v).toLocaleString('en-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : Number(v).toLocaleString('en-MY'));
    const cells = w.rows.map((r) => `<li class="hm-wk-cell">
        <span class="hm-wk-label">${esc(r.label)}</span>
        ${r.now === null ? '<span class="hm-wk-none">no numbers yet</span>' : `<b class="hm-wk-num">${esc(fmt(r, r.now))}</b>`}
        ${r.before === null ? '' : `<span class="hm-wk-before">${esc(fmt(r, r.before))} the week before</span>`}
      </li>`).join('');
    const best = w.best ? `<p class="hm-wk-best">Most seen: <b>${esc(w.best.topic || 'a post')}</b>${w.best.platform ? ` on ${esc(w.best.platform)}` : ''}, ${esc(Number(w.best.views).toLocaleString('en-MY'))} views</p>` : '';
    return `<section class="hm-wk" aria-labelledby="hm-wk-t">
      <h2 class="hm-h" id="hm-wk-t">Last week <span class="hm-wk-dates">${esc(w.label)}</span></h2>
      <ul class="hm-wk-grid">${cells}</ul>
      ${best}
    </section>`;
  }

  function wire(el, cal) {
    const again = () => paintHome(el);
    const C = window.CALENDAR;
    const posts = (cal && cal.posts) || [];
    // A post on the week opens its whole card over Home (openPostOver in app.js).
    const details = (id) => openPostOver(id, state.activeClient, again);
    const on = (sel, fn) => el.querySelectorAll(sel).forEach((b) => b.addEventListener('click', () => fn(b.dataset)));
    on('[data-approve]', (d) => openApproval(d.approve, again));
    on('[data-day-add]', (d) => openNewPost({ postOn: d.dayAdd }));
    on('[data-day-post]', (d) => details(d.dayPost));
    on('[data-day-all]', (d) => {
      const list = posts.filter((p) => p.at && iso(new Date(p.at)) === d.dayAll);
      if (list.length === 1) { details(list[0].id); return; }
      const m = openModal({
        title: new Date(`${d.dayAll}T00:00`).toLocaleDateString('en-MY', { weekday: 'long', day: 'numeric', month: 'long' }),
        size: 'sm',
        html: `<div class="cal-evs cal-day-list">${list.map((p) => C.badgeHtml(p)).join('')}</div>`,
      });
      m.body.querySelectorAll('[data-post]').forEach((x) => x.addEventListener('click', () => { m.close(); details(x.dataset.post); }));
    });
  }

  window.renderHome = renderHome;
  window.paintHome = paintHome;
}());
