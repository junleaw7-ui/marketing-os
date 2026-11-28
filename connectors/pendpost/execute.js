// Executor for pendpost. Runs only from the dashboard server, only after the
// owner confirms (the Schedule form's one confirm, or Approve in the Outbox).
// It re-reads the post and refuses if the caption, platforms or time changed
// since it was prepared, or if its time is already past or under 2 minutes
// away, then approves it in pendpost as "owner". pendpost's own scheduler
// publishes it at the scheduled time, so the action becomes "scheduled"; the
// dashboard's status sync later moves it to published, failed or cancelled.
const { pendpostCall, postSnapshot, readinessBlockers } = require('./client');

const MIN_LEAD_MS = 2 * 60 * 1000;

const ACTIONS = {
  async approve_scheduled_post(p) {
    if (!p || !p.campaign || !p.postId) throw new Error('Missing campaign or post.');
    const clientId = p.clientId || 'default';
    if (Date.parse(p.scheduledAt) < Date.now() + MIN_LEAD_MS) {
      throw new Error('Its time has passed (or is less than 2 minutes away), so it was not scheduled. Prepare it again with a new time.');
    }
    const now = await postSnapshot(p.campaign, p.postId, clientId);
    if (now.captionHash !== p.captionHash) throw new Error('The post changed after it was prepared (caption, platforms or time). Nothing was approved; prepare it again.');
    if (now.approval !== 'draft') throw new Error(`The post is already "${now.approval}" in pendpost.`);
    // pendpost must report it ready (account problems count only in LIVE mode).
    const blockers = await readinessBlockers(p.campaign, p.postId, clientId);
    if (blockers.length) throw new Error(`pendpost says it can't post this yet: ${blockers.join('; ')}`);
    await pendpostCall('approve_post', { campaign: p.campaign, postId: p.postId, actor: 'owner', note: 'Approved on the Marketing OS dashboard', clientId });
    return { status: 'scheduled', result: `Scheduled. pendpost posts it on ${p.platforms.join(', ')} at the set time.` };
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
