// Posters and carousels (poster.js; the browser draws them in
// public/poster-editor.js). The server checks the price and the words, keeps
// the drawn pictures, and on the owner's click asks Claude for a carousel's
// slide words.
const express = require('express');
const POSTER = require('../poster');

module.exports = function posterRoutes(d) {
  const router = express.Router();
  let posters = null;
  const P = () => posters || (posters = POSTER.createPosters({ media: d.MEDIA, library: d.LIBRARY, brandCheck: d.brandCheck }));

  // What a poster may carry: the Shop's prices and the business's logo.
  router.get('/poster/parts', d.mediaRoute((b) => {
    const products = (d.LIBRARY.get(b).products || []).filter((p) => p.price).map((p) => ({ name: p.name, price: p.price }));
    return { products, aspects: POSTER.ASPECTS, maxSlides: POSTER.MAX_SLIDES };
  }, { write: false }));

  router.post('/media/poster', d.mediaRoute((b, body) => P().savePoster(b, body)));
  router.post('/media/carousel', d.mediaRoute((b, body) => P().saveCarousel(b, body)));

  // A carousel's slide words, written by Claude for one post, then checked
  // by fixed rules (readSlides). Nothing is saved: the owner edits them.
  router.post('/media/slides/write', d.mediaRoute((b, body) => {
    const count = Math.max(2, Math.min(POSTER.MAX_SLIDES, Number(body.count) || 5));
    const t = body.taskId ? d.PLANS.allTasks(b).find((x) => x.id === String(body.taskId)) : null;
    let words = '';
    try { words = t && t.draft ? String((d.readDraft(t.draft) || {}).body || '') : ''; } catch (err) { words = ''; }
    const topic = d.oneLine((t && t.topic) || body.topic || '', 200);
    if (!words && !topic) return { error: 'Write the post\'s words first, or say what the carousel is about.' };
    let context = '';
    try { context = d.businessContextFor(b); } catch (err) { context = ''; }
    const library = d.LIBRARY.promptBlock(b);
    const brand = d.brandOf(b);
    const ask = POSTER.buildSlidesAsk({ count, topic, words, brand, library, context, business: d.businessLabel(b) });
    const sources = [words, topic, brand, library].join(' ');
    return new Promise((resolve) => {
      d.runClaude(ask, { timeoutMs: d.MEDIA_PROMPT_MS }, (err, stdout) => {
        const slides = err ? null : POSTER.readSlides(stdout, { count, sources });
        d.logLine('invocations.log', `${new Date().toISOString()} carousel-slides ${b || 'marketing-os'} ${slides ? 'SUCCESS' : 'FAIL'}`);
        resolve(slides ? { slides } : { error: 'No slides came back this time. Try again in a moment.' });
      });
    });
  }));

  return router;
};
