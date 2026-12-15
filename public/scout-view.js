/* Insights → Competitors and Trends (server: scout.js).
   Design references from the owner's Component Library (rebuilt here in
   plain JS): Expandable Bento Grid (a card opens into its full panel),
   Spotlight Card (a glow follows the pointer), Generate Button (a light
   travels the border and the letters lift while it works), Math Curve
   Loaders (a rose curve traced while searching) and Activity Feed (times
   as "2 days ago"). Learned from open source: changedetection.io's "what
   changed since the last check" and last30days-skill's judged, cited
   trend cards. */

const SC = {
  KIND: { price: ['Price', 'tag'], promo: ['Promo', 'sparkles'], product: ['Product', 'store'], post: ['Post', 'message-circle'], review: ['Review', 'star'], news: ['News', 'newspaper'], other: ['Seen', 'eye'] },
  WHERE_ICON: { Instagram: 'instagram', Facebook: 'facebook', Website: 'globe', Web: 'search' },
  SCORE: { Yes: 'yes', Partly: 'partly', No: 'no' },
  VERDICT: { 'Use it': 'use', Maybe: 'maybe', Skip: 'skip' },
  FIT: [['brand', 'Your brand'], ['customers', 'Your customers'], ['easy', 'Easy to make'], ['timing', 'Timing']],
  TIMING: { 'act this week': 'Act this week', 'act this month': 'This month', 'probably too late': 'Probably too late', 'not time-sensitive': 'Any time' },
};

// "2 days ago", "just now" (Activity Feed).
function scAgo(iso) {
  const t = new Date(iso).getTime();
  if (!t) return '';
  const s = Math.round((Date.now() - t) / 1000);
  if (s < 60) return 'just now';
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} hour${h === 1 ? '' : 's'} ago`;
  const d = Math.round(h / 24);
  if (d < 30) return `${d} day${d === 1 ? '' : 's'} ago`;
  return new Date(t).toLocaleDateString('en-MY', { day: 'numeric', month: 'short', year: 'numeric' });
}
// Instagram and Facebook in their own colours; other icons from lucide.
const scIcon = (name, size) => (['instagram', 'facebook', 'tiktok', 'youtube'].includes(name) ? brandIcon(name, size + 4) : licon(name, size));
const scDomain = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return ''; } };
const scCompact = (n) => (n === null || n === undefined ? '–' : n >= 1e6 ? `${(n / 1e6).toFixed(n >= 1e7 ? 0 : 1)}M` : n >= 1e4 ? `${Math.round(n / 1e3)}K` : n >= 1e3 ? `${(n / 1e3).toFixed(1)}K` : String(n));

// Math Curve Loaders: a rose r = cos(4θ), traced by a travelling dash.
function scLoader(size = 34) {
  const pts = [];
  for (let k = 0; k <= 240; k += 1) {
    const t = (k / 240) * Math.PI * 2;
    const r = Math.cos(4 * t);
    pts.push(`${(50 + 44 * r * Math.cos(t)).toFixed(2)},${(50 + 44 * r * Math.sin(t)).toFixed(2)}`);
  }
  const d = `M${pts.join('L')}`;
  return `<svg class="sc-loader" viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true"><path d="${d}" pathLength="1" class="sc-loader-ghost"/><path d="${d}" pathLength="1" class="sc-loader-trace"/></svg>`;
}

// Generate Button: a pill whose border light travels and letters lift
// while it works. Words stay real button text for screen readers.
function scGenButton(label, attrs = '', { working = false, workingLabel = '' } = {}) {
  const word = working && workingLabel ? workingLabel : label;
  const letters = [...word].map((ch, i) => `<span class="gb-l" style="--i:${i}">${ch === ' ' ? '&nbsp;' : escapeHtml(ch)}</span>`).join('');
  return `<button type="button" class="gen-btn${working ? ' is-working' : ''}" ${attrs}${working ? ' disabled' : ''}><span class="gb-ico">${licon('sparkles', 16)}</span><span class="gb-text" aria-label="${escapeHtml(word)}">${letters}</span></button>`;
}

// Expandable Bento Grid: the panel grows out of the card it came from.
/* ---- Previews (15 Dec 2026, link-preview.js on the server) ----
 * The picture of a link a check or a find really found, read on the owner's
 * click and kept. Full screen plays the original where the app lets its
 * player be framed (YouTube, Instagram, TikTok, Facebook); else the picture
 * and a link to open it there. */
let SC_PREV = {};
async function scLoadPreviews() {
  try { SC_PREV = (await getDash(`/scout/previews?${mediaQ()}`)).previews || {}; } catch (e) { SC_PREV = {}; }
}
const scAppOf = (url) => { const h = scDomain(url); return /instagram/.test(h) ? 'Instagram' : /tiktok/.test(h) ? 'TikTok' : /youtu/.test(h) ? 'YouTube' : /facebook|fb\.watch/.test(h) ? 'Facebook' : h; };
function scPicHtml(url, { image = '', cls = 'sc-pic', play = false } = {}) {
  const p = SC_PREV[url] || {};
  const img = image || p.image;
  if (!img) return '';
  return `<span class="${cls}"><img src="${escapeHtml(img)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.parentNode.remove()">${play || p.embed ? `<i class="sc-play">${licon('play', 18)}</i>` : ''}</span>`;
}
// The app's own player for a link, as link-preview.js's embedOf does.
function scEmbedOf(url) {
  let u;
  try { u = new URL(url); } catch (e) { return ''; }
  const host = u.hostname.replace(/^www\.|^m\./, '');
  const ig = host === 'instagram.com' && u.pathname.match(/^\/(?:[\w.]+\/)?(p|reel|tv)\/([\w-]+)/);
  if (ig) return `https://www.instagram.com/${ig[1] === 'tv' ? 'p' : ig[1]}/${ig[2]}/embed`;
  const yt = host === 'youtu.be' ? u.pathname.slice(1).split('/')[0] : host === 'youtube.com' ? (u.searchParams.get('v') || (u.pathname.match(/^\/(?:shorts|embed|live)\/([\w-]+)/) || [])[1]) : '';
  if (yt && /^[\w-]{6,20}$/.test(yt)) return `https://www.youtube.com/embed/${yt}`;
  const tt = host === 'tiktok.com' && (u.pathname.match(/\/video\/(\d{8,25})/) || [])[1];
  return tt ? `https://www.tiktok.com/embed/v2/${tt}` : '';
}
// The big view: the app's own player, or the picture and Open on <app>.
function scPlayerHtml(url, { image = '', embed = '' } = {}) {
  const p = SC_PREV[url] || {};
  const frame = embed || p.embed || scEmbedOf(url);
  const tall = /instagram|tiktok|\/shorts\//.test(frame);
  const open = `<a class="secondary-btn sc-open-app" href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${licon('external-link', 15)} Open on ${escapeHtml(scAppOf(url))}</a>`;
  if (frame) return `<div class="sc-player${tall ? ' is-tall' : ''}"><iframe src="${escapeHtml(frame)}" title="The original post" loading="lazy" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen sandbox="allow-scripts allow-same-origin allow-popups allow-presentation" referrerpolicy="no-referrer"></iframe></div><div class="sc-player-foot">${p.title ? `<b>${escapeHtml(p.title)}</b>` : ''}${open}</div>`;
  const img = image || p.image;
  if (img) return `<div class="sc-player is-pic"><img src="${escapeHtml(img)}" alt="" referrerpolicy="no-referrer"></div><div class="sc-player-foot">${p.title ? `<b>${escapeHtml(p.title)}</b>` : ''}${open}</div>`;
  return '';
}
// Links that have no kept preview yet: Show previews reads them.
function scMissing(urls) { return [...new Set(urls.filter(Boolean))].filter((u) => !SC_PREV[u]); }
function scPreviewButton(urls) {
  const n = scMissing(urls).length;
  return n ? `<button type="button" class="secondary-btn sc-prev-btn" data-sc-previews>${licon('image', 15)} Show previews (${n})</button>` : '';
}
function scBindPreviewButton(root, urls, reload) {
  const b = root.querySelector('[data-sc-previews]');
  if (!b) return;
  b.addEventListener('click', async () => {
    b.disabled = true;
    b.innerHTML = `${licon('image', 15)} Reading the pages…`;
    try { await postDashboard('/scout/previews', { clientName: state.activeClient, urls: scMissing(urls) }); } catch (err) { showToast(err.message, 'error'); }
    reload();
  });
}

function scExpand(card, opts) {
  const from = card ? card.getBoundingClientRect() : null;
  const m = openModal({ size: 'lg', ...opts });
  m.wrap.classList.add('sc-expand', 'sc-fullscreen');
  const box = m.box;
  if (from && !matchMedia('(prefers-reduced-motion: reduce)').matches && box.animate) {
    const to = box.getBoundingClientRect();
    const sx = from.width / to.width;
    const sy = from.height / to.height;
    const dx = from.left + from.width / 2 - (to.left + to.width / 2);
    const dy = from.top + from.height / 2 - (to.top + to.height / 2);
    box.animate([
      { transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})`, opacity: 0.6, borderRadius: '22px' },
      { transform: 'none', opacity: 1 },
    ], { duration: 460, easing: 'cubic-bezier(0.2, 0.9, 0.25, 1)' });
  }
  return m;
}

// Spotlight Card: one listener for every .sp-card on the page.
document.addEventListener('pointermove', (e) => {
  const card = e.target.closest && e.target.closest('.sp-card');
  if (!card) return;
  const r = card.getBoundingClientRect();
  card.style.setProperty('--mx', `${e.clientX - r.left}px`);
  card.style.setProperty('--my', `${e.clientY - r.top}px`);
}, { passive: true });

const scPagesChips = (c) => {
  const chips = [
    c.instagram ? `<a class="sc-chip ig" href="https://www.instagram.com/${escapeHtml(c.instagram)}/" target="_blank" rel="noopener noreferrer">${scIcon('instagram', 13)}@${escapeHtml(c.instagram)}</a>` : '',
    c.facebook ? `<a class="sc-chip fb" href="${escapeHtml(c.facebook)}" target="_blank" rel="noopener noreferrer">${scIcon('facebook', 13)}Facebook</a>` : '',
    c.website ? `<a class="sc-chip web" href="${escapeHtml(c.website)}" target="_blank" rel="noopener noreferrer">${licon('globe', 13)}${escapeHtml(scDomain(c.website))}</a>` : '',
  ].filter(Boolean);
  return chips.length ? chips.join('') : '<span class="sc-chip none">No pages added: the check searches by name</span>';
};

function scSeenItem(x, { full = false } = {}) {
  const [kindLabel, kindIcon] = SC.KIND[x.kind] || SC.KIND.other;
  return `<li class="sc-seen-item${x.isNew ? ' is-new' : ''}">
    ${full ? scPicHtml(x.url, { cls: 'sc-pic sc-seen-pic' }) : ''}
    <span class="sc-kind k-${escapeHtml(x.kind)}">${licon(kindIcon, 13)}${kindLabel}</span>
    <div class="sc-seen-body">
      <p>${escapeHtml(x.text)}${x.isNew ? ' <span class="sc-new">New</span>' : ''}</p>
      ${full && x.quote ? `<blockquote>“${escapeHtml(x.quote)}”</blockquote>` : ''}
      <a class="sc-src" href="${escapeHtml(x.url)}" target="_blank" rel="noopener noreferrer">${scIcon(SC.WHERE_ICON[x.where] || 'link', 12)}${escapeHtml(x.where)}${x.date ? ` · ${escapeHtml(shortX(x.date))}` : ''}${full ? ` · ${escapeHtml(scDomain(x.url))}` : ''}${licon('external-link', 11)}</a>
      ${full ? `<button type="button" class="link-btn sc-use" data-use-idea="${escapeHtml(x.text)}" data-use-url="${escapeHtml(x.url)}">${licon('lightbulb', 13)} Use this idea</button>` : ''}
    </div>
  </li>`;
}

function scStats(ig) {
  if (!ig) return '';
  const stat = (n, label, sub = '') => `<div class="sc-stat"><b data-count="${n === null ? '' : n}">${scCompact(n)}</b><span>${label}</span>${sub ? `<small>${escapeHtml(sub)}</small>` : ''}</div>`;
  return `<div class="sc-stats" title="Counted from Meta's Instagram data">
    ${stat(ig.followers, 'followers')}
    ${stat(ig.last30, ig.last30Capped ? 'posts in 30 days (at least)' : 'posts in 30 days')}
    ${stat(ig.avgLikes, 'likes a post', ig.avgBasis)}
  </div>`;
}

function scCardHtml(c, check, job, i) {
  const working = job && job.running;
  const seen = check ? [...check.seen].sort((a, b) => Number(b.isNew) - Number(a.isNew)).slice(0, 3) : [];
  const initials = c.name.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
  const pic = check && check.ig && check.ig.picture;
  let state;
  if (working) state = `<div class="sc-working">${scLoader(28)}<div><b>${escapeHtml(job.step || 'Checking')}…</b><small>${job.seconds || 0}s · usually 1 to 2 minutes</small></div></div>`;
  else if (check) state = `<div class="sc-state">${licon('clock', 13)}Checked ${escapeHtml(scAgo(check.at))}${check.newCount ? `<span class="sc-new">${check.newCount} new</span>` : check.firstCheck ? '<span class="sc-first">First check</span>' : ''}</div>`;
  else state = `<div class="sc-state muted">${licon('clock', 13)}Not checked yet</div>`;
  const err = job && job.error ? `<p class="sc-err">${escapeHtml(job.error)}</p>` : '';
  return `<article class="sc-card sp-card${working ? ' is-working' : ''}" data-id="${escapeHtml(c.id)}" style="--i:${i}">
    <header class="sc-head">
      <span class="sc-ava">${pic ? `<img src="${escapeHtml(pic)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : escapeHtml(initials)}</span>
      <div class="sc-name"><h3>${escapeHtml(c.name)}</h3><div class="sc-chips">${scPagesChips(c)}</div></div>
    </header>
    ${state}${err}
    ${!working && check ? `${scStats(check.ig)}${check.igError ? `<p class="sc-note">${scIcon('instagram', 12)}${escapeHtml(check.igError)}</p>` : ''}
      ${(() => { const pics = ((check.ig && check.ig.recent) || []).filter((p) => p.image).slice(0, 4); const other = pics.length ? [] : check.seen.filter((x) => (SC_PREV[x.url] || {}).image).slice(0, 3); return pics.length || other.length ? `<div class="sc-strip">${pics.map((p) => scPicHtml(p.url, { image: p.image, play: p.type === 'video', cls: 'sc-pic' })).join('')}${other.map((x) => scPicHtml(x.url)).join('')}</div>` : ''; })()}
      ${check.summary ? `<p class="sc-sum">${escapeHtml(check.summary)}</p>` : ''}
      ${seen.length ? `<ul class="sc-seen">${seen.map((x) => scSeenItem(x)).join('')}</ul>` : '<p class="sc-note">Nothing solid found this time.</p>'}` : ''}
    <footer class="sc-foot">
      ${scGenButton(check ? 'Check again' : 'Check now', `data-sc-check="${escapeHtml(c.id)}"`, { working, workingLabel: 'Checking' })}
      ${check ? `<button type="button" class="dt-icon sc-open sc-full-btn" data-sc-open="${escapeHtml(c.id)}" aria-label="Open ${escapeHtml(c.name)} full screen" title="Full screen">${licon('maximize-2', 17)}</button>` : `<button type="button" class="link-btn sc-open" data-sc-open="${escapeHtml(c.id)}">Pages and notes ${licon('chevron-right', 14)}</button>`}
    </footer>
  </article>`;
}

// Count-up for the stat numbers (Stats Counter), once per render.
function scCountUp(root) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  root.querySelectorAll('.sc-stat b[data-count]').forEach((b) => {
    const n = Number(b.dataset.count);
    if (!b.dataset.count || !Number.isFinite(n) || n < 10) return;
    const t0 = performance.now();
    const tick = (t) => {
      const k = Math.min(1, (t - t0) / 900);
      const e = 1 - (1 - k) ** 3;
      b.textContent = scCompact(Math.round(n * e));
      if (k < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}

/* ---------- Competitors tab ---------- */

async function renderInsCompetitors(el) {
  let v; let s;
  try {
    [v, s] = await Promise.all([getDash(`/dash/competitors?${insParams()}`), getDash(`/scout/competitors?${mediaQ()}`)]);
  } catch (err) { el.innerHTML = `<div class="empty-state">${escapeHtml(err.message)}</div>`; return; }
  await scLoadPreviews();
  const seenUrls = Object.values(s.checks || {}).flatMap((k) => (k.seen || []).map((x) => x.url));
  const byId = Object.fromEntries(v.competitors.map((c) => [c.id, c]));
  const igRows = v.competitors.map((c) => ({ c, ig: s.checks[c.id] && s.checks[c.id].ig })).filter((x) => x.ig);
  const today = toLocalInput(Date.now()).slice(0, 10);
  el.innerHTML = `
    <section class="sc-bar" id="ins-comp-add">
      <div>
        <h2 class="sc-title">Your competitors</h2>
      </div>
      <div class="sc-bar-actions">
        <button type="button" class="run-btn" data-sc-add>${licon('plus', 16)} Add a competitor</button>
        <button type="button" class="secondary-btn" data-sc-suggest>${licon('wand-sparkles', 16)} Who are my competitors?</button>
        ${scPreviewButton(seenUrls)}
        ${v.competitors.length > 1 ? `<button type="button" class="link-btn" data-sc-check-all>Check all</button>` : ''}
      </div>
    </section>
    ${v.competitors.length ? `<div class="sc-grid" id="ins-comp-grid">${v.competitors.map((c, i) => scCardHtml(c, s.checks[c.id], s.jobs[c.id], i)).join('')}</div>`
    : `<div class="sc-empty">${scLoader(54)}<h3>Follow the businesses you compete with</h3><p>Add one by name, or let the assistant suggest some from your brand profile. Then Check now shows what they are posting, pricing and promoting.</p></div>`}
    ${igRows.length ? `<div class="ins-lists">${barListHtml({
      title: 'Instagram followers', valueHead: 'Followers',
      rows: igRows.map(({ c, ig }) => ({ key: c.id, label: c.name, value: ig.followers, sub: `@${ig.username}` })),
    })}${barListHtml({
      title: 'Instagram posts in the last 30 days', valueHead: 'Posts',
      rows: igRows.map(({ c, ig }) => ({ key: c.id, label: c.name, value: ig.last30, sub: ig.avgLikes !== null ? `${NUM(ig.avgLikes)} likes a post` : 'likes hidden' })),
    })}</div>${v.ownPosts && v.ownPosts.now !== null ? `<p class="ins-report-meta">Your own posts in ${escapeHtml(v.range.label)}: ${NUM(v.ownPosts.now)}</p>` : ''}` : ''}
    <div id="ins-adlib" class="adl-wrap"></div>
    ${insNextHtml(v.next)}
    ${v.competitors.length ? insNoteHtml('competitors') : ''}`;
  scCountUp(el);
  const reload = () => renderInsCompetitors(el);
  scBindPreviewButton(el, seenUrls, reload);
  // Competitor ad library (ad-library-view.js): their saved ads and the hook bank.
  renderAdLibrary(el.querySelector('#ins-adlib'), { competitors: v.competitors });

  el.querySelector('[data-sc-add]').addEventListener('click', () => scAddDialog({ onDone: reload }));
  el.querySelector('[data-sc-suggest]').addEventListener('click', () => scSuggestDialog({ onDone: reload }));
  const startCheck = async (id) => {
    try { await postDashboard(`/scout/competitors/${encodeURIComponent(id)}/check`, { clientName: state.activeClient }); } catch (err) { showToast(err.message, 'error'); }
  };
  el.querySelectorAll('[data-sc-check]').forEach((b) => b.addEventListener('click', async () => { await startCheck(b.dataset.scCheck); reload(); }));
  const all = el.querySelector('[data-sc-check-all]');
  if (all) all.addEventListener('click', async () => { for (const c of v.competitors) await startCheck(c.id); reload(); });
  el.querySelectorAll('[data-sc-open]').forEach((b) => b.addEventListener('click', () => {
    const c = byId[b.dataset.scOpen];
    scDetail(b.closest('.sc-card'), c, s.checks[c.id], v, { onChange: reload });
  }));
  el.querySelectorAll('[data-next-run="check"]').forEach((b) => b.addEventListener('click', async () => {
    b.disabled = true;
    const wanted = v.competitors.filter((c) => !s.checks[c.id] || Date.now() - new Date(s.checks[c.id].at).getTime() > 14 * 864e5);
    for (const c of (wanted.length ? wanted : v.competitors)) await startCheck(c.id);
    reload();
  }));
  bindInsNext(el);
  bindInsNote(el, 'competitors');
  // A search for competitors that finished while the owner was elsewhere.
  const rivals = RUNS.get(rivalsKey(state.activeClient));
  if (rivals && rivals.state !== 'running' && !rivals.seen) scSuggestDialog({ onDone: reload });
  // While a check runs, ask how it is going every 3 seconds.
  if (Object.values(s.jobs).some((j) => j.running)) scPoll(el, s, reload);
}

function scPoll(el, s, reload) {
  const was = new Set(Object.entries(s.jobs).filter(([, j]) => j.running).map(([id]) => id));
  const tick = async () => {
    if (!document.body.contains(el) || state.insTab !== 'competitors') return;
    let now;
    try { now = await getDash(`/scout/competitors?${mediaQ()}`); } catch (e) { setTimeout(tick, 5000); return; }
    const done = [...was].some((id) => !(now.jobs[id] && now.jobs[id].running));
    if (done) { reload(); return; }
    for (const id of was) {
      const card = el.querySelector(`.sc-card[data-id="${CSS.escape(id)}"] .sc-working`);
      const j = now.jobs[id];
      if (card && j) card.querySelector('div').innerHTML = `<b>${escapeHtml(j.step)}…</b><small>${j.seconds}s · usually 1 to 2 minutes</small>`;
    }
    setTimeout(tick, 3000);
  };
  setTimeout(tick, 3000);
}

function scPagesForm(c = {}) {
  return `<div class="sc-form">
    <label>Instagram<input type="text" class="scf-ig" placeholder="cafe.kl or https://instagram.com/cafe.kl" value="${escapeHtml(c.instagram || '')}"></label>
    <label>Facebook page<input type="url" class="scf-fb" placeholder="https://www.facebook.com/..." value="${escapeHtml(c.facebook || '')}"></label>
    <label>Website<input type="url" class="scf-web" placeholder="https://" value="${escapeHtml(c.website || '')}"></label>
  </div>`;
}
const scFormVals = (root) => ({
  instagram: root.querySelector('.scf-ig').value.trim(),
  facebook: root.querySelector('.scf-fb').value.trim(),
  website: root.querySelector('.scf-web').value.trim(),
});

// Fills the pages boxes from a web search for the name (owner checks them).
async function scFindPages(root, name, btn) {
  if (!name) { showToast('Type their name first.', 'error'); return; }
  const before = btn.innerHTML;
  btn.disabled = true;
  btn.innerHTML = `${scLoader(18)} Searching…`;
  try {
    const out = await postDashboard('/scout/competitors/suggest', { clientName: state.activeClient, name });
    const hit = out.suggestions[0];
    if (!hit) showToast('No pages found for that name. Type them in if you know them.', 'info');
    else {
      if (hit.instagram && !root.querySelector('.scf-ig').value) root.querySelector('.scf-ig').value = hit.instagram;
      if (hit.facebook && !root.querySelector('.scf-fb').value) root.querySelector('.scf-fb').value = hit.facebook;
      if (hit.website && !root.querySelector('.scf-web').value) root.querySelector('.scf-web').value = hit.website;
      showToast('Found some pages. Check they are the right business before saving.', 'success');
    }
  } catch (err) { showToast(err.message, 'error'); }
  btn.disabled = false;
  btn.innerHTML = before;
}

function scAddDialog({ onDone, preset = {} }) {
  const m = openModal({
    title: 'Add a competitor', size: 'md',
    html: `<label class="sc-form-name">Their name<input type="text" class="scf-name" maxlength="60" placeholder="e.g. Kopi Corner SS2" value="${escapeHtml(preset.name || '')}"></label>
      ${scPagesForm(preset)}
      <div class="sc-form-foot">
        <button type="button" class="secondary-btn" data-find>${licon('search', 15)} Find their pages</button>
        <button type="button" class="run-btn" data-save>Add</button>
      </div>`,
  });
  m.body.querySelector('[data-find]').addEventListener('click', (e) => scFindPages(m.body, m.body.querySelector('.scf-name').value.trim(), e.currentTarget));
  m.body.querySelector('[data-save]').addEventListener('click', async () => {
    try {
      await postDashboard('/dash/competitors', { clientName: state.activeClient, name: m.body.querySelector('.scf-name').value.trim(), ...scFormVals(m.body) });
      m.close();
      showToast('Added. Click Check now to see what they are doing.', 'success');
      onDone();
    } catch (err) { showToast(err.message, 'error'); }
  });
  setTimeout(() => m.body.querySelector('.scf-name').focus(), 80);
}

// The search goes on if the owner closes this; its result waits (RUNS keep)
// until they have seen it and closed it.
const rivalsKey = (client) => `${client}|rivals`;
function scSuggestDialog({ onDone }) {
  const client = state.activeClient;
  const key = rivalsKey(client);
  let closed = false;
  const startNew = !RUNS.get(key);
  const m = openModal({
    onClose: () => { closed = true; if (!RUNS.running(key)) RUNS.clear(key); },
    title: 'Who are my competitors?', size: 'md',
    html: `<div class="sc-searching">${scLoader(64)}<b>Searching for businesses like yours…</b><small>From your brand profile. Usually under a minute. You can close this; it keeps going.</small></div>`,
  });
  const draw = (out) => {
    if (!out.suggestions.length) {
      m.body.innerHTML = '<div class="sc-searching"><b>No clear competitors found.</b><small>Add the ones you know by name instead.</small></div>';
      return;
    }
    m.body.innerHTML = `<ul class="sc-sugg">${out.suggestions.map((x, i) => `<li style="--i:${i}"><label><input type="checkbox" data-i="${i}" checked>
        <span><b>${escapeHtml(x.name)}</b>${x.why ? `<small>${escapeHtml(x.why)}</small>` : ''}<span class="sc-chips">${scPagesChips(x)}</span></span></label></li>`).join('')}</ul>
      <div class="sc-form-foot"><button type="button" class="run-btn" data-add>Add the ticked ones</button></div>`;
    m.body.querySelector('[data-add]').addEventListener('click', async () => {
      let added = 0;
      for (const box of m.body.querySelectorAll('input[type=checkbox]:checked')) {
        const x = out.suggestions[Number(box.dataset.i)];
        try { await postDashboard('/dash/competitors', { clientName: state.activeClient, name: x.name, instagram: x.instagram, facebook: x.facebook, website: x.website }); added += 1; } catch (err) { showToast(`${x.name}: ${err.message}`, 'error'); }
      }
      m.close();
      if (added) showToast(`Added ${added}. Click Check now on each to see what they are doing.`, 'success');
      onDone();
    });
  };
  RUNS.bind(key, () => !closed && m.body.isConnected, {
    done: draw,
    fail: (err) => { m.body.innerHTML = `<p class="ic-error">${escapeHtml(err.message)}</p>`; },
  });
  if (!startNew) return;
  RUNS.start({
    key, label: 'Looking for competitors', href: '#/insights?tab=competitors', client, keep: true,
    url: '/scout/competitors/suggest', body: { clientName: client },
  });
}

function scDetail(card, c, check, v, { onChange }) {
  const notes = v.timeline.filter((x) => x.competitor === c.id);
  const today = toLocalInput(Date.now()).slice(0, 10);
  const groups = {};
  ((check && check.seen) || []).forEach((x) => { (groups[x.kind] = groups[x.kind] || []).push(x); });
  const ig = check && check.ig;
  const m = scExpand(card, {
    title: c.name, eyebrow: check ? `Checked ${scAgo(check.at)}${check.prevAt ? ` · compared with the check on ${shortX(check.prevAt.slice(0, 10))}` : ''}` : 'Not checked yet',
    html: `
      <div class="sc-chips sc-detail-chips">${scPagesChips(c)}</div>
      ${check && check.summary ? `<p class="sc-detail-sum">${escapeHtml(check.summary)}</p>` : ''}
      <div class="sc-stage" data-stage>${ig && ig.recent[0] ? scPlayerHtml(ig.recent[0].url, { image: ig.recent[0].image }) : ''}</div>
      ${ig ? `<section class="sc-sec"><h4>${scIcon('instagram', 15)} Instagram <small>counted from Meta</small></h4>${scStats(ig)}
        ${ig.recent.some((p) => p.image) ? `<div class="sc-ig-grid">${ig.recent.filter((p) => p.image).map((p) => `<button type="button" class="sc-ig-tile" data-play="${escapeHtml(p.url)}" data-img="${escapeHtml(p.image)}" aria-label="Play this post here">${scPicHtml(p.url, { image: p.image, play: p.type === 'video' })}<span>${licon('heart', 12)}${p.likes === null ? '–' : NUM(p.likes)} ${licon('message-circle', 12)}${p.comments === null ? '–' : NUM(p.comments)}</span></button>`).join('')}</div>` : ''}
        ${ig.recent.length ? `<ul class="sc-posts">${ig.recent.map((p) => `<li><a href="${escapeHtml(p.url)}" target="_blank" rel="noopener noreferrer"><span class="sc-post-meta">${escapeHtml(shortX(p.day))} · ${p.type}</span><span class="sc-post-cap">${escapeHtml(p.caption || '(no caption)')}</span><span class="sc-post-n">${licon('heart', 12)}${p.likes === null ? '–' : NUM(p.likes)} ${licon('message-circle', 12)}${p.comments === null ? '–' : NUM(p.comments)}</span></a></li>`).join('')}</ul>` : ''}</section>` : ''}
      ${check && check.igError ? `<p class="sc-note">${escapeHtml(check.igError)}</p>` : ''}
      ${check && check.siteError ? `<p class="sc-note">${licon('globe', 12)}Website: ${escapeHtml(check.siteError)}</p>` : ''}
      ${check && check.seen.length ? `<section class="sc-sec"><h4>${licon('eye', 15)} What we saw</h4>${Object.entries(groups).map(([k, list]) => `<ul class="sc-seen full">${list.map((x) => scSeenItem(x, { full: true })).join('')}</ul>`).join('')}</section>` : check ? '<p class="sc-note">Nothing solid was found in this check.</p>' : ''}
      ${check && check.meaning.length ? `<section class="sc-sec"><h4>${licon('lightbulb', 15)} What it could mean for you</h4><ul class="sc-mean">${check.meaning.map((x) => `<li><span class="sc-conf c-${escapeHtml(x.confidence)}">${escapeHtml(x.confidence)} confidence</span>${escapeHtml(x.text)}</li>`).join('')}</ul></section>` : ''}
      ${check && check.ideas.length ? `<section class="sc-sec"><h4>${licon('sparkles', 15)} Ideas for you</h4><ul class="sc-ideas">${check.ideas.map((x) => `<li><span>${escapeHtml(x)}</span><span class="sc-idea-acts"><a class="link-btn" href="#/?start=news&what=${encodeURIComponent(x)}" data-close>Start a post</a><button type="button" class="link-btn" data-use-idea="${escapeHtml(x)}">Use this idea</button></span></li>`).join('')}</ul></section>` : ''}
      ${check && check.dropped ? `<p class="ins-report-meta">${check.dropped} point${check.dropped === 1 ? ' was' : 's were'} left out because ${check.dropped === 1 ? 'it' : 'they'} could not be matched to a page.</p>` : ''}
      <section class="sc-sec adl-sec" data-adl-comp></section>
      <details class="sc-sec sc-more"${check ? '' : ' open'}><summary>${licon('pencil', 14)} Their pages</summary>
        ${scPagesForm(c)}
        <div class="sc-form-foot"><button type="button" class="secondary-btn" data-find>${licon('search', 15)} Find their pages</button><button type="button" class="run-btn" data-save-pages>Save pages</button></div>
      </details>
      <details class="sc-sec sc-more" id="ins-comp-forms"${notes.length ? ' open' : ''}><summary>${licon('pencil', 14)} Your own notes (${notes.length})</summary>
        ${notes.length ? `<ul class="ins-timeline">${notes.map((x) => `<li><span class="ins-tl-day">${escapeHtml(shortX(x.day))}</span><div>${x.posts !== null ? `${x.posts} post${x.posts === 1 ? '' : 's'} seen` : ''}${x.price ? `<div>Price or promo: ${escapeHtml(x.price)}</div>` : ''}${x.note ? `<div>${escapeHtml(x.note)}</div>` : ''}${x.link ? `<div><a href="${escapeHtml(x.link)}" target="_blank" rel="noopener noreferrer">${escapeHtml(x.link)}</a></div>` : ''}</div><button type="button" class="link-btn" data-note-del="${escapeHtml(x.id)}">Delete</button></li>`).join('')}</ul>` : ''}
        <div class="ins-form-row">
          <label>Date seen<input type="date" class="cn-date" max="${today}" value="${today}"></label>
          <label>Posts seen<input type="number" min="0" step="1" class="cn-posts" placeholder="leave empty if you didn't count"></label>
          <label class="grow">Price or promo<input type="text" class="cn-price" maxlength="200" placeholder="e.g. Breakfast set RM15, weekdays"></label>
        </div>
        <label class="grow">Note<input type="text" class="cn-note" maxlength="300" placeholder="Something you saw in the shop or heard from a customer"></label>
        <div class="sc-form-foot"><button type="button" class="secondary-btn" data-save-note>Save the note</button></div>
      </details>
      <div class="sc-danger"><button type="button" class="link-btn" data-remove>${licon('trash-2', 14)} Stop following ${escapeHtml(c.name)}</button></div>`,
  });
  const body = m.body;
  scCountUp(body);
  // A tile plays that post in the player at the top.
  body.querySelectorAll('[data-play]').forEach((b) => b.addEventListener('click', () => {
    const stage = body.querySelector('[data-stage]');
    stage.innerHTML = scPlayerHtml(b.dataset.play, { image: b.dataset.img });
    stage.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }));
  adlCompetitorSection(body.querySelector('[data-adl-comp]'), c, onChange);
  // Use this idea: a point they were seen doing, or an idea for you, goes on
  // the Ideas list (never with their name), then How do you want to make it?
  body.querySelectorAll('[data-use-idea]').forEach((b) => b.addEventListener('click', () => {
    m.close();
    const text = b.dataset.useIdea;
    ideaFromSource({ from: 'competitor', ref: `${c.id}:${text.slice(0, 60)}`, title: text.split(c.name).join('a competitor'), angle: 'Seen at a competitor. Make it our own, never with their name.', link: b.dataset.useUrl || '' });
  }));
  body.querySelectorAll('[data-close]').forEach((a) => a.addEventListener('click', () => m.close()));
  body.querySelector('[data-find]').addEventListener('click', (e) => scFindPages(body, c.name, e.currentTarget));
  body.querySelector('[data-save-pages]').addEventListener('click', async () => {
    try { await postDashboard(`/dash/competitors/${encodeURIComponent(c.id)}/edit`, { clientName: state.activeClient, ...scFormVals(body) }); showToast('Saved. Check again to read the new pages.', 'success'); m.close(); onChange(); } catch (err) { showToast(err.message, 'error'); }
  });
  body.querySelector('[data-save-note]').addEventListener('click', async () => {
    const val = (s) => body.querySelector(s).value.trim();
    try {
      await postDashboard('/dash/competitor-notes', { clientName: state.activeClient, competitor: c.id, date: val('.cn-date'), posts: val('.cn-posts'), price: val('.cn-price'), link: '', note: val('.cn-note') });
      showToast('Saved.', 'success'); m.close(); onChange();
    } catch (err) { showToast(err.message, 'error'); }
  });
  body.querySelectorAll('[data-note-del]').forEach((b) => b.addEventListener('click', async () => {
    try { await postDashboard(`/dash/competitor-notes/${encodeURIComponent(b.dataset.noteDel)}/delete`, { clientName: state.activeClient }); m.close(); onChange(); } catch (err) { showToast(err.message, 'error'); }
  }));
  body.querySelector('[data-remove]').addEventListener('click', async () => {
    const ok = await confirmDelete({
      title: 'Stop following this competitor?', confirmLabel: 'Stop following', fields: [{ expect: confirmWord(c.name) }],
      warnings: ['Its checks and your notes about it are deleted too.'],
    });
    if (!ok) return;
    try { await postDashboard(`/dash/competitors/${encodeURIComponent(c.id)}/delete`, { clientName: state.activeClient }); m.close(); onChange(); } catch (err) { showToast(err.message, 'error'); }
  });
}

/* ---------- Trends tab ---------- */

// A trend from a find, or an older "Is this trend for us?" check, in one shape.
function scTrendFromReport(r) {
  const s = r.scorecard || {};
  const key = { 'fits our brand': 'brand', 'fits our customers': 'customers', 'easy to make': 'easy', 'good timing': 'timing' };
  const scores = {};
  (s.rows || []).forEach((x) => { const k = key[String(x.label).toLowerCase()]; if (k) scores[k] = { score: x.score, why: x.why }; });
  return {
    id: r.filename, name: s.trend || r.brief || 'Trend check', platforms: [], what: s.why || '', why: '', evidence: '', sources: [],
    scores, verdict: s.verdict || '', how: s.how || '', timing: '', format: 'video', postIdea: s.how || '', checked: r,
  };
}

function scTrendCard(t, i) {
  const v = SC.VERDICT[t.verdict] || 'maybe';
  const lead = (t.sources || []).find((x) => (SC_PREV[x.url] || {}).image);
  return `<article class="tr-card sp-card v-${v}${lead ? ' has-pic' : ''}" data-trend="${escapeHtml(t.id)}" style="--i:${i}" tabindex="0" role="button" aria-label="${escapeHtml(t.name)}: ${escapeHtml(t.verdict)}. Open full screen.">
    ${lead ? scPicHtml(lead.url, { cls: 'sc-pic tr-pic' }) : ''}
    <div class="tr-top"><span class="tr-verdict">${escapeHtml(t.verdict || 'Checked')}</span>${t.timing ? `<span class="tr-timing">${licon('clock', 12)}${escapeHtml(SC.TIMING[t.timing] || t.timing)}</span>` : ''}</div>
    <h3>${escapeHtml(t.name)}</h3>
    ${t.platforms.length || t.evidence ? `<div class="tr-plat">${t.platforms.map((p) => `<span>${p === 'Web' ? licon('globe', 12) : brandIcon(platformId(p), 16)}${escapeHtml(p)}</span>`).join('')}${t.evidence ? `<em>${escapeHtml(t.evidence)}</em>` : ''}</div>` : ''}
    ${t.what ? `<p class="tr-what">${escapeHtml(t.what)}</p>` : ''}
    <ul class="tr-fit">${SC.FIT.map(([k, label]) => { const x = t.scores[k]; return x ? `<li class="f-${SC.SCORE[x.score] || 'partly'}" title="${escapeHtml(x.why || '')}"><i></i>${label}</li>` : ''; }).join('')}</ul>
    <footer>${t.verdict !== 'Skip' && (t.postIdea || t.how) ? `<button type="button" class="run-btn tr-make" data-stop data-tr-make>Make from this</button>` : ''}<span class="dt-icon tr-more sc-full-btn" title="Full screen" aria-hidden="true">${licon('maximize-2', 17)}</span></footer>
  </article>`;
}

function scTrendDetail(card, t) {
  const m = scExpand(card, {
    title: t.name, eyebrow: `${t.verdict}${t.timing ? ` · ${SC.TIMING[t.timing] || t.timing}` : ''}`,
    html: `
      <div class="sc-stage" data-stage>${(() => { const src = (t.sources || []).find((x) => (SC_PREV[x.url] || {}).embed) || (t.sources || []).find((x) => (SC_PREV[x.url] || {}).image); return src ? scPlayerHtml(src.url) : ''; })()}</div>
      ${t.what ? `<p class="sc-detail-sum">${escapeHtml(t.what)}</p>` : ''}
      ${t.why ? `<p><b>Why it works:</b> ${escapeHtml(t.why)}</p>` : ''}
      ${t.platforms.length || t.evidence ? `<div class="tr-plat">${t.platforms.map((p) => `<span>${p === 'Web' ? licon('globe', 12) : brandIcon(platformId(p), 16)}${escapeHtml(p)}</span>`).join('')}${t.evidence ? `<em>Seen on ${escapeHtml(t.evidence)}</em>` : ''}</div>` : ''}
      <section class="sc-sec"><h4>${licon('circle-check', 15)} Is it for you?</h4>
        <ul class="tr-score">${SC.FIT.map(([k, label]) => { const x = t.scores[k]; return x ? `<li><span class="tr-score-l">${label}</span><span class="score-pill ${SC.SCORE[x.score] || ''}">${escapeHtml(x.score)}</span><span class="tr-score-why">${escapeHtml(x.why || '')}</span></li>` : ''; }).join('')}</ul>
      </section>
      ${t.how ? `<section class="sc-sec"><h4>${licon('lightbulb', 15)} How to join in</h4><p>${escapeHtml(t.how)}</p></section>` : ''}
      ${t.sources.length ? `<section class="sc-sec"><h4>${licon('link', 15)} Where it was seen</h4><ul class="tr-src">${t.sources.map((x) => `<li>${(SC_PREV[x.url] || {}).image || (SC_PREV[x.url] || {}).embed ? `<button type="button" class="tr-src-play" data-play="${escapeHtml(x.url)}" aria-label="Show it here">${scPicHtml(x.url) || licon('play', 18)}</button>` : ''}<a href="${escapeHtml(x.url)}" target="_blank" rel="noopener noreferrer"><b>${escapeHtml(scDomain(x.url))}</b>${x.title ? `<span>${escapeHtml(x.title)}</span>` : ''}${licon('external-link', 12)}</a></li>`).join('')}</ul></section>` : ''}
      ${t.checked ? `<details class="ins-findings"><summary>Read the full check</summary><div class="ins-body">${findingsHtml(t.checked.body)}</div></details>` : ''}
      ${t.verdict !== 'Skip' && (t.postIdea || t.how) ? `<div class="sc-form-foot"><button type="button" class="run-btn" data-tr-make>Make from this</button></div>` : ''}`,
  });
  m.body.querySelectorAll('[data-close]').forEach((a) => a.addEventListener('click', () => m.close()));
  m.body.querySelectorAll('[data-play]').forEach((b) => b.addEventListener('click', () => {
    const stage = m.body.querySelector('[data-stage]');
    stage.innerHTML = scPlayerHtml(b.dataset.play);
    stage.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }));
  const make = m.body.querySelector('[data-tr-make]');
  if (make) make.addEventListener('click', () => { m.close(); scTrendMake(t); });
}

// Make from this on a trend: a post as before, or an Ad film (the trend goes
// on the Ideas list first), or only save it for later.
function scTrendMake(t) {
  const what = t.postIdea || t.how;
  const m = openModal({
    title: 'Make from this trend', eyebrow: t.name, size: 'md',
    html: `<div class="idea-ways idea-ways-2">
        <a class="idea-way" href="#/?start=${t.format === 'video' ? 'video' : 'news'}&what=${encodeURIComponent(what)}" data-close style="--i:0"><span class="idea-way-ico">${licon('pen-line', 22)}</span><b>A post</b><small>Words and a picture, written from the trend.</small></a>
        <button type="button" class="idea-way is-marked" data-film style="--i:1"><em>New</em><span class="idea-way-ico">${licon('clapperboard', 22)}</span><b>An Ad film</b><small>A 15-second video that ties the trend to your product.</small></button>
      </div>
      <div class="sc-form-foot"><button type="button" class="link-btn" data-save>Save to Ideas for later</button></div>`,
  });
  const src = { from: 'trend', ref: t.name, title: what || t.name, angle: `${t.what || ''}${t.how ? ` How to join in: ${t.how}` : ''}`, link: ((t.sources || [])[0] || {}).url || '' };
  m.body.querySelector('[data-close]').addEventListener('click', () => m.close());
  m.body.querySelector('[data-film]').addEventListener('click', () => { m.close(); ideaFromSource(src); });
  m.body.querySelector('[data-save]').addEventListener('click', () => { m.close(); ideaFromSource(src, { ask: false }); });
}

function scBindTrendCards(root, list) {
  const byId = Object.fromEntries(list.map((t) => [t.id, t]));
  root.querySelectorAll('.tr-card').forEach((card) => {
    const open = (e) => { if (e.target.closest('[data-stop]')) return; scTrendDetail(card, byId[card.dataset.trend]); };
    const make = card.querySelector('[data-tr-make]');
    if (make) make.addEventListener('click', () => scTrendMake(byId[card.dataset.trend]));
    card.addEventListener('click', open);
    card.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(e); } });
  });
}

async function renderInsTrends(el, reports) {
  let d;
  try { d = await getDash(`/scout/trends?${mediaQ()}`); } catch (err) { el.innerHTML = `<div class="empty-state">${escapeHtml(err.message)}</div>`; return; }
  await scLoadPreviews();
  const run = d.runs[0];
  const job = d.job || {};
  const f = insFilter('trends');
  const trends = run ? run.trends : [];
  const shown = f.verdict ? trends.filter((t) => t.verdict === f.verdict) : trends;
  const count = (vd) => trends.filter((t) => t.verdict === vd).length;
  const checks = reports.filter((r) => r.skill === 'trend-monitoring').map(scTrendFromReport);
  const older = d.runs.slice(1);
  const biz = clientLabel(state.activeClient);
  el.innerHTML = `
    <section class="tr-hero${job.running ? ' is-working' : ''}">
      <div class="tr-hero-text">
        <h2>What's trending that you could join</h2>
        <div class="tr-actions">
          ${scGenButton('Find trends for me', 'data-tr-find', { working: job.running, workingLabel: 'Searching' })}
          <button type="button" class="secondary-btn" data-tr-check>Check a trend I saw</button>
          ${job.running ? '' : scPreviewButton(d.runs.flatMap((x) => x.trends || []).flatMap((t) => (t.sources || []).map((y) => y.url)))}
        </div>
        ${job.error ? `<p class="sc-err">${escapeHtml(job.error)}</p>` : ''}
      </div>
      <div class="tr-hero-side">${job.running
    ? `${scLoader(84)}<b class="tr-step">${escapeHtml(job.step || 'Searching')}…</b><small>${job.seconds || 0}s · usually 2 to 4 minutes. You can leave this page; it keeps going.</small>`
    : run ? `<b class="tr-big">${trends.length}</b><span>trend${trends.length === 1 ? '' : 's'} found ${escapeHtml(scAgo(run.at))}</span><small>${run.searches || 0} web searches${run.dropped ? ` · ${run.dropped} left out with no source` : ''}</small>`
      : `${scLoader(84)}<span>Not searched yet</span>`}</div>
    </section>
    ${trends.length ? `<div class="tr-filter" role="group" aria-label="Show">${[['', `All ${trends.length}`], ['Use it', `Use it ${count('Use it')}`], ['Maybe', `Maybe ${count('Maybe')}`], ['Skip', `Skip ${count('Skip')}`]].map(([val, label]) => `<button type="button" class="tr-pill${(f.verdict || '') === val ? ' active' : ''}" data-v="${escapeHtml(val)}" aria-pressed="${(f.verdict || '') === val}">${escapeHtml(label)}</button>`).join('')}<span class="tr-pill-glide" aria-hidden="true"></span></div>
      <div class="tr-grid">${shown.map((t, i) => scTrendCard(t, i)).join('') || '<p class="ic-note">None in this group.</p>'}</div>`
    : run && !job.running ? '<div class="sc-empty"><h3>Nothing solid this time</h3><p>No trend with a clear source fitted your business. Try again in a few days.</p></div>' : ''}
    ${checks.length ? `<h3 class="tr-sub">Trends you asked about</h3><div class="tr-grid">${checks.map((t, i) => scTrendCard(t, i)).join('')}</div>` : ''}
    ${older.length ? `<details class="ins-findings tr-older"><summary>Earlier finds (${older.length})</summary>${older.map((r) => `<h4 class="tr-sub">${escapeHtml(formatTimestamp(r.at))}</h4><div class="tr-grid">${r.trends.map((t, i) => scTrendCard(t, i)).join('') || '<p class="ic-note">Nothing solid that time.</p>'}</div>`).join('')}</details>` : ''}`;
  scBindTrendCards(el, [...trends, ...checks, ...older.flatMap((r) => r.trends)]);
  // Sliding highlight under the active filter (Pagination's glide).
  const bar = el.querySelector('.tr-filter');
  if (bar) {
    const glide = bar.querySelector('.tr-pill-glide');
    const place = (b, instant) => { if (!b) return; glide.style.transition = instant ? 'none' : ''; glide.style.width = `${b.offsetWidth}px`; glide.style.transform = `translateX(${b.offsetLeft}px)`; };
    place(bar.querySelector('.tr-pill.active'), true);
    bar.querySelectorAll('.tr-pill').forEach((b) => {
      b.addEventListener('mouseenter', () => place(b));
      b.addEventListener('click', () => { f.verdict = b.dataset.v; renderInsTrends(el, reports); });
    });
    bar.addEventListener('mouseleave', () => place(bar.querySelector('.tr-pill.active')));
  }
  el.querySelector('[data-tr-check]').addEventListener('click', () => openSkillPanel('trend-monitoring'));
  scBindPreviewButton(el, d.runs.flatMap((x) => x.trends || []).flatMap((t) => (t.sources || []).map((y) => y.url)), () => renderInsTrends(el, reports));
  const find = el.querySelector('[data-tr-find]');
  if (find) find.addEventListener('click', async () => {
    try { await postDashboard('/scout/trends/find', { clientName: state.activeClient }); } catch (err) { showToast(err.message, 'error'); return; }
    renderInsTrends(el, reports);
  });
  if (job.running) {
    setTimeout(async () => {
      if (!document.body.contains(el) || state.insTab !== 'trends') return;
      let now;
      try { now = await getDash(`/scout/trends?${mediaQ()}`); } catch (e) { now = null; }
      if (now && now.job && now.job.running) {
        const st = el.querySelector('.tr-step');
        if (st) { st.textContent = `${now.job.step}…`; st.nextElementSibling.textContent = `${now.job.seconds}s · usually 2 to 4 minutes. You can leave this page; it keeps going.`; }
        setTimeout(() => renderInsTrendsTick(el, reports), 3000);
      } else renderInsTrends(el, reports);
    }, 3000);
  }
}
// Keeps asking while a find runs, without redrawing the page each time.
async function renderInsTrendsTick(el, reports) {
  if (!document.body.contains(el) || state.insTab !== 'trends') return;
  let now;
  try { now = await getDash(`/scout/trends?${mediaQ()}`); } catch (e) { setTimeout(() => renderInsTrendsTick(el, reports), 5000); return; }
  if (!now.job || !now.job.running) { renderInsTrends(el, reports); return; }
  const st = el.querySelector('.tr-step');
  if (st) { st.textContent = `${now.job.step}…`; st.nextElementSibling.textContent = `${now.job.seconds}s · usually 2 to 4 minutes. You can leave this page; it keeps going.`; }
  setTimeout(() => renderInsTrendsTick(el, reports), 3000);
}
