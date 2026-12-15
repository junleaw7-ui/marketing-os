/* ---- Help on every page (15 Dec 2026, the owner's choice) ----
 * Help and All tools left the menu. Each page title has a small ? that
 * opens a side panel (after the Component Library's Drawer / Sheet: slides
 * in from the right over a dimmed page, Esc or the backdrop closes it,
 * focus goes in and comes back) with a real screenshot of the page, taken
 * from the look-only copy (PREVIEW=1) with test data, and 3 to 6 steps.
 * Screenshots live in /guides/<key>.webp. */
(function () {
  const G = {
    home: { title: 'Home', shot: 'home', steps: [
      'The three numbers show what needs you, the posts out this week and the customer messages waiting.',
      'Do this first is the most urgent thing. Its button does it, or opens the page where you do it.',
      'Also needs you holds the rest in boxes. Check all shows the AI photos and videos one after another.',
      'This week shows each post on its day. Click a post to open it, or Add on an empty day.',
      'Under the days, each post says its next step. Click it to carry on where it stopped.',
      'How did it do? lists posts that are out and need you to type their numbers.',
    ] },
    posts: { title: 'Posts', shot: 'posts', steps: [
      'Each row is one post: the app, the topic, its step dots and what it still needs. The soonest post day is first.',
      'Click a row to open its card. A card has four steps: Words, Picture (Video on a video post), Post and Results.',
      'In Words, change the draft if you like and press Use this.',
      'Add a photo (Add a video on a video post) opens the photo tools over the post: your product photo, Make a photo and Make a video, in any order. Check every AI photo against your real product before it can go out.',
      'Post (Send for WhatsApp and email): pick Now or At a time. The brand check runs first, then Approve.',
      'For an app you post yourself, Post copies the words, opens the app and finishes the post. Undo is there for a few seconds.',
    ] },
    calendar: { title: 'Calendar', shot: 'calendar', steps: [
      'Every post sits on its day, coloured by the step it is on. Festive and sales dates are marked.',
      'The arrows at the top go to the month before or after. Today brings you back.',
      'Add on a day starts a post for that day.',
      'Drag a post that is not scheduled yet to another day. A scheduled post has Change the time and Cancel.',
    ] },
    ideas: { title: 'Ideas', shot: 'ideas', steps: [
      'Ideas come from trends, competitor points, saved ads and the topics customers write about often.',
      'Make from this asks how: Do it for me, Let me choose, or Change the idea first.',
      'Plan my week reads the open ideas first.',
    ] },
    past: { title: 'Past posts', shot: 'past', steps: [
      'Every post that went out, newest first, with its picture, app, day and the numbers it got.',
      'Pick an app or a time, sort by the most views, likes or comments, or search the words.',
      'Use again makes a new post with the same words and picture. Change what you need, then Use this.',
      'Plans, advice and number notes are in Posts, under Advice and plans.',
    ] },
    profile: { title: 'Brand profile', shot: 'profile', steps: [
      'How your business sounds is what every draft follows. Change it and Save; each save is kept as a version.',
      'Drop photos, screenshots, a PDF or a price list, or paste your website, to fill it in for you. You tick what to keep.',
      'Add your logo: videos end with it.',
    ] },
    shop: { title: 'Shop', shot: 'shop', steps: [
      'Your products and prices. Drafts use them exactly as written here.',
      'Add an item, or bring them in from a sheet or your website and tick what to keep.',
      'Every 90 days you are asked to check the prices: press All still right if nothing changed.',
    ] },
    sales: { title: 'Sales', shot: 'sales', steps: [
      'Add a sales report from your shop or marketplace.',
      'See sales by channel and your top items, counted from the reports you added.',
    ] },
    activity: { title: 'Activity', shot: 'activity', steps: [
      'Everything that went out or was stopped: when, where, who prepared it and who approved it.',
      'Pick a period at the top.',
      'Download CSV or Print report to keep a copy.',
    ] },
    settings: { title: 'Settings', shot: 'settings', steps: [
      'Main goal: what your posts should bring (people seeing you, messages, sales or repeat customers).',
      'Reply standard: how fast you want to answer customers, in your opening hours. All messages counts against it.',
      'Sending and posting has the pause switch: it stops all sending and posting at once.',
      'Connected apps: switch an app on for this business. Ads holds the money limits.',
      'Team: let a person in, as Owner or Worker. Daily backup keeps 14 days of copies.',
    ] },
    inbox: { title: 'All messages', shot: 'inbox', steps: [
      'Your reply standard is at the top. Change sets it (owner only).',
      'The cards count what is waiting, how many were answered on time, the typical reply time and what is late, in opening hours only.',
      'By app: click an app to open its chats.',
      'Needs a reply lists the most overdue first. Reply opens that chat.',
      'Add a message: paste one from anywhere and pick its app.',
    ] },
    chats: { title: 'Chats', shot: 'chats', steps: [
      'Your chats are on the left, newest first. Click one to open it on the right.',
      'Draft a reply writes one for you. Fill any [gaps] it marks.',
      'Send: Gmail and your linked WhatsApp number send from here after Yes, send now. For other apps it copies the reply and opens the app.',
      'Set Status and Found us on: they go on the customer’s line too.',
      'In Gmail, the icons above an email archive it, mark it read or unread, star it or add a label in your real Gmail. Delete only removes it from here.',
    ] },
    overview: { title: 'Overview', shot: 'overview', steps: [
      'Pick the period at the top. Every number is counted from your own records; "no numbers yet" means none came in, never 0.',
      'Summary, Posts and Customer topics are three views: click one to switch.',
      'Do this first is the most useful next step, picked by fixed rules from these numbers.',
      'In Posts, press Add the numbers on a row to type its views, likes and comments.',
      'In Customer topics, click a topic to read its messages.',
      'The … button has Your sheets, Your topics, Write a note and Past reports.',
    ] },
    competitors: { title: 'Competitors', shot: 'competitors', steps: [
      'Add a competitor, or press Who are my competitors? and tick the ones to follow.',
      'Check now reads their Instagram, their website and the web. Every point shows where it was seen.',
      'Show previews loads the pictures of what was found.',
      'The full-screen icon opens everything found. Their posts play there when the app allows it.',
    ] },
    trends: { title: 'Trends', shot: 'trends', steps: [
      'Find trends for me searches for trends that could fit your business.',
      'Filter by Use it, Maybe or Skip.',
      'The full-screen icon shows why, how to join in, and where it was seen. The original plays there when the app allows it.',
      'Make from this starts a post or an Ad film from the trend.',
    ] },
    ads: { title: 'Ads', shot: 'ads', steps: [
      'Advertise a post that is already out: set how much, how many days and who sees it, check it and approve.',
      'Campaigns group your ads with their own money and dates.',
      'Each campaign shows spend and results counted from the apps, and Keep, Stop or Add money.',
      'Limits and Test or Real are in Settings → Ads (owner only).',
    ] },
    customers: { title: 'Customers', shot: 'customers', steps: [
      'Everyone who wrote to you, added from your messages. Import or Add customer is at the top right.',
      'The icons above the table search, filter, sort and download.',
      'Status moves by itself: Talking on a reply, Bought when they write they paid or a sales sheet shows it, Lost after 30 quiet days. A change you make yourself always wins.',
      'Click a customer to see their messages, groups and a note.',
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
  function close() {
    if (!open) return;
    const { el, back } = open;
    open = null;
    el.classList.remove('is-open');
    document.removeEventListener('keydown', onKey);
    setTimeout(() => el.remove(), matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 280);
    if (back && document.body.contains(back)) back.focus();
  }
  function onKey(e) { if (e.key === 'Escape') close(); }

  function show(key, from) {
    const g = G[key];
    if (!g) return;
    close();
    const el = document.createElement('div');
    el.className = 'help-sheet';
    el.innerHTML = `
      <div class="help-backdrop" data-help-close></div>
      <aside class="help-panel" role="dialog" aria-modal="true" aria-labelledby="help-h" tabindex="-1">
        <header class="help-head"><div><span class="help-eyebrow">How to use</span><h2 id="help-h">${escapeHtml(g.title)}</h2></div>
          <button type="button" class="help-x" data-help-close aria-label="Close">${licon('x', 18)}</button></header>
        <figure class="help-shot"><img src="/guides/${g.shot}.webp" alt="The ${escapeHtml(g.title)} page" loading="lazy" onerror="this.closest('figure').remove()"></figure>
        <ol class="help-steps">${g.steps.map((s, i) => `<li style="--i:${i}"><span class="help-n">${i + 1}</span><p>${escapeHtml(s)}</p></li>`).join('')}</ol>
      </aside>`;
    document.body.appendChild(el);
    open = { el, back: from };
    el.querySelectorAll('[data-help-close]').forEach((b) => b.addEventListener('click', close));
    document.addEventListener('keydown', onKey);
    requestAnimationFrame(() => { el.classList.add('is-open'); el.querySelector('.help-panel').focus(); });
  }

  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-help]');
    if (b) { e.preventDefault(); e.stopPropagation(); show(b.dataset.help, b); }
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
