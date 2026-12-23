/* ---------- Ready to post: the post itself, as each app will show it ----------
 * The last window before anything goes out (22 Dec 2026, the owner's choice:
 * "just the video or picture post and the caption, as it will go out").
 * Left: one frame per app (Instagram, Facebook, Gmail, WhatsApp, ...), drawn
 * by appFrameHtml in postpreview.js with exactly the words and the photo or
 * video that will be sent. Right: one short line of ticks, the time, and the
 * one button that finishes it. Used by Post (Facebook and Instagram,
 * openScheduleForm in app.js), Send (email, calendar.js; WhatsApp, post-send.js)
 * and the apps a person posts by hand (post-send.js).
 *
 * The app tabs follow the Component Library's sliding indicator (Pagination,
 * Pricing Table toggle): a highlight that glides to the picked tab; the frame
 * fades in. Reduced motion: no glide, no fade.
 */
(function () {
  const esc = (s) => escapeHtml(String(s == null ? '' : s));
  const APP = {
    instagram: { label: 'Instagram', kind: 'instagram', brand: 'instagram' },
    facebook: { label: 'Facebook', kind: 'facebook', brand: 'facebook' },
    email: { label: 'Email', kind: 'email', brand: 'gmail' },
    whatsapp: { label: 'WhatsApp', kind: 'whatsapp', brand: 'whatsapp' },
  };
  // Any other app: the post card's own frame for it.
  const appOf = (id) => APP[id] || { label: id, kind: typeof appKindOf === 'function' ? appKindOf(id) : 'web', brand: typeof platformId === 'function' ? platformId(id) : id };

  // A frame needs a post-like object: only its picture is read.
  // needsPicture: no photo yet, so the frame shows its empty Add a photo spot.
  function fakeTask(media, topic, needsPicture) {
    const m = media && media.url ? { ...media, usable: true, slides: media.slides && media.slides.length > 1 ? media.slides : undefined } : null;
    return { topic: topic || '', post: { picture: { media: m, needed: Boolean(needsPicture) && !m } } };
  }

  /**
   * opts: apps (ids), text, media { url, kind, slides: [{ url }] }, subject,
   * ticks [{ ok, text, tip }], problems [{ bad, text }], when (words),
   * extra (html under the ticks: the tick boxes to confirm), go (button label),
   * back (button label).
   */
  function html(opts) {
    const apps = opts.apps.map((id) => ({ id, ...appOf(id) }));
    const ticks = (opts.ticks || []).map((x) => `<li class="${x.ok ? 'ok' : 'no'}"${x.tip ? ` title="${esc(x.tip)}"` : ''}>${licon(x.ok ? 'check' : 'info', 13)}<span>${esc(x.text)}</span>${x.tip ? `<button type="button" class="pr-tip" aria-label="${esc(x.tip)}" data-pr-tip>${licon('info', 13)}</button>` : ''}</li>`).join('');
    const problems = (opts.problems || []).map((p) => `<li class="${p.bad ? 'bad' : 'warn'}">${licon(p.bad ? 'circle-x' : 'circle-alert', 15)}<span>${esc(p.text)}</span></li>`).join('');
    return `
      <div class="pr">
        <div class="pr-left">
          ${apps.length > 1
            ? `<div class="pr-tabs" role="tablist" aria-label="How it looks on each app"><span class="pr-pill" aria-hidden="true"></span>${apps.map((a, i) => `<button type="button" role="tab" class="pr-tab${i ? '' : ' on'}" data-pr-tab="${i}" aria-selected="${!i}">${brandIcon(a.brand, 18)}<span>${esc(a.label)}</span></button>`).join('')}</div>`
            : `<div class="pr-tabs is-one">${brandIcon(apps[0].brand, 18)}<span>${esc(apps[0].label)}</span></div>`}
          <div class="pr-stage pv-stage"></div>
        </div>
        <div class="pr-right">
          <ul class="pr-ticks">${ticks}</ul>
          ${problems ? `<ul class="pr-problems">${problems}</ul>` : ''}
          ${opts.when ? `<div class="pr-when">${licon('clock', 15)}<span>${esc(opts.when)}</span></div>` : ''}
          ${opts.extra || ''}
          <div class="pr-acts">
            ${opts.go ? `<button type="button" class="confirm-btn pr-go">${licon(opts.goIcon || 'send', 16)} ${esc(opts.go)}</button>` : ''}
            ${opts.back ? `<button type="button" class="secondary-btn pr-back">${esc(opts.back)}</button>` : ''}
          </div>
        </div>
      </div>`;
  }

  // Draws the frames and makes the tabs work. Returns the root.
  function mount(root, opts) {
    const apps = opts.apps.map((id) => appOf(id));
    const t = fakeTask(opts.media, opts.subject || opts.topic, opts.needsPicture);
    const textFor = (a) => (a.kind === 'email' && opts.subject ? `Subject: ${opts.subject || ''}\n\n${opts.text}` : opts.text);
    const stage = root.querySelector('.pr-stage');
    const pill = root.querySelector('.pr-pill');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const show = (i, first) => {
      const a = apps[i];
      stage.innerHTML = appFrameHtml(a.kind, t, textFor(a), a.label);
      if (!first && !reduced) { stage.classList.remove('is-in'); void stage.offsetWidth; stage.classList.add('is-in'); }
      const tabs = root.querySelectorAll('[data-pr-tab]');
      tabs.forEach((b) => { const on = Number(b.dataset.prTab) === i; b.classList.toggle('on', on); b.setAttribute('aria-selected', String(on)); });
      const on = tabs[i];
      if (pill && on) {
        pill.style.transition = first || reduced ? 'none' : '';
        pill.style.width = `${on.offsetWidth}px`;
        pill.style.transform = `translateX(${on.offsetLeft}px)`;
      }
    };
    root.addEventListener('click', (e) => {
      const tab = e.target.closest('[data-pr-tab]');
      if (tab) show(Number(tab.dataset.prTab));
    });
    show(0, true);
    // The pill needs the tabs laid out; once more after the window opens.
    requestAnimationFrame(() => { const on = root.querySelector('.pr-tab.on'); show(on ? Number(on.dataset.prTab) : 0, true); });
    return root;
  }

  // The media of a post for the frame, from the Post form's choices.
  function mediaFrom({ file, item }) {
    if (file) return { url: URL.createObjectURL(file), kind: /^video\//.test(file.type) || /\.(mp4|mov)$/i.test(file.name) ? 'video' : 'photo' };
    if (!item) return null;
    const slides = Array.isArray(item.slides) && item.slides.length > 1 ? item.slides.map((id) => ({ url: `/media/file/${id}` })) : null;
    return { url: item.url, kind: item.kind === 'video' ? 'video' : 'photo', ...(slides ? { slides } : {}) };
  }

  // The last button while it works (23 Dec 2026: with no sign, a second press
  // posted the same post twice): a spinner and what it is doing, pressed only
  // once, and an optional line under it. Returns a function that puts it back.
  function busy(btn, label, { note } = {}) {
    if (!btn) return () => {};
    const was = btn.innerHTML;
    btn.disabled = true;
    btn.classList.add('is-busy');
    btn.setAttribute('aria-busy', 'true');
    btn.innerHTML = `<span class="pr-spin" aria-hidden="true"></span> ${esc(label)}`;
    let line = null;
    if (note) {
      line = document.createElement('p');
      line.className = 'pr-busy-note';
      line.setAttribute('role', 'status');
      line.textContent = note;
      (btn.closest('.pr-acts') || btn).insertAdjacentElement('afterend', line);
    }
    return () => {
      btn.disabled = false;
      btn.classList.remove('is-busy');
      btn.removeAttribute('aria-busy');
      btn.innerHTML = was;
      if (line) line.remove();
    };
  }

  window.postReady = { html, mount, mediaFrom, busy };
})();
