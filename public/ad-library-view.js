/* Competitor ad library (server: ad-library.js), on Insights → Competitors:
 * a section under the competitor cards and an Ads part in each competitor's
 * panel. The owner saves an ad (screen recording, screenshots or a link),
 * clicks Watch it (Gemini watches, Claude writes why it works), marks it
 * Winner / Testing / Loser / Unsure, and can Make our version, which puts the
 * ad's structure on the Ideas list (ideas-view.js).
 *
 * Design references from the owner's Component Library, rebuilt in plain JS:
 * File Upload (the dashed dropzone with its filled state), Spotlight Card
 * (sp-card, a glow following the pointer), Pagination (the sliding pill under
 * the verdict filter) and Math Curve Loaders (scLoader while it watches).
 * Design learned from gntrs/swipefile (MIT): verdicts a person sets, a hook
 * bank filtered by verdict. */
const ADL = {
  VERDICTS: [['winner', 'Winner'], ['testing', 'Testing'], ['loser', 'Loser'], ['unsure', 'Unsure']],
  ROLE: { hook: 'Hook', problem: 'Problem', show: 'Show', proof: 'Proof', story: 'Story', ask: 'Ask' },
  filter: '',
};
const adlKey = (client, id) => `${client}|adwatch|${id}`;
const adlQ = () => mediaQ();

function adlCardHtml(a, i, { withCompetitor = true } = {}) {
  const b = a.breakdown;
  const watching = RUNS.running(adlKey(state.activeClient, a.id));
  const pic = a.fileUrl
    ? `<video src="${escapeHtml(a.fileUrl)}?${adlQ()}#t=0.5" preload="metadata" muted playsinline></video>`
    : a.shots.length ? `<img src="${escapeHtml(a.shots[0])}&${adlQ()}" alt="" loading="lazy">`
      : `<span class="adl-nopic">${licon('link', 22)}<small>${escapeHtml(a.where)}</small></span>`;
  return `<article class="adl-card sp-card v-${escapeHtml(a.verdict)}" data-ad="${escapeHtml(a.id)}" style="--i:${i}">
    <div class="adl-pic">${pic}<span class="adl-verdict">${escapeHtml(a.verdictLabel)}</span></div>
    <div class="adl-body">
      ${withCompetitor && a.competitorName ? `<small class="adl-who">${escapeHtml(a.competitorName)}${a.where ? ` · ${escapeHtml(a.where)}` : ''}</small>` : a.where ? `<small class="adl-who">${escapeHtml(a.where)}</small>` : ''}
      ${b && b.hook ? `<p class="adl-hook">“${escapeHtml(b.hook)}”</p>` : ''}
      ${b ? `<p class="adl-open">${escapeHtml(b.opening)}</p><span class="adl-kind">${escapeHtml(a.kindLabel)} · ${escapeHtml(b.pace)} pace</span>`
    : watching ? `<div class="adl-working">${scLoader(22)}<b>${escapeHtml((watching.steps && watching.steps.slice(-1)[0]) || 'Watching')}…</b></div>`
      : a.state === 'needs-file' ? '<p class="adl-need">Gemini can\'t open this link. Add a screen recording of the ad.</p>'
        : '<p class="adl-need">Not watched yet.</p>'}
    </div>
    <footer class="adl-foot">
      ${b ? '<button type="button" class="link-btn" data-adl-open>See why it works</button>'
    : a.state === 'needs-file' ? '<button type="button" class="secondary-btn" data-adl-attach>Add a recording</button>'
      : `<button type="button" class="secondary-btn" data-adl-watch${watching ? ' disabled' : ''} title="Gemini watches it (uses your Gemini key, usually under a cent), then Claude writes why it works">${licon('eye', 14)} Watch it</button>`}
      ${b && b.ourVersion ? '<button type="button" class="run-btn" data-adl-ours>Make our version</button>' : ''}
    </footer>
  </article>`;
}

function adlHooksHtml(hooks) {
  if (!hooks.length) return '';
  return `<div class="adl-hooks"><h4>${licon('message-square-quote', 15)} Hook bank <small>the opening lines of the ads you saved</small></h4>
    <ul>${hooks.map((h) => `<li><span class="adl-dot v-${escapeHtml(h.verdict)}" title="${escapeHtml(h.verdictLabel)}"></span><span class="adl-hline">“${escapeHtml(h.hook)}”</span><small>${escapeHtml(h.competitor || '')}${h.kindLabel ? ` · ${escapeHtml(h.kindLabel)}` : ''}</small><button type="button" class="link-btn" data-copy-hook="${escapeHtml(h.hook)}" aria-label="Copy this hook">${licon('copy', 13)}</button></li>`).join('')}</ul></div>`;
}

// The section on the Competitors tab: every saved ad, filtered by verdict.
async function renderAdLibrary(el, { competitors = [] } = {}) {
  let d;
  try { d = await getDash(`/ad-library?${adlQ()}${ADL.filter ? `&verdict=${ADL.filter}` : ''}`); } catch (err) { el.innerHTML = `<p class="sc-err">${escapeHtml(err.message)}</p>`; return; }
  const ads = ADL.filter ? d.ads.filter((a) => a.verdict === ADL.filter) : d.ads;
  const count = (v) => d.ads.filter((a) => a.verdict === v).length;
  el.innerHTML = `
    <section class="sc-bar adl-bar">
      <div><h2 class="sc-title">Their ads</h2></div>
      <div class="sc-bar-actions"><button type="button" class="run-btn" data-adl-add>${licon('plus', 16)} Save an ad</button></div>
    </section>
    ${d.ads.length ? `<div class="tr-filter adl-filter" role="group" aria-label="Show">${[['', `All ${d.ads.length}`], ...ADL.VERDICTS.map(([v, l]) => [v, `${l} ${count(v)}`])].map(([v, l]) => `<button type="button" class="tr-pill${ADL.filter === v ? ' active' : ''}" data-v="${v}" aria-pressed="${ADL.filter === v}">${escapeHtml(l)}</button>`).join('')}<span class="tr-pill-glide" aria-hidden="true"></span></div>
      <div class="adl-grid">${ads.map((a, i) => adlCardHtml(a, i)).join('') || '<p class="ic-note">None in this group.</p>'}</div>
      ${adlHooksHtml(d.hooks)}`
    : `<div class="sc-empty adl-empty">${licon('clapperboard', 40)}<h3>Save the ads you see them run</h3><p>Screen-record an ad on your phone, or take screenshots, and drop them here. Gemini watches it and you see why it works.</p></div>`}`;
  const reload = () => renderAdLibrary(el, { competitors });
  adlBind(el, d.ads, { competitors, reload });
  const bar = el.querySelector('.adl-filter');
  if (bar) {
    const glide = bar.querySelector('.tr-pill-glide');
    const place = (b, instant) => { if (!b) return; glide.style.transition = instant ? 'none' : ''; glide.style.width = `${b.offsetWidth}px`; glide.style.transform = `translateX(${b.offsetLeft}px)`; };
    place(bar.querySelector('.tr-pill.active'), true);
    bar.querySelectorAll('.tr-pill').forEach((b) => {
      b.addEventListener('mouseenter', () => place(b));
      b.addEventListener('click', () => { ADL.filter = b.dataset.v; reload(); });
    });
    bar.addEventListener('mouseleave', () => place(bar.querySelector('.tr-pill.active')));
  }
}

// Buttons on ad cards, wherever they are drawn.
function adlBind(el, ads, { competitors = [], competitor = null, reload }) {
  const byId = Object.fromEntries(ads.map((a) => [a.id, a]));
  const add = el.querySelector('[data-adl-add]');
  if (add) add.addEventListener('click', () => adlAddDialog({ competitors, competitor, onDone: reload }));
  el.querySelectorAll('[data-copy-hook]').forEach((b) => b.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(b.dataset.copyHook); showToast('Hook copied.', 'success'); } catch (e) { showToast('Could not copy.', 'error'); }
  }));
  el.querySelectorAll('.adl-card').forEach((card) => {
    const a = byId[card.dataset.ad];
    if (!a) return;
    const on = (sel, fn) => { const b = card.querySelector(sel); if (b) b.addEventListener('click', fn); };
    on('[data-adl-watch]', () => adlWatch(a, reload));
    on('[data-adl-attach]', () => adlAddDialog({ competitors, competitor, attachTo: a, onDone: reload }));
    on('[data-adl-open]', () => adlDetail(card, a, reload));
    on('[data-adl-ours]', () => adlOurs(a));
    on('.adl-pic', () => adlDetail(card, a, reload));
    const key = adlKey(state.activeClient, a.id);
    if (RUNS.get(key)) RUNS.bind(key, () => card.isConnected, { done: (out) => { if (out && out.warning) showToast(out.warning, 'info'); reload(); }, fail: (err) => { showToast(err.message, 'error'); reload(); } });
  });
}

function adlWatch(a, reload) {
  const client = state.activeClient;
  RUNS.start({ client, key: adlKey(client, a.id), label: 'Watching a competitor\'s ad', detail: a.competitorName || a.where, href: '#/insights?tab=competitors', url: `/ad-library/${encodeURIComponent(a.id)}/watch`, body: { clientName: client } });
  reload();
}

// Make our version: the ad's structure goes on the Ideas list, then the
// owner picks how to make it (ideas-view.js).
async function adlOurs(a) {
  if (typeof ideaFromSource !== 'function') { showToast('Ideas are not ready yet.', 'error'); return; }
  ideaFromSource({ from: 'ad', ref: a.id, title: a.breakdown.ourVersion, angle: `Keep only the structure of a ${a.kindLabel.toLowerCase()} ad: ${a.breakdown.opening} The product comes in like this: ${a.breakdown.productMoment}`, kind: a.breakdown.kind, link: a.link });
}

function adlDetail(card, a, reload) {
  const b = a.breakdown;
  const m = scExpand(card, {
    title: a.competitorName || 'Saved ad', eyebrow: `${a.verdictLabel}${a.where ? ` · ${a.where}` : ''}`,
    html: `
      <div class="adl-detail">
        <div class="adl-player">${a.fileUrl ? `<video src="${escapeHtml(a.fileUrl)}?${adlQ()}" controls playsinline preload="metadata"></video>` : a.shots.length ? a.shots.map((s) => `<img src="${escapeHtml(s)}&${adlQ()}" alt="" loading="lazy">`).join('') : `<p class="sc-note">${licon('link', 13)} Only a link was saved.</p>`}</div>
        <div class="adl-info">
          <div class="adl-verdicts" role="radiogroup" aria-label="Your verdict">${ADL.VERDICTS.map(([v, l]) => `<button type="button" class="adl-vbtn v-${v}${a.verdict === v ? ' is-on' : ''}" role="radio" aria-checked="${a.verdict === v}" data-verdict="${v}">${l}</button>`).join('')}</div>
          ${a.link ? `<a class="sc-src" href="${escapeHtml(a.link)}" target="_blank" rel="noopener noreferrer">${licon('external-link', 12)} Where it was seen</a>` : ''}
          ${b ? `
            ${b.hook ? `<section class="sc-sec"><h4>${licon('message-square-quote', 15)} The hook</h4><p class="adl-hook">“${escapeHtml(b.hook)}”</p></section>` : ''}
            <section class="sc-sec"><h4>${licon('zap', 15)} How it opens</h4><p>${escapeHtml(b.opening)}</p><p><b>The product:</b> ${escapeHtml(b.productMoment)}</p></section>
            ${b.whyWatch.length ? `<section class="sc-sec"><h4>${licon('eye', 15)} Why people keep watching</h4><ul class="sc-mean">${b.whyWatch.map((x) => `<li>${escapeHtml(x)}</li>`).join('')}</ul></section>` : ''}
            ${b.structure.length ? `<section class="sc-sec"><h4>${licon('list', 15)} How it is built <small>${escapeHtml(a.kindLabel)} · ${escapeHtml(b.pace)} pace</small></h4><ol class="adl-struct">${b.structure.map((s) => `<li><span class="adl-role">${escapeHtml(ADL.ROLE[s.role] || s.role)}</span><span>${escapeHtml(s.what)}</span>${s.seconds ? `<small>${s.seconds}s</small>` : ''}</li>`).join('')}</ol></section>` : ''}
            ${b.ourVersion ? `<section class="sc-sec"><h4>${licon('lightbulb', 15)} Our own version</h4><p>${escapeHtml(b.ourVersion)}</p><p class="sc-note">Only the structure is kept: new words, people, place and music, and never their name.</p><div class="sc-form-foot"><button type="button" class="run-btn" data-adl-ours>Make our version</button></div></section>` : ''}`
    : `<p class="sc-note">Not watched yet.</p><div class="sc-form-foot"><button type="button" class="secondary-btn" data-adl-watch>${licon('eye', 14)} Watch it</button></div>`}
          ${a.seen ? `<details class="ins-findings"><summary>What Gemini saw, shot by shot</summary><ol class="adl-seen">${a.seen.shots.map((s) => `<li><small>${s.start}–${s.end}s</small> ${escapeHtml(s.shows)}${s.text ? ` <em>On screen: “${escapeHtml(s.text)}”</em>` : ''}${s.spoken ? ` <em>Said: “${escapeHtml(s.spoken)}”</em>` : ''}</li>`).join('')}</ol></details>` : ''}
          <div class="sc-danger"><button type="button" class="link-btn" data-adl-del>${licon('trash-2', 14)} Delete this ad</button></div>
        </div>
      </div>`,
  });
  const body = m.body;
  body.querySelectorAll('[data-verdict]').forEach((btn) => btn.addEventListener('click', async () => {
    try {
      await postDashboard(`/ad-library/${encodeURIComponent(a.id)}/verdict`, { clientName: state.activeClient, verdict: btn.dataset.verdict });
      body.querySelectorAll('[data-verdict]').forEach((x) => { const on = x === btn; x.classList.toggle('is-on', on); x.setAttribute('aria-checked', String(on)); });
      reload();
    } catch (err) { showToast(err.message, 'error'); }
  }));
  const watch = body.querySelector('[data-adl-watch]');
  if (watch) watch.addEventListener('click', () => { m.close(); adlWatch(a, reload); });
  const ours = body.querySelector('[data-adl-ours]');
  if (ours) ours.addEventListener('click', () => { m.close(); adlOurs(a); });
  body.querySelector('[data-adl-del]').addEventListener('click', async () => {
    const ok = await confirmDelete({ title: 'Delete this saved ad?' });
    if (!ok) return;
    try { await postDashboard(`/ad-library/${encodeURIComponent(a.id)}/delete`, { clientName: state.activeClient }); m.close(); reload(); } catch (err) { showToast(err.message, 'error'); }
  });
}

// Save an ad: a recording or screenshots (File Upload's dropzone) and/or a link.
function adlAddDialog({ competitors = [], competitor = null, attachTo = null, onDone }) {
  const m = openModal({
    title: attachTo ? 'Add a recording of this ad' : 'Save a competitor\'s ad', size: 'md',
    html: `
      ${attachTo || competitor ? '' : `<label class="sc-form-name">Whose ad<select class="adl-comp"><option value="">Someone else</option>${competitors.map((c) => `<option value="${escapeHtml(c.id)}">${escapeHtml(c.name)}</option>`).join('')}</select></label>`}
      <label class="adl-drop" tabindex="0">
        <input type="file" class="adl-file" accept="video/mp4,video/quicktime,.mp4,.mov,image/jpeg,image/png,image/webp" multiple>
        <span class="adl-drop-empty">${licon('upload', 26)}<b>Drop a screen recording or screenshots</b><small>One MP4/MOV up to 80 MB, or up to 8 pictures</small></span>
        <span class="adl-drop-full" hidden></span>
      </label>
      ${attachTo ? '' : '<label class="sc-form-name">Link (optional)<input type="url" class="adl-link" placeholder="Ad Library, TikTok or YouTube link"></label><p class="sc-note">Gemini can watch YouTube links. Other links are kept as where you saw it, so add a recording too.</p>'}
      <div class="sc-form-foot"><button type="button" class="run-btn" data-save>Save</button></div>`,
  });
  const fileEl = m.body.querySelector('.adl-file');
  const drop = m.body.querySelector('.adl-drop');
  let files = [];
  const show = () => {
    const full = m.body.querySelector('.adl-drop-full');
    full.hidden = !files.length;
    m.body.querySelector('.adl-drop-empty').hidden = Boolean(files.length);
    full.innerHTML = files.map((f) => `<span>${licon(f.type.startsWith('video') ? 'video' : 'image', 14)} ${escapeHtml(f.name)} <small>${(f.size / 1048576).toFixed(1)} MB</small></span>`).join('');
    drop.classList.toggle('is-full', Boolean(files.length));
  };
  fileEl.addEventListener('change', () => { files = [...fileEl.files]; show(); });
  drop.addEventListener('dragover', (e) => { e.preventDefault(); drop.classList.add('is-over'); });
  drop.addEventListener('dragleave', () => drop.classList.remove('is-over'));
  drop.addEventListener('drop', (e) => { e.preventDefault(); drop.classList.remove('is-over'); files = [...e.dataTransfer.files]; show(); });
  m.body.querySelector('[data-save]').addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    const vids = files.filter((f) => /^video\//.test(f.type) || /\.(mp4|mov)$/i.test(f.name));
    const pics = files.filter((f) => /^image\//.test(f.type));
    if (vids.length > 1) { showToast('Drop one recording at a time.', 'error'); return; }
    btn.disabled = true;
    btn.textContent = 'Saving…';
    try {
      const body = {
        clientName: state.activeClient,
        competitorId: competitor ? competitor.id : (m.body.querySelector('.adl-comp') || {}).value || '',
        link: ((m.body.querySelector('.adl-link') || {}).value || '').trim(),
        ...(vids.length ? { video: { name: vids[0].name, base64: await readFileBase64(vids[0]) } } : {}),
        images: await Promise.all(pics.slice(0, 8).map(async (f) => ({ name: f.name, base64: await readFileBase64(f) }))),
      };
      const out = await postDashboard(attachTo ? `/ad-library/${encodeURIComponent(attachTo.id)}/attach` : '/ad-library/add', body);
      m.close();
      showToast(out.ad.state === 'needs-file' ? 'Saved. Add a recording so Gemini can watch it.' : 'Saved. Click Watch it to see why it works.', 'success');
      onDone();
    } catch (err) { btn.disabled = false; btn.textContent = 'Save'; showToast(err.message, 'error'); }
  });
}

// The Ads part of one competitor's panel.
async function adlCompetitorSection(box, competitor, reloadAll) {
  let d;
  try { d = await getDash(`/ad-library?${adlQ()}&competitor=${encodeURIComponent(competitor.id)}`); } catch (err) { box.innerHTML = ''; return; }
  box.innerHTML = `<h4>${licon('clapperboard', 15)} Their ads <small>${d.ads.length ? `${d.ads.length} saved` : 'none saved yet'}</small></h4>
    ${d.ads.length ? `<div class="adl-grid adl-grid-sm">${d.ads.map((a, i) => adlCardHtml(a, i, { withCompetitor: false })).join('')}</div>` : ''}
    <div class="sc-form-foot"><button type="button" class="secondary-btn" data-adl-add>${licon('plus', 15)} Save one of their ads</button></div>`;
  adlBind(box, d.ads, { competitor, reload: () => { adlCompetitorSection(box, competitor, reloadAll); if (reloadAll) reloadAll(); } });
}
