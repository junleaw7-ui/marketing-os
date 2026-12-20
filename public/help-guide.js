/* ---- Help on every page (15 Dec 2026; one short guide per place since 16 Dec, the owner's choice) ----
 * The small ? by a title starts a guide on the real page: the page dims a
 * little, one part is lit up, and the card beside it says what to do. Each
 * guide covers only its own place: a page's guide stops at that page, and the
 * windows used from many pages (New post, the photo tools, Make from this)
 * have their own ?, so nothing is told twice.
 * Nothing is locked: the light only points, and the guide never presses
 * anything. When the person has done a step it moves on; when a box is left
 * empty the light goes to that box, and back once it is filled in. Before a
 * press that makes something real, the card says so.
 *
 * A step is s(what to light up, title, what to do, options):
 *   press  done by pressing the lit part; the card says Skip, not Next
 *   until  ... and done only once this is on the page
 *   gone   ... and done only once this has left the page
 *   opens  it opens something that can take a few seconds
 *   skip   leave the step out when this is already on the page
 *   when   show the step only when this is on the page (a selector or a function)
 * A line that starts with ~ is a note, not something to do.
 * w(...) is the same for a part in a window over the page. A step whose part
 * is not there is left out. */
(function () {
  const s = (sel, title, lines, opt = {}) => ({ sel, title, lines: [].concat(lines), ...opt });
  const w = (sel, title, lines, opt = {}) => s(sel, title, lines, { win: true, ...opt });
  const OPEN = '.post-card.is-open ';
  const NEWPOST = { press: true, until: '.np-tiles, .np-form' };
  const OWN = '~It has its own ? inside.';
  const tab = (id) => ({ press: true, until: `${id}[aria-selected="true"]`, skip: `${id}[aria-selected="true"]` });

  // New post, from the first tile to Write my draft.
  const NEW = [
    w('.np-tiles', 'Pick what to make', 'Press the one closest to what you want to say.', { press: '.np-tile', until: '.np-form', opens: true }),
    w('.np-sec:has(.np-apps)', 'Pick the apps', ['Press every app you want it on. The first one is picked for you.', 'Press a picked one again to take it off.']),
    w('#np-items', 'Pick your product', 'Press the product this post is about, or type it in the box under the list.'),
    w('.np-sec:has(#np-other)', 'Say what it is about', 'Type it in the box. A few words are enough.', { when: () => !document.querySelector('#np-items') }),
    w('.np-sec:has(#np-topics)', 'Pick a topic, if you like', 'It suggests topics with opening lines. You can leave this out.'),
    w(':is(.np-sec:has(#np-deals), .np-sec:has(#np-dates), .np-sec:has(#np-extra))', 'Leave the rest if you like', 'From here down is up to you. Only what you pick goes in the post.'),
    w('#np-go', 'Ready to write it?', ['Press Write my draft, and your post opens.', '~This makes a real post. Only looking? Close this window instead.'], { press: true, gone: '.np-form' }),
  ];
  // The photo and video tools over a post: to check what is already on the
  // post, or to make something new.
  const toolsTitle = () => (document.querySelector('#studio-sheet h1') || {}).textContent || '';
  const checking = () => Boolean(document.querySelector(`${OPEN}.post-pic-step [data-act="studio"]`));
  const making = () => !checking();
  const videoTools = () => making() && /^Video/.test(toolsTitle());
  const photoTools = () => making() && /^Picture/.test(toolsTitle());
  const COMPARE = [
    ['#studio-sheet .run-btn[data-m-check]', 'Compare it', 'Press Compare and check. It shows beside your real photo.', { press: true, until: '#media-modal .sched-box', opens: true }],
    ['#media-modal .sched-box', 'Is the product the same?', ['Look at the label, the shape and the colour.', 'Tick the box only if they match your real product.', 'Then press the main button.']],
  ];

  // The photo and video tools, over a post.
  const PHOTOS = [
    w(...COMPARE[0].slice(0, 3), { ...COMPARE[0][3], when: checking }),
    w(...COMPARE[1]),
    w('#studio-sheet .studio-source', 'Pick your product photo', ['Press the name to see your photos, or upload a new one.', 'Happy with it as it is? Press Add to this post.', 'Want a new scene or a video from it? Press Next.'], { when: making }),
    w('#studio-sheet #st-vkinds', 'Pick the kind of video', 'Moving photos is free. The kinds with AI clips show their price first.', { when: videoTools }),
    w('#studio-sheet #st-vplan', 'Make the video', ['Type your idea in a few words.', 'Check the three lines.', 'Press the make button.'], { when: videoTools }),
    w('#studio-sheet .af-picks', 'Pick what you want to see', ['Press Draw for pictures to pick from. The price is on the button.', 'Press the one you like.', '~Changed your mind? Press Change on a pick.'], { when: videoTools }),
    w('#studio-sheet .af-look', 'How your product is drawn', ['Natural: the AI draws it in the light of the scene. Check the label closely.', 'Exact label: your own photo is put in. The label stays exact, but it can look stuck on.'], { when: videoTools }),
    w('#studio-sheet [data-act="check-all"]', 'Check the pictures', ['Press this. Each picture shows beside your real product.', 'Tick only if the product looks the same.'], { press: true, until: '#media-modal .sched-box', opens: true, when: videoTools }),
    w(...COMPARE[1]),
    w('#studio-sheet [for="st-scene"]', 'Say your idea', 'A few words are enough, like "on a bathroom shelf". Or leave it empty.', { when: photoTools }),
    w('#studio-sheet #st-make', 'Make the photo', ['Press this when you are ready.', '~It takes up to a minute.'], { press: true, when: photoTools }),
    w('#studio-sheet #st-show-photo', 'Look at it closely', ['~Your photos show here.', 'Compare the label and the shape with your real product.', 'Press Next if you like one.'], { when: photoTools }),
    w(...COMPARE[0].slice(0, 3), { ...COMPARE[0][3], when: photoTools }),
    w(...COMPARE[1]),
    w('#studio-sheet .studio-sheet-close', 'Go back to the post', 'Press the cross. What you made is kept.', { press: true, gone: '#studio-sheet' }),
  ];

  // Make from this, on an idea or a trend.
  const MAKE = [
    w('.idea-ways-2', 'Pick what to make', ['A post opens New post with the idea filled in.', 'An Ad film is a 15-second video with your product.', '~Not sure? Save it to Ideas for later.']),
    w('.idea-kinds', 'Pick the kind of video', 'Press one. Nothing is paid for until you see the price.'),
    w('.idea-ways:not(.idea-ways-2)', 'Pick how to make it', ['Do it for me is the quickest. Let me choose stops at each step.', '~This makes a real post. Only looking? Close this window instead.']),
  ];

  const G = {
    newpost: { title: 'New post', steps: NEW },
    photos: { title: 'the photo and video tools', steps: PHOTOS },
    make: { title: 'Make from this', steps: MAKE },
    home: { title: 'Home', steps: [
      s('#home-body > :first-child:not(.hm-first)', 'Your day in three numbers', 'What needs you, the posts out this week and the customers waiting.'),
      s('.hm-first', 'Start with this', ['Read what it is. It is the most urgent thing today.', 'Press its button to do it, or Next to see the rest of Home.']),
      s('.hm-box', 'Then clear the boxes', ['Press a line to open it.', '~It leaves the box once it is done.']),
      s('.home-week', 'Look at your week', ['Press a post to open it.', 'Press Add on an empty day to start one for that day.']),
      s('[data-new-post]', 'Make a new post', ['Press New post when you want one.', OWN], NEWPOST),
    ] },
    posts: { title: 'Posts', steps: [
      s('.post-row', 'Open a post', ['Press this post. It is the first one on your list.', '~The dots show how far it is.'], { press: true, until: `${OPEN}.post-inner`, skip: `${OPEN}.post-inner` }),
      s(`${OPEN}.run-btn[data-act="write"]`, 'Write the words', ['Press the button.', '~Writing takes a minute or two.'], { press: true, gone: `${OPEN}.run-btn[data-act="write"]`, opens: true }),
      s(`${OPEN}.post-step:has(.pw-loading)`, 'It is writing', 'Wait here, and the guide goes on by itself when the words are ready. You can also close the guide and use other pages.', { gone: `${OPEN}.pw-loading`, opens: true }),
      s(`${OPEN}.post-step:has(.pw-editor)`, 'Read the words', ['Read them once.', 'Click in the box to change anything.', 'Fill in every [NEED: …] with the real detail.', 'Want it different? Press Ask for changes and say how, like "shorter".']),
      s(`${OPEN}[data-act="use-words"]`, 'Happy with the words?', 'Press this to keep them for the post.', { press: true, gone: `${OPEN}[data-act="use-words"]`, opens: true }),
      s(`${OPEN}.pv-nopic`, 'Add the picture', ['Press here to open the photo and video tools.', OWN], { press: true, until: '#studio-sheet .studio-source', opens: true }),
      s(`${OPEN}.post-pic-step [data-act="studio"]`, 'Check the AI picture', ['Press Compare and check.', '~It can go out only after you say the product looks right.'], { press: true, until: '#studio-sheet .studio-source', opens: true }),
      s(`${OPEN}.post-step-now .au`, 'Pick who gets it', 'Everyone who agreed to updates, or one group.', { when: `${OPEN}.au-groups` }),
      s(`${OPEN}.post-step-now .post-check`, 'Look at these first', ['Read each line.', 'If it is right, change the words or the picture.']),
      s(`${OPEN}.post-step-now .po`, 'Pick when', ['Press Now, or At a time.', 'For At a time, set the day and the time.']),
      s(`${OPEN}.post-step-now .po-go`, 'Get it ready to go out', ['Press this button.', '~You see it once more first. Nothing goes out yet.'], { press: true, until: '.sched-modal .sched-box, .mos-modal .bs-steps', opens: true }),
      w('.sched-modal .sched-box', 'The last check', ['Read exactly what will go out.', 'Tick the box if there is one.', 'Press the main button only if you want it to go out.', 'Not yet? Press the cross.']),
      w('.mos-modal-box:has(.bs-steps)', 'Finish it in the app', ['Do the numbered steps from top to bottom.', '~The last one copies your words, opens the app and marks the post as out.', 'Not yet? Press the cross.']),
      s(`${OPEN}.post-step:has([data-act^="results"])`, 'Add how it did', ['Wait a few days after it is out.', 'Type what the app shows, if the numbers do not come by themselves.']),
      s(`${OPEN}.ptrail`, 'See who did what', 'Each step, with who did it and when.'),
      s('#plan-again', 'Plan a whole week', 'Press this any time for a list of posts to pick from.'),
      s('[data-new-post]', 'Make a new post', ['Press New post when you want one.', OWN], NEWPOST),
    ] },
    calendar: { title: 'Calendar', steps: [
      s('.cal-grid', 'Every post on its day', ['Press a post to open it.', 'Drag one that is not scheduled yet to another day.']),
      s('.cal-legend', 'Show one colour', ['Press a colour to see only those posts.', 'Press it again to see all.']),
      s('.cal-noday-list', 'Give these a day', 'Drag each one onto the day you want.'),
      s('.cal-add', 'Add a post on a day', ['Press Add on the day you want.', OWN], NEWPOST),
    ] },
    ideas: { title: 'Ideas', steps: [
      s('.idea-filter', 'Pick where ideas come from', 'Press one to see only those ideas.'),
      s('.idea-card', 'Read one idea', ['Read the idea and where it came from.', 'Not for you? Press Not now to put it away.']),
      s('.idea-card [data-make]', 'Turn it into a post', ['Press Make from this when you like it.', OWN], { press: true }),
    ] },
    past: { title: 'Past posts', steps: [
      s('.pp-bar', 'Find the best ones', ['Pick an app or a time.', 'Change Newest first to Most views.']),
      s('.pp-card', 'See how it did', 'The picture, the words, the day and the numbers it got.'),
      s('.pp-again', 'Use it again', ['Press this to make a new post with the same words and picture.', '~This makes a real post. The old one stays as it is.'], { press: true }),
    ] },
    profile: { title: 'Brand profile', steps: [
      s('#pf-about-drop', 'Let it fill itself in', ['Drop photos, a PDF or a price list here.', 'Wait while it reads them.', 'Tick what to keep.']),
      s('#pf-about-url', 'Or use your website', ['Paste your address here.', 'Press Next.']),
      s('#pf-about-site', 'Read your website', ['Press this if you pasted your address.', 'Then tick what to keep.']),
      s('#pf-brand-card', 'Say how you sound', ['Read it. Every draft follows this.', 'Click any words to change them.']),
      s('#pf-save', 'Save it', 'Press Save if you changed something. Older versions are kept.'),
      s('#pf-notes', 'Or say what to change', ['Type it in your own words, like "less formal".', 'Press Next.']),
      s('#pf-refine', 'Get the changes', ['Press this if you typed something.', '~You see the changes before they are used.']),
      s('#pf-logo', 'Add your logo', 'Pick the file here. Your videos end with it.'),
    ] },
    shop: { title: 'Shop', steps: [
      s('#shop-drop', 'Add many at once', ['Drop photos or a price list here.', 'Wait while it reads them, then tick what to keep.']),
      s('#shop-new', 'Or add one yourself', 'Press Add item.', { press: true, until: '.item-edit', opens: true }),
      w('#ie-photo', 'Add its photo', 'Press here and pick a clear photo of the real product.'),
      w('.item-fields', 'Fill in the details', ['Type the name.', 'Type the price as customers see it, like RM89.', 'Say who it is for.']),
      w('#ie-save', 'Save it', 'Press Save. Drafts use the name and price exactly as typed.', { press: true, gone: '.item-edit', opens: true }),
      w('.mos-modal:has(.item-edit) .mos-modal-x', 'Close the window', 'Only looking? Press the cross. Nothing is saved.', { press: true, gone: '.item-edit' }),
      s('.cat-card', 'Change a product', 'Press it any time to change its price or photo.'),
      s('#shop-checked', 'Are the prices still right?', ['Look through the prices.', 'Press this once they are all right.']),
      s('.cat-card [data-post]', 'Post about it', ['Press this to start a post for this product.', OWN], NEWPOST),
    ] },
    sales: { title: 'Sales', steps: [
      s('#sales-add', 'Add a sales report', ['Get the report file from your shop, Shopee or Lazada.', 'Press this and choose the file.']),
      s('#sales-fix .fix-list', 'Fix the rows it could not read', ['Fill in the empty box.', 'Press Add it. If you do not need the row, press Leave it out.']),
      s('.kpi-row', 'Read your sales', 'Counted from the reports you added.'),
      s('.chart-card', 'See what sells', 'Your top item is a good one for your next post.'),
    ] },
    activity: { title: 'Activity', steps: [
      s('.act-period', 'Pick the dates', 'Choose this month, last month or another time.'),
      s('.act-list section', 'See what went out', ['Press a line to open it.', '~It shows who prepared it and who approved it.']),
      s('.act-print', 'Keep a copy', 'Press this to print it. The icon beside it saves a spreadsheet file.'),
    ] },
    settings: { title: 'Settings', steps: [
      s('.set-tabs', 'Pick what to change', ['Business, Messages, Ads and videos, or Apps and team.', '~This guide shows the parts on the tab you are on.']),
      s('#settings-goal', 'Pick your main goal', ['Press what your posts should bring.', '~The advice on Overview follows it.']),
      s('#settings-sla', 'Set how fast you reply', ['Pick the time to reply within.', 'Set the days and hours you are open.']),
      s('#settings-auto', 'Let AI answer', ['Press Switch it on for an app, then its switch.', '~AI only answers when every fact is in your Library or Shop.']),
      s('#settings-apps', 'Connect your apps', ['Find the app. Press Connect and paste its keys.', 'Press its switch to turn it on for this business.']),
      s('#settings-ads', 'Set your ad money', ['Type the most you spend in a month.', 'Type the most for each app and for one ad.', 'Stay on Test until you are ready. Test spends nothing.']),
      s('#settings-team', 'Let a person in', ['Ask them to sign up on the sign-in page.', 'Their name shows here. Pick Owner or Worker.']),
      s('#settings-sending', 'Know how to stop', 'This switch pauses all sending and posting at once.'),
    ] },
    inbox: { title: 'Messages', steps: [
      s('.ms-kpis', 'See how fast you reply', 'Look at who is waiting now and what is late.'),
      s('.ms-apps', 'Compare the apps', 'Press an app to open its chats.'),
      s('#ib-add-btn', 'Add a message by hand', 'For an app that is not connected. Press this, paste the message, and it drafts a reply.'),
      s('.ms-needs', 'Answer these first', ['~The most overdue is at the top.', 'Press Reply to open the chat.']),
    ] },
    chats: { title: 'Chats', steps: [
      s('.ibx-items', 'Pick a chat', 'Press a name. The newest is at the top.', { press: '[data-conv]', skip: () => /[?&]open=/.test(location.hash) }),
      s('.inbox-draft', 'Let it write the reply', ['Press Draft a reply.', '~It shows in the reply box in a minute or so.'], { press: true }),
      s('.ib-reply', 'Read the reply', ['Change anything you like.', 'Fill in every [gap] it left.']),
      s('.ib-send', 'Send it', ['Gmail and your linked WhatsApp: press Send, then say yes.', 'Other apps: it copies the reply and opens the app. Paste it there.', 'Not ready? Press Next.']),
      s('.tag-stage', 'Say how far they are', 'New, Talking or Bought. Your follow-up reminders use this.'),
      s('.gm-bar', 'Tidy your Gmail', 'Archive, mark as read, star or label. It changes your real Gmail.'),
    ] },
    overview: { title: 'Overview', steps: [
      s('.rg-bar', 'Pick the dates', 'Press a quick choice, or press the dates for your own.'),
      s('#ov-t-summary', 'Start with the summary', 'Press Summary.', tab('#ov-t-summary')),
      s('.ov .hm-first', 'Do this first', ['Read the advice and why it matters.', 'Press its button to do it now, or Next to look further.']),
      s('.ov .ov-card', 'From seen to sold', 'Find where people drop off: they saw you, wrote to you, or bought.'),
      s('#ov-t-posts', 'Look at your posts', 'Press Posts.', tab('#ov-t-posts')),
      s('#ov-pane', 'Best post first', ['See what the top one did well.', 'Press Add the numbers on a post that has none.'], { when: '#ov-t-posts[aria-selected="true"]' }),
      s('#ov-t-topics', 'See what customers ask', 'Press Customer topics.', tab('#ov-t-topics')),
      s('#ov-pane', 'Answer the top question', ['Press a topic to read the messages.', 'Press Answer in a post to write about it.'], { when: '#ov-t-topics[aria-selected="true"]' }),
    ] },
    competitors: { title: 'Competitors', steps: [
      s('.cp-who', 'Pick a competitor', ['Press a name to see only theirs.', 'Press Add a competitor to add a new one.']),
      s('.cp-acts [data-cp-add]', 'Save one of their ads', 'Press Add an ad.', { press: true, until: '.adl-steps', opens: true }),
      w('.adl-steps > li:nth-child(1)', 'Find the ad', ['Type their name and press the button. Facebook opens in a new tab.', 'Find an ad there, then come back here.']),
      w('.adl-steps > li:nth-child(2)', 'Copy it', ['Press picture or video.', 'Do what the line below says.']),
      w('.adl-steps > li:nth-child(3)', 'Put it here', 'Press Ctrl and V, or drop the file on the box.'),
      w('.adl-last', 'Save it', ['Pick whose ad it is.', 'Press Save. It is read by itself.']),
      w('.mos-modal:has(.adl-steps) .mos-modal-x', 'Close the window', 'No ad right now? Press the cross and carry on.', { press: true, gone: '.adl-steps' }),
      s('.cp-tile', 'See why an ad works', ['Press an ad to open it.', 'Read its opening line and how it is built.', 'Press Make our version to use the idea, or the cross to come back.']),
      s('#cp-t-new', 'See what is new', "Press What's new.", tab('#cp-t-new')),
      s('#cp-pane', 'What they did lately', ['Read a point, and open its link to see it yourself.', 'Press Make a post from this if it gives you an idea.'], { when: '#cp-t-new[aria-selected="true"]' }),
    ] },
    trends: { title: 'Trends', steps: [
      s('[data-tr-find]', 'Find new trends', ['Press this when the ones below are old.', '~It takes 2 to 4 minutes. You can leave the page.']),
      s('.tr-filter', 'Keep the good ones', 'Press Use it to see only the ones that fit you.'),
      s('.tr-card', 'Read one', ['Read what it is and if it fits you.', 'Open a link to see it for yourself.']),
      s('.tr-card [data-tr-make]', 'Use it', ['Press Make from this when you like it.', OWN], { press: true }),
    ] },
    ads: { title: 'Ads', steps: [
      s('.cp-card', 'Look at your campaigns', ['See what each spent and what it brought.', 'Press Add money or Stop the campaign if you need to.']),
      s('.bo-card', 'Look at your ads', 'See where each one is. Press Stop to end it early.'),
      s('.ar-next', 'Read the advice', 'It says which ad to fix, keep or stop.'),
      s('[data-bo="new"]', 'Advertise a post', 'Press this. You see everything before any money is used.', { press: true, until: '.bo-apps', opens: true }),
      w('.bo-apps', 'Pick the app', 'Press the app to advertise on. A grey one has no money set in Settings.', { opens: true }),
      w('.bo-posts', 'Pick the post', 'Press a post that is already out. One that did well is a good choice.', { press: '.bo-post', gone: '.bo-posts', opens: true }),
      w('.bo-right', 'Set the money and days', ['Pick the campaign, or name a new one.', 'Pick how much and for how many days.', 'Pick who sees it, if it asks.', 'Press Check. Nothing is spent yet.'], { when: '[data-go="check"]' }),
      w('.bo-right', 'The last check', ['Read the total and the end date.', 'Tick the box if there is one.', 'Press the main button only if you want it to run.', 'Press Change it to go back.'], { when: '[data-go="yes"], [data-go="ask"]' }),
    ] },
    customers: { title: 'Customers', steps: [
      s('#cu-fix', 'Fix the rows it could not read', ['Fill in the empty box.', 'Press Add it, or Leave it out.']),
      s('.dt-bar', 'Find someone', ['Press the magnifying glass and type a name.', 'Or filter by status or group.']),
      s('#cu-body tr', 'Open a customer', 'Press the name.', { press: true, until: '.cu-sheet.open', opens: true }),
      w('.cu-sheet-grid', 'Keep it up to date', ['Set how far they are.', 'Under Updates, pick that they agreed only if they really said so.', 'Type a group, like "salon". You can send to a group later.']),
      w('.cu-note', 'Write a note', 'Anything to remember, like the size they buy.'),
      w('.cu-sheet-panel .panel-close', 'Go back to the list', 'Press the cross. What you changed is kept.', { press: true, gone: '.cu-sheet.open' }),
      s('#cu-imp', 'Bring in a list', ['Press Import and choose an Excel or CSV file.', 'Check the columns. Nothing is saved until you say so.']),
      s('#cu-add-open', 'Or add one person', 'Press Add customer.', { press: true, until: '#cu-add', opens: true }),
      w('#cu-add', 'Fill in who they are', ['Type the name, and a phone number or email.', 'Tick the box only if they agreed to get updates.', 'Press Add.']),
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

  // The ? beside the page title, and beside the title of the windows that have
  // their own guide.
  const ASK = [['.mos-modal:has(.np-tiles, .np-form) .mos-modal-title', 'newpost'], ['.mos-modal:has(.idea-kinds, .idea-ways) .mos-modal-title', 'make'], ['#studio-sheet h1', 'photos']];
  function addHelp() {
    [['#view h1', keyOf()], ...ASK].forEach(([sel, key]) => {
      const h = document.querySelector(sel);
      if (!h || !G[key] || h.querySelector('.help-q')) return;
      h.insertAdjacentHTML('beforeend', `<button type="button" class="help-q" aria-label="How to use ${G[key].title}" title="How to use this" data-help="${key}">${licon('circle-help', 18)}</button>`);
    });
  }

  /* ---- The guide itself ---- */
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const seen = (e) => { const r = e.getBoundingClientRect(); return r.width > 4 && r.height > 4 && getComputedStyle(e).visibility !== 'hidden'; };
  // The first one that can really be seen.
  const find = (st) => [...document.querySelectorAll(st.win ? st.sel : `#view ${st.sel}`)].find(seen) || null;
  const there = (sel) => (typeof sel === 'function' ? sel() : [...document.querySelectorAll(sel)].some(seen));
  const ready = (st) => ((st.skip && there(st.skip)) || (st.when && !there(st.when)) ? null : find(st));
  // The window on top of the page, if one is open.
  const WINDOWS = '.mos-modal:not(.is-leaving), .sched-modal, .studio-sheet, .cu-sheet.open, .ref-modal:not([hidden]), .zoom-view, .media-modal';
  const topWindow = () => [...document.querySelectorAll(WINDOWS)].filter(seen).pop() || null;
  // Small pop-ups that hang outside the part they belong to.
  const POPS = '.rg-pop, .dt-pop, .gm-label-pop';

  let open = null;
  function close() {
    if (!open) return;
    const o = open;
    open = null;
    cancelAnimationFrame(o.raf);
    document.removeEventListener('keydown', onKey, true);
    document.removeEventListener('click', onPress, true);
    o.el.classList.remove('is-on');
    setTimeout(() => o.el.remove(), still() ? 0 : 200);
    const back = (topWindow() || document.getElementById('view') || document).querySelector('.help-q');
    if (back) back.focus({ preventScroll: true });
  }
  const typing = (e) => Boolean(e.matches && e.matches('input, textarea, select, [contenteditable="true"]'));
  // The keys are the page's own, except Escape and those pressed in the card.
  function onKey(e) {
    const o = open;
    if (!o || o.paused) return;
    o.typed = performance.now();
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); return; }
    if (!o.el.contains(e.target)) return;
    if (e.key === 'ArrowRight' && !o.miss) { e.preventDefault(); go(1); return; }
    if (e.key === 'ArrowLeft' && !o.miss) { e.preventDefault(); go(-1); return; }
    if (e.key === 'Tab') { // from the card into the lit part
      const can = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select, textarea, summary, [tabindex="0"]';
      const lit = o.at && o.at.isConnected ? [...(o.at.matches(can) ? [o.at] : []), ...o.at.querySelectorAll(can)].filter((x) => x.getClientRects().length) : [];
      const all = [...o.el.querySelectorAll('button:not([disabled])'), ...lit];
      const at = all.indexOf(document.activeElement);
      e.preventDefault(); e.stopPropagation();
      all[(at + (e.shiftKey ? -1 : 1) + all.length) % all.length].focus();
    }
  }
  // The person pressed something. If that is what the step asks for, move on.
  function onPress(e) {
    const o = open;
    if (!o || o.el.contains(e.target)) return;
    if (e.target.closest('[type="submit"], .run-btn')) o.told = null; // asked again: an empty box may be shown again
    const st = o.steps[o.i];
    if (!st || o.miss || !st.press || st.until || st.gone || !o.at || !o.at.contains(e.target)) return;
    if (typeof st.press === 'string' && !e.target.closest(st.press)) return;
    setTimeout(() => { if (open === o && o.steps[o.i] === st) go(1, true); }, 250);
  }

  // Puts the light on the part and the words beside it, where there is room.
  function place(o) {
    const r = o.at.getBoundingClientRect();
    const box = { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
    [...o.at.querySelectorAll(POPS), ...(o.miss ? [o.miss] : [])].forEach((p) => {
      if (!seen(p)) return;
      const q = p.getBoundingClientRect();
      box.left = Math.min(box.left, q.left); box.top = Math.min(box.top, q.top);
      box.right = Math.max(box.right, q.right); box.bottom = Math.max(box.bottom, q.bottom);
    });
    const W = document.documentElement.clientWidth;
    const H = window.innerHeight;
    const say = o.el.querySelector('.tour-say');
    const sw = say.offsetWidth; const sh = say.offsetHeight;
    const pad = 8;
    const x = Math.max(4, box.left - pad); const y = Math.max(4, box.top - pad);
    const wide = Math.max(0, Math.min(W - 4, box.right + pad) - x); const h = Math.max(0, Math.min(H - 4, box.bottom + pad) - y);
    const key = [x, y, wide, h, W, H, sw, sh, o.i].map(Math.round).join();
    if (key === o.key) return;
    o.key = key;
    const hole = o.el.querySelector('.tour-hole').style;
    hole.transform = `translate(${x}px, ${y}px)`; hole.width = `${wide}px`; hole.height = `${h}px`;
    if (W <= 640) { say.style.transform = ''; say.dataset.side = 'sheet'; say.classList.toggle('is-top', y + h / 2 > H * 0.5); return; }
    const gap = 16;
    const clampX = (v) => Math.max(12, Math.min(W - sw - 12, v)); const clampY = (v) => Math.max(12, Math.min(H - sh - 12, v));
    const spot = H - (y + h) >= sh + gap + 8 ? ['below', clampX(x), y + h + gap]
      : y >= sh + gap + 8 ? ['above', clampX(x), y - sh - gap]
        : W - (x + wide) >= sw + gap + 8 ? ['right', x + wide + gap, clampY(y + 12)]
          : x >= sw + gap + 8 ? ['left', x - sw - gap, clampY(y + 12)]
            // No room beside it: over its edge, as far out as it can go.
            : W - x - wide > 60 ? ['in', W - sw - 12, clampY(y + (h - sh) / 2)]
              : ['in', clampX(x + wide - sw - 16), clampY(y + h - sh - 16)];
    say.dataset.side = spot[0];
    say.style.transform = `translate(${Math.round(spot[1])}px, ${Math.round(spot[2])}px)`;
    say.style.setProperty('--nib', `${Math.round(Math.max(22, Math.min(sw - 22, x + Math.min(wide, 120) / 2 - spot[1])))}px`);
  }

  // Out of the way while the person uses a window the guide has no step for.
  function setPaused(o, on) {
    if (o.paused === on) return;
    o.paused = on;
    o.key = '';
    o.el.classList.toggle('is-paused', on);
  }

  // A box the page says is still empty: the light goes there, with the page's
  // own words, and back to the step once it is filled in.
  function missing(o) {
    const win = topWindow();
    const p = [...document.querySelectorAll('.field-error[role="alert"]')].find((e) => e !== o.told && seen(e) && (!win || win.contains(e)));
    const at = p && document.querySelector(`[aria-describedby="${p.id}"]`);
    if (!at) return false;
    o.miss = p; o.told = p; o.at = at; o.key = '';
    bring(at, Boolean(win));
    write(o);
    return true;
  }
  function filled(o) {
    o.miss = null; o.key = '';
    const at = ready(o.steps[o.i]);
    if (at) light(o, o.i, at); else go(1, true);
  }

  // Runs while the guide is open: follows the part, and sees when the person
  // has done the step.
  function follow(o) {
    if (open !== o) return;
    o.raf = requestAnimationFrame(() => follow(o));
    if (o.i < 0 || o.busy) return;
    if (o.hold) { // the rest is on the page: wait until the window is closed
      if (topWindow()) return;
      o.hold = false;
      setPaused(o, false);
      go(1, true);
      return;
    }
    const st = o.steps[o.i];
    const now = performance.now();
    if (now - o.looked > 180) {
      o.looked = now;
      if (o.miss) {
        if ((!o.miss.isConnected || !seen(o.miss)) && now - o.typed > 1200) { filled(o); return; }
        if (o.at.isConnected) place(o);
        return;
      }
      if (!o.paused && missing(o)) return;
      if ((st.until && there(st.until)) || (st.gone && !there(st.gone))) { setPaused(o, false); go(1, true); return; }
      if (!o.at.isConnected || !seen(o.at)) o.at = find(st) || o.at;
      // A window the person opened: go to its step, or wait until it closes.
      const win = topWindow();
      if (win && !win.contains(o.at)) {
        const n = o.steps.findIndex((x) => { const at = x.win && ready(x); return at && win.contains(at); });
        if (n >= 0) { setPaused(o, false); light(o, n, find(o.steps[n])); return; }
        o.lost = 0;
        setPaused(o, true);
        return;
      }
      setPaused(o, false);
      // The part has gone (saved, closed, used): on to the next one.
      if (!o.at.isConnected || !seen(o.at) || (st.when && !there(st.when))) {
        o.lost = o.lost || now;
        if (now - o.lost > 900) { o.lost = 0; go(1, true); return; }
      } else {
        o.lost = 0;
        // Pushed off the screen by something that loaded above it.
        const r = o.at.getBoundingClientRect();
        const off = !o.moved && (r.bottom < 40 || r.top > window.innerHeight - 40);
        o.off = off ? o.off || now : 0;
        if (off && now - o.off > 700) { o.off = 0; bring(o.at, st.win); }
      }
    }
    if (!o.paused && o.at.isConnected && seen(o.at)) place(o);
  }

  // Scrolls the part to where it can be seen.
  function bring(at, win) {
    const r = at.getBoundingClientRect();
    const tall = r.height > window.innerHeight * 0.55;
    const behavior = still() ? 'auto' : 'smooth';
    if (win) at.scrollIntoView({ block: tall ? 'start' : 'center', behavior });
    else {
      const y = window.scrollY + r.top - (tall ? 90 : (window.innerHeight - r.height) / 2);
      window.scrollTo({ top: Math.max(0, y), behavior });
    }
  }

  // Lights up one step.
  function light(o, n, at) {
    if (o.i >= 0 && n > o.i) o.past.push(o.i);
    o.i = n; o.at = at; o.key = ''; o.lost = 0; o.moved = false; o.miss = null;
    bring(at, o.steps[n].win);
    write(o);
    requestAnimationFrame(() => { if (open === o) o.el.classList.add('is-on'); });
  }

  /* To the next step, or back to one already seen. After a press the next part
   * may still be opening, so it gets time before the guide looks further on. */
  async function go(by, pressed) {
    const o = open;
    if (!o || o.busy) return;
    if (by < 0) {
      while (o.past.length) {
        const n = o.past.pop();
        const at = ready(o.steps[n]);
        const win = topWindow();
        if (at && (!win || win.contains(at))) { light(o, n, at); return; }
      }
      write(o);
      return;
    }
    o.busy = true;
    o.el.classList.add('is-busy');
    const from = o.i + 1;
    const now = o.i >= 0 ? o.steps[o.i] : {};
    const proved = pressed && (now.until || now.gone); // what it opens is already there
    const only = proved ? 300 : now.opens && (pressed || !now.press) ? 5000 : pressed ? 700 : 0; // how long only the very next step counts
    const began = Date.now();
    let hit = -1; let at = null;
    while (hit < 0) {
      const t = Date.now() - began;
      const win = topWindow();
      const end = t < only ? Math.min(from + 1, o.steps.length) : o.steps.length;
      for (let n = from; n < end && hit < 0; n += 1) {
        at = ready(o.steps[n]);
        if (at && (!win || win.contains(at))) hit = n;
      }
      if (hit >= 0 || t > only + 500) break;
      await wait(120);
      if (open !== o) return;
    }
    o.busy = false;
    o.el.classList.remove('is-busy');
    if (hit >= 0) light(o, hit, at);
    else if (behind(o)) { o.hold = true; setPaused(o, true); } else close();
  }
  // Steps still to come on the page under an open window.
  const behind = (o) => Boolean(topWindow()) && o.steps.slice(o.i + 1).some((x) => !x.win && ready(x));

  function write(o) {
    const st = o.miss ? { title: 'One thing is missing', lines: [o.miss.textContent, '~Then press the button again.'] } : o.steps[o.i];
    const say = o.el.querySelector('.tour-say');
    const win = topWindow();
    const left = o.steps.slice(o.i + 1).filter((x) => { const at = ready(x); return at && (!win || win.contains(at)); }).length;
    const todo = st.lines.filter((l) => l[0] !== '~');
    const auto = st.press || st.gone || st.until;
    const last = !left && !st.opens && !behind(o);
    const dots = [...o.past.map(() => ''), 'on', ...Array(left).fill('')];
    say.innerHTML = `
      <button type="button" class="tour-x" data-t="x" aria-label="Close the guide">${licon('x', 16)}</button>
      <div class="tour-words" aria-live="polite"><h2>${escapeHtml(st.title)}</h2>
        ${todo.length > 1 ? `<ol>${todo.map((l) => `<li>${escapeHtml(l)}</li>`).join('')}</ol>` : todo.map((l) => `<p>${escapeHtml(l)}</p>`).join('')}
        ${st.lines.filter((l) => l[0] === '~').map((l) => `<p class="tour-note">${escapeHtml(l.slice(1))}</p>`).join('')}</div>
      <footer>${o.miss ? '<span></span><button type="button" class="secondary-btn" data-t="ok">Got it</button>' : `<span class="tour-dots" aria-hidden="true">${dots.map((c) => `<i class="${c}"></i>`).join('')}</span>
        ${o.past.length ? '<button type="button" class="link-btn" data-t="back">Back</button>' : ''}
        ${last ? '<button type="button" class="run-btn" data-t="next">Done</button>' : auto ? '<button type="button" class="secondary-btn" data-t="next">Skip</button>' : '<button type="button" class="run-btn" data-t="next">Next</button>'}`}</footer>`;
    o.el.classList.toggle('is-press', Boolean(st.press));
    // Never takes the keys away from someone typing.
    if (!typing(document.activeElement)) say.querySelector('footer button:last-child').focus({ preventScroll: true });
  }

  function show(key) {
    const g = G[key];
    if (!g) return;
    close();
    const el = document.createElement('div');
    el.className = 'tour';
    el.innerHTML = `<div class="tour-hole"></div><div class="tour-say" role="dialog" aria-label="How to use ${escapeHtml(g.title)}"></div>`;
    document.body.appendChild(el);
    const o = { el, page: keyOf(), steps: g.steps, i: -1, at: null, key: '', past: [], busy: false, paused: false, hold: false, miss: null, told: null, typed: 0, moved: false, looked: 0, lost: 0, off: 0, raf: 0 };
    open = o;
    el.querySelector('.tour-say').addEventListener('click', (e) => {
      const b = e.target.closest('[data-t]');
      if (b) { if (b.dataset.t === 'x') close(); else if (b.dataset.t === 'ok') filled(o); else go(b.dataset.t === 'next' ? 1 : -1); }
    });
    document.addEventListener('keydown', onKey, true);
    document.addEventListener('click', onPress, true);
    follow(o);
    go(1).then(() => { if (!open && o.i < 0) showToast('There is nothing here to show yet.', 'info'); });
  }

  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-help]');
    if (b) { e.preventDefault(); e.stopPropagation(); show(b.dataset.help); }
  });
  // Each guide is for its own page: opening another page ends it.
  window.addEventListener('hashchange', () => { if (open && keyOf() !== open.page) close(); });
  // Once the person scrolls by themselves, the guide leaves the page where it is.
  ['wheel', 'touchmove'].forEach((n) => window.addEventListener(n, () => { if (open) open.moved = true; }, { passive: true }));

  // Pages and windows redraw themselves, which takes the ? away: put it back.
  function watch() {
    let queued = false;
    new MutationObserver(() => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => { queued = false; addHelp(); });
    }).observe(document.body, { childList: true, subtree: true });
    addHelp();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watch); else watch();
  window.HELP = { show, keys: Object.keys(G) };
}());
