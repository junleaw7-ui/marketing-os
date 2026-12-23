/* Insights → Competitors (16 Dec 2026, the owner's choice from the proposal):
 * the page is for seeing their ads and copying ideas, so it opens on one wall
 * of pictures: the ads the owner saved and the competitors' own Instagram
 * posts (read once a day by the server), newest first. What's new holds what
 * the checks found, one line each. A name narrows both. One ad
 * and Make our version are in ad-library-view.js. A pasted link is the one way
 * to add here (23 Dec 2026, the owner's choice; Add an ad and Paste an ad here
 * are gone): a video or shop page is read, a competitor's page is checked; the checks, the search for
 * competitors and one competitor's own panel stay in scout-view.js.
 *
 * Built after the Component Library: Data Catalogue (the same items as
 * picture cards), Tabs with a sliding pill (the switch, as on Overview) and
 * Activity Feed (What's new). */
(function () {
  const esc = (s) => escapeHtml(String(s == null ? '' : s));
  const VIEWS = [['ads', 'Ads and posts'], ['new', "What's new"]];
  const PAGE = 24; // 6 rows of 4
  const COLORS = ['#2f6bd8', '#7a4bd1', '#b8417b', '#23805a', '#a3551f', '#33707f', '#9a3f3f', '#55651c'];
  const initials = (n) => n.replace(/\([^)]*\)/g, '').split(/[\s&]+/).filter(Boolean).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
  const firstLine = (s) => String(s || '').split(/\n|(?<=[.!?。！？])\s/)[0].slice(0, 110);

  async function renderInsCompetitors(body, { reports = [], open = '' } = {}) {
    const client = state.activeClient;
    const load = async () => {
      const [v, s, lib, ig] = await Promise.all([
        getDash(`/dash/competitors?${mediaQ()}&period=last_30&compare=previous`), getDash(`/scout/competitors?${mediaQ()}`),
        getDash(`/ad-library?${mediaQ()}`), getDash(`/competitor-posts?${mediaQ()}`),
      ]);
      return { v, s, ads: lib.ads, hooks: lib.hooks, ig, list: v.competitors };
    };
    let d;
    try { [d] = await Promise.all([load(), scLoadPreviews(), FIT_CHECK.load()]); } catch (err) { body.innerHTML = loadErrorHtml(err); return; }
    if (client !== state.activeClient || !body.isConnected) return;
    const alive = () => client === state.activeClient && body.isConnected;
    if (state.cpClient !== client) { state.cpClient = client; state.cpWho = ''; state.cpView = 'ads'; }
    if (new URLSearchParams(location.hash.split('?')[1] || '').get('view') === 'new') state.cpView = 'new';
    if (state.cpWho && !d.list.some((c) => c.id === state.cpWho)) state.cpWho = '';
    let shown = PAGE;

    body.innerHTML = `
      <div class="cp-who" role="group" aria-label="Whose"></div>
      <div class="cp-one" hidden></div>
      <div class="ov-top cp-top">
        <div class="ov-seg" role="tablist" aria-label="Competitors">
          <i class="ov-pill" aria-hidden="true"></i>
          ${VIEWS.map(([k, l]) => `<button type="button" role="tab" id="cp-t-${k}" data-view="${k}" aria-controls="cp-pane">${l}<em></em></button>`).join('')}
        </div>
        <div class="cp-acts">
          <form class="cp-link" novalidate><input type="url" name="url" placeholder="Paste a link" aria-label="Paste a link" autocomplete="off"><button type="submit" class="run-btn">Read it</button></form>
          <div class="dt-menu ov-more">
            <button type="button" class="dt-icon" aria-expanded="false" aria-label="More" title="More">${licon('ellipsis', 18)}</button>
            <div class="dt-pop" hidden></div>
          </div>
        </div>
      </div>
      <p class="cp-say" role="alert" hidden></p>
      <div id="cp-pane" role="tabpanel"></div>`;
    const $ = (sel) => body.querySelector(sel);
    const tabs = [...body.querySelectorAll('[role="tab"]')];

    /* ---- what is shown ---- */
    const color = (id) => COLORS[Math.max(0, d.list.findIndex((c) => c.id === id)) % COLORS.length];
    const mine = (id) => !state.cpWho || id === state.cpWho;
    const items = () => {
      const seen = new Set(d.ads.map((a) => a.link).filter(Boolean));
      return [
        ...d.ads.filter((a) => mine(a.competitorId)).map((a) => ({ type: 'ad', at: a.state === 'needs-file' ? 0 : a.createdAt, a })),
        ...d.ig.posts.filter((p) => mine(p.competitorId) && !seen.has(p.url)).map((p) => ({ type: 'post', at: new Date(p.at || p.day).getTime(), p })),
      ].sort((x, y) => y.at - x.at);
    };
    const points = () => d.list.filter((c) => mine(c.id) && d.s.checks[c.id]).flatMap((c) => (d.s.checks[c.id].seen || []).map((x) => ({ ...x, c, checked: d.s.checks[c.id].at })))
      .sort((x, y) => Number(y.isNew) - Number(x.isNew) || String(y.date || y.checked).localeCompare(String(x.date || x.checked)));
    const running = () => d.list.filter((c) => (d.s.jobs[c.id] || {}).running);

    function tileHtml(it, i) {
      const { a, p } = it;
      const pic = a
        ? (a.fileUrl ? `<video src="${esc(a.fileUrl)}?${mediaQ()}#t=0.5" preload="metadata" muted playsinline tabindex="-1"></video>`
          : a.shots.length ? `<img src="${esc(a.shots[0])}&${mediaQ()}" alt="" loading="lazy">`
            : scPicHtml(a.link, { cls: 'cp-linkpic' }) || `<span class="cp-nopic">${licon('link', 24)}</span>`)
        : p.picture ? `<img src="${esc(p.picture)}?${mediaQ()}" alt="" loading="lazy">` : `<span class="cp-nopic">${brandIcon('instagram', 28)}</span>`;
      const b = a && a.breakdown;
      const title = a
        ? (a.working ? `<b class="cp-reading" role="status">${scLoader(18)} Reading the ad…</b>` : `<b>${esc((b && b.hook) || firstLine(a.words) || (b && b.opening) || (a.state === 'needs-file' ? 'Add a screenshot' : a.watchError ? 'Could not be read' : 'Saved ad'))}</b>`)
        : `<b>${esc(firstLine(p.caption) || 'No caption')}</b>`;
      const who = a ? a.brand : p.competitorName;
      const day = a ? toLocalInput(a.createdAt).slice(0, 10) : p.day;
      const video = a ? a.fileUrl : p.type === 'video';
      return `<button type="button" class="cp-tile" data-i="${i}" style="--i:${Math.min(i, 12)}">
        <span class="cp-pic">${pic}<span class="cp-tag">${a && a.source !== 'instagram' ? 'Ad' : 'Instagram'}</span>${a && a.verdict === 'winner' ? `<span class="cp-star" title="Winner">${licon('star', 15)}</span>` : ''}${video ? `<span class="cp-play">${licon('play', 15)}</span>` : ''}</span>
        <span class="cp-text">${title}<small>${esc([who, shortX(day)].filter(Boolean).join(' · '))}</small></span>
      </button>`;
    }

    function drawAds(pane) {
      const all = items();
      pane.innerHTML = `
        ${all.length ? `<div class="cp-wall">${all.slice(0, shown).map(tileHtml).join('')}</div>` : '<div class="sc-empty"><h3>No ads or posts yet</h3></div>'}
        ${all.length > shown ? '<button type="button" class="secondary-btn cp-more">Show more</button>' : ''}`;
      const more = pane.querySelector('.cp-more');
      if (more) more.addEventListener('click', () => { const n = shown; shown += 24; drawAds(pane); const t = pane.querySelector(`[data-i="${n}"]`); if (t) t.focus(); });
      pane.querySelectorAll('.cp-tile').forEach((t) => t.addEventListener('click', () => {
        const it = all[Number(t.dataset.i)];
        if (it.a) openAd(t, it.a); else postDetail(t, it.p);
      }));
    }
    const openAd = (card, a) => adlDetail(card, a, { reload: again });

    function drawNew(pane) {
      const now = running();
      const list = d.list.filter((c) => mine(c.id));
      const times = list.map((c) => (d.s.checks[c.id] || {}).at).filter(Boolean).sort();
      const failed = list.map((c) => (d.s.jobs[c.id] || {}).error).find(Boolean);
      const rows = points();
      const job = now.length ? d.s.jobs[now[0].id] : null;
      pane.innerHTML = `
        ${d.list.length ? `<div class="cp-check">${job ? `${scLoader(22)}<span role="status"><b>${esc(job.step || 'Checking')}…</b> ${now.length > 1 ? `${now.length} left` : esc(now[0].name)}</span>` : `<span>${times.length ? `Checked ${esc(scAgo(times[0]))}` : 'Not checked yet'}</span><button type="button" class="link-btn" data-cp-check>${times.length ? 'Check again' : 'Check now'}</button>`}</div>` : ''}
        ${failed && !job ? `<p class="sc-err">${esc(failed)}</p>` : ''}
        ${rows.length ? `<ul class="cp-news">${rows.map((x, i) => `<li>
          <i style="--c:${color(x.c.id)}" aria-hidden="true">${esc(initials(x.c.name))}</i>
          <div><p>${esc(x.text)}${x.isNew ? ' <span class="sc-new">New</span>' : ''}</p>
            <small>${esc(adlName(x.c))} · <a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">${esc(x.where)} ${licon('external-link', 11)}</a>${x.date ? ` · ${esc(shortX(x.date))}` : ''}</small>
            ${FIT_CHECK.html('point', `${x.c.id}:${x.text.slice(0, 120)}`)}</div>
          <button type="button" class="link-btn" data-make="${i}">Make a post from this</button></li>`).join('')}</ul>`
    : `<div class="sc-empty"><h3>${d.list.length ? 'Nothing found yet' : 'No competitors yet'}</h3>${d.list.length ? '' : '<button type="button" class="run-btn" data-cp-follow>Add a competitor</button>'}</div>`}`;
      const check = pane.querySelector('[data-cp-check]');
      if (check) check.addEventListener('click', () => { check.disabled = true; checkAll(list); });
      const follow = pane.querySelector('[data-cp-follow]');
      if (follow) follow.addEventListener('click', addCompetitor);
      // A point is judged on its own words, with the competitor's name taken out.
      FIT_CHECK.wire(pane, { text: (kind, id) => { const x = rows.find((r) => `${r.c.id}:${r.text.slice(0, 120)}` === id); return x ? x.text.split(x.c.name).join('a competitor').split(adlName(x.c)).join('a competitor') : ''; } });
      pane.querySelectorAll('[data-make]').forEach((b) => b.addEventListener('click', () => {
        const x = rows[Number(b.dataset.make)];
        adlMakePost({ from: 'competitor', ref: `${x.c.id}:${x.text.slice(0, 60)}`, title: x.text.split(x.c.name).join('a competitor').split(adlName(x.c)).join('a competitor'), angle: 'Seen at a competitor. Make it our own, never with their name.', link: x.url });
      }));
    }

    function drawWho() {
      const chip = (id, name) => `<button type="button" data-who="${esc(id)}" aria-pressed="${state.cpWho === id}">${id ? `<i style="--c:${color(id)}" aria-hidden="true">${esc(initials(name))}</i>` : ''}${esc(name)}</button>`;
      const row = $('.cp-who');
      const at = row.scrollLeft;
      row.innerHTML = `${chip('', 'All')}${d.list.map((c) => chip(c.id, adlName(c))).join('')}<button type="button" class="cp-follow">${licon('plus', 15)} Add a competitor</button>`;
      row.scrollLeft = at;
      row.querySelectorAll('[data-who]').forEach((b) => b.addEventListener('click', () => {
        state.cpWho = b.dataset.who; shown = PAGE; draw();
        row.querySelector(`[data-who="${CSS.escape(state.cpWho)}"]`).focus();
      }));
      row.querySelector('.cp-follow').addEventListener('click', addCompetitor);
      // One name picked: their pages, and where to change them.
      const c = d.list.find((x) => x.id === state.cpWho);
      const one = $('.cp-one');
      one.hidden = !c;
      if (!c) { one.innerHTML = ''; return; }
      const ig = (d.s.checks[c.id] || {}).ig;
      const read = d.ig.read[c.id];
      const note = !c.instagram ? 'Add their Instagram name to see their posts here.' : read && read.error ? read.error : !d.ig.ready && !read ? 'Instagram posts need a connected Facebook Page.' : !read ? 'Their Instagram posts are being read.' : '';
      one.innerHTML = `<div class="sc-chips">${scPagesChips(c)}${ig && ig.followers !== null ? `<span class="sc-chip">${scCompact(ig.followers)} followers</span>` : ''}</div><button type="button" class="link-btn" data-cp-open>${licon('pencil', 14)} Their pages and notes</button>${note ? `<p class="sc-note">${esc(note)}</p>` : ''}`;
      one.querySelector('[data-cp-open]').addEventListener('click', () => scDetail(null, c, d.s.checks[c.id], d.v, { onChange: again }));
    }

    const place = () => {
      const on = tabs.find((t) => t.dataset.view === state.cpView);
      const pill = $('.ov-pill');
      pill.style.width = `${on.offsetWidth}px`;
      pill.style.transform = `translateX(${on.offsetLeft}px)`;
    };
    const draw = () => {
      const fresh = points().filter((x) => x.isNew).length;
      tabs.forEach((t) => {
        const on = t.dataset.view === state.cpView;
        t.setAttribute('aria-selected', on);
        t.tabIndex = on ? 0 : -1;
        if (t.dataset.view === 'new') t.querySelector('em').textContent = fresh || '';
      });
      drawWho();
      const pane = $('#cp-pane');
      pane.setAttribute('aria-labelledby', `cp-t-${state.cpView}`);
      (state.cpView === 'new' ? drawNew : drawAds)(pane);
      place();
    };

    /* ---- reading it again: after a change, on coming back to the tab (an
       ad saved from Chrome), and every 3 seconds while something is read ---- */
    const signOf = () => JSON.stringify([d.ads.map((a) => [a.id, a.working, a.verdict, a.watchedAt, a.state]), d.ig, d.s.jobs, d.list, Object.values(d.s.checks).map((c) => c.at)]);
    let sign = signOf();
    let timer = 0;
    const again = async () => {
      let next;
      try { next = await load(); } catch (err) { return; }
      if (!alive()) return;
      d = next;
      if (ADL.fresh) ADL.fresh(d.ads);
      if (signOf() !== sign) { sign = signOf(); draw(); }
      wait();
    };
    const wait = () => {
      clearTimeout(timer);
      if (d.ads.some((a) => a.working) || running().length || (reading > Date.now())) timer = setTimeout(() => { if (alive()) again(); }, 3000);
    };
    let reading = 0; // a newly added competitor's posts are read in the background
    const back = () => {
      if (!alive()) { document.removeEventListener('visibilitychange', back); return; }
      if (document.visibilityState === 'visible') again();
    };
    document.addEventListener('visibilitychange', back);

    /* ---- actions ---- */
    const followed = () => { reading = Date.now() + 40000; again(); };
    const addCompetitor = () => scAddDialog({ onDone: followed, suggest: () => scSuggestDialog({ onDone: followed }) });
    // A pasted link. A competitor's own page: follow it (or the one already
    // followed) and check it now. Anything else: read the ad or page itself.
    const linkForm = $('.cp-link');
    const say = (t) => { const p = $('.cp-say'); p.textContent = t || ''; p.hidden = !t; };
    async function readLink() {
      const input = linkForm.elements.url;
      const btn = linkForm.querySelector('button');
      const raw = input.value.trim();
      say('');
      if (!raw) { input.focus(); return; }
      const url = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
      const page = adlPageOf(url);
      if (page) {
        const checkNow = (c) => { input.value = ''; state.cpWho = c.id; show('new'); followed(); checkAll([c]); };
        const have = d.list.find((c) => adlSamePage(c, page));
        if (have) checkNow(have); else scAddDialog({ preset: page, onDone: checkNow });
        return;
      }
      btn.disabled = true;
      btn.textContent = 'Reading…';
      try {
        await postDashboard('/ad-library/add', { clientName: client, competitorId: state.cpWho, link: url });
        if (!alive()) return;
        input.value = '';
        show('ads');
        again();
      } catch (err) { say(err.message); }
      btn.disabled = false;
      btn.textContent = 'Read it';
    }
    linkForm.addEventListener('submit', (e) => { e.preventDefault(); readLink(); });
    async function checkAll(list) {
      for (const c of list) {
        // eslint-disable-next-line no-await-in-loop
        try { await postDashboard(`/scout/competitors/${encodeURIComponent(c.id)}/check`, { clientName: client }); } catch (err) { showToast(err.message, 'error'); }
      }
      again();
    }
    function postDetail(card, p) {
      const m = scExpand(card, {
        title: p.competitorName,
        html: `<div class="adl-detail"><div class="adl-player">${scPlayerHtml(p.url, { image: p.picture ? `${p.picture}?${mediaQ()}` : '' })}</div>
          <div class="adl-info"><p class="adl-words">${esc(p.caption || 'No caption')}</p>
          <p class="cp-nums">${licon('heart', 15)} ${p.likes === null ? '–' : NUM(p.likes)} ${licon('message-circle', 15)} ${p.comments === null ? '–' : NUM(p.comments)} <small>${esc(shortX(p.day))}</small></p>
          ${p.picture ? '<button type="button" class="run-btn" data-why>See why it works</button>' : ''}</div></div>`,
      });
      const why = m.body.querySelector('[data-why]');
      if (why) why.addEventListener('click', async () => {
        why.disabled = true;
        try {
          const { ad } = await postDashboard(`/competitor-posts/${encodeURIComponent(p.key)}/save`, { clientName: client });
          m.close();
          await again();
          const a = d.ads.find((x) => x.id === ad.id);
          if (a && alive()) openAd(null, a);
        } catch (err) { why.disabled = false; showToast(err.message, 'error'); }
      });
    }
    const show = (view, focus) => {
      state.cpView = view;
      draw();
      if (focus) tabs.find((t) => t.dataset.view === view).focus();
    };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => show(t.dataset.view));
      t.addEventListener('keydown', (e) => {
        const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
        if (step) { e.preventDefault(); show(tabs[(i + step + tabs.length) % tabs.length].dataset.view, true); }
      });
    });
    if (window.ResizeObserver) new ResizeObserver(place).observe(tabs[0].parentElement);

    // A link pasted anywhere on the page, unless a box or a window has it.
    if (ADL.onPaste) document.removeEventListener('paste', ADL.onPaste);
    ADL.onPaste = (e) => {
      if (!alive()) { document.removeEventListener('paste', ADL.onPaste); return; }
      if (e.target.closest('input, textarea, [contenteditable]') || document.body.classList.contains('modal-open')) return;
      const link = adlLinkIn(e.clipboardData.getData('text'));
      if (link) { e.preventDefault(); linkForm.elements.url.value = link; readLink(); }
    };
    document.addEventListener('paste', ADL.onPaste);

    /* ---- "…" ---- */
    const nextWindow = () => {
      const m = openModal({ title: 'What to do next', size: 'lg', html: insNextHtml(d.v.next) });
      const run = (name, fn) => m.body.querySelectorAll(`[data-next-run="${name}"]`).forEach((b) => b.addEventListener('click', () => { m.close(); fn(); }));
      run('check', () => { show('new'); checkAll(d.list); });
      run('whats-new', () => show('new'));
      run('add-competitor', addCompetitor);
      m.body.querySelectorAll('a[href]').forEach((a) => a.addEventListener('click', () => m.close()));
    };
    const linesWindow = () => openModal({
      title: 'Opening lines',
      html: d.hooks.length ? `<ul class="cp-lines">${d.hooks.map((h) => `<li><p>“${esc(h.hook)}”</p><small>${esc(h.competitor)}</small></li>`).join('')}</ul>` : '<p>Lines from the ads you save collect here.</p>',
    });
    const noteWindow = () => { const m = openModal({ title: 'Write a note', html: insNoteHtml('competitors') }); bindInsNote(m.body, 'competitors'); };
    bindMoreMenu(body.querySelector('.ov-more'), [
      ['wand-sparkles', 'Find competitors for me', () => scSuggestDialog({ onDone: followed })],
      ['lightbulb', 'What to do next', nextWindow],
      ['message-square-quote', 'Opening lines', linesWindow],
      ['pencil', 'Write a note', noteWindow],
      ...(reports.length ? [['file-text', 'Past reports', () => pastReportsWindow(reports)]] : []),
    ]);

    draw();
    wait();
    if (open && reports.some((r) => r.filename === open)) pastReportsWindow(reports, open);
    // A search for competitors that finished while the owner was elsewhere.
    const rivals = RUNS.get(rivalsKey(client));
    if (rivals && rivals.state !== 'running' && !rivals.seen) scSuggestDialog({ onDone: followed });
  }
  window.renderInsCompetitors = renderInsCompetitors;
}());
