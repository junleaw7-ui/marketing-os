/* ---------- Advertise ----------
 * A post that is already out is shown to more people, on any app, out of one
 * monthly pot the owner sets (13 Dec 2026). Every state and number here comes
 * from the server: connectors/meta-ads/boosts.js (Facebook, Instagram),
 * app-ads.js (TikTok, YouTube, and Shopee, Lazada, Xiaohongshu where the
 * person puts the money in) and ad-budget.js (the pot and each app's cap).
 *
 * - openAdvertise({ links, draft, app }): the window. It opens on the app the
 *   post is on; with links it opens on that post.
 * - mountAds(view): "Your ads" on Insights → Ad results, every app together.
 * - renderAdsCard(box): the pot, each app's cap, most for one ad and Test or
 *   Real, in Settings (the owner changes them, a worker sees them).
 *
 * Built after the Component Library: Stepper – Horizontal (the line fills,
 * the tick scales in, the step being done stands out), Animated Number (each
 * digit rolls to its new value), Tag Select (chips that fill when picked),
 * Spotlight Card (a glow under the pointer) and the sliding highlight of its
 * Pagination and tabs (the app picker).
 */
(function () {
  const esc = (s) => escapeHtml(String(s == null ? '' : s));
  const money = (v) => `RM ${Number(v || 0).toLocaleString('en-MY', { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;
  const day = (at) => new Date(at).toLocaleDateString('en-MY', { weekday: 'short', day: 'numeric', month: 'short' });
  const short = (s, n) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);
  const firstLine = (s) => String(s || '').split('\n').find((l) => l.trim()) || '';
  const testTag = '<span class="bo-test">Test · no money is spent</span>';
  const get = (p) => fetchJson(`${p}${p.includes('?') ? '&' : '?'}client=${encodeURIComponent(state.activeClient || '')}`);
  const send = (p, body = {}, method = 'POST') => fetch(p, {
    method, headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'dashboard' }, body: JSON.stringify({ clientName: state.activeClient, ...body }),
  }).then(async (res) => {
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Something went wrong.');
    return data;
  });
  // Where each app's ad goes, in the order the picker shows them.
  const APP_ORDER = ['meta', 'tiktok', 'google', 'shopee', 'lazada', 'xhs'];
  const APP_ICON = { meta: 'facebook', tiktok: 'tiktok', google: 'youtube', shopee: 'shopee', lazada: 'lazada', xhs: 'xiaohongshu' };
  const APP_NAME = { meta: 'Facebook and Instagram', tiktok: 'TikTok', google: 'YouTube', shopee: 'Shopee', lazada: 'Lazada', xhs: 'Xiaohongshu' };
  const appIcon = (app, size = 18) => (app === 'xhs' ? `<span class="bo-xhs" style="--s:${size}px" aria-hidden="true">小</span>` : brandIcon(APP_ICON[app], size));
  // Which app a post is on, from its platform or its link.
  function appOf(text) {
    const s = String(text || '').toLowerCase();
    if (/tiktok/.test(s)) return 'tiktok';
    if (/youtube|youtu\.be/.test(s)) return 'google';
    if (/shopee/.test(s)) return 'shopee';
    if (/lazada/.test(s)) return 'lazada';
    if (/xiaohongshu|rednote|小红书|xhslink/.test(s)) return 'xhs';
    return 'meta';
  }

  /* ---- Animated Number ---- */
  // One column of 0-9 per digit; changing the number slides the columns.
  // Columns are kept from the right, so 50 → 100 rolls and a digit slides in.
  function rollNumber(el, text) {
    const chars = [...String(text)].reverse();
    el.setAttribute('aria-label', text);
    let row = el.querySelector('.roll');
    if (!row) { el.innerHTML = '<span class="roll" aria-hidden="true" data-no-i18n></span>'; row = el.firstChild; }
    const cells = [...row.children].reverse();
    chars.forEach((c, i) => {
      let cell = cells[i];
      const digit = /\d/.test(c);
      if (cell && cell.classList.contains('is-digit') !== digit) { const next = document.createElement('i'); cell.replaceWith(next); cell = next; cells[i] = next; }
      if (!cell) { cell = document.createElement('i'); row.prepend(cell); }
      if (!digit) { cell.className = ''; cell.textContent = c; return; }
      if (!cell.classList.contains('is-digit')) {
        cell.className = 'is-digit is-new';
        cell.innerHTML = `<span>${'0123456789'.split('').map((n) => `<b>${n}</b>`).join('')}</span>`;
        cell.offsetWidth; // start from 0 so it rolls in
        cell.classList.remove('is-new');
      }
      cell.style.setProperty('--d', c);
    });
    cells.slice(chars.length).forEach((cell) => cell.remove());
  }

  /* ---- Stepper – Horizontal ---- */
  const STEPS = {
    server: (app) => ['Approved', `${app === 'meta' ? 'Meta' : APP_NAME[app]} checks it`, 'Running', 'Finished'],
    guided: () => ['Approved', 'Money put in', 'Running', 'Ended'],
  };
  const AT = { making: 0, review: 1, running: 2, stopped: 2, unsure: 2, rejected: 1, finished: 4, failed: 0, opened: 1, cancelled: 1 };
  const WORD = { stopped: 'Stopped', rejected: 'Not allowed', unsure: 'Not sure', failed: 'Did not start', cancelled: 'Nothing put in' };
  function stepperHtml(ad) {
    const at = ad.way === 'guided' && ad.state === 'running' ? 2 : AT[ad.state] ?? 0;
    const bad = ad.state in WORD;
    const labels = STEPS[ad.way === 'guided' ? 'guided' : 'server'](ad.app || 'meta');
    return `<ol class="bo-steps${bad ? ` is-${ad.state}` : ''}">${labels.map((label, i) => {
      const done = i < at;
      const now = i === at;
      return `<li class="${done ? 'is-done' : now ? 'is-now' : ''}"${now ? ' aria-current="step"' : ''} style="--i:${i}"><i>${done ? licon('check', 14) : now && bad ? licon(ad.state === 'stopped' ? 'pause' : 'circle-alert', 13) : i + 1}</i><span>${now && bad ? WORD[ad.state] : label}</span></li>`;
    }).join('')}</ol>`;
  }

  /* ---- Your ads ---- */
  const kept = {}; // what was last shown, so a new date range doesn't blink
  let timer = 0;
  const thumb = (post) => (post && post.picture ? `<img class="bo-thumb" src="${esc(post.picture)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : `<span class="bo-thumb is-none">${licon('file-text', 20)}</span>`);
  function adCard(ad, i) {
    const app = ad.app || 'meta';
    const share = ad.total ? Math.min(100, (ad.spent / ad.total) * 100) : 0;
    const over = ['finished', 'failed', 'rejected', 'cancelled'].includes(ad.state);
    const guided = ad.way === 'guided';
    const title = app === 'meta' ? firstLine(ad.post.text) || 'Photo post' : firstLine(ad.post.text) || (ad.post.url ? ad.post.url.replace(/^https:\/\/(www\.)?/, '') : `${APP_NAME[app]} ad`);
    const facts = guided
      ? `<span><b>${money(ad.state === 'finished' ? ad.spent : ad.putIn ?? ad.total)}</b> <span>${ad.state === 'finished' ? 'spent' : ad.putIn == null ? 'held' : 'put in'}, of</span> ${money(ad.total)}</span>`
      : `<span><b>${money(ad.spent)}</b> <span>spent of</span> ${money(ad.total)}</span>${ad.mode === 'live' && ad.checkedAt ? `<span><b>${NUM(ad.reach)}</b> <span>${app === 'google' ? 'times shown' : 'people reached'}</span></span>` : ''}`;
    return `
      <li class="bo-card sp-card" data-ad="${esc(ad.id)}" data-kind="${app === 'meta' ? 'boost' : 'app'}" style="--i:${i}">
        ${thumb(ad.post)}
        <div class="bo-main">
          <div class="bo-top">${appIcon(app, 18)}<b data-no-i18n>${esc(short(title, 70))}</b>${ad.mode === 'test' ? testTag : ''}</div>
          ${ad.campaignName ? `<small class="bo-camp-of">${licon('tag', 13)} <span data-no-i18n>${esc(ad.campaignName)}</span></small>` : ''}
          ${stepperHtml(ad)}
          ${ad.note ? `<p class="bo-note${['stopped', 'finished', 'cancelled'].includes(ad.state) ? '' : ' is-bad'}">${esc(ad.note)}</p>` : ''}
          ${guided ? '' : `<div class="bo-spent" role="img" aria-label="${esc(`${money(ad.spent)} of ${money(ad.total)} spent`)}"><span style="width:${share.toFixed(1)}%"></span></div>`}
          <div class="bo-facts">${facts}${ad.state === 'failed' ? '' : `<span><span>${over ? 'Ended' : 'Ends'}</span> ${esc(day(ad.endAt))}</span>`}</div>
          ${ad.canPutIn ? `<form class="bo-type" data-type="put-in"><label><span>How much did you put in on ${esc(APP_NAME[app])}?</span><span class="bo-money"><span>RM</span><input type="text" inputmode="decimal" data-no-mic name="amount" required aria-label="How much you put in, in ringgit"></span></label><button type="submit" class="secondary-btn">Save</button></form>` : ''}
          ${ad.canEnd ? `<form class="bo-type" data-type="ended" hidden><label><span>What it really spent</span><span class="bo-money"><span>RM</span><input type="text" inputmode="decimal" data-no-mic name="spent" placeholder="${esc(ad.putIn)}" aria-label="What it really spent, in ringgit"></span></label><button type="submit" class="secondary-btn">Save</button></form>` : ''}
        </div>
        <div class="bo-acts">
          ${ad.canStop ? `<button type="button" class="secondary-btn" data-bo="stop">${licon('pause', 15)} <span>Stop</span></button>` : ''}
          ${ad.canContinue ? `<button type="button" class="secondary-btn" data-bo="resume">${licon('play', 15)} <span>Continue</span></button>` : ''}
          ${ad.canEnd ? `<button type="button" class="secondary-btn" data-bo="ended">${licon('flag', 15)} <span>It ended</span></button>` : ''}
          ${ad.openUrl && (ad.canPutIn || ad.canEnd) ? `<a class="link-btn" href="${esc(ad.openUrl)}" target="_blank" rel="noopener">Open ${esc(APP_NAME[app])}</a>` : ''}
          ${ad.manageUrl ? `<a class="link-btn" href="${esc(ad.manageUrl)}" target="_blank" rel="noopener">${app === 'meta' ? 'Open Ads Manager' : `Open ${esc(APP_NAME[app])} ads`}</a>` : ''}
        </div>
      </li>`;
  }

  /* ---- Campaigns: groups of ads with their own money (ad-campaigns.js) ---- */
  const dash = (v, f = NUM) => (v === null || v === undefined ? '–' : f(v));
  const shortDay = (d) => new Date(`${d}T00:00:00`).toLocaleDateString('en-MY', { day: 'numeric', month: 'short' });
  function campCard(c, i) {
    const used = c.total ? Math.min(100, ((c.total - c.left) / c.total) * 100) : 0;
    const spentShare = c.total ? Math.min(100, (c.spent / c.total) * 100) : 0;
    const on = c.state === 'on';
    const num = (label, v, f) => `<div><dt>${label}</dt><dd>${dash(v, f)}</dd></div>`;
    return `
      <li class="cp-card sp-card k-${esc(c.next.kind)}" data-camp="${esc(c.id)}" data-app="${esc(c.apps[0] || '')}" style="--i:${i}">
        <div class="cp-top"><b data-no-i18n>${esc(c.name)}</b><span class="cp-tag">${esc(c.next.label)}</span></div>
        <small class="cp-sub"><span>${esc(c.goalLabel)}</span> · <span>${esc(shortDay(c.start))} – ${esc(shortDay(c.end))}</span>${c.apps.length ? ` · ${c.apps.map((a) => appIcon(a, 14)).join('')}` : ''}</small>
        <div class="cp-money" role="img" aria-label="${esc(`${money(c.spent)} spent of ${money(c.total)}`)}"><span class="cp-held" style="width:${used.toFixed(1)}%"></span><span class="cp-spent" style="width:${spentShare.toFixed(1)}%"></span></div>
        <div class="bo-facts"><span><b>${money(c.spent)}</b> <span>spent of</span> ${money(c.total)}</span><span><b>${money(c.left)}</b> <span>left for new ads</span></span></div>
        <dl class="cp-nums">${num('Reached', c.reach)}${num('Clicks', c.clicks)}${num('Messages', c.messages)}${num(`Cost a ${c.resultLabel.replace(/s$/, '').replace('people reached', 'person reached')}`, c.costPerResult, money)}</dl>
        ${c.next.why ? `<p class="cp-why">${esc(c.next.why)}</p>` : ''}
        <div class="bo-acts">
          ${on ? `<button type="button" class="secondary-btn" data-cp="advertise">${licon('megaphone', 15)} <span>Add an ad</span></button>` : ''}
          ${isOwner() && c.state !== 'ended' ? `<button type="button" class="secondary-btn" data-cp="money">${licon('plus', 15)} <span>Add money</span></button>` : ''}
          ${on ? `<button type="button" class="link-btn" data-cp="stop">${licon('pause', 15)} <span>Stop the campaign</span></button>` : ''}
        </div>
        <form class="bo-type cp-add" hidden><label><span>Add to this campaign</span><span class="bo-money"><span>RM</span><input type="text" inputmode="decimal" data-no-mic name="amount" required aria-label="How much to add, in ringgit"></span></label><button type="submit" class="secondary-btn">Add</button></form>
      </li>`;
  }

  function paintAds(box, data, first) {
    const { ads, campaigns = [] } = data;
    const names = new Map(campaigns.flatMap((c) => c.ads.map((id) => [id, c.name])));
    ads.forEach((a) => { a.campaignName = names.get(a.id) || ''; });
    const fresh = first && !box.querySelector('[data-ad]'); // cards rise in once
    box.innerHTML = `
      <div class="bo-head"><h2 class="ic-title">Campaigns</h2><button type="button" class="run-btn" data-bo="new">${licon('megaphone', 16)} <span>Advertise a post</span></button></div>
      ${campaigns.length ? `<ul class="cp-list${fresh ? ' is-in' : ''}">${campaigns.slice(0, box.dataset.allc ? campaigns.length : 4).map(campCard).join('')}</ul>${campaigns.length > 4 && !box.dataset.allc ? `<button type="button" class="link-btn" data-bo="allc"><span>Show all</span> ${campaigns.length}</button>` : ''}` : '<div class="empty-state">No campaigns yet. Advertise a post to start one.</div>'}
      ${ads.length ? '<div class="bo-head"><h2 class="ic-title">Your ads</h2></div>' : ''}
      ${ads.length ? `<ul class="bo-list${fresh ? ' is-in' : ''}">${ads.slice(0, box.dataset.all ? ads.length : 3).map(adCard).join('')}</ul>${ads.length > 3 && !box.dataset.all ? `<button type="button" class="link-btn" data-bo="all"><span>Show all</span> ${ads.length}</button>` : ''}` : ''}`;
    hydrateIcons(box);
  }

  // Meta's ads and every other app's, newest first.
  async function allAds() {
    const [meta, apps] = await Promise.all([get('/boosts'), get('/app-ads').catch(() => ({ ads: [] }))]);
    const ads = [...meta.ads.map((a) => ({ ...a, app: 'meta', way: 'server' })), ...apps.ads].sort((a, b) => Date.parse(b.startAt) - Date.parse(a.startAt));
    let campaigns = [];
    try { ({ campaigns } = await get('/ad-campaigns')); } catch (err) { /* shown without campaigns */ }
    return { ads, status: meta.status, campaigns };
  }

  async function loadAds(box, first) {
    const client = state.activeClient;
    let data;
    try { data = await allAds(); } catch (err) { if (box.isConnected && !box.innerHTML) box.innerHTML = `<p class="bo-note is-bad">${esc(err.message)}</p>`; return; }
    if (!box.isConnected || client !== state.activeClient) return;
    const same = JSON.stringify(kept[client]) === JSON.stringify(data);
    kept[client] = data;
    // A half-typed amount must not be wiped by the next look.
    if ((!same || first) && !box.contains(document.activeElement)) paintAds(box, data, first);
    clearTimeout(timer);
    // Looks again while something can still change; the page is left → stops.
    if (data.ads.some((a) => ['making', 'review', 'running', 'unsure'].includes(a.state) && a.way !== 'guided')) timer = setTimeout(() => { if (box.isConnected) loadAds(box); }, 20000);
  }

  function mountAds(view) {
    const box = view.querySelector('#my-ads');
    if (!box) return;
    const had = kept[state.activeClient];
    if (had) paintAds(box, had, false);
    box.addEventListener('submit', async (e) => {
      const cf = e.target.closest('.cp-add');
      if (cf) {
        e.preventDefault();
        const btn = cf.querySelector('button');
        btn.disabled = true;
        try {
          await send(`/ad-campaigns/${encodeURIComponent(cf.closest('[data-camp]').dataset.camp)}/add-money`, { amount: cf.amount.value.trim() });
          showToast('Added.', 'success');
          document.activeElement.blur();
          loadAds(box, true);
        } catch (err) { btn.disabled = false; fieldError(cf.querySelector('input'), err.message); }
        return;
      }
      const f = e.target.closest('.bo-type');
      if (!f) return;
      e.preventDefault();
      const id = f.closest('[data-ad]').dataset.ad;
      const btn = f.querySelector('button');
      btn.disabled = true;
      try {
        if (f.dataset.type === 'put-in') await send(`/app-ads/${encodeURIComponent(id)}/put-in`, { amount: f.amount.value.trim() });
        else await send(`/app-ads/${encodeURIComponent(id)}/ended`, { spent: f.spent.value.trim() });
        showToast('Saved.', 'success');
        document.activeElement.blur();
        loadAds(box, true);
      } catch (err) { btn.disabled = false; fieldError(f.querySelector('input'), err.message); }
    });
    box.addEventListener('click', async (e) => {
      const cb = e.target.closest('[data-cp]');
      if (cb) {
        const card = cb.closest('[data-camp]');
        const what = cb.dataset.cp;
        if (what === 'advertise') { openAdvertise({ campaign: card.dataset.camp, app: card.dataset.app }); return; }
        if (what === 'money') { const f = card.querySelector('.cp-add'); f.hidden = !f.hidden; if (!f.hidden) f.querySelector('input').focus(); return; }
        if (what === 'stop') {
          const name = card.querySelector('.cp-top b').textContent;
          if (!(await confirmDelete({ title: `Stop "${name}"?`, confirmLabel: 'Stop', warnings: ['Every ad in it that Marketing OS runs stops now. No new ads go in it.'] }))) return;
          cb.disabled = true;
          try {
            const out = await send(`/ad-campaigns/${encodeURIComponent(card.dataset.camp)}/stop`, {});
            showToast(out.left && out.left.length ? `Stopped. Stop it yourself on ${out.left.map((a) => APP_NAME[a]).join(', ')} too.` : 'The campaign is stopped.', 'success');
          } catch (err) { showToast(err.message, 'error'); }
          loadAds(box, true);
        }
        return;
      }
      const btn = e.target.closest('[data-bo]');
      if (!btn) return;
      if (btn.dataset.bo === 'allc') { box.dataset.allc = '1'; paintAds(box, kept[state.activeClient]); return; }
      const what = btn.dataset.bo;
      if (what === 'new') { openAdvertise(); return; }
      if (what === 'all') { box.dataset.all = '1'; paintAds(box, kept[state.activeClient]); return; }
      const card = btn.closest('[data-ad]');
      if (what === 'ended') { const f = card.querySelector('[data-type="ended"]'); f.hidden = false; f.querySelector('input').focus(); return; }
      // Starting again can spend, so it asks once more. Stopping never waits.
      if (what === 'resume' && !btn.dataset.sure) {
        btn.dataset.sure = '1';
        btn.querySelector('span').textContent = 'Yes, continue';
        btn.classList.add('is-sure');
        return;
      }
      btn.disabled = true;
      const base = card.dataset.kind === 'app' ? '/app-ads' : '/boosts';
      try {
        await send(`${base}/${encodeURIComponent(card.dataset.ad)}/${what}`, { confirm: true });
        showToast(what === 'stop' ? 'The ad is stopped.' : 'The ad is on again.', 'success');
      } catch (err) { showToast(err.message, 'error'); }
      loadAds(box, true);
    });
    loadAds(box, !had);
  }

  // The list on the page behind the window, if it is open there.
  function refreshAds() {
    const box = document.getElementById('my-ads');
    if (box) loadAds(box, true);
  }

  /* ---- Advertise: app, post, set, check ---- */
  const TOTALS = [20, 50, 100, 200];
  const DAYS = [3, 5, 7, 14];
  // A post card's links hold the post's id (Facebook) or its address.
  const isPost = (x, links) => links.some((l) => l === x.url || String(l).replace(/\/$/, '').endsWith(`/${x.id}`) || (x.url && String(l).split('?')[0].replace(/\/$/, '') === x.url.split('?')[0].replace(/\/$/, '')));
  const chip = (group, value, label, on) => `<button type="button" class="au-chip${on ? ' on' : ''}" data-g="${group}" data-v="${esc(value)}" aria-pressed="${on}"><span class="au-tick">${licon('check', 13)}</span><span>${label}</span></button>`;

  async function openAdvertise({ links = [], draft = '', app: wanted = '', text = '', campaign: inCampaignId = '' } = {}) {
    let actionId = '';
    let asked = false; // left waiting for the owner: closing must not reject it
    const discard = async () => {
      if (!actionId || asked) return;
      const id = actionId;
      actionId = '';
      try { await send(`/actions/${encodeURIComponent(id)}/decide`, { decision: 'reject', confirm: true }); } catch (err) { /* already gone */ }
      refreshMenuCounts();
    };
    const m = openModal({ title: 'Advertise a post', size: 'lg', onClose: discard, html: `<div class="bo-wait">${licon('megaphone', 26)}<span>Getting ready…</span></div>` });
    m.wrap.classList.add('bo-modal');
    let pot;
    let metaData;
    let metaList;
    let camps = [];
    try {
      const [b, c] = await Promise.all([get('/ad-budget'), get('/ad-campaigns').catch(() => ({ campaigns: [] }))]);
      pot = b.budget;
      camps = (c.campaigns || []).filter((x) => x.state === 'on');
    } catch (err) { m.body.innerHTML = `<p class="bo-note is-bad">${esc(err.message)}</p>`; return; }
    if (!m.wrap.isConnected) return;
    let app = wanted || appOf(links.join(' '));
    if (!pot.apps[app] || !pot.apps[app].on) app = APP_ORDER.find((a) => pot.apps[a].on) || 'meta';
    const owner = isOwner();
    // The campaign the ad goes in: one that is on, or a new one ('').
    const inDays = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
    const form = { campaign: camps.some((x) => x.id === inCampaignId) ? inCampaignId : camps.length ? camps[0].id : '', camp: { name: short(firstLine(text), 40), goal: 'see', total: '', end: '' }, total: '', days: 5, where: 'malaysia', place: '', km: 10, link: '', spark: '', landing: '', headline: short(firstLine(text), 40), description: short(firstLine(text), 90), logo: localStorage.getItem('mos-ad-logo') || '' };

    // The app picker: a pill that slides to the picked app.
    function appBar() {
      return `<div class="bo-apps" role="tablist" aria-label="Where the ad goes">${APP_ORDER.map((a) => {
        const s = pot.apps[a];
        return `<button type="button" role="tab" class="bo-app${a === app ? ' on' : ''}" data-app="${a}" aria-selected="${a === app}"${s.on ? '' : ` disabled title="${esc(`Off: the owner sets money for ${APP_NAME[a]} in Settings → Ads`)}"`}>${appIcon(a, 16)}<span>${esc(a === 'meta' ? 'Facebook · Instagram' : APP_NAME[a])}</span>${s.on ? '' : '<small>Off</small>'}</button>`;
      }).join('')}<span class="bo-app-pill" aria-hidden="true"></span></div>`;
    }
    function slidePill() {
      const bar = m.body.querySelector('.bo-apps');
      if (!bar) return;
      const on = bar.querySelector('.bo-app.on');
      const pill = bar.querySelector('.bo-app-pill');
      if (!on) { pill.style.opacity = 0; return; }
      pill.style.cssText = `opacity:1;width:${on.offsetWidth}px;transform:translateX(${on.offsetLeft}px)`;
    }
    function frame(inner, title) {
      m.setTitle(title || 'Advertise a post');
      m.body.innerHTML = `${appBar()}<div class="bo-stage">${inner}</div>`;
      hydrateIcons(m.body);
      requestAnimationFrame(slidePill);
      m.body.querySelector('.bo-apps').addEventListener('click', (e) => {
        const b = e.target.closest('.bo-app');
        if (!b || b.disabled || b.dataset.app === app) return;
        discard();
        app = b.dataset.app;
        form.total = '';
        start();
      });
    }
    // The money left for this app: the pot and its cap, whichever is less.
    const potOf = (a) => pot[pot.apps[a].mode === 'live' ? 'real' : 'test'];
    const leftFor = (a) => Math.min(pot.apps[a].capLeft, potOf(a).left);
    const moneyLine = (a) => {
      const s = pot.apps[a];
      return [`<b>${money(potOf(a).left)}</b> <span>left this month</span>`, `<span>${esc(s.short)} cap</span> <b>${money(s.capLeft)}</b> <span>left</span>`, s.minDay ? `<span>smallest ${esc(s.short)} ad</span> <b>${money(s.minDay)}</b> <span>a day</span>` : ''].filter(Boolean).join(' · ');
    };

    /* Facebook and Instagram: the posts on the Page, as before. */
    async function startMeta() {
      frame(`<div class="bo-wait">${licon('megaphone', 26)}<span>Getting your posts…</span></div>`);
      try { if (!metaList) [metaData, metaList] = await Promise.all([get('/boosts'), get('/boosts/posts')]); } catch (err) { m.body.querySelector('.bo-stage').innerHTML = `<p class="bo-note is-bad">${esc(err.message)}</p>`; return; }
      if (!m.wrap.isConnected || app !== 'meta') return;
      const st = metaData.status;
      const busy = new Map(metaData.ads.filter((a) => a.mode === st.mode && (a.canStop || a.canContinue)).map((a) => [a.post.id, a]));
      const begin = links.length ? metaList.items.find((x) => isPost(x, links) && !x.blocked && !busy.has(x.id)) : null;
      if (begin) setUp({ kind: 'meta', post: begin }); else pickMeta(busy);
    }
    function pickMeta(busy) {
      const items = metaList.items;
      frame(`
        ${metaList.notes.map((n) => `<p class="bo-note is-bad">${esc(n)}</p>`).join('')}
        ${items.length ? `<ul class="bo-posts">${items.map((x, i) => {
          const why = x.blocked || (busy.has(x.id) ? 'Has an ad now' : '');
          return `<li style="--i:${Math.min(i, 11)}"><button type="button" class="bo-post" data-i="${i}"${why ? ' disabled' : ''}>${thumb(x)}<span class="bo-post-app">${brandIcon(x.platform, 20)}</span><b data-no-i18n>${esc(short(firstLine(x.text) || 'Photo post', 60))}</b><small>${why ? esc(why) : esc(day(x.at))}</small></button></li>`;
        }).join('')}</ul>` : metaList.notes.length ? '' : '<div class="empty-state">No posts on your Facebook Page or Instagram yet.</div>'}`);
      m.body.querySelectorAll('.bo-post').forEach((b) => b.addEventListener('click', () => setUp({ kind: 'meta', post: items[Number(b.dataset.i)] })));
    }

    const previewHtml = (post) => `<div class="bo-left"><div class="pv-stage">${appFrameHtml(post.platform, { post: { picture: post.picture ? { media: { url: post.picture, kind: 'photo' } } : {} } }, post.text, post.platform)}</div></div>`;
    const appPreview = (a) => `<div class="bo-left"><div class="bo-appcard"><span class="bo-appcard-icon">${appIcon(a, 40)}</span><b>${esc(APP_NAME[a])}</b>${text ? `<p data-no-i18n>${esc(short(text, 240))}</p>` : ''}${pot.apps[a].way === 'guided' ? '<small>You put the money in on the app; Marketing OS keeps it inside this month\'s pot.</small>' : ''}</div></div>`;
    const linkFrom = (re) => links.find((l) => re.test(l)) || '';

    // The form for any app. target: { kind: 'meta', post } or { kind: 'app' }.
    // Which campaign: chips for the ones that are on, and + New campaign
    // with its name, goal, money and end day.
    function campHtml() {
      const c = form.camp;
      if (!c.end) c.end = inDays(Math.max(form.days, 7));
      return `<fieldset class="bo-camp"><legend>Campaign</legend>
        <div class="au-groups">${camps.map((x) => chip('campaign', x.id, `${esc(short(x.name, 28))} <small>${esc(money(x.left))} left</small>`, form.campaign === x.id)).join('')}${chip('campaign', '', '+ New campaign', !form.campaign)}</div>
        <div class="bo-newcamp" ${form.campaign ? 'hidden' : ''}>
          <label class="bo-field"><span>Name</span><input type="text" class="bo-place" data-c="name" maxlength="60" value="${esc(c.name)}" placeholder="e.g. Year-end serum sale"></label>
          <div class="au-groups" role="group" aria-label="What it is for">${[['see', 'More people see it'], ['messages', 'More messages'], ['visits', 'More visits']].map(([k, l]) => chip('goal', k, l, c.goal === k)).join('')}</div>
          <div class="bo-camp-row">
            <label class="bo-field"><span>Whole campaign, RM</span><input type="text" inputmode="decimal" class="bo-place" data-c="total" data-no-mic value="${esc(c.total)}" placeholder="Same as this ad"></label>
            <label class="bo-field"><span>Ends</span><input type="date" class="bo-place" data-c="end" min="${inDays(0)}" value="${esc(c.end)}"></label>
          </div>
        </div>
      </fieldset>`;
    }

    async function setUp(target) {
      const s = pot.apps[app];
      const meta = target.kind === 'meta';
      const guided = s.way === 'guided';
      const fit = TOTALS.filter((v) => v <= s.perAd || v <= leftFor(app));
      if (!form.total) form.total = fit.filter((v) => v <= Math.min(s.perAd, leftFor(app)) && (!s.minDay || v >= s.minDay * form.days)).pop() || '';
      const days = app === 'google' ? DAYS.filter((d) => d >= 3) : DAYS;
      if (!days.includes(form.days) || (s.minDay && !form.total)) form.days = days[0];
      if (!form.link) form.link = app === 'tiktok' ? linkFrom(/tiktok\.com/) : app === 'google' ? linkFrom(/youtu/) : '';
      let photos = [];
      if (app === 'google') { try { photos = ((await get('/media')).items || []).filter((i) => i.kind !== 'video' && i.url && ['ok', 'real'].includes(i.check)); } catch (err) { /* none */ } }
      if (!m.wrap.isConnected) return;
      const other = form.total && !fit.includes(Number(form.total));
      const field = (name, label, attrs = '') => `<label class="bo-field"><span>${label}</span><input type="text" class="bo-place" data-f="${name}" value="${esc(form[name])}" ${attrs}></label>`;
      const extra = meta ? '' : app === 'tiktok'
        ? `${field('link', 'TikTok link of the post', 'placeholder="https://www.tiktok.com/@yourshop/video/…" inputmode="url"')}${field('spark', 'Spark Ads code', 'placeholder="TikTok: the post → ⋯ → Ad settings → Generate code" data-no-mic')}`
        : app === 'google'
          ? `${field('link', 'YouTube link of the video', 'placeholder="https://youtu.be/…" inputmode="url"')}${field('landing', 'Where people go when they tap', 'placeholder="https://" inputmode="url"')}${field('headline', 'Headline', 'maxlength="40"')}${field('description', 'One line about it', 'maxlength="90"')}
            <fieldset><legend>Your logo</legend>${photos.length ? `<div class="bo-logos">${photos.slice(0, 12).map((p) => `<button type="button" class="bo-logo${form.logo === p.id ? ' on' : ''}" data-logo="${esc(p.id)}" aria-pressed="${form.logo === p.id}"><img src="${esc(p.url)}?${mediaQ()}" alt="" loading="lazy"></button>`).join('')}</div>` : '<p class="bo-note">Upload your logo in Photos & videos first.</p>'}</fieldset>`
          : field('link', `Link on ${esc(APP_NAME[app])} (if there is one)`, 'placeholder="https://" inputmode="url"');
      frame(`
        <div class="bo-set">
          ${meta ? previewHtml(target.post) : appPreview(app)}
          <div class="bo-right">
            ${s.mode === 'test' ? testTag : ''}
            <div class="bo-sum"><span class="bo-total" role="text"></span><span class="bo-per">${guided ? '<span>held from this month\'s money for</span> <b class="bo-end"></b>' : '<b></b> <span>a day, ends</span> <b class="bo-end"></b>'}</span></div>
            ${campHtml()}
            ${extra}
            <fieldset><legend>How much</legend>
              <div class="au-groups">${fit.map((v) => chip('total', v, money(v), Number(form.total) === v)).join('')}${chip('total', 'other', 'Other', Boolean(other))}</div>
              <label class="bo-money" ${other ? '' : 'hidden'}><span>RM</span><input type="text" inputmode="decimal" data-no-mic id="bo-other" value="${other ? esc(form.total) : ''}" aria-label="How much, in ringgit"></label>
            </fieldset>
            <fieldset><legend>For how many days</legend><div class="au-groups">${days.map((v) => chip('days', v, String(v), form.days === v)).join('')}</div></fieldset>
            ${meta ? `<fieldset><legend>Who sees it</legend>
              <div class="au-groups">${chip('where', 'malaysia', 'All of Malaysia', form.where === 'malaysia')}${chip('where', 'near', 'Near a place', form.where === 'near')}</div>
              <div class="bo-near" ${form.where === 'near' ? '' : 'hidden'}>
                <input type="text" class="bo-place" id="bo-near-place" maxlength="80" value="${esc(form.place)}" placeholder="e.g. SS15 Subang Jaya" aria-label="Place">
                <div class="au-groups">${metaData.status.km.map((v) => chip('km', v, `${v} km`, form.km === v)).join('')}</div>
              </div>
            </fieldset>` : guided ? '' : '<p class="bo-note">Shown to people 18 and over in Malaysia.</p>'}
            <div class="bo-month"><div class="bo-spent"><span></span></div><small>${moneyLine(app)}</small></div>
            <p class="bo-note is-bad" role="alert" hidden></p>
            <div class="bo-foot">${meta ? '<button type="button" class="link-btn" data-go="back">Pick another post</button>' : ''}<button type="button" class="run-btn" data-go="check">Check</button></div>
          </div>
        </div>`, meta ? (target.post.platform === 'instagram' ? 'Advertise on Instagram' : 'Advertise on Facebook') : `Advertise on ${APP_NAME[app]}`);
      const $ = (q) => m.body.querySelector(q);
      const error = (t) => { const p = $('.bo-right > .bo-note.is-bad'); p.textContent = t || ''; p.hidden = !t; };
      const otherIn = $('#bo-other');
      const paint = () => {
        const total = Number(form.total) || 0;
        rollNumber($('.bo-total'), money(total));
        const per = $('.bo-per > b:not(.bo-end)');
        if (per) per.textContent = money(Math.round((total / form.days) * 100) / 100);
        $('.bo-end').textContent = guided ? `${form.days} days` : day(Date.now() + form.days * 864e5);
        const left = potOf(app);
        const share = pot.month ? ((left.used + total) / pot.month) * 100 : 0;
        $('.bo-month .bo-spent span').style.width = `${Math.min(100, share).toFixed(1)}%`;
        $('.bo-month').classList.toggle('is-over', total > leftFor(app));
        // Below the app's smallest ad for these days: greyed, with the reason.
        const least = s.minDay ? s.minDay * form.days : 0;
        m.body.querySelectorAll('.au-chip[data-g="total"]').forEach((c) => {
          const low = c.dataset.v !== 'other' && Number(c.dataset.v) < least;
          c.disabled = low;
          c.title = low ? `${s.short}'s smallest ad for ${form.days} days is ${money(Math.ceil(least))}` : '';
        });
      };
      $('.bo-right').addEventListener('click', (e) => {
        const lg = e.target.closest('.bo-logo');
        if (lg) {
          form.logo = lg.dataset.logo;
          localStorage.setItem('mos-ad-logo', form.logo);
          m.body.querySelectorAll('.bo-logo').forEach((b) => { const on = b === lg; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
          return;
        }
        const c = e.target.closest('.au-chip');
        if (!c) return;
        const g = c.dataset.g;
        m.body.querySelectorAll(`.au-chip[data-g="${g}"]`).forEach((b) => { const on = b === c; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
        error('');
        if (g === 'campaign') {
          form.campaign = c.dataset.v;
          $('.bo-newcamp').hidden = Boolean(form.campaign);
          return;
        }
        if (g === 'goal') { form.camp.goal = c.dataset.v; return; }
        if (g === 'total') {
          const own = c.dataset.v === 'other';
          $('.bo-money').hidden = !own;
          if (own) { otherIn.focus(); form.total = otherIn.value.trim(); } else form.total = Number(c.dataset.v);
        } else if (g === 'where') {
          form.where = c.dataset.v;
          $('.bo-near').hidden = form.where !== 'near';
          if (form.where === 'near') $('#bo-near-place').focus();
        } else form[g] = Number(c.dataset.v);
        paint();
      });
      otherIn.addEventListener('input', () => { form.total = otherIn.value.trim(); error(''); paint(); });
      m.body.querySelectorAll('[data-f]').forEach((i) => i.addEventListener('input', () => { form[i.dataset.f] = i.value; error(''); }));
      m.body.querySelectorAll('[data-c]').forEach((i) => i.addEventListener('input', () => { form.camp[i.dataset.c] = i.value; error(''); }));
      const near = $('#bo-near-place');
      if (near) near.addEventListener('input', (e) => { form.place = e.target.value; error(''); });
      const back = $('[data-go="back"]');
      if (back) back.addEventListener('click', () => startMeta());
      const go = $('[data-go="check"]');
      go.addEventListener('click', async () => {
        go.disabled = true;
        go.textContent = 'Checking…';
        error('');
        try {
          const inCamp = form.campaign ? { campaign: form.campaign } : { newCampaign: { name: form.camp.name, goal: form.camp.goal, total: String(form.camp.total || form.total), end: form.camp.end } };
          const out = meta
            ? await send('/boosts/prepare', { ...inCamp, postId: target.post.id, draft, total: String(form.total), days: form.days, who: form.where === 'near' ? { where: 'near', place: form.place, km: form.km } : { where: 'malaysia' } })
            : await send('/app-ads/prepare', { ...inCamp, app, draft, text, total: String(form.total), days: form.days, link: form.link.trim(), spark: form.spark.trim(), landing: form.landing.trim(), headline: form.headline, description: form.description, logo: form.logo });
          // A new campaign is made with the check: pick it from now on.
          if (!form.campaign && out.campaign) {
            camps = [{ id: out.campaign, name: form.camp.name, left: Number(form.camp.total || form.total) - Number(form.total), state: 'on' }, ...camps];
            form.campaign = out.campaign;
          }
          actionId = out.action.id;
          asked = false;
          if (!m.wrap.isConnected || !m.wrap.classList.contains('is-open')) { discard(); return; } // closed meanwhile
          check(target, out);
        } catch (err) {
          if (!go.isConnected) return;
          error(err.message);
          go.disabled = false;
          go.textContent = 'Check';
        }
      });
      paint();
    }

    function check(target, { action, check: c }) {
      const warnings = action.warnings || [];
      const test = c.mode === 'test';
      const meta = target.kind === 'meta';
      const guided = c.way === 'guided';
      // Over a limit: a worker asks the owner; the owner may approve once.
      const needOwner = Boolean(c.owner) && !owner;
      const row = (icon, label, value) => `<li>${licon(icon, 18)}<span>${label}</span><b>${value}</b></li>`;
      frame(`
        <div class="bo-set">
          ${meta ? previewHtml(target.post) : appPreview(app)}
          <div class="bo-right">
            ${test ? testTag : ''}
            <ul class="bo-check">
              ${row('tag', 'Campaign', `<span data-no-i18n>${esc((camps.find((x) => x.id === form.campaign) || {}).name || '')}</span>`)}
              ${row('wallet', guided ? 'Held from this month' : 'Spends up to', esc(money(c.total)))}
              ${guided ? row('store', 'You put it in on', esc(APP_NAME[app])) : row('calendar', 'Stops by itself', esc(day(c.ends)))}
              ${c.who ? row('users', 'Who sees it', `<span data-no-i18n>${esc(c.who)}</span>`) : ''}
            </ul>
            ${c.owner ? `<p class="bo-over">${licon('circle-alert', 16)} <span>${esc(c.owner)}</span></p>` : ''}
            ${warnings.length ? `<ul class="sched-results">${warnings.map((w) => `<li class="warn">! ${esc(w)}</li>`).join('')}</ul><label class="approval-ack"><input type="checkbox" id="bo-ack"> <span>I've read this and still want to advertise the post.</span></label>` : ''}
            ${action.signOff && !needOwner ? `<label class="approval-ack signoff-ack"><input type="checkbox" id="bo-sign"> ${esc(action.signOff)}</label>` : ''}
            <p class="bo-note is-bad" role="alert" hidden></p>
            <div class="bo-foot"><button type="button" class="link-btn" data-go="back">Change it</button>${needOwner
              ? `<button type="button" class="run-btn" data-go="ask">${licon('send', 16)} <span>Ask the owner</span></button>`
              : `<button type="button" class="run-btn" data-go="yes">${licon('check', 16)} <span>Approve</span>${test ? '' : ` <span data-no-i18n>${esc(money(c.total))}</span>`}</button>`}</div>
          </div>
        </div>`, 'Check it once more');
      const yes = m.body.querySelector('[data-go="yes"]');
      const ask = m.body.querySelector('[data-go="ask"]');
      const back = m.body.querySelector('[data-go="back"]');
      const note = m.body.querySelector('.bo-right > .bo-note.is-bad');
      (yes || ask).focus();
      back.addEventListener('click', async () => { await discard(); setUp(target); });
      if (ask) {
        ask.addEventListener('click', async () => {
          ask.disabled = true;
          try {
            await send(`/actions/${encodeURIComponent(actionId)}/ask-owner`, {});
            asked = true;
            refreshMenuCounts();
            frame(`<div class="bo-made">${appIcon(app, 40)}<p><b>Sent to the owner.</b></p><p>It waits in their Needs you for 3 days. Nothing is spent until they approve it.</p><div class="bo-foot"><button type="button" class="run-btn" data-go="close">Done</button></div></div>`, 'Waiting for the owner');
            m.body.querySelector('[data-go="close"]').addEventListener('click', () => m.close());
          } catch (err) { ask.disabled = false; note.textContent = err.message; note.hidden = false; }
        });
        return;
      }
      yes.addEventListener('click', async () => {
        const ack = m.body.querySelector('#bo-ack');
        const sign = m.body.querySelector('#bo-sign');
        if (ack && !ack.checked) { fieldError(ack, 'Tick the box first.'); return; }
        if (sign && !sign.checked) { fieldError(sign, 'Tick the sign-off box first.'); return; }
        yes.disabled = true;
        back.disabled = true;
        yes.innerHTML = `<span>${guided ? 'Holding the money…' : 'Making the ad…'}</span>`;
        const id = actionId;
        actionId = ''; // approved now: closing the window must not reject it
        let failed = '';
        try {
          const out = await send(`/actions/${encodeURIComponent(id)}/decide`, { decision: 'approve', confirm: true, acknowledgeWarnings: Boolean(ack), signedOff: Boolean(sign) });
          if (out.action.status !== 'done') failed = out.action.result || 'The ad did not start.';
        } catch (err) { failed = err.message; }
        refreshMenuCounts();
        refreshAds();
        if (failed) {
          if (!m.wrap.isConnected) { showToast(failed, 'error'); return; }
          note.textContent = failed;
          note.hidden = false;
          yes.hidden = true;
          back.disabled = false;
          return;
        }
        made(target, test, c, action);
      });
    }

    async function made(target, test, c, action) {
      const after = await allAds().catch(() => ({ ads: [] }));
      const ad = after.ads.find((a) => (target.kind === 'meta' ? a.app === 'meta' && a.post.id === target.post.id : a.id === c.ad)) || after.ads.find((a) => a.app === app);
      if (!m.wrap.isConnected || !ad) { m.close(); showToast('The ad is made.', 'success'); return; }
      kept[state.activeClient] = after;
      if (ad.way === 'guided') {
        frame(`
          <div class="bo-made">
            ${appIcon(app, 40)}
            ${stepperHtml(ad)}
            <ol class="bs-steps bo-guided">
              <li><b>Put the money in on ${esc(APP_NAME[app])}</b><div class="bs-acts"><a class="run-btn" href="${esc(ad.openUrl)}" target="_blank" rel="noopener" data-go="open">${licon('external-link', 16)} Open ${esc(APP_NAME[app])}</a></div></li>
              <li><b>How much did you put in?</b><form class="bo-type" data-go="put"><span class="bo-money"><span>RM</span><input type="text" inputmode="decimal" data-no-mic name="amount" value="${esc(c.total)}" aria-label="How much you put in, in ringgit"></span><button type="submit" class="secondary-btn">Save</button></form><small>Up to ${esc(money(c.total))}. Not now? Type it later on Ad results.</small></li>
            </ol>
          </div>`, `${money(c.total)} held for ${APP_NAME[app]}`);
        m.body.querySelector('[data-go="open"]').addEventListener('click', (e) => e.currentTarget.closest('li').classList.add('is-done'));
        m.body.querySelector('[data-go="put"]').addEventListener('submit', async (e) => {
          e.preventDefault();
          const f = e.currentTarget;
          f.querySelector('button').disabled = true;
          try {
            await send(`/app-ads/${encodeURIComponent(ad.id)}/put-in`, { amount: f.amount.value.trim() });
            showToast('Saved. Mark it ended on Ad results when it is over.', 'success');
            refreshAds();
            m.close();
          } catch (err) { f.querySelector('button').disabled = false; fieldError(f.amount, err.message); }
        });
        return;
      }
      frame(`
        <div class="bo-made">
          ${target.kind === 'meta' ? thumb(target.post) : appIcon(app, 40)}
          ${stepperHtml(ad)}
          <p><span>Stops by itself</span> <b>${esc(day(ad.endAt))}</b></p>
          ${test ? testTag : ''}
          <div class="bo-foot"><button type="button" class="run-btn" data-go="see">See your ads</button></div>
        </div>`, test ? 'Your test ad is made' : 'Your ad is made');
      const see = m.body.querySelector('[data-go="see"]');
      see.focus();
      see.addEventListener('click', () => { m.close(); location.hash = '#/results'; });
    }

    function start() {
      if (!pot.apps[app].on) {
        frame(`<div class="empty-state">${owner ? 'Set money for ads in Settings → Ads first.' : 'The owner sets money for ads in Settings → Ads first.'}</div>`);
        return;
      }
      if (app === 'meta') startMeta(); else setUp({ kind: 'app' });
    }
    start();
  }

  /* ---- Settings → Ads ---- */
  // The pot, then one row per app: its cap, the most for one ad and Test or
  // Real. The bar shows the pot used, app by app (bars only, no lines).
  const COLORS = { meta: 'var(--series-1)', tiktok: 'var(--series-2)', google: 'var(--series-3)', shopee: 'var(--series-4)', lazada: 'var(--series-5)', xhs: 'var(--series-6)' };
  async function renderAdsCard(box) {
    let data;
    try { data = await get('/ad-budget'); } catch (err) { if (box.isConnected) box.hidden = true; return; }
    if (!box.isConnected) return;
    let b = data.budget;
    const potKey = (mode) => (mode === 'live' ? 'real' : 'test');
    const potBar = (mode) => {
      const pot = b[potKey(mode)];
      const parts = APP_ORDER.filter((a) => b.apps[a].mode === mode && b.apps[a].used > 0);
      return `
        <div class="bo-pot">
          <div class="bo-pot-head"><span class="bo-pot-left" role="text"></span><small>${mode === 'test' ? 'left in Test' : 'left this month'} <span>of ${esc(money(b.month))}</span></small></div>
          <div class="bo-pot-bar" role="img" aria-label="${esc(`${money(pot.used)} of ${money(b.month)} used`)}">${parts.map((a, i) => `<span style="--w:${Math.min(100, (b.apps[a].used / b.month) * 100).toFixed(2)}%;--c:${COLORS[a]};--i:${i}" title="${esc(`${APP_NAME[a]}: ${money(b.apps[a].used)}`)}"></span>`).join('')}</div>
          ${parts.length ? `<ul class="bo-pot-key">${parts.map((a) => `<li style="--c:${COLORS[a]}">${esc(APP_NAME[a])} <b>${esc(money(b.apps[a].used))}</b></li>`).join('')}</ul>` : ''}
        </div>`;
    };
    const usedModes = () => (APP_ORDER.some((a) => b.apps[a].mode === 'test' && b.apps[a].on) && b.test.used ? ['live', 'test'] : ['live']);
    if (!isOwner()) {
      box.innerHTML = `<h2>Ads</h2>${potBar('live')}<ul class="bo-ro">${APP_ORDER.filter((a) => b.apps[a].on).map((a) => `<li>${appIcon(a, 16)} <span>${esc(APP_NAME[a])}</span> <span>cap ${esc(money(b.apps[a].cap))}, up to ${esc(money(b.apps[a].perAd))} an ad${b.apps[a].mode === 'test' ? ' · Test' : ''}</span></li>`).join('')}</ul><p class="bo-note">Only the owner changes these.</p>`;
      hydrateIcons(box);
      rollNumber(box.querySelector('.bo-pot-left'), money(b.real.left));
      return;
    }
    const paint = () => {
      box.innerHTML = `
        <h2>Ads</h2>
        ${usedModes().map(potBar).join('')}
        <form class="bo-limits" novalidate>
          <label class="bo-pot-in"><span>Ad money each month</span><span class="bo-money"><span>RM</span><input type="text" inputmode="decimal" data-no-mic name="month" value="${esc(b.month)}"></span></label>
          <div class="bo-apps-table" role="table" aria-label="Each app">
            <div class="bo-row bo-row-head" role="row"><span role="columnheader">App</span><span role="columnheader">Cap this month</span><span role="columnheader">Most for one ad</span><span role="columnheader">Test or Real</span></div>
            ${APP_ORDER.map((a, i) => {
              const s = b.apps[a];
              return `<div class="bo-row${s.on ? '' : ' is-off'}" role="row" style="--i:${i}" data-app="${a}">
                <span role="cell" class="bo-row-app">${appIcon(a, 18)}<span>${esc(APP_NAME[a])}${s.way === 'guided' ? '<small>you put the money in</small>' : ''}${s.minDay ? `<small>smallest ad ${esc(money(s.minDay))} a day</small>` : ''}${s.minDay && Number(s.perAd) > Number(b.month) ? `<small class="bo-over">Its smallest ad (${esc(money(s.perAd))}) is more than the month's ad money, so none can start until that is raised.</small>` : ''}</span></span>
                <span role="cell" class="bo-money"><span>RM</span><input type="text" inputmode="decimal" data-no-mic name="cap-${a}" value="${s.cap ? esc(s.cap) : ''}" placeholder="off" aria-label="${esc(`${APP_NAME[a]}: cap this month, in ringgit`)}"></span>
                <span role="cell" class="bo-money"><span>RM</span><input type="text" inputmode="decimal" data-no-mic name="per-${a}" value="${s.perAdSet ? esc(s.perAd) : ''}" placeholder="${esc(s.perAd)}" aria-label="${esc(`${APP_NAME[a]}: most for one ad, in ringgit`)}"></span>
                <span role="cell">${s.hasTest ? `<span class="seg bo-mode" role="group" aria-label="${esc(`${APP_NAME[a]}: Test or Real`)}"><button type="button" class="seg-btn${s.mode === 'live' ? '' : ' on'}" data-mode="test" aria-pressed="${s.mode !== 'live'}">Test</button><button type="button" class="seg-btn${s.mode === 'live' ? ' on' : ''}" data-mode="live" aria-pressed="${s.mode === 'live'}"${s.live.ready ? '' : ` disabled title="${esc(s.live.reason)}"`}>Real</button></span>` : '<small>Always real</small>'}</span>
              </div>`;
            }).join('')}
          </div>
          <p class="bo-sure" hidden><span></span> <button type="button" class="run-btn" data-sure>Yes, use Real</button></p>
          <div class="bo-foot"><button type="submit" class="secondary-btn">Save</button></div>
        </form>
        <p class="bo-lock">${licon('lock', 14)} <span>Set the same limits inside each app too:</span> <a href="https://www.facebook.com/business/help/1049848098383567" target="_blank" rel="noopener">Meta</a> · <a href="https://ads.tiktok.com/help/article/budget" target="_blank" rel="noopener">TikTok</a> · <a href="https://support.google.com/google-ads/answer/10486938" target="_blank" rel="noopener">Google</a></p>`;
      hydrateIcons(box);
      box.querySelectorAll('.bo-pot-left').forEach((el, i) => rollNumber(el, money(b[potKey(usedModes()[i])].left)));
      const save = async (body) => {
        try {
          ({ budget: b } = { budget: (await send('/ad-budget', body, 'PUT')).status });
          paint();
          showToast('Saved.', 'success');
        } catch (err) { showToast(err.message, 'error'); }
      };
      let real = '';
      box.querySelectorAll('[data-mode]').forEach((btn) => btn.addEventListener('click', () => {
        const a = btn.closest('[data-app]').dataset.app;
        const sure = box.querySelector('.bo-sure');
        if (btn.dataset.mode === b.apps[a].mode) { sure.hidden = true; return; }
        if (btn.dataset.mode === 'test') { save({ mode: { [a]: 'test' } }); return; }
        real = a;
        sure.querySelector('span').textContent = `Real ${APP_NAME[a]} ads spend real money.`;
        sure.hidden = false;
      }));
      box.querySelector('[data-sure]').addEventListener('click', () => save({ mode: { [real]: 'live' } }));
      box.querySelector('.bo-limits').addEventListener('submit', (e) => {
        e.preventDefault();
        const f = new FormData(e.target);
        save({ month: f.get('month'), apps: Object.fromEntries(APP_ORDER.map((a) => [a, { cap: String(f.get(`cap-${a}`) || '').trim(), perAd: String(f.get(`per-${a}`) || '').trim() }])) });
      });
    };
    paint();
  }

  window.openAdvertise = openAdvertise;
  window.mountAds = mountAds;
  window.renderAdsCard = renderAdsCard;
  window.adAppOf = appOf;
})();
