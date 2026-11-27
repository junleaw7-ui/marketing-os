// Executor for pendpost. Runs only from the dashboard server, only after the
// owner approves on the Approvals page. It re-reads the post and refuses if
// the caption, platforms or time changed since the proposal (adding a photo
// is fine), then approves it in pendpost as "owner". pendpost's own
// scheduler publishes it at the scheduled time.
const { pendpostCall, postSnapshot } = require('./client');

const ACTIONS = {
  async approve_scheduled_post(p) {
    if (!p || !p.campaign || !p.postId) throw new Error('Missing campaign or post.');
    const now = await postSnapshot(p.campaign, p.postId);
    if (now.captionHash !== p.captionHash) throw new Error('The post changed after it was sent for approval (caption, platforms or time). Nothing was approved; ask the skill to prepare it again.');
    if (now.approval !== 'draft') throw new Error(`The post is already "${now.approval}" in pendpost.`);
    await pendpostCall('approve_post', { campaign: p.campaign, postId: p.postId, actor: 'owner', note: 'Approved on the Marketing OS Approvals page' });
    const needsPhoto = p.platforms.some((x) => ['facebook', 'instagram'].includes(x)) && !now.media.length;
    return `Approved in pendpost. It publishes on ${p.platforms.join(', ')} at ${p.scheduledAt}${needsPhoto ? ' (no photo attached yet: Facebook/Instagram will refuse it until you add one in pendpost)' : ''}. pendpost's scheduler does the posting; check its activity log for the result.`;
  },
};

module.exports = {
  actions: Object.keys(ACTIONS),
  async run(action) {
    const fn = ACTIONS[action.action];
    if (!fn) throw new Error(`pendpost can't run "${action.action}".`);
    return fn(action.payload);
  },
};
