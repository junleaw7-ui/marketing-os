// Email posts that go out at a time the owner picked. The owner approves the
// exact subject, words and group on the post; the server (never the model)
// sends it when its time comes, like the Facebook and Instagram publisher:
// not while paused, and a post more than 6 hours late is marked failed.
//
// People who said STOP, or whose "agreed" was taken off, after the approval
// are left out when it goes.
const NOW_WINDOW_MS = 2 * 60 * 1000;
const MAX_AHEAD_MS = 90 * 24 * 3600 * 1000;
const LATE_MS = 6 * 3600 * 1000;

const isEmailPost = (a) => Boolean(a) && a.connector === 'gmail' && a.action === 'send_email_post';
const localTime = (iso) => `${new Date(iso).toLocaleString('en-MY', { timeZone: 'Asia/Kuala_Lumpur', dateStyle: 'full', timeStyle: 'short' })} (Malaysia time)`;

// run(action): the Gmail executor. allowed(business): the emails that may
// get updates right now. ready(business): whether Gmail is on.
function createEmailPosts({ actions, run, allowed, ready = () => true, paused = () => false, now = () => Date.now() }) {
  function checkTime(value) {
    const when = Date.parse(value);
    if (!Number.isFinite(when)) return { error: 'Pick a date and time.' };
    if (when < now() + NOW_WINDOW_MS) return { error: 'Pick a time at least 2 minutes from now, or choose Now.' };
    if (when > now() + MAX_AHEAD_MS) return { error: 'Pick a time within the next 90 days.' };
    return { iso: new Date(when).toISOString() };
  }

  // Run on approval: sends now, or waits for its time.
  function approved(item) {
    const at = item.payload && item.payload.scheduledAt;
    if (at && Date.parse(at) > now()) return { status: 'scheduled', result: `Will send on ${localTime(at)}.` };
    return run({ ...item, payload: stillAllowed(item) });
  }

  // Now or at a time (24 Dec 2026): anyone who said STOP since it was
  // prepared is left out.
  function stillAllowed(item) {
    const may = new Set(allowed(item.business || '').map((e) => String(e).toLowerCase()));
    const to = (item.payload.to || []).filter((e) => may.has(String(e).toLowerCase()));
    if (!to.length) throw new Error('Nobody in this group may get updates any more.');
    return { ...item.payload, to };
  }

  async function send(item) {
    if (!ready(item.business || '')) throw new Error('Gmail is switched off for this business.');
    const payload = stillAllowed(item);
    // Marked first: if the server stops half-way, it is never sent twice.
    actions.update(item.id, 'failed', { by: 'Marketing OS', event: 'sending', payload, result: 'Stopped while sending. Check your Gmail Sent folder before trying again.' });
    try {
      const result = await run({ ...item, payload });
      return actions.update(item.id, 'published', { by: 'Marketing OS', result });
    } catch (err) {
      return actions.update(item.id, 'failed', { by: 'Marketing OS', result: `Not sent: ${err.message}` });
    }
  }

  let busy = false;
  async function tick() {
    if (busy || paused()) return;
    busy = true;
    try {
      const due = actions.list().filter((a) => isEmailPost(a) && a.status === 'scheduled' && Date.parse(a.payload.scheduledAt) <= now());
      for (const a of due) {
        if (paused()) return;
        if (Date.parse(a.payload.scheduledAt) < now() - LATE_MS) {
          actions.update(a.id, 'failed', { by: 'Marketing OS', result: 'Missed its time: Marketing OS was not running then. Pick a new time to send it.' });
          continue;
        }
        try { await send(a); } catch (err) { actions.update(a.id, 'failed', { by: 'Marketing OS', result: `Not sent: ${err.message}` }); } // eslint-disable-line no-await-in-loop
      }
    } finally { busy = false; }
  }

  function reschedule(item, scheduledAt, by) {
    const t = checkTime(scheduledAt);
    if (t.error) return t;
    return actions.update(item.id, 'scheduled', { by, event: 'rescheduled', result: `Will send on ${localTime(t.iso)}.`, payload: { ...item.payload, scheduledAt: t.iso } });
  }
  const cancel = (item, by) => actions.update(item.id, 'cancelled', { by, event: 'cancelled', result: 'Cancelled by the owner. Nothing will be sent.' });

  return { checkTime, approved, tick, reschedule, cancel };
}

module.exports = { createEmailPosts, isEmailPost, localTime };
