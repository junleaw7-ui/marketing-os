// Executor for the Sample data (demo) app. Runs only from the server, only
// after the owner approves an action on the Approvals page. "Sending" a demo
// message appends it to a local outbox file; it never reaches a person.
const fs = require('fs');
const path = require('path');

const OUTBOX = path.join(__dirname, 'data', 'demo-outbox.txt');

const ACTIONS = {
  async send_demo_message(payload) {
    // Check the payload again; the proposal step is not trusted on its own.
    if (!['whatsapp', 'email'].includes(payload.channel)) throw new Error('Unknown channel.');
    if (!payload.message || payload.message.length > 2000) throw new Error('Message missing or too long.');
    const entry = `--- ${new Date().toISOString()} | ${payload.channel} | to: ${payload.audience}\n${payload.message}\n`;
    fs.appendFileSync(OUTBOX, entry);
    return `Demo ${payload.channel} message written to the local demo outbox (connectors/sample-data/data/demo-outbox.txt). No real person received it.`;
  },
};

module.exports = {
  actions: Object.keys(ACTIONS),
  async run(action) {
    const fn = ACTIONS[action.action];
    if (!fn) throw new Error(`This app can't run "${action.action}".`);
    return fn(action.payload);
  },
};
