/* Posts → Ideas (server: ideas.js) and Make from this.
 *
 * One list of ideas worth a video: trends marked Use it, points a competitor
 * check found, saved competitor ads (their structure only), and what
 * customers keep writing about. Each card says where it came from and the
 * kind of video it suits. Make from this asks how to make it:
 *   Do it for me          → the Ad film runs by itself up to the cost stop
 *   Let me choose         → picture cards: Scene, Person, Mood, Pose
 *   Change the idea first → My own idea, already filled in
 * then opens the new post on Posts and writes its caption first; the Ad
 * film (ad-film-view.js) opens over the page once the words are used.
 *
 * Design references from the Component Library, rebuilt in plain JS: Data
 * Catalogue (the same items as picture cards, a filter row above), Pricing
 * Table (three choices side by side, one marked, rising in one after
 * another) and Pagination's sliding pill under the source filter. */
const IDEA = {
  FROM_ICON: { trend: 'trending-up', competitor: 'store', ad: 'clapperboard', customers: 'message-circle', own: 'lightbulb' },
  KINDS: [['hero', 'Product hero', 'Cinematic shots of the product, no person'], ['model', 'Model shoot', 'Your model using or holding the real product'], ['story', 'Mini story', 'A small moment: the problem, the product, the result']],
  WAYS: [
    ['auto', 'Do it for me', 'wand-sparkles', 'It plans, draws and picks every shot by itself. You check the pictures and the price once.'],
    ['choose', 'Let me choose', 'images', 'Pick the place, the person, the colours and how the product is shown from 4 pictures each.'],
    ['own', 'Change the idea first', 'pencil', 'Edit the idea or write your own script, then see each shot as a picture.'],
  ],
  filter: '',
};

// From a trend, a competitor point or a saved ad: put it on the list, then ask how to make it.
async function ideaFromSource(data, { ask = true } = {}) {
  try {
    const out = await postDashboard('/ideas', { clientName: state.activeClient, ...data });
    if (!ask) { showToast(out.existed ? 'That idea is already on your Ideas list.' : 'Saved to Posts → Ideas.', 'success'); return out.idea; }
    ideaMakeSheet(out.idea);
    return out.idea;
  } catch (err) { showToast(err.message, 'error'); return null; }
}

// "How do you want to make it?" with the kind of video already picked.
function ideaMakeSheet(idea, { onDone } = {}) {
  let kind = idea.kind || 'hero';
  const m = openModal({
    title: 'How do you want to make it?', eyebrow: idea.fromLabel, size: 'lg',
    html: `
      <p class="idea-sheet-title">${escapeHtml(idea.title)}</p>
      <div class="idea-kinds" role="radiogroup" aria-label="Kind of video">${IDEA.KINDS.map(([k, l, hint]) => `<button type="button" class="idea-kind${k === kind ? ' is-on' : ''}" role="radio" aria-checked="${k === kind}" data-kind="${k}" title="${escapeHtml(hint)}">${escapeHtml(l)}${k === idea.kind ? ' <em>suggested</em>' : ''}</button>`).join('')}</div>
      <div class="idea-ways">${IDEA.WAYS.map(([w, l, icon, hint], i) => `
        <button type="button" class="idea-way${w === 'auto' ? ' is-marked' : ''}" data-way="${w}" style="--i:${i}">
          ${w === 'auto' ? '<em>Quickest</em>' : ''}
          <span class="idea-way-ico">${licon(icon, 22)}</span>
          <b>${escapeHtml(l)}</b>
          <small>${escapeHtml(hint)}</small>
        </button>`).join('')}</div>
      <p class="sc-note">Nothing is paid for until you see the pictures and the price.</p>`,
  });
  m.body.querySelectorAll('[data-kind]').forEach((b) => b.addEventListener('click', () => {
    kind = b.dataset.kind;
    m.body.querySelectorAll('[data-kind]').forEach((x) => { const on = x === b; x.classList.toggle('is-on', on); x.setAttribute('aria-checked', String(on)); });
  }));
  m.body.querySelectorAll('[data-way]').forEach((b) => b.addEventListener('click', async () => {
    m.body.querySelectorAll('[data-way]').forEach((x) => { x.disabled = true; });
    try {
      const out = await postDashboard(`/ideas/${encodeURIComponent(idea.id)}/make`, { clientName: state.activeClient, kind });
      m.close();
      if (onDone) onDone();
      // Words first, then the video: the caption is written on the post now,
      // and the Ad film picked here opens once the person clicks Use this.
      state.pendingAdFilm = { client: state.activeClient, taskId: out.taskId, topic: out.topic, way: b.dataset.way, kind: out.kind, idea: out.idea };
      location.hash = `#/posts?write=${encodeURIComponent(out.taskId)}`;
    } catch (err) {
      m.body.querySelectorAll('[data-way]').forEach((x) => { x.disabled = false; });
      showToast(err.message, 'error');
    }
  }));
}

// The post's Ad film, over the page (the post's video tools, Ad film open).
function openAdFilm({ taskId, topic, way = 'auto', kind = 'hero', idea = null, filmId = '' }) {
  state.studioHandoff = {
    client: state.activeClient, taskId, postTopic: topic, skillName: '', draft: '', aspect: '9:16', video: true,
    adFilm: { way, kind, filmId, idea: idea ? { id: idea.id, title: idea.title, angle: idea.angle || '', from: idea.from, ref: idea.ref || '' } : null },
  };
  openStudioSheet(() => { if (currentRoute() === '/posts') router(); });
}

function ideaCardHtml(i, n) {
  const used = i.status === 'used';
  return `<article class="idea-card sp-card s-${escapeHtml(i.status)}" data-idea="${escapeHtml(i.id)}" style="--i:${n}">
    <header><span class="idea-from f-${escapeHtml(i.from)}">${licon(IDEA.FROM_ICON[i.from] || 'lightbulb', 13)}${escapeHtml(i.fromLabel)}</span><span class="idea-kindtag">${escapeHtml(i.kindLabel)}</span></header>
    <h3>${escapeHtml(i.title)}</h3>
    ${i.angle ? `<p>${escapeHtml(i.angle)}</p>` : ''}
    ${i.link ? `<a class="sc-src" href="${escapeHtml(i.link)}" target="_blank" rel="noopener noreferrer">${licon('external-link', 12)} Where it was seen</a>` : ''}
    ${used ? '' : FIT_CHECK.html('idea', i.id)}
    <footer>
      ${used ? `<span class="idea-used">${licon('check', 14)} Made into a post</span>${i.postId ? '<a class="link-btn" href="#/posts">Open Posts</a>' : ''}`
    : `<button type="button" class="run-btn" data-make>Make from this</button>${i.status === 'notnow' ? '<button type="button" class="link-btn" data-back>Bring back</button>' : '<button type="button" class="link-btn" data-notnow>Not now</button>'}`}
    </footer>
  </article>`;
}

async function renderIdeas(view) {
  view.innerHTML = '<div class="empty-state">Loading...</div>';
  const [d] = await Promise.all([getDash(`/ideas?${mediaQ()}`), FIT_CHECK.load()]);
  const ideas = d.ideas;
  const groups = [['', 'All'], ['trend', 'Trends'], ['competitor', 'Competitors'], ['ad', 'Competitor ads'], ['customers', 'Customers']].filter(([k]) => !k || ideas.some((i) => i.from === k));
  if (!groups.some(([k]) => k === IDEA.filter)) IDEA.filter = '';
  const open = ideas.filter((i) => i.status === 'new' && (!IDEA.filter || i.from === IDEA.filter));
  const rest = ideas.filter((i) => i.status !== 'new' && (!IDEA.filter || i.from === IDEA.filter));
  view.innerHTML = `
    <div class="hero hero-wide"><h1>Ideas</h1></div>
    ${ideas.length ? `<div class="tr-filter idea-filter" role="group" aria-label="Show">${groups.map(([k, l]) => `<button type="button" class="tr-pill${IDEA.filter === k ? ' active' : ''}" data-f="${k}" aria-pressed="${IDEA.filter === k}">${escapeHtml(l)} ${ideas.filter((i) => i.status === 'new' && (!k || i.from === k)).length}</button>`).join('')}<span class="tr-pill-glide" aria-hidden="true"></span></div>
      <div class="idea-grid">${open.map(ideaCardHtml).join('') || '<p class="ic-note">No open ideas here.</p>'}</div>
      ${rest.length ? `<details class="ins-findings idea-rest"><summary>Made or put aside (${rest.length})</summary><div class="idea-grid">${rest.map(ideaCardHtml).join('')}</div></details>` : ''}`
    : `<div class="sc-empty">${licon('lightbulb', 40)}<h3>Ideas collect here</h3><p>Trends you could join, what competitors do, their ads you saved, and what customers keep asking about.</p>
        <div class="sc-form-foot"><a class="secondary-btn" href="#/insights?tab=trends">Find trends</a><a class="secondary-btn" href="#/insights?tab=competitors">Check competitors</a></div></div>`}`;
  const byId = Object.fromEntries(ideas.map((i) => [i.id, i]));
  const reload = () => renderIdeas(view);
  FIT_CHECK.wire(view);
  view.querySelectorAll('.idea-card').forEach((card) => {
    const i = byId[card.dataset.idea];
    const on = (sel, fn) => { const b = card.querySelector(sel); if (b) b.addEventListener('click', fn); };
    on('[data-make]', () => ideaMakeSheet(i, { onDone: reload }));
    const status = (st) => async () => {
      try { await postDashboard(`/ideas/${encodeURIComponent(i.id)}/status`, { clientName: state.activeClient, status: st }); reload(); } catch (err) { showToast(err.message, 'error'); }
    };
    on('[data-notnow]', status('notnow'));
    on('[data-back]', status('new'));
  });
  const bar = view.querySelector('.idea-filter');
  if (bar) {
    const glide = bar.querySelector('.tr-pill-glide');
    const place = (b, instant) => { if (!b) return; glide.style.transition = instant ? 'none' : ''; glide.style.width = `${b.offsetWidth}px`; glide.style.transform = `translateX(${b.offsetLeft}px)`; };
    place(bar.querySelector('.tr-pill.active'), true);
    bar.querySelectorAll('.tr-pill').forEach((b) => {
      b.addEventListener('mouseenter', () => place(b));
      b.addEventListener('click', () => { IDEA.filter = b.dataset.f; reload(); });
    });
    bar.addEventListener('mouseleave', () => place(bar.querySelector('.tr-pill.active')));
  }
}
