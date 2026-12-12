// Live updates: open dashboard pages hear when something changed for their
// business (a send approved, a message in, a post saved by a teammate), so
// the menu counts, the bell and Needs you catch up without a reload.
// Server-Sent Events; only a kind word goes out, never the data itself:
// the page asks the usual routes again, with its own sign-in and role.

const MAX_PAGES = 60;
const BEAT_MS = 25 * 1000;

function createLive({ now = Date.now } = {}) {
  const pages = new Set(); // { business, res }

  // GET /live?client=...: keeps the answer open and writes an event per change.
  function open(req, res, business) {
    if (pages.size >= MAX_PAGES) {
      // The oldest page gives way; it reconnects by itself.
      const first = pages.values().next().value;
      pages.delete(first);
      try { first.res.end(); } catch (err) { /* already gone */ }
    }
    res.set({ 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
    res.flushHeaders();
    res.write('retry: 5000\n\n');
    const page = { business, res };
    pages.add(page);
    const beat = setInterval(() => { try { res.write(`: ${now()}\n\n`); } catch (err) { /* closed */ } }, BEAT_MS);
    if (beat.unref) beat.unref();
    req.on('close', () => { clearInterval(beat); pages.delete(page); });
  }

  // business: '' for the root profile, '*' for every business.
  function tell(business, kind = 'change') {
    const word = String(kind).replace(/[^a-z-]/g, '').slice(0, 20) || 'change';
    for (const p of pages) {
      if (business !== '*' && p.business !== business) continue;
      try { p.res.write(`event: change\ndata: ${word}\n\n`); } catch (err) { pages.delete(p); }
    }
  }

  return { open, tell, size: () => pages.size };
}

module.exports = { createLive, MAX_PAGES };
