/* ---------- Post and Send on a post card ----------
 * One button on every post (postWhenStep in app.js draws it). What it does
 * depends on where the post goes:
 * - Facebook and Instagram with the business's own Page: one last check
 *   (exact words, photo, Meta, brand check), then posted now or put on the
 *   calendar, where the server posts it at its time (openScheduleForm).
 * - Email with Gmail on: the same, to the group picked on the card.
 * - WhatsApp broadcast (no new ones since 24 Dec 2026; kept for a post made
 *   before): WhatsApp lets only its own app send to a broadcast
 *   list, so Send walks the owner through it: contacts, words, sent.
 * - Anything else (TikTok, a Page not connected yet): the words
 *   are copied and the app opens. At a time is a reminder in Needs you.
 *   With TikTok connected, the video goes to its inbox as a draft first after
 *   one Approve (app-posts.js), and the person pastes the post's link once it
 *   is up (13 Dec 2026).
 * - YouTube with its key in: posted by Marketing OS (23 Dec 2026), public,
 *   unlisted or private, now or at a time YouTube keeps (openYouTubePost).
 *
 * The group picker follows the Component Library's Tag Select (chips that
 * fill when picked) and Animated Number (the count rolls to its new value).
 */
(function () {
  const esc = (s) => escapeHtml(String(s == null ? '' : s));
  const LIST_SIZE = 256; // WhatsApp's own limit for one broadcast list
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const people = (n) => `${NUM(n)} ${n === 1 ? 'person' : 'people'}`;

  /* ---- Words only, without the tool's notes around them ---- */
  // A broadcast or email draft starts with what it is and ends with who it
  // suits and what to check. None of that may go out.
  function broadcastText(body) {
    const lines = postableText(body).text.split('\n');
    const end = lines.findIndex((l) => /^\s*\**\s*(Send to|Check before (sending|posting))\s*\**\s*:/i.test(l));
    const kept = end < 0 ? lines : lines.slice(0, end);
    return kept.filter((l, i) => !(i < 6 && /^\s*[#*]*\s*(WhatsApp Broadcast|Email Newsletter)\b.*[—–-]/i.test(l))
      && !(i < 8 && /^\s*\**\s*(Platform|Language|Subject(?: line)?|Preview text)\s*\**\s*:/i.test(l))
      && !/^\s*```/.test(l))
      // "Message: Hi! ..." keeps its words, not the label (22 Dec 2026: a
      // WhatsApp broadcast showed "Platform: WhatsApp broadcast" as its first line).
      .map((l, i) => (i < 8 ? l.replace(/^\s*\**\s*(Message|Body)\s*\**\s*:\s*\**\s*/i, '') : l))
      .join('\n').replace(/\n{3,}/g, '\n\n').trim();
  }

  /* ---- Who gets it ---- */
  const cache = {};
  function customersOf(client) {
    const hit = cache[client];
    if (hit && Date.now() - hit.at < 15000) return hit.data;
    const data = fetchJson(`/customers?client=${encodeURIComponent(client)}`);
    cache[client] = { at: Date.now(), data };
    data.catch(() => { delete cache[client]; });
    return data;
  }
  // Same rule as the server (customers.js canGet).
  const canGet = (c, channel) => c.agreed === 'yes' && !c.stopped && Boolean(channel === 'email' ? c.email : c.phone);
  const pickedTag = (t) => (state.postTag || {})[t.id] || '';

  function rollTo(el, to) {
    const from = Number(el.dataset.n || 0);
    el.dataset.n = to;
    if (reduced() || from === to) { el.textContent = NUM(to); return; }
    const t0 = performance.now();
    const step = (now) => {
      if (Number(el.dataset.n) !== to) return; // another group was picked
      const k = Math.min(1, (now - t0) / 420);
      el.textContent = NUM(Math.round(from + (to - from) * (1 - (1 - k) ** 3)));
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  const hue = (s) => [...String(s || '')].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7);
  function facesHtml(list) {
    const shown = list.slice(0, 6);
    return `${shown.map((c, i) => `<i style="--h:${hue(c.name)};--i:${i}" title="${esc(c.name)}">${esc(initials(c.name || '?'))}</i>`).join('')}${list.length > shown.length ? `<i class="au-more" style="--i:${shown.length}">+${NUM(list.length - shown.length)}</i>` : ''}`;
  }

  async function loadAudience(card, t) {
    const box = card.querySelector('.au');
    if (!box) return;
    const client = state.activeClient;
    const channel = box.dataset.channel;
    let contacts;
    try { ({ contacts } = await customersOf(client)); } catch (err) { box.textContent = err.message; return; }
    if (!box.isConnected) return;
    if (!contacts.length) { box.innerHTML = '<a class="au-empty" href="#/customers">Import your customers</a>'; return; }
    const inGroup = (tag) => contacts.filter((c) => !tag || (c.tags || []).includes(tag));
    const can = (tag) => inGroup(tag).filter((c) => canGet(c, channel));
    if (!can('').length) { box.innerHTML = '<a class="au-empty" href="#/customers">Mark who agreed to updates</a>'; return; }
    const tags = [...new Set(contacts.flatMap((c) => c.tags || []))].map((tag) => ({ tag, n: can(tag).length })).filter((x) => x.n).sort((a, b) => b.n - a.n);
    if (!tags.some((x) => x.tag === pickedTag(t))) (state.postTag = state.postTag || {})[t.id] = '';
    const chip = (tag, label, n) => `<button type="button" class="au-chip" data-tag="${esc(tag)}" aria-pressed="false"><span class="au-tick">${licon('check', 13)}</span><span>${esc(label)}</span><b>${NUM(n)}</b></button>`;
    box.innerHTML = `
      <div class="au-top"><div class="au-count"><b data-n="0">0</b><span></span></div><div class="au-faces" aria-hidden="true"></div></div>
      <div class="au-groups" role="group" aria-label="Send to">${chip('', 'Everyone', can('').length)}${tags.map((x) => chip(x.tag, x.tag, x.n)).join('')}</div>
      <p class="au-left"></p>`;
    const paint = () => {
      const tag = pickedTag(t);
      const list = can(tag);
      const all = inGroup(tag);
      const stopped = all.filter((c) => c.stopped).length;
      const other = all.length - list.length - stopped;
      rollTo(box.querySelector('.au-count b'), list.length);
      box.querySelector('.au-count span').textContent = list.length === 1 ? 'person' : 'people';
      box.querySelector('.au-faces').innerHTML = facesHtml(list);
      box.querySelector('.au-left').textContent = [other ? `${NUM(other)} not agreed yet` : '', stopped ? `${NUM(stopped)} said STOP` : ''].filter(Boolean).join(' · ');
      box.querySelectorAll('.au-chip').forEach((b) => { const on = b.dataset.tag === tag; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
    };
    box.querySelector('.au-groups').addEventListener('click', (e) => {
      const b = e.target.closest('.au-chip');
      if (!b) return;
      (state.postTag = state.postTag || {})[t.id] = b.dataset.tag;
      paint();
    });
    paint();
  }

  /* ---- The button ---- */
  const APP_PAGES = [
    [/tiktok/i, 'TikTok', 'https://www.tiktok.com/upload'],
    [/xiaohongshu|rednote|小红书/i, 'Xiaohongshu', 'https://creator.xiaohongshu.com/'], [/shopee/i, 'Shopee', 'https://seller.shopee.com.my/'],
    [/lazada/i, 'Lazada', 'https://sellercenter.lazada.com.my/'], [/instagram/i, 'Instagram', 'https://www.instagram.com/'],
    [/facebook/i, 'Facebook', 'https://www.facebook.com/'], [/youtube/i, 'YouTube', 'https://studio.youtube.com/'],
    [/email|newsletter/i, 'Gmail', 'https://mail.google.com/mail/?view=cm&fs=1'],
  ];

  // Facebook and Instagram need a photo or video. Without one, Post shows the
  // post with its empty photo spot instead of a form: Add a photo opens the
  // photo tools on the post itself.
  function openNeedsPicture({ t, body, card }) {
    const apps = /facebook/i.test(t.platform || '') && /instagram/i.test(t.platform || '') ? ['instagram', 'facebook'] : [/facebook/i.test(t.platform || '') ? 'facebook' : 'instagram'];
    const video = typeof isVideoTask === 'function' && isVideoTask(t);
    const mdl = openModal({
      title: 'Ready to post', size: 'lg',
      html: postReady.html({
        apps,
        ticks: [{ ok: true, text: 'Words: ready' }, { ok: false, text: video ? 'Video: not added yet' : 'Photo: not added yet' }],
        problems: [{ bad: true, text: `Facebook and Instagram posts need a ${video ? 'video' : 'photo'}. Add one, then press Post again.` }],
        go: video ? 'Add a video' : 'Add a photo', goIcon: 'image-plus',
      }),
    });
    mdl.box.classList.add('is-ready');
    const root = mdl.body.querySelector('.pr');
    postReady.mount(root, { apps, text: postableText(body).text, media: null, needsPicture: true });
    // The empty spot and the button both open the photo tools on the post.
    const add = () => {
      mdl.close();
      const spot = card && card.querySelector('.post-preview .pv-nopic, [data-act="make-picture"]');
      if (spot) spot.click();
    };
    root.querySelector('.pr-go').addEventListener('click', add);
    root.querySelector('.pr-stage').addEventListener('click', (e) => { if (e.target.closest('.pv-nopic')) { e.preventDefault(); e.stopPropagation(); add(); } }, true);
  }

  async function sendPost({ t, at, sched, client, card, done }) {
    const draft = t.post.words.needed ? t.post.words.draft : '';
    const body = draft ? (await fetchJson(`/history/${encodeURIComponent(draft)}`)).content : '';
    // Asked again at the press, never from what the page was given at load.
    const meta = /facebook|instagram/i.test(t.platform || '');
    if (meta || /email|newsletter|youtube/i.test(t.platform || '')) sched = await loadScheduleStatus({ fresh: true });
    // The check itself failed: nothing is done, never a reminder in its place.
    if (meta && sched.failed) { showToast(`Not posted and not scheduled: ${sched.reason}`, 'error'); return; }
    const go = goesOut(t, sched);
    const m = t.post.picture.media;
    if (m && !m.usable && !m.making) { showToast('Check the picture first: compare it with your real product.', 'error'); return; }
    if (go.kind === 'meta' && !(m && m.usable && m.url)) { openNeedsPicture({ t, body, card }); return; }
    if (go.kind === 'meta') {
      await openScheduleForm(draft, body, { mediaId: m && m.usable ? m.id : '', ai: Boolean(m && m.usable && m.ai), platform: t.platform, postAt: at, now: !at, auto: true });
      return;
    }
    if (go.kind === 'email') {
      openEmailSendForm(draft, body, { topic: t.topic, email: sched.email || {}, tag: pickedTag(t), at, auto: true, done });
      return;
    }
    if (go.kind === 'youtube') {
      if (!(m && m.usable && m.kind === 'video')) { showToast('Add the video to this post first: YouTube takes videos only.', 'error'); return; }
      const words = broadcastText(body);
      if (needsInText(words).some((n) => /^NEED/i.test([...n.raws][0].slice(1)))) { showToast('Fill in what is missing in the words first.', 'error'); return; }
      openYouTubePost({ t, text: words, client, done, at, video: m });
      return;
    }
    if (at) {
      await planFetch(`/plan/tasks/${encodeURIComponent(t.id)}`, 'PATCH', { clientName: client, postAt: at });
      // A Facebook or Instagram post that can't go out by itself says why (23 Dec 2026).
      const why = meta && sched.reason ? ` Marketing OS can't post it by itself: ${sched.reason}` : '';
      showToast(`On the calendar. You get a reminder when it is time.${why}`, why ? 'error' : 'success', { label: 'See the calendar', ms: why ? 12000 : 6000, onClick: () => { location.hash = '#/calendar'; } });
      return;
    }
    const text = broadcastText(body);
    if (needsInText(text).some((n) => /^NEED/i.test([...n.raws][0].slice(1)))) { showToast('Fill in what is missing in the words first.', 'error'); return; }
    if (/whatsapp/i.test(t.platform || '')) await openBroadcastSend({ t, text, client, done });
    else await openHandoff({ t, text, client, done, reason: /facebook|instagram/i.test(t.platform || '') ? sched.reason : /email|newsletter/i.test(t.platform || '') ? (sched.email || {}).reason : '' });
  }

  const pictureOf = (t) => { const m = t.post.picture.media; return m && m.usable && m.url ? m : null; };
  const pictureLink = (t) => { const m = pictureOf(t); return m ? `<a class="secondary-btn" href="${esc(m.url)}?${mediaQ()}&download=1" download>${licon('download', 16)} Save the ${m.kind === 'video' ? 'video' : 'picture'}</a>` : ''; };
  // A step ticks itself once it has been done.
  const tickStep = (el) => el.closest('li').classList.add('is-done');
  async function markOut(t, client, results, link = '') {
    await planFetch(`/plan/tasks/${encodeURIComponent(t.id)}`, 'PATCH', { clientName: client, done: true, ...(link ? { link } : {}) });
    if (results) await postDashboard(`/plan/tasks/${encodeURIComponent(t.id)}/results`, { clientName: client, results });
  }
  // Marks a post out that the person posted or sent by hand, once they say
  // Yes, posted (openHandoff) or Yes, sent (openBroadcastSend). An Undo stays for 8 seconds;
  // numbers are kept only once the Undo has gone.
  async function finishByHand({ t, client, done, results, label }) {
    await markOut(t, client, null);
    let undone = false;
    const keepNumbers = setTimeout(() => {
      if (!undone && results) postDashboard(`/plan/tasks/${encodeURIComponent(t.id)}/results`, { clientName: client, results }).catch(() => {});
    }, 8000);
    showToast(label, 'success', {
      label: 'Undo', ms: 8000,
      onClick: async () => {
        undone = true;
        clearTimeout(keepNumbers);
        try { await planFetch(`/plan/tasks/${encodeURIComponent(t.id)}`, 'PATCH', { clientName: client, done: false }); done(); } catch (err) { showToast(err.message, 'error'); }
      },
    });
    done();
  }

  /* ---- WhatsApp: guided send ---- */
  async function openBroadcastSend({ t, text, client, done }) {
    const tag = pickedTag(t);
    const { contacts } = await customersOf(client);
    const list = contacts.filter((c) => canGet(c, 'whatsapp') && (!tag || (c.tags || []).includes(tag)));
    if (!list.length) { showToast('Nobody in this group has agreed to updates on WhatsApp yet.', 'error'); return; }
    const lists = Array.from({ length: Math.ceil(list.length / LIST_SIZE) }, (_, i) => list.slice(i * LIST_SIZE, (i + 1) * LIST_SIZE).length);
    const m = pictureOf(t);
    // The message as the broadcast will show it (post-ready.js); the steps to send it beside it.
    const aiTick = m && m.ai ? [{ ok: false, text: 'Made with AI', tip: "Switch on the app's AI label when you post it." }] : [];
    const mdl = openModal({
      title: 'Ready to send', size: 'lg',
      html: postReady.html({
        apps: ['whatsapp'],
        ticks: [{ ok: true, text: `To ${tag ? `${tag}: ` : ''}${people(list.length)} who agreed` }, { ok: !t.post.check.warnings.length, text: t.post.check.warnings.length ? 'Brand check: read below' : 'Brand check: nothing flagged' }, ...aiTick],
        problems: t.post.check.warnings.map((w) => ({ text: w })),
        extra: `<ol class="bs-steps">
              <li><b>Save the contacts on your phone</b><div class="bs-acts">${lists.map((n, i) => `<a class="secondary-btn" data-bs="vcf" href="/customers/lists/${i + 1}.vcf?client=${encodeURIComponent(client)}&tag=${encodeURIComponent(tag)}" download>${licon('download', 16)} ${lists.length > 1 ? `List ${i + 1}: ${people(n)}` : 'Save contacts'}</a>`).join('')}</div></li>
              <li><b>Send it in WhatsApp</b><small>WhatsApp Business: ⋮ → New broadcast, pick these people, paste.</small><div class="bs-acts">${pictureLink(t)}<button type="button" class="run-btn" data-bs="open">${brandIcon('whatsapp', 18)} Copy and open WhatsApp</button></div></li>
              <li><b>Did you send it on WhatsApp?</b><div class="bs-acts"><button type="button" class="secondary-btn" data-bs="yes">${licon('check', 16)} Yes, sent</button><button type="button" class="secondary-btn" data-bs="no">Not yet</button></div></li>
            </ol>`,
      }),
    });
    mdl.box.classList.add('is-ready');
    postReady.mount(mdl.body.querySelector('.pr'), { apps: ['whatsapp'], text, media: m ? { url: m.url, kind: m.kind } : null });
    mdl.body.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-bs]');
      if (!b) return;
      if (b.dataset.bs === 'vcf') tickStep(b);
      if (b.dataset.bs === 'open') {
        copyText(text);
        window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
        // Opening WhatsApp does not mean it was sent (23 Dec 2026).
        tickStep(b);
        b.className = 'secondary-btn';
        const yes = mdl.body.querySelector('[data-bs="yes"]');
        yes.className = 'run-btn';
        yes.focus();
      }
      if (b.dataset.bs === 'no') { mdl.close(); showToast('Still in Ready to post.', 'success'); }
      if (b.dataset.bs === 'yes') {
        b.disabled = true;
        try {
          await finishByHand({ t, client, done, results: { views: list.length }, label: `Marked as sent to ${people(list.length)}.` });
          mdl.close();
        } catch (err) { b.disabled = false; showToast(err.message, 'error'); }
      }
    });
  }

  /* ---- YouTube: posted by Marketing OS (23 Dec 2026, the owner's choice) ----
   * The video goes on the channel with the title and who can see it, after
   * one Approve (app-posts.js). At a time: uploaded now as private and
   * YouTube itself makes it public then, so the computer may be off. The
   * video's link comes back and is kept on the post, so its views are read. */
  const SEE = [['public', 'Public', 'Everyone'], ['unlisted', 'Unlisted', 'Only people with the link'], ['private', 'Private', 'Only you']];
  const YT_LINK = /https:\/\/www\.youtube\.com\/watch\?v=[\w-]+/;
  function openYouTubePost({ t, text, client, done, at, video }) {
    const later = Boolean(at) && Date.parse(at) > Date.now();
    const fmt = (iso) => new Date(iso).toLocaleString('en-MY', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
    const owner = typeof isOwner !== 'function' || isOwner();
    const warnings = t.post.check.warnings || [];
    const choice = later
      ? '<p class="post-hint">Private until then; YouTube makes it public at that time by itself, even with your computer off.</p>'
      : `<div class="yt-see" role="radiogroup" aria-label="Who can see it">${SEE.map(([v, label, hint], i) => `<label class="yt-opt"><input type="radio" name="yt-see" value="${v}"${i ? '' : ' checked'}> <b>${esc(label)}</b> <small>${esc(hint)}</small></label>`).join('')}</div>`;
    const mdl = openModal({
      title: 'Ready to post', size: 'lg', sticky: true,
      html: postReady.html({
        apps: ['YouTube'],
        ticks: [
          { ok: true, text: 'YouTube: connected' },
          { ok: !warnings.length, text: warnings.length ? 'Brand check: read below' : 'Brand check: nothing flagged' },
          ...(video.ai ? [{ ok: true, text: 'Made with AI', tip: 'YouTube is told it is made with AI (altered or synthetic content).' }] : []),
        ],
        problems: warnings.map((w) => ({ text: w })),
        when: later ? `Public on ${fmt(at)}` : 'Now',
        extra: `<div class="yt-form">
            <label class="yt-field"><span>Title</span><input type="text" class="bo-place yt-title" maxlength="100" value="${esc(String(t.topic || '').replace(/[<>]/g, '').slice(0, 100))}"></label>
            ${choice}
            <div class="yt-ticks"></div>
            <p class="post-bad yt-note" role="alert" hidden></p>
          </div>`,
        go: !owner ? 'Ask the owner' : later ? 'Schedule it' : 'Post now', goIcon: 'send', back: 'Back',
      }),
    });
    mdl.box.classList.add('is-ready');
    const root = mdl.body.querySelector('.pr');
    postReady.mount(root, { apps: ['YouTube'], text, media: { url: video.url, kind: 'video' } });
    const goBtn = root.querySelector('.pr-go');
    const backBtn = root.querySelector('.pr-back');
    const titleBox = root.querySelector('.yt-title');
    const note = root.querySelector('.yt-note');
    const tickBox = root.querySelector('.yt-ticks');
    let action = null;
    let sending = false;
    // While it uploads the window stays, so it is never pressed twice.
    mdl.wrap.querySelector('.mos-modal-x').addEventListener('click', (e) => {
      if (!sending) return;
      e.stopImmediatePropagation();
      showToast('Posting now. Wait a moment: the window closes by itself when it is done.', 'error');
    }, true);
    backBtn.addEventListener('click', () => { if (!sending) mdl.close(); });
    // A change after the check asks again with the new title or choice.
    const reset = () => { action = null; tickBox.innerHTML = ''; };
    titleBox.addEventListener('input', reset);
    root.querySelectorAll('input[name="yt-see"]').forEach((r) => r.addEventListener('change', reset));
    goBtn.addEventListener('click', async () => {
      if (sending) return;
      const title = titleBox.value.trim();
      if (!title) { fieldError(titleBox, 'Give the video a title.'); return; }
      const see = later ? 'public' : ((root.querySelector('input[name="yt-see"]:checked') || {}).value || 'public');
      note.hidden = true;
      sending = true;
      backBtn.disabled = true;
      const stop = postReady.busy(goBtn, !owner ? 'Asking the owner…' : later ? 'Scheduling…' : 'Posting…', { note: 'Uploading the video to YouTube. Wait a moment…' });
      const idle = () => { sending = false; backBtn.disabled = false; stop(); };
      try {
        if (!action) {
          ({ action } = await postDashboard('/app-posts/prepare', { clientName: client, app: 'youtube', mediaId: video.id, text, title, draft: t.post.words.draft || '', visibility: see, publishAt: later ? new Date(at).toISOString() : '' }));
          if (workerAsks(action)) { await askOwnerFor(action.id); sending = false; mdl.close(); done(); return; }
          const ticks = [
            (action.warnings || []).length ? '<label class="approval-ack"><input type="checkbox" data-yt="ack"> <span>I\'ve read the check above and still want to post it.</span></label>' : '',
            action.signOff ? `<label class="approval-ack signoff-ack"><input type="checkbox" data-yt="sign"> ${esc(action.signOff)}</label>` : '',
          ].join('');
          if (ticks) { tickBox.innerHTML = ticks; idle(); return; }
        }
        const ack = tickBox.querySelector('[data-yt="ack"]');
        const sign = tickBox.querySelector('[data-yt="sign"]');
        if ((ack && !ack.checked) || (sign && !sign.checked)) { idle(); fieldError(ack && !ack.checked ? ack : sign, 'Tick the box first.'); return; }
        const out = await postDashboard(`/actions/${encodeURIComponent(action.id)}/decide`, { decision: 'approve', confirm: true, acknowledgeWarnings: Boolean(ack), signedOff: Boolean(sign) });
        if (out.action.status !== 'done') { action = null; throw new Error(out.action.result || 'It did not go out.'); }
        const result = String(out.action.result || '');
        const link = (result.match(YT_LINK) || [])[0] || '';
        await markOut(t, client, null, link);
        refreshMenuCounts();
        sending = false;
        mdl.close();
        const kept = /kept it private/.test(result);
        showToast(kept ? 'On YouTube, but YouTube kept it private: Google has not reviewed this app yet. Make it public in YouTube Studio.'
          : later ? `On YouTube. It goes public on ${fmt(at)}.` : 'Posted on YouTube.', kept ? 'error' : 'success',
        link ? { label: kept ? 'Open YouTube Studio' : 'Open on YouTube', ms: 12000, onClick: () => window.open(kept ? (result.match(/https:\/\/studio\.youtube\.com\/\S+/) || [link])[0] : link, '_blank', 'noopener') } : undefined);
        done();
      } catch (err) {
        idle();
        note.textContent = err.message;
        note.hidden = false;
      }
    });
  }

  /* ---- Apps Marketing OS can't post to ---- */
  async function openHandoff({ t, text, client, done, reason }) {
    const mail = isSendPost(t); // an email is sent, not posted
    const [, name, url] = APP_PAGES.find(([re]) => re.test(t.platform || '')) || [null, t.platform || 'the app', ''];
    // TikTok, connected and with a checked video: it goes to the TikTok inbox
    // first, after one Approve, and never goes public by itself. (YouTube
    // posts itself since 23 Dec 2026: openYouTubePost.)
    const upApp = /tiktok/i.test(t.platform || '') ? 'tiktok' : '';
    const vid = pictureOf(t);
    let up = null;
    if (upApp && vid && vid.kind === 'video') { try { up = (await fetchJson(`/app-posts?client=${encodeURIComponent(client)}`)).apps[upApp]; } catch (err) { /* copy and open, as before */ } }
    const upStep = up && up.ready ? `<li><b>${upApp === 'tiktok' ? 'Send the video to your TikTok inbox' : 'Upload the video to YouTube, private'}</b><small>${upApp === 'tiktok' ? 'It waits there as a draft.' : 'Nobody sees it until you make it public.'}</small><div class="bs-acts"><button type="button" class="run-btn" data-ho="up">${licon('check', 16)} ${typeof isOwner === 'function' && !isOwner() ? 'Ask the owner' : 'Approve and send'}</button></div><p class="post-bad" data-ho="up-note" hidden></p></li>` : '';
    // The post as the app will show it (post-ready.js); the steps to post it beside it.
    const handApp = String(t.platform || name).split(/\s*,\s*/)[0] || name;
    const mdl = openModal({
      title: mail ? 'Ready to send' : 'Ready to post', size: 'lg',
      html: postReady.html({
        apps: [handApp],
        ticks: [{ ok: true, text: mail ? `You send it from ${name}` : `You post it on ${name}` }, { ok: !t.post.check.warnings.length, text: t.post.check.warnings.length ? 'Brand check: read below' : 'Brand check: nothing flagged' }, ...(pictureOf(t) && pictureOf(t).ai ? [{ ok: false, text: 'Made with AI', tip: "Switch on the app's AI label when you post it." }] : [])],
        problems: [...(reason ? [{ text: reason }] : []), ...t.post.check.warnings.map((w) => ({ text: w }))],
        extra: `
        <ol class="bs-steps">
          ${upStep || (pictureLink(t) ? `<li><b>Save the picture</b><div class="bs-acts">${pictureLink(t)}</div></li>` : '')}
          <li><b>${upStep ? `Finish it in ${esc(name)}` : mail ? `Send it from ${esc(name)}` : `Post it on ${esc(name)}`}</b><div class="bs-acts"><button type="button" class="run-btn" data-ho="open">${licon(url ? 'external-link' : 'copy', 16)} ${text ? (url ? `Copy and open ${esc(name)}` : 'Copy the words') : `Open ${esc(name)}`}</button></div></li>
          <li><b>${mail ? `Did you send it from ${esc(name)}?` : `Did you post it on ${esc(name)}?`}</b><input type="url"${mail ? ' hidden' : ''} class="bo-place ho-link" placeholder="The post's link, if you have it (https://…)" aria-label="The post's link"><div class="bs-acts"><button type="button" class="secondary-btn" data-ho="yes">${licon('check', 16)} ${mail ? 'Yes, sent' : 'Yes, posted'}</button><button type="button" class="secondary-btn" data-ho="no">Not yet</button></div></li>
        </ol>`,
      }),
    });
    mdl.box.classList.add('is-ready');
    const vidM = pictureOf(t);
    postReady.mount(mdl.body.querySelector('.pr'), { apps: [handApp], text, topic: t.topic, media: vidM ? { url: vidM.url, kind: vidM.kind, slides: vidM.slides } : null });
    mdl.body.querySelectorAll('a[download]').forEach((a) => a.addEventListener('click', () => tickStep(a)));
    // Opening the app does not mean it was posted (23 Dec 2026, the owner's
    // choice): only Yes, posted marks it out. Not yet, or closing the window,
    // leaves it in Ready to post.
    mdl.body.querySelector('[data-ho="open"]').addEventListener('click', (e) => {
      if (text) copyText(text);
      if (url) window.open(url, '_blank', 'noopener');
      tickStep(e.currentTarget);
      e.currentTarget.className = 'secondary-btn';
      const yes = mdl.body.querySelector('[data-ho="yes"]');
      yes.className = 'run-btn';
      yes.focus();
    });
    mdl.body.querySelector('[data-ho="no"]').addEventListener('click', () => {
      mdl.close();
      showToast('Still in Ready to post.', 'success');
    });
    mdl.body.querySelector('[data-ho="yes"]').addEventListener('click', async (e) => {
      const b = e.currentTarget;
      const box = mdl.body.querySelector('.ho-link');
      const link = box.value.trim();
      if (link && !/^https:\/\/\S+$/.test(link)) { fieldError(box, 'The link must start with https://'); return; }
      b.disabled = true;
      try {
        if (link) await planFetch(`/plan/tasks/${encodeURIComponent(t.id)}`, 'PATCH', { clientName: client, link });
        await finishByHand({ t, client, done, label: mail ? 'Marked as sent.' : `Marked as posted on ${name}.` });
        mdl.close();
      } catch (err) { b.disabled = false; showToast(err.message, 'error'); }
    });
    const upBtn = mdl.body.querySelector('[data-ho="up"]');
    if (upBtn) {
      // First click prepares and shows what must be ticked (brand check, a
      // company's sign-off); the Approve itself is the same click once ticked.
      let action = null;
      upBtn.addEventListener('click', async () => {
        const li = upBtn.closest('li');
        const note = li.querySelector('[data-ho="up-note"]');
        upBtn.disabled = true;
        note.hidden = true;
        try {
          if (!action) {
            ({ action } = await postDashboard('/app-posts/prepare', { clientName: client, app: upApp, mediaId: vid.id, text, title: t.topic || '', draft: t.post.words.draft || '' }));
            if (workerAsks(action)) { await askOwnerFor(action.id); upBtn.textContent = 'Sent to the owner'; tickStep(upBtn); return; }
            const ticks = [
              (action.warnings || []).length ? `<label class="approval-ack"><input type="checkbox" data-ho="ack"> <span>I've read the check above and still want to send it.</span></label>` : '',
              action.signOff ? `<label class="approval-ack signoff-ack"><input type="checkbox" data-ho="sign"> ${esc(action.signOff)}</label>` : '',
            ].join('');
            if (ticks) { upBtn.insertAdjacentHTML('beforebegin', ticks); upBtn.disabled = false; return; }
          }
          const ack = li.querySelector('[data-ho="ack"]');
          const sign = li.querySelector('[data-ho="sign"]');
          if ((ack && !ack.checked) || (sign && !sign.checked)) { upBtn.disabled = false; fieldError(ack && !ack.checked ? ack : sign, 'Tick the box first.'); return; }
          upBtn.textContent = 'Sending…';
          const out = await postDashboard(`/actions/${encodeURIComponent(action.id)}/decide`, { decision: 'approve', confirm: true, acknowledgeWarnings: Boolean(ack), signedOff: Boolean(sign) });
          if (out.action.status !== 'done') { action = null; throw new Error(out.action.result || 'It did not go.'); }
          upBtn.textContent = upApp === 'tiktok' ? 'In your TikTok inbox' : 'Uploaded, private';
          tickStep(upBtn);
          refreshMenuCounts();
        } catch (err) { upBtn.disabled = false; upBtn.textContent = 'Try again'; note.textContent = err.message; note.hidden = false; }
      });
    }
  }

  window.broadcastText = broadcastText;
  window.loadAudience = loadAudience;
  window.sendPost = sendPost;
})();
