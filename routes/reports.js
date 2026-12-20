// Past reports and Write a note (Insights): routes moved out of server.js on 20 Dec 2026, one file per
// area (an express.Router mounted where they were, so their order is the same).
// Shared state comes in `d`, read when a request arrives.
const express = require('express');
const { NOTE_SKILLS } = require('../dashboards');

module.exports = function reportsRoutes(d) {
  const router = express.Router();

  router.get('/insights', d.mediaRoute((b) => ({ reports: d.INSIGHTS.list(b), skills: d.INSIGHTS.INSIGHT_SKILLS }), { write: false }));
  router.get('/insights/card', d.mediaRoute((b, body, req) => d.INSIGHTS.cardData(b, req.query.file, req.query.i), { write: false }));

  // Write the note: the tab's skill explains the numbers on screen (only
  // those). Saved like any draft, so it also shows under Past reports.
  router.post('/dash/note', d.mediaRoute(async (b, body) => {
    const skillName = NOTE_SKILLS[body.tab];
    if (!skillName) return { error: 'Unknown tab.' };
    const q = d.rangeQuery(body);
    const v = body.tab === 'numbers' ? await d.DASH.numbers(b, q) : body.tab === 'customers' ? d.DASH.customers(b, q) : d.DASH.competitors(b, q);
    if (v.error) return v;
    const empty = body.tab === 'numbers' ? !v.posts.out.now && !v.messages.now && !v.enquiries.now && !v.sheets.some((s) => s.now)
      : body.tab === 'customers' ? !v.kpis.messages.now : !v.timeline.length;
    if (empty) return { error: 'There is nothing in this range to explain yet.' };
    const brief = `${d.DASH.noteBrief(body.tab, v)}`;
    return new Promise((resolve) => {
      d.runSkill({ skillName, brief, clientName: b }, (err, result) => {
        if (err) return resolve({ error: err.error });
        resolve({ output: result.output, filename: result.filename, skill: skillName, range: v.range.label });
      });
    });
  }));

  return router;
};
