// Photos & videos (media.js) against fake Gemini and Higgsfield APIs: no
// network, no cost. Run: npm run test:media
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createMedia, buildImagePrompt, readGeminiImage, priceFrom } = require('../media');

const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(40, 1)]);
const JPG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(40, 2)]);
const MP4 = Buffer.concat([Buffer.from([0, 0, 0, 0x18]), Buffer.from('ftypmp42'), Buffer.alloc(40, 3)]);
const HF = 'https://api.higgsfield.ai';

let passed = 0;
async function test(name, fn) {
  try { await fn(); passed++; console.log(`ok   ${name}`); } catch (err) { console.log(`FAIL ${name}\n     ${err.stack.split('\n').slice(0, 3).join('\n     ')}`); process.exitCode = 1; }
}

function reply(status, body) {
  const buf = Buffer.isBuffer(body) ? body : Buffer.from(JSON.stringify(body || {}));
  return { ok: status >= 200 && status < 300, status, json: async () => JSON.parse(buf.toString() || '{}'), arrayBuffer: async () => buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length) };
}

// A fake Gemini + Higgsfield. `gemini` and `hfStatus` can be changed per test.
function fakeApis() {
  const calls = [];
  const s = {
    calls,
    gemini: () => reply(200, { candidates: [{ content: { parts: [{ text: 'Here you go' }, { inlineData: { mimeType: 'image/png', data: PNG.toString('base64') } }] }, finishReason: 'STOP' }] }),
    hfStatus: ['queued', 'in_progress', 'completed'],
    statusUrl: `${HF}/requests/req-1/status`,
  };
  s.fetchFn = async (url, opts = {}) => {
    calls.push({ url, method: opts.method || 'GET', headers: opts.headers || {}, body: opts.body });
    if (url.includes(':generateContent')) return s.gemini(url, opts);
    if (url === `${HF}/files/generate-upload-url`) return reply(200, { upload_url: 'https://storage.example/put?sig=1', public_url: 'https://cdn.example/in.jpg', upload_headers: { 'x-amz-tagging': 'retention=temporary' } });
    if (url.startsWith('https://storage.example/')) return reply(200, {});
    if (url.startsWith(`${HF}/estimate/`)) return reply(200, { usd: '0.31' });
    if (url === `${HF}/bytedance/seedance-2.5/image-to-video`) return reply(200, { status: 'queued', request_id: 'req-1', status_url: s.statusUrl, cancel_url: `${HF}/requests/req-1/cancel` });
    if (url === `${HF}/requests/req-1/status`) {
      const st = s.hfStatus.length > 1 ? s.hfStatus.shift() : s.hfStatus[0];
      return reply(200, st === 'completed' ? { status: st, video: { url: 'https://cdn.example/out.mp4' } } : { status: st });
    }
    if (url === 'https://cdn.example/out.mp4') return reply(200, MP4);
    if (url === `${HF}/requests/req-1/cancel`) return reply(202, {});
    if (url === `${HF}/requests/req-1` && opts.method === 'DELETE') return reply(200, { status: 'deleted' });
    return reply(404, { detail: `no fake for ${url}` });
  };
  return s;
}

function setup({ env = { GEMINI_API_KEY: 'g-key', HIGGSFIELD_API_KEY_ID: 'id', HIGGSFIELD_API_KEY_SECRET: 'secret' }, media = {} } = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'media-test-'));
  const clientsDir = path.join(root, 'clients');
  fs.mkdirSync(path.join(clientsDir, 'bloom-retail'), { recursive: true });
  const apis = fakeApis();
  let t = Date.parse('2026-11-29T03:00:00Z');
  const logs = [];
  const m = createMedia({ root, clientsDir, settings: { media }, env, fetchFn: apis.fetchFn, now: () => t, pollMs: 60000, logFn: (l) => logs.push(l) });
  return { m, apis, root, clientsDir, logs, advance: (ms) => { t += ms; } };
}

(async () => {
  await test('upload: rejects a non-image and over 7 MB, keeps a PNG in the business folder', async () => {
    const { m, root } = setup();
    assert.match(m.addUpload('', { name: 'x', base64: Buffer.from('hello').toString('base64') }).error, /JPG, PNG or WebP/);
    assert.match(m.addUpload('', { base64: Buffer.alloc(8 * 1024 * 1024).toString('base64') }).error, /over 7 MB/);
    const { item } = m.addUpload('', { name: 'Kuih tin.png', base64: PNG.toString('base64') });
    assert.strictEqual(item.check, 'real');
    assert.ok(fs.existsSync(path.join(root, 'memory', 'media', `${item.id}.png`)));
    assert.strictEqual(item.url, `/media/file/${item.id}`);
  });

  await test('businesses keep separate libraries', async () => {
    const { m, clientsDir } = setup();
    m.addUpload('', { base64: PNG.toString('base64') });
    const { item } = m.addUpload('bloom-retail', { base64: JPG.toString('base64') });
    assert.strictEqual(m.list('').length, 1);
    assert.deepStrictEqual(m.list('bloom-retail').map((i) => i.id), [item.id]);
    assert.ok(fs.existsSync(path.join(clientsDir, 'bloom-retail', 'media', `${item.id}.jpg`)));
    assert.strictEqual(m.fileOf('', item.id), null, 'Pixel & Co. cannot open bloom-retail\'s photo');
  });

  await test('no Gemini key: clear set-up message, no call', async () => {
    const { m, apis } = setup({ env: {} });
    const { item } = m.addUpload('', { base64: PNG.toString('base64') });
    assert.match((await m.generateImages('', { sourceId: item.id, preset: 'clean', aspect: '1:1' })).error, /GEMINI_API_KEY/);
    assert.strictEqual(apis.calls.length, 0);
  });

  await test('Gemini call: model URL, key header, photo inline, aspect ratio, keep-the-product prompt', async () => {
    const { m, apis } = setup();
    const { item } = m.addUpload('', { base64: JPG.toString('base64') });
    const out = await m.generateImages('', { sourceId: item.id, preset: 'festive', scene: 'Hari Raya open house table', aspect: '4:5', count: 2 });
    assert.strictEqual(out.items.length, 2);
    const call = apis.calls[0];
    assert.strictEqual(call.url, 'https://generativelanguage.googleapis.com/v1beta/models/gemini-nano-banana-2.1:generateContent');
    assert.strictEqual(call.headers['x-goog-api-key'], 'g-key');
    const body = JSON.parse(call.body);
    const [text, img] = body.contents[0].parts;
    assert.strictEqual(img.inlineData.mimeType, 'image/jpeg');
    assert.strictEqual(img.inlineData.data, JPG.toString('base64'));
    assert.match(text.text, /^Using the provided photo of the product/);
    assert.match(text.text, /Setting: Hari Raya open house table\./);
    assert.match(text.text, /same label, logo, brand name and printed text/);
    assert.deepStrictEqual(body.generationConfig, { responseModalities: ['TEXT', 'IMAGE'], imageConfig: { aspectRatio: '4:5' } });
    assert.strictEqual(out.items[0].check, 'pending');
    assert.strictEqual(out.items[0].parentId, item.id);
    assert.strictEqual(m.status().used.images, 2);
  });

  await test('needs a scene for festive/custom; rejects unknown preset and size', async () => {
    const { m } = setup();
    const { item } = m.addUpload('', { base64: PNG.toString('base64') });
    assert.match((await m.generateImages('', { sourceId: item.id, preset: 'custom', aspect: '1:1' })).error, /Describe the setting/);
    assert.match((await m.generateImages('', { sourceId: item.id, preset: 'nope', aspect: '1:1' })).error, /kind of photo/);
    assert.match((await m.generateImages('', { sourceId: item.id, preset: 'clean', aspect: '7:3' })).error, /size/);
  });

  await test('safety block: owner-friendly message, nothing saved, not counted', async () => {
    const { m, apis } = setup();
    apis.gemini = () => reply(200, { candidates: [{ finishReason: 'IMAGE_SAFETY', content: { parts: [] } }] });
    const { item } = m.addUpload('', { base64: PNG.toString('base64') });
    const out = await m.generateImages('', { sourceId: item.id, preset: 'clean', aspect: '1:1' });
    assert.strictEqual(out.items.length, 0);
    assert.match(out.errors[0], /safety filter/);
    assert.strictEqual(m.list('').length, 1);
    assert.strictEqual(m.status().used.images, 0);
    assert.match(readGeminiImage({ promptFeedback: { blockReason: 'PROHIBITED_CONTENT' } }).error, /safety filter/);
    assert.match(readGeminiImage({ candidates: [{ finishReason: 'NO_IMAGE', content: { parts: [{ text: 'I cannot' }] } }] }).error, /didn't send back a picture: "I cannot"/);
  });

  await test('Gemini HTTP errors: quota and message passed on', async () => {
    const { m, apis } = setup();
    const { item } = m.addUpload('', { base64: PNG.toString('base64') });
    apis.gemini = () => reply(429, { error: { message: 'quota' } });
    assert.match((await m.generateImages('', { sourceId: item.id, preset: 'clean', aspect: '1:1' })).errors[0], /busy or the quota/);
    apis.gemini = () => reply(400, { error: { message: 'API key not valid' } });
    assert.match((await m.generateImages('', { sourceId: item.id, preset: 'clean', aspect: '1:1' })).errors[0], /Gemini said: API key not valid/);
  });

  await test('an AI photo must be checked before it can be the start of another photo or video', async () => {
    const { m } = setup();
    const { item } = m.addUpload('', { base64: PNG.toString('base64') });
    const ai = (await m.generateImages('', { sourceId: item.id, preset: 'clean', aspect: '1:1' })).items[0];
    assert.match((await m.generateImages('', { sourceId: ai.id, preset: 'clean', aspect: '1:1' })).error, /Check that AI photo first/);
    assert.match((await m.startVideo('', { sourceId: ai.id, motion: 'push' })).error, /Check that AI photo first/);
    assert.strictEqual(m.setCheck('', ai.id, true).item.check, 'ok');
    assert.strictEqual((await m.generateImages('', { sourceId: ai.id, preset: 'banner', aspect: '16:9' })).items[0].rootId, item.id);
    assert.match(m.setCheck('', item.id, true).error, /need no check/);
  });

  await test('daily image limit', async () => {
    const { m } = setup({ media: { dailyImages: 3 } });
    const { item } = m.addUpload('', { base64: PNG.toString('base64') });
    await m.generateImages('', { sourceId: item.id, preset: 'clean', aspect: '1:1', count: 2 });
    assert.match((await m.generateImages('', { sourceId: item.id, preset: 'clean', aspect: '1:1', count: 2 })).error, /limit of 3/);
  });

  await test('video: presigned upload without our key, Seedance body, poll to done, download, delete on Higgsfield', async () => {
    const { m, apis, root } = setup();
    const { item } = m.addUpload('', { base64: JPG.toString('base64') });
    const est = await m.estimateVideo('', { sourceId: item.id, motion: 'orbit', duration: 5 });
    assert.deepStrictEqual(est, { usd: 0.31, seconds: 5, model: 'bytedance/seedance-2.5/image-to-video' });
    const { item: v } = await m.startVideo('', { sourceId: item.id, motion: 'orbit', note: 'kopitiam table', duration: 10 });
    assert.strictEqual(v.status, 'queued');
    assert.strictEqual(v.requestId, undefined, 'request details stay on the server');
    const up = apis.calls.find((c) => c.url === `${HF}/files/generate-upload-url`);
    assert.strictEqual(up.headers.Authorization, 'Key id:secret');
    assert.deepStrictEqual(JSON.parse(up.body), { content_type: 'image/jpeg' });
    const put = apis.calls.find((c) => c.url.startsWith('https://storage.example/'));
    assert.strictEqual(put.method, 'PUT');
    assert.strictEqual(put.headers.Authorization, undefined, 'the key never goes to the storage URL');
    assert.strictEqual(put.headers['x-amz-tagging'], 'retention=temporary');
    const sub = apis.calls.find((c) => c.url.endsWith('/bytedance/seedance-2.5/image-to-video') && !c.url.includes('estimate'));
    const body = JSON.parse(sub.body);
    assert.strictEqual(body.image_url, 'https://cdn.example/in.jpg');
    assert.strictEqual(body.duration, 10);
    assert.strictEqual(body.resolution, '720p');
    assert.strictEqual(body.generate_audio, false);
    assert.match(body.prompt, /arc around the product.*Scene: kopitiam table\..*stays still and unchanged/);

    assert.strictEqual((await m.pollOnce('', v.id)).status, 'queued');
    assert.strictEqual((await m.pollOnce('', v.id)).status, 'in_progress');
    assert.match((await m.cancelVideo('', v.id)).error, /already started/);
    const done = await m.pollOnce('', v.id);
    assert.strictEqual(done.status, 'done');
    assert.ok(fs.readFileSync(path.join(root, 'memory', 'media', `${v.id}.mp4`)).equals(MP4));
    assert.ok(apis.calls.some((c) => c.method === 'DELETE' && c.url === `${HF}/requests/req-1`));
    assert.strictEqual(m.list('').find((i) => i.id === v.id).check, 'pending');
    assert.strictEqual(m.fileOf('', v.id).mime, 'video/mp4');
  });

  await test('video: a status URL on another host is ignored, so the key stays with Higgsfield', async () => {
    const { m, apis } = setup();
    apis.statusUrl = 'https://evil.example/steal';
    const { item } = m.addUpload('', { base64: PNG.toString('base64') });
    const { item: v } = await m.startVideo('', { sourceId: item.id, motion: 'push' });
    await m.pollOnce('', v.id);
    assert.ok(!apis.calls.some((c) => c.url.startsWith('https://evil.example')));
  });

  await test('video: nsfw and timeout end as failed with a reason; queued can be canceled', async () => {
    const { m, apis, advance } = setup();
    const { item } = m.addUpload('', { base64: PNG.toString('base64') });
    apis.hfStatus = ['nsfw'];
    let { item: v } = await m.startVideo('', { sourceId: item.id, motion: 'ambient' });
    const r = await m.pollOnce('', v.id);
    assert.strictEqual(r.status, 'failed');
    assert.match(r.error, /content filter/);

    apis.hfStatus = ['queued'];
    ({ item: v } = await m.startVideo('', { sourceId: item.id, motion: 'push' }));
    assert.strictEqual((await m.cancelVideo('', v.id)).item.status, 'canceled');

    ({ item: v } = await m.startVideo('', { sourceId: item.id, motion: 'push' }));
    advance(21 * 60000);
    assert.match((await m.pollOnce('', v.id)).error, /after 20 minutes/);
  });

  await test('video: missing key, unknown model, and daily limit', async () => {
    const a = setup({ env: { GEMINI_API_KEY: 'g' } });
    const p = a.m.addUpload('', { base64: PNG.toString('base64') }).item;
    assert.match((await a.m.startVideo('', { sourceId: p.id, motion: 'push' })).error, /HIGGSFIELD_API_KEY_ID/);
    const b = setup({ media: { videoModel: 'made/up' } });
    const q = b.m.addUpload('', { base64: PNG.toString('base64') }).item;
    assert.match((await b.m.startVideo('', { sourceId: q.id, motion: 'push' })).error, /not one this system knows/);
    const c = setup({ media: { dailyVideos: 1 } });
    const r = c.m.addUpload('', { base64: PNG.toString('base64') }).item;
    await c.m.startVideo('', { sourceId: r.id, motion: 'push' });
    assert.match((await c.m.startVideo('', { sourceId: r.id, motion: 'push' })).error, /limit of 1 videos/);
  });

  await test('HF_CREDENTIALS (key-id:key-secret, the SDK name) is used as the Higgsfield key', async () => {
    const { m, apis } = setup({ env: { HF_CREDENTIALS: 'kid:ksec' } });
    const { item } = m.addUpload('', { base64: PNG.toString('base64') });
    assert.ok(m.status().higgsfield.ready);
    await m.startVideo('', { sourceId: item.id, motion: 'push' });
    assert.strictEqual(apis.calls.find((c) => c.url === `${HF}/files/generate-upload-url`).headers.Authorization, 'Key kid:ksec');
  });

  await test('delete removes the file; a video being made cannot be deleted', async () => {
    const { m, apis, root } = setup();
    const { item } = m.addUpload('', { base64: PNG.toString('base64') });
    apis.hfStatus = ['queued'];
    const { item: v } = await m.startVideo('', { sourceId: item.id, motion: 'push' });
    assert.match(m.remove('', v.id).error, /cancel it first/);
    assert.ok(m.remove('', item.id).ok);
    assert.ok(!fs.existsSync(path.join(root, 'memory', 'media', `${item.id}.png`)));
    assert.strictEqual(m.fileOf('', '../../.env'), null);
  });

  await test('price: usd field, or the per-second sentence Seedance 2.5 sends (real reply, 29 Nov 2026)', async () => {
    assert.deepStrictEqual(priceFrom({ usd: '0.31' }, '720p', 5), { usd: 0.31 });
    const real = { type: 'description', pricing_description: 'Standard self-serve rates in USD per video second: 480p: $0.1177; 720p: $0.2647; 1080p: $0.6518. Total price = selected rate × output duration in seconds.' };
    assert.deepStrictEqual(priceFrom(real, '720p', 5), { usd: 1.32, rate: 0.2647 });
    assert.deepStrictEqual(priceFrom(real, '720p', 10), { usd: 2.65, rate: 0.2647 });
    assert.strictEqual(priceFrom(real, undefined, 5).usd, null, 'no resolution in the request: show the text instead');
    assert.match(priceFrom(real, undefined, 5).note, /720p: \$0.2647/);
    assert.deepStrictEqual(priceFrom({}, '720p', 5), { usd: null, note: '' });
  });

  await test('prompt never asks for text on the picture', async () => {
    assert.match(buildImagePrompt('clean', ''), /Do not add any words, letters, prices, logos or watermarks/);
  });

  console.log(`\n${passed} passed${process.exitCode ? ', some FAILED' : ''}`);
})();
