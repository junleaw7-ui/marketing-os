// Ads: routes moved out of server.js on 20 Dec 2026, one file per
// area (an express.Router mounted where they were, so their order is the same).
// Shared state comes in `d`, read when a request arrives.
const express = require('express');

module.exports = function adsRoutes(d) {
  const router = express.Router();

  /* ---------- Ad results (Results page) ---------- */
  // Read only and advice only: nothing here can change an ad or a budget.

  function adsBusiness(value) {
    const business = typeof value === 'string' ? value : '';
    return d.isKnownBusiness(business) ? business : null;
  }

  router.get('/ads/results', async (req, res) => {
    const business = adsBusiness(req.query.client);
    if (business === null) return res.status(400).json({ error: 'Unknown business.' });
    try {
      const str = (v) => (typeof v === 'string' ? v : '');
      const out = await d.ADS.results(business, {
        period: str(req.query.period), since: str(req.query.since), until: str(req.query.until),
        compare: str(req.query.compare), cSince: str(req.query.cSince), cUntil: str(req.query.cUntil),
      });
      if (out.error) return res.status(400).json(out);
      res.json(out);
    } catch (err) {
      d.logLine('errors.log', `[${new Date().toISOString()}] [ads results] ${err.message}`);
      res.status(502).json({ error: err.message });
    }
  });

  router.get('/ads/suggest', async (req, res) => {
    const business = adsBusiness(req.query.client);
    if (business === null) return res.status(400).json({ error: 'Unknown business.' });
    try {
      const out = await d.ADS.suggest(business, String(req.query.goal || ''), req.query.wanted);
      if (out.error) return res.status(400).json(out);
      res.json(out);
    } catch (err) { res.status(502).json({ error: err.message }); }
  });

  router.put('/ads/targets', (req, res) => {
    const { clientName, monthlyBudget, roas, costPer } = req.body || {};
    const business = adsBusiness(clientName);
    if (business === null) return res.status(400).json({ error: 'Unknown business.' });
    res.json({ settings: d.ADS.saveTargets(business, { monthlyBudget, roas, costPer }) });
  });

  router.post('/ads/sales', (req, res) => {
    const { clientName, week, amount, channel, note } = req.body || {};
    const business = adsBusiness(clientName);
    if (business === null) return res.status(400).json({ error: 'Unknown business.' });
    const out = d.ADS.addSale(business, { week, amount, channel, note });
    if (out.error) return res.status(400).json(out);
    res.json(out);
  });

  // Approve copying a working campaign: saved as a note only. The owner makes
  // the copy with Duplicate in Ads Manager; the server never writes to Meta.
  router.post('/ads/approve', (req, res) => {
    const { clientName, campaignId, name } = req.body || {};
    const business = adsBusiness(clientName);
    if (business === null) return res.status(400).json({ error: 'Unknown business.' });
    const out = d.ADS.approveCampaign(business, { campaignId, name });
    if (out.error) return res.status(400).json(out);
    d.logLine('connectors.log', `[${new Date().toISOString()}] [ads approve] ${business || 'marketing-os'} approved copying campaign ${campaignId} (owner duplicates it in Ads Manager)`);
    res.json(out);
  });

  router.delete('/ads/sales/:id', (req, res) => {
    const business = adsBusiness(req.query.client);
    if (business === null) return res.status(400).json({ error: 'Unknown business.' });
    const out = d.ADS.removeSale(business, String(req.params.id || ''));
    if (out.error) return res.status(404).json(out);
    res.json(out);
  });

  /* ---------- Advertise: a published post shown to more people (owner only, no model) ---------- */
  router.get('/boosts', d.mediaRoute(async (b) => { await d.BOOSTS.sync(); return { status: d.BOOSTS.status(b), ads: d.BOOSTS.list(b) }; }, { write: false }));
  router.get('/boosts/posts', d.mediaRoute((b) => d.BOOSTS.posts(b), { write: false }));
  // The Check step: saves a waiting action. Nothing is made at Meta yet.
  router.post('/boosts/prepare', d.mediaRoute((b, body, req) => inCampaign(b, body, req, () => d.BOOSTS.prepare(b, body))));
  router.put('/boosts/limits', d.mediaRoute((b, body) => d.BOOSTS.saveLimits(b, body)));

  /* ---------- One pot for every app's ads (owner sets, no model) ---------- */
  // GET: the pot, each app's cap, most for one ad, Test or Real and what is
  // left. A missing dollar rate is read now (TikTok's minimum needs it).
  router.get('/ad-budget', d.mediaRoute(async (b) => {
    if (!d.FX.usdToMyr() && !d.PREVIEW && !d.ONLINE) await d.FX.refresh().catch(() => {});
    return { budget: d.AD_BUDGET.status(b), paused: d.actionsPaused(), guided: d.APP_ADS.GUIDED };
  }, { write: false }));
  router.put('/ad-budget', d.mediaRoute((b, body) => d.AD_BUDGET.save(b, body)));

  /* ---------- TikTok, YouTube and guided ads (after a person's Approve) ---------- */
  router.get('/app-ads', d.mediaRoute(async (b) => { await d.APP_ADS.sync(); return { ads: d.APP_ADS.list(b) }; }, { write: false }));
  router.post('/app-ads/prepare', d.mediaRoute(async (b, body, req) => {
    if (body.app === 'tiktok' && !d.FX.usdToMyr()) await d.FX.refresh().catch(() => {});
    return inCampaign(b, body, req, () => d.APP_ADS.prepare(b, body));
  }));
  // An ad goes in a campaign: the one picked (body.campaign) or a new one
  // (body.newCampaign), with room for its money. The campaign is made only when
  // the ad's check went through.
  async function inCampaign(b, body, req, prepare) {
    const fresh = body.newCampaign && typeof body.newCampaign === 'object' ? body.newCampaign : null;
    const totalSen = Math.round((Number(String(body.total || '').replace(/[^\d.]/g, '')) || 0) * 100);
    let made = null;
    if (fresh) {
      if (Math.round((Number(String(fresh.total || '').replace(/[^\d.]/g, '')) || 0) * 100) < totalSen) return { error: 'The campaign\'s money must cover this ad at least.' };
      const c = d.AD_CAMPAIGNS.create(b, fresh, d.memberName(req));
      if (c.error) return c;
      made = c.campaign;
    }
    const id = made ? made.id : String(body.campaign || '');
    const why = d.AD_CAMPAIGNS.room(b, id, totalSen, d.allAds(b), d.ACTIONS.list(b));
    if (why) { if (made) d.AD_CAMPAIGNS.remove(b, made.id); return { error: why }; }
    const out = await prepare();
    if (out.error) { if (made) d.AD_CAMPAIGNS.remove(b, made.id); return out; }
    d.AD_CAMPAIGNS.attach(b, id, out.action.id);
    return { ...out, campaign: id, action: d.actionView(d.ACTIONS.claim(out.action.id, d.who(req)) || out.action) };
  }
  router.get('/ad-campaigns', d.mediaRoute(async (b) => {
    await Promise.all([d.BOOSTS.sync().catch(() => {}), d.APP_ADS.sync().catch(() => {})]);
    return { campaigns: d.AD_CAMPAIGNS.summarize(b, d.allAds(b), d.ACTIONS.list(b)), goals: d.AD_CAMPAIGNS.GOALS };
  }, { write: false }));
  router.post('/ad-campaigns/:id/add-money', d.mediaRoute((b, body, req) => {
    const out = d.AD_CAMPAIGNS.addMoney(b, req.params.id, body.amount);
    if (!out.error) d.logLine('actions.log', JSON.stringify({ time: new Date().toISOString(), event: `added money to ad campaign ${out.campaign.name}`, business: b || 'root', by: d.who(req), summary: `+RM ${body.amount}` }));
    return out.error ? out : { ok: true };
  }));
  // Stop: every ad in it that Marketing OS runs is stopped; guided ones are
  // stopped by the person in the app (the answer says which).
  router.post('/ad-campaigns/:id/stop', d.mediaRoute(async (b, body, req) => {
    const c = d.AD_CAMPAIGNS.find(b, req.params.id);
    if (!c) return { error: 'That campaign is not here.' };
    const ads = d.allAds(b).filter((a) => c.actions.includes(a.action));
    const left = [];
    for (const a of ads) {
      if (!a.canStop) { if (a.way === 'guided' && ['opened', 'running'].includes(a.state)) left.push(a.app); continue; }
      // eslint-disable-next-line no-await-in-loop
      const r = a.app === 'meta' ? await d.BOOSTS.stop(b, a.id, d.who(req)) : await d.APP_ADS.stop(b, a.id, d.who(req));
      if (r && r.error) left.push(a.app);
    }
    d.AD_CAMPAIGNS.markStopped(b, c.id);
    return { ok: true, left: [...new Set(left)] };
  }));
  router.post('/app-ads/:id/put-in', d.mediaRoute((b, body, req) => d.APP_ADS.putIn(b, req.params.id, body.amount, d.who(req))));
  router.post('/app-ads/:id/ended', d.mediaRoute((b, body, req) => d.APP_ADS.ended(b, req.params.id, body.spent, d.who(req))));
  router.post('/app-ads/:id/stop', d.mediaRoute((b, body, req) => d.APP_ADS.stop(b, req.params.id, d.who(req))));

  return router;
};
