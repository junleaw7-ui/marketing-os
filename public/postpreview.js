/* ---------- Post preview: the post as each app shows it ----------
 * Left side of a post card. One tab per app the post goes on; each draws
 * that app's own frame (Instagram, Facebook, WhatsApp, Gmail, TikTok-style
 * vertical video, LinkedIn, a web page) with the business's name, the
 * picture and the words. The words follow the editor as the owner types.
 * Nothing here is a number: no likes or views are drawn.
 */
(function () {
  const esc = (s) => escapeHtml(String(s == null ? '' : s));
  const handleOf = (name) => String(name || 'business').toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 24) || 'business';
  const initialsOf = (name) => String(name || '?').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();

  // Text with line breaks, #tags and @names coloured as the apps do.
  function richText(text, tagClass = 'pv-tag') {
    return esc(text)
      .replace(/(^|\s)(#[\p{L}\p{N}_]+)/gu, `$1<span class="${tagClass}">$2</span>`)
      .replace(/(^|\s)(@[\w.]+)/g, `$1<span class="${tagClass}">$2</span>`)
      .replace(/\n/g, '<br>');
  }

  // About how many lines the words fill in a frame about 380 px wide: Facebook
  // shows the first few and a See more (22 Dec 2026, the owner's choice: the
  // words took the whole frame above the video).
  const FB_LINES = 3;
  const linesOf = (text) => String(text || '').split('\n').reduce((n, l) => n + Math.max(1, Math.ceil(l.length / 46)), 0);

  function kindOf(platform) {
    const p = String(platform || '').toLowerCase();
    if (/reel|tiktok|short|youtube|stor(y|ies)/.test(p)) return 'vertical';
    if (/whatsapp/.test(p)) return 'whatsapp';
    if (/email|newsletter|gmail/.test(p)) return 'email';
    if (/linkedin/.test(p)) return 'linkedin';
    if (/facebook/.test(p)) return 'facebook';
    if (/insta/.test(p)) return 'instagram';
    return 'web';
  }

  function mediaHtml(t, cls) {
    const m = t.post && t.post.picture && t.post.picture.media;
    if (m && m.url && !m.making) {
      // A picture from Facebook or Instagram keeps its own address.
      const own = !/^(https?|blob):/.test(m.url);
      const src = own ? `${m.url}?${mediaQ()}` : m.url;
      // A video plays in place without sound; a small button in the middle
      // stops and plays it, and one at the bottom left turns the sound on
      // (21 Dec 2026, the owner's choice: no click to open it big).
      const media = m.kind === 'video'
        ? `<video class="${cls} pv-vid" src="${esc(src)}" muted autoplay playsinline loop preload="metadata"></video>
          <button type="button" class="pv-pp" data-pv-play aria-label="Stop" title="Stop">${licon('pause', 18)}</button>
          <button type="button" class="pv-snd is-off" data-pv-sound aria-label="Sound on" title="Sound on">${licon('volume-2', 15)}</button>`
        : Array.isArray(m.slides) && m.slides.length > 1
          // A carousel: every slide in a row that swipes, as on the app.
          ? `<div class="pv-slides" aria-label="Carousel, ${m.slides.length} slides" tabindex="0">${m.slides.map((x, i) => `<img class="${cls}" src="${esc(`${x.url}?${mediaQ()}`)}" alt="Slide ${i + 1} of ${m.slides.length}" loading="lazy">`).join('')}</div>`
          : `<img class="${cls}" src="${esc(src)}" alt="">`;
      // On a post card: Change and Download as icons at the bottom right.
      const what = m.kind === 'video' ? 'video' : 'photo';
      const tools = `<span class="pv-tools">
          <button type="button" class="pv-tool" data-act="make-picture" title="Change the ${what}" aria-label="Change the ${what}">${licon('pencil', 15)}</button>
          <a class="pv-tool" href="${esc(own ? `${m.url}?${mediaQ()}&download=1` : m.url)}" ${own ? 'download' : 'target="_blank" rel="noopener"'} title="Download the ${what}" aria-label="Download the ${what}">${licon('download', 15)}</a>
        </span>`;
      return `<div class="pv-mwrap">${media}${tools}</div>`;
    }
    const pic = (t.post && t.post.picture) || {};
    if ((m && m.making) || (pic.poster && pic.poster.state === 'making')) return `<div class="${cls} pv-nopic is-making">${licon('image-plus', 30)}<span>Making it…</span></div>`;
    if (pic.hint) return `<div class="${cls} pv-nopic is-hint">${licon('image-plus', 30)}<span>${esc(pic.hint)}</span></div>`;
    if (!pic.needed) return '';
    return `<button type="button" class="${cls} pv-nopic" data-act="${pic.draft ? 'studio-brief' : 'make-picture'}">${licon('image-plus', 30)}<span>${typeof isVideoTask === 'function' && isVideoTask(t) ? 'Add a video' : 'Add a photo'}</span></button>`;
  }

  function frame(kind, t, text, platform) {
    const name = clientLabel(state.activeClient);
    const handle = handleOf(name);
    const av = `<span class="pv-av">${esc(initialsOf(name))}</span>`;
    const empty = '<span class="pv-empty">The words show here once they are written.</span>';
    // A broadcast draft's own notes are not part of the message.
    if (kind === 'whatsapp' && text) text = broadcastText(text);
    const body = text ? richText(text) : empty;
    if (kind === 'instagram') {
      return `
        <div class="pv pv-ig">
          <div class="pv-ig-head">${av}<b>${esc(handle)}</b><span class="pv-more">${licon('ellipsis', 18)}</span></div>
          ${mediaHtml(t, 'pv-media pv-square')}
          <div class="pv-ig-acts">${licon('heart', 22)}${licon('message-circle', 22)}${licon('send', 22)}<span class="pv-sp"></span>${licon('bookmark', 22)}</div>
          <div class="pv-ig-cap"><b>${esc(handle)}</b> ${body}</div>
          <div class="pv-time">Just now</div>
        </div>`;
    }
    if (kind === 'facebook' || kind === 'linkedin') {
      const li = kind === 'linkedin';
      return `
        <div class="pv pv-fb${li ? ' pv-li' : ''}">
          <div class="pv-fb-head">${av}<div><b>${esc(name)}</b><small>${li ? 'Company page · now' : `Just now · ${licon('globe', 11)}`}</small></div><span class="pv-more">${licon('ellipsis', 18)}</span></div>
          ${text && linesOf(text) > FB_LINES
            ? `<div class="pv-fb-text is-cut" style="--pv-lines:${FB_LINES}">${body}</div><button type="button" class="pv-seemore" data-pv-seemore aria-expanded="false">See more</button>`
            : `<div class="pv-fb-text">${body}</div>`}
          ${mediaHtml(t, 'pv-media pv-wide')}
          <div class="pv-fb-acts">${li
            ? `<span>${licon('thumbs-up', 17)} Like</span><span>${licon('message-square', 17)} Comment</span><span>${licon('repeat', 17)} Repost</span><span>${licon('send', 17)} Send</span>`
            : `<span>${licon('thumbs-up', 17)} Like</span><span>${licon('message-circle', 17)} Comment</span><span>${licon('share-2', 17)} Share</span>`}</div>
        </div>`;
    }
    if (kind === 'whatsapp') {
      return `
        <div class="pv pv-wa">
          <div class="pv-wa-head">${licon('chevron-left', 20)}<span class="pv-av pv-av-wa">${licon('users', 16)}</span><div><b>Broadcast list</b><small>Customers who saved your number</small></div></div>
          <div class="pv-wa-chat">
            <div class="pv-wa-bubble">
              ${t.post && t.post.picture && t.post.picture.media && t.post.picture.media.url ? mediaHtml(t, 'pv-media pv-wa-pic') : ''}
              <div class="pv-wa-text">${body}</div>
              <span class="pv-wa-meta">now ${licon('check-check', 14)}</span>
            </div>
          </div>
          <div class="pv-wa-bar">${licon('smile', 20)}<span>Message</span>${licon('paperclip', 18)}${licon('camera', 18)}<i>${licon('mic', 16)}</i></div>
        </div>`;
    }
    if (kind === 'email') {
      const m = /^\s*\**\s*subject\s*\**\s*:\s*(.+)$/im.exec(text || '');
      const subject = m ? m[1].trim() : (t.topic || '');
      const rest = m ? text.replace(m[0], '').trim() : text;
      return `
        <div class="pv pv-gm">
          <div class="pv-gm-bar">${brandIcon('gmail', 20)}<span>Inbox</span><span class="pv-sp"></span>${licon('archive', 17)}${licon('trash-2', 17)}${licon('mail', 17)}</div>
          <h4 class="pv-gm-subject">${esc(subject)} <span class="pv-gm-label">Inbox</span></h4>
          <div class="pv-gm-from">${av}<div><b>${esc(name)}</b><small>to me</small></div><span class="pv-time">now</span></div>
          <div class="pv-gm-body">${rest ? richText(rest) : empty}</div>
          ${t.post && t.post.picture && t.post.picture.media && t.post.picture.media.url ? mediaHtml(t, 'pv-media pv-wide') : ''}
          <div class="pv-gm-acts"><span>${licon('reply', 16)} Reply</span><span>${licon('forward', 16)} Forward</span></div>
        </div>`;
    }
    if (kind === 'vertical') {
      return `
        <div class="pv pv-vt">
          ${mediaHtml(t, 'pv-media pv-tall')}
          <div class="pv-vt-side"><span class="pv-av">${esc(initialsOf(name))}</span>${licon('heart', 26)}${licon('message-circle', 26)}${licon('bookmark', 26)}${licon('share-2', 26)}</div>
          <div class="pv-vt-cap"><b>@${esc(handle)}</b><div>${text ? richText(text.length > 260 ? `${text.slice(0, 257)}…` : text, 'pv-tag-w') : empty}</div><small>${licon('music', 12)} Original sound · ${esc(platform)}</small></div>
        </div>`;
    }
    return `
      <div class="pv pv-web">
        <div class="pv-web-bar"><i></i><i></i><i></i><span>${esc(handle)}.com</span></div>
        ${mediaHtml(t, 'pv-media pv-wide')}
        <div class="pv-web-body">${body}</div>
      </div>`;
  }

  function platformsOf(t) {
    const list = String(t.platform || '').split(/\s*,\s*|\s+and\s+/).filter(Boolean);
    return list.length ? list : ['Instagram'];
  }

  function postPreviewHtml(t) {
    const list = platformsOf(t);
    return `
      <div class="post-preview" data-pv-on="0">
        ${list.length > 1 ? `<div class="pv-tabs" role="tablist">${list.map((p, i) => `<button type="button" role="tab" class="pv-tab${i ? '' : ' on'}" data-pv-tab="${i}" aria-selected="${!i}">${brandIcon(platformId(p), 18)}<span>${esc(p)}</span></button>`).join('')}</div>`
          : `<div class="pv-tabs pv-tabs-one">${brandIcon(platformId(list[0]), 18)}<span>${esc(list[0])}</span></div>`}
        <div class="pv-stage">${frame(kindOf(list[0]), t, '', list[0])}</div>
      </div>`;
  }

  // Redraws the preview with the words now on the card.
  function paintPostPreview(card, text) {
    const box = card && card.querySelector('.post-preview');
    if (!box || !card.pvTask) return;
    if (text !== undefined) card.pvText = text;
    const list = platformsOf(card.pvTask);
    const i = Number(box.dataset.pvOn) || 0;
    box.querySelector('.pv-stage').innerHTML = frame(kindOf(list[i]), card.pvTask, card.pvText || '', list[i]);
  }

  // A post's video: stop and play in the middle, sound at the bottom left.
  document.addEventListener('click', (e) => {
    const pp = e.target.closest && e.target.closest('[data-pv-play], [data-pv-sound]');
    if (!pp) return;
    const v = pp.closest('.pv-mwrap') && pp.closest('.pv-mwrap').querySelector('video');
    if (!v) return;
    e.preventDefault();
    e.stopPropagation();
    if (pp.hasAttribute('data-pv-play')) {
      if (v.paused) v.play().catch(() => {}); else v.pause();
    } else {
      v.muted = !v.muted;
      if (!v.muted && v.paused) v.play().catch(() => {});
      const on = !v.muted;
      pp.classList.toggle('is-off', !on);
      pp.title = on ? 'Sound off' : 'Sound on';
      pp.setAttribute('aria-label', pp.title);
    }
  }, true);
  // Facebook's See more: the whole text, and See less to fold it again.
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-pv-seemore]');
    if (!b) return;
    e.preventDefault();
    e.stopPropagation();
    const box = b.previousElementSibling;
    const open = box.classList.toggle('is-cut') === false;
    b.textContent = open ? 'See less' : 'See more';
    b.setAttribute('aria-expanded', String(open));
  }, true);
  // The middle button follows the video: pause while it plays, play once stopped.
  ['play', 'pause'].forEach((type) => document.addEventListener(type, (e) => {
    const v = e.target;
    if (!(v instanceof HTMLVideoElement) || !v.classList.contains('pv-vid')) return;
    const b = v.parentElement && v.parentElement.querySelector('[data-pv-play]');
    if (!b) return;
    const playing = type === 'play';
    b.innerHTML = licon(playing ? 'pause' : 'play', 18);
    b.title = playing ? 'Stop' : 'Play';
    b.setAttribute('aria-label', b.title);
    b.classList.toggle('is-stopped', !playing);
  }, true));

  document.addEventListener('click', (e) => {
    const tab = e.target.closest('[data-pv-tab]');
    if (!tab) return;
    const box = tab.closest('.post-preview');
    box.dataset.pvOn = tab.dataset.pvTab;
    box.querySelectorAll('[data-pv-tab]').forEach((b) => { const on = b === tab; b.classList.toggle('on', on); b.setAttribute('aria-selected', String(on)); });
    paintPostPreview(tab.closest('.post-card'));
  });
  document.addEventListener('input', (e) => {
    if (!e.target.classList || !e.target.classList.contains('pw-editor')) return;
    const card = e.target.closest('.post-card');
    clearTimeout(card.pvTimer);
    card.pvTimer = setTimeout(() => paintPostPreview(card, e.target.value), 120);
  });

  window.postPreviewHtml = postPreviewHtml;
  window.appFrameHtml = frame;
  window.appKindOf = kindOf;
  window.paintPostPreview = paintPostPreview;
})();
