// Today's US dollar rate in ringgit, for apps that state their smallest ad
// in US dollars (TikTok: more than USD 20 a day). Read once a day from a
// free public rate page (no key, nothing about the business is sent) and
// kept in actions/fx-rate.json. Until a rate has been read, an app's
// minimum is unknown and its check says so: no rate is ever guessed.
const fs = require('fs');
const path = require('path');
const { writeSafe } = require('./safe-write');

const DAY = 864e5;
const URL_USD = 'https://open.er-api.com/v6/latest/USD';

function createFxRate({ root, fetchImpl = (...a) => globalThis.fetch(...a), now = () => Date.now(), log = () => {} }) {
  const file = path.join(root, 'actions', 'fx-rate.json');
  let kept = null;
  try { kept = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (err) { /* none yet */ }
  let reading = null;

  // { rate, day } or null. A rate older than 3 days is not used.
  function usdToMyr() {
    if (!kept || !(kept.rate > 0) || now() - kept.at > 3 * DAY) return null;
    return { rate: kept.rate, day: new Date(kept.at + 8 * 3600e3).toISOString().slice(0, 10) };
  }

  async function refresh({ force = false } = {}) {
    if (!force && kept && now() - kept.at < DAY) return usdToMyr();
    if (reading) return reading;
    reading = (async () => {
      try {
        const res = await fetchImpl(URL_USD, { signal: AbortSignal.timeout(15000) });
        const data = await res.json();
        const rate = Number(data && data.rates && data.rates.MYR);
        if (!res.ok || !(rate > 1 && rate < 20)) throw new Error('no MYR rate in the answer');
        kept = { rate, at: now() };
        fs.mkdirSync(path.dirname(file), { recursive: true });
        writeSafe(file, `${JSON.stringify(kept, null, 2)}\n`);
      } catch (err) { log(`exchange rate: ${err.message}`); }
      return usdToMyr();
    })();
    try { return await reading; } finally { reading = null; }
  }

  // For the tests: a rate as if read today.
  const set = (rate) => { kept = { rate, at: now() }; };

  return { usdToMyr, refresh, set };
}

module.exports = { createFxRate };
