// Photos and videos, and the TikTok inbox and YouTube uploads: routes moved out of server.js on 20 Dec 2026, one file per
// area (an express.Router mounted where they were, so their order is the same).
// Shared state comes in `d`, read when a request arrives.
const express = require('express');
const path = require('path');
const { toJpeg } = require('../media');

module.exports = function mediaRoutes(d) {
  const router = express.Router();

  d.MEDIA.resume(['', ...d.listClients()]);
  // Old video posts: the script leaves Words and feeds the video's lines.
  if (!d.PREVIEW) {
    const sends = d.sendsByDraft();
    for (const b of ['', ...d.listClients()]) {
      try {
        const n = d.PLANS.moveScripts(b, (draft) => Boolean(sends[draft] && (sends[draft].sent || sends[draft].scheduled || sends[draft].waiting)));
        if (n) d.logLine('invocations.log', `${new Date().toISOString()} scripts-to-captions ${b || 'root'} ${n}`);
      } catch (err) { /* leave that business as it was */ }
    }
  }

  /* ---------- TikTok inbox and YouTube private uploads ---------- */
  router.get('/app-posts', d.mediaRoute((b) => ({ apps: d.APP_POSTS.status(b) }), { write: false }));
  router.post('/app-posts/prepare', d.mediaRoute(async (b, body, req) => {
    const out = await d.APP_POSTS.prepare(b, body);
    return out.error ? out : { action: d.actionView(d.ACTIONS.claim(out.action.id, d.who(req)) || out.action), videoCheck: out.videoCheck || null };
  }));
  router.post('/boosts/:id/stop', d.mediaRoute((b, body, req) => d.BOOSTS.stop(b, req.params.id, d.who(req))));
  router.post('/boosts/:id/resume', d.mediaRoute((b, body, req) => (body.confirm === true ? d.BOOSTS.resume(b, req.params.id, d.who(req)) : { error: 'Confirm first.' })));

  router.get('/media/status', d.mediaRoute(() => d.MEDIA.status(), { write: false }));
  router.get('/media', d.mediaRoute((b) => ({ items: d.MEDIA.list(b) }), { write: false }));
  router.get('/media/file/:id', async (req, res) => {
    const business = d.mediaBusiness(req.query.client);
    const f = business === null || !d.MEDIA.isId(req.params.id) ? null : d.MEDIA.fileOf(business, req.params.id);
    if (!f) return res.status(404).end();
    res.set('X-Content-Type-Options', 'nosniff');
    res.set('Cache-Control', 'private, max-age=31536000, immutable');
    // A picture downloads as a JPEG, whatever it was saved as. If it can't be
    // changed, the picture itself is better than nothing.
    if (req.query.download && f.mime.startsWith('image/')) {
      const name = `${path.parse(f.name).name}.jpg`;
      if (f.mime === 'image/jpeg') res.attachment(name);
      else {
        try { const jpg = await toJpeg(f.path); return res.attachment(name).type('image/jpeg').send(jpg); } catch (err) { d.logLine('errors.log', `${new Date().toISOString()} jpeg download: ${err.message}`); res.attachment(f.name); }
      }
    } else if (req.query.download) res.attachment(f.name);
    res.type(f.mime).sendFile(f.path);
  });
  router.post('/media/upload', d.mediaRoute((b, body) => d.MEDIA.addUpload(b, body)));
  router.post('/media/images', d.mediaRoute((b, body) => d.MEDIA.generateImages(b, body)));
  router.post('/media/video/estimate', d.mediaRoute((b, body) => d.MEDIA.estimateVideo(b, body)));
  router.post('/media/video', d.mediaRoute((b, body) => d.MEDIA.startVideo(b, body)));
  // Shot plans: a clip the owner filmed for one shot, and joining the shots
  // (with their words burned in) into one video. Done here with ffmpeg; no
  // model and no paid service is called.
  router.post('/media/clip', d.mediaRoute((b, body) => d.MEDIA.addClip(b, body)));
  router.post('/media/join', d.mediaRoute((b, body) => d.MEDIA.joinShots(b, body)));
  // One idea, one 15-second video: words, voice, shots and joining, behind one
  // click. Only its AI shots cost money; the price is asked for first.
  router.post('/media/make-video/estimate', d.mediaRoute((b, body) => d.MEDIA.estimateMake(b, body)));
  router.post('/media/make-video', d.mediaRoute((b, body) => d.MEDIA.makeVideo(b, body)));
  router.post('/media/:id/check', d.mediaRoute((b, body, req) => d.MEDIA.setCheck(b, req.params.id, Boolean(body.ok))));
  router.post('/media/:id/cancel', d.mediaRoute((b, body, req) => d.MEDIA.cancelVideo(b, req.params.id)));
  router.post('/media/:id/delete', d.mediaRoute((b, body, req) => d.MEDIA.remove(b, req.params.id)));
  router.get('/files', d.mediaRoute((b) => ({ files: d.FILES.list(b) }), { write: false }));
  router.post('/files/upload', d.mediaRoute((b, body) => d.FILES.add(b, body)));
  router.post('/files/:id/delete', d.mediaRoute((b, body, req) => d.FILES.remove(b, req.params.id)));
  router.post('/onboard/files/upload', d.onboardFileRoute((body) => d.ONBOARD_FILES.add(d.ONBOARD_UPLOADS, body)));
  router.post('/onboard/files/:id/delete', d.onboardFileRoute((body, req) => d.ONBOARD_FILES.remove(d.ONBOARD_UPLOADS, req.params.id)));

  return router;
};
