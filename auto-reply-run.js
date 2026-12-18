// Runs auto-reply.js for one message: asks the AI once, lets the fixed rules
// decide, sends (or holds, hands over, gives the language tip) and keeps on
// the message what the AI read: language, what they asked, what they need,
// its sort (useful or not) and whether it fits the business.
// Everything the model may touch is words; sending is `send`, run by the
// server with the app's own executor and logged like any other send.
const fs = require('fs');
const path = require('path');
const { writeSafe } = require('./safe-write');
const AUTO = require('./auto-reply');

// Messages older than this are only read, never answered by AI.
const FRESH_MS = 24 * 3600 * 1000;
const appOf = (m) => (m.source === 'gmail' ? 'gmail' : ['whatsapp', 'instagram', 'messenger', 'test', 'comment'].includes(m.source) ? m.source : '');
const chatKey = (m) => `${m.source}:${m.replyTo || m.from || m.id}`;

function createAutoReplier({ root, clientsDir, inbox, library, brandOf, topicsOf, setTopic, ask, check, settingsOf, slaOf, paused, send, labelOf = (b) => b || 'the business', onRead = () => {}, log = () => {}, now = () => Date.now() }) {
  const fileFor = (b) => (b ? path.join(clientsDir, b, 'auto-chats.json') : path.join(root, 'memory', 'auto-chats.json'));
  const load = (b) => { try { return JSON.parse(fs.readFileSync(fileFor(b), 'utf8')) || {}; } catch (err) { return {}; } };
  function chat(b, key, change) {
    const all = load(b);
    if (change) {
      all[key] = { ...(all[key] || {}), ...change };
      fs.mkdirSync(path.dirname(fileFor(b)), { recursive: true });
      writeSafe(fileFor(b), `${JSON.stringify(all, null, 2)}\n`);
    }
    return all[key] || {};
  }

  const busy = new Set();
  async function handle(business, id, { test = false } = {}) {
    const m = inbox.get(business, id);
    const app = m ? appOf(m) : '';
    if (!m || !app || (m.auto && m.auto.state) || busy.has(`${business}|${id}`)) return m;
    busy.add(`${business}|${id}`);
    try {
      const key = chatKey(m);
      const all = inbox.list(business, { test: true });
      const history = all.filter((x) => x.id !== m.id && chatKey(x) === key && String(x.receivedAt) <= String(m.receivedAt))
        .slice(0, 5).reverse()
        .flatMap((x) => [{ who: 'Customer', text: x.text }, ...(x.auto && x.auto.text ? [{ who: 'Shop', text: x.auto.text }] : [])]);
      const facts = AUTO.factLines(library.get(business));
      const topics = topicsOf(business);
      let ai = null;
      try {
        ai = AUTO.parseAnswer(await ask(AUTO.buildPrompt({ message: m.text, history, facts, brand: brandOf(business), topics, business: labelOf(business) })));
      } catch (err) { log(`ask: ${err.message}`); }
      const fresh = test || now() - Date.parse(m.receivedAt) < FRESH_MS;
      const conf = settingsOf(business) || {};
      // Comments are answered by a person on the post itself (public).
      const on = test || (app !== 'comment' && Boolean(conf[app]) && fresh);
      const warnings = ai && ai.reply ? check(business, ai.reply, m.text) : [];
      const state = chat(business, key);
      const d = AUTO.decide({ ai, message: m.text, facts, warnings, chat: state, on, paused: !test && paused(), now: now() });

      const read = ai ? { language: ai.language === 'other' ? (ai.languageName || 'other') : ai.language, understood: ai.understood, needs: ai.needs, fit: ai.fit, fitWhy: ai.fitWhy, useful: ai.sort, kind: ai.kind } : {};
      const noise = m.source === 'comment' && ai && !AUTO.isUseful(ai.sort);
      if (ai && ai.topic && topics.includes(ai.topic) && !noise) { try { setTopic(business, m.id, ai.topic); } catch (err) { /* the owner's own pick wins */ } }

      let text = d.text || '';
      if (d.action === 'hold') text = AUTO.holdingNote(d.language || 'en', slaOf(business));
      const auto = { state: { send: 'sent', hold: 'held', wait: 'waiting', handoff: 'handoff', tip: 'tip', off: 'off', quiet: 'quiet', none: 'none' }[d.action] || 'off', reason: d.reason, draft: ai ? ai.reply : '', language: d.language || (ai && ai.language) || '', uses: ai ? ai.uses : [], at: new Date(now()).toISOString() };
      if (text && ['send', 'hold', 'handoff', 'tip'].includes(d.action)) {
        try {
          const out = await send(business, m, text, { test });
          auto.text = text;
          auto.result = out.result || '';
          if (out.actionId) auto.actionId = out.actionId;
          if (d.action === 'hold') chat(business, key, { heldAt: auto.at });
          if (d.action === 'tip') chat(business, key, { tippedAt: auto.at });
          if (d.action === 'handoff') chat(business, key, { handoff: true, handoffAt: auto.at });
        } catch (err) {
          auto.state = 'failed';
          auto.result = String(err.message || err).slice(0, 300);
          log(`send: ${auto.result}`);
        }
      }
      // A person still answers anything AI did not: its draft waits for them.
      // A comment that is only praise or noise needs no answer: Done.
      const status = ['sent', 'tip'].includes(auto.state) ? 'replied' : noise ? 'done' : auto.draft ? 'drafted' : m.status;
      const updated = inbox.update(business, m.id, { ...read, auto, status });
      onRead(business, updated);
      return updated;
    } finally {
      busy.delete(`${business}|${id}`);
    }
  }

  // A person takes a chat back from AI, or hands it back to AI.
  const setHandoff = (business, m, on) => chat(business, chatKey(m), { handoff: Boolean(on), handoffAt: new Date(now()).toISOString() });
  const chatOf = (business, m) => chat(business, chatKey(m));
  // Start again in the test chat: its chats forget the person and the notes.
  function clearTests(business) {
    const all = load(business);
    for (const k of Object.keys(all)) if (k.startsWith('test:')) delete all[k];
    fs.mkdirSync(path.dirname(fileFor(business)), { recursive: true });
    writeSafe(fileFor(business), `${JSON.stringify(all, null, 2)}\n`);
  }
  return { handle, setHandoff, chatOf, clearTests, chatKey, appOf };
}

module.exports = { createAutoReplier, appOf, chatKey, FRESH_MS };
