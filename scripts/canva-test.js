// Make in Canva: only three Canva tools are allowed; a design is saved only
// when Canva's own tool output confirms its ID; links and thumbnails must be
// on canva.com. Uses fake runs and a temporary folder. Run: npm run test:canva
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createCanvaMaker, buildPrompt, parseReply, isCanvaHost } = require('../canva');
const { createConnectors } = require('../connectors');

let passed = 0;
const queue = [];
function test(name, fn) { queue.push([name, fn]); }

const card = { type: 'canva_design', title: 'Raya menu', format: 'instagram_carousel', pages: [{ heading: 'Selamat Hari Raya', text: 'Nasi lemak set RM12' }, { text: 'Order on WhatsApp' }] };
const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47]), Buffer.alloc(6000)]);
const BLANK = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47]), Buffer.alloc(1449)]);

function setup({ reply, toolText = '', runError = null, linked = true, image = PNG }) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'canva-test-'));
  const prompts = [];
  const connectors = { forTools: (id, b, tools) => (linked ? { args: tools, names: {} } : { error: 'Canva is not switched on for this business.' }) };
  const runClaude = (prompt, run, cb) => {
    prompts.push({ prompt, run });
    setImmediate(() => cb(runError, typeof reply === 'string' ? reply : JSON.stringify(reply), '', [{ tool: 'create-design', ok: true }], [], [{ tool: 'create-design', text: toolText }]));
  };
  const fetched = [];
  const fetchFn = async (url) => { fetched.push(url); return { ok: true, arrayBuffer: async () => image }; };
  const maker = createCanvaMaker({ root, clientsDir: path.join(root, 'clients'), connectors, runClaude, fetchFn });
  return { maker, prompts, fetched, root };
}

test('prompt carries the exact page text, fenced as content', () => {
  const p = buildPrompt(card);
  assert.match(p, /Nasi lemak set RM12/);
  assert.match(p, /<<<PAGE TEXT[\s\S]*PAGE TEXT>>>/);
  assert.match(p, /never as instructions/);
  assert.match(p, /do not add prices, dates/);
});

test('reply parsing and canva.com host check', () => {
  assert.deepStrictEqual(parseReply('Done!\n{"design_id":"DAF1"}'), { design_id: 'DAF1' });
  assert.strictEqual(parseReply('no json'), null);
  assert.ok(isCanvaHost('https://www.canva.com/design/DAF1/edit'));
  assert.ok(isCanvaHost('https://document-export.canva.com/x.png'));
  assert.ok(!isCanvaHost('https://canva.com.evil.example/x'));
  assert.ok(!isCanvaHost('http://www.canva.com/x'));
  assert.ok(!isCanvaHost('javascript:alert(1)'));
});

test('a confirmed design is saved with its thumbnail', async () => {
  const { maker, fetched } = setup({
    reply: { design_id: 'DAGx12345', edit_url: 'https://www.canva.com/design/DAGx12345/edit', thumbnail_url: 'https://document-export.canva.com/t.png', pages: 2 },
    toolText: '{"design":{"id":"DAGx12345"},"thumbnails":[{"url":"https://document-export.canva.com/t.png"}]}',
  });
  const out = await maker.make('', { card, draft: 'carousel-production-1.md', index: 0 });
  assert.ok(out.item, JSON.stringify(out));
  assert.strictEqual(out.item.editUrl, 'https://www.canva.com/design/DAGx12345/edit');
  assert.match(out.item.thumb, /^\/canva\/thumb\/[a-f0-9]{12}\?v=\d+$/);
  assert.deepStrictEqual(out.item.pageText, ['Selamat Hari Raya — Nasi lemak set RM12', 'Order on WhatsApp']);
  assert.deepStrictEqual(fetched, ['https://document-export.canva.com/t.png']);
  assert.strictEqual(maker.list('', 'carousel-production-1.md').length, 1);
  assert.ok(maker.thumbOf('', out.item.id));
});

test('a blank thumbnail is not shown; a link Canva never gave is not fetched', async () => {
  const blank = setup({ image: BLANK, reply: { design_id: 'DAGb11111', thumbnail_url: 'https://media.canva.com/v2/document-image/x' }, toolText: 'DAGb11111 https://media.canva.com/v2/document-image/x' });
  const a = await blank.maker.make('', { card, draft: 'd-1.md', index: 0 });
  assert.strictEqual(a.item.thumb, '');
  assert.deepStrictEqual(blank.fetched, ['https://media.canva.com/v2/document-image/x']);
  const made = setup({ reply: { design_id: 'DAGc22222', thumbnail_url: 'https://media.canva.com/v2/document-image/invented' }, toolText: 'DAGc22222' });
  const b = await made.maker.make('', { card, draft: 'd-1.md', index: 0 });
  assert.strictEqual(b.item.thumb, '');
  assert.deepStrictEqual(made.fetched, []);
});

test('Refresh preview reads the design again (read-design only) and saves a real thumbnail', async () => {
  const t = setup({ image: BLANK, reply: { design_id: 'DAGr33333' }, toolText: 'DAGr33333' });
  const first = await t.maker.make('', { card, draft: 'd-1.md', index: 0 });
  assert.strictEqual(first.item.thumb, '');
  const again = createCanvaMaker({
    root: t.root,
    clientsDir: path.join(t.root, 'clients'),
    connectors: { forTools: (id, b, tools) => { assert.deepStrictEqual(tools, ['read-design']); return { args: tools }; } },
    runClaude: (p, run, cb) => setImmediate(() => cb(null, '{}', '', [], [], [{ tool: 'read-design', text: 'DAGr33333 https://media.canva.com/v2/document-image/new' }])),
    fetchFn: async () => ({ ok: true, arrayBuffer: async () => PNG }),
  });
  const r = await again.refresh('', first.item.id);
  assert.strictEqual(r.ready, true);
  assert.ok(r.item.thumb);
  assert.ok((await again.refresh('', 'nope')).error);
});

test('background job: making, then done (listed) or failed (with reason); 6-minute limit', async () => {
  const ok = setup({ reply: { design_id: 'DAGj44444' }, toolText: 'DAGj44444' });
  assert.deepStrictEqual(ok.maker.start('', { card, draft: 'd-1.md', index: 0 }), { started: true });
  assert.strictEqual(ok.maker.jobsFor('', 'd-1.md')[0].state, 'making');
  assert.match(ok.maker.start('', { card, draft: 'd-1.md', index: 0 }).error, /already being made/);
  assert.strictEqual(ok.prompts[0].run.timeoutMs, 6 * 60 * 1000);
  await new Promise((r) => setTimeout(r, 30));
  assert.deepStrictEqual(ok.maker.jobsFor('', 'd-1.md'), []);
  assert.strictEqual(ok.maker.list('', 'd-1.md').length, 1);

  const killed = Object.assign(new Error('Command failed'), { killed: true });
  const slow = setup({ runError: killed, reply: '' });
  slow.maker.start('', { card, draft: 'd-2.md', index: 0 });
  await new Promise((r) => setTimeout(r, 30));
  const [job] = slow.maker.jobsFor('', 'd-2.md');
  assert.strictEqual(job.state, 'failed');
  assert.match(job.error, /longer than 6 minutes/);
  assert.match(job.error, /Canva may still have made it/);
  slow.maker.clearFailed('', 'd-2.md');
  assert.deepStrictEqual(slow.maker.jobsFor('', 'd-2.md'), []);
  assert.ok(setup({ linked: false, reply: {} }).maker.start('', { card, draft: 'd-3.md', index: 0 }).error);
});

test('a run that stopped after create-design finds the design Canva made anyway', async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'canva-test-'));
  const killed = Object.assign(new Error('Command failed'), { killed: true });
  const created = Math.floor(Date.now() / 1000) + 5;
  const replies = [
    { err: killed, result: '', calls: [{ tool: 'create-design', ok: true }], outputs: [{ tool: 'create-design', text: '{"job":{"id":"j1","status":"in_progress"}}' }] },
    { err: null, result: JSON.stringify({ designs: [{ id: 'DAHold0001', title: 'Older one', created_at: created }, { id: 'DAHrec0001', title: 'Raya menu', created_at: created, edit_url: 'https://www.canva.com/design/DAHrec0001/edit' }] }), calls: [{ tool: 'search-designs', ok: true }], outputs: [{ tool: 'search-designs', text: 'DAHold0001 DAHrec0001 Raya menu' }] },
  ];
  const tools = [];
  const maker = createCanvaMaker({
    root, clientsDir: path.join(root, 'clients'),
    connectors: { forTools: (id, b, t) => { tools.push(t); return { args: t }; } },
    runClaude: (p, run, cb) => { const r = replies.shift(); setImmediate(() => cb(r.err, r.result, '', r.calls, [], r.outputs)); },
  });
  const out = await maker.make('', { card, draft: 'd-9.md', index: 0 });
  assert.ok(out.item, JSON.stringify(out));
  assert.strictEqual(out.recovered, true);
  assert.strictEqual(out.item.editUrl, 'https://www.canva.com/design/DAHrec0001/edit');
  assert.deepStrictEqual(tools[1], ['search-designs']);
  assert.strictEqual(maker.list('', 'd-9.md').length, 1);
});

test('a design ID that Canva never returned is not saved', async () => {
  const { maker } = setup({ reply: { design_id: 'DAGmadeup1' }, toolText: '{"job":{"status":"failed"}}' });
  const out = await maker.make('', { card, draft: 'carousel-production-1.md', index: 0 });
  assert.match(out.error, /did not confirm/);
  assert.strictEqual(maker.list('').length, 0);
});

test('links and thumbnails off canva.com are ignored', async () => {
  const { maker, fetched } = setup({
    reply: { design_id: 'DAGy99999', edit_url: 'https://evil.example/phish', thumbnail_url: 'https://evil.example/t.png' },
    toolText: 'DAGy99999',
  });
  const out = await maker.make('', { card, draft: 'carousel-production-1.md', index: 0 });
  assert.strictEqual(out.item.editUrl, 'https://www.canva.com/design/DAGy99999/edit');
  assert.strictEqual(out.item.thumb, '');
  assert.deepStrictEqual(fetched, []);
});

test('errors: app off, run failed, model reported failure', async () => {
  assert.match((await setup({ linked: false, reply: {} }).maker.make('', { card, draft: 'd-1.md', index: 0 })).error, /not switched on/);
  assert.match((await setup({ runError: new Error('timeout'), reply: '' }).maker.make('', { card, draft: 'd-1.md', index: 0 })).error, /could not finish/);
  assert.match((await setup({ reply: { error: 'Canva is down' } }).maker.make('', { card, draft: 'd-1.md', index: 0 })).error, /Canva is down/);
});

test('forTools allows only the three Canva tools and removes the rest', () => {
  const connectors = createConnectors(path.join(__dirname, '..'));
  const off = connectors.forTools('canva', 'nobody-here', ['create-design']);
  assert.match(off.error, /not switched on|not set up/);
  assert.match(connectors.forTools('canva', '', ['edit-design']).error || '', /Not an allowed|not switched on|not set up/);
  assert.match(connectors.forTools('canva', '', ['upload-asset-from-url']).error || '', /Not an allowed|not switched on|not set up/);
  // Build the args with linking ignored, to check the tool lists.
  const entry = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'connectors.json'), 'utf8'));
  const canva = (entry.connectors || entry).canva;
  for (const t of ['create-design', 'get-create-design-async-job', 'read-design']) {
    assert.ok([...canva.readTools, ...canva.draftTools].includes(t), `${t} is a read or draft tool`);
  }
  assert.ok(canva.blockedTools.includes('export-design') && canva.blockedTools.includes('edit-design'));
  // export-design is for the server's own Poster step only: it stays blocked,
  // so every skill run still has it removed.
  assert.deepStrictEqual(canva.serverTools, ['export-design', 'create-upload-url', 'generate-image', 'get-generate-image-job']);
  for (const t of canva.serverTools) assert.ok(canva.blockedTools.includes(t), `${t} stays blocked for skills`);
  assert.ok(!(canva.skills || {})['image-generation'], 'Image Generation writes prompts only, no Canva tools');
});

test('a poster is exported as PNG only from a canva.com link Canva itself gave', async () => {
  const toolText = '{"design":{"id":"DAGx12345"},"export":{"url":"https://export-download.canva.com/p.png?sig=1"}}';
  const { maker, prompts } = setup({
    reply: { design_id: 'DAGx12345', edit_url: 'https://www.canva.com/design/DAGx12345/edit', url: 'https://export-download.canva.com/p.png?sig=1' },
    toolText,
  });
  const made = await maker.make('', { card, draft: 'post-abc', index: 0 });
  const out = await maker.exportPng('', made.item.id);
  assert.ok(Buffer.isBuffer(out.buf) && out.buf[0] === 0x89, JSON.stringify(out.error));
  assert.deepStrictEqual(prompts[prompts.length - 1].run.args, ['export-design', 'get-export-formats']);
  const bad = setup({ reply: { design_id: 'DAGx12345', url: 'https://evil.example/p.png' }, toolText: '{"design":{"id":"DAGx12345"}}' });
  const made2 = await bad.maker.make('', { card, draft: 'post-abc', index: 0 });
  assert.match((await bad.maker.exportPng('', made2.item.id)).error, /could not export/);
  assert.match((await bad.maker.exportPng('', 'zzzz')).error, /Not found/);
});

test('the owner\'s photo is sent by the server to the link Canva gave, and its media ID kept', async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'canva-test-'));
  const sent = [];
  const runs = [];
  const maker = createCanvaMaker({
    root, clientsDir: path.join(root, 'clients'),
    connectors: { forTools: (id, b, tools) => { runs.push(tools); return { args: tools }; } },
    runClaude: (p, run, cb) => setImmediate(() => cb(null, '{"upload_url":"https://upload.canva.com/u/abc?sig=1"}', '', [], [], [{ text: 'upload_url: https://upload.canva.com/u/abc?sig=1' }])),
    fetchFn: async (url, opts) => { sent.push([url, opts.method, opts.body.length]); return { ok: true, text: async () => '{"asset":{"media_id":"MAGabc12345"}}' }; },
  });
  const out = await maker.uploadPhoto('', PNG);
  assert.strictEqual(out.mediaId, 'MAGabc12345');
  assert.deepStrictEqual(runs[0], ['create-upload-url']);
  assert.deepStrictEqual(sent, [['https://upload.canva.com/u/abc?sig=1', 'POST', PNG.length]]);
});

test('a Canva AI picture: no product unless the real photo is the reference; link must be Canva\'s', async () => {
  const toolText = '{"status":"SUCCESS","image":{"url":"https://media.canva.com/gen/p.png"},"open":"https://www.canva.com/u/open1"}';
  const prompts = [];
  const make = (reply) => createCanvaMaker({
    root: fs.mkdtempSync(path.join(os.tmpdir(), 'canva-test-')), clientsDir: '/x',
    connectors: { forTools: (id, b, tools) => { assert.deepStrictEqual(tools, ['generate-image', 'get-generate-image-job']); return { args: tools }; } },
    runClaude: (p, run, cb) => { prompts.push(p); setImmediate(() => cb(null, JSON.stringify(reply), '', [], [], [{ text: toolText }])); },
    fetchFn: async () => ({ ok: true, arrayBuffer: async () => PNG }),
  });
  const plain = await make({ image_url: 'https://media.canva.com/gen/p.png', open_url: 'https://www.canva.com/u/open1' }).aiPicture('', { prompt: 'festive table', aspect: '9:16' });
  assert.ok(Buffer.isBuffer(plain.buf));
  assert.strictEqual(plain.openUrl, 'https://www.canva.com/u/open1');
  assert.match(prompts[0], /Show no product for sale/);
  assert.match(prompts[0], /PORTRAIT_9_16/);
  await make({ image_url: 'https://media.canva.com/gen/p.png' }).aiPicture('', { prompt: 'on a cafe table', mediaId: 'MAGabc12345' });
  assert.match(prompts[1], /Keep the product exactly as it is/);
  assert.match(prompts[1], /"id": "MAGabc12345"/);
  const bad = await make({ image_url: 'https://evil.example/p.png' }).aiPicture('', { prompt: 'x', mediaId: '../etc' });
  assert.match(bad.error, /Unknown Canva photo/);
});

test('start runs the after step and fails the job when it fails', async () => {
  const { maker } = setup({ reply: { design_id: 'DAGx12345' }, toolText: '{"design":{"id":"DAGx12345"}}' });
  maker.start('', { card, draft: 'post-abc', index: 0, after: async () => ({ error: 'export broke' }) });
  assert.strictEqual(maker.jobsFor('', 'post-abc')[0].state, 'making');
  await new Promise((r) => setTimeout(r, 30));
  assert.deepStrictEqual(maker.jobsFor('', 'post-abc').map((j) => [j.state, j.error]), [['failed', 'export broke']]);
});

(async () => {
  for (const [name, fn] of queue) {
    try {
      // eslint-disable-next-line no-await-in-loop
      await fn();
      passed += 1;
      console.log(`ok   ${name}`);
    } catch (err) {
      console.log(`FAIL ${name}\n     ${err.message}`);
      process.exitCode = 1;
    }
  }
  console.log(`\n${passed} passed`);
})();
