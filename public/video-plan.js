/* Video plan: a 15-second video in 3 shots of 5 seconds (Hook, Show, Ask),
 * inside Photos & videos (media.js, shot plans).
 *
 * The plan comes from the video-production skill's video_plan card, or the
 * owner writes it here. Nothing is paid for until the owner approves the
 * plan (Use this) and then clicks Make on each AI shot, which shows its
 * price first; a shot the owner films is uploaded instead. When every shot
 * is ready (AI shots checked), Join puts them into one video with each
 * shot's words burned in. A hook test makes only a new Hook shot and joins
 * it with the same Show and Ask, so the two videos differ in one thing.
 *
 * Built after the Component Library: Stepper – Horizontal (the line fills
 * to the step that is done, its tick scales in; the bo-steps styles) and
 * File Upload (a drop zone for each shot the owner films).
 */
const VideoPlan = (() => {
  const ROLES = [['hook', 'Hook', '0–5 s'], ['show', 'Show', '5–10 s'], ['ask', 'Ask', '10–15 s']];
  const MOVES = { push: 'Slow zoom in', orbit: 'Turn around it', ambient: 'Still camera, gentle movement' };
  const STEPS = ['Plan', 'Shots', 'Join', 'Check'];
  const MAX_WORDS = 11;
  const MAX_CLIP_MB = 40;
  const esc = (s) => escapeHtml(String(s == null ? '' : s));
  const count = (s) => String(s || '').trim().split(/\s+/).filter(Boolean).length;
  const storeKey = (client, forWhat) => `mosVideoPlan|${client}|${forWhat}`;
  const load = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  const save = (k, plan) => { try { localStorage.setItem(k, JSON.stringify(plan)); } catch (e) { /* storage blocked: the plan lasts while the page is open */ } };

  const blank = () => ({
    title: '', approved: false, hookB: '', joinedId: '', testHookId: '', testJoinedId: '', testPostId: '',
    shots: ROLES.map(([role], i) => ({ role, maker: i === 1 ? 'owner' : 'ai', picture: '', motion: i === 2 ? 'ambient' : 'push', words: '', mediaId: '' })),
  });
  function fromCard(card) {
    const p = blank();
    p.title = card.title || '';
    p.hookB = card.hook_b || '';
    (card.shots || []).slice(0, 3).forEach((s, i) => Object.assign(p.shots[i], {
      maker: s.maker === 'owner' ? 'owner' : 'ai', picture: s.picture || '', motion: MOVES[s.motion] ? s.motion : p.shots[i].motion, words: s.words || '',
    }));
    return p;
  }

  // ctx: { client, forWhat, card, items(), photo(), reload(), madeFor(),
  //   runFor, showVideo(id), compare(item), canMake(), rateUsd, postId }
  function mount(box, ctx) {
    const key = storeKey(ctx.client, ctx.forWhat);
    // A new plan from a draft replaces an old one that nothing was made for.
    let plan = load(key);
    const fresh = ctx.card ? fromCard(ctx.card) : null;
    if (!plan || (fresh && !plan.approved && !plan.shots.some((s) => s.mediaId))) plan = fresh || plan || blank();
    const shotPrice = ctx.rateUsd ? ctx.rateUsd * 5 : null;
    const joinKey = `${ctx.client}|join|${ctx.forWhat}`;
    const testKey = `${ctx.client}|join-b|${ctx.forWhat}`;
    const busy = new Set(); // shots being started or uploaded
    let confirming = ''; // the shot (or 'b') whose price is being shown

    const item = (id) => (id ? ctx.items().find((i) => i.id === id) || null : null);
    const ready = (i) => Boolean(i && i.file && i.status === 'done' && (i.check === 'real' || i.check === 'ok'));
    const persist = () => save(key, plan);
    const wordsOk = (w) => count(w) > 0 && count(w) <= MAX_WORDS;
    const planOk = () => plan.shots.every((s) => s.picture.trim() && wordsOk(s.words));
    const allReady = () => plan.shots.every((s) => ready(item(s.mediaId)));
    const joined = () => item(plan.joinedId);
    function stepAt() {
      if (!plan.approved) return 0;
      if (!allReady()) return 1;
      const j = joined();
      if (!j) return 2;
      return j.check === 'ok' ? 4 : 3;
    }
    const price = (n) => (shotPrice === null ? '' : ` · about ${usd(shotPrice * n)}`);

    function stepperHtml() {
      const at = stepAt();
      return `<ol class="bo-steps vp-steps">${STEPS.map((label, i) => {
        const done = i < at;
        const now = i === at;
        return `<li class="${done ? 'is-done' : now ? 'is-now' : ''}"${now ? ' aria-current="step"' : ''} style="--i:${i}"><i>${done ? licon('check', 14) : i + 1}</i><span>${label}</span></li>`;
      }).join('')}</ol>`;
    }

    function clipHtml(i) {
      return i && i.file ? `<video class="vp-clip" src="${esc(mediaSrc(i))}" muted loop playsinline preload="metadata"></video>` : '';
    }

    // What can be done with one shot once the plan is approved.
    function actHtml(s, n) {
      const i = item(s.mediaId);
      const role = ROLES[n][1];
      if (busy.has(n)) return `<span class="media-badge making">${s.maker === 'ai' ? 'Starting' : 'Getting your clip ready'}${DOTS}</span>`;
      if (s.maker === 'owner') {
        const drop = `<label class="vp-drop"><input type="file" accept="video/mp4,video/quicktime,.mp4,.mov" data-vp-clip="${n}">${licon('upload', 18)}<span><b>${i ? 'Change your clip' : 'Upload your clip'}</b><small>MP4 or MOV, up to ${MAX_CLIP_MB} MB</small></span></label>`;
        return i ? `<div class="vp-made">${clipHtml(i)}<div class="vp-made-side"><span class="media-badge real">Your clip</span>${drop}</div></div>` : drop;
      }
      if (confirming === n) {
        return `<div class="vp-confirm"><p>Make the ${esc(role)} shot${price(1)} from your Higgsfield balance?</p><div class="studio-row"><button type="button" class="run-btn" data-vp-go="${n}">Make it</button><button type="button" class="secondary-btn" data-vp-back>Not now</button></div></div>`;
      }
      if (!i || i.status === 'failed' || i.status === 'canceled') {
        return `${i && i.error ? `<div class="media-error">${esc(i.error)}</div>` : ''}<button type="button" class="run-btn" data-vp-make="${n}"${ctx.canMake() && ctx.photo() ? '' : ' disabled'}>Make this shot${price(1)}</button>${ctx.photo() ? '' : '<p class="vp-warn">Pick your product photo in step 1 first.</p>'}`;
      }
      const stale = i.speech && i.speech !== s.words.trim().replace(/["“”]/g, '');
      return `<div class="vp-made">${clipHtml(i)}<div class="vp-made-side">${mediaBadge(i)}${i.file ? `<button type="button" class="${i.check === 'ok' ? 'secondary-btn' : 'run-btn'}" data-vp-check="${n}">${i.check === 'ok' ? 'Compare' : 'Compare and check'}</button>` : ''}${mediaMaking(i) ? '' : `<button type="button" class="link-btn" data-vp-make="${n}">Make again${price(1)}</button>`}</div></div>${stale ? '<p class="vp-warn">This clip says the old words. Make it again, or the voice and the subtitle will differ.</p>' : ''}`;
    }

    function shotHtml(s, n) {
      const [, role, time] = ROLES[n];
      const w = count(s.words);
      const lock = plan.approved;
      const maker = ['ai', 'owner'].map((m) => `<label class="studio-pick"><input type="radio" name="vp-maker-${n}" value="${m}"${s.maker === m ? ' checked' : ''}${lock ? ' disabled' : ''}><span>${m === 'ai' ? 'AI' : 'You film it'}</span></label>`).join('');
      return `
        <article class="vp-shot${ready(item(s.mediaId)) ? ' is-ready' : ''}" style="--i:${n}" data-vp-shot="${n}">
          <header class="vp-head"><span class="vp-num">${n + 1}</span><b>${role}</b><small>${time}</small><div class="studio-chips vp-maker" role="radiogroup" aria-label="Who makes the ${role} shot">${maker}</div></header>
          <label class="brief-label">Picture
            <input type="text" class="brief-input" data-vp-field="picture" maxlength="200" value="${esc(s.picture)}"${lock ? ' readonly' : ''} placeholder="${n === 0 ? 'e.g. the bottle on a wooden salon counter' : n === 1 ? 'e.g. your hand pumping the shampoo' : 'e.g. the bottle close up, light on the label'}">
          </label>
          ${s.maker === 'ai' ? `<label class="brief-label">Camera
            <select data-vp-field="motion"${lock ? ' disabled' : ''}>${Object.entries(MOVES).map(([v, l]) => `<option value="${v}"${s.motion === v ? ' selected' : ''}>${l}</option>`).join('')}</select>
          </label>` : ''}
          <label class="brief-label vp-words">Words
            <input type="text" class="brief-input" data-vp-field="words" maxlength="90" value="${esc(s.words)}"${lock ? ' readonly' : ''}>
            <span class="vp-count${w > MAX_WORDS ? ' is-over' : ''}" aria-live="polite">${w}/${MAX_WORDS} words</span>
          </label>
          ${lock ? `<div class="vp-act">${actHtml(s, n)}</div>` : ''}
        </article>`;
    }

    // A test that changes only the hook: a new Hook shot, the same Show and Ask.
    function testHtml() {
      const j = joined();
      if (!j || !j.file) return '';
      const hb = item(plan.testHookId);
      const vb = item(plan.testJoinedId);
      const w = count(plan.hookB);
      let act;
      if (busy.has('b')) act = `<span class="media-badge making">Starting${DOTS}</span>`;
      else if (confirming === 'b') act = `<div class="vp-confirm"><p>Make Hook B${price(1)} from your Higgsfield balance?</p><div class="studio-row"><button type="button" class="run-btn" data-vp-go="b">Make it</button><button type="button" class="secondary-btn" data-vp-back>Not now</button></div></div>`;
      else if (!hb || hb.status === 'failed' || hb.status === 'canceled') act = `<button type="button" class="run-btn" data-vp-make="b"${wordsOk(plan.hookB) && ctx.canMake() && ctx.photo() ? '' : ' disabled'}>Make Hook B${price(1)}</button>`;
      else act = `<div class="vp-made">${clipHtml(hb)}<div class="vp-made-side">${mediaBadge(hb)}${hb.file ? `<button type="button" class="${hb.check === 'ok' ? 'secondary-btn' : 'run-btn'}" data-vp-check="b">${hb.check === 'ok' ? 'Compare' : 'Compare and check'}</button>` : ''}${ready(hb) && !vb ? '<button type="button" class="run-btn" id="vp-join-b">Join video B</button>' : ''}</div></div>`;
      const post = vb && ctx.postId ? (plan.testPostId
        ? '<span class="media-badge ok">Video B is on its own post</span>'
        : `<button type="button" class="secondary-btn" id="vp-test-post"${vb.check === 'ok' ? '' : ' disabled'}>Add video B as a test post</button>${vb.check === 'ok' ? '' : '<p class="vp-warn">Check video B first.</p>'}`) : '';
      return `
        <section class="vp-test">
          <h3>${licon('list-checks', 16)} Test another hook</h3>
          <label class="brief-label vp-words">Hook B
            <input type="text" class="brief-input" id="vp-hookb" maxlength="90" value="${esc(plan.hookB)}"${hb ? ' readonly' : ''}>
            <span class="vp-count${w > MAX_WORDS ? ' is-over' : ''}">${w}/${MAX_WORDS} words</span>
          </label>
          <div class="vp-act">${act}</div>
          ${vb ? `<div class="vp-made">${clipHtml(vb)}<div class="vp-made-side">${mediaBadge(vb)}<button type="button" class="${vb.check === 'ok' ? 'secondary-btn' : 'run-btn'}" data-vp-check="vb">${vb.check === 'ok' ? 'Compare' : 'Compare and check'}</button>${post}</div></div>` : ''}
        </section>`;
    }

    function footHtml() {
      if (!plan.approved) {
        const ai = plan.shots.filter((s) => s.maker === 'ai').length;
        return `<div class="vp-foot"><p class="vp-cost">${ai ? `${ai} AI ${ai === 1 ? 'shot' : 'shots'}${shotPrice === null ? '' : `, about ${usd(shotPrice * ai)}`}` : 'No AI shots'}${ai < 3 ? ` · ${3 - ai} you film` : ''}</p><button type="button" class="run-btn" id="vp-use"${planOk() ? '' : ' disabled'}>Use this plan</button></div>`;
      }
      const j = joined();
      return `<div class="vp-foot"><button type="button" class="link-btn" id="vp-edit">Change the plan</button>${j ? '' : `<button type="button" class="run-btn" id="vp-join"${allReady() ? '' : ' disabled'}>Join into one 15-second video</button>`}${j ? `<button type="button" class="${j.check === 'ok' ? 'secondary-btn' : 'run-btn'}" data-vp-check="joined">${j.check === 'ok' ? 'Compare' : 'Compare and check'}</button>` : ''}</div>`;
    }

    let first = true;
    function paint() {
      box.innerHTML = `
        <div class="vp${first ? ' is-first' : ''}">
          ${stepperHtml()}
          <label class="brief-label">Video name
            <input type="text" class="brief-input" id="vp-title" maxlength="80" value="${esc(plan.title)}" placeholder="e.g. Ginseng shampoo, 15 seconds">
          </label>
          <div class="vp-shots">${plan.shots.map(shotHtml).join('')}</div>
          ${footHtml()}
          ${testHtml()}
        </div>`;
      first = false;
      box.querySelectorAll('.vp-clip').forEach((v) => {
        v.addEventListener('mouseenter', () => v.play().catch(() => {}));
        v.addEventListener('mouseleave', () => { v.pause(); v.currentTime = 0; });
      });
    }

    // Typing: kept as it is typed, the counter and the Use button follow.
    box.addEventListener('input', (e) => {
      const el = e.target;
      if (el.id === 'vp-title') { plan.title = el.value; persist(); return; }
      if (el.id === 'vp-hookb') {
        plan.hookB = el.value;
        persist();
        const c = el.parentElement.querySelector('.vp-count');
        c.textContent = `${count(el.value)}/${MAX_WORDS} words`;
        c.classList.toggle('is-over', count(el.value) > MAX_WORDS);
        const b = box.querySelector('[data-vp-make="b"]');
        if (b) b.disabled = !(wordsOk(plan.hookB) && ctx.canMake() && ctx.photo());
        return;
      }
      const card = el.closest('[data-vp-shot]');
      if (!card || !el.dataset.vpField) return;
      const s = plan.shots[Number(card.dataset.vpShot)];
      s[el.dataset.vpField] = el.value;
      persist();
      if (el.dataset.vpField === 'words') {
        const c = card.querySelector('.vp-count');
        c.textContent = `${count(el.value)}/${MAX_WORDS} words`;
        c.classList.toggle('is-over', count(el.value) > MAX_WORDS);
      }
      const use = box.querySelector('#vp-use');
      if (use) use.disabled = !planOk();
    });
    box.addEventListener('change', (e) => {
      const el = e.target;
      const m = el.name && el.name.match(/^vp-maker-(\d)$/);
      if (m) { plan.shots[Number(m[1])].maker = el.value; persist(); paint(); return; }
      if (el.dataset.vpField === 'motion') { plan.shots[Number(el.closest('[data-vp-shot]').dataset.vpShot)].motion = el.value; persist(); return; }
      if (el.dataset.vpClip !== undefined) upload(Number(el.dataset.vpClip), el.files[0]).finally(() => { el.value = ''; });
    });

    async function upload(n, file) {
      if (!file) return;
      if (file.size > MAX_CLIP_MB * 1024 * 1024) { showToast(`That clip is over ${MAX_CLIP_MB} MB. Film a shorter one (5 seconds is enough).`, 'error'); return; }
      busy.add(n);
      paint();
      try {
        const out = await postDashboard('/media/clip', { clientName: ctx.client, name: file.name.replace(/\.[^.]+$/, ''), base64: await readFileBase64(file), shot: plan.shots[n].role, ...ctx.madeFor() });
        plan.shots[n].mediaId = out.item.id;
        persist();
        await ctx.reload();
        showToast(`Your ${ROLES[n][1]} clip is in.`, 'success');
      } catch (err) { showToast(err.message, 'error'); } finally { busy.delete(n); paint(); }
    }

    // One AI shot: n is 0-2, or 'b' for Hook B.
    async function make(n) {
      const s = n === 'b' ? { ...plan.shots[0], words: plan.hookB } : plan.shots[n];
      const photo = ctx.photo();
      if (!photo) { showToast('Pick your product photo in step 1 first.', 'error'); return; }
      busy.add(n);
      confirming = '';
      paint();
      try {
        const out = await postDashboard('/media/video', { clientName: ctx.client, sourceId: photo.id, motion: s.motion, shot: s.role, speech: s.words, note: s.picture, ...ctx.madeFor() });
        if (n === 'b') plan.testHookId = out.item.id; else plan.shots[n].mediaId = out.item.id;
        persist();
        await ctx.reload();
        showToast('Shot started. It shows here when it is ready, usually in a few minutes.', 'success');
      } catch (err) { showToast(err.message, 'error'); } finally { busy.delete(n); paint(); }
    }

    function join(test) {
      const shots = plan.shots.map((s, n) => ({ mediaId: test && n === 0 ? plan.testHookId : s.mediaId, subtitle: test && n === 0 ? plan.hookB : s.words, shot: s.role }));
      const title = `${plan.title.trim() || 'Video'}${test ? ' (hook B)' : ''}`;
      RUNS.start({
        ...ctx.runFor, key: test ? testKey : joinKey, label: test ? 'Joining video B' : 'Joining your video', url: '/media/join',
        body: { clientName: ctx.client, shots, title, ...ctx.madeFor(), ...(test ? { variantOf: plan.joinedId, changed: 'hook' } : {}) },
      });
    }
    const bindJoin = (k, test) => RUNS.bind(k, box, {
      busy: (run) => { const b = box.querySelector(test ? '#vp-join-b' : '#vp-join'); if (b) { b.disabled = true; b.innerHTML = `Joining${DOTS}`; } },
      idle: () => paint(),
      done: async (out) => {
        if (test) plan.testJoinedId = out.item.id; else plan.joinedId = out.item.id;
        persist();
        await ctx.reload();
        ctx.showVideo(out.item.id);
        showToast('Joined. Watch it, then compare and check it before using it.', 'success');
      },
      fail: (err) => showToast(err.message, 'error'),
    });

    box.addEventListener('click', async (e) => {
      const t = e.target.closest('button');
      if (!t || t.disabled) return;
      if (t.id === 'vp-use') { plan.approved = true; persist(); paint(); return; }
      if (t.id === 'vp-edit') { plan.approved = false; persist(); paint(); return; }
      if (t.id === 'vp-join') { join(false); return; }
      if (t.id === 'vp-join-b') { join(true); return; }
      if (t.id === 'vp-test-post') {
        t.disabled = true;
        try {
          const out = await planFetch(`/plan/tasks/${encodeURIComponent(ctx.postId)}/test`, 'POST', { clientName: ctx.client, media: plan.testJoinedId, changed: 'hook' });
          plan.testPostId = out.testId || 'added';
          persist();
          paint();
          showToast('Video B is on a new post in the same campaign. Post both, then compare them after the same number of days.', 'success');
        } catch (err) { t.disabled = false; showToast(err.message, 'error'); }
        return;
      }
      if (t.dataset.vpBack !== undefined) { confirming = ''; paint(); return; }
      if (t.dataset.vpMake !== undefined) { confirming = t.dataset.vpMake === 'b' ? 'b' : Number(t.dataset.vpMake); paint(); return; }
      if (t.dataset.vpGo !== undefined) { make(t.dataset.vpGo === 'b' ? 'b' : Number(t.dataset.vpGo)); return; }
      if (t.dataset.vpCheck !== undefined) {
        const w = t.dataset.vpCheck;
        const id = w === 'joined' ? plan.joinedId : w === 'b' ? plan.testHookId : w === 'vb' ? plan.testJoinedId : plan.shots[Number(w)].mediaId;
        const i = item(id);
        if (i) ctx.compare(i);
      }
    });

    persist();
    paint();
    bindJoin(joinKey, false);
    bindJoin(testKey, true);
    return { paint, plan: () => plan };
  }

  return { mount, fromCard };
})();
