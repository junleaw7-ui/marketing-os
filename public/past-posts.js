/* Past posts (15 Dec 2026, the owner's choice; it replaced All drafts).
 *
 * Only posts that went out, newest first: each card shows its picture, app,
 * day, words and the numbers it got (from Meta or typed; "no numbers yet",
 * never 0). Filters for the app and the time, a sort for the best results,
 * and a search over the words. Use again makes a new post with the same app,
 * a copy of the words (waiting at Words for Use this) and the same photo or
 * video, and opens it in Posts. Texts that are not posts (week plans,
 * advice, number notes) are in Posts → Advice and plans.
 *
 * Layout follows the Component Library's Data Catalogue: a toolbar of
 * search, filter chips and a sort, then a grid of cards that rise in one
 * after another and lift on hover.
 */
(() => {
  const esc = (s) => escapeHtml(String(s == null ? '' : s));
  const APPS = ['instagram', 'facebook', 'tiktok', 'youtube', 'whatsapp', 'email', 'shopee', 'lazada', 'xiaohongshu'];
  const NAMES = { instagram: 'Instagram', facebook: 'Facebook', tiktok: 'TikTok', youtube: 'YouTube', whatsapp: 'WhatsApp', email: 'Email', shopee: 'Shopee', lazada: 'Lazada', xiaohongshu: 'Xiaohongshu', other: 'Other' };
  const ICON = { email: 'gmail' };
  const PERIODS = [['all', 'Any time'], ['30', 'Last 30 days'], ['90', 'Last 90 days']];
  const SORTS = [['new', 'Newest first'], ['views', 'Most views'], ['likes', 'Most likes'], ['comments', 'Most comments']];

  function appsOf(platform) {
    const s = String(platform || '').toLowerCase();
    const ids = APPS.filter((k) => (k === 'email' ? /email|newsletter|gmail/.test(s) : k === 'xiaohongshu' ? /xiaohongshu|rednote|xhs/.test(s) : s.includes(k)));
    return ids.length ? ids : ['other'];
  }
  const appIcon = (a, size) => brandIcon(ICON[a] || (a === 'other' ? 'website' : a), size);
  const num = (n) => (n == null ? null : Number(n));
  const fmt = (n) => Number(n).toLocaleString('en-MY');
  const dayText = (at) => {
    const d = new Date(at);
    return Number.isNaN(d.getTime()) ? 'Day not known' : d.toLocaleDateString('en-MY', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  function numbersHtml(r) {
    if (!r || [r.views, r.sent, r.likes, r.comments].every((v) => v == null)) return '<p class="pp-none">No numbers yet</p>';
    const cell = (icon, v, label) => `<span class="pp-num" role="img" aria-label="${v == null ? 'no' : fmt(v)} ${label}" title="${label}">${licon(icon, 14)}<b>${v == null ? '–' : fmt(v)}</b></span>`;
    if (r.sent != null) return `<div class="pp-nums">${cell('users', num(r.sent), 'sent to')}<span class="pp-src">Typed in</span></div>`;
    return `<div class="pp-nums">${cell('eye', num(r.views), 'views')}${cell('heart', num(r.likes), 'likes')}${cell('message-circle', num(r.comments), 'comments')}<span class="pp-src">${r.source === 'meta' ? 'From Meta' : 'Typed in'}</span></div>`;
  }

  function cardHtml(p, i) {
    const apps = appsOf(p.platform);
    const pic = !(p.picture && p.picture.url) ? ''
      : p.picture.kind === 'video'
        ? `<video class="pp-media" src="${esc(p.picture.url)}" muted playsinline preload="metadata"></video><span class="pp-play">${licon('play', 16)}</span>`
        : `<img class="pp-media" src="${esc(p.picture.url)}" alt="" loading="lazy">`;
    return `<article class="pp-card${pic ? '' : ' is-text'}" style="--i:${Math.min(i, 12)}" data-id="${esc(p.id)}">
      ${pic ? `<div class="pp-pic">${pic}</div>` : ''}
      <div class="pp-body">
        <div class="pp-meta"><span class="pp-apps">${apps.slice(0, 3).map((a) => `<span class="pp-app" title="${esc(NAMES[a])}">${appIcon(a, 18)}</span>`).join('')}</span><span>${esc(dayText(p.at))}</span>${p.campaign ? `<span class="pp-dot">·</span><span>${esc(p.campaign)}</span>` : ''}</div>
        <h3 class="pp-topic">${esc(p.topic)}</h3>
        ${p.words ? `<p class="pp-words">${esc(p.words)}</p>` : ''}
        ${numbersHtml(p.results)}
        <div class="pp-acts">
          ${apps.length && apps.every((a) => ['shopee', 'lazada', 'whatsapp'].includes(a)) ? '' : `<button type="button" class="secondary-btn pp-again" data-again="${esc(p.id)}">${licon('copy', 15)} Use again</button>`}
          ${p.link ? `<a class="icon-btn pp-open" href="${esc(p.link)}" target="_blank" rel="noopener noreferrer" aria-label="Open on ${esc(NAMES[apps[0]])}" title="Open on ${esc(NAMES[apps[0]])}">${licon('external-link', 16)}</a>` : ''}
        </div>
      </div>
    </article>`;
  }

  async function renderPastPosts(view) {
    const client = state.activeClient;
    const f = state.pastFilter || (state.pastFilter = { app: 'all', period: 'all', sort: 'new', q: '' });
    view.innerHTML = '<div class="hero hero-wide"><h1>Past posts</h1></div><div class="empty-state">Loading...</div>';
    let data;
    try { data = await fetchJson(`/past-posts?client=${encodeURIComponent(client)}`); } catch (err) {
      view.innerHTML = `<div class="hero hero-wide"><h1>Past posts</h1></div><div class="empty-state">${esc(err.message || 'Past posts could not be read.')}</div>`;
      return;
    }
    if (state.activeClient !== client) return;
    const all = data.posts || [];
    if (!all.length) {
      view.innerHTML = `<div class="hero hero-wide"><h1>Past posts</h1></div><div class="empty-big">${licon('history', 40)}<h3>Nothing has gone out yet</h3><p>Posts show here once they are out, with the numbers they got.</p><a class="run-btn" href="#/posts">Go to Posts</a></div>`;
      return;
    }
    const used = Array.from(new Set(all.flatMap((p) => appsOf(p.platform))));
    const chip = (name, id, label, on) => `<button type="button" class="filter-tab${on ? ' active' : ''}" data-${name}="${esc(id)}" aria-pressed="${on}">${label}</button>`;
    view.innerHTML = `
      <div class="hero hero-wide"><h1>Past posts</h1></div>
      <div class="pp-bar">
        <label class="pp-search">${licon('search', 16)}<input type="search" id="pp-q" placeholder="Search the words" value="${esc(f.q)}" aria-label="Search past posts"></label>
        <div class="filter-tabs pp-apps-f" role="group" aria-label="App">${chip('app', 'all', 'All apps', f.app === 'all')}${used.map((a) => chip('app', a, `${appIcon(a, 14)} ${esc(NAMES[a])}`, f.app === a)).join('')}</div>
        <select id="pp-period" aria-label="When">${PERIODS.map(([v, l]) => `<option value="${v}"${f.period === v ? ' selected' : ''}>${l}</option>`).join('')}</select>
        <select id="pp-sort" aria-label="Sort">${SORTS.map(([v, l]) => `<option value="${v}"${f.sort === v ? ' selected' : ''}>${l}</option>`).join('')}</select>
      </div>
      <p class="pp-count" id="pp-count" aria-live="polite"></p>
      <div class="pp-grid" id="pp-grid"></div>`;
    const grid = view.querySelector('#pp-grid');

    function paint() {
      const q = f.q.trim().toLowerCase();
      const since = f.period === 'all' ? 0 : Date.now() - Number(f.period) * 864e5;
      let list = all.filter((p) => (f.app === 'all' || appsOf(p.platform).includes(f.app))
        && (!since || (Date.parse(p.at) || 0) >= since)
        && (!q || `${p.topic} ${p.words} ${p.campaign}`.toLowerCase().includes(q)));
      if (f.sort !== 'new') {
        const v = (p) => (p.results && p.results[f.sort] != null ? Number(p.results[f.sort]) : -1);
        list = list.slice().sort((a, b) => v(b) - v(a));
      }
      view.querySelector('#pp-count').textContent = `${list.length} of ${all.length} post${all.length === 1 ? '' : 's'}`;
      grid.innerHTML = list.map(cardHtml).join('') || '<div class="empty-state">No past post matches. Try another app or time.</div>';
    }
    paint();

    view.querySelector('#pp-q').addEventListener('input', (e) => { f.q = e.target.value; paint(); });
    view.querySelector('#pp-period').addEventListener('change', (e) => { f.period = e.target.value; paint(); });
    view.querySelector('#pp-sort').addEventListener('change', (e) => { f.sort = e.target.value; paint(); });
    view.querySelectorAll('[data-app]').forEach((b) => b.addEventListener('click', () => {
      f.app = b.getAttribute('data-app');
      view.querySelectorAll('[data-app]').forEach((x) => { const on = x === b; x.classList.toggle('active', on); x.setAttribute('aria-pressed', String(on)); });
      paint();
    }));
    grid.addEventListener('click', async (e) => {
      const btn = e.target.closest('[data-again]');
      if (!btn) return;
      btn.disabled = true;
      try {
        const out = await planFetch(`/plan/tasks/${encodeURIComponent(btn.getAttribute('data-again'))}/again`, 'POST', { clientName: client });
        showToast('A new post is ready in Posts with the same words and picture. Change what you need, then Use this.', 'success');
        location.hash = `#/posts?open=${encodeURIComponent(out.newId)}`;
      } catch (err) { btn.disabled = false; showToast(err.message, 'error'); }
    });
  }

  window.renderPastPosts = renderPastPosts;
})();
