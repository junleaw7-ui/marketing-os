/* Ad film (ad-film.js on the server, 15 Dec 2026): one idea made into a
 * 15-second film, opened in a video post's Video step.
 *
 * Since 21 Dec 2026 (the owner's choice) the steps are How → Opening (three
 * sketches drawn small on one picture; one is picked) → Storyboard (the
 * opening, the shots and a free end screen) → First clip → Done, and there is
 * one film; another opening is optional at the end and becomes a test post.
 * Each step has one chat box (chat-box.js: + for a photo or screenshot, the
 * microphone inside) whose Generate shows the cost now and after the change.
 * There is no product check: the owner watches the pictures and the clips.
 * Clips come from Higgsfield (Kling 4.0). Nothing that costs clip money runs
 * without a click on this panel.
 */
const AdFilm = (() => {
  const KINDS = [['hero', 'Product hero', 'sparkle', 'Your product up close: texture, light, a hand using it.'], ['model', 'Model shoot', 'shirt', 'A person and your product, like a fashion shoot.'], ['story', 'Mini story', 'clapperboard', 'A tiny everyday story with your product in it.']];
  // Two ways in (21 Dec 2026): the film's idea is written in the box either way.
  const WAYS = [['auto', 'Do it for me', 'zap', 'The AI picks the opening, place and person. You see the pictures and the price before any clip is made.'], ['choose', 'Let me choose', 'layout-grid', 'Pick the place, the person and the opening from pictures, one question at a time.']];
  const OPTION = { scene: ['Scene', 'map-pin'], person: ['Person', 'user-round'], mood: ['Mood and light', 'palette'], pose: ['How the product is shown', 'sparkle'] };
  // What each choice asks, in the owner's words (20 Dec 2026).
  const ASK = { scene: 'Pick the place', person: 'Pick the person', mood: 'Pick the mood and light', pose: 'Pick how your product is shown' };
  const STEPS = [['how', 'How'], ['opening', 'Opening'], ['board', 'Storyboard'], ['first', 'First clip'], ['done', 'Done']];
  const esc = (s) => escapeHtml(String(s == null ? '' : s));
  const q = () => mediaQ();
  const src = (p) => (p ? `${p.url}?${q()}` : '');
  const sketchSrc = (h) => (h && h.sketch ? `${h.sketch}&${q()}` : '');
  const stepOf = (f) => (!f || f.stage === 'choose' ? 'how' : f.stage === 'opening' ? 'opening' : ['board', 'frames', 'stop'].includes(f.stage) ? 'board' : f.stage);
  const money = (n) => (Number.isFinite(n) ? `about ${usd(n)}` : '');

  // ctx: { client, postId, hand (the Make sheet's choice), items(), photo(),
  //   reload(), runFor, aiReady(), canMake() }
  function mount(box, ctx) {
    const hand = ctx.hand || null;
    const st = { film: null, kind: (hand && hand.kind) || 'hero', way: (hand && hand.way === 'choose') ? 'choose' : 'auto', script: (hand && hand.idea && (hand.idea.angle || hand.idea.title)) || '', extra: null, loading: true, pickKey: '', changeKey: '', shotKey: '', boxText: '' };
    const runKey = () => `${ctx.client}|film|${st.film ? st.film.id : `post-${ctx.postId || 'none'}`}`;
    let chat = null;

    async function load() {
      st.loading = true;
      try {
        const d = await fetchJson(`/films?${q()}`);
        st.extra = d;
        const want = (hand && hand.filmId) || '';
        st.film = d.films.find((f) => f.id === want) || (ctx.postId ? d.films.find((f) => f.postId === ctx.postId) : null) || null;
      } catch (e) { st.extra = null; }
      st.loading = false;
      bindRun();
      paint();
      if (hand && !hand.started && !st.film && hand.way === 'auto') { hand.started = true; startFilm(); }
    }
    async function refresh() {
      if (!st.film) return load();
      try { st.film = await fetchJson(`/films/${encodeURIComponent(st.film.id)}?${q()}`); } catch (e) { /* keep what is shown */ }
      paint();
    }
    function run(label, url, body = {}) {
      RUNS.start({ ...ctx.runFor, key: runKey(), label, url, body: { clientName: ctx.client, ...body } });
      st.boxText = '';
      paint();
    }
    function bindRun() {
      RUNS.bind(runKey(), box, {
        busy: () => paint(),
        idle: () => paint(),
        done: async (out) => {
          if (out.film) { st.film = out.film; if (hand) hand.filmId = out.film.id; }
          if (out.films) { st.film = out.films[0] || st.film; }
          bindRun();
          await ctx.reload();
          paint();
          if (out.film && out.film.stage === 'done') showToast('Your video is on the post. Watch it before posting.', 'success');
          else if (out.film && out.film.stage === 'first') showToast('Your first clip is ready. Watch it before making the rest.', 'success');
        },
        fail: (err) => { paint(); showToast(err.message, 'error'); refresh(); },
      });
    }
    async function call(url, body = {}) {
      try {
        const out = await postDashboard(url, { clientName: ctx.client, ...body });
        if (out.film) st.film = out.film;
        paint();
        return out;
      } catch (e) { showToast(e.message, 'error'); return null; }
    }
    const fu = (p) => `/films/${encodeURIComponent(st.film.id)}/${p}`;

    function startFilm() {
      const photo = ctx.photo();
      if (!photo) { showToast('Add a photo of your product first.', 'error'); return; }
      if (!ctx.postId) { showToast('Open the video maker from a post or an idea (Posts → Ideas → Make from this).', 'error'); return; }
      run(st.way === 'auto' ? 'Planning your video and sketching three openings' : 'Planning your video', '/films/start', {
        taskId: ctx.postId, kind: st.kind, way: st.way, productId: photo.id, script: st.script, ideaId: hand && hand.idea ? hand.idea.id : '',
      });
    }

    /* ---------- what it costs, now and after a change ---------- */
    const total = (f) => (f ? (f.cost.picturesUsd || 0) + (f.cost.usd || 0) : 0);
    function changeCost(f) {
      const c = f.cost;
      const pic = c.pictureUsd || 0;
      const at = stepOf(f);
      if (at === 'opening') return { usd: pic, what: 'one new sketch' };
      if (at === 'board') {
        const n = st.shotKey ? 1 : f.hooks.filter((h) => h.inUse).length + f.shots.length;
        return { usd: n * 2 * pic, what: n === 1 ? 'draws 1 shot again' : `draws ${n} shots again` };
      }
      if (at === 'first') return { usd: c.firstUsd || 0, what: 'makes this clip again' };
      if (at === 'done') return { usd: 2 * pic + (c.firstUsd || 0), what: '2 pictures and 1 clip, as a test post' };
      return { usd: 0, what: '' };
    }

    /* ---------- drawing ---------- */
    function stepperHtml(f) {
      const at = stepOf(f);
      const idx = STEPS.findIndex(([k]) => k === at);
      return `<ol class="af-steps" aria-label="Steps">${STEPS.map(([k, l], i) => `<li class="${i < idx ? 'is-done' : i === idx ? 'is-on' : ''}"${i === idx ? ' aria-current="step"' : ''}><span>${i < idx ? licon('check', 12) : i + 1}</span>${esc(l)}</li>`).join('')}</ol>`;
    }
    // The one chat box of a step. Generate, with the cost now and after,
    // shows only once something is written or a picture is added.
    function chatHtml(f, { label = '', placeholder = '' } = {}) {
      const has = Boolean(st.boxText.trim());
      const c = changeCost(f);
      return `<div class="af-chat">
        ${CHATBOX.html({ id: 'af', label, placeholder, value: st.boxText })}
        <div class="af-go"${has ? '' : ' hidden'}>
          ${c.usd ? `<p class="cbx-cost">Estimated cost: <b>${esc(money(total(f)))}</b> <span aria-hidden="true">→</span> after this change: <b>${esc(money(total(f) + c.usd))}</b> <span class="af-muted">(${esc(c.what)})</span></p>` : ''}
          <button type="button" class="run-btn cbx-go" data-act="generate">Generate</button>
        </div>
      </div>`;
    }
    function startHtml() {
      const idea = hand && hand.idea;
      return `
        ${idea ? `<p class="af-idea">${licon('lightbulb', 14)} <b>${esc(idea.title)}</b></p>` : ''}
        <div class="af-label">Kind of video</div>
        <div class="af-kinds" role="radiogroup" aria-label="Kind of video">${KINDS.map(([v, l, ic, d]) => `<button type="button" role="radio" aria-checked="${st.kind === v}" class="af-kind${st.kind === v ? ' is-on' : ''}" data-kind="${v}" title="${esc(d)}">${licon(ic, 15)}<span>${esc(l)}</span></button>`).join('')}</div>
        <div class="af-label">How do you want to make it?</div>
        <div class="af-ways" role="radiogroup" aria-label="How to make it">${WAYS.map(([v, l, ic, d], i) => `<button type="button" role="radio" aria-checked="${st.way === v}" class="af-way${st.way === v ? ' is-on' : ''}" data-way="${v}" style="--i:${i}">${licon(ic, 18)}<b>${esc(l)}</b><small>${esc(d)}</small></button>`).join('')}</div>
        <div class="af-idea-box">${CHATBOX.html({ id: 'afs', inputId: 'af-script', label: 'The idea for the video', placeholder: 'e.g. Her ends feel dry by 3pm; the one step after washing', value: st.script, add: false })}</div>
        ${ctx.postId ? `<div class="studio-make-row"><button type="button" class="run-btn" data-act="start"${ctx.canMake() ? '' : ' disabled'}>${st.way === 'auto' ? 'Sketch the openings' : 'Start choosing'}</button></div>`
    : `<div class="af-empty">${licon('clapperboard', 15)} <span>A video is made on a video post.</span> <a class="secondary-btn" href="#/ideas">Pick an idea</a> <a class="link-btn" href="#/posts">Open Posts</a></div>`}
        ${ctx.canMake() ? '' : '<p class="studio-hint">Photos (Gemini) are not set up.</p>'}
        ${keptHtml()}`;
    }
    // Your model and Your looks, kept for every film; each can be removed.
    function keptHtml() {
      const lk = st.extra && st.extra.looks;
      if (!lk || (!lk.model && !lk.looks.length)) return '';
      const one = (p, text, id, tag) => `<figure class="af-kept">${p ? `<img src="${esc(src(p))}" alt="" loading="lazy">` : ''}<figcaption><b>${esc(tag)}</b> ${esc(text)}</figcaption><button type="button" class="icon-btn" data-unlook="${esc(id)}" title="Remove">${licon('x', 13)}</button></figure>`;
      return `<div class="af-label">Your model and looks</div><div class="af-kepts">${lk.model ? one(lk.model.pic, lk.model.desc || '', 'model', 'Your model') : ''}${lk.looks.slice(0, 11).map((l) => one(l.pic, l.text, l.id, OPTION[l.what] ? OPTION[l.what][0] : '')).join('')}</div>`;
    }
    // The choices in order (a Product hero has no person).
    const order = (f) => Object.keys(OPTION).filter((k) => !(f.kind === 'hero' && k === 'person'));
    function pickedPic(f, k) {
      const c = f.choices && f.choices[k];
      if (!c || !c.mediaId) return null;
      const o = (f.options[k] || []).find((x) => x.mediaId === c.mediaId);
      if (o && o.pic) return o.pic;
      const lk = st.extra && st.extra.looks;
      const l = lk && lk.looks.find((x) => x.mediaId === c.mediaId && x.pic);
      if (l) return l.pic;
      if (lk && lk.model && lk.model.mediaId === c.mediaId) return lk.model.pic;
      return f.model && f.model.id === c.mediaId ? f.model : null;
    }
    function picksHtml(f) {
      const list = order(f);
      const at = f.stage === 'choose' ? list.indexOf(f.chooseAt) : list.length;
      const canChange = ['choose', 'opening'].includes(f.stage);
      return `<ol class="af-picks" aria-label="Your picks">${list.map((k, i) => {
        const c = f.choices && f.choices[k];
        const p = i < at ? pickedPic(f, k) : null;
        const state = i < at ? 'is-done' : i === at ? 'is-on' : '';
        const text = i < at ? (c ? c.text || (k === 'person' ? 'Your model' : 'Your picture') : 'The AI picks') : i === at ? 'Pick now' : 'Next';
        return `<li class="${state}"${i === at ? ' aria-current="step"' : ''} style="--i:${i}">
          <span class="af-pick-pic">${p ? `<img src="${esc(src(p))}" alt="" loading="lazy">` : i < at && c ? licon('pencil', 16) : licon(OPTION[k][1], 16)}${i < at ? `<span class="af-pick-tick">${licon('check', 10)}</span>` : ''}</span>
          <span class="af-pick-txt"><b>${esc(OPTION[k][0])}</b><small>${esc(text)}</small></span>
          ${i < at && canChange ? `<button type="button" class="link-btn" data-again="${esc(k)}">Change</button>` : ''}
        </li>`;
      }).join('')}</ol>`;
    }
    function chooseHtml(f) {
      const what = f.chooseAt;
      const [, ic] = OPTION[what];
      const list = order(f);
      const opts = f.options[what] || [];
      const saved = (st.extra && st.extra.looks ? st.extra.looks.looks : []).filter((l) => l.what === what && l.pic).slice(0, 4);
      const model = what === 'person' && st.extra && st.extra.looks && st.extra.looks.model && st.extra.looks.model.pic ? st.extra.looks.model : null;
      const tile = (p, text, data, i, tag = '') => `<button type="button" class="af-opt" ${data} style="--i:${i}"><img src="${esc(src(p))}" alt="" loading="lazy">${tag ? `<span class="af-tag">${esc(tag)}</span>` : ''}<span class="af-cap">${esc(text)}</span></button>`;
      const left = (f.lines[what] || []).length - opts.length;
      const n = Math.min(4, Math.max(0, left));
      const price = f.cost && f.cost.pictureUsd ? ` (${money(n * f.cost.pictureUsd)})` : '';
      return `
        ${picksHtml(f)}
        <h3 class="af-h">${licon(ic, 16)} ${esc(ASK[what])} <span class="af-count">${list.indexOf(what) + 1} of ${list.length}</span></h3>
        ${!opts.length && !saved.length && !model ? `<div class="af-blank">${[0, 1, 2, 3].map((i) => `<span style="--i:${i}">${licon(ic, 20)}</span>`).join('')}</div>` : ''}
        <div class="af-grid">
          ${model ? tile(model.pic, model.desc || 'Your model', `data-choose-model="${esc(model.mediaId)}"`, 0, 'Your model') : ''}
          ${saved.map((l, i) => tile(l.pic, l.text, `data-choose-look="${esc(l.id)}" data-text="${esc(l.text)}" data-media="${esc(l.mediaId)}"`, i + 1, 'Your look')).join('')}
          ${opts.map((o, i) => (o.pic ? tile(o.pic, o.text, `data-choose-pic="${esc(o.mediaId)}" data-text="${esc(o.text)}"`, i + 2) : '')).join('')}
        </div>
        ${what === 'person' && opts.length ? '<label class="af-check"><input type="checkbox" id="af-keep-model" checked> Keep the person I pick as Your model (used again in later videos)</label>' : ''}
        <div class="studio-make-row">
          ${!opts.length ? `<button type="button" class="run-btn" data-act="options">${licon('layout-grid', 15)} Draw ${n} pictures${price}</button>` : left > 0 ? `<button type="button" class="secondary-btn" data-act="more">${licon('refresh-cw', 15)} Draw ${n} more${price}</button>` : ''}
        </div>
        <div class="af-own">
          <input type="text" id="af-own-text" placeholder="Or say it in your own words" maxlength="200">
          <button type="button" class="secondary-btn" data-act="own-choice">Use my words</button>
          <button type="button" class="link-btn" data-act="skip">Let the AI pick</button>
        </div>`;
    }
    // The opening line as it shows on the video: small, no box, in the lower part.
    const capHtml = (text) => (text ? `<span class="af-vcap">${esc(text)}</span>` : '');
    function openingHtml(f) {
      if (!f.hooks.some((h) => h.sketch)) {
        return `${f.way === 'choose' ? picksHtml(f) : ''}<div class="studio-make-row"><button type="button" class="run-btn" data-act="sketches">${licon('image', 15)} Sketch 3 openings (${esc(money(f.cost.pictureUsd || 0))})</button></div>`;
      }
      if (!st.pickKey || !f.hooks.some((h) => h.key === st.pickKey)) st.pickKey = f.hooks[0].key;
      return `${f.way === 'choose' ? picksHtml(f) : ''}
        <h3 class="af-h">Pick the opening <span class="af-muted">sketches, drawn together on one picture</span></h3>
        <div class="afo-grid">${f.hooks.map((h, i) => `<div class="afo-card${h.key === st.pickKey ? ' is-picked' : ''}${h.key === st.changeKey ? ' is-changing' : ''}" style="--i:${i}">
            <button type="button" class="afo-pic" data-pick-open="${esc(h.key)}" aria-label="Pick this opening">${h.sketch ? `<img src="${esc(sketchSrc(h))}" alt="" loading="lazy">` : `<span class="afo-none">${licon('image', 22)}</span>`}${capHtml(h.text)}<span class="afo-tag">sketch</span></button>
            <p class="afo-words">${esc(h.words)}</p>
            <div class="afo-acts">
              <button type="button" class="link-btn" data-pick-open="${esc(h.key)}">${h.key === st.pickKey ? `${licon('check', 13)} Picked` : 'Pick this'}</button>
              <button type="button" class="link-btn" data-change-open="${esc(h.key)}">Change this</button>
            </div>
          </div>`).join('')}</div>
        ${chatHtml(f, { label: st.changeKey ? 'What should change in this opening?' : '', placeholder: "What should change? e.g. she's older, in a kitchen" })}
        <div class="studio-make-row">
          <button type="button" class="run-btn" data-act="use-opening">Use this opening</button>
          <button type="button" class="secondary-btn" data-act="others">Show me 3 others (${esc(money(f.cost.pictureUsd || 0))})</button>
          <button type="button" class="link-btn" data-act="ai-opening">Let the AI pick</button>
        </div>`;
    }
    const shotName = (f, key) => (String(key).startsWith('h') ? 'the opening' : `shot ${f.shots.findIndex((s) => s.key === key) + 2}`);
    function tileHtml(f, s, name, i, isHook) {
      const p = s.pick;
      const on = st.shotKey === s.key;
      const note = String(s.motion || s.words || '').replace(/\.$/, '');
      return `<div class="af-tile${on ? ' is-on' : ''}" data-key="${esc(s.key)}" style="--i:${i}">
        <div class="af-tile-pic">${s.clip ? `<video src="${esc(s.clipUrl)}?${q()}&t=${esc(s.clipAt || 0)}" muted loop playsinline preload="metadata" controls></video>` : p ? `<img src="${esc(src(p))}" alt="" loading="lazy">` : `<span>${licon('image', 20)}</span>`}${isHook && !s.clip ? capHtml(s.text) : ''}</div>
        <span class="af-tile-name"><b>${esc(name)}</b> ${esc(note.length > 70 ? `${note.slice(0, 68)}…` : note)}</span>
        ${s.clip || !['board', 'stop'].includes(f.stage) ? '' : `<button type="button" class="link-btn" data-change-shot="${esc(s.key)}">${on ? 'Change all shots' : 'Change this shot'}</button>`}
      </div>`;
    }
    function boardHtml(f) {
      const hooks = f.hooks.filter((h) => h.inUse);
      const tiles = [...hooks.map((h, i) => tileHtml(f, h, 'Opening', i, true)), ...f.shots.map((s, i) => tileHtml(f, s, String(i + 2), i + hooks.length, false))];
      const logo = st.extra && st.extra.logo;
      tiles.push(`<div class="af-tile is-end" style="--i:${tiles.length}"><div class="af-tile-pic">${logo ? `<img src="${esc(logo)}" alt="">` : `<span>${licon('image', 20)}</span>`}</div><span class="af-tile-name"><b>End</b> ${esc(f.ask || 'your logo and a few words')} · free</span></div>`);
      const todo = [...hooks, ...f.shots].filter((s) => !s.clip && (!s.pick || s.stale || (s.wantsEnd && !s.endPic)));
      return `<h3 class="af-h">Your storyboard <span class="af-muted">the opening, ${f.shots.length} shots and the end screen</span></h3>
        ${f.angle ? `<p class="af-angle">${licon('target', 14)} ${esc(f.angle)}</p>` : ''}
        <div class="af-tiles">${tiles.join('')}</div>
        ${todo.length && ['board', 'stop'].includes(f.stage) ? `<div class="studio-make-row"><button type="button" class="run-btn" data-act="frames">${licon('image', 15)} Draw the pictures (${esc(money(todo.length * 2 * (f.cost.pictureUsd || 0)))})</button></div>` : ''}
        ${['board', 'stop'].includes(f.stage) ? chatHtml(f, { label: st.shotKey ? `Change ${shotName(f, st.shotKey)}` : '', placeholder: st.shotKey ? 'e.g. show the back of the bottle, she smiles' : 'What should change in all shots? e.g. warmer light' }) : ''}
        ${f.stage === 'stop' ? stopHtml(f) : ''}
        <details class="af-more"><summary>Music and the last screen</summary>${soundHtml(f)}</details>`;
    }
    function stopHtml(f) {
      const c = f.cost;
      const owner = typeof isOwner !== 'function' || isOwner();
      const blocked = c.over && !owner;
      const ready = ctx.aiReady();
      return `<div class="af-bar">
          <span>Clips: <b>${esc(money(c.usd))}</b> for ${c.clips} · end screen free</span>
          <button type="button" class="run-btn" data-act="first"${f.missing || blocked || !ready ? ' disabled' : ''}>${licon('video', 15)} Make first clip (${esc(money(c.firstUsd))})</button>
        </div>
        ${c.over ? `<p class="af-warn">${licon('circle-alert', 14)} This is over the limit of ${esc(usd(c.limitUsd))} a video.${owner ? ' You are the owner, so you can still make it.' : ' Only the owner can make it: ask them.'}</p>` : ''}
        ${ready ? '' : '<p class="studio-hint">Higgsfield is not set up on this computer.</p>'}`;
    }
    const firstClip = (f) => f.hooks.find((x) => x.inUse && x.clip) || f.hooks.find((x) => x.clip);
    function firstHtml(f) {
      const h = firstClip(f);
      const k = h && h.clipCheck;
      const owner = typeof isOwner !== 'function' || isOwner();
      return `<div class="af-first">
          ${h ? `<div class="af-video"><video src="${esc(h.clipUrl)}?${q()}&t=${esc(h.clipAt || 0)}" controls playsinline preload="metadata"></video></div>` : ''}
          <div class="af-first-side">
            <h3 class="af-h">Your first clip</h3>
            ${k && k.note ? `<p class="af-muted">${esc(k.note)}</p>` : ''}
            <button type="button" class="run-btn" data-act="rest"${f.cost.over && !owner ? ' disabled' : ''}>${licon('clapperboard', 15)} Make the rest (${esc(money(f.cost.leftUsd))})</button>
            ${chatHtml(f, { label: 'What should change in this clip?', placeholder: 'e.g. move slower, she looks at the camera' })}
          </div>
        </div>`;
    }
    function soundHtml(f) {
      const music = (st.extra && st.extra.music) || [];
      const logo = st.extra && st.extra.logo;
      return `<div class="af-sound">
          <label class="af-mini">Music<select id="af-music">${music.map((m) => `<option value="${esc(m.id)}"${f.music === m.id ? ' selected' : ''}>${esc(m.label)}</option>`).join('')}</select></label>
          ${f.music && f.music !== 'none' ? `<audio controls preload="none" src="/music/${esc(f.music)}/file?${q()}"></audio>` : ''}
          <label class="secondary-btn af-file">${licon('music', 14)} Your own music<input type="file" id="af-music-file" accept=".mp3,.m4a,.wav,audio/*" hidden></label>
        </div>
        <label class="af-mini">Words on the last screen<input type="text" id="af-ask" maxlength="80" value="${esc(f.ask)}" placeholder="e.g. Message us to ask"></label>
        <p class="af-muted">${logo ? `${licon('check', 13)} Your logo gets its own last screen, 2 seconds.` : `${licon('image', 13)} No logo yet: <a href="#/brand">add one on Brand profile</a> to end the video with it.`}</p>`;
    }
    function doneHtml(f) {
      const [a, ...tests] = f.versions;
      return `<div class="af-first">
          ${a && a.video ? `<div class="af-video"><video src="${esc(a.video.url)}?${q()}" controls playsinline preload="metadata"></video></div>` : ''}
          <div class="af-first-side">
            <h3 class="af-h">Your video is on the post</h3>
            ${tests.length ? `<div class="af-tests">${tests.map((v) => `<figure>${v.video ? `<video src="${esc(v.video.url)}?${q()}" controls playsinline preload="metadata"></video>` : ''}<figcaption>Test post: “${esc(v.hook)}”</figcaption></figure>`).join('')}</div><p class="af-muted">${licon('chart-column', 13)} Post them on the same days. What to do next compares them after 3 days.</p>` : ''}
            <div class="studio-make-row">
              <button type="button" class="run-btn" data-act="next">${licon('clapperboard', 15)} Make next episode</button>
              <a class="secondary-btn" href="${esc(fu('zip'))}?${q()}" download>${licon('download', 15)} Clips for CapCut</a>
            </div>
            ${f.spare ? chatHtml(f, { label: 'Try another opening (optional)', placeholder: 'Your idea for it, or add a screenshot of an opening you liked' }) : ''}
            <details class="af-more"><summary>Music and logo</summary>${soundHtml(f)}<button type="button" class="secondary-btn" data-act="join">${licon('layers', 15)} Join again</button></details>
          </div>
        </div>`;
    }

    // Back one step, and a free way forward again while nothing changed
    // (22 Dec 2026, the owner's choice). Not on Done: Change this film is.
    function navHtml(f) {
      if (!f) return '';
      const back = Boolean(f.canBack);
      const label = (STEPS.find(([k]) => k === stepOf({ stage: f.forwardTo })) || [])[1];
      if (!back && !f.forwardTo) return '';
      return `<div class="af-nav">${back ? `<button type="button" class="secondary-btn af-back" data-act="back">${licon('arrow-left', 15)} Back</button>` : ''}${f.forwardTo && label ? `<button type="button" class="link-btn af-fwd" data-act="forward">Back to ${esc(label)} ${licon('arrow-right', 14)}</button>` : ''}</div>`;
    }
    function paint() {
      if (!box.isConnected) return;
      const f = st.film;
      const busy = RUNS.running(runKey());
      if (st.loading) { box.innerHTML = '<div class="loading-state">Loading…</div>'; return; }
      let body = '';
      if (!f) body = startHtml();
      else if (f.stage === 'choose') body = chooseHtml(f);
      else if (f.stage === 'opening') body = openingHtml(f);
      else if (f.stage === 'first') body = firstHtml(f);
      else if (f.stage === 'done') body = doneHtml(f);
      else body = boardHtml(f);
      box.innerHTML = `<div class="af">
        <div class="af-head">${stepperHtml(f)}${f ? `<span class="af-total">Estimated cost: <b>${esc(money(total(f)))}</b></span>` : ''}</div>
        ${f ? `<div class="af-top"><b>${esc(f.kindLabel)}${f.episode > 1 ? ` · episode ${f.episode}` : ''}</b>${f.topic ? ` <span class="af-muted">${esc(f.topic)}</span>` : ''}<button type="button" class="link-btn" data-act="new">Start another</button></div>` : ''}
        ${f && f.smallPhoto && f.stage !== 'done' ? `<p class="af-warn">${licon('circle-alert', 14)} Your product photo is small (${esc(f.smallPhoto)}), so its label will look blurry. A new phone photo of the product gives a sharper film.</p>` : ''}
        ${f && f.error ? `<p class="af-warn">${licon('circle-alert', 14)} ${esc(f.error)}</p>` : ''}
        ${busy ? `<div class="loading-state">${esc(busy.label || 'Working')}${DOTS}</div>${RUNS.stepsHtml(busy)}` : ''}
        ${busy ? '' : navHtml(f)}
        <div class="af-body${busy ? ' is-busy' : ''}">${body}</div>
      </div>`;
      const idea = box.querySelector('.cbx[data-cbx="afs"]');
      if (idea) CHATBOX.wire(idea, { onInput: ({ text }) => { st.script = text; } });
      const cb = box.querySelector('.af-chat');
      chat = cb ? CHATBOX.wire(cb, {
        onInput: ({ text, files }) => {
          st.boxText = text;
          const go = box.querySelector('.af-go');
          if (go) go.hidden = !(text.trim() || files.length);
        },
      }) : null;
    }
    function generate() {
      const f = st.film;
      const note = chat ? chat.value() : st.boxText.trim();
      const files = chat ? chat.files() : [];
      const refId = files[0] ? files[0].id : '';
      if (!note && !refId) { showToast('Say what should change, or add a picture.', 'error'); return; }
      const at = stepOf(f);
      if (at === 'opening') { const key = st.changeKey || st.pickKey; st.changeKey = ''; run('Drawing that opening again', fu('sketch-change'), { key, note, refId }); } else if (at === 'board') run(st.shotKey ? 'Drawing that shot again' : 'Drawing the shots again', fu('change'), { key: st.shotKey, note, refId });
      else if (at === 'first') { const h = firstClip(f); run('Making the clip again', fu('clip-again'), { key: h ? h.key : '', note }); } else if (at === 'done') run('Making another opening', fu('another'), { note, refId });
    }
    const focusBox = () => { const ta = box.querySelector('.cbx-text'); if (ta) ta.focus(); };

    /* ---------- actions ---------- */
    box.addEventListener('click', async (e) => {
      const t = e.target.closest('button, [data-act]');
      if (!t || t.disabled || RUNS.running(runKey())) return;
      if (t.closest('.cbx-box')) return;
      const f = st.film;
      if (t.dataset.kind) { st.kind = t.dataset.kind; paint(); return; }
      if (t.dataset.way) { st.way = t.dataset.way; paint(); return; }
      if (t.dataset.unlook) {
        try { st.extra.looks = await postDashboard(`/films/looks/${encodeURIComponent(t.dataset.unlook)}/delete`, { clientName: ctx.client }); paint(); } catch (err) { showToast(err.message, 'error'); }
        return;
      }
      if (t.dataset.pickOpen) { st.pickKey = t.dataset.pickOpen; st.changeKey = ''; paint(); return; }
      if (t.dataset.changeOpen) { st.changeKey = t.dataset.changeOpen; st.pickKey = t.dataset.changeOpen; paint(); focusBox(); return; }
      if (t.dataset.changeShot) { st.shotKey = st.shotKey === t.dataset.changeShot ? '' : t.dataset.changeShot; paint(); focusBox(); return; }
      if (t.dataset.again) { call(fu('again'), { what: t.dataset.again }); return; }
      const sketchAfter = (out) => { if (out && out.film && out.film.stage === 'opening' && !out.film.hooks.some((h) => h.sketch)) run('Sketching three openings', fu('sketches')); };
      if (t.dataset.choosePic || t.dataset.chooseLook) {
        const keep = f.chooseAt === 'person' && box.querySelector('#af-keep-model') && box.querySelector('#af-keep-model').checked;
        const mediaId = t.dataset.choosePic || t.dataset.media;
        const out = await call(fu('choose'), { what: f.chooseAt, text: t.dataset.text || '', mediaId });
        if (out && keep && t.dataset.choosePic) {
          RUNS.start({ ...ctx.runFor, key: `${ctx.client}|film-model`, label: 'Making Your model (front, side, back)', url: '/films/model', body: { clientName: ctx.client, fromId: mediaId } });
        }
        sketchAfter(out);
        return;
      }
      if (t.dataset.chooseModel) { sketchAfter(await call(fu('choose'), { what: 'person', text: '', mediaId: t.dataset.chooseModel })); return; }
      switch (t.dataset.act) {
        case 'start': startFilm(); break;
        case 'back': st.pickKey = ''; st.changeKey = ''; st.shotKey = ''; call(fu('back')); break;
        case 'forward': call(fu('forward')); break;
        case 'new': st.film = null; if (hand) { hand.filmId = ''; hand.started = true; } bindRun(); paint(); break;
        case 'options': run(`Drawing 4 ${OPTION[f.chooseAt][0].toLowerCase()} pictures`, fu('options'), { what: f.chooseAt }); break;
        case 'more': run(`Drawing 4 more ${OPTION[f.chooseAt][0].toLowerCase()} pictures`, fu('options'), { what: f.chooseAt, more: true }); break;
        case 'own-choice': {
          const text = box.querySelector('#af-own-text').value.trim();
          if (!text) { showToast('Type what you want first.', 'error'); return; }
          sketchAfter(await call(fu('choose'), { what: f.chooseAt, text }));
          break;
        }
        case 'skip': sketchAfter(await call(fu('choose'), { what: f.chooseAt, skip: true })); break;
        case 'sketches': run('Sketching three openings', fu('sketches')); break;
        case 'others': run('Writing and sketching three other openings', fu('openings-again')); break;
        case 'use-opening': run('Drawing your storyboard', fu('opening'), { key: st.pickKey }); break;
        case 'ai-opening': run('Drawing your storyboard', fu('opening'), { key: f.hooks[0].key }); break;
        case 'generate': generate(); break;
        case 'frames': run('Drawing your storyboard', fu('frames')); break;
        case 'first': run('Making your first clip', fu('first')); break;
        case 'rest': run('Making the rest of your video', fu('rest')); break;
        case 'join': run('Joining your video again', fu('join')); break;
        case 'next': run('Planning and drawing the next episode', fu('next'), { label: 'A' }); break;
        default: break;
      }
    });
    box.addEventListener('input', (e) => {
      if (e.target.id === 'af-script') st.script = e.target.value;
    });
    box.addEventListener('change', async (e) => {
      const t = e.target;
      if (t.id === 'af-ask') { call(fu('ask'), { ask: t.value }); return; }
      if (t.id === 'af-music') { call(fu('music'), { music: t.value }); return; }
      if (t.id === 'af-music-file' && t.files[0]) {
        try {
          const base64 = await readFileBase64(t.files[0]);
          const out = await postDashboard('/music/own', { clientName: ctx.client, base64 });
          st.extra.music = out.list;
          await call(fu('music'), { music: 'own' });
          showToast('Your music is saved. Use only music you have the right to use.', 'success');
        } catch (err) { showToast(err.message, 'error'); }
      }
    });

    load();
    // The studio repaints after a reload: read the film again, at most every 3 seconds.
    let last = 0;
    // fresh: a new film for this post (Make a new Ad film); again: back to
    // the post's own film (Change this film). Change the video, 21 Dec 2026.
    return {
      paint: () => { if (st.film && Date.now() - last > 3000) { last = Date.now(); refresh(); } },
      fresh: () => { st.film = null; if (hand) { hand.filmId = ''; hand.started = true; } bindRun(); paint(); },
      again: () => load(),
    };
  }

  return { mount };
})();

/* Settings → AI videos: the most one Ad film's clips may cost. Only the
 * owner changes it (team.js); a worker sees it. */
async function renderFilmLimitCard(box) {
  if (!box) return;
  let d;
  try { d = await fetchJson(`/films/limit?${mediaQ()}`); } catch (e) { box.hidden = true; return; }
  const owner = typeof isOwner !== 'function' || isOwner();
  box.innerHTML = `<h2>AI videos</h2>
    <form class="af-limit" novalidate>
      <label class="af-mini">Most for one video's clips
        <span class="bo-money"><span>US$</span><input type="text" inputmode="decimal" data-no-mic name="limit" value="${escapeHtml(String(d.limitUsd))}"${owner ? '' : ' disabled'}></span></label>
      ${owner ? '<button type="submit" class="secondary-btn">Save</button>' : '<p class="bo-note">Only the owner changes this. Over it, only the owner can make the clips.</p>'}
    </form>`;
  const form = box.querySelector('form');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/films/limit', { method: 'PUT', headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'dashboard' }, body: JSON.stringify({ clientName: state.activeClient, limitUsd: form.limit.value.trim() }) });
      const out = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(out.error || 'Something went wrong.');
      form.limit.value = out.limitUsd;
      showToast('Saved.', 'success');
    } catch (err) { showToast(err.message, 'error'); }
  });
}

/* Brand profile → Logo: the owner's real logo file, put on the last 2
 * seconds of every Ad film. The AI never draws a logo. */
async function renderLogoCard(box) {
  if (!box) return;
  let logo = '';
  try { logo = (await fetchJson(`/films?${mediaQ()}`)).logo || ''; } catch (e) { box.hidden = true; return; }
  const paint = () => {
    box.innerHTML = `<h2>${licon('image', 20)} Logo</h2>
      <div class="af-logo">
        ${logo ? `<img src="${escapeHtml(logo)}&t=${Date.now()}" alt="Your logo">` : `<span class="af-logo-empty">${licon('image', 22)}</span>`}
        <div class="af-logo-acts">
          <label class="secondary-btn af-file">${licon('upload', 14)} ${logo ? 'Change' : 'Add your logo'}<input type="file" accept="image/png,image/jpeg" hidden></label>
          ${logo ? '<button type="button" class="link-btn" data-del>Remove</button>' : ''}
          <p class="af-muted">PNG with a see-through background looks best.</p>
        </div>
      </div>`;
    box.querySelector('input[type=file]').addEventListener('change', async (e) => {
      const f = e.target.files[0];
      if (!f) return;
      try {
        logo = (await postDashboard('/brand/logo', { clientName: state.activeClient, base64: await readFileBase64(f) })).logo;
        paint();
        showToast('Your logo is saved.', 'success');
      } catch (err) { showToast(err.message, 'error'); }
    });
    const del = box.querySelector('[data-del]');
    if (del) del.addEventListener('click', async () => {
      try { logo = (await postDashboard('/brand/logo/delete', { clientName: state.activeClient })).logo; paint(); } catch (err) { showToast(err.message, 'error'); }
    });
  };
  paint();
}
