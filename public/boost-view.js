/* ---------- Advertise ----------
 * The owner picks a post that is already out, sets the money, the days and
 * who sees it, checks it once and approves. The server does the rest
 * (connectors/meta-ads/boosts.js); every state and number here comes from it.
 *
 * - openAdvertise({ links, draft }): the window. With links it opens on that
 *   post, else on the list of posts on the Page and Instagram.
 * - mountAds(view): "Your ads" on Insights → Ad results.
 * - renderAdsCard(box): the limits and Test or Real, in Settings.
 *
 * Built after the Component Library: Stepper – Horizontal (the line fills,
 * the tick scales in, the step being done stands out), Animated Number (each
 * digit rolls to its new value), Tag Select (chips that fill when picked) and
 * Spotlight Card (a glow under the pointer).
 */
(function () {
  const esc = (s) => escapeHtml(String(s == null ? '' : s));
  const money = (v) => `RM ${Number(v || 0).toLocaleString('en-MY', { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;
  const day = (at) => new Date(at).toLocaleDateString('en-MY', { weekday: 'short', day: 'numeric', month: 'short' });
  const short = (s, n) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);
  const firstLine = (s) => String(s || '').split('\n').find((l) => l.trim()) || '';
  const testTag = '<span class="bo-test">Test · no money is spent</span>';
  const get = (p) => fetchJson(`${p}?client=${encodeURIComponent(state.activeClient || '')}`);
  const send = (p, body = {}, method = 'POST') => fetch(p, {
    method, headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'dashboard' }, body: JSON.stringify({ clientName: state.activeClient, ...body }),
  }).then(async (res) => {
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Something went wrong.');
    return data;
  });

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
  const STEPS = ['Approved', 'Meta checks it', 'Running', 'Finished'];
  const AT = { making: 0, review: 1, running: 2, stopped: 2, unsure: 2, rejected: 1, finished: 4, failed: 0 };
  const WORD = { stopped: 'Stopped', rejected: 'Not allowed', unsure: 'Not sure', failed: 'Did not start' };
  function stepperHtml(ad) {
    const at = AT[ad.state] ?? 0;
    const bad = ad.state in WORD;
    return `<ol class="bo-steps${bad ? ` is-${ad.state}` : ''}">${STEPS.map((label, i) => {
      const done = i < at;
      const now = i === at;
      return `<li class="${done ? 'is-done' : now ? 'is-now' : ''}"${now ? ' aria-current="step"' : ''} style="--i:${i}"><i>${done ? licon('check', 14) : now && bad ? licon(ad.state === 'stopped' ? 'pause' : 'circle-alert', 13) : i + 1}</i><span>${now && bad ? WORD[ad.state] : label}</span></li>`;
    }).join('')}</ol>`;
  }

  /* ---- Your ads ---- */
  const kept = {}; // what was last shown, so a new date range doesn't blink
  let timer = 0;
  function adCard(ad, i) {
    const share = ad.total ? Math.min(100, (ad.spent / ad.total) * 100) : 0;
    const over = ['finished', 'failed', 'rejected'].includes(ad.state);
    return `
      <li class="bo-card sp-card" data-ad="${esc(ad.id)}" style="--i:${i}">
        ${thumb(ad.post)}
        <div class="bo-main">
          <div class="bo-top">${brandIcon(ad.post.platform, 18)}<b data-no-i18n>${esc(short(firstLine(ad.post.text) || 'Photo post', 70))}</b>${ad.mode === 'test' ? testTag : ''}</div>
          ${stepperHtml(ad)}
          ${ad.note ? `<p class="bo-note${['stopped', 'finished'].includes(ad.state) ? '' : ' is-bad'}">${esc(ad.note)}</p>` : ''}
          <div class="bo-spent" role="img" aria-label="${esc(`${money(ad.spent)} of ${money(ad.total)} spent`)}"><span style="width:${share.toFixed(1)}%"></span></div>
          <div class="bo-facts">
            <span><b>${money(ad.spent)}</b> <span>spent of</span> ${money(ad.total)}</span>
            ${ad.mode === 'live' && ad.checkedAt ? `<span><b>${NUM(ad.reach)}</b> <span>people reached</span></span>` : ''}
            ${ad.state === 'failed' ? '' : `<span><span>${over ? 'Ended' : 'Ends'}</span> ${esc(day(ad.endAt))}</span>`}
          </div>
        </div>
        <div class="bo-acts">
          ${ad.canStop ? `<button type="button" class="secondary-btn" data-bo="stop">${licon('pause', 15)} <span>Stop</span></button>` : ''}
          ${ad.canContinue ? `<button type="button" class="secondary-btn" data-bo="resume">${licon('play', 15)} <span>Continue</span></button>` : ''}
          ${ad.manageUrl ? `<a class="link-btn" href="${esc(ad.manageUrl)}" target="_blank" rel="noopener">Open Ads Manager</a>` : ''}
        </div>
      </li>`;
  }
  const thumb = (post) => (post.picture ? `<img class="bo-thumb" src="${esc(post.picture)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : `<span class="bo-thumb is-none">${licon('file-text', 20)}</span>`);

  function paintAds(box, data, first) {
    const { ads } = data;
    const fresh = first && !box.querySelector('[data-ad]'); // cards rise in once
    box.innerHTML = `
      <div class="bo-head"><h2 class="ic-title">Your ads</h2><button type="button" class="run-btn" data-bo="new">${licon('megaphone', 16)} <span>Advertise a post</span></button></div>
      ${ads.length ? `<ul class="bo-list${fresh ? ' is-in' : ''}">${ads.slice(0, box.dataset.all ? ads.length : 3).map(adCard).join('')}</ul>${ads.length > 3 && !box.dataset.all ? `<button type="button" class="link-btn" data-bo="all"><span>Show all</span> ${ads.length}</button>` : ''}` : ''}`;
    hydrateIcons(box);
  }

  async function loadAds(box, first) {
    const client = state.activeClient;
    let data;
    try { data = await get('/boosts'); } catch (err) { if (box.isConnected && !box.innerHTML) box.innerHTML = `<p class="bo-note is-bad">${esc(err.message)}</p>`; return; }
    if (!box.isConnected || client !== state.activeClient) return;
    const same = JSON.stringify(kept[client]) === JSON.stringify(data);
    kept[client] = data;
    if (!same || first) paintAds(box, data, first);
    clearTimeout(timer);
    // Looks again while something can still change; the page is left → stops.
    if (data.ads.some((a) => ['making', 'review', 'running', 'unsure'].includes(a.state))) timer = setTimeout(() => { if (box.isConnected) loadAds(box); }, 20000);
  }

  function mountAds(view) {
    const box = view.querySelector('#my-ads');
    if (!box) return;
    const had = kept[state.activeClient];
    if (had) paintAds(box, had, false);
    box.addEventListener('click', async (e) => {
      const btn = e.target.closest('[data-bo]');
      if (!btn) return;
      const what = btn.dataset.bo;
      if (what === 'new') { openAdvertise(); return; }
      if (what === 'all') { box.dataset.all = '1'; paintAds(box, kept[state.activeClient]); return; }
      // Starting again can spend, so it asks once more. Stopping never waits.
      if (what === 'resume' && !btn.dataset.sure) {
        btn.dataset.sure = '1';
        btn.querySelector('span').textContent = 'Yes, continue';
        btn.classList.add('is-sure');
        return;
      }
      btn.disabled = true;
      try {
        await send(`/boosts/${encodeURIComponent(btn.closest('[data-ad]').dataset.ad)}/${what}`, { confirm: true });
        showToast(what === 'stop' ? 'The ad is stopped.' : 'The ad is on again.', 'success');
      } catch (err) { showToast(err.message, 'error'); }
      loadAds(box, true);
    });
    loadAds(box, !had);
  }

  /* ---- Advertise: pick, set, check ---- */
  const TOTALS = [20, 50, 100, 200];
  const DAYS = [3, 5, 7, 14];
  // A post card's links hold the post's id (Facebook) or its address.
  const isPost = (x, links) => links.some((l) => l === x.url || String(l).replace(/\/$/, '').endsWith(`/${x.id}`) || (x.url && String(l).split('?')[0].replace(/\/$/, '') === x.url.split('?')[0].replace(/\/$/, '')));

  async function openAdvertise({ links = [], draft = '' } = {}) {
    // An ad spends money: only an admin sets its budget and approves it.
    if (myRole() !== 'admin') {
      openModal({ title: 'Advertise a post', size: 'sm', html: `<p class="bo-note">${licon('lock', 18)} Only an admin sets an ad's budget and approves it, because it spends money. Ask an admin on your team.</p>` });
      return;
    }
    let actionId = '';
    const discard = async () => {
      if (!actionId) return;
      const id = actionId;
      actionId = '';
      try { await send(`/actions/${encodeURIComponent(id)}/decide`, { decision: 'reject', confirm: true }); } catch (err) { /* already gone */ }
      refreshApprovalsCount();
    };
    const m = openModal({ title: 'Advertise a post', size: 'lg', onClose: discard, html: `<div class="bo-wait">${licon('megaphone', 26)}<span>Getting your posts…</span></div>` });
    m.wrap.classList.add('bo-modal');
    let data;
    let list;
    try { [data, list] = await Promise.all([get('/boosts'), get('/boosts/posts')]); } catch (err) { m.body.innerHTML = `<p class="bo-note is-bad">${esc(err.message)}</p>`; return; }
    if (!m.wrap.isConnected) return;
    const st = data.status;
    const busy = new Map(data.ads.filter((a) => a.mode === st.mode && (a.canStop || a.canContinue)).map((a) => [a.post.id, a]));
    const form = { total: TOTALS.filter((v) => v <= Math.min(st.perAd, st.left)).slice(0, 2).pop() || '', days: 5, where: 'malaysia', place: '', km: 10 };
    const fit = TOTALS.filter((v) => v <= st.perAd);
    if (!fit.includes(form.total) && !form.total) form.total = Math.min(st.perAd, st.left) || '';

    function pick() {
      const items = list.items;
      m.setTitle('Advertise a post');
      m.body.innerHTML = `
        ${list.notes.map((n) => `<p class="bo-note is-bad">${esc(n)}</p>`).join('')}
        ${items.length ? `<ul class="bo-posts">${items.map((x, i) => {
          const why = x.blocked || (busy.has(x.id) ? 'Has an ad now' : '');
          return `<li style="--i:${Math.min(i, 11)}"><button type="button" class="bo-post" data-i="${i}"${why ? ' disabled' : ''}>${thumb(x)}<span class="bo-post-app">${brandIcon(x.platform, 20)}</span><b data-no-i18n>${esc(short(firstLine(x.text) || 'Photo post', 60))}</b><small>${why ? esc(why) : esc(day(x.at))}</small></button></li>`;
        }).join('')}</ul>` : list.notes.length ? '' : '<div class="empty-state">No posts on your Facebook Page or Instagram yet.</div>'}`;
      hydrateIcons(m.body);
      m.body.querySelectorAll('.bo-post').forEach((b) => b.addEventListener('click', () => setUp(items[Number(b.dataset.i)])));
    }

    const chip = (group, value, label, on) => `<button type="button" class="au-chip${on ? ' on' : ''}" data-g="${group}" data-v="${esc(value)}" aria-pressed="${on}"><span class="au-tick">${licon('check', 13)}</span><span>${label}</span></button>`;
    const previewHtml = (post) => `<div class="bo-left"><div class="pv-stage">${appFrameHtml(post.platform, { post: { picture: post.picture ? { media: { url: post.picture, kind: 'photo' } } : {} } }, post.text, post.platform)}</div></div>`;

    function setUp(post) {
      m.setTitle(post.platform === 'instagram' ? 'Advertise on Instagram' : 'Advertise on Facebook');
      const other = form.total && !fit.includes(Number(form.total));
      m.body.innerHTML = `
        <div class="bo-set">
          ${previewHtml(post)}
          <div class="bo-right">
            ${st.mode === 'test' ? testTag : ''}
            <div class="bo-sum"><span class="bo-total" role="text"></span><span class="bo-per"><b></b> <span>a day, ends</span> <b class="bo-end"></b></span></div>
            <fieldset><legend>How much</legend>
              <div class="au-groups">${fit.map((v) => chip('total', v, money(v), Number(form.total) === v)).join('')}${chip('total', 'other', 'Other', Boolean(other))}</div>
              <label class="bo-money" ${other ? '' : 'hidden'}><span>RM</span><input type="text" inputmode="decimal" data-no-mic id="bo-other" value="${other ? esc(form.total) : ''}" aria-label="How much, in ringgit"></label>
            </fieldset>
            <fieldset><legend>For how many days</legend><div class="au-groups">${DAYS.map((v) => chip('days', v, String(v), form.days === v)).join('')}</div></fieldset>
            <fieldset><legend>Who sees it</legend>
              <div class="au-groups">${chip('where', 'malaysia', 'All of Malaysia', form.where === 'malaysia')}${chip('where', 'near', 'Near a place', form.where === 'near')}</div>
              <div class="bo-near" ${form.where === 'near' ? '' : 'hidden'}>
                <input type="text" class="bo-place" maxlength="80" value="${esc(form.place)}" placeholder="e.g. SS15 Subang Jaya" aria-label="Place">
                <div class="au-groups">${st.km.map((v) => chip('km', v, `${v} km`, form.km === v)).join('')}</div>
              </div>
            </fieldset>
            <div class="bo-month"><div class="bo-spent"><span></span></div><small><b>${money(st.left)}</b> <span>left to spend this month</span></small></div>
            <p class="bo-note is-bad" role="alert" hidden></p>
            <div class="bo-foot"><button type="button" class="link-btn" data-go="back">Pick another post</button><button type="button" class="run-btn" data-go="check">Check</button></div>
          </div>
        </div>`;
      hydrateIcons(m.body);
      const $ = (s) => m.body.querySelector(s);
      const error = (text) => { const p = $('.bo-note'); p.textContent = text || ''; p.hidden = !text; };
      const otherIn = $('#bo-other');
      const paint = () => {
        const total = Number(form.total) || 0;
        rollNumber($('.bo-total'), money(total));
        $('.bo-per b').textContent = money(Math.round((total / form.days) * 100) / 100);
        $('.bo-end').textContent = day(Date.now() + form.days * 864e5);
        const bar = $('.bo-month .bo-spent span');
        const share = st.perMonth ? ((st.perMonth - st.left + total) / st.perMonth) * 100 : 0;
        bar.style.width = `${Math.min(100, share).toFixed(1)}%`;
        $('.bo-month').classList.toggle('is-over', total > st.left);
      };
      m.body.querySelector('.bo-right').addEventListener('click', (e) => {
        const c = e.target.closest('.au-chip');
        if (!c) return;
        const g = c.dataset.g;
        m.body.querySelectorAll(`.au-chip[data-g="${g}"]`).forEach((b) => { const on = b === c; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
        error('');
        if (g === 'total') {
          const own = c.dataset.v === 'other';
          $('.bo-money').hidden = !own;
          if (own) { otherIn.focus(); form.total = otherIn.value.trim(); } else form.total = Number(c.dataset.v);
        } else if (g === 'where') {
          form.where = c.dataset.v;
          $('.bo-near').hidden = form.where !== 'near';
          if (form.where === 'near') $('.bo-place').focus();
        } else form[g] = Number(c.dataset.v);
        paint();
      });
      otherIn.addEventListener('input', () => { form.total = otherIn.value.trim(); error(''); paint(); });
      $('.bo-place').addEventListener('input', (e) => { form.place = e.target.value; error(''); });
      $('[data-go="back"]').addEventListener('click', pick);
      const go = $('[data-go="check"]');
      go.addEventListener('click', async () => {
        go.disabled = true;
        go.textContent = 'Checking…';
        error('');
        try {
          const out = await send('/boosts/prepare', {
            postId: post.id, draft, total: String(form.total), days: form.days, who: form.where === 'near' ? { where: 'near', place: form.place, km: form.km } : { where: 'malaysia' },
          });
          actionId = out.action.id;
          if (!m.wrap.isConnected || !m.wrap.classList.contains('is-open')) { discard(); return; } // closed meanwhile
          check(post, out);
        } catch (err) {
          if (!go.isConnected) return;
          error(err.message);
          go.disabled = false;
          go.textContent = 'Check';
        }
      });
      paint();
    }

    function check(post, { action, check: c }) {
      const warnings = action.warnings || [];
      const test = c.mode === 'test';
      m.setTitle('Check it once more');
      const row = (icon, label, value) => `<li>${licon(icon, 18)}<span>${label}</span><b>${value}</b></li>`;
      m.body.innerHTML = `
        <div class="bo-set">
          ${previewHtml(post)}
          <div class="bo-right">
            ${test ? testTag : ''}
            <ul class="bo-check">
              ${row('wallet', 'Spends up to', esc(money(c.total)))}
              ${row('calendar', 'Stops by itself', esc(day(c.ends)))}
              ${row('users', 'Who sees it', `<span data-no-i18n>${esc(c.who)}</span>`)}
            </ul>
            ${warnings.length ? `<ul class="sched-results">${warnings.map((w) => `<li class="warn">! ${esc(w)}</li>`).join('')}</ul><label class="approval-ack"><input type="checkbox" id="bo-ack"> <span>I've read this and still want to advertise the post.</span></label>` : ''}
            ${action.signOff ? `<label class="approval-ack signoff-ack"><input type="checkbox" id="bo-sign"> ${esc(action.signOff)}</label>` : ''}
            <p class="bo-note is-bad" role="alert" hidden></p>
            <div class="bo-foot"><button type="button" class="link-btn" data-go="back">Change it</button><button type="button" class="run-btn" data-go="yes">${licon('check', 16)} <span>Approve</span>${test ? '' : ` <span data-no-i18n>${esc(money(c.total))}</span>`}</button></div>
          </div>
        </div>`;
      hydrateIcons(m.body);
      const yes = m.body.querySelector('[data-go="yes"]');
      const back = m.body.querySelector('[data-go="back"]');
      yes.focus();
      back.addEventListener('click', async () => { await discard(); setUp(post); });
      yes.addEventListener('click', async () => {
        const ack = m.body.querySelector('#bo-ack');
        const sign = m.body.querySelector('#bo-sign');
        if (ack && !ack.checked) { fieldError(ack, 'Tick the box first.'); return; }
        if (sign && !sign.checked) { fieldError(sign, 'Tick the sign-off box first.'); return; }
        yes.disabled = true;
        back.disabled = true;
        yes.innerHTML = '<span>Making the ad…</span>';
        const id = actionId;
        actionId = ''; // approved now: closing the window must not reject it
        let failed = '';
        try {
          const out = await send(`/actions/${encodeURIComponent(id)}/decide`, { decision: 'approve', confirm: true, acknowledgeWarnings: Boolean(ack), signedOff: Boolean(sign) });
          if (out.action.status !== 'done') failed = out.action.result || 'The ad did not start.';
        } catch (err) { failed = err.message; }
        refreshApprovalsCount();
        refreshAds();
        if (failed) {
          if (!m.wrap.isConnected) { showToast(failed, 'error'); return; }
          const note = m.body.querySelector('.bo-note');
          note.textContent = failed;
          note.hidden = false;
          yes.hidden = true;
          back.disabled = false;
          return;
        }
        made(post, test);
      });
    }

    async function made(post, test) {
      const after = await get('/boosts').catch(() => ({ ads: [] }));
      const ad = after.ads.find((a) => a.post.id === post.id);
      if (!m.wrap.isConnected || !ad) { m.close(); showToast('The ad is made.', 'success'); return; }
      kept[state.activeClient] = after;
      m.setTitle(test ? 'Your test ad is made' : 'Your ad is made');
      m.body.innerHTML = `
        <div class="bo-made">
          ${thumb(post)}
          ${stepperHtml(ad)}
          <p><span>Stops by itself</span> <b>${esc(day(ad.endAt))}</b></p>
          ${test ? testTag : ''}
          <div class="bo-foot"><button type="button" class="run-btn" data-go="see">See your ads</button></div>
        </div>`;
      hydrateIcons(m.body);
      const see = m.body.querySelector('[data-go="see"]');
      see.focus();
      see.addEventListener('click', () => { m.close(); location.hash = '#/results'; });
    }

    const start = links.length ? list.items.find((x) => isPost(x, links) && !x.blocked && !busy.has(x.id)) : null;
    if (start) setUp(start); else pick();
  }

  // The list on the page behind the window, if it is open there.
  function refreshAds() {
    const box = document.getElementById('my-ads');
    if (box) loadAds(box, true);
  }

  /* ---- Settings → Ads ---- */
  async function renderAdsCard(box) {
    let st;
    try { ({ status: st } = await get('/boosts')); } catch (err) { if (box.isConnected) box.hidden = true; return; }
    if (!box.isConnected) return;
    if (myRole() !== 'admin') {
      box.innerHTML = `<h2>Ads</h2><p>Up to RM${esc(st.perAd)} an ad and RM${esc(st.perMonth)} a month. Only an admin changes these and approves ads.</p>`;
      return;
    }
    const paint = () => {
      const live = st.mode === 'live';
      box.innerHTML = `
        <h2>Ads</h2>
        <div class="seg bo-mode" role="group" aria-label="Test or Real">
          <button type="button" class="seg-btn${live ? '' : ' on'}" data-mode="test" aria-pressed="${!live}">Test</button>
          <button type="button" class="seg-btn${live ? ' on' : ''}" data-mode="live" aria-pressed="${live}"${st.live.ready ? '' : ' disabled'}>Real</button>
        </div>
        ${st.live.ready ? '' : `<p class="bo-note">${esc(st.live.reason)}</p>`}
        <p class="bo-sure" hidden><span>Real ads spend real money.</span> <button type="button" class="run-btn" data-sure>Yes, use Real</button></p>
        <form class="bo-limits" novalidate>
          <label><span>Most for one ad</span><span class="bo-money"><span>RM</span><input type="text" inputmode="decimal" data-no-mic name="perAd" value="${esc(st.perAd)}"></span></label>
          <label><span>Most in a month</span><span class="bo-money"><span>RM</span><input type="text" inputmode="decimal" data-no-mic name="perMonth" value="${esc(st.perMonth)}"></span></label>
          <button type="submit" class="secondary-btn">Save</button>
        </form>`;
      const save = async (body) => {
        try {
          ({ status: st } = await send('/boosts/limits', body, 'PUT'));
          paint();
          showToast('Saved.', 'success');
        } catch (err) { showToast(err.message, 'error'); }
      };
      box.querySelectorAll('[data-mode]').forEach((b) => b.addEventListener('click', () => {
        if (b.dataset.mode === st.mode) { box.querySelector('.bo-sure').hidden = true; return; }
        if (b.dataset.mode === 'live') box.querySelector('.bo-sure').hidden = false; else save({ mode: 'test' });
      }));
      box.querySelector('[data-sure]').addEventListener('click', () => save({ mode: 'live' }));
      box.querySelector('.bo-limits').addEventListener('submit', (e) => {
        e.preventDefault();
        const f = new FormData(e.target);
        save({ perAd: f.get('perAd'), perMonth: f.get('perMonth') });
      });
    };
    paint();
  }

  window.openAdvertise = openAdvertise;
  window.mountAds = mountAds;
  window.renderAdsCard = renderAdsCard;
})();
