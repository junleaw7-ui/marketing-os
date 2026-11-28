// Scheduling a post with pendpost, done by the dashboard server for the
// owner. No model is involved: the owner picks the text, platforms, time and
// photo on the Schedule form, the server creates the post in pendpost as a
// draft, and the owner's one confirm approves it (through actions.js, so the
// pause switch, the hash check, the brand check and logs/actions.log apply).
//
// Rules:
// - LIVE mode: only the business in settings.json pendpost.liveBusiness
//   ("" = Pixel & Co.) can schedule. The demo businesses can only schedule
//   in mock mode, so a demo post can never reach a real account.
// - Each business is its own pendpost client (client.js).
// - Facebook and Instagram, one photo or video per post.
const crypto = require('crypto');
const { pendpostCall, postSnapshot, outcomeOf, ensureClient, readinessBlockers, ACTOR, PENDPOST_URL } = require('./client');

const PLATFORMS = ['facebook', 'instagram'];
const IMAGE_EXT = ['jpg', 'jpeg', 'png'];
const VIDEO_EXT = ['mp4', 'mov'];
const MAX_IMAGE = 4 * 1024 * 1024; // Facebook's photo limit
const MAX_VIDEO = 50 * 1024 * 1024;
const MIN_LEAD_MS = 5 * 60 * 1000;
const MAX_AHEAD_MS = 90 * 24 * 3600 * 1000;

function localTime(iso) {
  const d = new Date(iso);
  return isNaN(d) ? String(iso) : `${d.toLocaleString('en-MY', { timeZone: 'Asia/Kuala_Lumpur', dateStyle: 'full', timeStyle: 'short' })} (Malaysia time)`;
}

function createScheduler({ actions, settings, labelFor }) {
  const enabled = () => process.env.PENDPOST_ENABLED === '1';
  const mode = () => (process.env.PENDPOST_MODE === 'mock' ? 'mock' : 'live');
  const liveBusiness = () => ((settings.pendpost && typeof settings.pendpost.liveBusiness === 'string') ? settings.pendpost.liveBusiness : '');

  // Whether this business may schedule right now, and why not.
  function status(business) {
    if (!enabled()) return { enabled: false, mode: mode(), allowed: false, reason: 'pendpost is off. Add PENDPOST_ENABLED=1 to .env and restart the dashboard.' };
    if (mode() === 'live' && (business || '') !== liveBusiness()) {
      return { enabled: true, mode: 'live', allowed: false, reason: `pendpost is LIVE, and live posting is for ${labelFor(liveBusiness())} only. Demo businesses can schedule in mock mode (PENDPOST_MODE=mock).` };
    }
    return { enabled: true, mode: mode(), allowed: true, liveBusiness: labelFor(liveBusiness()), url: PENDPOST_URL };
  }

  function previewText(snap, blockers) {
    return [
      `Publish on: ${snap.platforms.join(', ')}${mode() === 'mock' ? ' (MOCK MODE: simulated, nothing goes live)' : ' (LIVE: posts for real)'}`,
      `When: ${localTime(snap.scheduledAt)}`,
      `Photo/video: ${snap.media.length ? 'attached' : 'none'}`,
      blockers.length ? `pendpost says: ${blockers.join('; ')}` : 'pendpost check: ready once approved',
      '',
      snap.caption,
    ].join('\n');
  }

  async function ensureCampaign(clientId, scheduledAt) {
    const campaign = `mos-${scheduledAt.slice(0, 7)}`;
    const list = await pendpostCall('plan_list', { clientId });
    const plans = list.plans || list.campaigns || [];
    if (!plans.some((p) => (p.id || p.campaign) === campaign)) {
      await pendpostCall('campaign_create', { id: campaign, note: 'Posts scheduled from the Marketing OS dashboard', timezone: 'Asia/Kuala_Lumpur', actor: ACTOR, clientId });
    }
    return campaign;
  }

  // The Schedule form's "Check": creates the post in pendpost as a draft and
  // a pending owner action. Nothing is approved yet.
  async function prepare({ business, skill, draft, text, platforms, scheduledAt, media, altText }) {
    const st = status(business);
    if (!st.allowed) return { error: st.reason, status: 403 };
    const caption = String(text || '').replace(/\r\n/g, '\n').trim();
    if (!caption) return { error: 'Write the text to post.' };
    if (caption.length > 2200) return { error: 'The text is longer than Instagram allows (2,200 characters).' };
    const where = Array.isArray(platforms) ? [...new Set(platforms)] : [];
    if (!where.length || where.some((p) => !PLATFORMS.includes(p))) return { error: 'Pick Facebook, Instagram, or both.' };
    const when = Date.parse(scheduledAt);
    if (!Number.isFinite(when)) return { error: 'Pick a date and time.' };
    if (when < Date.now() + MIN_LEAD_MS) return { error: 'Pick a time at least 5 minutes from now.' };
    if (when > Date.now() + MAX_AHEAD_MS) return { error: 'Pick a time within the next 90 days.' };
    if (!media || typeof media.base64 !== 'string' || typeof media.name !== 'string') return { error: 'Facebook and Instagram posts need a photo or video.' };
    const ext = (media.name.split('.').pop() || '').toLowerCase();
    const isVideo = VIDEO_EXT.includes(ext);
    if (!isVideo && !IMAGE_EXT.includes(ext)) return { error: 'Use a .jpg or .png photo, or an .mp4 or .mov video.' };
    const bytes = Buffer.byteLength(media.base64, 'base64');
    if (bytes > (isVideo ? MAX_VIDEO : MAX_IMAGE)) return { error: isVideo ? 'The video is over 50 MB.' : 'The photo is over 4 MB, which Facebook refuses. Use a smaller one.' };

    const iso = new Date(when).toISOString();
    const clientId = await ensureClient(business, labelFor(business));
    const campaign = await ensureCampaign(clientId, iso);
    const stamp = `${Date.now().toString(36)}${crypto.randomBytes(2).toString('hex')}`;
    const filename = `mos-${stamp}.${ext === 'jpeg' ? 'jpg' : ext}`;
    await pendpostCall('asset_upload', { filename, base64: media.base64, actor: ACTOR, clientId });
    const postId = `p-${stamp}`;
    await pendpostCall('plan_create_post', {
      campaign, actor: ACTOR, clientId,
      post: {
        id: postId, type: isVideo ? 'reel' : 'image', platforms: where, caption,
        path: `data/media/${filename}`, scheduledAt: iso,
        ...(altText && !isVideo ? { altText: String(altText).slice(0, 500) } : {}),
      },
    });
    const snap = await postSnapshot(campaign, postId, clientId);
    const blockers = await readinessBlockers(campaign, postId, clientId);
    const item = actions.propose({
      business, skill: skill || '', connector: 'pendpost', action: 'approve_scheduled_post', source: 'owner', draft,
      summary: `${where.map((p) => p[0].toUpperCase() + p.slice(1)).join(' + ')} post, ${localTime(iso)}`,
      preview: previewText(snap, blockers),
      payload: { clientId, campaign, postId, platforms: snap.platforms, scheduledAt: snap.scheduledAt, caption: snap.caption, captionHash: snap.captionHash },
    });
    return { action: item, blockers, mode: mode() };
  }

  // Owner closed the form without scheduling, or rejected it: remove the
  // draft post from pendpost too.
  async function discard(item) {
    const p = item.payload || {};
    try { await pendpostCall('plan_delete_post', { campaign: p.campaign, postId: p.postId, actor: 'owner', clientId: p.clientId || 'default' }); } catch (err) { /* already gone */ }
  }

  async function cancel(item, by) {
    const p = item.payload;
    await pendpostCall('unschedule', { campaign: p.campaign, postId: p.postId, confirm: true, actor: 'owner', clientId: p.clientId || 'default' });
    return actions.update(item.id, 'cancelled', { by, event: 'cancelled', result: 'Cancelled by the owner. Nothing will be posted.' });
  }

  async function reschedule(item, scheduledAt, by) {
    const when = Date.parse(scheduledAt);
    if (!Number.isFinite(when) || when < Date.now() + MIN_LEAD_MS) return { error: 'Pick a time at least 5 minutes from now.' };
    if (when > Date.now() + MAX_AHEAD_MS) return { error: 'Pick a time within the next 90 days.' };
    const st = status(item.business);
    if (!st.allowed) return { error: st.reason, status: 403 };
    const p = item.payload;
    const before = await postSnapshot(p.campaign, p.postId, p.clientId || 'default');
    if (before.approval !== 'approved') return { error: 'This post was never scheduled. Prepare it again from its draft.' };
    const iso = new Date(when).toISOString();
    await pendpostCall('reschedule', { campaign: p.campaign, postId: p.postId, scheduledAt: iso, confirm: true, actor: 'owner', clientId: p.clientId || 'default' });
    const snap = await postSnapshot(p.campaign, p.postId, p.clientId || 'default');
    return actions.update(item.id, 'scheduled', {
      by, event: 'rescheduled', result: `Moved to ${localTime(iso)}.`,
      payload: { ...p, scheduledAt: snap.scheduledAt, captionHash: snap.captionHash },
    });
  }

  // Page-load sync: ask pendpost what happened to each scheduled (or failed)
  // post and record it. At most once every 20 seconds.
  let lastSync = 0;
  async function sync() {
    if (!enabled() || Date.now() - lastSync < 20000) return;
    lastSync = Date.now();
    const open = actions.list().filter((a) => a.connector === 'pendpost' && ['scheduled', 'failed'].includes(a.status));
    for (const a of open) {
      const p = a.payload || {};
      let snap;
      try { snap = await postSnapshot(p.campaign, p.postId, p.clientId || 'default'); } catch (err) {
        if (/not running/.test(err.message)) return; // pendpost down: try next time
        continue;
      }
      // Never approved in pendpost (the executor refused it): nothing to follow.
      if (snap.approval !== 'approved') continue;
      const out = outcomeOf(snap);
      const result = out.status === 'published' ? 'Published by pendpost.' : out.status === 'cancelled' ? 'Taken off the schedule in pendpost.' : out.reason;
      if (out.status !== a.status || (result && result !== a.result && out.status !== 'scheduled')) {
        actions.update(a.id, out.status, { result, by: 'pendpost' });
      }
    }
  }

  // The pause switch also stops pendpost's own scheduler for every client,
  // so already-approved posts don't go out while sending is paused.
  async function setPaused(paused, businesses) {
    if (!enabled()) return;
    const ids = new Set(['default', ...businesses.filter(Boolean)]);
    let known = [];
    try { known = ((await pendpostCall('client_list', {})).clients || []).map((c) => c.id); } catch (err) { return; }
    for (const id of ids) {
      if (!known.includes(id)) continue;
      try { await pendpostCall('scheduler_set', { running: !paused, clientId: id }); } catch (err) { /* keep going */ }
    }
  }

  return { status, prepare, discard, cancel, reschedule, sync, setPaused };
}

module.exports = { createScheduler };
