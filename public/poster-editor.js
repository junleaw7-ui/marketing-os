// Words on the picture, every size, and carousels (21 Dec 2026, poster.js).
// Opened from a photo post's "Change the photo" window: Make a carousel
// (Add words and size was taken off on 22 Dec 2026, the owner's choice). The browser draws everything on a canvas: the photo
// (or a plain colour), the headline, a short line, the price picked from the
// Shop and the real logo. No AI draws a letter, so the words are exact, and
// clicking a size redraws the picture in that shape at once. Save sends the
// drawn picture to the server, which checks the price and the words.
const PosterEditor = (() => {
  const SIZES = [
    { id: '4:5', label: 'Instagram, Facebook', w: 1080, h: 1350 },
    { id: '1:1', label: 'Shopee, Lazada', w: 1080, h: 1080 },
    { id: '9:16', label: 'Story, TikTok', w: 1080, h: 1920 },
    { id: '3:4', label: 'Xiaohongshu', w: 1080, h: 1440 },
  ];
  const sizeOf = (id) => SIZES.find((s) => s.id === id) || SIZES[0];
  // The post's own app decides the first size.
  function sizeFor(platform) {
    const p = String(platform || '').toLowerCase();
    if (/shopee|lazada|whatsapp|email|gmail/.test(p)) return '1:1';
    if (/tiktok|story|reel|youtube/.test(p)) return '9:16';
    if (/xiaohongshu|rednote|小红书/.test(p)) return '3:4';
    return '4:5';
  }
  const BACKS = ['#1c2024', '#f4efe6', '#2f5d50', '#e54d2e'];
  const FONT = '"Instrument Sans", "Noto Sans SC", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif';
  const esc = (s) => escapeHtml(String(s == null ? '' : s));
  const light = (hex) => {
    const n = parseInt(String(hex).slice(1), 16);
    return ((n >> 16) & 255) * 0.299 + ((n >> 8) & 255) * 0.587 + (n & 255) * 0.114 > 150;
  };

  const imgCache = new Map();
  function loadImage(src) {
    if (!src) return Promise.resolve(null);
    if (imgCache.has(src)) return imgCache.get(src);
    const p = new Promise((resolve) => {
      const im = new Image();
      im.onload = () => resolve(im);
      im.onerror = () => resolve(null);
      im.src = src;
    });
    imgCache.set(src, p);
    return p;
  }

  // Lines that fit maxW: words split on spaces; Chinese and other text
  // without spaces breaks between characters.
  function wrap(ctx, text, maxW) {
    const out = [];
    for (const para of String(text || '').split('\n')) {
      const tokens = /\s/.test(para) ? para.split(/(\s+)/) : [...para];
      let line = '';
      for (const t of tokens) {
        const next = line + t;
        if (line.trim() && ctx.measureText(next).width > maxW) { out.push(line.trim()); line = t.trimStart(); } else line = next;
      }
      if (line.trim()) out.push(line.trim());
    }
    return out;
  }
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  // One picture: { photo (Image|null), back, words {headline,line,price},
  // place 'top'|'bottom', tone 'light'|'dark', logo (Image|null), mark }.
  // mark: "2/5" on a carousel slide.
  function draw(canvas, size, o) {
    const { w, h } = size;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = o.back || BACKS[0];
    ctx.fillRect(0, 0, w, h);
    if (o.photo) {
      // Cover: fill the shape, cut evenly from both sides.
      const s = Math.max(w / o.photo.naturalWidth, h / o.photo.naturalHeight);
      const dw = o.photo.naturalWidth * s;
      const dh = o.photo.naturalHeight * s;
      ctx.drawImage(o.photo, (w - dw) / 2, (h - dh) / 2, dw, dh);
    }
    const pad = Math.round(w * 0.065);
    const words = o.words || {};
    const onPhoto = Boolean(o.photo);
    const dark = onPhoto ? o.tone === 'dark' : !light(o.back);
    const ink = dark ? '#ffffff' : '#1c2024';
    // Headline and line, in a soft panel on a photo so they always read.
    const hSize = Math.round(w * (h / w > 1.5 ? 0.082 : 0.074));
    const lSize = Math.round(w * 0.038);
    const maxW = w - pad * 2 - (onPhoto ? pad : 0);
    ctx.font = `700 ${hSize}px ${FONT}`;
    const hl = wrap(ctx, words.headline, maxW).slice(0, 4);
    ctx.font = `500 ${lSize}px ${FONT}`;
    const ll = wrap(ctx, words.line, maxW).slice(0, 4);
    const blockH = hl.length * hSize * 1.12 + (ll.length ? lSize * 0.6 + ll.length * lSize * 1.35 : 0);
    if (hl.length || ll.length) {
      const top = o.place === 'bottom' ? h - pad - blockH - (words.price ? hSize * 1.5 : o.mark || o.logo ? Math.max(lSize * 2.2, w * 0.09) : 0) - pad * 0.5 : pad;
      if (onPhoto) {
        ctx.font = `700 ${hSize}px ${FONT}`;
        const widest = Math.max(...hl.map((l) => ctx.measureText(l).width), ...(() => { ctx.font = `500 ${lSize}px ${FONT}`; return ll.map((l) => ctx.measureText(l).width); })(), 0);
        ctx.fillStyle = dark ? 'rgba(20,20,22,0.62)' : 'rgba(255,255,255,0.86)';
        roundRect(ctx, pad - pad * 0.45, top - pad * 0.4, Math.min(w - pad, widest + pad * 0.9), blockH + pad * 0.8, pad * 0.35);
        ctx.fill();
      }
      ctx.fillStyle = ink;
      ctx.textBaseline = 'top';
      let y = top;
      ctx.font = `700 ${hSize}px ${FONT}`;
      for (const l of hl) { ctx.fillText(l, pad, y); y += hSize * 1.12; }
      if (ll.length) {
        y += lSize * 0.6;
        ctx.font = `500 ${lSize}px ${FONT}`;
        ctx.globalAlpha = 0.9;
        for (const l of ll) { ctx.fillText(l, pad, y); y += lSize * 1.35; }
        ctx.globalAlpha = 1;
      }
    }
    // Price: a solid tag, bottom left.
    if (words.price) {
      const pSize = Math.round(w * 0.056);
      ctx.font = `700 ${pSize}px ${FONT}`;
      const tw = ctx.measureText(words.price).width;
      const bh = pSize * 1.55;
      ctx.fillStyle = dark && !onPhoto ? '#ffffff' : '#1c2024';
      roundRect(ctx, pad, h - pad - bh, tw + pSize, bh, pSize * 0.3);
      ctx.fill();
      ctx.fillStyle = dark && !onPhoto ? '#1c2024' : '#ffffff';
      ctx.textBaseline = 'middle';
      ctx.fillText(words.price, pad + pSize / 2, h - pad - bh / 2);
    }
    // The real logo, bottom right (top right on a slide counter's opposite).
    if (o.logo) {
      const lh = Math.round(w * 0.075);
      const lw = Math.min(w * 0.3, (o.logo.naturalWidth / o.logo.naturalHeight) * lh);
      const ly = h - pad - lh;
      if (onPhoto || light(o.back)) {
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        roundRect(ctx, w - pad - lw - lh * 0.3, ly - lh * 0.15, lw + lh * 0.6, lh * 1.3, lh * 0.25);
        ctx.fill();
      }
      ctx.drawImage(o.logo, w - pad - lw, ly, lw, lh);
    }
    // A slide's number, bottom left (a carousel has no price).
    if (o.mark) {
      ctx.font = `600 ${lSize}px ${FONT}`;
      ctx.textBaseline = 'middle';
      const mw = ctx.measureText(o.mark).width;
      const mh = lSize * 1.7;
      ctx.fillStyle = onPhoto ? 'rgba(20,20,22,0.6)' : dark ? 'rgba(255,255,255,0.16)' : 'rgba(20,20,22,0.08)';
      roundRect(ctx, pad, h - pad - mh, mw + lSize * 1.4, mh, mh / 2);
      ctx.fill();
      ctx.fillStyle = onPhoto ? '#ffffff' : ink;
      ctx.fillText(o.mark, pad + lSize * 0.7, h - pad - mh / 2);
    }
    return canvas;
  }

  const toBase64 = (canvas) => new Promise((resolve) => canvas.toBlob((b) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).split(',')[1] || '');
    r.readAsDataURL(b);
  }, 'image/jpeg', 0.9));
  function downloadCanvas(canvas, name) {
    canvas.toBlob((b) => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(b);
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    }, 'image/jpeg', 0.92);
  }

  // opts: { client, taskId, topic, platform, mode 'poster'|'carousel',
  // photos [media items], from (media id), onDone(item) }
  async function mount(box, opts) {
    const q = `client=${encodeURIComponent(opts.client || '')}`;
    let parts = { products: [] };
    try { parts = await fetchJson(`/poster/parts?${q}`); } catch (err) { /* no Shop prices */ }
    const logo = await loadImage(`/brand/logo/file?${q}&t=${Date.now()}`);
    const photos = (opts.photos || []).filter((i) => i.kind !== 'video');
    const carousel = opts.mode === 'carousel';
    const st = {
      size: sizeFor(opts.platform),
      from: opts.from || (photos[0] && photos[0].id) || '',
      back: BACKS[0],
      tone: 'dark',
      place: 'top',
      words: { headline: carousel ? '' : opts.topic || '', line: '', price: '' },
      slides: carousel ? [{ headline: opts.topic || '', line: '', from: '' }, { headline: '', line: '', from: '' }, { headline: '', line: '', from: '' }] : [],
      at: 0,
      busy: false,
      warnings: [],
    };
    const photoUrl = (id) => { const i = photos.find((p) => p.id === id); return `${i ? i.url : `/media/file/${encodeURIComponent(id)}`}?${q}`; };
    const slideFrom = (s) => (s.from === undefined || s.from === '' ? st.from : s.from === 'none' ? '' : s.from);

    const priceOpts = parts.products.length
      ? `<option value="">No price</option>${parts.products.map((p) => `<option value="${esc(p.price)}">${esc(p.price)} · ${esc(p.name)}</option>`).join('')}`
      : '<option value="">No prices in the Shop yet</option>';
    box.innerHTML = `
      <div class="pe">
        <div class="pe-stage">
          <div class="pe-canvas-wrap"><canvas class="pe-canvas" aria-label="${carousel ? 'Slide preview' : 'Picture preview'}"></canvas></div>
          ${carousel ? '<div class="pe-dots" role="tablist" aria-label="Slides"></div>' : ''}
          <div class="pe-sizes" role="group" aria-label="Size">${SIZES.map((s) => `<button type="button" class="pe-size" data-size="${s.id}" aria-pressed="false"><span class="pe-size-ic" style="aspect-ratio:${s.w}/${s.h}"></span><span><b>${s.id}</b> ${esc(s.label)}</span></button>`).join('')}</div>
        </div>
        <div class="pe-side">
          ${carousel ? `<div class="pe-row pe-write"><label class="pe-label" for="pe-count">Slides</label><select id="pe-count">${[3, 4, 5, 6, 7, 8, 10].map((n) => `<option value="${n}"${n === 5 ? ' selected' : ''}>${n}</option>`).join('')}</select><button type="button" class="secondary-btn" data-pe="write">${licon('sparkles', 16)} Write the slides for me</button></div>
            <div class="pe-slide-head"><b class="pe-slide-name"></b><span class="pe-slide-acts"><button type="button" class="link-btn" data-pe="add">Add a slide</button><button type="button" class="link-btn" data-pe="remove">Remove this slide</button></span></div>` : ''}
          <label class="pe-label" for="pe-headline">Headline</label>
          <input type="text" id="pe-headline" maxlength="60" autocomplete="off">
          <label class="pe-label" for="pe-line">Short line <small>(optional)</small></label>
          <input type="text" id="pe-line" maxlength="120" autocomplete="off">
          ${carousel ? '' : `<label class="pe-label" for="pe-price">Price <small>(from your Shop)</small></label><select id="pe-price">${priceOpts}</select>`}
          <div class="pe-label">Picture</div>
          <div class="pe-photos">${photos.slice(0, 12).map((p) => `<button type="button" class="pe-photo" data-from="${esc(p.id)}" aria-pressed="false" title="${esc(p.title)}"><img src="${esc(p.url)}?${q}" alt="${esc(p.title)}" loading="lazy"></button>`).join('')}${BACKS.map((c) => `<button type="button" class="pe-photo pe-colour" data-back="${c}" aria-pressed="false" aria-label="Plain colour ${c}" style="background:${c}"></button>`).join('')}</div>
          <div class="pe-row"><span class="pe-label">Words</span>
            <button type="button" class="pe-chip" data-place="top" aria-pressed="false">Top</button><button type="button" class="pe-chip" data-place="bottom" aria-pressed="false">Bottom</button>
            <button type="button" class="pe-chip" data-tone="dark" aria-pressed="false">Dark box</button><button type="button" class="pe-chip" data-tone="light" aria-pressed="false">Light box</button>
          </div>
          ${logo ? '' : '<p class="pe-note">No logo yet: read your website on Brand profile and it goes on every picture.</p>'}
          <ul class="pe-warn" hidden></ul>
          <div class="pe-acts">
            <button type="button" class="run-btn" data-pe="save">${carousel ? 'Save the carousel' : 'Save this picture'}</button>
            <button type="button" class="secondary-btn" data-pe="all">${licon('download', 16)} ${carousel ? 'Download the slides' : 'Download all sizes'}</button>
          </div>
        </div>
      </div>`;
    const canvas = box.querySelector('.pe-canvas');
    const $ = (s) => box.querySelector(s);
    const cur = () => (carousel ? st.slides[st.at] : st.words);

    async function drawOne(c, size, i) {
      const s = carousel ? st.slides[i] : null;
      const from = carousel ? slideFrom(s) : st.from;
      const photo = from ? await loadImage(photoUrl(from)) : null;
      return draw(c, sizeOf(size), {
        photo, back: st.back, tone: st.tone, place: st.place, logo,
        words: carousel ? { headline: s.headline, line: s.line, price: '' } : st.words,
        mark: carousel ? `${i + 1}/${st.slides.length}` : '',
      });
    }
    let drawing = 0;
    async function paint() {
      const n = ++drawing;
      const off = document.createElement('canvas');
      await drawOne(off, st.size, st.at);
      if (n !== drawing) return;
      canvas.width = off.width;
      canvas.height = off.height;
      canvas.getContext('2d').drawImage(off, 0, 0);
      const size = sizeOf(st.size);
      canvas.style.aspectRatio = `${size.w} / ${size.h}`;
      box.querySelectorAll('[data-size]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.size === st.size)));
      const from = carousel ? slideFrom(st.slides[st.at]) : st.from;
      box.querySelectorAll('[data-from]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.from === from)));
      box.querySelectorAll('[data-back]').forEach((b) => b.setAttribute('aria-pressed', String(!from && b.dataset.back === st.back)));
      box.querySelectorAll('[data-place]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.place === st.place)));
      box.querySelectorAll('[data-tone]').forEach((b) => { b.setAttribute('aria-pressed', String(b.dataset.tone === st.tone)); b.hidden = !from; });
      if (carousel) {
        $('.pe-dots').innerHTML = st.slides.map((s, i) => `<button type="button" class="pe-dot${i === st.at ? ' on' : ''}" data-at="${i}" role="tab" aria-selected="${i === st.at}" aria-label="Slide ${i + 1}">${i + 1}</button>`).join('');
        $('.pe-slide-name').textContent = `Slide ${st.at + 1} of ${st.slides.length}`;
        box.querySelector('[data-pe="remove"]').hidden = st.slides.length <= 2;
        box.querySelector('[data-pe="add"]').hidden = st.slides.length >= 10;
      }
    }
    function fill() {
      const c = cur();
      $('#pe-headline').value = c.headline || '';
      $('#pe-line').value = c.line || '';
      if (!carousel) $('#pe-price').value = st.words.price;
    }

    box.addEventListener('input', (e) => {
      if (e.target.id === 'pe-headline') cur().headline = e.target.value;
      else if (e.target.id === 'pe-line') cur().line = e.target.value;
      else return;
      paint();
    });
    box.addEventListener('change', (e) => {
      if (e.target.id === 'pe-price') { st.words.price = e.target.value; paint(); }
    });
    box.addEventListener('click', async (e) => {
      const b = e.target.closest('button');
      if (!b || st.busy) return;
      if (b.dataset.size) { st.size = b.dataset.size; paint(); return; }
      if (b.dataset.from) { if (carousel) st.slides[st.at].from = b.dataset.from; else st.from = b.dataset.from; paint(); return; }
      if (b.dataset.back) { st.back = b.dataset.back; if (carousel) st.slides[st.at].from = 'none'; else st.from = ''; paint(); return; }
      if (b.dataset.place) { st.place = b.dataset.place; paint(); return; }
      if (b.dataset.tone) { st.tone = b.dataset.tone; paint(); return; }
      if (b.dataset.at) { st.at = Number(b.dataset.at); fill(); paint(); return; }
      const act = b.dataset.pe;
      if (act === 'add') { st.slides.splice(st.at + 1, 0, { headline: '', line: '', from: '' }); st.at += 1; fill(); paint(); return; }
      if (act === 'remove') { st.slides.splice(st.at, 1); st.at = Math.min(st.at, st.slides.length - 1); fill(); paint(); return; }
      if (act === 'write') await writeSlides(b);
      else if (act === 'all') await downloadAll(b);
      else if (act === 'save') await save(b);
    });

    async function busy(b, label, fn) {
      st.busy = true;
      const was = b.innerHTML;
      b.disabled = true;
      b.textContent = label;
      try { await fn(); } catch (err) { showToast(err.message, 'error'); }
      st.busy = false;
      if (b.isConnected) { b.disabled = false; b.innerHTML = was; }
    }
    function writeSlides(b) {
      return busy(b, 'Writing the slides…', async () => {
        const out = await postDashboard('/media/slides/write', { clientName: opts.client, taskId: opts.taskId, topic: opts.topic || '', count: Number($('#pe-count').value) || 5 });
        st.slides = out.slides.map((s, i) => ({ headline: s.headline, line: s.line, from: (st.slides[i] || {}).from || '' }));
        st.at = 0;
        fill();
        paint();
        showToast(`${st.slides.length} slides written. Change any words you like.`, 'success');
      });
    }
    function downloadAll(b) {
      return busy(b, 'Getting them ready…', async () => {
        const c = document.createElement('canvas');
        if (carousel) {
          for (let i = 0; i < st.slides.length; i += 1) { await drawOne(c, st.size, i); downloadCanvas(c, `slide-${i + 1}-${st.size.replace(':', 'x')}.jpg`); } // eslint-disable-line no-await-in-loop
        } else {
          for (const s of SIZES) { await drawOne(c, s.id, 0); downloadCanvas(c, `picture-${s.id.replace(':', 'x')}.jpg`); } // eslint-disable-line no-await-in-loop
        }
      });
    }
    function showWarnings(list) {
      const ul = $('.pe-warn');
      ul.hidden = !list.length;
      ul.innerHTML = list.map((w) => `<li>! ${esc(w)}</li>`).join('');
    }
    function save(b) {
      if (carousel ? st.slides.some((s) => !s.headline.trim()) : false) {
        const i = st.slides.findIndex((s) => !s.headline.trim());
        st.at = i; fill(); paint();
        fieldError($('#pe-headline'), `Slide ${i + 1} needs a headline.`);
        return Promise.resolve();
      }
      return busy(b, 'Saving…', async () => {
        const c = document.createElement('canvas');
        let out;
        if (carousel) {
          const slides = [];
          for (let i = 0; i < st.slides.length; i += 1) {
            await drawOne(c, st.size, i); // eslint-disable-line no-await-in-loop
            slides.push({ base64: await toBase64(c), from: slideFrom(st.slides[i]), words: { headline: st.slides[i].headline, line: st.slides[i].line } }); // eslint-disable-line no-await-in-loop
          }
          out = await postDashboard('/media/carousel', { clientName: opts.client, taskId: opts.taskId, aspect: st.size, slides });
        } else {
          await drawOne(c, st.size, 0);
          out = await postDashboard('/media/poster', { clientName: opts.client, taskId: opts.taskId, aspect: st.size, from: st.from, words: st.words, base64: await toBase64(c) });
        }
        showWarnings(out.warnings || []);
        if (opts.onDone) await opts.onDone(out.item, out.warnings || []);
      });
    }

    fill();
    paint();
  }

  return { mount, draw, sizeFor, SIZES };
})();
