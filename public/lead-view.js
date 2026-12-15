/* ---------- Customers who asked, bought and came back (funnel.js) ----------
 * The words for the main goal, a customer's stage and where they found the
 * business (the same keys as funnel.js), the small pickers that set them on
 * an Inbox message or a customer, and the funnel card on Insights →
 * Overview.
 *
 * The pickers follow the Component Library's Tag Select: each option is
 * shown as the tag it becomes, in its own colour. The funnel follows the
 * Component Library's Stepper (a rail through numbered steps) with a bar
 * under each step at its true size, like the bar lists on Insights; a step
 * with no records says "no numbers yet" and how to fill it, never 0.
 */
const LEAD_GOALS = {
  awareness: ['More people know us', 'Judged by views and likes'],
  enquiries: ['More enquiries', 'Judged by customers who ask'],
  sales: ['More sales', 'Judged by customers who buy'],
  repeat: ['Customers buy again', 'Judged by who comes back'],
};
const LEAD_STAGES = { new: 'New', talking: 'Talking', bought: 'Bought', repeat: 'Bought again', lost: 'Lost' };
const LEAD_FOUND = {
  instagram: 'Instagram', facebook: 'Facebook', tiktok: 'TikTok', whatsapp: 'WhatsApp', linkedin: 'LinkedIn', xiaohongshu: 'Xiaohongshu',
  shopee: 'Shopee', lazada: 'Lazada', website: 'Website', email: 'Email', 'walk-in': 'Walked in', friend: 'A friend told them', other: 'Somewhere else',
};

// A Tag Select: kind 'stage' or 'found'. The select itself is the tag.
function leadPickHtml(kind, value, who = '') {
  const list = kind === 'stage' ? LEAD_STAGES : LEAD_FOUND;
  const empty = kind === 'stage' ? 'Status?' : 'Found us on?';
  const label = kind === 'stage' ? `Status of ${who || 'this customer'}` : `Where ${who || 'this customer'} found you`;
  return `<select class="tag-pick tag-${kind}${value ? ` is-set tp-${escapeHtml(value)}` : ''}" data-lead="${kind}" aria-label="${escapeHtml(label)}">
    <option value="">${escapeHtml(empty)}</option>
    ${Object.entries(list).map(([k, v]) => `<option value="${k}"${value === k ? ' selected' : ''}>${escapeHtml(v)}</option>`).join('')}
  </select>`;
}
// Repaint a picker's colour after a change.
function leadPickPaint(sel) {
  [...sel.classList].filter((c) => c.startsWith('tp-')).forEach((c) => sel.classList.remove(c));
  sel.classList.toggle('is-set', Boolean(sel.value));
  if (sel.value) sel.classList.add(`tp-${sel.value}`);
}

/* ---- The funnel on Insights → Overview ---- */
const FUNNEL_FILL = {
  seen: 'Add the numbers for posts that went out',
  reacted: 'Add the likes and comments for posts that went out',
  asked: '',
  bought: 'Mark Bought on Inbox messages, or type orders on a post',
  rm: 'Add a sheet with your sales (tick "It\'s money") below',
};
function funnelHtml(f) {
  if (!f || !f.steps) return '';
  const vals = f.steps.map((s) => s.value).filter((v) => v !== null && v !== undefined);
  const max = Math.max(1, ...f.steps.filter((s) => !s.money).map((s) => s.value || 0));
  const fmtV = (s) => (s.money ? `RM${NUM(s.value)}` : NUM(s.value));
  const rows = f.steps.map((s, i) => {
    const none = s.value === null || s.value === undefined;
    const w = none || s.money ? 0 : s.value ? Math.max(1, Math.round((s.value / max) * 1000) / 10) : 0;
    const closed = s.key === 'bought' && f.closed ? `<span class="fn-closed">${NUM(f.closed.bought)} of ${NUM(f.closed.asked)} message${f.closed.asked === 1 ? '' : 's'} ended in a sale</span>` : '';
    return `<li class="fn-step${none ? ' is-none' : ''}" style="--i:${i}">
      <span class="fn-dot" aria-hidden="true">${i + 1}</span>
      <div class="fn-main">
        <div class="fn-top"><b class="fn-label">${escapeHtml(s.label)}</b><span class="fn-val">${none ? 'no numbers yet' : escapeHtml(fmtV(s))}</span></div>
        ${s.money ? '' : `<span class="fn-track"><span class="fn-bar" style="width:${w}%"></span></span>`}
        <small class="fn-from">${none ? escapeHtml(FUNNEL_FILL[s.key] || '') : s.from ? `From ${escapeHtml(s.from)}` : ''}</small>
        ${closed}
      </div>
    </li>`;
  }).join('');
  const c = f.customers || {};
  const known = Object.values(c).reduce((a, b) => a + b, 0);
  return `
    <section class="ic-card fn-card" id="ins-funnel">
      <div class="bl-head"><h3 class="ic-title">From seen to sold</h3>${vals.length ? '' : '<span class="bl-vh">no numbers yet</span>'}</div>
      <ol class="fn-steps">${rows}</ol>
      ${known ? `<p class="fn-cust"><a href="#/customers">Customers</a>: ${['bought', 'repeat', 'talking', 'lost'].filter((k) => c[k]).map((k) => `${NUM(c[k])} ${escapeHtml(LEAD_STAGES[k].toLowerCase())}`).join(' · ')}</p>` : ''}
    </section>`;
}
// Where the customers who asked (and bought) found the business.
function foundListHtml(f) {
  if (!f || !f.byFound || !f.byFound.length) return '';
  return barListHtml({
    title: 'Where customers found you', valueHead: 'Asked',
    rows: f.byFound.map((x) => ({ key: x.key, label: x.name, value: x.asked, sub: x.bought ? `${NUM(x.bought)} bought` : '' })),
  });
}

/* ---- Settings → Main goal (the owner's) ---- */
function goalSettingsHtml(goal, canEdit) {
  return `
      <h2>Main goal</h2>
      <div class="goal-pick" role="radiogroup" aria-label="Main goal">
        ${Object.entries(LEAD_GOALS).map(([k, [label, sub]]) => `
          <label class="kind-option goal-option"><input type="radio" name="set-goal" value="${k}"${goal === k ? ' checked' : ''}${canEdit ? '' : ' disabled'}>
            <span><strong>${escapeHtml(label)}</strong><small>${escapeHtml(sub)}</small></span>
          </label>`).join('')}
      </div>
      ${canEdit ? '' : '<p class="onboard-hint">Only the owner changes this.</p>'}`;
}
/* ---- Settings → This business → Instagram (the owner's) ---- */
// Its public likes, comments and followers are read every hour when the
// business has no Page key of its own.
function instagramSettingsHtml(name, canEdit) {
  return `
      <form class="ig-name" id="ig-name-form">
        <label for="ig-name">Your Instagram</label>
        <div class="ig-name-row">
          <span aria-hidden="true">@</span>
          <input id="ig-name" name="instagram" type="text" autocomplete="off" spellcheck="false" placeholder="yourshop" value="${escapeHtml(name || '')}"${canEdit ? '' : ' disabled'}>
          ${canEdit ? '<button type="submit" class="secondary-btn">Save</button>' : ''}
        </div>
      </form>`;
}
function bindInstagramSettings(root, client) {
  const form = root.querySelector('#ig-name-form');
  if (!form) return;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const t = await putDashboard('/business-instagram', { clientName: client, instagram: form.instagram.value });
      form.instagram.value = t.instagram || '';
      showToast(t.instagram ? 'Saved. Its likes, comments and followers come by themselves.' : 'Saved.', 'success');
    } catch (err) { showToast(err.message, 'error'); }
  });
}
function bindGoalSettings(root, client) {
  root.querySelectorAll('input[name="set-goal"]').forEach((r) => r.addEventListener('change', async () => {
    try {
      await putDashboard('/business-goal', { clientName: client, goal: r.value });
      showToast('Saved. What to do next now follows this goal.', 'success');
    } catch (err) { showToast(err.message, 'error'); }
  }));
}
