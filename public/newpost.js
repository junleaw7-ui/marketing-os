/* ---------- New post: a blurred picker instead of a form ----------
 * Step 1: what to make, as picture tiles. Step 2: tap the apps (more than
 * one is fine), then pick from catalogues: shop items with their photos,
 * a deal, dates (with the coming festive and sales days), and what
 * customers should know. Typing is only for "something else", with the mic.
 * The brief is built from the picks with the same POST_STARTS wording as
 * before, so drafts use only what the owner chose, BRAND.md and the
 * profile. One post per kind of draft: Instagram + Facebook share one
 * caption; an email newsletter gets its own.
 */

// What + in New post's What box takes (files.js reads each kind).
const NP_FILE_TYPES = '.jpg,.jpeg,.png,.webp,.gif,.pdf,.docx,.xlsx,.csv,.txt,.md,.mp4,.mov,.webm,.m4v';
(function () {
  const TILE_COLORS = ['var(--tomato-soft)', 'var(--sky)', 'var(--sun-soft)', 'var(--mint)', 'var(--violet-soft)', 'var(--peach)'];
  const START_ICONS = {
    offer: 'tag', news: 'newspaper', video: 'clapperboard', plan: 'calendar-range', answer: 'message-circle-more',
    enquiry: 'mail-open', 'company-news': 'newspaper', report: 'file-text', partners: 'handshake',
  };
  const DEALS = ['10% off', '15% off', '20% off', '30% off', 'Buy 1 free 1', 'Free delivery'];
  const EXTRAS = [
    ['Order by WhatsApp', 'message-circle'], ['Visit our shop', 'store'], ['Link in bio', 'link'],
    ['Delivery available', 'truck'], ['Book an appointment', 'calendar-check'],
  ];
  const NEWS_IDEAS = ['New opening hours', 'Closed for a holiday', 'New in the shop', 'An event', 'A new service'];
  // How a post on each app goes out, shown before anything is written:
  // Facebook, Instagram and email go out from Marketing OS after Approve;
  // the rest the owner posts.
  // YouTube does too once its key is in.
  const sendsItself = (p) => /^(facebook|instagram|e-?mail)/i.test(String(p || '').trim());
  const onMeta = (p) => /^(facebook|instagram)/i.test(String(p || '').trim());

  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const nice = (s) => new Date(`${s}T00:00`).toLocaleDateString('en-MY', { day: 'numeric', month: 'short' });
  function quickDates() {
    const t = new Date();
    const sat = new Date(t); sat.setDate(t.getDate() + ((6 - t.getDay() + 7) % 7));
    const sun = new Date(sat); sun.setDate(sat.getDate() + 1);
    const eom = new Date(t.getFullYear(), t.getMonth() + 1, 0);
    return [
      { id: 'none', label: 'No dates', text: '' },
      { id: 'today', label: 'Today only', text: `today, ${nice(iso(t))}` },
      { id: 'weekend', label: 'This weekend', text: `this weekend, ${nice(iso(sat))} to ${nice(iso(sun))}` },
      { id: 'eom', label: 'Until month end', text: `until ${nice(iso(eom))}` },
    ];
  }

  // One Shop item as a picture tile on New post.
  const itemTile = (it) => `
                <button type="button" class="np-item" data-item="${escapeHtml(it.id)}" aria-pressed="false">
                  <span class="np-item-pic">${it.image ? `<img src="${escapeHtml(shopImg(it.image))}" alt="" loading="lazy">` : licon('package', 26)}</span>
                  <b>${escapeHtml(it.name)}</b>${it.price ? `<small>${escapeHtml(it.price)}</small>` : ''}
                  <i class="np-tick">${licon('check', 12)}</i>
                </button>`;

  // A day picked on the calendar becomes each new post's Post on date (9 am).
  let postOnDay = '';
  async function openNewPost({ start = '', product = null, what = '', postOn = '' } = {}) {
    postOnDay = /^\d{4}-\d{2}-\d{2}$/.test(postOn) ? postOn : '';
    const client = state.activeClient;
    const kind = await loadBusinessType(client);
    const starts = postStartsFor(kind.type);
    const m = openModal({ title: 'What do you want to make?', size: 'xl', label: 'New post', html: '' });
    m.box.classList.add('np-modal');

    const pick = (id) => starts.find((s) => s.id === id);
    const first = product ? (pick('offer') || starts.find((s) => !s.link)) : pick(start);
    if (first && !first.link) stepTwo(first);
    else stepOne();

    function stepOne() {
      m.setTitle('What do you want to make?');
      m.body.innerHTML = `
        <div class="np-tiles">
          ${starts.map((s, i) => `
            <button type="button" class="np-tile" data-start="${escapeHtml(s.id)}" style="--tile:${TILE_COLORS[i % TILE_COLORS.length]};--i:${i}">
              <span class="np-tile-pic">${licon(START_ICONS[s.id] || 'sparkles', 34)}</span>
              <b>${escapeHtml(s.title)}</b>
              ${s.link ? `<span class="np-tile-go">${licon('arrow-up-right', 16)}</span>` : ''}
            </button>`).join('')}
        </div>`;
      m.body.querySelectorAll('[data-start]').forEach((b) => b.addEventListener('click', () => {
        const s = pick(b.dataset.start);
        if (s.link) { m.close(); location.hash = s.link; return; }
        stepTwo(s);
      }));
    }

    async function stepTwo(s) {
      m.setTitle(s.title);
      m.body.innerHTML = `<div class="loading-state">Opening${DOTS}</div>`;
      const [items, lib, fest] = await Promise.all([
        s.fields.some((f) => f.id === 'what') && ['offer', 'video', 'news'].includes(s.id) ? loadShopItems(client).catch(() => []) : [],
        fetchJson(`/library?client=${encodeURIComponent(client)}`).catch(() => ({ contacts: [] })),
        fetchJson('/festive').catch(() => ({ dates: [] })),
      ]);
      const company = (s.for || [])[0] === 'company';
      const st = {
        apps: [s.platforms[0]],
        items: product ? [product.id] : [],
        other: what || '',
        deal: '', dealText: '',
        date: 'none', from: '', until: '',
        extras: [], extraText: '',
        opts: {}, text: {},
      };
      s.fields.filter((f) => f.options).forEach((f) => { st.opts[f.id] = f.options[f.selected ?? 1]; });
      const files = [];
      const dates = quickDates().concat((fest.dates || []).slice(0, 4).map((d) => ({
        id: `f-${d.date}`, label: `${d.name} · ${nice(d.date)}`, text: `for ${d.name} (${nice(d.date)}${d.confirm ? ', date to confirm' : ''})`, festive: true,
      })), [{ id: 'pick', label: 'Pick dates', text: '' }]);
      const contacts = (lib.contacts || []).filter((c) => c.label && c.value).slice(0, 4);
      const has = (id) => s.fields.some((f) => f.id === id);
      const label = (id) => (s.fields.find((f) => f.id === id) || {}).label || '';
      let n = 0;
      const num = () => { n += 1; return `<span class="np-n">${n}</span>`; };

      m.body.innerHTML = `
        <form class="np-form" novalidate>
          <section class="np-sec">
            <h3>${num()} ${company ? 'Where will it go?' : 'Where will you post it?'} <small>Tap one or more</small></h3>
            <div class="np-apps">${s.platforms.map((p) => `
              <button type="button" class="np-app" data-app="${escapeHtml(p)}" aria-pressed="false">
                ${brandIcon(platformId(p), 34)}<span>${escapeHtml(p)}</span><i class="np-tick">${licon('check', 12)}</i>
                <small class="np-how${sendsItself(p) ? ' is-auto' : ''}">${sendsItself(p) ? 'Goes out by itself' : 'You post it'}</small>
              </button>`).join('')}</div>
          </section>

          ${has('what') ? `
          <section class="np-sec">
            <h3>${num()} ${escapeHtml(['offer', 'video'].includes(s.id) ? 'Pick from your shop' : (items.length && s.id === 'news' ? 'What is the news?' : label('what')))}</h3>
            ${s.id === 'news' ? `<div class="chip-row np-ideas">${NEWS_IDEAS.map((x) => `<button type="button" class="chip-btn" data-idea="${escapeHtml(x)}">${escapeHtml(x)}</button>`).join('')}</div>` : ''}
            ${['offer', 'video'].includes(s.id) ? `
              <div class="np-items" id="np-items">${items.map(itemTile).join('')}
                <button type="button" class="np-item np-item-add" data-add-item>${licon('plus', 24)}<b>Add to shop</b></button>
              </div>
              <p class="np-or">or type it</p>` : ''}
            ${CHATBOX.html({ id: 'np', inputId: 'np-other', rows: 2, value: st.other, placeholder: (s.fields.find((f) => f.id === 'what') || {}).placeholder || '', accept: NP_FILE_TYPES })}
          </section>` : ''}

          ${s.id === 'video' ? `
          <section class="np-sec">
            <h3>${num()} Pick a topic <small>Optional</small></h3>
            <div class="vt" id="np-topics"></div>
          </section>` : ''}

          ${has('deal') ? `
          <section class="np-sec">
            <h3>${num()} Price or deal <small>Only what you pick goes in the post</small></h3>
            <div class="chip-row" id="np-deals">
              <button type="button" class="chip-btn on" data-deal="">No price</button>
              <button type="button" class="chip-btn" data-deal="price" id="np-showprice" hidden>Show the price</button>
              ${DEALS.map((d) => `<button type="button" class="chip-btn" data-deal="${escapeHtml(d)}">${escapeHtml(d)}</button>`).join('')}
              <button type="button" class="chip-btn" data-deal="other">Other…</button>
            </div>
            <input type="text" id="np-deal-text" class="np-input" placeholder="e.g. RM 89, or 10% off pre-orders" hidden autocomplete="off">
          </section>` : ''}

          ${has('when') ? `
          <section class="np-sec">
            <h3>${num()} Dates</h3>
            <div class="chip-row" id="np-dates">${dates.map((d) => `<button type="button" class="chip-btn${d.id === 'none' ? ' on' : ''}${d.festive ? ' np-fest' : ''}" data-date="${escapeHtml(d.id)}">${d.festive ? licon('party-popper', 14) : ''}${escapeHtml(d.label)}</button>`).join('')}</div>
            <div class="np-range" id="np-range" hidden>
              <label>From<input type="date" id="np-from"></label>
              <label>Until<input type="date" id="np-until"></label>
            </div>
          </section>` : ''}

          ${s.fields.filter((f) => f.options).map((f) => `
          <section class="np-sec">
            <h3>${num()} ${escapeHtml(f.label)}</h3>
            <div class="chip-row" data-opt="${escapeHtml(f.id)}">${f.options.map((o) => `<button type="button" class="chip-btn${st.opts[f.id] === o ? ' on' : ''}" data-val="${escapeHtml(o)}">${escapeHtml(o)}</button>`).join('')}</div>
          </section>`).join('')}

          ${s.fields.filter((f) => !f.options && !['what', 'deal', 'when', 'extra'].includes(f.id)).map((f) => `
          <section class="np-sec">
            <h3>${num()} ${escapeHtml(f.label)}${f.required ? ' <span class="onboard-required">*</span>' : ''}</h3>
            ${f.multiline ? `<textarea class="np-input" data-text="${escapeHtml(f.id)}" rows="2" placeholder="${escapeHtml(f.placeholder || '')}"></textarea>` : `<input type="text" class="np-input" data-text="${escapeHtml(f.id)}" placeholder="${escapeHtml(f.placeholder || '')}" autocomplete="off">`}
          </section>`).join('')}

          ${has('extra') ? `
          <section class="np-sec">
            <h3>${num()} ${escapeHtml(company ? 'Anything else readers should know?' : s.id === 'video' ? 'Anything to say or show?' : 'What should customers know?')} <small>Optional</small></h3>
            ${s.id === 'video' || company ? '' : `<div class="chip-row" id="np-extras">
              ${EXTRAS.map(([x, ic]) => `<button type="button" class="chip-btn" data-extra="${escapeHtml(x)}">${licon(ic, 14)}${escapeHtml(x)}</button>`).join('')}
              ${contacts.map((c) => `<button type="button" class="chip-btn" data-extra="${escapeHtml(`${c.label}: ${c.value}`)}">${licon('phone', 14)}${escapeHtml(c.label)}</button>`).join('')}
            </div>`}
            <textarea class="np-input" id="np-extra" rows="2" placeholder="${escapeHtml((s.fields.find((f) => f.id === 'extra') || {}).placeholder || 'Anything else')}"></textarea>
          </section>` : ''}

          <div class="modal-actions np-foot">
            <button type="button" class="ghost-btn" id="np-back">${licon('chevron-left', 16)} Back</button>
            <div class="ma-right"><span class="np-sum" id="np-sum"></span><button type="button" class="secondary-btn" id="np-later">${licon('bookmark', 16)} Save for later</button><button type="submit" class="run-btn" id="np-go">${licon('wand-sparkles', 16)} Write my draft</button></div>
          </div>
        </form>`;

      const $ = (q) => m.body.querySelector(q);
      const $$ = (q) => m.body.querySelectorAll(q);
      const chosenItems = () => items.filter((it) => st.items.includes(it.id));
      const paint = () => {
        $$('.np-app').forEach((b) => { const on = st.apps.includes(b.dataset.app); b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
        $$('.np-item[data-item]').forEach((b) => { const on = st.items.includes(b.dataset.item); b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
        const priced = chosenItems().some((it) => it.price);
        const sp = $('#np-showprice');
        if (sp) { sp.hidden = !priced; if (!priced && st.deal === 'price') st.deal = ''; }
        $$('[data-deal]').forEach((b) => b.classList.toggle('on', b.dataset.deal === st.deal));
        if ($('#np-deal-text')) $('#np-deal-text').hidden = st.deal !== 'other';
        $$('[data-date]').forEach((b) => b.classList.toggle('on', b.dataset.date === st.date));
        if ($('#np-range')) $('#np-range').hidden = st.date !== 'pick';
        $$('[data-extra]').forEach((b) => b.classList.toggle('on', st.extras.includes(b.dataset.extra)));
        $$('[data-opt]').forEach((row) => row.querySelectorAll('[data-val]').forEach((b) => b.classList.toggle('on', st.opts[row.dataset.opt] === b.dataset.val)));
        const groups = appGroups();
        $('#np-sum').textContent = st.apps.length ? (groups.length > 1 ? `${groups.length} drafts: ${groups.map((g) => g.apps.join(' + ')).join(' · ')}` : '') : 'Pick an app';
        $('#np-go').disabled = !st.apps.length;
      };
      // Add to shop opens the Shop's own Add an item window over this one;
      // the saved item joins the tiles here, already picked.
      const addShopItem = (tile) => {
        const before = new Set(items.map((it) => it.id));
        const cats = (SHOP_CACHE[client] && SHOP_CACHE[client].categories) || [];
        openShopItem(null, cats, async () => {
          delete SHOP_CACHE[client];
          const fresh = await loadShopItems(client).catch(() => []);
          fresh.filter((it) => !before.has(it.id)).forEach((it) => {
            items.push(it);
            st.items.push(it.id);
            tile.insertAdjacentHTML('beforebegin', itemTile(it));
          });
          paint();
        });
      };
      const toggle = (arr, v) => { const i = arr.indexOf(v); if (i >= 0) arr.splice(i, 1); else arr.push(v); };
      m.body.addEventListener('click', (e) => {
        const b = e.target.closest('button');
        if (!b) return;
        if (b.hasAttribute('data-add-item')) { addShopItem(b); return; }
        if (b.dataset.app) toggle(st.apps, b.dataset.app);
        else if (b.dataset.item) {
          toggle(st.items, b.dataset.item);
          // A picked item answers "Pick an item or type what it is".
          const o = $('#np-other');
          if (o && o.getAttribute('aria-invalid')) o.dispatchEvent(new Event('input'));
        }
        else if (b.dataset.deal !== undefined) { st.deal = b.dataset.deal; if (st.deal === 'other') setTimeout(() => $('#np-deal-text').focus(), 0); }
        else if (b.dataset.date) st.date = b.dataset.date;
        else if (b.dataset.extra) toggle(st.extras, b.dataset.extra);
        else if (b.dataset.val) st.opts[b.closest('[data-opt]').dataset.opt] = b.dataset.val;
        else if (b.dataset.idea) { const o = $('#np-other'); o.value = `${b.dataset.idea}: `; o.focus(); }
        else return;
        paint();
      });
      $('#np-back').addEventListener('click', () => { product = null; stepOne(); });
      const topics = s.id === 'video' ? mountTopics($('#np-topics'), client, () => values(), () => m.close()) : null;

      // Files go up straight away and go with the draft (files.js). They are
      // added with + in the What box (chat-box.js), or pasted or dragged in.
      const npBox = m.body.querySelector('.cbx[data-cbx="np"]');
      if (npBox) CHATBOX.wire(npBox, {
        onFiles: async (picked) => {
          const chips = [];
          for (const file of picked) {
            if (files.length >= PANEL_FILE_LIMIT) { showToast(`Up to ${PANEL_FILE_LIMIT} files per post.`, 'error'); break; }
            // eslint-disable-next-line no-await-in-loop
            const out = await postDashboard('/files/upload', { clientName: client, name: file.name, data: await readFileBase64(file) });
            files.push(out.file);
            chips.push({ id: out.file.id, name: file.name, thumb: /^image\//.test(file.type) ? URL.createObjectURL(file) : '' });
          }
          return chips;
        },
        onInput: ({ files: kept }) => {
          const ids = new Set(kept.map((c) => c.id));
          for (let i = files.length - 1; i >= 0; i -= 1) {
            if (files[i] && files[i].id && !ids.has(files[i].id)) {
              const [f] = files.splice(i, 1);
              postDashboard(`/files/${encodeURIComponent(f.id)}/delete`, { clientName: client }).catch(() => {});
            }
          }
        },
      });

      // Facebook and Instagram go out together, so they share one post. Every
      // other app gets its own (23 Dec 2026): on a shared post, TikTok counted
      // as posted the moment Instagram was out.
      function appGroups() {
        const by = new Map();
        st.apps.forEach((p) => {
          const skill = s.skill({ platform: p });
          const key = onMeta(p) ? `meta ${skill}` : p;
          if (!by.has(key)) by.set(key, { skill, apps: [] });
          by.get(key).apps.push(p);
        });
        return [...by.values()];
      }

      function values() {
        const v = {};
        const picked = chosenItems();
        const typed = $('#np-other') ? $('#np-other').value.trim() : '';
        v.what = [picked.map((it) => it.name).join(' and '), typed].filter(Boolean).join('; ');
        if (picked.length) {
          const fors = picked.filter((it) => it.for).map((it) => `${it.name}: ${it.for}`);
          if (fors.length) v.extraFacts = `About it: ${fors.join('; ')}.`;
        }
        if (st.deal === 'price') v.deal = picked.filter((it) => it.price).map((it) => `${it.name} ${it.price}`).join(', ');
        else if (st.deal === 'other') v.deal = $('#np-deal-text').value.trim();
        else v.deal = st.deal;
        if (st.date === 'pick') {
          const f = $('#np-from').value; const u = $('#np-until').value;
          v.when = [f && `from ${nice(f)}`, u && `until ${nice(u)}`].filter(Boolean).join(' ');
        } else v.when = (dates.find((d) => d.id === st.date) || {}).text || '';
        const extraTyped = $('#np-extra') ? $('#np-extra').value.trim() : '';
        v.extra = [st.extras.join('. '), extraTyped].filter(Boolean).join('. ');
        if (v.extra && !/[.!?]$/.test(v.extra)) v.extra += '.';
        Object.assign(v, st.opts);
        $$('[data-text]').forEach((el) => { v[el.dataset.text] = el.value.trim(); });
        return v;
      }

      // Save for later: the post is kept on Posts with its brief, nothing is
      // written yet. Needs you brings it up again after two days.
      let later = false;
      $('#np-later').addEventListener('click', () => { later = true; $('.np-form').requestSubmit(); later = false; });
      $('.np-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const saveOnly = later;
        const v = values();
        if (!v.what) {
          const el = $('#np-other') || $('[data-text]');
          if (el) fieldError(el, items.length ? 'Pick an item or type what it is.' : 'Fill this in first.');
          return;
        }
        const missing = s.fields.find((f) => f.required && f.id !== 'what' && !v[f.id]);
        if (missing) { fieldError($(`[data-text="${missing.id}"]`), 'Fill this in first.'); return; }
        if (files.some((f) => f.uploading)) { showToast('Wait a moment: a file is still being added.', 'error'); return; }
        const go = $('#np-go'); const laterBtn = $('#np-later');
        go.disabled = true; laterBtn.disabled = true;
        try {
          let firstTask = null;
          for (const g of appGroups()) {
            const platform = g.apps.join(', ');
            const pv = { ...v, platform: g.apps.length > 1 ? g.apps.join(' and ') : g.apps[0] };
            const picked = topics && topics.picked();
            const brief = [...s.brief(pv), v.extraFacts, picked && picked.brief].filter(Boolean).join(' ');
            const topic = picked ? `${v.what}: ${picked.title}` : v.what;
            // eslint-disable-next-line no-await-in-loop
            const out = await planFetch('/plan/tasks', 'POST', { clientName: client, skill: g.skill, video: Boolean(s.video), topic: topic.slice(0, 200), platform, campaign: '', brief });
            const tasks = (out.plan && out.plan.tasks) || [];
            const made = tasks.find((t) => t.id === out.newId);
            if (!firstTask) firstTask = made;
            // eslint-disable-next-line no-await-in-loop
            if (postOnDay && made) await planFetch(`/plan/tasks/${encodeURIComponent(made.id)}`, 'PATCH', { clientName: client, postAt: new Date(`${postOnDay}T09:00`).toISOString() });
          }
          if (!firstTask) throw new Error('Could not start this post.');
          if (saveOnly) {
            m.close();
            showToast('Saved. It waits on Posts until you write it.', 'success');
            location.hash = `#/posts?open=${encodeURIComponent(firstTask.id)}`;
            return;
          }
          state.pendingWrite = { client, taskId: firstTask.id, files: files.filter((f) => f.id).map((f) => f.id) };
          m.close();
          location.hash = `#/posts?write=${encodeURIComponent(firstTask.id)}`;
        } catch (err) {
          showToast(err.message || 'Could not start this post.', 'error');
          go.disabled = false; laterBtn.disabled = false;
        }
      });
      paint();
      loadScheduleStatus().then((sched) => {
        // What is really connected for this business (24 Dec 2026): Email said
        // Goes out by itself with Gmail switched off.
        if (!sched || sched.failed) return;
        $$('.np-app').forEach((b) => {
          const how = b.querySelector('.np-how');
          const auto = goesOut({ platform: b.dataset.app }, sched).system;
          const text = auto ? 'Goes out by itself' : /^e-?mail/i.test(b.dataset.app) ? 'You send it' : 'You post it';
          if (how.textContent !== text) how.textContent = text;
          how.classList.toggle('is-auto', auto);
        });
      }).catch(() => {});
    }
  }

  /* ---------- Pick a topic (Make a short video) ----------
   * Three topics for the product, from the brand, a competitor and a trend
   * (video-ideas.js on the server, from what is already saved), each with
   * three opening lines of different kinds. Picking is optional: the topic
   * and the hook go into the brief, the script follows them and the video's
   * first line is that hook. Cards follow the Component Library's Spotlight
   * Card (a glow that follows the pointer, the border lights up), light
   * theme, with a staggered entrance.
   */
  const ANGLE = {
    brand: ['From your brand', 'badge-check'], competitor: ['From a competitor', 'store'], trend: ['From a trend', 'trending-up'],
  };
  const HOOK = { question: 'Question', relatable: 'Everyday moment', callout: 'Calls out who it is for', curiosity: 'Makes them curious', howto: 'How-to', list: 'Quick tips' };
  const hostOf = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return ''; } };
  const ago = (d) => (d === 0 ? 'today' : d === 1 ? 'yesterday' : `${d} days ago`);

  function mountTopics(box, client, values, closeModal) {
    const key = `${client}|video-ideas`;
    let data = null; let list = []; let pick = null; // { t, h }
    let first = true;

    const staleHtml = () => {
      if (!data) return '';
      const rows = [['trends', 'trend finds', 'Find trends'], ['competitors', 'competitor checks', 'Check competitors']].map(([k, what, go]) => {
        const d = data[k];
        if (!d.stale) return '';
        return `<li>${licon('clock', 14)} ${d.count ? `Your ${what} are from ${ago(d.days)}.` : `No ${what} yet.`} <a href="#/insights?tab=${k}" data-leave>${go} first</a></li>`;
      }).join('');
      return rows ? `<ul class="vt-stale">${rows}</ul>` : '';
    };
    const cardsHtml = () => list.map((t, i) => {
      const [label, ic] = ANGLE[t.angle] || ANGLE.brand;
      const on = pick && pick.t === i;
      return `
        <div class="vt-card${on ? ' is-on' : ''}${first ? ' is-new' : ''}" data-topic="${i}" style="--i:${i}">
          <span class="vt-glow" aria-hidden="true"></span>
          <span class="vt-angle vt-${escapeHtml(t.angle)}">${licon(ic, 14)} ${escapeHtml(label)}</span>
          <b class="vt-title">${escapeHtml(t.title)}</b>
          <small class="vt-why">${escapeHtml(t.why)}</small>
          ${t.source ? `<a class="vt-src" href="${escapeHtml(t.source)}" target="_blank" rel="noopener noreferrer">${licon('external-link', 12)} ${escapeHtml(hostOf(t.source))}</a>` : ''}
          <div class="vt-hooks" role="radiogroup" aria-label="Opening line for ${escapeHtml(t.title)}">
            ${t.hooks.map((h, j) => `
              <button type="button" class="vt-hook${on && pick.h === j ? ' is-on' : ''}" role="radio" aria-checked="${on && pick.h === j}" data-hook="${i}.${j}">
                <span>${escapeHtml(HOOK[h.kind] || h.kind)}</span>${escapeHtml(h.line)}
              </button>`).join('')}
          </div>
        </div>`;
    }).join('');

    function paint() {
      const busy = Boolean(RUNS.running(key));
      box.innerHTML = `
        ${list.length ? `<div class="vt-grid">${cardsHtml()}</div>` : ''}
        ${staleHtml()}
        <div class="vt-foot">
          <button type="button" class="secondary-btn" id="vt-go"${busy ? ' disabled' : ''}>${busy ? `${licon('loader', 16)} Reading your brand, trends and competitors${DOTS}` : `${licon('sparkles', 16)} ${list.length ? 'Suggest other topics' : 'Suggest topics'}`}</button>
          ${pick ? '<button type="button" class="ghost-btn" id="vt-clear">No topic</button>' : ''}
        </div>`;
      first = false;
    }

    box.addEventListener('pointermove', (e) => {
      const c = e.target.closest('.vt-card');
      if (!c) return;
      const r = c.getBoundingClientRect();
      c.style.setProperty('--mx', `${e.clientX - r.left}px`);
      c.style.setProperty('--my', `${e.clientY - r.top}px`);
    });
    box.addEventListener('click', (e) => {
      if (e.target.closest('[data-leave]')) { closeModal(); return; }
      if (e.target.closest('#vt-clear')) { pick = null; paint(); return; }
      if (e.target.closest('#vt-go')) { suggest(); return; }
      const hb = e.target.closest('[data-hook]');
      if (hb) { const [t, h] = hb.dataset.hook.split('.').map(Number); pick = { t, h }; paint(); return; }
      const card = e.target.closest('[data-topic]');
      if (card && !e.target.closest('a')) { pick = { t: Number(card.dataset.topic), h: 0 }; paint(); }
    });

    function suggest() {
      const v = values();
      if (!v.what) { const el = document.getElementById('np-other'); if (el) fieldError(el, 'Pick an item or type what it is first.'); return; }
      RUNS.start({ client, key, label: 'Suggesting video topics', detail: v.what.slice(0, 60), href: '#/?start=video', url: '/video-ideas', body: { clientName: client, product: v.what, about: v.extraFacts || '' } });
    }
    RUNS.bind(key, box, {
      busy: () => paint(),
      idle: () => paint(),
      done: (out) => { list = out.topics || []; data = out.data || data; pick = null; first = true; paint(); },
      fail: (err) => { paint(); showToast(err.message, 'error'); },
    });
    fetchJson(`/video-ideas/data?client=${encodeURIComponent(client)}`).then((r) => { data = r.data; if (document.body.contains(box)) paint(); }).catch(() => {});
    paint();

    return {
      picked() {
        if (!pick) return null;
        const t = list[pick.t]; const h = t && t.hooks[pick.h];
        return t && h ? { title: t.title, brief: h.brief } : null;
      },
    };
  }

  window.openNewPost = openNewPost;
  window.NEWPOST_ICONS = START_ICONS;
})();
