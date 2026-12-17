/* One idea, one 15-second video (media.js makeVideo, 12 Dec 2026).
 *
 * The owner types what the video is about and picks how it moves; the server
 * writes the three lines (Hook, Show, Ask), records a voice that says them
 * exactly, makes the shots and joins them. Only AI shots cost money, and the
 * price is shown before Make. After it is made the owner can change any line
 * (made again for free from the same shots) or try another opening (only the
 * first shot is made again), which becomes video B for a test post.
 *
 * The three choices follow the Component Library's Pricing Table: three
 * tiers side by side, one marked, each with its price; they lift on hover and
 * rise in one after another the first time the panel is drawn.
 */
const VideoPlan = (() => {
  const ROLES = [['hook', 'Hook', '0–5 s'], ['show', 'Show', '5–10 s'], ['ask', 'Ask', '10–15 s']];
  const MODES = [
    ['photos', 'Moving photos', 0, 'A free draft: slow zooms on your photos. Nothing in them moves.'],
    ['opening', 'AI opening', 1, 'Real movement in the first 5 seconds, then zooms on your photos.'],
    ['all', 'All AI', 3, 'Real movement in all three shots.'],
  ];
  const MAX_WORDS = 11;
  const esc = (s) => escapeHtml(String(s == null ? '' : s));
  const count = (s) => String(s || '').trim().split(/\s+/).filter(Boolean).length;
  const storeKey = (client, forWhat) => `mosVideoMaker|${client}|${forWhat}`;
  const load = (k) => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage blocked: kept while the page is open */ } };

  // A video_plan card from the video-production skill: its title is the
  // idea and its words are the owner's own lines.
  function fromCard(card) {
    const lines = {};
    (card.shots || []).slice(0, 3).forEach((s, i) => { lines[ROLES[i][0]] = s.words || ''; });
    return { idea: card.title || '', lines };
  }

  // ctx: { client, forWhat, card, postId, items(), photo(), reload(), madeFor(),
  //   runFor, showVideo(id), compare(item), canMake(), aiReady(), rateUsd }
  function mount(box, ctx) {
    const key = storeKey(ctx.client, ctx.forWhat);
    const st = { mode: 'opening', idea: '', own: false, lines: { hook: '', show: '', ask: '' }, videoId: '', testPostId: '', ...load(key) };
    if (ctx.card) { const c = fromCard(ctx.card); st.idea = st.idea || c.idea; if (!st.videoId) { st.lines = c.lines; st.own = true; } }
    if (!ctx.aiReady() && st.mode !== 'photos') st.mode = 'photos';
    const shotUsd = ctx.rateUsd ? ctx.rateUsd * 5 : null;
    const makeKey = `${ctx.client}|make-video|${ctx.forWhat}`;
    let confirming = ''; // 'make' | 'hook' while its price is shown
    let edits = null; // the lines being changed on a made video
    let first = true;

    const persist = () => save(key, st);
    const item = (id) => (id ? ctx.items().find((i) => i.id === id) || null : null);
    const video = () => item(st.videoId);
    const aiCount = (mode) => (MODES.find((m) => m[0] === mode) || MODES[0])[2];
    const priceOf = (n) => (!n ? 'Free' : shotUsd === null ? `${n} AI ${n === 1 ? 'shot' : 'shots'}` : `about ${usd(shotUsd * n)}`);
    const linesOk = (l) => Boolean(l) && ROLES.every(([r]) => count(l[r]) > 0 && count(l[r]) <= MAX_WORDS);
    const running = () => RUNS.running(makeKey);
    const roleName = (r) => (ROLES.find((x) => x[0] === r) || ['', r])[1];

    function wordsHtml(prefix, lines) {
      const tips = { hook: 'Stops the scroll: a problem or a question', show: 'What it is, or how to use it', ask: 'What to do next, e.g. WhatsApp us' };
      return ROLES.map(([r, label, when]) => {
        const n = count(lines[r]);
        return `<label class="brief-label vm-line"><span>${label} <small>${when}</small></span>
          <input class="brief-input" data-${prefix}="${r}" maxlength="90" value="${esc(lines[r])}" placeholder="${tips[r]}">
          <span class="vp-count${n > MAX_WORDS ? ' is-over' : ''}" data-count="${prefix}-${r}">${n}/${MAX_WORDS} words</span>
        </label>`;
      }).join('');
    }

    // With ctx.kindsBox the four kinds of video sit above the maker, the Ad
    // film (ad-film-view.js) as the fourth: picking it hands over to ctx.onKind.
    const FILM = ['film', 'Ad film', -1, 'Something happens in every shot. Three versions, music and your logo.'];
    const filmOn = () => Boolean(ctx.kindsBox && ctx.kind && ctx.kind() === 'film');
    function tiersHtml() {
      const all = ctx.kindsBox && ctx.onKind ? [...MODES, FILM] : MODES;
      const on = (id) => (filmOn() ? id === 'film' : ctx.kind && ctx.kind() === 'one' ? false : st.mode === id);
      return `<div class="vm-tiers${all.length > 3 ? ' is-four' : ''}${first ? ' is-first' : ''}" role="radiogroup" aria-label="Kind of video">${all.map(([id, label, n, hint], i) => n < 0 ? `
        <label class="vm-tier${on(id) ? ' is-on' : ''}" style="--i:${i}">
          <input type="radio" name="vm-mode" value="${id}"${on(id) ? ' checked' : ''}>
          <b>${label}</b>
          <span class="vm-price">Price shown first</span>
          <small>${hint}</small>
        </label>` : `
        <label class="vm-tier${on(id) ? ' is-on' : ''}${id === 'opening' ? ' is-marked' : ''}${n && !ctx.aiReady() ? ' is-off' : ''}" style="--i:${i}">
          <input type="radio" name="vm-mode" value="${id}"${on(id) ? ' checked' : ''}${n && !ctx.aiReady() ? ' disabled' : ''}>
          ${id === 'opening' ? '<em>Suggested</em>' : ''}
          <b>${label}</b>
          <span class="vm-price">${priceOf(n)}</span>
          <small>${hint}</small>
        </label>`).join('')}</div>`;
    }

    function confirmHtml(what, n) {
      return `<div class="vp-confirm" role="group" aria-label="Confirm the price">
        <p>This uses ${shotUsd === null ? `${n} AI ${n === 1 ? 'shot' : 'shots'}` : `about <b>${usd(shotUsd * n)}</b>`} of your Higgsfield credit. The words, voice and moving photos are free.</p>
        <div class="vp-foot"><button type="button" class="secondary-btn" data-vm-back>Back</button><button type="button" class="run-btn" data-vm-go="${what}">${what === 'hook' ? 'Make the new opening' : 'Make my video'}</button></div>
      </div>`;
    }

    function voiceHtml(v) {
      const bad = (v.voice || []).filter((x) => x.ok === false);
      const unchecked = (v.voice || []).some((x) => x.ok === null);
      if (bad.length) {
        return `<p class="vp-warn">${bad.map((x) => `In the ${roleName(x.role)} shot the voice said “${esc(x.heard)}” instead of “${esc(v.lines[x.role])}”.`).join(' ')} Change the words below, or make it again.</p>`;
      }
      return `<p class="vm-ok">${licon('check', 14)} ${unchecked ? 'Voice recorded. It could not be listened back this time, so play it once.' : 'The voice says every line exactly.'}</p>`;
    }

    function madeHtml(v) {
      const l = edits || v.lines;
      const changed = Boolean(edits) && ROLES.some(([r]) => String(edits[r]).trim() !== v.lines[r]);
      const hookN = v.motion && v.motion !== 'photos' ? 1 : 0;
      const isB = v.variantOf && v.changed === 'hook';
      const busy = running();
      return `<div class="vm-made">
        ${voiceHtml(v)}
        <div class="vm-lines">${wordsHtml('vm-edit', l)}</div>
        <div class="vp-foot">
          <button type="button" class="secondary-btn" data-vm-compare>Compare and check</button>
          <button type="button" class="run-btn" data-vm-words${changed && linesOk(edits) && !busy ? '' : ' disabled'}>Make again with these words · Free</button>
        </div>
        ${confirming === 'hook' ? confirmHtml('hook', 1) : `<div class="vm-test">
          <p><b>Try another opening.</b> Only the first 5 seconds change, so you can post both and see which keeps people watching.</p>
          <button type="button" class="secondary-btn" data-vm-hook${busy || (hookN && !ctx.aiReady()) ? ' disabled' : ''}>New opening · ${priceOf(hookN)}</button>
          ${isB && ctx.postId ? (st.testPostId ? '<p class="vm-ok">Video B is on a test post in the same campaign.</p>' : '<button type="button" class="secondary-btn" data-vm-test>Add video B as a test post</button>') : ''}
        </div>`}
      </div>`;
    }

    const makeDisabled = () => Boolean(running()) || !ctx.photo() || !ctx.canMake() || (st.own && !linesOk(st.lines));

    function paint() {
      const v = video();
      const n = aiCount(st.mode);
      const busy = running();
      box.innerHTML = `<div class="vm${first ? ' is-first' : ''}">
        <label class="brief-label" for="vm-idea">What is the video about?
          <input class="brief-input" id="vm-idea" maxlength="300" value="${esc(st.idea)}" placeholder='a few words, e.g. "oily scalp by lunchtime"'>
        </label>
        ${ctx.kindsBox ? '' : tiersHtml()}
        <details class="vm-own"${st.own ? ' open' : ''}><summary>Write the words myself</summary>
          <div class="vm-lines">${wordsHtml('vm-own', st.lines)}</div>
        </details>
        ${confirming === 'make' ? confirmHtml('make', n) : `<div class="vp-foot">
          <button type="button" class="run-btn" id="vm-make"${makeDisabled() ? ' disabled' : ''}>${busy ? `Making${DOTS}` : `Make my video · ${priceOf(n)}`}</button>
        </div>`}
        ${ctx.photo() ? '' : '<p class="vp-warn">Pick your product photo first.</p>'}
        ${v && v.status === 'done' && !busy ? madeHtml(v) : ''}
      </div>`;
      paintKinds();
      first = false;
    }

    function start(body, label) {
      RUNS.start({ ...ctx.runFor, key: makeKey, label, url: '/media/make-video', body: { clientName: ctx.client, ...ctx.madeFor(), ...body } });
    }
    function make() {
      const photo = ctx.photo();
      if (!photo) { showToast('Pick your product photo first.', 'error'); return; }
      confirming = '';
      start({ sourceId: photo.id, idea: st.idea.trim(), motion: st.mode, ...(st.own ? { lines: st.lines } : {}) }, 'Making your video');
    }

    RUNS.bind(makeKey, box, {
      busy: () => paint(),
      idle: () => paint(),
      done: async (out) => {
        st.videoId = out.item.id;
        if (out.item.variantOf && out.item.changed === 'hook') st.testPostId = '';
        edits = null;
        persist();
        await ctx.reload();
        ctx.showVideo(out.item.id);
        paint();
        showToast('Your video is ready. Watch it, then compare and check it before using it.', 'success');
      },
      fail: (err) => { paint(); showToast(err.message, 'error'); },
    });

    box.addEventListener('input', (e) => {
      const t = e.target;
      if (t.id === 'vm-idea') { st.idea = t.value; persist(); return; }
      const own = t.dataset.vmOwn; const ed = t.dataset.vmEdit;
      if (!own && !ed) return;
      const v = video();
      if (own) { st.lines[own] = t.value; persist(); } else if (v) { edits = { ...(edits || v.lines), [ed]: t.value }; }
      const c = box.querySelector(`[data-count="${own ? `vm-own-${own}` : `vm-edit-${ed}`}"]`);
      const n = count(t.value);
      if (c) { c.textContent = `${n}/${MAX_WORDS} words`; c.classList.toggle('is-over', n > MAX_WORDS); }
      if (own) { const go = box.querySelector('#vm-make'); if (go) go.disabled = makeDisabled(); }
      if (ed && v) { const go = box.querySelector('[data-vm-words]'); if (go) go.disabled = Boolean(running()) || !linesOk(edits) || !ROLES.some(([r]) => String(edits[r]).trim() !== v.lines[r]); }
    });
    const pickKind = (e) => {
      if (e.target.name !== 'vm-mode') return;
      if (e.target.value === 'film') { if (ctx.onKind) ctx.onKind('film'); paintKinds(); return; }
      st.mode = e.target.value; confirming = ''; persist();
      if (ctx.onKind) ctx.onKind('plan');
      paint();
    };
    box.addEventListener('change', pickKind);
    if (ctx.kindsBox) ctx.kindsBox.addEventListener('change', pickKind);
    function paintKinds() { if (ctx.kindsBox) ctx.kindsBox.innerHTML = tiersHtml(); }
    box.addEventListener('toggle', (e) => {
      if (!e.target.classList || !e.target.classList.contains('vm-own')) return;
      st.own = e.target.open;
      persist();
      const go = box.querySelector('#vm-make');
      if (go) go.disabled = makeDisabled();
    }, true);
    box.addEventListener('click', async (e) => {
      const t = e.target.closest('button');
      if (!t || t.disabled) return;
      if (t.id === 'vm-make') { if (aiCount(st.mode)) { confirming = 'make'; paint(); } else make(); return; }
      if (t.dataset.vmBack !== undefined) { confirming = ''; paint(); return; }
      if (t.dataset.vmGo === 'make') { make(); return; }
      if (t.dataset.vmGo === 'hook') { confirming = ''; start({ from: st.videoId, change: 'hook' }, 'Making a new opening'); return; }
      if (t.dataset.vmHook !== undefined) {
        const v = video();
        if (v && v.motion !== 'photos') { confirming = 'hook'; paint(); } else start({ from: st.videoId, change: 'hook' }, 'Making a new opening');
        return;
      }
      if (t.dataset.vmWords !== undefined) { start({ from: st.videoId, change: 'words', lines: edits }, 'Making it again with your words'); return; }
      if (t.dataset.vmCompare !== undefined) { const v = video(); if (v) ctx.compare(v); return; }
      if (t.dataset.vmTest !== undefined) {
        t.disabled = true;
        try {
          const out = await planFetch(`/plan/tasks/${encodeURIComponent(ctx.postId)}/test`, 'POST', { clientName: ctx.client, media: st.videoId, changed: 'hook' });
          st.testPostId = out.testId || 'added';
          persist();
          paint();
          showToast('Video B is on a new post in the same campaign. Post both, then compare them after the same number of days.', 'success');
        } catch (err) { t.disabled = false; showToast(err.message, 'error'); }
      }
    });

    persist();
    paint();
    return { paint, paintKinds };
  }

  return { mount, fromCard };
})();
