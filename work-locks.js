// Two people on one business at the same time (19 Dec 2026, a tester's
// question): what happens when both ask the AI at once, or both change the
// same post?
//
// 1. A waiting line for AI runs (createQueue). Every draft, reply, plan or
//    note starts its own `claude` program. With no limit, ten at once slow
//    the computer down and some fail; here at most `max` run together and
//    the rest wait their turn, in order. Nothing is refused and nothing is
//    run twice.
// 2. One person on a post at a time (createLocks, the owner's choice). The
//    first to open a post holds it while their page says they are still
//    there (every 30 seconds); anyone else sees "Aina is editing this post"
//    and can read it but not change it. The hold ends 2 minutes after the
//    last sign of them, or at once when they close it.
// Both are kept in memory: a restart frees every hold and empties the line,
// which is what should happen.

function createQueue({ max = 3 } = {}) {
  let running = 0;
  const waiting = [];
  const limit = () => Math.max(1, Number(typeof max === 'function' ? max() : max) || 1);

  function next() {
    while (running < limit() && waiting.length) {
      const job = waiting.shift();
      running += 1;
      let released = false;
      const release = () => {
        if (released) return;
        released = true;
        running -= 1;
        setImmediate(next);
      };
      try { job(release); } catch (err) { release(); }
    }
  }

  // job(release): starts the work and calls release() once it is over.
  // onWait(n): told how many are ahead when it has to wait.
  function run(job, { onWait } = {}) {
    const ahead = running >= limit() ? waiting.length + 1 : 0;
    waiting.push(job);
    if (ahead && onWait) { try { onWait(ahead); } catch (err) { /* only a label */ } }
    next();
  }

  return { run, stats: () => ({ running, waiting: waiting.length, max: limit() }) };
}

const HOLD_MS = 2 * 60 * 1000;

function createLocks({ holdMs = HOLD_MS, now = Date.now } = {}) {
  const held = new Map(); // `${business}|${id}` -> { by, name, at }
  const key = (business, id) => `${business || ''}|${id}`;
  const live = (k) => {
    const h = held.get(k);
    if (h && now() - h.at > holdMs) { held.delete(k); return null; }
    return h || null;
  };

  // by: the person's id; name: what others see. Returns { ok } or
  // { ok: false, name } when someone else holds it.
  function take(business, id, by, name) {
    if (!by) return { ok: true };
    const k = key(business, id);
    const h = live(k);
    if (h && h.by !== by) return { ok: false, name: h.name, since: h.since };
    held.set(k, { by, name: String(name || 'Someone').slice(0, 60), at: now(), since: h ? h.since : now() });
    return { ok: true };
  }
  function free(business, id, by) {
    const k = key(business, id);
    const h = live(k);
    if (h && h.by === by) held.delete(k);
  }
  // Who else holds it ('' when nobody, or the asker themselves).
  function holder(business, id, by) {
    const h = live(key(business, id));
    return h && h.by !== by ? h.name : '';
  }
  return { take, free, holder };
}

module.exports = { createQueue, createLocks, HOLD_MS };
