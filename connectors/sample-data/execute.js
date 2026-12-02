// Executor for the Business records app (id: sample-data). Runs only from the
// server, only after the owner approves an action on the Outbox page.
// Sending a message appends it to the outbox file on this computer; this app
// has no connection to WhatsApp or email.
const fs = require('fs');
const path = require('path');

const OUTBOX = path.join(__dirname, 'data', 'demo-outbox.txt');

async function sendMessage(payload) {
  // Check the payload again; the proposal step is not trusted on its own.
  if (!['whatsapp', 'email'].includes(payload.channel)) throw new Error('Unknown channel.');
  if (!payload.message || payload.message.length > 2000) throw new Error('Message missing or too long.');
  const entry = `--- ${new Date().toISOString()} | ${payload.channel} | to: ${payload.audience}\n${payload.message}\n`;
  fs.appendFileSync(OUTBOX, entry);
  return `${payload.channel === 'email' ? 'Email' : 'WhatsApp message'} saved to the outbox file on this computer.`;
}

const ACTIONS = {
  send_message: sendMessage,
  // Actions prepared before the rename still run.
  send_demo_message: sendMessage,
};

module.exports = {
  actions: Object.keys(ACTIONS),
  async run(action) {
    const fn = ACTIONS[action.action];
    if (!fn) throw new Error(`This app can't run "${action.action}".`);
    return fn(action.payload);
  },
};
