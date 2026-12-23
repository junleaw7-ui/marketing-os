/* A competitor's ad (server: ad-library.js), on Insights → Competitors
 * (competitors-view.js draws the page; this file holds the ad's own windows):
 *   a link      → whose page it is (adlPageOf), else the ad is read
 *   one ad      → why it works, the owner's verdict, Make our version
 *   Make our version → photo post or short video, then it is written
 * A saved ad is read by itself (Gemini, then Claude); nothing to press.
 *
 * Design references from the owner's Component Library, rebuilt in plain JS:
 * Math Curve Loaders (scLoader while it reads). Design learned from gntrs/swipefile
 * (MIT): verdicts a person sets. */
const ADL = {
  VERDICTS: [['winner', 'Winner'], ['testing', 'Testing'], ['loser', 'Loser'], ['unsure', 'Unsure']],
  ROLE: { hook: 'Hook', problem: 'Problem', show: 'Show', proof: 'Proof', story: 'Story', ask: 'Ask' },
};
const adlQ = () => mediaQ();

// A name saved with a note in brackets, "Shop (shop.com)", is shown without it.
const adlName = (c) => c.name.replace(/\s*\([^)]*\)\s*$/, '') || c.name;
const adlLinkIn = (text) => ((String(text || '').match(/https?:\/\/\S+/) || [])[0] || '');
// A link to a business's own page (not one post, video or product): the
// boxes of Add a competitor, or null.
function adlPageOf(url) {
  let u;
  try { u = new URL(url); } catch (e) { return null; }
  const host = u.hostname.replace(/^(www|m|web)\./, '').toLowerCase();
  const parts = u.pathname.split('/').filter(Boolean);
  const first = (parts[0] || '').toLowerCase();
  if (host === 'instagram.com') return parts.length === 1 && !['p', 'reel', 'reels', 'tv', 'explore', 'stories'].includes(first) ? { name: parts[0], instagram: parts[0] } : null;
  if (host === 'facebook.com' || host === 'fb.com') {
    if (first === 'profile.php' && u.searchParams.get('id')) return { name: '', facebook: u.href };
    return parts.length === 1 && !/\.php$|^(watch|reel|reels|share|ads|groups|events|marketplace|photo|stories|login)$/.test(first) ? { name: parts[0], facebook: `https://www.facebook.com/${parts[0]}` } : null;
  }
  if (/(^|\.)(youtube\.com|youtu\.be|tiktok\.com|fb\.watch|douyin\.com|xiaohongshu\.com|xhslink\.com|shopee\.[a-z.]+|lazada\.[a-z.]+)$/.test(host)) return null;
  return parts.length || !host.includes('.') ? null : { name: host.split('.')[0], website: u.origin };
}
// Is this page one of a followed competitor's?
function adlSamePage(c, page) {
  const low = (s) => String(s || '').toLowerCase().replace(/^https?:\/\/(www\.|m\.|web\.)?/, '').replace(/\/+$/, '');
  return ['instagram', 'facebook', 'website'].some((k) => page[k] && low(c[k]) === low(page[k]));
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
function adlDetail(card, ad, { reload }) {
  let a = ad;
  const m = scExpand(card, { title: a.brand || 'Saved ad', html: '<div class="adl-detail"><div class="adl-player"></div><div class="adl-info"></div></div>', onClose: () => { ADL.fresh = null; } });
  const post = (path, body = {}) => postDashboard(`/ad-library/${encodeURIComponent(a.id)}/${path}`, { clientName: state.activeClient, ...body });
  const sec = (title, text) => (text ? `<section><h4>${title}</h4><p>${escapeHtml(text)}</p></section>` : '');

  const player = m.body.querySelector('.adl-player');
  player.innerHTML = a.fileUrl ? `<video src="${escapeHtml(a.fileUrl)}?${adlQ()}" controls playsinline preload="metadata"></video>`
    : a.shots.length ? a.shots.map((s) => `<img src="${escapeHtml(s)}&${adlQ()}" alt="The ad" loading="lazy">`).join('')
      : (a.state !== 'needs-file' && a.link && scPlayerHtml(a.link)) || '';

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
