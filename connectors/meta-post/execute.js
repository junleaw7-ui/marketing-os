// Executor for Facebook and Instagram posts (id: meta-post). Runs only from
// the dashboard server, only after the owner's confirm. It checks the post
// again (photo unchanged, time not passed) and marks it "scheduled"; the
// server's publisher (publisher.js) posts it at its time, at once for Post now.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.join(__dirname, '..', '..');

const ACTIONS = {
  async approve_scheduled_post(p) {
    if (!p || !p.postId || !Array.isArray(p.platforms) || !p.platforms.length) throw new Error('Missing post details.');
    const file = path.join(ROOT, 'actions', 'media', path.basename(String(p.media || '')));
    let buf;
    try { buf = fs.readFileSync(file); } catch (err) { throw new Error('The photo or video for this post is missing. Prepare it again.'); }
    if (crypto.createHash('sha256').update(buf).digest('hex') !== p.mediaHash) throw new Error('The photo or video changed after it was prepared. Nothing was approved.');
    const at = Date.parse(p.scheduledAt);
    if (!p.now && at < Date.now()) throw new Error('Its time has passed. Pick a new time.');
    return { status: 'scheduled', result: p.now ? 'Posting now.' : `Will post on ${p.platforms.join(' and ')} at its time.` };
  },
};

module.exports = {
  actions: Object.keys(ACTIONS),
  async run(action) {
    const fn = ACTIONS[action.action];
    if (!fn) throw new Error(`Facebook and Instagram posting can't run "${action.action}".`);
    return fn(action.payload);
  },
};
