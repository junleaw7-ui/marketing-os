/* Ad film (ad-film.js on the server, 15 Dec 2026): one idea made into a
 * 15-second film in three versions (openings A, B and C, the same body).
 *
 * Shown in Photos & videos → Video as the "Ad film" choice, and opened there
 * by Make from this on an idea. The steps:
 *   Plan → (Let me choose: Scene, Person, Mood, How it's shown) → Storyboard
 *   → Check & cost (the one stop) → First clip → Three versions.
 * Nothing that costs clip money runs without a click on this panel.
 *
 * Design references from the Component Library (vanilla build of each):
 * - Stepper: the steps along the top, done ones ticked, the current one lit.
 * - Pricing Table: the three ways in, side by side, lifting on hover.
 * - Kanban: the storyboard's shot cards in two lanes (Openings, Body), each
 *   with a drag-free move left or right, redo and remove.
 * - Image grid with staggered entrance for the 4-picture choices.
 */
const AdFilm = (() => {
  const KINDS = [['hero', 'Product hero', 'sparkle', 'Your product up close: texture, light, a hand using it.'], ['model', 'Model shoot', 'shirt', 'A person and your product, like a fashion shoot.'], ['story', 'Mini story', 'clapperboard', 'A tiny everyday story with your product in it.']];
  const WAYS = [['auto', 'Do it for me', 'zap', 'Planned and drawn for you. You check the pictures and the cost before any clip is made.'], ['choose', 'Let me choose', 'layout-grid', 'Pick the scene, the person, the mood and how your product is shown from pictures.'], ['own', 'Change the idea first', 'pencil', 'Write or say what you want to see, then see it as pictures.']];
  const OPTION = { scene: ['Scene', 'map-pin'], person: ['Person', 'user-round'], mood: ['Mood and light', 'palette'], pose: ['How the product is shown', 'sparkle'] };
  // What each choice asks, in the owner's words (20 Dec 2026).
  const ASK = { scene: 'Pick the place', person: 'Pick the person', mood: 'Pick the mood and light', pose: 'Pick how your product is shown' };
  const PRODUCT = [['exact', 'On its own'], ['ai', 'In a hand'], ['none', 'Not in it']];
  const STEPS = [['plan', 'Plan'], ['choose', 'Choose'], ['board', 'Storyboard'], ['stop', 'Check & cost'], ['first', 'First clip'], ['done', 'Three versions']];
  const esc = (s) => escapeHtml(String(s == null ? '' : s));
  const q = () => mediaQ();
  const src = (p) => (p ? `${p.url}?${q()}` : '');
  const ticked = (p) => p && (p.check === 'ok' || p.check === 'real');

  // ctx: { client, postId, hand (the Make sheet's choice), items(), photo(),
  //   reload(), compare(item), runFor, aiReady(), canMake() }
  function mount(box, ctx) {
    const hand = ctx.hand || null;
    const st = { film: null, kind: (hand && hand.kind) || 'hero', way: (hand && hand.way) || 'auto', script: '', extra: null, loading: true, mine: [] };
    const runKey = () => `${ctx.client}|film|${st.film ? st.film.id : `post-${ctx.postId || 'none'}`}`;

    async function load() {
      st.loading = true;
      try {
        const d = await fetchJson(`/films?${q()}`);
        st.extra = d;
        const want = (hand && hand.filmId) || '';
        st.film = d.films.find((f) => f.id === want) || (ctx.postId ? d.films.find((f) => f.postId === ctx.postId) : null) || null;
        st.mine = ctx.postId ? [] : d.films.slice(0, 6);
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
          if (out.film && out.film.stage === 'done') showToast('Your three versions are ready. Watch each, then check it before posting.', 'success');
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
      if (st.way === 'own' && !st.script.trim()) { showToast('Write what you want to see first.', 'error'); return; }
      if (!ctx.postId) { showToast('Open the Ad film from a post or an idea (Posts → Ideas → Make from this).', 'error'); return; }
      run(st.way === 'auto' ? 'Planning and drawing your Ad film' : 'Planning your Ad film', '/films/start', {
        taskId: ctx.postId, kind: st.kind, way: st.way, productId: photo.id, script: st.script, ideaId: hand && hand.idea ? hand.idea.id : '',
      });
    }

    /* ---------- drawing ---------- */
    function stepperHtml(f) {
      const at = f ? (f.stage === 'frames' ? 'board' : f.stage) : 'plan';
      const steps = STEPS.filter(([k]) => k !== 'choose' || (f && f.way === 'choose'));
      const idx = steps.findIndex(([k]) => k === at);
      return `<ol class="af-steps" aria-label="Steps">${steps.map(([k, l], i) => `<li class="${i < idx ? 'is-done' : i === idx ? 'is-on' : ''}"${i === idx ? ' aria-current="step"' : ''}><span>${i < idx ? licon('check', 12) : i + 1}</span>${esc(l)}</li>`).join('')}</ol>`;
    }
    function startHtml() {
      const idea = hand && hand.idea;
      return `
        ${idea ? `<p class="af-idea">${licon('lightbulb', 14)} <b>${esc(idea.title)}</b></p>` : ''}
        <div class="af-label">Kind of film</div>
        <div class="af-kinds" role="radiogroup" aria-label="Kind of film">${KINDS.map(([v, l, ic, d]) => `<button type="button" role="radio" aria-checked="${st.kind === v}" class="af-kind${st.kind === v ? ' is-on' : ''}" data-kind="${v}" title="${esc(d)}">${licon(ic, 15)}<span>${esc(l)}</span></button>`).join('')}</div>
        <div class="af-label">How do you want to make it?</div>
        <div class="af-ways" role="radiogroup" aria-label="How to make it">${WAYS.map(([v, l, ic, d], i) => `<button type="button" role="radio" aria-checked="${st.way === v}" class="af-way${st.way === v ? ' is-on' : ''}" data-way="${v}" style="--i:${i}">${licon(ic, 18)}<b>${esc(l)}</b><small>${esc(d)}</small></button>`).join('')}</div>
        ${st.way === 'own' ? `<label class="brief-label">What you want to see<textarea id="af-script" rows="4" placeholder="e.g. Rain on the window, she touches her frizzy ends, three drops of oil, she walks out calm. End on the bottle.">${esc(st.script)}</textarea></label>` : ''}
        ${ctx.postId ? `<div class="studio-make-row"><button type="button" class="run-btn" data-act="start"${ctx.canMake() ? '' : ' disabled'}>${st.way === 'auto' ? 'Make the pictures' : 'Plan it'}</button></div>`
    : `<div class="af-empty">${licon('clapperboard', 15)} <span>An Ad film is made for a video post.</span> <a class="secondary-btn" href="#/ideas">Pick an idea</a> <a class="link-btn" href="#/posts">Open Posts</a></div>`}
        ${ctx.canMake() ? '' : '<p class="studio-hint">Photos (Gemini) are not set up.</p>'}
        ${keptHtml()}
        ${st.mine.length ? `<div class="af-label">Your films</div><ul class="af-mine">${st.mine.map((f) => `<li><button type="button" class="link-btn" data-open="${esc(f.id)}">${esc(f.topic || f.kindLabel)}</button> <span class="af-muted">${esc(f.kindLabel)} · ${esc((STEPS.find(([k]) => k === (f.stage === 'frames' ? 'board' : f.stage)) || ['', ''])[1])}</span></li>`).join('')}</ul>` : ''}`;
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
    // The picture of a choice already made: one of its options, a saved
    // look or Your model.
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
    // Your picks, after the Component Library's Stepper: done ones with their
    // picture and Change, the one being picked lit, later ones waiting.
    function picksHtml(f) {
      const list = order(f);
      const at = f.stage === 'choose' ? list.indexOf(f.chooseAt) : list.length;
      const canChange = ['choose', 'board'].includes(f.stage) && !f.hooks.concat(f.shots).some((s) => s.pick);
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
      // What the next pictures cost, said on the button (Gemini, about US$0.05 each).
      const n = Math.min(4, Math.max(0, left));
      const price = f.cost && f.cost.pictureUsd ? ` (about ${usd(n * f.cost.pictureUsd)})` : '';
      return `
        ${picksHtml(f)}
        <h3 class="af-h">${licon(ic, 16)} ${esc(ASK[what])} <span class="af-count">${list.indexOf(what) + 1} of ${list.length}</span></h3>
        ${!opts.length && !saved.length && !model ? `<div class="af-blank">${[0, 1, 2, 3].map((i) => `<span style="--i:${i}">${licon(ic, 20)}</span>`).join('')}</div>` : ''}
        <div class="af-grid">
          ${model ? tile(model.pic, model.desc || 'Your model', `data-choose-model="${esc(model.mediaId)}"`, 0, 'Your model') : ''}
          ${saved.map((l, i) => tile(l.pic, l.text, `data-choose-look="${esc(l.id)}" data-text="${esc(l.text)}" data-media="${esc(l.mediaId)}"`, i + 1, 'Your look')).join('')}
          ${opts.map((o, i) => (o.pic ? tile(o.pic, o.text, `data-choose-pic="${esc(o.mediaId)}" data-text="${esc(o.text)}"`, i + 2) : '')).join('')}
        </div>
        ${what === 'person' && opts.length ? '<label class="af-check"><input type="checkbox" id="af-keep-model" checked> Keep the person I pick as Your model (used again in later films)</label>' : ''}
        <div class="studio-make-row">
          ${!opts.length ? `<button type="button" class="run-btn" data-act="options">${licon('layout-grid', 15)} Draw ${n} pictures${price}</button>` : left > 0 ? `<button type="button" class="secondary-btn" data-act="more">${licon('refresh-cw', 15)} Draw ${n} more${price}</button>` : ''}
        </div>
        <div class="af-own">
          <input type="text" id="af-own-text" placeholder="Or say it in your own words" maxlength="200">
          <button type="button" class="secondary-btn" data-act="own-choice">Use my words</button>
          <button type="button" class="link-btn" data-act="skip">Let the AI pick</button>
        </div>`;
    }
    function shotHtml(f, s, i, lane) {
      const p = s.pick;
      const hook = lane === 'open';
      const locked = s.clip || !['board', 'stop', 'frames'].includes(f.stage);
      const cands = (s.candidates || []).filter((c) => !p || c.id !== p.id);
      const e = s.endPic;
      const look = [p, e].find((x) => x && !ticked(x));
      const needs = !s.clip && look;
      const all = p && (!s.wantsEnd || e);
      return `<article class="af-shot${needs ? ' needs' : ''}" data-key="${esc(s.key)}" style="--i:${i}">
        <div class="af-pic${s.wantsEnd && !s.clip ? ' is-two' : ''}">${s.clip ? `<video src="${esc(s.clipUrl)}?${q()}&t=${esc(s.clipAt || 0)}" controls muted loop playsinline preload="metadata"></video>`
    : `${p ? `<img src="${esc(src(p))}" alt="First moment" loading="lazy">` : `<span>${licon('image', 22)}</span>`}${s.wantsEnd ? (e ? `<img src="${esc(src(e))}" alt="Last moment" loading="lazy">` : `<span>${licon('image', 22)}</span>`) : ''}`}
          ${hook ? `<span class="af-letter">${'ABC'[i]}</span>` : `<span class="af-letter n">${i + 1}</span>`}
          ${s.wantsEnd && !s.clip && p ? '<span class="af-when">Start</span><span class="af-when is-end">End</span>' : ''}
        </div>
        ${s.clip ? clipNoteHtml(f, s) : needs ? `<button type="button" class="af-needs" data-check="${esc(look.id)}">${licon('circle-alert', 13)} Check the product${s.wantsEnd && e ? (look === p ? ' (start)' : ' (end)') : ''}</button>` : all ? `<p class="af-ok">${licon('check', 13)} ${p.noProduct ? 'No product in it' : 'Product checked'}</p>` : ''}
        ${needs && look.realNote ? `<p class="af-muted">${esc(look.realNote)}</p>` : ''}
        ${s.why && !s.clip ? `<p class="af-why">${licon('sparkle', 12)} ${esc(s.why)}</p>` : ''}
        ${cands.length && !locked ? `<div class="af-cands">${cands.map((c) => `<button type="button" data-pick="${esc(c.id)}" title="Use this one"><img src="${esc(src(c))}" alt="" loading="lazy"></button>`).join('')}</div>` : ''}
        ${hook ? `<label class="af-mini">On screen (0–2 s)<input type="text" data-field="text" value="${esc(s.text)}" maxlength="120"${locked && f.stage !== 'first' ? ' disabled' : ''}></label>` : ''}
        <label class="af-mini">What we see first<textarea data-field="words" rows="2"${locked ? ' disabled' : ''}>${esc(s.words)}</textarea></label>
        <label class="af-mini">What happens<textarea data-field="motion" rows="2" placeholder="e.g. She presses the pump once"${locked ? ' disabled' : ''}>${esc(s.motion)}</textarea></label>
        <label class="af-mini">Your product<select data-field="product"${locked ? ' disabled' : ''}>${PRODUCT.map(([v, l]) => `<option value="${v}"${s.product === v ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
        ${!s.clip && p && (s.stale || (s.wantsEnd && !e)) ? '<p class="af-muted">Changed: draw it again to see it.</p>' : ''}
        ${locked ? '' : `<div class="af-tools">
          ${['stop', 'frames'].includes(f.stage) || p ? `<button type="button" class="icon-btn" data-redo title="Draw again">${licon('refresh-cw', 14)}</button>` : ''}
          ${hook ? '' : `<button type="button" class="icon-btn" data-move="up" title="Move earlier">${licon('chevron-left', 14)}</button><button type="button" class="icon-btn" data-move="down" title="Move later">${licon('chevron-right', 14)}</button><button type="button" class="icon-btn" data-drop title="Take out">${licon('trash-2', 14)}</button>`}
        </div>`}
      </article>`;
    }
    // Under a clip: what Gemini saw in it, and making it again (one clip's price).
    function clipNoteHtml(f, s) {
      const k = s.clipCheck;
      const bad = k && (!k.moves || !k.label);
      const note = !k ? '' : bad ? `<p class="af-warn">${licon('circle-alert', 13)} ${esc(!k.moves ? 'Little movement' : 'Look at the label')}${k.note ? `: ${esc(k.note)}` : ''}</p>` : `<p class="af-ok">${licon('check', 13)} It moves and the product looks right</p>`;
      const price = f.cost.rateUsd ? ` (about ${usd(f.cost.firstUsd)})` : '';
      return `${note}<button type="button" class="link-btn af-again" data-clip-again>${licon('refresh-cw', 13)} Make this clip again${price}</button>`;
    }
    // Who makes the clips: each with its price and where the money comes from.
    function engineHtml(f) {
      const list = f.cost.engines || [];
      if (list.length < 2) return '';
      const n = f.cost.left * 3;
      return `<div class="af-label">Who makes the clips</div>
        <div class="af-kinds" role="radiogroup" aria-label="Who makes the clips">${list.map((e) => `<button type="button" role="radio" aria-checked="${f.cost.engine === e.id}" class="af-kind${f.cost.engine === e.id ? ' is-on' : ''}" data-engine="${esc(e.id)}"${e.ready ? '' : ' disabled'}><span>${esc(e.label)} <small class="af-muted">${e.ready ? `about ${usd(n * e.rateUsd)} of ${esc(e.pays)}` : 'not set up'}</small></span></button>`).join('')}</div>`;
    }
    function boardHtml(f) {
      const picks = f.way === 'choose' && ['board', 'frames'].includes(f.stage) ? picksHtml(f) : '';
      const todo = f.hooks.concat(f.shots).filter((s) => !s.clip && (!s.pick || s.stale || (s.wantsEnd && !s.endPic)));
      const drawing = f.stage === 'board' || todo.length;
      // Pictures the button will draw (a first and a last moment a shot), with their price.
      const n = todo.reduce((k, s) => k + 1 + (s.wantsEnd ? 1 : 0), 0);
      const price = n && f.cost && f.cost.pictureUsd ? ` (about ${usd(n * f.cost.pictureUsd)})` : '';
      // How the product is drawn: Natural (the AI draws it in the scene's
      // light) or Exact label (the real photo pasted in). 20 Dec 2026.
      const looks = [['natural', 'Natural', 'drawn in the scene\'s light'], ['exact', 'Exact label', 'your photo pasted in']];
      const lookHtml = ['board', 'stop'].includes(f.stage) && !f.hooks.concat(f.shots).some((s) => s.clip) ? `<div class="af-label">Your product</div>
        <div class="af-kinds af-look" role="radiogroup" aria-label="Your product">${looks.map(([v, l, d]) => `<button type="button" role="radio" aria-checked="${f.productLook === v}" class="af-kind${f.productLook === v ? ' is-on' : ''}" data-look="${v}"><span>${esc(l)} <small class="af-muted">${esc(d)}</small></span></button>`).join('')}</div>` : '';
      return `${picks}${lookHtml}
        ${f.angle ? `<p class="af-angle">${licon('target', 14)} ${esc(f.angle)}</p>` : ''}
        <div class="af-lane"><h4>Openings <span class="af-muted">one for each version</span></h4><div class="af-row">${f.hooks.map((s, i) => shotHtml(f, s, i, 'open')).join('')}</div></div>
        <div class="af-lane"><h4>Body <span class="af-muted">the same in all three</span></h4><div class="af-row">${f.shots.map((s, i) => shotHtml(f, s, i, 'body')).join('')}
          ${['board', 'stop'].includes(f.stage) && f.shots.length < 5 && !f.shots.some((s) => s.clip) ? `<div class="af-add"><textarea id="af-add" rows="3" placeholder="Add a shot: what we see"></textarea><button type="button" class="secondary-btn" data-act="add">${licon('plus', 14)} Add</button></div>` : ''}
        </div></div>
        ${drawing && ['board', 'stop'].includes(f.stage) ? `<div class="studio-make-row"><button type="button" class="run-btn" data-act="frames">${licon('image', 15)} ${f.stage === 'board' ? 'Draw the pictures' : 'Draw the changed shots'}${price}</button></div>` : ''}`;
    }
    // Pictures still to check, in film order (openings, then the body; start before end).
    function uncheckedIds(f) {
      return f.hooks.concat(f.shots).filter((s) => !s.clip).flatMap((s) => [s.pick, s.endPic]).filter((p) => p && !ticked(p)).map((p) => p.id);
    }
    // Every unchecked picture in the compare window, one after another
    // (the same window Home's Check AI work uses), then back here.
    async function checkAll() {
      await ctx.reload();
      const list = uncheckedIds(st.film).map((id) => ctx.items().find((i) => i.id === id)).filter(Boolean);
      if (!list.length) { showToast('That picture is not in your photos any more.', 'error'); return; }
      const finish = async () => { await ctx.reload(); refresh(); };
      const show = (i) => {
        if (i >= list.length) { finish(); return; }
        const next = () => show(i + 1);
        ctx.compare(list[i], list.length > 1 ? { at: i + 1, of: list.length, onSkip: next, onClose: finish, next } : null);
      };
      show(0);
    }
    function stopHtml(f) {
      const c = f.cost;
      const owner = typeof isOwner !== 'function' || isOwner();
      const blocked = c.over && !owner;
      const eng = (c.engines || []).find((e) => e.id === c.engine);
      const ready = eng ? eng.ready : ctx.aiReady();
      const why = f.missing ? 'Every shot needs its first and last picture.' : f.unchecked ? `Check the product on ${f.unchecked} ${f.unchecked === 1 ? 'picture' : 'pictures'} first.` : '';
      const toCheck = uncheckedIds(f);
      return `<div class="af-stop">
        <div class="af-cost">
          <div><span class="af-big">${c.rateUsd ? `about ${usd(c.usd)}` : `${c.clips} clips`}</span><span class="af-muted">${c.clips} clips × 3 s${c.rateUsd ? ` at ${usd(c.rateUsd)} a second` : ''}${c.pictures ? `, after ${c.pictures} pictures (about ${usd(c.picturesUsd)}, already used)` : ''}</span></div>
          <div><span class="af-big">${usd(c.limitUsd)}</span><span class="af-muted">limit a video${owner ? ' (Settings → AI videos)' : ''}</span></div>
          <div><span class="af-big">${f.unchecked + f.missing || licon('check', 22)}</span><span class="af-muted">${f.unchecked + f.missing ? 'pictures still to check' : 'every picture checked'}</span></div>
        </div>
        ${c.over ? `<p class="af-warn">${licon('circle-alert', 14)} This is over the limit.${owner ? ' You are the owner, so you can still make it.' : ' Only the owner can make it: ask them, or take out a shot.'}</p>` : ''}
        ${engineHtml(f)}
        ${soundHtml(f)}
        ${why ? `<div class="af-warn af-todo"><span>${licon('circle-alert', 14)} ${esc(why)}</span>${toCheck.length && !f.missing ? `<button type="button" class="run-btn" data-act="check-all">${licon('eye', 15)} ${toCheck.length === 1 ? 'Check it now' : `Check them one by one (${toCheck.length})`}</button>` : ''}</div>` : ''}
        ${f.stage === 'first' ? `
          <div class="af-first"><video src="${esc(f.hooks[0].clipUrl)}?${q()}" controls playsinline preload="metadata"></video>
          <div><b>Your first clip</b><p class="af-muted">Opening A, as it will move. If it looks right, make the other ${c.left} clips.</p>
          <button type="button" class="run-btn" data-act="rest"${why || blocked || !ready ? ' disabled' : ''}>${licon('clapperboard', 15)} Make the rest${c.rateUsd ? ` (about ${usd(c.leftUsd)})` : ''}</button>
          ${clipNoteHtml(f, { ...f.hooks[0] }).replace('data-clip-again', 'data-clip-again="h0"')}</div></div>`
    : `<div class="studio-make-row"><button type="button" class="run-btn" data-act="first"${why || blocked || !ready ? ' disabled' : ''}>${licon('video', 15)} Make first clip${c.rateUsd ? ` (about ${usd(c.firstUsd)})` : ''}</button></div>`}
        ${ready ? '' : '<p class="studio-hint">This maker is not set up on this computer.</p>'}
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
        <p class="af-muted">${logo ? `${licon('check', 13)} Your logo gets its own last screen, 2 seconds.` : `${licon('image', 13)} No logo yet: <a href="#/brand">add one on Brand profile</a> to end each version with it.`}</p>`;
    }
    function doneHtml(f) {
      return `<div class="af-versions">${f.versions.map((v, i) => `<figure class="af-ver" style="--i:${i}">
          ${v.video ? `<video src="${esc(v.video.url)}?${q()}" controls playsinline preload="metadata"></video>` : '<div class="af-pic"></div>'}
          <figcaption><span class="af-letter">${esc(v.label)}</span> “${esc(v.hook)}”</figcaption>
          ${v.video ? (ticked(v.video) ? `<p class="af-ok">${licon('check', 13)} Checked</p>` : `<button type="button" class="af-needs" data-check="${esc(v.video.id)}">${licon('circle-alert', 13)} Check the product</button>`) : ''}
          <p class="af-muted">${v.label === 'A' ? 'On this post' : v.postId ? `Test post ${esc(v.label)}` : ''}</p>
        </figure>`).join('')}</div>
        <p class="af-muted">${licon('chart-column', 13)} Post all three on the same days. What to do next compares them after 3 days.</p>
        <div class="studio-make-row">
          <a class="secondary-btn" href="${esc(fu('zip'))}?${q()}" download>${licon('download', 15)} Clips for CapCut</a>
          <button type="button" class="secondary-btn" data-act="join">${licon('layers', 15)} Join again</button>
          <label class="af-mini af-inline">Next episode from<select id="af-next">${f.versions.map((v) => `<option value="${esc(v.label)}">opening ${esc(v.label)}</option>`).join('')}</select></label>
          <button type="button" class="run-btn" data-act="next">${licon('clapperboard', 15)} Make next episode</button>
        </div>
        <details class="af-more"><summary>Music and logo for Join again</summary>${soundHtml(f)}</details>`;
    }

    function paint() {
      if (!box.isConnected) return;
      const f = st.film;
      const busy = RUNS.running(runKey());
      if (st.loading) { box.innerHTML = '<div class="loading-state">Loading…</div>'; return; }
      let body = '';
      if (!f) body = startHtml();
      else if (f.stage === 'choose') body = chooseHtml(f);
      else if (f.stage === 'done') body = `${doneHtml(f)}${boardHtml(f)}`;
      else body = `${boardHtml(f)}${['stop', 'first'].includes(f.stage) ? stopHtml(f) : ''}`;
      box.innerHTML = `<div class="af">
        ${stepperHtml(f)}
        ${f ? `<div class="af-top"><b>${esc(f.kindLabel)}${f.episode > 1 ? ` · episode ${f.episode}` : ''}</b>${f.topic ? ` <span class="af-muted">${esc(f.topic)}</span>` : ''}<button type="button" class="link-btn" data-act="new">Start another</button></div>` : ''}
        ${f && f.smallPhoto && f.stage !== 'done' ? `<p class="af-warn">${licon('circle-alert', 14)} Your product photo is small (${esc(f.smallPhoto)}), so its label will look blurry. A new phone photo of the product gives a sharper film.</p>` : ''}
        ${f && f.error ? `<p class="af-warn">${licon('circle-alert', 14)} ${esc(f.error)}</p>` : ''}
        ${busy ? `<div class="loading-state">${esc(busy.label || 'Working')}${DOTS}</div>${RUNS.stepsHtml(busy)}` : ''}
        <div class="af-body${busy ? ' is-busy' : ''}">${body}</div>
      </div>`;
    }

    /* ---------- actions ---------- */
    box.addEventListener('click', async (e) => {
      const t = e.target.closest('button, [data-act]');
      if (!t || t.disabled || RUNS.running(runKey())) return;
      const f = st.film;
      const shot = t.closest('[data-key]');
      const key = shot && shot.dataset.key;
      if (t.dataset.kind) { st.kind = t.dataset.kind; paint(); return; }
      if (t.dataset.way) { st.way = t.dataset.way; paint(); return; }
      if (t.dataset.open) { st.film = (st.extra.films || []).find((x) => x.id === t.dataset.open) || null; bindRun(); paint(); return; }
      if (t.dataset.check) {
        await ctx.reload();
        const item = ctx.items().find((i) => i.id === t.dataset.check);
        if (item) ctx.compare(item); else showToast('That picture is not in your photos any more.', 'error');
        return;
      }
      if (t.dataset.unlook) {
        try { st.extra.looks = await postDashboard(`/films/looks/${encodeURIComponent(t.dataset.unlook)}/delete`, { clientName: ctx.client }); paint(); } catch (err) { showToast(err.message, 'error'); }
        return;
      }
      if (t.dataset.pick && key) { call(fu('pick'), { key, mediaId: t.dataset.pick }); return; }
      if (t.hasAttribute('data-redo') && key) { run('Drawing the shot again', fu('redo'), { key }); return; }
      if (t.hasAttribute('data-clip-again')) { run('Making the clip again', fu('clip-again'), { key: t.dataset.clipAgain || key }); return; }
      if (t.dataset.look) { if (t.dataset.look !== f.productLook) call(fu('product-look'), { look: t.dataset.look }); return; }
      if (t.dataset.again) { call(fu('again'), { what: t.dataset.again }); return; }
      if (t.dataset.engine) { call(fu('engine'), { engine: t.dataset.engine }); return; }
      if (t.dataset.move && key) { call(fu('move'), { key, dir: t.dataset.move }); return; }
      if (t.hasAttribute('data-drop') && key) { call(fu('drop'), { key }); return; }
      if (t.dataset.choosePic || t.dataset.chooseLook) {
        const keep = f.chooseAt === 'person' && box.querySelector('#af-keep-model') && box.querySelector('#af-keep-model').checked;
        const mediaId = t.dataset.choosePic || t.dataset.media;
        const out = await call(fu('choose'), { what: f.chooseAt, text: t.dataset.text || '', mediaId });
        if (out && keep && t.dataset.choosePic) {
          RUNS.start({ ...ctx.runFor, key: `${ctx.client}|film-model`, label: 'Making Your model (front, side, back)', url: '/films/model', body: { clientName: ctx.client, fromId: mediaId } });
        }
        return;
      }
      if (t.dataset.chooseModel) { call(fu('choose'), { what: 'person', text: '', mediaId: t.dataset.chooseModel }); return; }
      switch (t.dataset.act) {
        case 'start': startFilm(); break;
        case 'new': st.film = null; if (hand) { hand.filmId = ''; hand.started = true; } bindRun(); paint(); break;
        case 'options': run(`Drawing 4 ${OPTION[f.chooseAt][0].toLowerCase()} pictures`, fu('options'), { what: f.chooseAt }); break;
        case 'more': run(`Drawing 4 more ${OPTION[f.chooseAt][0].toLowerCase()} pictures`, fu('options'), { what: f.chooseAt, more: true }); break;
        case 'own-choice': {
          const text = box.querySelector('#af-own-text').value.trim();
          if (!text) { showToast('Type what you want first.', 'error'); return; }
          call(fu('choose'), { what: f.chooseAt, text });
          break;
        }
        case 'skip': call(fu('choose'), { what: f.chooseAt, skip: true }); break;
        case 'check-all': checkAll(); break;
        case 'frames': run('Drawing your storyboard', fu('frames')); break;
        case 'add': {
          const words = box.querySelector('#af-add').value.trim();
          if (!words) { showToast('Say what the shot shows.', 'error'); return; }
          call(fu('add'), { words });
          break;
        }
        case 'first': run('Making your first clip', fu('first')); break;
        case 'rest': run('Making the rest of your Ad film', fu('rest')); break;
        case 'join': run('Joining your three versions again', fu('join')); break;
        case 'next': run('Planning and drawing the next episode', fu('next'), { label: box.querySelector('#af-next').value }); break;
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
        return;
      }
      const field = t.dataset.field;
      const shot = t.closest('[data-key]');
      if (field && shot && st.film) call(fu('shot'), { key: shot.dataset.key, [field]: t.value });
    });

    load();
    // The studio repaints after a check or a reload: read the film again,
    // at most every 3 seconds.
    let last = 0;
    return { paint: () => { if (st.film && Date.now() - last > 3000) { last = Date.now(); refresh(); } } };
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
      <label class="af-mini">Most for one Ad film's clips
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
