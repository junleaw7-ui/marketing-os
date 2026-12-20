// The steps of anything that goes out (a post, an email, a reply, an ad), as
// one table: where an approval can be, and the only moves between them.
// actions.js changes a status only through move() below, so a move that is
// not in the table is refused, wherever it is asked for. This is the state
// machine pattern of XState (github.com/statelyai/xstate, MIT) and of the
// interrupt-and-resume step in LangGraph, written as a plain table: nothing
// to install. (20 Dec 2026.)
//
//   pending ──approve──▶ running ──▶ done
//      │                    ├──▶ scheduled ──▶ published
//      │                    └──▶ failed
//      └──▶ rejected, expired, or failed (changed after it was prepared)
//   scheduled and failed: to each other, to published, or to cancelled.
//
// "Asked the owner" and "sent back" are marks on a pending approval, not
// steps: what would go out is the same, it only waits for another person.

const STEPS = {
  pending: 'Waiting for approval',
  running: 'Going out',
  done: 'Out',
  scheduled: 'Scheduled',
  published: 'Out',
  failed: 'Failed',
  rejected: 'Not approved',
  expired: 'Expired',
  cancelled: 'Cancelled',
};

// [from, to, why]. Every allowed move, and nothing else.
const MOVES = [
  ['pending', 'running', 'a person approved it'],
  ['pending', 'rejected', 'a person said no'],
  ['pending', 'expired', 'no decision in 72 hours'],
  ['pending', 'failed', 'it changed after it was prepared, so it was not run'],
  ['running', 'done', 'it went out'],
  ['running', 'scheduled', 'it waits for its set time'],
  ['running', 'failed', 'the app said no, or Marketing OS stopped half-way'],
  ['scheduled', 'scheduled', 'a new time, or it is going out now'],
  ['scheduled', 'published', 'it went out at its time'],
  ['scheduled', 'failed', 'the app said no, it missed its time, or Marketing OS stopped'],
  ['scheduled', 'cancelled', 'a person cancelled it'],
  ['failed', 'scheduled', 'a person tried again'],
  ['failed', 'published', 'it went out when tried again'],
  ['failed', 'failed', 'it failed again'],
  ['failed', 'cancelled', 'a person cancelled it'],
];

// Moves made after approval by the apps' own code (actions.update): only
// from these steps. Approve, reject and expiry happen in decide() alone.
const LATER_FROM = ['scheduled', 'failed'];

const ALLOWED = new Map(MOVES.map(([from, to, why]) => [`${from}>${to}`, why]));
const canMove = (from, to) => ALLOWED.has(`${from}>${to}`);
const nextOf = (from) => MOVES.filter((m) => m[0] === from).map((m) => m[1]);
const isEnd = (step) => Object.prototype.hasOwnProperty.call(STEPS, step) && nextOf(step).length === 0;

// Moves an approval to its next step, or says why it can't.
function move(item, to) {
  const from = item && item.status;
  if (!canMove(from, to)) {
    return { error: `This is ${STEPS[from] ? STEPS[from].toLowerCase() : 'unknown'} (${from}); it can't become ${to}.` };
  }
  item.status = to;
  return { ok: true };
}

module.exports = { STEPS, MOVES, LATER_FROM, canMove, nextOf, isEnd, move };
