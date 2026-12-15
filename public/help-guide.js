/* ---- Help on every page (15 Dec 2026, the owner's choice) ----
 * The small ? by each page title opens a window that shows how the page
 * works as a tower: one floating platform a step, with a big number, the
 * thing the step is about hovering above it and what to do beside it, joined
 * by a dashed path from the first step to the last. After the Procedures
 * tower in Ben's DLMI spare-parts system (ZenBen5173, ProcedureTower.tsx),
 * rebuilt in plain JS with this dashboard's own colours. "See the page" shows
 * a real screenshot, taken from the look-only copy (PREVIEW=1).
 * Screenshots live in /guides/<key>.webp. A step is [icon, title, text]. */
(function () {
  const G = {
    home: { title: 'Home', steps: [
      ['bell', 'Look at the three numbers', 'What needs you, the posts out this week and the customer messages waiting.'],
      ['zap', 'Do this first', 'The most urgent thing. Its button does it, or opens the page where you do it.'],
      ['list-checks', 'Clear the boxes', 'Also needs you holds the rest. Check all shows the AI photos and videos one after another.'],
      ['calendar-days', 'See the week', 'Each post sits on its day. Click one to open it, or Add on an empty day. Its next step is written under the days.'],
      ['chart-column', 'How did it do?', 'Posts that are out and need you to type their numbers.'],
    ] },
    posts: { title: 'Posts', steps: [
      ['rows-3', 'Open a post', 'One row is one post, the soonest first. The dots show how far it is. Click the row to open its card.'],
      ['pen-line', 'Words', 'Change the draft if you like, then press Use this.'],
      ['image', 'Picture or Video', 'Add a photo opens the photo tools. Check every AI photo against your real product before it can go out.'],
      ['send', 'Post', 'Pick Now or At a time. The brand check runs first, then Approve. For an app you post yourself, Post copies the words and opens the app.'],
      ['chart-line', 'Results', 'Views, likes and comments come in by themselves for Facebook and Instagram. Type them for the other apps.'],
    ] },
    calendar: { title: 'Calendar', steps: [
      ['calendar-days', 'Read the month', 'Every post sits on its day, coloured by the step it is on. Festive and sales dates are marked.'],
      ['calendar-plus', 'Add on a day', 'Starts a post for that day.'],
      ['calendar-range', 'Move a post', 'Drag a post that is not scheduled yet to another day.'],
      ['calendar-clock', 'Change a scheduled post', 'Click it: Change the time, or Cancel.'],
    ] },
    ideas: { title: 'Ideas', steps: [
      ['lightbulb', 'Where ideas come from', 'Trends, competitor points, saved ads, and the topics customers write about often.'],
      ['wand-sparkles', 'Make from this', 'Pick Do it for me, Let me choose, or Change the idea first.'],
      ['calendar-check', 'Plan my week', 'Reads your open ideas first.'],
    ] },
    past: { title: 'Past posts', steps: [
      ['history', 'Look back', 'Every post that went out, newest first, with its picture, app, day and numbers.'],
      ['filter', 'Find the best', 'Pick an app or a time, sort by views, likes or comments, or search the words.'],
      ['repeat', 'Use again', 'Makes a new post with the same words and picture. Change what you need, then Use this.'],
    ] },
    profile: { title: 'Brand profile', steps: [
      ['message-square-quote', 'How your business sounds', 'Every draft follows this. Change it and Save; each save is kept as a version.'],
      ['file-up', 'Fill it in for me', 'Drop photos, a PDF or a price list, or paste your website. You tick what to keep.'],
      ['badge-check', 'Add your logo', 'Videos end with it.'],
    ] },
    shop: { title: 'Shop', steps: [
      ['plus', 'Add your products', 'One at a time, or from a sheet or your website. You tick what to keep.'],
      ['tag', 'Keep prices right', 'Drafts use them exactly as written here.'],
      ['circle-check', 'Check every 90 days', 'Press All still right if nothing changed.'],
    ] },
    sales: { title: 'Sales', steps: [
      ['file-spreadsheet', 'Add a sales report', 'From your shop or marketplace.'],
      ['chart-column', 'See what sells', 'Sales by channel and your top items, counted from the reports you added.'],
    ] },
    activity: { title: 'Activity', steps: [
      ['list-checks', 'See what went out', 'When, where, who prepared it and who approved it.'],
      ['calendar-range', 'Pick a period', 'At the top of the list.'],
      ['download', 'Keep a copy', 'Download CSV, or Print report.'],
    ] },
    settings: { title: 'Settings', steps: [
      ['target', 'Main goal', 'What your posts should bring: people seeing you, messages, sales or repeat customers.'],
      ['clock', 'Reply standard', 'How fast you want to answer customers, in your opening hours. Inbox overview counts against it.'],
      ['pause', 'Stop everything', 'The pause switch stops all sending and posting at once.'],
      ['plug', 'Connected apps and Ads', 'Switch an app on for this business, and set your money limits.'],
      ['users-round', 'Team and backup', 'Let a person in as Owner or Worker. Daily backup keeps 14 days of copies.'],
    ] },
    inbox: { title: 'Inbox overview', steps: [
      ['calendar-range', 'Pick the dates', 'A quick choice like Last 7 days, or click the dates to pick your own.'],
      ['clock', 'Read the four numbers', 'Waiting now, replied on time, typical reply time and late, in your opening hours only.'],
      ['smartphone', 'Compare the apps', 'Click an app to open its chats.'],
      ['reply', 'Answer the late ones', 'Needs a reply lists the most overdue first. Reply opens that chat.'],
      ['message-circle-more', 'Add a message', 'Paste one from anywhere and pick its app.'],
    ] },
    chats: { title: 'Chats', steps: [
      ['messages-square', 'Open a chat', 'Newest first, on the left.'],
      ['sparkles', 'Draft a reply', 'It writes one for you. Fill any [gaps] it marks.'],
      ['send', 'Send', 'Gmail and your linked WhatsApp number send from here after Yes, send now. For other apps it copies the reply and opens the app.'],
      ['user-round-check', 'Set Status and Found us on', 'They go on the customer’s line too.'],
      ['mail-open', 'Tidy your Gmail', 'Archive, read, star and label change your real Gmail. Delete only removes the email from here.'],
    ] },
    overview: { title: 'Overview', steps: [
      ['calendar-range', 'Pick the dates', 'A quick choice, or click the dates to pick your own. Compare them with another period if you like.'],
      ['zap', 'Do this first', 'The most useful next step, picked from these numbers.'],
      ['chart-line', 'Summary', 'Views, likes and comments, messages and sales, all counted from your own records.'],
      ['newspaper', 'Posts', 'Best first. Press Add the numbers on a row to type its results.'],
      ['message-circle', 'Customer topics', 'What people write about. Click a topic to read its messages.'],
    ] },
    competitors: { title: 'Competitors', steps: [
      ['user-plus', 'Add a competitor', 'Or press Who are my competitors? and tick the ones to follow.'],
      ['search', 'Check now', 'Reads their Instagram, website and the web. Every point shows where it was seen.'],
      ['external-link', 'Search Facebook ads', 'Type a name. Facebook Ad Library opens with the ads they run in Malaysia.'],
      ['clipboard', 'Bring the ad in', 'Paste a screenshot or its link, or Record the ad from the tab. It is kept under Their ads.'],
      ['eye', 'Watch it', 'Says why the ad works. Make our version keeps only its structure.'],
    ] },
    trends: { title: 'Trends', steps: [
      ['trending-up', 'Find trends for me', 'Searches for trends that could fit your business.'],
      ['filter', 'Pick the good ones', 'Filter by Use it, Maybe or Skip.'],
      ['maximize-2', 'Look closer', 'The full-screen icon shows why, how to join in, and where it was seen.'],
      ['clapperboard', 'Make from this', 'Starts a post or an Ad film from the trend.'],
    ] },
    ads: { title: 'Ads', steps: [
      ['megaphone', 'Advertise a post', 'One that is already out. Set how much, how many days and who sees it, check it and approve.'],
      ['folder-open', 'Group them in a campaign', 'Each has its own money and dates.'],
      ['chart-column', 'Read the results', 'Spend and results come from the apps, with Keep, Stop or Add money.'],
      ['wallet', 'Set the limits', 'Settings → Ads holds the money limits and Test or Real (owner only).'],
    ] },
    customers: { title: 'Customers', steps: [
      ['user-plus', 'They add themselves', 'Everyone who wrote to you is here. Import or Add customer is at the top right.'],
      ['list-filter', 'Find someone', 'The icons above the table search, filter, sort and download.'],
      ['refresh-cw', 'Status moves by itself', 'Talking on a reply, Bought when they paid, Lost after 30 quiet days. A change you make always wins.'],
      ['user-round', 'Open a customer', 'Their messages, groups and a note.'],
    ] },
  };

  function keyOf() {
    const route = typeof currentRoute === 'function' ? currentRoute() : '/';
    const q = new URLSearchParams(location.hash.split('?')[1] || '');
    if (route === '/') return 'home';
    if (route === '/inbox') return q.get('app') ? 'chats' : 'inbox';
    if (route === '/insights') {
      const tab = (typeof state !== 'undefined' && state.insTab) || 'numbers';
      return tab === 'competitors' ? 'competitors' : tab === 'trends' ? 'trends' : 'overview';
    }
    if (route === '/results') return 'ads';
    if (route === '/library') return 'profile';
    const k = route.slice(1);
    return G[k] ? k : '';
  }

  // The ? beside the page title.
  function addHelp(view) {
    const h1 = view.querySelector('h1');
    const key = keyOf();
    if (!h1 || !G[key] || h1.querySelector('.help-q')) return;
    h1.insertAdjacentHTML('beforeend', `<button type="button" class="help-q" aria-label="How to use ${G[key].title}" title="How to use this page" data-help="${key}">${licon('circle-help', 18)}</button>`);
  }

  let open = null;
  function close() { if (open) { const m = open; open = null; m.close(); } }

  // One platform, drawn: white top, two sides, a coloured edge and a few boxes.
  function slab(i) {
    const W = 320; const H = 160; const T = 22;
    const box = ([x, y, s]) => { const h = s / 2; return `<g transform="translate(${x - s} ${y - s})"><polygon class="tw-b1" points="${s},0 ${2 * s},${h} ${s},${2 * h} 0,${h}"/><polygon class="tw-b2" points="0,${h} ${s},${2 * h} ${s},${2 * h + s} 0,${h + s}"/><polygon class="tw-b3" points="${s},${2 * h} ${2 * s},${h} ${2 * s},${h + s} ${s},${2 * h + s}"/></g>`; };
    const boxes = [[W * 0.74, H * 0.42, 22], [W * 0.82, H * 0.5, 15], [W * 0.2, H * 0.47, 18]].filter((_, k) => (i + k) % 3 !== 0);
    return `<svg class="tw-slab" viewBox="-2 -2 ${W + 4} ${H + T + 4}" aria-hidden="true">
      <polygon class="tw-left" points="0,${H / 2} ${W / 2},${H} ${W / 2},${H + T} 0,${H / 2 + T}"/>
      <polygon class="tw-right" points="${W / 2},${H} ${W},${H / 2} ${W},${H / 2 + T} ${W / 2},${H + T}"/>
      <polygon class="tw-top" points="${W / 2},0 ${W},${H / 2} ${W / 2},${H} 0,${H / 2}"/>
      <line class="tw-edge" x1="4" y1="${H / 2 + 2}" x2="${W / 2}" y2="${H - 1}"/>
      ${boxes.map(box).join('')}
    </svg>`;
  }
  const level = ([ic, title, text], i) => `<li class="tw-level${i % 2 ? ' is-flip' : ''} c${i % 4}">
    <div class="tw-plat" aria-hidden="true"><div class="tw-lift">${slab(i)}<span class="tw-shade"></span><span class="tw-obj">${licon(ic, 28)}</span></div><b class="tw-n">${i + 1}</b></div>
    <div class="tw-say"><h3>${escapeHtml(title)}</h3><p>${escapeHtml(text)}</p></div>
  </li>`;

  // The dashed path through the middle of every platform, measured again
  // whenever the window changes size.
  function drawPath(tower) {
    const box = tower.getBoundingClientRect();
    const pts = [...tower.querySelectorAll('.tw-plat')].map((p) => {
      // offsets, not the rectangle: a platform still rising must not bend it
      let x = p.offsetWidth / 2; let y = p.offsetHeight * 0.45;
      for (let n = p; n && n !== tower; n = n.offsetParent) { x += n.offsetLeft; y += n.offsetTop; }
      return [Math.round(x), Math.round(y)];
    });
    const svg = tower.querySelector('.tw-path');
    if (pts.length < 2 || !box.width) { svg.innerHTML = ''; return; }
    const d = pts.slice(1).reduce((s, [x, y], i) => { const [px, py] = pts[i]; const my = (py + y) / 2; return `${s} C${px} ${my} ${x} ${my} ${x} ${y}`; }, `M${pts[0][0]} ${pts[0][1]}`);
    svg.setAttribute('width', tower.offsetWidth);
    svg.setAttribute('height', tower.offsetHeight);
    svg.innerHTML = `<path class="tw-road" d="${d}"/><path class="tw-dash" d="${d}"/><circle class="tw-dot" r="6" style="offset-path:path('${d}')"/>`;
  }

  function show(key) {
    const g = G[key];
    if (!g) return;
    close();
    const m = openModal({
      title: `How to use ${g.title}`, size: 'lg',
      html: `<div class="tw">
        <div class="tw-bar"><button type="button" class="secondary-btn" data-tw-shot aria-expanded="false">${licon('image', 15)} <span>See the page</span></button></div>
        <figure class="tw-shot" hidden><img src="/guides/${key}.webp" alt="The ${escapeHtml(g.title)} page" loading="lazy"></figure>
        <div class="tw-tower"><svg class="tw-path" aria-hidden="true"></svg><ol>${g.steps.map(level).join('')}</ol></div>
      </div>`,
      onClose: () => { ro.disconnect(); io.disconnect(); if (open === m) open = null; },
    });
    open = m;
    const tower = m.body.querySelector('.tw-tower');
    const ro = new ResizeObserver(() => drawPath(tower));
    ro.observe(tower);
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.2 });
    tower.querySelectorAll('.tw-level').forEach((l) => io.observe(l));
    const btn = m.body.querySelector('[data-tw-shot]');
    const fig = m.body.querySelector('.tw-shot');
    fig.querySelector('img').addEventListener('error', () => { fig.remove(); btn.remove(); });
    btn.addEventListener('click', () => {
      fig.hidden = !fig.hidden;
      btn.setAttribute('aria-expanded', String(!fig.hidden));
      btn.querySelector('span').textContent = fig.hidden ? 'See the page' : 'Hide the page';
    });
  }

  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-help]');
    if (b) { e.preventDefault(); e.stopPropagation(); show(b.dataset.help); }
  });
  window.addEventListener('hashchange', close);

  // Pages redraw themselves (tabs, chats), and opening a page puts a new
  // #view in place of the old one (router in app.js). So watch what holds
  // it, which stays, and look #view up again each time.
  function watch() {
    const first = document.getElementById('view');
    if (!first) return;
    let queued = false;
    const add = () => { queued = false; const view = document.getElementById('view'); if (view) addHelp(view); };
    new MutationObserver(() => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(add);
    }).observe(first.parentElement, { childList: true, subtree: true });
    add();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watch); else watch();
  window.HELP = { show, keys: Object.keys(G) };
}());
