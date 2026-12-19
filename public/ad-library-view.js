/* A competitor's ad (server: ad-library.js), on Insights → Competitors
 * (competitors-view.js draws the page; this file holds the ad's own windows):
 *   Add an ad   → open their ads on Facebook, copy or record one, save it
 *   one ad      → why it works, the owner's verdict, Make our version
 *   Make our version → photo post or short video, then it is written
 * A saved ad is read by itself (Gemini, then Claude); nothing to press.
 *
 * Design references from the owner's Component Library, rebuilt in plain JS:
 * File Upload (the dashed dropzone with its filled state) and Math Curve
 * Loaders (scLoader while it reads). Design learned from gntrs/swipefile
 * (MIT): verdicts a person sets. */
const ADL = {
  VERDICTS: [['winner', 'Winner'], ['testing', 'Testing'], ['loser', 'Loser'], ['unsure', 'Unsure']],
  ROLE: { hook: 'Hook', problem: 'Problem', show: 'Show', proof: 'Proof', story: 'Story', ask: 'Ask' },
  kind: 'picture', // what Add an ad opens on: a picture or a video
};
const adlQ = () => mediaQ();

/* Facebook Ad Library. Meta gives no way for a program to read Malaysian ads
 * (its API covers political ads, and ads shown in the EU) and forbids copying
 * them by robot. So the real library opens, filtered to Malaysia and the
 * name, and the ad comes back by the person's own hand: a screenshot (Ctrl+V
 * anywhere on the page), a recording of the tab, or the Save button of the
 * Chrome add-on (chrome-addon/). */
const adlSearchUrl = (words) => `https://www.facebook.com/ads/library/?${new URLSearchParams({ active_status: 'active', ad_type: 'all', country: 'MY', q: words, search_type: 'keyword_unordered', media_type: 'all' })}`;
// A name saved with a note in brackets, "Shop (shop.com)", is searched without it.
const adlName = (c) => c.name.replace(/\s*\([^)]*\)\s*$/, '') || c.name;
const ADL_REC = { secs: 120, type: () => (typeof MediaRecorder === 'undefined' || !navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia ? '' : ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4'].find((t) => MediaRecorder.isTypeSupported(t)) || '') };
// A phone has no Ctrl+V: there it is take a screenshot, then choose it.
const adlTouch = () => matchMedia('(pointer: coarse)').matches;
const adlIsVideo = (f) => /^video\//.test(f.type) || /\.(mp4|mov)$/i.test(f.name);
const adlLinkIn = (text) => ((String(text || '').match(/https?:\/\/\S+/) || [])[0] || '');
function adlFromPaste(dt) {
  return { files: [...(dt.files || [])].filter((f) => /^(image|video)\//.test(f.type)), link: adlLinkIn(dt.getData('text')) };
}

// Records the tab the person picks, with its sound, until they press the
// browser's own Stop sharing (or 2 minutes). Gives back the file, or null.
async function adlRecord() {
  let stream;
  try { stream = await navigator.mediaDevices.getDisplayMedia({ video: { displaySurface: 'browser', frameRate: 30 }, audio: true }); } catch (err) {
    if (err.name !== 'NotAllowedError') showToast('This browser could not record the tab.', 'error');
    return null;
  }
  const stop = () => stream.getTracks().forEach((t) => t.stop());
  let rec;
  try { rec = new MediaRecorder(stream, { mimeType: ADL_REC.type(), videoBitsPerSecond: 4e6 }); } catch (err) { stop(); showToast('This browser could not record the tab.', 'error'); return null; }
  const parts = [];
  const title = document.title;
  document.title = '● Recording the ad';
  return new Promise((resolve) => {
    const end = () => { if (rec.state !== 'inactive') rec.stop(); };
    const timer = setTimeout(end, ADL_REC.secs * 1000);
    rec.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); };
    stream.getVideoTracks()[0].addEventListener('ended', end);
    rec.onstop = () => {
      clearTimeout(timer);
      stop();
      document.title = title;
      if (!parts.length) showToast('Nothing was recorded. Try again.', 'error');
      resolve(parts.length ? new File(parts, 'recording.mp4', { type: 'video/mp4' }) : null);
    };
    rec.start(1000);
  });
}

/* ---------- Add an ad ---------- */

// competitors: the followed ones; from: whose ad it most likely is; files or
// link: what was just pasted; attachTo: an ad saved earlier with no picture.
function adlAddDialog({ competitors = [], from = '', files: first = [], link = '', attachTo = null, onDone }) {
  const canRecord = Boolean(ADL_REC.type());
  const who = competitors.find((c) => c.id === from);
  const m = openModal({
    title: attachTo ? 'Add its picture' : 'Add an ad', size: 'md',
    html: `
      <div class="adl-add">
        <ol class="adl-steps">
          ${attachTo ? '' : `<li><b>Find their ad on Facebook</b>
            <form class="adl-find"><input type="search" name="q" value="${who ? escapeHtml(adlName(who)) : ''}" placeholder="Their name, or a word like hair serum" aria-label="Search Facebook ads" autocomplete="off" list="adl-names"><datalist id="adl-names">${competitors.map((c) => `<option value="${escapeHtml(adlName(c))}"></option>`).join('')}</datalist><button type="submit" class="secondary-btn">${brandIcon('facebook', 16)} Open ${licon('arrow-up-right', 14)}</button></form></li>`}
          <li><b>Copy it</b>
            <div class="adl-kinds" role="group" aria-label="What is the ad?"><button type="button" data-kind="picture">It's a picture</button><button type="button" data-kind="video">It's a video</button></div>
            <p data-for="picture">${adlTouch() ? 'Take a screenshot of the ad.' : 'Press <kbd>Win</kbd> <kbd>Shift</kbd> <kbd>S</kbd> and drag over the ad.'}</p>
            <p data-for="video" hidden>${canRecord ? `<button type="button" class="secondary-btn" data-rec>${licon('circle-dot', 15)} Record the tab</button> Play the ad, then press <b>Stop sharing</b>.` : 'Record your screen while the ad plays, then drop the file below.'}</p></li>
          <li><b data-for="picture">${adlTouch() ? 'Come back and add it' : 'Come back and press <kbd>Ctrl</kbd> <kbd>V</kbd>'}</b><b data-for="video" hidden>Check it here</b>
            <label class="adl-drop" tabindex="0">
              <input type="file" class="adl-file" accept="video/mp4,video/quicktime,.mp4,.mov,image/jpeg,image/png,image/webp" multiple>
              <span class="adl-drop-empty">${licon('clipboard', 24)}<span>${adlTouch() ? 'Choose the screenshot or recording' : 'The ad shows here. You can also drop a file.'}</span></span>
            </label>
            <div class="adl-full" hidden></div></li>
        </ol>
        <p class="adl-say" role="alert" hidden></p>
        <div class="adl-last" hidden>
          ${attachTo ? '' : `<label class="sc-form-name">Whose ad<select class="adl-comp"><option value="">Read it from the ad</option>${competitors.map((c) => `<option value="${escapeHtml(c.id)}"${c.id === from ? ' selected' : ''}>${escapeHtml(c.name)}</option>`).join('')}</select></label>`}
          <button type="button" class="run-btn" data-save>Save</button>
        </div>
        ${attachTo ? '' : `<details class="adl-more"${link ? ' open' : ''}><summary>I only have a link</summary><form class="adl-linkform"><input type="url" name="url" value="${escapeHtml(link)}" placeholder="YouTube video or a shop page" aria-label="Link"><button type="submit" class="secondary-btn">Save the link</button></form></details>
        <p class="adl-chrome" hidden><a class="link-btn" href="#/settings" data-chrome>Get a Save button on every ad in Chrome</a></p>`}
      </div>`,
  });
  const $ = (s) => m.body.querySelector(s);
  const drop = $('.adl-drop');
  let files = [];
  let box = null; // the part of a recording to keep
  let url = '';
  const say = (t) => { const p = $('.adl-say'); p.textContent = t || ''; p.hidden = !t; };

  const kind = (k) => {
    ADL.kind = k;
    m.body.querySelectorAll('[data-kind]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.kind === k));
    m.body.querySelectorAll('[data-for]').forEach((x) => { x.hidden = x.dataset.for !== k; });
  };
  m.body.querySelectorAll('[data-kind]').forEach((b) => b.addEventListener('click', () => kind(b.dataset.kind)));

  // A recording takes the place of everything; screenshots add up.
  const take = (list) => {
    const vid = list.find(adlIsVideo);
    files = vid ? [vid] : [...files.filter((f) => !adlIsVideo(f)), ...list.filter((f) => /^image\//.test(f.type))].slice(0, 8);
    box = null;
    if (files.length) kind(vid ? 'video' : 'picture');
    say('');
    show();
  };
  const show = () => {
    const full = $('.adl-full');
    full.hidden = !files.length;
    drop.hidden = Boolean(files.length);
    $('.adl-last').hidden = !files.length;
    full.querySelectorAll('[src]').forEach((x) => URL.revokeObjectURL(x.src));
    full.innerHTML = files.map((f) => {
      const src = URL.createObjectURL(f);
      return adlIsVideo(f)
        ? `<div class="adl-crop"><video src="${src}" muted playsinline loop autoplay></video><i hidden></i></div><p class="adl-crophint">Drag a box around the ad to cut the rest away.</p>`
        : `<img src="${src}" alt="The ad you copied">`;
    }).join('') + `<button type="button" class="link-btn" data-clear>${licon('x', 13)} Start again</button>`;
    full.querySelector('[data-clear]').addEventListener('click', () => { files = []; box = null; show(); });
    const crop = full.querySelector('.adl-crop');
    if (crop) adlCropBox(crop, (b) => { box = b; });
    if (files.length) setTimeout(() => { const b = $('[data-save]'); if (b) b.focus(); }, 60);
  };
  $('.adl-file').addEventListener('change', (e) => { take([...e.target.files]); e.target.value = ''; });
  drop.addEventListener('dragover', (e) => { e.preventDefault(); drop.classList.add('is-over'); });
  drop.addEventListener('dragleave', () => drop.classList.remove('is-over'));
  drop.addEventListener('drop', (e) => { e.preventDefault(); drop.classList.remove('is-over'); take([...e.dataTransfer.files]); });
  const onPaste = (e) => {
    if (!m.body.isConnected) { document.removeEventListener('paste', onPaste); return; }
    const got = adlFromPaste(e.clipboardData);
    if (got.files.length) { e.preventDefault(); take(got.files); } else if (got.link && !e.target.closest('input') && $('.adl-linkform')) { e.preventDefault(); $('.adl-more').open = true; $('.adl-linkform').elements.url.value = got.link; }
  };
  document.addEventListener('paste', onPaste);

  const rec = $('[data-rec]');
  if (rec) rec.addEventListener('click', async () => { const f = await adlRecord(); if (f && m.body.isConnected) take([f]); });
  const find = $('.adl-find');
  if (find) find.addEventListener('submit', (e) => {
    e.preventDefault();
    const words = find.elements.q.value.trim();
    if (!words) { find.elements.q.focus(); return; }
    const c = competitors.find((x) => adlName(x).toLowerCase() === words.toLowerCase());
    if (c) $('.adl-comp').value = c.id;
    window.open(adlSearchUrl(words), '_blank', 'noopener');
  });
  if (!attachTo) {
    getDash('/chrome-link').then((s) => { const p = $('.adl-chrome'); if (p && !s.on) p.hidden = false; }).catch(() => {});
    $('[data-chrome]').addEventListener('click', () => { state.settingsFocus = 'settings-chrome'; m.close(); });
  }

  async function send(body, btn) {
    const label = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'Saving…';
    say('');
    try {
      const out = await postDashboard(attachTo ? `/ad-library/${encodeURIComponent(attachTo.id)}/attach` : '/ad-library/add', { clientName: state.activeClient, competitorId: ($('.adl-comp') || {}).value || '', ...body });
      m.close();
      showToast('Saved. It is being read now.', 'success');
      onDone(out.ad);
    } catch (err) { btn.disabled = false; btn.textContent = label; say(err.message); }
  }
  $('[data-save]').addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    const vid = files.find(adlIsVideo);
    const pack = async (f) => ({ name: f.name, base64: await readFileBase64(f) });
    const body = vid ? { video: await pack(vid), ...(box ? { box } : {}), source: 'recording' } : { images: await Promise.all(files.map(pack)), source: 'screenshot' };
    send({ ...body, ...(url ? { link: url } : {}) }, btn);
  });
  const linkForm = $('.adl-linkform');
  if (linkForm) linkForm.addEventListener('submit', (e) => {
    e.preventDefault();
    url = linkForm.elements.url.value.trim(); // kept as where it was seen, if a screenshot follows
    if (url) send({ link: url }, linkForm.querySelector('button'));
  });
  kind(ADL.kind);
  if (first.length) take(first);
  else if (link) linkForm.requestSubmit(); // a link alone: try it at once
}

// Drag on the recording to keep only the ad. Gives fractions of the picture.
function adlCropBox(wrap, onBox) {
  const mark = wrap.querySelector('i');
  let from = null;
  const at = (e) => { const r = wrap.getBoundingClientRect(); return [Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), Math.min(1, Math.max(0, (e.clientY - r.top) / r.height))]; };
  wrap.addEventListener('pointerdown', (e) => { from = at(e); wrap.setPointerCapture(e.pointerId); mark.hidden = true; onBox(null); e.preventDefault(); });
  wrap.addEventListener('pointermove', (e) => {
    if (!from) return;
    const to = at(e);
    const b = { x: Math.min(from[0], to[0]), y: Math.min(from[1], to[1]), w: Math.abs(to[0] - from[0]), h: Math.abs(to[1] - from[1]) };
    const ok = b.w > 0.05 && b.h > 0.05;
    mark.hidden = !ok;
    Object.assign(mark.style, { left: `${b.x * 100}%`, top: `${b.y * 100}%`, width: `${b.w * 100}%`, height: `${b.h * 100}%` });
    onBox(ok ? b : null);
  });
  const end = () => { from = null; };
  wrap.addEventListener('pointerup', end);
  wrap.addEventListener('pointercancel', end);
}

/* ---------- Make our version ---------- */

// Puts the idea on Posts → Ideas, asks photo post or short video, starts that
// post and writes its words.
async function adlMakePost(source) {
  const client = state.activeClient;
  let idea;
  try { ({ idea } = await postDashboard('/ideas', { clientName: client, ...source })); } catch (err) { showToast(err.message, 'error'); return; }
  const m = openModal({
    title: 'What do you want to make?', size: 'md',
    html: `<p class="idea-sheet-title">${escapeHtml(idea.title)}</p>
      <div class="adl-formats">
        <button type="button" data-format="photo">${licon('image', 26)}<b>Photo post</b></button>
        <button type="button" data-format="video">${licon('video', 26)}<b>Short video</b></button>
      </div>`,
  });
  m.body.querySelectorAll('[data-format]').forEach((b) => b.addEventListener('click', async () => {
    m.body.querySelectorAll('[data-format]').forEach((x) => { x.disabled = true; });
    try {
      const out = await postDashboard(`/ideas/${encodeURIComponent(idea.id)}/make`, { clientName: client, format: b.dataset.format });
      state.pendingWrite = { client, taskId: out.taskId, files: [] };
      m.close();
      location.hash = `#/posts?write=${encodeURIComponent(out.taskId)}`;
    } catch (err) {
      m.body.querySelectorAll('[data-format]').forEach((x) => { x.disabled = false; });
      showToast(err.message, 'error');
    }
  }));
}
const adlOurs = (a) => adlMakePost({ from: 'ad', ref: a.id, title: a.breakdown.ourVersion, angle: `Keep only the structure of a ${a.kindLabel.toLowerCase()} ad: ${a.breakdown.opening} The product comes in like this: ${a.breakdown.productMoment}`, kind: a.breakdown.kind, link: a.link });

/* ---------- One ad, full screen ---------- */

// The page calls ADL.fresh(ads) on each read, so an ad opened while it is
// being read fills in by itself.
function adlDetail(card, ad, { reload, attach }) {
  let a = ad;
  const m = scExpand(card, { title: a.brand || 'Saved ad', html: '<div class="adl-detail"><div class="adl-player"></div><div class="adl-info"></div></div>', onClose: () => { ADL.fresh = null; } });
  const post = (path, body = {}) => postDashboard(`/ad-library/${encodeURIComponent(a.id)}/${path}`, { clientName: state.activeClient, ...body });
  const sec = (title, text) => (text ? `<section><h4>${title}</h4><p>${escapeHtml(text)}</p></section>` : '');

  const player = m.body.querySelector('.adl-player');
  player.innerHTML = a.fileUrl ? `<video src="${escapeHtml(a.fileUrl)}?${adlQ()}" controls playsinline preload="metadata"></video>`
    : a.shots.length ? a.shots.map((s) => `<img src="${escapeHtml(s)}&${adlQ()}" alt="The ad" loading="lazy">`).join('')
      : (a.state !== 'needs-file' && a.link && scPlayerHtml(a.link)) || `<button type="button" class="adl-drop" data-attach>${licon('clipboard', 24)}<span>Add a screenshot of it</span></button>`;
  const att = player.querySelector('[data-attach]');
  if (att) att.addEventListener('click', () => { m.close(); attach(a); });

  function draw() {
    const b = a.breakdown;
    const info = m.body.querySelector('.adl-info');
    info.innerHTML = `
      ${a.working ? `<div class="adl-working" role="status">${scLoader(26)}<b>Reading the ad…</b></div>`
    : b ? `
        ${b.hook ? `<p class="adl-hook">“${escapeHtml(b.hook)}”</p>` : ''}
        ${sec('How it opens', b.opening)}${sec('When the product comes in', b.productMoment)}
        ${b.ourVersion ? `<section class="adl-ours"><h4>Our own version</h4><p>${escapeHtml(b.ourVersion)}</p>${FIT_CHECK.html('ad', a.id)}<button type="button" class="run-btn" data-ours>Make our version</button></section>` : ''}`
      : a.state === 'needs-file' ? '<p>Only a link was saved.</p>'
        : `${a.watchError ? `<p class="sc-err">${escapeHtml(a.watchError)}</p>` : '<p>Not read yet.</p>'}<button type="button" class="secondary-btn" data-again>${a.watchError ? 'Try again' : 'Read it'}</button>`}
      <fieldset class="adl-verdicts"><legend>Your verdict</legend>${ADL.VERDICTS.map(([v, l]) => `<button type="button" class="adl-vbtn v-${v}${a.verdict === v ? ' is-on' : ''}" aria-pressed="${a.verdict === v}" data-verdict="${v}">${l}</button>`).join('')}</fieldset>
      ${b ? `<details class="adl-more"><summary>More about this ad</summary>
        ${b.whyWatch.length ? `<h4>Why people keep watching</h4><ul>${b.whyWatch.map((x) => `<li>${escapeHtml(x)}</li>`).join('')}</ul>` : ''}
        ${b.structure.length ? `<h4>How it is built</h4><ol class="adl-struct">${b.structure.map((s) => `<li><span class="adl-role">${escapeHtml(ADL.ROLE[s.role] || s.role)}</span><span>${escapeHtml(s.what)}</span>${s.seconds ? `<small>${s.seconds}s</small>` : ''}</li>`).join('')}</ol>` : ''}
        ${a.words ? `<h4>Their words</h4><p class="adl-words">${escapeHtml(a.words)}</p>` : ''}
        ${a.seen ? `<h4>What is in it</h4><ol class="adl-seen">${a.seen.shots.map((s) => `<li>${s.end ? `<small>${s.start}–${s.end}s</small> ` : ''}${escapeHtml(s.shows)}${s.text ? ` <em>On screen: “${escapeHtml(s.text)}”</em>` : ''}${s.spoken ? ` <em>Said: “${escapeHtml(s.spoken)}”</em>` : ''}</li>`).join('')}</ol>` : ''}</details>` : ''}
      <div class="adl-end">${a.link ? `<a class="link-btn" href="${escapeHtml(a.link)}" target="_blank" rel="noopener noreferrer">${licon('external-link', 14)} Where it was seen</a>` : ''}<button type="button" class="link-btn" data-del>${licon('trash-2', 14)} Delete</button></div>`;
    const on = (sel, fn) => { const x = info.querySelector(sel); if (x) x.addEventListener('click', fn); };
    on('[data-ours]', () => { m.close(); adlOurs(a); });
    FIT_CHECK.wire(info);
    on('[data-again]', async () => { try { await post('watch'); a = { ...a, working: true, watchError: '' }; draw(); reload(); } catch (err) { showToast(err.message, 'error'); } });
    on('[data-del]', async () => {
      if (!await confirmDelete({ title: 'Delete this saved ad?' })) return;
      try { await post('delete'); m.close(); reload(); } catch (err) { showToast(err.message, 'error'); }
    });
    info.querySelectorAll('[data-verdict]').forEach((btn) => btn.addEventListener('click', async () => {
      try {
        await post('verdict', { verdict: btn.dataset.verdict });
        a = { ...a, verdict: btn.dataset.verdict };
        info.querySelectorAll('[data-verdict]').forEach((x) => { const is = x === btn; x.classList.toggle('is-on', is); x.setAttribute('aria-pressed', is); });
        reload();
      } catch (err) { showToast(err.message, 'error'); }
    }));
  }
  draw();
  ADL.fresh = (ads) => {
    const now = ads.find((x) => x.id === a.id);
    if (now && now.working !== a.working) { a = now; draw(); }
  };
}

/* ---------- Settings → Save from Chrome (chrome-addon/, chrome-link.js) ---------- */

async function renderChromeCard(box) {
  let s;
  try { s = await getDash('/chrome-link'); } catch (err) { box.hidden = true; return; } // not in the online copy
  if (!box.isConnected) return;
  const owner = typeof isOwner !== 'function' || isOwner();
  const draw = (code = '') => {
    box.innerHTML = `
      <h2>Save from Chrome</h2>
      <p>Puts a Save button on every ad in Facebook Ad Library.</p>
      ${s.on && !code ? `<p>${licon('circle-check', 16)} ${s.usedAt ? `Connected. Last used ${escapeHtml(scAgo(s.usedAt))}.` : 'Code made, not used in Chrome yet.'}</p>` : ''}
      ${!owner ? '<p class="ic-note">Only the owner can set this up.</p>' : `
      <details class="adl-setup"${s.on && !code ? '' : ' open'}><summary>Set it up</summary><ol>
        <li>In Chrome or Edge, open <button type="button" class="link-btn" data-copy="chrome://extensions">chrome://extensions ${licon('copy', 13)}</button> and switch on <b>Developer mode</b>.</li>
        <li>Press <b>Load unpacked</b> and paste this folder:<button type="button" class="link-btn adl-path" data-copy="${escapeHtml(s.folder)}">${escapeHtml(s.folder)} ${licon('copy', 13)}</button></li>
        <li>Press the Marketing OS icon in Chrome and type your code.${code ? `<button type="button" class="adl-code" data-copy="${escapeHtml(code)}">${escapeHtml(code)} ${licon('copy', 16)}</button><small>It is shown only now. It ends any code made before.</small>` : `<br><button type="button" class="secondary-btn" data-code>${s.on ? 'Make a new code' : 'Get my code'}</button>`}</li>
      </ol></details>
      ${s.on ? '<button type="button" class="link-btn" data-off>Disconnect Chrome</button>' : ''}`}`;
    box.querySelectorAll('[data-copy]').forEach((b) => b.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(b.dataset.copy); showToast('Copied.', 'success'); } catch (e) { showToast('Could not copy.', 'error'); }
    }));
    const get = box.querySelector('[data-code]');
    if (get) get.addEventListener('click', async () => {
      try {
        const out = await postDashboard('/chrome-link/code', { clientName: state.activeClient });
        const port = new URL(s.address).port;
        s = { ...s, on: true, usedAt: '' };
        draw(port === '3000' ? out.code : `${port}/${out.code}`);
      } catch (err) { showToast(err.message, 'error'); }
    });
    const off = box.querySelector('[data-off]');
    if (off) off.addEventListener('click', async () => {
      try { await postDashboard('/chrome-link/off', { clientName: state.activeClient }); s = { ...s, on: false, usedAt: '' }; draw(); } catch (err) { showToast(err.message, 'error'); }
    });
  };
  draw();
}
