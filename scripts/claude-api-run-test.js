// The assistant through Claude's API on the online copy (claude-api-run.js),
// against a pretend client: attached photos go along, web search links come
// back like the claude program's, a paused search turn is continued.
// Nothing leaves this computer. Run: npm run test:claude-api-run
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createApiRunner, attachmentsIn } = require('../claude-api-run');

let passed = 0;
async function test(name, fn) {
  try { await fn(); passed += 1; console.log(`ok   ${name}`); } catch (err) { console.log(`FAIL ${name}\n     ${err.stack}`); process.exitCode = 1; }
}

function fakeClient(replies) {
  const sent = [];
  return {
    sent,
    beta: { messages: { stream: (body) => { sent.push(JSON.parse(JSON.stringify(body))); const r = replies.shift(); return { finalMessage: async () => r }; } } },
  };
}

(async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'mos-api-'));
  const dir = path.join(root, 'memory', 'files');
  fs.mkdirSync(dir, { recursive: true });
  const photo = path.join(dir, 'a1.jpg');
  fs.writeFileSync(photo, Buffer.from([0xff, 0xd8, 0xff, 1, 2]));
  fs.writeFileSync(path.join(dir, 'menu.pdf'), Buffer.from('%PDF-1.4'));
  const outside = path.join(os.tmpdir(), 'not-ours.png');
  fs.writeFileSync(outside, 'x');

  await test('attached photos and PDFs inside the server folder go along; others do not', async () => {
    const prompt = `1. "Shelf" (Photo): open it with the Read tool at ${photo}\n2. "Menu" (PDF): open it with the Read tool at ${path.join(dir, 'menu.pdf')}\n3. at ${outside}\n4. again ${photo}`;
    const got = attachmentsIn(prompt, root);
    assert.deepStrictEqual(got.map((b) => [b.type, b.source.media_type]), [['image', 'image/jpeg'], ['document', 'application/pdf']]);
  });

  await test('a draft: one request, the prompt last, refusal fallbacks on, no tools', async () => {
    const client = fakeClient([{ stop_reason: 'end_turn', content: [{ type: 'text', text: 'Caption: ' }, { type: 'text', text: 'Hello' }] }]);
    const out = await createApiRunner({ root, client }).run({ prompt: `Write it. Photo at ${photo}`, model: 'claude-sonnet-5-5' });
    assert.strictEqual(out.text, 'Caption: Hello');
    const body = client.sent[0];
    assert.strictEqual(body.model, 'claude-sonnet-5-5');
    assert.strictEqual(body.tools, undefined);
    assert.strictEqual(body.fallbacks, 'default');
    assert.deepStrictEqual(body.messages[0].content.map((b) => b.type), ['image', 'text']);
  });

  await test('a web search run: only web search, its links come back, a paused turn goes on', async () => {
    const client = fakeClient([
      { stop_reason: 'pause_turn', content: [{ type: 'server_tool_use', name: 'web_search' }, { type: 'web_search_tool_result', content: [{ title: 'Hair trend', url: 'https://news.example/trend' }] }] },
      { stop_reason: 'end_turn', content: [{ type: 'text', text: 'Trend: oiling. Seen at https://news.example/trend' }] },
    ]);
    const out = await createApiRunner({ root, client }).run({ prompt: 'Find trends', model: 'm', web: true });
    assert.deepStrictEqual(client.sent[0].tools, [{ type: 'web_search_20260318', name: 'web_search', max_uses: 6 }]);
    assert.strictEqual(client.sent.length, 2);
    assert.strictEqual(client.sent[1].messages[1].role, 'assistant');
    assert.deepStrictEqual(out.calls, [{ tool: 'WebSearch' }]);
    assert.match(out.outputs[0].text, /https:\/\/news\.example\/trend/);
    assert.match(out.text, /oiling/);
  });

  await test('a refusal is an error, not an empty draft', async () => {
    const client = fakeClient([{ stop_reason: 'refusal', content: [] }]);
    await assert.rejects(createApiRunner({ root, client }).run({ prompt: 'x', model: 'm' }), /would not write/);
  });

  console.log(`\n${passed} passed`);
})();
