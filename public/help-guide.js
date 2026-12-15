/* ---- Help on every page (15 Dec 2026, the owner's choice) ----
 * The small ? by each page title starts a guide on the real page: the page
 * dims, one part is lit up with what to do beside it, and Next moves the light
 * to the next part. Nothing can be pressed while it runs, so it never sends,
 * saves or deletes; it only opens a post or a view to show what is inside.
 * It replaced a window of pictured steps the same day.
 *
 * A step is [what to light up, title, what to do, what to open first]. A step
 * whose part is not on the page now (no posts yet, say) is left out. */
(function () {
  const POST = '.post-card.is-open ';
  const ROW = '.post-row';
  const G = {
    home: { title: 'Home', steps: [
      ['#home-body > :first-child:not(.hm-first)', 'Your day in three numbers', 'What needs you, the posts out this week and the customers waiting.'],
      ['.hm-first', 'Start here', 'This is the most urgent thing. Press its button and you go straight to it.'],
      ['.hm-box', 'Then clear the boxes', 'Everything else that needs you, sorted. Click a line to open it.'],
      ['.home-week', 'See your week', 'Click a post to open it. Press Add on an empty day to start one.'],
      ['[data-new-post]', 'Make a new post', 'Press this any time.'],
    ] },
    posts: { title: 'Posts', steps: [
      [ROW, 'Click a post to open it', 'Each row is one post, the soonest first. The dots show how far it is.'],
      [`${POST}.post-step`, 'Check the words', 'Change them if you like, then press Use this.', ROW],
      [`${POST}.post-left`, 'Check the picture', 'This is how it will look in the app. Press the button under it to add or change the picture.', ROW],
      [`${POST}.po`, 'Send it out', 'Pick Now or At a time, then press Post. You approve it once more before it goes out.', ROW],
      [`${POST}.ptrail`, 'See where it is', 'Who did each step, and when. After it is out, its results show here too.', ROW],
      ['#plan-again', 'Plan a whole week', 'It writes a list of posts for you to pick from.'],
    ] },
    calendar: { title: 'Calendar', steps: [
      ['.cal-grid', 'Every post on its day', 'Click one to open it. Drag one that is not scheduled yet to another day.'],
      ['.cal-leg', 'What the colours mean', 'Click a colour to show only those posts.'],
      ['.cal-add', 'Add a post on a day', 'Press Add on the day you want.'],
      ['.cal-noday-list', 'Posts with no day yet', 'Drag them onto the calendar.'],
    ] },
    ideas: { title: 'Ideas', steps: [
      ['.idea-card', 'One card is one idea', 'From trends, competitors, saved ads and what customers ask.'],
      ['.idea-card [data-make]', 'Turn it into a post', 'Press Make from this, then pick Do it for me or Let me choose.'],
      ['.idea-card [data-notnow]', 'Not for you?', 'Press Not now to put it away.'],
      ['.tr-pill.active', 'Show one kind', 'Pick where the ideas came from.'],
    ] },
    past: { title: 'Past posts', steps: [
      ['.pp-card', 'Posts that went out', 'With their picture, day and the numbers they got.'],
      ['.pp-bar', 'Find the best ones', 'Pick an app or a time, or sort by the most views or likes.'],
      ['.pp-again', 'Use it again', 'Makes a new post with the same words and picture.'],
    ] },
    profile: { title: 'Brand profile', steps: [
      ['#pf-about-drop', 'Let it fill itself in', 'Drop photos, a PDF or a price list here. You tick what to keep.'],
      ['#pf-about-url', 'Or use your website', 'Paste your address and press Read my website.'],
      ['#pf-brand-card', 'How your business sounds', 'Every draft follows this. Click the words to change them.'],
      ['#pf-save', 'Save', 'Each save is kept, so you can go back to an older one.'],
      ['#pf-logo', 'Add your logo', 'Videos end with it.'],
    ] },
    shop: { title: 'Shop', steps: [
      ['#shop-drop', 'Add many at once', 'Drop photos or a price list here. You tick what to keep.'],
      ['#shop-new', 'Or add one', 'Type its name, price and photo.'],
      ['.cat-card', 'Your product', 'Drafts use the name and price exactly as they are here. Click it to change them.'],
      ['.cat-card [data-post]', 'Post about it', 'Starts a new post for this product.'],
      ['#shop-checked', 'Prices still right?', 'Press this when you have checked them.'],
    ] },
    sales: { title: 'Sales', steps: [
      ['#sales-add', 'Add a sales report', 'The file from your shop, Shopee or Lazada.'],
      ['#sales-fix .fix-list', 'Fix the rows it could not read', 'Fill the missing box and press Add it, or Leave it out.'],
      ['.kpi-row', 'Your sales', 'Counted from the reports you added.'],
      ['.chart-card', 'What sells', 'Your top items and where they sold.'],
    ] },
    activity: { title: 'Activity', steps: [
      ['.act-list section', 'What went out', 'Click a line to see who prepared it and who approved it.'],
      ['.ar-tab.on', 'Show one kind', 'All, or only what was sent, posted or stopped.'],
      ['.act-period', 'Pick a period', 'This week, this month, and so on.'],
      ['.act-print', 'Keep a copy', 'Print it, or use the icon beside it for a spreadsheet file.'],
    ] },
    settings: { title: 'Settings', steps: [
      ['#settings-goal', 'Your main goal', 'Pick what your posts should bring. The advice follows it.'],
      ['#settings-sla', 'How fast you reply', 'Set the time and your opening hours. Inbox overview counts against it.'],
      ['#settings-sending', 'Stop everything', 'The pause switch stops all sending and posting at once.'],
      ['#settings-ads', 'Your ad money', 'Set the most you spend in a month and on one ad.'],
      ['#settings-apps', 'Connect an app', 'Switch it on for this business.'],
      ['#settings-team', 'Let a person in', 'As Owner or Worker.'],
    ] },
    inbox: { title: 'Inbox overview', steps: [
      ['.rg-bar', 'Pick the dates', 'A quick choice, or click the dates for your own.'],
      ['.ms-kpis', 'How fast you reply', 'Who is waiting now, how many you answered on time, and what is late.'],
      ['.ms-apps', 'Compare the apps', 'Click an app to open its chats.'],
      ['.ms-needs', 'Answer these first', 'The most late is at the top. Press Reply to open the chat.'],
      ['#ib-add-btn', 'Add a message', 'Paste one from an app that is not connected.'],
    ] },
    chats: { title: 'Chats', steps: [
      ['.ibx-items', 'Pick a chat', 'The newest is at the top.'],
      ['.inbox-draft', 'Let it write the reply', 'Press Draft a reply. Fill in any [gap] it leaves.'],
      ['.ib-send', 'Send it', 'Gmail and your linked WhatsApp number send from here after you say yes. For other apps it copies the reply and opens the app.'],
      ['.gm-bar', 'Tidy your Gmail', 'Archive, mark as read, star or label. It changes your real Gmail.'],
    ] },
    overview: { title: 'Overview', steps: [
      ['.rg-bar', 'Pick the dates', 'A quick choice, or click the dates for your own.', '#ov-t-summary'],
      ['.ov .hm-first', 'Do this first', 'The most useful next step from these numbers.', '#ov-t-summary'],
      ['.ov .ov-card', 'From seen to sold', 'How many saw you, wrote to you and bought.', '#ov-t-summary'],
      ['#ov-pane', 'Your posts, best first', 'Press Add the numbers on a post to type its results.', '#ov-t-posts'],
      ['#ov-pane', 'What customers ask about', 'Click a topic to read the messages.', '#ov-t-topics'],
    ] },
    competitors: { title: 'Competitors', steps: [
      ['[data-sc-add]', 'Add a competitor', 'Type their name and their Instagram, Facebook or website.'],
      ['[data-sc-suggest]', 'Not sure who they are?', 'It searches, and you tick the ones to follow.'],
      ['[data-sc-check]', 'See what they are doing', 'Reads their Instagram, website and the web. Each point shows where it was seen.'],
      ['.adl-search', 'Find their Facebook ads', 'Opens Facebook in a new tab. Copy a screenshot of the ad, come back and press Paste the ad.'],
      ['.adl-card', 'The ads you saved', 'Open one to see why it works, then Make our version.'],
    ] },
    trends: { title: 'Trends', steps: [
      ['[data-tr-find]', 'Find trends', 'Press this. It takes 2 to 4 minutes, and you can leave the page.'],
      ['.tr-filter', 'Keep the good ones', 'Show only Use it, Maybe or Skip.'],
      ['.tr-card', 'Read a trend', 'What it is, where it was seen and if it fits you.'],
      ['.tr-card [data-tr-make]', 'Use it', 'Starts a post from this trend.'],
    ] },
    ads: { title: 'Ads', steps: [
      ['[data-bo]', 'Advertise a post', 'Pick a post that is already out, how much and how many days. You approve before any money is used.'],
      ['.cp-card', 'Your campaigns', 'Each shows what it spent and what it brought.'],
      ['.bo-card', 'Your ads', 'See where each one is. Press Stop to end it.'],
      ['.rg-bar', 'Pick the dates', 'The results below follow them.'],
      ['.ar-next', 'What to do next', 'Which ad to fix, keep or stop.'],
    ] },
    customers: { title: 'Customers', steps: [
      ['#cu-body tr', 'Click a customer', 'See their messages, groups and a note. People who write to you are added by themselves.'],
      ['.dt-bar', 'Find someone', 'Search, filter, sort or download.'],
      ['#cu-fix', 'Fix the rows it could not read', 'Fill the missing box and press Add it, or Leave it out.'],
      ['#cu-imp', 'Bring in a list', 'A contacts file or a spreadsheet.'],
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

  /* ---- The guide itself ---- */
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The first one on the page that can really be seen.
  const find = (sel) => [...document.querySelectorAll(`#view ${sel}`)].find((e) => e.offsetParent && e.getBoundingClientRect().width > 4 && e.getBoundingClientRect().height > 4) || null;
  const isOpen = (b) => ['aria-selected', 'aria-expanded', 'aria-pressed'].some((a) => b.getAttribute(a) === 'true') || b.classList.contains('on');
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  let open = null;
  function close() {
    if (!open) return;
    const o = open;
    open = null;
    cancelAnimationFrame(o.raf);
    document.removeEventListener('keydown', onKey, true);
    o.el.classList.remove('is-on');
    setTimeout(() => o.el.remove(), still() ? 0 : 200);
    const back = document.querySelector('#view .help-q');
    if (back) back.focus({ preventScroll: true });
  }
  function onKey(e) {
    if (!open) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); return; }
    if (e.key === 'ArrowRight') { e.preventDefault(); go(1); return; }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); return; }
    if (e.key === 'Tab') { // stays in the guide
      const all = [...open.el.querySelectorAll('button:not([disabled])')];
      const at = all.indexOf(document.activeElement);
      e.preventDefault();
      all[(at + (e.shiftKey ? -1 : 1) + all.length) % all.length].focus();
    }
  }

  // Puts the light on the part and the words beside it, where there is room.
  function place(o) {
    if (o.i < 0) return;
    if (!o.at.isConnected) o.at = find(o.steps[o.i][0]) || o.at;

    const r = o.at.getBoundingClientRect();
    const W = document.documentElement.clientWidth;
    const H = window.innerHeight;
    const pad = 8;
    const x = Math.max(4, r.left - pad); const y = Math.max(4, r.top - pad);
    const w = Math.min(W - 4, r.right + pad) - x; const h = Math.min(H - 4, r.bottom + pad) - y;
    const key = [x, y, w, h, W, H, o.i].map(Math.round).join();
    if (key === o.key) return;
    o.key = key;
    const hole = o.el.querySelector('.tour-hole').style;
    hole.transform = `translate(${x}px, ${y}px)`; hole.width = `${Math.max(0, w)}px`; hole.height = `${Math.max(0, h)}px`;
    const say = o.el.querySelector('.tour-say');
    if (W <= 640) { say.style.transform = ''; say.dataset.side = 'sheet'; say.classList.toggle('is-top', y + h / 2 > H * 0.6); return; }
    const sw = say.offsetWidth; const sh = say.offsetHeight; const gap = 16;
    const clampX = (v) => Math.max(12, Math.min(W - sw - 12, v)); const clampY = (v) => Math.max(12, Math.min(H - sh - 12, v));
    const spot = H - (y + h) >= sh + gap + 8 ? ['below', clampX(x), y + h + gap]
      : y >= sh + gap + 8 ? ['above', clampX(x), y - sh - gap]
        : W - (x + w) >= sw + gap + 8 ? ['right', x + w + gap, clampY(y + 12)]
          : x >= sw + gap + 8 ? ['left', x - sw - gap, clampY(y + 12)]
            : ['in', clampX(x + w - sw - 16), clampY(y + h - sh - 16)];
    say.dataset.side = spot[0];
    say.style.transform = `translate(${Math.round(spot[1])}px, ${Math.round(spot[2])}px)`;
    say.style.setProperty('--nib', `${Math.round(Math.max(22, Math.min(sw - 22, x + Math.min(w, 120) / 2 - spot[1])))}px`);
  }

  async function go(by) {
    const o = open;
    if (!o || o.busy) return;
    let n = o.i + by;
    if (n >= o.steps.length) { close(); return; }
    o.busy = true;
    while (n >= 0 && n < o.steps.length) {
      const [sel, , , first] = o.steps[n];
      const opener = first && find(first);
      if (opener && !isOpen(opener)) { o.opened = Date.now(); opener.click(); await wait(350); }
      let at = find(sel);
      for (let t = 0; !at && t < 8; t += 1) { await wait(150); if (open !== o) return; at = find(sel); }
      if (open !== o) return;
      if (at) {
        o.i = n; o.at = at; o.key = '';
        const r = at.getBoundingClientRect();
        const tall = r.height > window.innerHeight * 0.55;
        const y = window.scrollY + r.top - (tall ? 90 : (window.innerHeight - r.height) / 2);
        window.scrollTo({ top: Math.max(0, y), behavior: still() ? 'auto' : 'smooth' });
        write(o);
        o.busy = false;
        return;
      }
      n += by < 0 ? -1 : 1; // not on the page now: the next one
    }
    o.busy = false;
    if (by > 0) close();
  }

  function write(o) {
    const [, title, text] = o.steps[o.i];
    const say = o.el.querySelector('.tour-say');
    const last = o.i === o.steps.length - 1;
    say.innerHTML = `
      <button type="button" class="tour-x" data-t="x" aria-label="Close the guide">${licon('x', 16)}</button>
      <div class="tour-words" aria-live="polite"><h2>${escapeHtml(title)}</h2><p>${escapeHtml(text)}</p></div>
      <footer><span class="tour-dots" role="img" aria-label="Step ${o.i + 1} of ${o.steps.length}">${o.steps.map((s, i) => `<i class="${i === o.i ? 'on' : ''}"></i>`).join('')}</span>
        <button type="button" class="secondary-btn" data-t="back"${o.i ? '' : ' disabled'}>Back</button>
        <button type="button" class="run-btn" data-t="next">${last ? 'Done' : 'Next'}</button></footer>`;
    say.querySelector('[data-t="next"]').focus({ preventScroll: true });
  }

  function show(key) {
    const g = G[key];
    if (!g) return;
    close();
    const steps = g.steps.filter(([sel, , , first]) => find(sel) || (first && find(first)));
    if (!steps.length) { showToast('There is nothing on this page to show yet.', 'info'); return; }
    const el = document.createElement('div');
    el.className = 'tour';
    el.innerHTML = `<div class="tour-hole"></div><div class="tour-say" role="dialog" aria-modal="true" aria-label="How to use ${escapeHtml(g.title)}"></div>`;
    document.body.appendChild(el);
    const o = { el, steps, i: -1, at: null, key: '', busy: false, opened: 0, raf: 0 };
    open = o;
    el.querySelector('.tour-say').addEventListener('click', (e) => {
      const b = e.target.closest('[data-t]');
      if (b) { if (b.dataset.t === 'x') close(); else go(b.dataset.t === 'next' ? 1 : -1); }
    });
    document.addEventListener('keydown', onKey, true);
    const follow = () => { if (open !== o) return; place(o); o.raf = requestAnimationFrame(follow); };
    follow();
    go(1).then(() => { if (open === o) requestAnimationFrame(() => el.classList.add('is-on')); });
  }

  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-help]');
    if (b) { e.preventDefault(); e.stopPropagation(); show(b.dataset.help); }
  });
  // Another page ends it, but not a view the guide opened itself.
  window.addEventListener('hashchange', () => { if (open && Date.now() - open.opened > 800) close(); });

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
