/* ---------- Shop: the business's products as a catalogue ----------
 * Layout follows the Component Library's Data Catalogue: one toolbar with
 * Catalogue / Table tabs (the underline slides), search, category chips and
 * sort, then picture cards that lift on hover with a glow that follows the
 * pointer. Items are the Business library's products, so drafts and the
 * price check use them as typed. Filling it: drop photos, screenshots or a
 * PDF and tick what the assistant read; or drop an Excel/CSV price list,
 * whose cells are copied as typed.
 */

const SHOP_COLORS = { shopee: '#EE4D2D', lazada: '#0F146D', website: '#161514', other: '#9a948a' };
const SHOP_CACHE = {};

async function loadShopItems(client = state.activeClient) {
  const hit = SHOP_CACHE[client];
  if (hit && Date.now() - hit.at < 30000) return hit.items;
  const data = await fetchJson(`/shop?client=${encodeURIComponent(client)}`);
  SHOP_CACHE[client] = { at: Date.now(), items: data.items, categories: data.categories, checkedAt: data.checkedAt || null };
  return data.items;
}
const shopImg = (id) => (id ? `/media/file/${encodeURIComponent(id)}?${mediaQ()}` : '');

function shopCardHtml(it, i) {
  const sold = it.sold && it.sold.units ? `<span class="cat-chip ok">${fmtCount(it.sold.units)} sold</span>` : '';
  const ribbon = !it.price ? '<span class="cat-ribbon" title="No price yet">No price</span>' : '';
  return `
    <article class="cat-card" style="--i:${Math.min(i, 12)}" data-id="${escapeHtml(it.id)}" tabindex="0" aria-label="${escapeHtml(it.name)}">
      <div class="cat-pic">
        ${it.image ? `<img src="${escapeHtml(shopImg(it.image))}" alt="" loading="lazy">` : `<span class="cat-nopic">${licon('image-plus', 30)}<small>Add a photo</small></span>`}
        ${ribbon}
      </div>
      <div class="cat-body">
        <div class="cat-name">${escapeHtml(it.name)}</div>
        ${it.for ? `<div class="cat-sub">${escapeHtml(it.for)}</div>` : ''}
        <div class="cat-foot">
          <span class="cat-price">${escapeHtml(String(it.price || '–').replace(/RM\s+/g, 'RM\u00a0'))}</span>
          <span class="cat-chips">${it.category ? `<span class="cat-chip">${escapeHtml(it.category)}</span>` : ''}${sold}</span>
        </div>
      </div>
      <button type="button" class="cat-action" data-post="${escapeHtml(it.id)}">${licon('megaphone', 15)}<span>Post about it</span></button>
    </article>`;
}

async function renderShop(view) {
  const client = state.activeClient;
  view.innerHTML = '<div class="empty-state">Loading your shop...</div>';
  delete SHOP_CACHE[client];
  let items = await loadShopItems(client);
  const cats = () => [...new Set(items.map((i) => i.category).filter(Boolean))].sort();
  const st = { q: '', cat: '', sort: 'name', view: localStorage.getItem('shopView') || 'catalogue' };
  const withPhoto = items.filter((i) => i.image).length;
  const soldUnits = items.reduce((s, i) => s + ((i.sold && i.sold.units) || 0), 0);
  // When the prices and facts were last changed or looked over; Needs you
  // reminds after 90 days (needs.js).
  const checkedAt = (SHOP_CACHE[client] || {}).checkedAt;
  const checkedOld = !checkedAt || Date.now() - Date.parse(checkedAt) >= 90 * 864e5;
  view.innerHTML = `
    <div class="page-head">
      <div>
        <h1 class="page-title">Shop</h1>
      </div>
      <button type="button" class="run-btn" id="shop-new">${licon('plus', 18)}<span>Add item</span></button>
    </div>
    <div class="stat-strip">
      <div><span class="eyebrow">Items</span><b>${items.length}</b></div>
      <div><span class="eyebrow">Categories</span><b>${cats().length}</b></div>
      <div><span class="eyebrow">With a photo</span><b>${withPhoto}</b></div>
      <div><span class="eyebrow">Units sold</span><b>${soldUnits ? fmtCount(soldUnits) : '–'}</b>${soldUnits ? '' : '<a href="#/sales" class="stat-link">Add sales</a>'}</div>
      ${items.length ? `<div class="shop-checked${checkedOld ? ' is-old' : ''}"><span class="eyebrow">Prices checked</span><b>${checkedAt ? escapeHtml(new Date(checkedAt).toLocaleDateString('en-MY', { day: 'numeric', month: 'short', year: 'numeric' })) : 'Not yet'}</b><button type="button" class="stat-link link-btn" id="shop-checked">All still right</button></div>` : ''}
    </div>
    <label class="drop-zone" id="shop-drop">
      <input type="file" id="shop-files" multiple hidden accept=".jpg,.jpeg,.png,.webp,.pdf,.docx,.xlsx,.csv">
      <span class="dz-icons">${licon('camera', 22)}${licon('scan-line', 22)}${licon('file-spreadsheet', 22)}</span>
      <span class="dz-main"><b>Drop photos, screenshots, a PDF or a price list</b></span>
      <span class="secondary-btn">${licon('upload', 16)} Choose files</span>
    </label>
    <div id="shop-read"></div>
    <div id="shop-fix" hidden></div>
    <div class="cat-toolbar">
      <nav class="view-tabs" aria-label="Views">
        <button type="button" data-view="catalogue">${licon('layout-grid', 16)}<span>Catalogue</span></button>
        <button type="button" data-view="table">${licon('table', 16)}<span>Table</span></button>
        <span class="view-line" aria-hidden="true"></span>
      </nav>
      <div class="cat-search">${licon('search', 16)}<input type="search" id="shop-q" placeholder="Search items" aria-label="Search items"></div>
      <select id="shop-sort" aria-label="Sort">
        <option value="name">Name A–Z</option><option value="price">Price, low to high</option><option value="sold">Best selling</option>
      </select>
    </div>
    <div class="cat-filter" id="shop-cats"></div>
    <div id="shop-grid"></div>`;

  const grid = view.querySelector('#shop-grid');
  const priceNum = (p) => { const m = String(p || '').replace(/,/g, '').match(/\d+(\.\d+)?/); return m ? Number(m[0]) : Infinity; };
  const draw = () => {
    view.querySelector('#shop-cats').innerHTML = cats().length ? [['', 'All'], ...cats().map((c) => [c, c])].map(([v, l]) => `<button type="button" class="chip-btn${st.cat === v ? ' on' : ''}" data-cat="${escapeHtml(v)}">${escapeHtml(l)}</button>`).join('') : '';
    view.querySelectorAll('.view-tabs [data-view]').forEach((b) => b.classList.toggle('on', b.dataset.view === st.view));
    const on = view.querySelector('.view-tabs .on');
    const line = view.querySelector('.view-line');
    if (on) { line.style.width = `${on.offsetWidth}px`; line.style.transform = `translateX(${on.offsetLeft}px)`; }
    const q = st.q.toLowerCase();
    let list = items.filter((i) => (!st.cat || i.category === st.cat) && (!q || `${i.name} ${i.for} ${i.category}`.toLowerCase().includes(q)));
    if (st.sort === 'price') list.sort((a, b) => priceNum(a.price) - priceNum(b.price));
    else if (st.sort === 'sold') list.sort((a, b) => ((b.sold && b.sold.units) || 0) - ((a.sold && a.sold.units) || 0));
    else list.sort((a, b) => a.name.localeCompare(b.name));
    if (!items.length) {
      grid.innerHTML = `<div class="empty-big">${licon('store', 40)}<h3>Your shop is empty</h3><p>Drop a photo of your menu or price list above, or add your first item.</p></div>`;
      return;
    }
    if (!list.length) { grid.innerHTML = '<div class="empty-state">Nothing matches.</div>'; return; }
    grid.innerHTML = st.view === 'table' ? `
      <div class="cat-table-wrap"><table class="cat-table">
        <thead><tr><th></th><th>Item</th><th>Category</th><th>Price</th><th>For</th><th>Sold</th></tr></thead>
        <tbody>${list.map((it) => `<tr data-id="${escapeHtml(it.id)}" tabindex="0"><td>${it.image ? `<img src="${escapeHtml(shopImg(it.image))}" alt="" class="ct-thumb">` : `<span class="ct-thumb ct-empty">${licon('image', 14)}</span>`}</td><td><b>${escapeHtml(it.name)}</b></td><td>${it.category ? `<span class="cat-chip">${escapeHtml(it.category)}</span>` : ''}</td><td class="mono">${escapeHtml(it.price || '–')}</td><td>${escapeHtml(it.for || '')}</td><td class="mono">${it.sold ? fmtCount(it.sold.units) : '–'}</td></tr>`).join('')}</tbody>
      </table></div>` : `<div class="cat-grid">${list.map(shopCardHtml).join('')}</div>`;
  };
  const reload = async () => { delete SHOP_CACHE[client]; items = await loadShopItems(client); draw(); };
  mountIssues(document.getElementById('shop-fix'), { client, source: 'products', onFixed: reload });
  draw();

  view.querySelector('#shop-q').addEventListener('input', (e) => { st.q = e.target.value; draw(); });
  view.querySelector('#shop-sort').addEventListener('change', (e) => { st.sort = e.target.value; draw(); });
  view.querySelector('#shop-cats').addEventListener('click', (e) => { const b = e.target.closest('[data-cat]'); if (b) { st.cat = b.dataset.cat; draw(); } });
  view.querySelector('.view-tabs').addEventListener('click', (e) => {
    const b = e.target.closest('[data-view]');
    if (!b) return;
    st.view = b.dataset.view;
    try { localStorage.setItem('shopView', st.view); } catch (err) { /* blocked */ }
    draw();
  });
  view.querySelector('#shop-new').addEventListener('click', () => openShopItem(null, cats(), reload));
  const checkedBtn = view.querySelector('#shop-checked');
  if (checkedBtn) checkedBtn.addEventListener('click', async () => {
    checkedBtn.disabled = true;
    try {
      const out = await postDashboard('/library/checked', { clientName: client });
      const box = checkedBtn.closest('.shop-checked');
      box.classList.remove('is-old');
      box.querySelector('b').textContent = new Date(out.checkedAt).toLocaleDateString('en-MY', { day: 'numeric', month: 'short', year: 'numeric' });
      if (SHOP_CACHE[client]) SHOP_CACHE[client].checkedAt = out.checkedAt;
      showToast('Marked as checked today.', 'success');
    } catch (err) { showToast(err.message, 'error'); } finally { checkedBtn.disabled = false; }
  });
  grid.addEventListener('pointermove', (e) => {
    const card = e.target.closest('.cat-card');
    if (!card) return;
    const r = card.getBoundingClientRect();
    card.style.setProperty('--mx', `${e.clientX - r.left}px`);
    card.style.setProperty('--my', `${e.clientY - r.top}px`);
  });
  const openId = (id) => { const it = items.find((x) => x.id === id); if (it) openShopItem(it, cats(), reload); };
  grid.addEventListener('click', (e) => {
    const post = e.target.closest('[data-post]');
    if (post) { const it = items.find((x) => x.id === post.dataset.post); if (it && window.openNewPost) window.openNewPost({ product: it }); return; }
    const row = e.target.closest('[data-id]');
    if (row) openId(row.dataset.id);
  });
  grid.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.dataset.id) openId(e.target.dataset.id); });

  // Drop or choose files: spreadsheets go to the column import, the rest
  // are read by the assistant.
  const drop = view.querySelector('#shop-drop');
  const input = view.querySelector('#shop-files');
  ['dragenter', 'dragover'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add('is-over'); }));
  ['dragleave', 'drop'].forEach((ev) => drop.addEventListener(ev, () => drop.classList.remove('is-over')));
  drop.addEventListener('drop', (e) => { e.preventDefault(); shopTakeFiles(e.dataTransfer.files, view, client, reload); });
  input.addEventListener('change', () => { shopTakeFiles(input.files, view, client, reload); input.value = ''; });
  bindShopRead(view, client, reload);

  const params = new URLSearchParams(location.hash.split('?')[1] || '');
  if (params.get('open')) { history.replaceState(null, '', '#/shop'); openId(params.get('open')); }
}

async function shopTakeFiles(fileList, view, client, reload) {
  const files = Array.from(fileList || []);
  if (!files.length) return;
  if (RUNS.running(shopReadKey(client))) { showToast('Still reading. Wait a moment.', 'error'); return; }
  const box = view.querySelector('#shop-read');
  const sheet = files.find((f) => /\.(xlsx|csv)$/i.test(f.name));
  if (sheet) {
    box.innerHTML = '<div class="panel-card" id="shop-sheet"></div>';
    const panel = box.querySelector('#shop-sheet');
    priceListImport(panel, client, () => true, reload);
    // Feed the dropped file into the import's own file field.
    const fi = panel.querySelector('#lib-sheet-file');
    const dt = new DataTransfer();
    dt.items.add(sheet);
    fi.files = dt.files;
    fi.dispatchEvent(new Event('change'));
    return;
  }
  box.innerHTML = `<div class="panel-card"><div class="loading-state">Adding ${files.length} file${files.length === 1 ? '' : 's'}${DOTS}</div></div>`;
  const ids = [];
  for (const f of files.slice(0, 8)) {
    try {
      // eslint-disable-next-line no-await-in-loop
      const out = await postDashboard('/files/upload', { clientName: client, name: f.name, data: await readFileBase64(f) });
      ids.push(out.file.id);
    } catch (err) { showToast(`${f.name}: ${err.message}`, 'error'); }
  }
  if (!ids.length) { box.innerHTML = ''; return; }
  RUNS.start({
    key: shopReadKey(client), label: 'Reading the items in your files', href: '#/shop', client, keep: true,
    url: '/shop/read', body: { clientName: client, files: ids },
  });
}

// Reading a menu or price list photo: still going, or read while the owner
// was on another page. Stays until the items are added or it is closed.
const shopReadKey = (client) => `${client}|shop-read`;
function bindShopRead(view, client, reload) {
  const box = view.querySelector('#shop-read');
  RUNS.bind(shopReadKey(client), box, {
    busy: () => { box.innerHTML = `<div class="panel-card"><div class="loading-state"><span>Reading the items in your files</span>${DOTS} <span>This can take a few minutes. You can open other pages; it keeps going.</span></div></div>`; },
    done: (r) => drawShopRead(box, r, client, reload),
    fail: (err) => { box.innerHTML = `<div class="panel-card"><p class="inbox-note">${escapeHtml(err.message)}</p></div>`; },
  });
}
function drawShopRead(box, r, client, reload) {
  if (!r.items.length) { RUNS.clear(shopReadKey(client)); box.innerHTML = '<div class="panel-card"><p class="inbox-note">No items could be read. Try a sharper photo, or a screenshot where the names and prices are readable.</p></div>'; return; }
  box.innerHTML = `
    <div class="panel-card">
      <div class="pc-head"><h3>${r.items.length} item${r.items.length === 1 ? '' : 's'} read</h3><button type="button" class="icon-btn" id="shop-read-x" aria-label="Close">${licon('x', 18)}</button></div>
      <p class="onboard-hint">Check each name and price against your file. Untick anything wrong.${r.dropped ? ` ${r.dropped} more were left out because the price was not in the words read.` : ''}</p>
      <ul class="read-list">${r.items.map((it, i) => `
        <li><label class="read-tick"><input type="checkbox" checked data-i="${i}"></label>
          <input type="text" class="ri-name" data-i="${i}" value="${escapeHtml(it.name)}" aria-label="Name">
          <input type="text" class="ri-price" data-i="${i}" value="${escapeHtml(it.price)}" aria-label="Price" placeholder="Price">
          <input type="text" class="ri-cat" data-i="${i}" value="${escapeHtml(it.category)}" aria-label="Category" placeholder="Category">
          <small class="ri-quote">Read: “${escapeHtml(it.quote)}”${it.inShop ? ' · <b>already in your shop</b>' : ''}</small>
        </li>`).join('')}</ul>
      <button type="button" class="run-btn" id="shop-read-save">${licon('check', 16)} Add the ticked items</button>
    </div>`;
  box.querySelector('#shop-read-x').addEventListener('click', () => { RUNS.clear(shopReadKey(client)); box.innerHTML = ''; });
  box.querySelector('#shop-read-save').addEventListener('click', async () => {
    const pick = [];
    box.querySelectorAll('.read-tick input:checked').forEach((cb) => {
      const i = cb.dataset.i;
      const v = (c) => box.querySelector(`.${c}[data-i="${i}"]`).value.trim();
      pick.push({ name: v('ri-name'), price: v('ri-price'), category: v('ri-cat'), for: r.items[i].for });
    });
    try {
      const s = await postDashboard('/shop/items/save', { clientName: client, items: pick });
      showToast(`Added ${s.added}${s.updated ? `, updated ${s.updated}` : ''}. Add photos so posts can show them.`, 'success');
      RUNS.clear(shopReadKey(client));
      box.innerHTML = '';
      reload();
    } catch (err) { showToast(err.message, 'error'); }
  });
}

// Add or change one item, with its photo.
function openShopItem(item, categories, onSaved) {
  const it = item || { name: '', price: '', category: '', for: '', link: '', image: '' };
  let image = it.image || '';
  const m = openModal({
    title: item ? item.name : 'Add an item',
    size: 'lg',
    html: `
      <div class="item-edit">
        <label class="item-photo" id="ie-photo">
          <input type="file" accept=".jpg,.jpeg,.png,.webp" hidden id="ie-file">
          <span class="ie-pic">${image ? `<img src="${escapeHtml(shopImg(image))}" alt="">` : `${licon('camera', 30)}<small>Add a real photo</small>`}</span>
        </label>
        <div class="item-fields">
          <label class="brief-label"><span>Name <span class="onboard-required">*</span></span><input type="text" id="ie-name" value="${escapeHtml(it.name)}" placeholder="e.g. Frizz-care kit"></label>
          <div class="two">
            <label class="brief-label">Price<input type="text" id="ie-price" value="${escapeHtml(it.price)}" placeholder="e.g. RM89"></label>
            <label class="brief-label">Category<input type="text" id="ie-cat" value="${escapeHtml(it.category)}" list="ie-cats" placeholder="e.g. Hair care"></label>
          </div>
          <datalist id="ie-cats">${categories.map((c) => `<option value="${escapeHtml(c)}"></option>`).join('')}</datalist>
          ${categories.length ? `<div class="chip-row">${categories.map((c) => `<button type="button" class="chip-btn" data-setcat="${escapeHtml(c)}">${escapeHtml(c)}</button>`).join('')}</div>` : ''}
          <label class="brief-label">Who or what it is for<input type="text" id="ie-for" value="${escapeHtml(it.for)}" placeholder="e.g. frizzy or damaged hair, 500 ml"></label>
          <label class="brief-label">Link (optional)<input type="url" id="ie-link" value="${escapeHtml(it.link)}" placeholder="https://"></label>
        </div>
      </div>
      <div class="modal-actions">
        ${item ? `<button type="button" class="ghost-btn danger" id="ie-del">${licon('trash-2', 16)} Remove</button>` : '<span></span>'}
        <div class="ma-right">
          ${item ? `<button type="button" class="secondary-btn" id="ie-post">${licon('megaphone', 16)} Post about it</button>` : ''}
          <button type="button" class="run-btn" id="ie-save">${licon('check', 16)} Save</button>
        </div>
      </div>`,
  });
  const $ = (s) => m.body.querySelector(s);
  m.body.querySelectorAll('[data-setcat]').forEach((b) => b.addEventListener('click', () => { $('#ie-cat').value = b.dataset.setcat; }));
  $('#ie-file').addEventListener('change', async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    $('.ie-pic').innerHTML = `<div class="loading-state">Adding${DOTS}</div>`;
    try {
      const out = await postDashboard('/media/upload', { clientName: state.activeClient, name: $('#ie-name').value || f.name, base64: await readFileBase64(f) });
      image = out.item.id;
      $('.ie-pic').innerHTML = `<img src="${escapeHtml(shopImg(image))}" alt="">`;
    } catch (err) { showToast(err.message, 'error'); $('.ie-pic').innerHTML = `${licon('camera', 30)}<small>Add a real photo</small>`; }
  });
  $('#ie-save').addEventListener('click', async () => {
    const name = $('#ie-name').value.trim();
    if (!name) { fieldError($('#ie-name'), 'Give the item a name.'); return; }
    try {
      await postDashboard('/shop/item', {
        clientName: state.activeClient, original: item ? item.name : '',
        item: { name, price: $('#ie-price').value.trim(), category: $('#ie-cat').value.trim(), for: $('#ie-for').value.trim(), link: $('#ie-link').value.trim(), image },
      });
      showToast('Saved. Drafts use this name and price as typed.', 'success');
      m.close();
      onSaved();
    } catch (err) { showToast(err.message, 'error'); }
  });
  const del = $('#ie-del');
  if (del) del.addEventListener('click', async () => {
    const ok = await confirmDelete({
      title: 'Remove from your shop?', confirmLabel: 'Remove', fields: [{ expect: confirmWord(item.name) }],
      warnings: ['Sales already counted for it stay in Shop sales, under its name.'],
    });
    if (!ok) return;
    try { await postDashboard('/shop/item/delete', { clientName: state.activeClient, name: item.name }); m.close(); onSaved(); } catch (err) { showToast(err.message, 'error'); }
  });
  const post = $('#ie-post');
  if (post) post.addEventListener('click', () => { m.close(); if (window.openNewPost) window.openNewPost({ product: item }); });
}

/* ---------- Shop sales: from Shopee, Lazada and website order reports ---------- */

const SALES_RANGES = [['7', 'Last 7 days'], ['30', 'Last 30 days'], ['90', 'Last 90 days'], ['year', 'This year'], ['all', 'All time']];
function salesRange(key) {
  const d = (x) => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
  const now = new Date();
  if (key === 'all') return { since: '', until: '' };
  if (key === 'year') return { since: `${now.getFullYear()}-01-01`, until: d(now) };
  const s = new Date(now); s.setDate(s.getDate() - Number(key) + 1);
  return { since: d(s), until: d(now) };
}

async function renderShopSales(view) {
  const client = state.activeClient;
  state.salesRange = state.salesRange || '7';
  const r = salesRange(state.salesRange);
  view.innerHTML = '<div class="empty-state">Counting your sales...</div>';
  const [s, items] = await Promise.all([
    fetchJson(`/shop/sales?client=${encodeURIComponent(client)}&since=${r.since}&until=${r.until}`),
    loadShopItems(client).catch(() => []),
  ]);
  const photo = (name) => { const it = items.find((i) => i.name === name); return it && it.image ? shopImg(it.image) : ''; };
  const dayLabel = (iso) => new Date(`${iso}T00:00`).toLocaleDateString('en-MY', { day: 'numeric', month: 'short' });
  // Every day in the range, so quiet days show as 0 on the chart.
  const days = [];
  if (s.days.length) {
    const start = new Date(`${r.since || s.days[0].key}T00:00`);
    const end = new Date(`${r.until || s.days[s.days.length - 1].key}T00:00`);
    for (let d = new Date(start); d <= end && days.length < 400; d.setDate(d.getDate() + 1)) {
      days.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`);
    }
  }
  const dayMap = Object.fromEntries(s.days.map((x) => [x.key, x]));
  const chans = s.channels.map((c) => c.key);
  const series = chans.map((c) => ({ name: SHOP_COLORS[c] ? { shopee: 'Shopee', lazada: 'Lazada', website: 'Website', other: 'Other' }[c] : c, color: SHOP_COLORS[c] || '#9a948a', values: days.map((d) => (dayMap[d] && dayMap[d].channels[c]) || 0) }));
  const best = s.items[0];

  view.innerHTML = `
    <div class="page-head">
      <div>
        <h1 class="page-title">Sales</h1>
      </div>
      <button type="button" class="run-btn" id="sales-add">${licon('upload', 18)}<span>Add a sales report</span></button>
    </div>
    <div class="seg" role="tablist" aria-label="Date range">${SALES_RANGES.map(([k, l]) => `<button type="button" role="tab" aria-selected="${k === state.salesRange}" class="seg-btn${k === state.salesRange ? ' on' : ''}" data-range="${k}">${l}</button>`).join('')}</div>
    <div id="sales-import"></div>
    <div id="sales-fix" hidden></div>
    ${s.empty ? `
      <div class="empty-big">
        <div class="eb-brands">${brandIcon('shopee', 40)}${brandIcon('lazada', 40)}${brandIcon('website', 40)}</div>
        <h3>Add your first sales report</h3>
        <p>Download your orders as Excel or CSV, then add the file here:</p>
        <ul class="how-list">
          <li>${brandIcon('shopee', 20)} <b>Shopee Seller Centre</b> → My Orders → Export</li>
          <li>${brandIcon('lazada', 20)} <b>Lazada Seller Center</b> → Orders → Export</li>
          <li>${brandIcon('website', 20)} <b>Your website</b> (Shopify, WooCommerce) → Orders → Export</li>
        </ul>
      </div>` : `
      <div class="kpi-row">
        <div class="kpi-card"><span class="eyebrow">Sales</span><b>${s.totals.sales === null ? '–' : `RM ${Number(s.totals.sales).toLocaleString('en-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}</b></div>
        <div class="kpi-card"><span class="eyebrow">Units sold</span><b>${fmtCount(s.totals.units)}</b></div>
        <div class="kpi-card"><span class="eyebrow">Orders</span><b>${s.totals.orders ? fmtCount(s.totals.orders) : '–'}</b><small>${s.totals.lines} order lines</small></div>
        <div class="kpi-card kpi-best"><span class="eyebrow">Best seller</span>${best ? `<div class="kb-row">${photo(best.key) ? `<img src="${escapeHtml(photo(best.key))}" alt="">` : ''}<div><b class="kb-name">${escapeHtml(best.key)}</b><small>${fmtCount(best.units)} sold</small></div></div>` : '<b>–</b>'}</div>
      </div>
      ${s.totals.units ? `
      <div class="chart-grid">
        <section class="ic-card wide" data-chart="units"></section>
        <section class="chart-card"><h3>By channel</h3>${CHARTS.donut(s.channels.map((c, i) => ({ label: c.label, value: c.units, color: s.channels.length <= 3 ? `var(--series-${i + 1})` : SHOP_COLORS[c.key] || '#9a948a' })), { center: fmtCount(s.totals.units), sub: 'units' })}</section>
      </div>
      <div class="chart-grid">
        <section class="chart-card"><h3>Top items</h3>${CHARTS.rankBars(s.items.slice(0, 8).map((i) => ({ label: i.key, value: i.units, thumb: photo(i.key), sub: [i.sales !== null ? `RM ${Number(i.sales).toLocaleString('en-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '', Object.entries(i.channels).map(([k, v]) => `${({ shopee: 'Shopee', lazada: 'Lazada', website: 'Website' })[k] || 'Other'} ${v}`).join(' · '), i.inShop ? '' : 'not in your shop list'].filter(Boolean).join(' · ') })))}</section>
        <section class="chart-card"><h3>Sales by item (RM)</h3>${s.items.some((i) => i.sales) ? CHARTS.rankBars([...s.items].filter((i) => i.sales).sort((a, b) => b.sales - a.sales).slice(0, 8).map((i) => ({ label: i.key, value: i.sales, thumb: photo(i.key) })), { money: true }) : '<p class="onboard-hint">These reports have no amounts.</p>'}
          ${s.unsold.length ? `<h4 class="unsold-h">${licon('circle-alert', 16)} No sales in this range</h4><div class="chip-row">${s.unsold.slice(0, 12).map((n) => `<span class="cat-chip warn">${escapeHtml(n)}</span>`).join('')}${s.unsold.length > 12 ? `<span class="cat-chip">+${s.unsold.length - 12}</span>` : ''}</div>` : ''}
        </section>
      </div>` : '<div class="empty-state">No sales in this range. Pick a longer one.</div>'}
      <details class="learn-box"><summary>Reports added (${s.imports.length})</summary>
        <ul class="advice-list">${s.imports.map((i) => `<li>${brandIcon(i.channel === 'other' ? 'website' : i.channel, 18)} <b>${escapeHtml(i.file || i.channel)}</b> <span>${new Date(i.at).toLocaleDateString('en-MY')} · ${i.added} lines${i.repeated ? `, ${i.repeated} already in` : ''}</span></li>`).join('')}</ul>
      </details>`}`;
  // Units a day, one bar for each place it sold (no lines, 12 Dec 2026).
  const unitsCard = view.querySelector('[data-chart="units"]');
  // Up to three places side by side; more than that, one bar of all units.
  const bars = series.length <= 3 ? series : [{ name: 'Units sold', values: days.map((d) => (dayMap[d] ? dayMap[d].units : 0)) }];
  if (unitsCard) drawInsightChart(unitsCard, { kind: 'bar', title: 'Units sold per day', columns: ['Day', ...bars.map((x) => x.name)], rows: days.map((d, i) => [d, ...bars.map((x) => String(x.values[i]))]) }, { showTotal: false });
  view.querySelectorAll('[data-range]').forEach((b) => b.addEventListener('click', () => { state.salesRange = b.dataset.range; renderShopSales(view); }));
  view.querySelector('#sales-add').addEventListener('click', () => salesImport(view.querySelector('#sales-import'), client, () => renderShopSales(view)));
  mountIssues(view.querySelector('#sales-fix'), { client, source: 'sales', onFixed: () => renderShopSales(view) });
}

// Steps: file → where it is from and which column is which → check the
// lines → import. Cells are copied; nothing is estimated.
function salesImport(box, client, done) {
  box.innerHTML = `
    <div class="panel-card">
      <div class="pc-head"><h3>Add a sales report</h3><button type="button" class="icon-btn" id="si-x" aria-label="Close">${licon('x', 18)}</button></div>
      <label class="drop-zone small"><input type="file" id="si-file" hidden accept=".xlsx,.csv"><span class="dz-icons">${brandIcon('shopee', 26)}${brandIcon('lazada', 26)}${brandIcon('website', 26)}</span><span class="dz-main"><b>Choose the Excel or CSV order report</b><small>From Shopee, Lazada or your website.</small></span><span class="secondary-btn">${licon('upload', 16)} Choose file</span></label>
      <div id="si-steps"></div>
    </div>`;
  box.querySelector('#si-x').addEventListener('click', () => { box.innerHTML = ''; });
  const steps = box.querySelector('#si-steps');
  box.querySelector('#si-file').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    steps.innerHTML = `<div class="loading-state">Reading ${escapeHtml(file.name)}${DOTS}</div>`;
    let read;
    try { read = await postDashboard('/shop/sales/sheet', { clientName: client, name: file.name, data: await readFileBase64(file) }); } catch (err) { steps.innerHTML = `<p class="inbox-note">${escapeHtml(err.message)}</p>`; return; }
    let sheet = read.sheets[0];
    let header = sheet.header;
    let map = { ...sheet.columns };
    let channel = sheet.channel;
    const COLS = [['date', 'Order date', true], ['item', 'Item name', true], ['variant', 'Variation'], ['qty', 'Quantity'], ['amount', 'Amount (RM)'], ['status', 'Order status'], ['order', 'Order number']];
    const opts = (sel) => `<option value="-1">(none)</option>${(sheet.rows[header] || []).map((h, i) => `<option value="${i}"${sel === i ? ' selected' : ''}>${escapeHtml(String(h || `Column ${i + 1}`))}</option>`).join('')}`;
    const drawMap = () => {
      steps.innerHTML = `
        <p class="onboard-hint"><b>1.</b> Where is this report from?</p>
        <div class="app-pick">${['shopee', 'lazada', 'website', 'other'].map((c) => `<button type="button" class="app-pick-btn${channel === c ? ' on' : ''}" data-ch="${c}" aria-pressed="${channel === c}">${brandIcon(c === 'other' ? 'website' : c, 26)}<span>${({ shopee: 'Shopee', lazada: 'Lazada', website: 'Website', other: 'Other' })[c]}</span></button>`).join('')}</div>
        ${read.sheets.length > 1 ? `<label class="brief-label">Sheet<select id="si-sh">${read.sheets.map((sh, i) => `<option value="${i}"${sh === sheet ? ' selected' : ''}>${escapeHtml(sh.name)}</option>`).join('')}</select></label>` : ''}
        <label class="brief-label"><b>2.</b> Row with the headings<select id="si-hd">${sheet.rows.slice(0, 10).map((row, i) => `<option value="${i}"${i === header ? ' selected' : ''}>Row ${i + 1}: ${escapeHtml(row.filter(Boolean).slice(0, 5).join(' · ').slice(0, 80))}</option>`).join('')}</select></label>
        <p class="onboard-hint"><b>3.</b> Which column is which? We guessed; change any that are wrong.</p>
        <div class="lib-match">${COLS.map(([k, l, req]) => `<label class="brief-label"><span>${l}${req ? ' <span class="onboard-required">*</span>' : ''}</span><select data-k="${k}">${opts(map[k])}</select></label>`).join('')}</div>
        <button type="button" class="run-btn" id="si-check">Check the lines</button>
        <div id="si-lines"></div>`;
      steps.querySelectorAll('[data-ch]').forEach((b) => b.addEventListener('click', () => { channel = b.dataset.ch; drawMap(); }));
      const sh = steps.querySelector('#si-sh');
      if (sh) sh.addEventListener('change', () => { sheet = read.sheets[Number(sh.value)]; header = sheet.header; map = { ...sheet.columns }; drawMap(); });
      steps.querySelector('#si-hd').addEventListener('change', (ev) => { header = Number(ev.target.value); drawMap(); });
      steps.querySelectorAll('.lib-match select').forEach((sel) => sel.addEventListener('change', () => { map[sel.dataset.k] = Number(sel.value); }));
      steps.querySelector('#si-check').addEventListener('click', check);
    };
    const check = async () => {
      const out = steps.querySelector('#si-lines');
      let pre;
      try { pre = await postDashboard('/shop/sales/preview', { clientName: client, rows: sheet.rows, header, map, channel }); } catch (err) { out.innerHTML = `<p class="inbox-note">${escapeHtml(err.message)}</p>`; return; }
      const good = pre.lines.filter((l) => !l.skip && !l.notSold);
      out.innerHTML = `
        <p class="onboard-hint"><b>4.</b> ${good.length} line${good.length === 1 ? '' : 's'} to count${pre.lines.length - good.length ? `, ${pre.lines.length - good.length} left out` : ''}. The first 30:</p>
        <div class="lib-rows-wrap"><table class="lib-rows"><thead><tr><th>Row</th><th>Date</th><th>Item</th><th>Qty</th><th>Amount</th><th></th></tr></thead>
        <tbody>${pre.lines.slice(0, 30).map((l) => `<tr class="${l.skip || l.notSold ? 'is-skip' : ''}"><td>${l.row}</td><td>${escapeHtml(l.date)}</td><td>${escapeHtml(l.item)}${l.variant ? ` <small>${escapeHtml(l.variant)}</small>` : ''}</td><td>${l.qty}</td><td>${l.amount === null ? '' : escapeHtml(String(l.amount))}</td><td>${escapeHtml(l.problem || '')}</td></tr>`).join('')}</tbody></table></div>
        <button type="button" class="run-btn" id="si-go" ${good.length ? '' : 'disabled'}>${licon('check', 16)} Add ${good.length} line${good.length === 1 ? '' : 's'}</button>`;
      out.querySelector('#si-go').addEventListener('click', async () => {
        try {
          // All lines go: the server counts the good ones and keeps the ones
          // with no item, date or quantity in Rows to fix.
          const res = await postDashboard('/shop/sales/import', { clientName: client, channel, lines: pre.lines, fileName: file.name });
          showToast(`Added ${res.added} lines${res.repeated ? `; ${res.repeated} were already in` : ''}${res.toFix ? `; ${res.toFix} kept in Rows to fix` : ''}.`, 'success');
          delete SHOP_CACHE[client];
          done();
        } catch (err) { showToast(err.message, 'error'); }
      });
    };
    drawMap();
  });
}
