/* ---------- Rows to fix (import-issues.js on the server) ----------
 * After DLMI Spare Parts' data issues queue: rows an import could not use
 * are kept with their problem. Each one can be fixed here (type what was
 * missing, then add it the normal way) or left out. Shown on Customers
 * (customer lists), Shop (price lists) and Sales (sales reports).
 */
(function () {
  const esc = (s) => escapeHtml(String(s == null ? '' : s));
  const FIELDS = {
    customers: [['name', 'Name', 'text'], ['phone', 'Phone', 'tel'], ['email', 'Email', 'email']],
    products: [['name', 'Product name', 'text'], ['price', 'Price', 'text'], ['for', 'What it is for', 'text']],
    sales: [['item', 'Item', 'text'], ['date', 'Date', 'date'], ['qty', 'Quantity', 'number']],
  };
  // A row keeps its cells under the file's own headings ("Name", "No. HP"),
  // or under our field names: find a field either way (19 Dec 2026: the
  // boxes stayed empty when the heading was "Name" and not "name").
  const LOOSE = {
    name: /^(name|nama|customer|product|item|姓名|名字|客户|产品)/i, phone: /phone|mobile|whatsapp|tel|hp|电话|手机/i, email: /e-?mail|emel|邮箱/i,
    price: /^(price|harga|rm\b|价格)/i, for: /^(for|untuk|what it is for|用途)\b/i, item: /item|product|produk|产品/i, date: /date|tarikh|日期/i, qty: /qty|quantity|kuantiti|数量/i,
  };
  const valueOf = (values, k) => {
    if (values[k] !== undefined && values[k] !== '') return values[k];
    const hit = Object.keys(values).find((h) => h.toLowerCase() === k || (LOOSE[k] && LOOSE[k].test(h)));
    return hit ? values[hit] : '';
  };

  // How a fixed row goes in: the same route as adding one by hand.
  async function addFixed(client, i, v) {
    if (i.source === 'customers') {
      if (!v.phone && !v.email) throw new Error('Type a phone number or an email.');
      return postDashboard('/customers/add', { clientName: client, contact: { name: v.name, phone: v.phone, email: v.email, tags: valueOf(i.values, 'tags'), agreed: valueOf(i.values, 'agreed') } });
    }
    if (i.source === 'products') {
      if (!v.name) throw new Error('Type the product name.');
      return postDashboard('/shop/items/save', { clientName: client, items: [{ name: v.name, price: v.price, for: v.for, link: i.values.link || '', category: i.values.category || '' }], overwrite: false });
    }
    if (!v.item || !v.date || !(Number(v.qty) > 0)) throw new Error('Type the item, the date and how many were sold.');
    return postDashboard('/shop/sales/import', { clientName: client, channel: i.values.channel, fileName: i.file, lines: [{ row: i.row, date: v.date, item: v.item, variant: i.values.variant || '', qty: Number(v.qty), amount: i.values.amount === '' ? null : Number(i.values.amount), order: i.values.order || '' }] });
  }

  function rowHtml(i, n) {
    // Every cell the row had, as it was in the file, so the owner knows who
    // or what it was.
    const cells = Object.entries(i.values || {}).filter(([, v]) => String(v || '').trim());
    const seen = cells.map(([k, v]) => `<span><em>${esc(k)}</em> ${esc(v)}</span>`).join('') || '<span>This row had nothing in it.</span>';
    const value = (k) => { const v = valueOf(i.values || {}, k); return i.source === 'sales' && k === 'date' && !/^\d{4}-\d{2}-\d{2}$/.test(v) ? '' : v; };
    return `<li class="fix-row" data-id="${esc(i.id)}" style="--i:${Math.min(n, 8)}">
      <div class="fix-head"><b>${esc(i.problem)}</b><small>${i.row ? `Row ${i.row}` : ''}${i.file ? ` · ${esc(i.file)}` : ''}</small></div>
      <div class="fix-seen">${seen}</div>
      <form class="fix-form">
        ${FIELDS[i.source].map(([k, label, type]) => `<label>${label}<input name="${k}" type="${type}" value="${esc(value(k))}"${type === 'number' ? ' min="1" step="1"' : ''}></label>`).join('')}
        <div class="fix-acts"><button type="submit" class="secondary-btn">${licon('check', 15)} Add it</button><button type="button" class="link-btn fix-skip">Leave it out</button></div>
      </form>
    </li>`;
  }

  // el: an empty box on the page. onFixed(): reload the page's own list.
  async function mountIssues(el, { client, source, onFixed = () => {} }) {
    if (!el) return;
    let data;
    try { data = await fetchJson(`/issues?client=${encodeURIComponent(client)}&source=${source}`); } catch (err) { el.innerHTML = ''; return; }
    if (!el.isConnected) return;
    const list = data.issues;
    if (!list.length) { el.innerHTML = ''; el.hidden = true; return; }
    el.hidden = false;
    el.innerHTML = `
      <details class="fix-box">
        <summary>${licon('circle-alert', 18)}<b>${list.length} row${list.length === 1 ? '' : 's'} to fix</b><span>from imports, kept so nothing is lost</span>${licon('chevron-down', 16, 'fix-chev')}</summary>
        <ol class="fix-list">${list.slice(0, 50).map(rowHtml).join('')}</ol>
        ${list.length > 50 ? `<p class="ins-report-meta">Showing 50 of ${list.length}.</p>` : ''}
        ${list.length > 1 ? '<button type="button" class="link-btn fix-all">Leave them all out</button>' : ''}
      </details>`;
    const finish = async (li, fixed) => {
      await postDashboard(`/issues/${encodeURIComponent(li.dataset.id)}/done`, { clientName: client, fixed });
      li.classList.add('is-gone');
      setTimeout(() => { mountIssues(el, { client, source, onFixed }); }, 260);
    };
    el.querySelectorAll('.fix-form').forEach((f) => f.addEventListener('submit', async (e) => {
      e.preventDefault();
      const li = f.closest('.fix-row');
      const i = list.find((x) => x.id === li.dataset.id);
      const v = Object.fromEntries(new FormData(f));
      try {
        await addFixed(client, i, v);
        await finish(li, true);
        showToast('Added.', 'success');
        onFixed();
      } catch (err) { showToast(err.message, 'error'); }
    }));
    el.querySelectorAll('.fix-skip').forEach((b) => b.addEventListener('click', async () => {
      try { await finish(b.closest('.fix-row'), false); } catch (err) { showToast(err.message, 'error'); }
    }));
    const all = el.querySelector('.fix-all');
    if (all) all.addEventListener('click', async () => {
      if (!(await confirmDelete({ title: `Leave all ${list.length} rows out?`, confirmLabel: 'Leave them out', warnings: ['They leave this list. Nothing already in your list changes.'] }))) return;
      try { await postDashboard('/issues/done-all', { clientName: client, source }); mountIssues(el, { client, source, onFixed }); } catch (err) { showToast(err.message, 'error'); }
    });
  }

  window.mountIssues = mountIssues;
})();
