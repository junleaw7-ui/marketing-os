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

/* ---- Insights → Overview → More charts ---- */
// Where the customers who asked (and bought) found the business.
function foundListHtml(f) {
  if (!f || !f.byFound || !f.byFound.length) return '';
  return barListHtml({
    title: 'Where customers found you', valueHead: 'Asked',
    rows: f.byFound.map((x) => ({ key: x.key, label: x.name, app: ['walk-in', 'friend', 'other'].includes(x.key) ? '' : x.key, value: x.asked, sub: x.bought ? `${NUM(x.bought)} bought` : '' })),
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
