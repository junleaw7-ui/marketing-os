// Keeps the real product in AI photos (12 Dec 2026).
//
// The image model redraws the whole picture, so the product's small print
// changes (the cut-out test). Proven product-photo tools never let the model draw the
// product: they cut the real one out of the owner's photo and put it back
// over the new scene (rembg + IC-Light, github.com/danielgatis/rembg MIT,
// github.com/lllyasviel/IC-Light Apache-2.0). Here:
//   1. cutOut: BiRefNet lite (github.com/ZhengPeng7/BiRefNet, MIT; ONNX copy
//      onnx-community/BiRefNet_lite-ONNX) finds the product in the owner's
//      photo, once per photo. Only the biggest shape is kept, so a logo in a
//      corner is dropped. A photo that already has a see-through background
//      is used as it is.
//   2. pasteInto: the real cut-out covers the product the image model drew,
//      in the box a vision model found, with a light colour match to the scene.
// Pictures are read and written with ffmpeg (ffmpeg-static); no image library.

const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFile } = require('child_process');

const MODEL_URL = 'https://huggingface.co/onnx-community/BiRefNet_lite-ONNX/resolve/main/onnx/model.onnx';
const MODEL_NAME = 'BiRefNet_lite.onnx';
const SIZE = 1024;
const MEAN = [0.485, 0.456, 0.406];
const STD = [0.229, 0.224, 0.225];

const ffmpegBin = () => require('ffmpeg-static');

// Runs ffmpeg and gives back what it wrote to stdout.
function ff(args, { input } = {}) {
  return new Promise((resolve, reject) => {
    const child = execFile(ffmpegBin(), ['-hide_banner', '-loglevel', 'error', '-y', ...args], { windowsHide: true, timeout: 5 * 60000, maxBuffer: 256 * 1024 * 1024, encoding: 'buffer' }, (err, stdout, stderr) => {
      if (err) reject(new Error(`ffmpeg: ${String(stderr || err.message).trim().slice(0, 300)}`));
      else resolve(stdout);
    });
    if (input) child.stdin.end(input);
  });
}

// Width and height of a picture, from "ffmpeg -i".
function size(file) {
  return new Promise((resolve, reject) => {
    execFile(ffmpegBin(), ['-hide_banner', '-i', file], { windowsHide: true, timeout: 60000 }, (err, stdout, stderr) => {
      const m = /Video:.*?(\d{2,5})x(\d{2,5})/.exec(String(stderr || ''));
      if (m) resolve({ w: Number(m[1]), h: Number(m[2]) });
      else reject(new Error('that file is not a picture ffmpeg can read'));
    });
  });
}

const readRgba = (file, w, h) => ff(['-i', file, '-frames:v', '1', '-vf', `scale=${w}:${h}:flags=bicubic,format=rgba`, '-f', 'rawvideo', '-pix_fmt', 'rgba', '-']);
const readRgb = (file, w, h) => ff(['-i', file, '-frames:v', '1', '-vf', `scale=${w}:${h}:flags=bicubic,format=rgb24`, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-']);
const writePng = (out, rgba, w, h) => ff(['-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${w}x${h}`, '-i', '-', '-frames:v', '1', out], { input: rgba });
const writeJpg = (out, rgb, w, h) => ff(['-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${w}x${h}`, '-i', '-', '-frames:v', '1', '-q:v', '2', out], { input: rgb });

// Bilinear resize of one channel (Uint8Array).
function resize1(src, sw, sh, dw, dh) {
  const out = new Uint8Array(dw * dh);
  for (let y = 0; y < dh; y++) {
    const fy = Math.min(sh - 1, Math.max(0, (y + 0.5) * sh / dh - 0.5));
    const y0 = Math.floor(fy); const y1 = Math.min(sh - 1, y0 + 1); const wy = fy - y0;
    for (let x = 0; x < dw; x++) {
      const fx = Math.min(sw - 1, Math.max(0, (x + 0.5) * sw / dw - 0.5));
      const x0 = Math.floor(fx); const x1 = Math.min(sw - 1, x0 + 1); const wx = fx - x0;
      const top = src[y0 * sw + x0] * (1 - wx) + src[y0 * sw + x1] * wx;
      const bot = src[y1 * sw + x0] * (1 - wx) + src[y1 * sw + x1] * wx;
      out[y * dw + x] = Math.round(top * (1 - wy) + bot * wy);
    }
  }
  return out;
}

// Keeps the biggest shape in the mask, plus any shape that touches its box
// (a cap or pump that the mask split off). Everything else becomes clear.
function keepMain(alpha, w, h) {
  const labels = new Int32Array(w * h);
  const boxes = [];
  const stack = new Int32Array(w * h);
  let n = 0;
  for (let i = 0; i < w * h; i++) {
    if (alpha[i] < 128 || labels[i]) continue;
    n += 1;
    let top = 0; stack[top++] = i; labels[i] = n;
    const b = { id: n, area: 0, x0: w, y0: h, x1: 0, y1: 0 };
    while (top) {
      const p = stack[--top];
      const x = p % w; const y = (p - x) / w;
      b.area += 1; if (x < b.x0) b.x0 = x; if (x > b.x1) b.x1 = x; if (y < b.y0) b.y0 = y; if (y > b.y1) b.y1 = y;
      const near = [x > 0 ? p - 1 : -1, x < w - 1 ? p + 1 : -1, y > 0 ? p - w : -1, y < h - 1 ? p + w : -1];
      for (const q of near) if (q >= 0 && !labels[q] && alpha[q] >= 128) { labels[q] = n; stack[top++] = q; }
    }
    boxes.push(b);
  }
  if (!boxes.length) return null;
  const main = boxes.reduce((a, b) => (b.area > a.area ? b : a));
  const padX = Math.round((main.x1 - main.x0) * 0.04); const padY = Math.round((main.y1 - main.y0) * 0.04);
  const near = (b) => b.x1 >= main.x0 - padX && b.x0 <= main.x1 + padX && b.y1 >= main.y0 - padY && b.y0 <= main.y1 + padY;
  const keep = new Set(boxes.filter((b) => b === main || (near(b) && b.area > main.area * 0.002)).map((b) => b.id));
  const kept = boxes.filter((b) => keep.has(b.id));
  const box = { x0: Math.min(...kept.map((b) => b.x0)), y0: Math.min(...kept.map((b) => b.y0)), x1: Math.max(...kept.map((b) => b.x1)), y1: Math.max(...kept.map((b) => b.y1)) };
  // Soft edge pixels (under 128) have no label: keep those close to the box.
  const ex = 3;
  const out = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (labels[i]) { if (keep.has(labels[i])) out[i] = alpha[i]; continue; }
      if (alpha[i] && x >= box.x0 - ex && x <= box.x1 + ex && y >= box.y0 - ex && y <= box.y1 + ex) out[i] = alpha[i];
    }
  }
  return { alpha: out, box };
}

function createCutout({ modelDir = process.env.MOS_MODELS_DIR || path.join(os.homedir(), '.marketing-os', 'models'), fetchFn = (...a) => fetch(...a), ort = null, log = () => {} } = {}) {
  let session = null;
  let loading = null;
  const modelFile = path.join(modelDir, MODEL_NAME);

  async function download() {
    fs.mkdirSync(modelDir, { recursive: true });
    log(`[cutout] downloading the cut-out model (about 224 MB) to ${modelFile}`);
    const res = await fetchFn(MODEL_URL);
    if (!res.ok) throw new Error(`could not download the cut-out model (HTTP ${res.status})`);
    const tmp = `${modelFile}.tmp`;
    fs.writeFileSync(tmp, Buffer.from(await res.arrayBuffer()));
    fs.renameSync(tmp, modelFile);
  }

  function load() {
    if (session) return Promise.resolve(session);
    if (!loading) {
      loading = (async () => {
        if (!fs.existsSync(modelFile)) await download();
        const lib = ort || require('onnxruntime-node');
        // Half the cores and no memory pools, so a laptop with 8 GB keeps
        // room for the dashboard while it runs (the video test run: all cores and the
        // pools stalled the dashboard for over a minute).
        session = await lib.InferenceSession.create(modelFile, {
          graphOptimizationLevel: 'basic', intraOpNumThreads: Math.max(1, Math.floor(os.cpus().length / 2)), interOpNumThreads: 1,
          enableCpuMemArena: false, enableMemPattern: false,
        });
        return session;
      })().finally(() => { loading = null; });
    }
    return loading;
  }

  // The product alone, as a PNG with a see-through background.
  // Returns { w, h, box } (box in the photo's pixels, x0 y0 x1 y1).
  async function cutOut(inFile, outFile) {
    const { w, h } = await size(inFile);
    const rgba = await readRgba(inFile, w, h);
    let alpha = new Uint8Array(w * h);
    let clear = 0;
    for (let i = 0; i < w * h; i++) { alpha[i] = rgba[i * 4 + 3]; if (alpha[i] < 250) clear += 1; }
    let how = 'own';
    if (clear < w * h * 0.05) {
      // No see-through background of its own: find the product.
      how = 'model';
      const s = await load();
      const rgb = await readRgb(inFile, SIZE, SIZE);
      const plane = SIZE * SIZE;
      const data = new Float32Array(3 * plane);
      for (let i = 0; i < plane; i++) {
        for (let c = 0; c < 3; c++) data[c * plane + i] = (rgb[i * 3 + c] / 255 - MEAN[c]) / STD[c];
      }
      const lib = ort || require('onnxruntime-node');
      const result = await s.run({ [s.inputNames[0]]: new lib.Tensor('float32', data, [1, 3, SIZE, SIZE]) });
      const logits = result[s.outputNames[0]].data;
      const small = new Uint8Array(plane);
      for (let i = 0; i < plane; i++) small[i] = Math.round(255 / (1 + Math.exp(-logits[i])));
      alpha = resize1(small, SIZE, SIZE, w, h);
    }
    const main = keepMain(alpha, w, h);
    if (!main) throw new Error('no product was found in that photo');
    for (let i = 0; i < w * h; i++) rgba[i * 4 + 3] = main.alpha[i];
    await writePng(outFile, rgba, w, h);
    return { w, h, box: main.box, how };
  }

  return { cutOut, load, modelFile };
}

// Puts the real product (cut-out PNG, its box) over the product in a scene.
// box: where the scene's product is, [ymin, xmin, ymax, xmax] from 0 to 1000.
// The cut-out is scaled to cover that box (so none of the drawn product shows
// at the sides) and stands on the box's bottom edge. Returns { skip } when the
// drawn product's shape is too different (lying down, turned, half hidden).
async function pasteInto({ sceneFile, cutoutFile, cutBox, box, outFile }) {
  const { w: W, h: H } = await size(sceneFile);
  const scene = await readRgb(sceneFile, W, H);
  const { w: cw, h: ch } = await size(cutoutFile);
  const cut = await readRgba(cutoutFile, cw, ch);
  const bx0 = box[1] * W / 1000; const by0 = box[0] * H / 1000; const bx1 = box[3] * W / 1000; const by1 = box[2] * H / 1000;
  const bw = bx1 - bx0; const bh = by1 - by0;
  const pw = cutBox.x1 - cutBox.x0 + 1; const ph = cutBox.y1 - cutBox.y0 + 1;
  if (bw < 8 || bh < 8) return { skip: 'the product in the new photo is too small to replace' };
  const ratio = (pw / ph) / (bw / bh);
  if (ratio < 0.8 || ratio > 1.25) return { skip: 'the product in the new photo is turned or partly hidden, so the real one would not fit' };
  const scale = Math.max(bw / pw, bh / ph);
  const tw = Math.max(1, Math.round(pw * scale)); const th = Math.max(1, Math.round(ph * scale));
  const ox = Math.round((bx0 + bx1) / 2 - tw / 2); const oy = Math.round(by1 - th);

  // The product's own pixels, cropped and scaled.
  const planes = [0, 1, 2, 3].map((c) => {
    const p = new Uint8Array(pw * ph);
    for (let y = 0; y < ph; y++) for (let x = 0; x < pw; x++) p[y * pw + x] = cut[((cutBox.y0 + y) * cw + cutBox.x0 + x) * 4 + c];
    return resize1(p, pw, ph, tw, th);
  });

  // Light colour match: halfway towards the colour the scene gave its product,
  // never more than 12% either way, so the label keeps its own colours.
  const sum = [0, 0, 0]; const own = [0, 0, 0]; let n = 0;
  for (let y = 0; y < th; y++) {
    for (let x = 0; x < tw; x++) {
      const X = ox + x; const Y = oy + y;
      if (X < 0 || Y < 0 || X >= W || Y >= H || planes[3][y * tw + x] < 200) continue;
      for (let c = 0; c < 3; c++) { sum[c] += scene[(Y * W + X) * 3 + c]; own[c] += planes[c][y * tw + x]; }
      n += 1;
    }
  }
  const gain = [0, 1, 2].map((c) => (n && own[c] ? Math.min(1.12, Math.max(0.88, Math.sqrt(sum[c] / own[c]))) : 1));

  for (let y = 0; y < th; y++) {
    for (let x = 0; x < tw; x++) {
      const X = ox + x; const Y = oy + y;
      if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
      const a = planes[3][y * tw + x] / 255;
      if (!a) continue;
      for (let c = 0; c < 3; c++) {
        const i = (Y * W + X) * 3 + c;
        scene[i] = Math.round(Math.min(255, planes[c][y * tw + x] * gain[c]) * a + scene[i] * (1 - a));
      }
    }
  }
  await writeJpg(outFile, scene, W, H);
  return { ok: true, placed: { x: ox, y: oy, w: tw, h: th }, gain: gain.map((g) => Math.round(g * 100) / 100) };
}

// Keep it exact (13 Dec 2026): the real product is placed first and the
// image model only draws the scene around it, the way background-generation
// tools do (github.com/Tialo/replacer; huggingface.co/yahoo-inc/
// photo-background-generation, Apache-2.0). Where the product goes on an
// empty W x H picture: standing in the middle, its bottom at 86% of the
// height, at most 55% as tall and 60% as wide as the picture.
// box: [ymin, xmin, ymax, xmax] from 0 to 1000, as Gemini gives boxes.
// look (Ad film, 17 Dec 2026): close, medium or wide, and left, middle or
// right, so the shots of one film do not all show the product the same way.
const LOOK_SIZE = { close: { w: 0.82, h: 0.66, bottom: 0.93 }, medium: { w: 0.6, h: 0.5, bottom: 0.87 }, wide: { w: 0.42, h: 0.34, bottom: 0.84 } };
const LOOK_SIDE = { left: 0.33, middle: 0.5, right: 0.67 };
function placeBox({ cutBox, W, H, look = null }) {
  const L = (look && LOOK_SIZE[look.size]) || { w: 0.6, h: 0.55, bottom: 0.86 };
  const pw = cutBox.x1 - cutBox.x0 + 1; const ph = cutBox.y1 - cutBox.y0 + 1;
  const scale = Math.min((L.w * W) / pw, (L.h * H) / ph);
  const w = Math.max(1, Math.round(pw * scale)); const h = Math.max(1, Math.round(ph * scale));
  const mid = look && look.size !== 'close' ? LOOK_SIDE[look.side] || 0.5 : 0.5;
  // Always at least 4% of the width away from the edge.
  const x = Math.round(Math.min(Math.max(mid * W - w / 2, 0.04 * W), 0.96 * W - w)); const y = Math.round(L.bottom * H - h);
  const k = (v, n) => Math.round((v / n) * 1000);
  return { x, y, w, h, box: [k(y, H), k(x, W), k(y + h, H), k(x + w, W)] };
}

// The real product alone on a plain light-grey picture, for the image model
// to draw a scene around. Returns { box } (placeBox's).
const GREY = 236;
async function placeOnCanvas({ cutoutFile, cutBox, W, H, outFile, look = null }) {
  const { w: cw, h: ch } = await size(cutoutFile);
  const cut = await readRgba(cutoutFile, cw, ch);
  const at = placeBox({ cutBox, W, H, look });
  const pw = cutBox.x1 - cutBox.x0 + 1; const ph = cutBox.y1 - cutBox.y0 + 1;
  const planes = [0, 1, 2, 3].map((c) => {
    const p = new Uint8Array(pw * ph);
    for (let y = 0; y < ph; y++) for (let x = 0; x < pw; x++) p[y * pw + x] = cut[((cutBox.y0 + y) * cw + cutBox.x0 + x) * 4 + c];
    return resize1(p, pw, ph, at.w, at.h);
  });
  const img = Buffer.alloc(W * H * 3, GREY);
  for (let y = 0; y < at.h; y++) {
    for (let x = 0; x < at.w; x++) {
      const X = at.x + x; const Y = at.y + y;
      if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
      const a = planes[3][y * at.w + x] / 255;
      if (!a) continue;
      for (let c = 0; c < 3; c++) img[(Y * W + X) * 3 + c] = Math.round(planes[c][y * at.w + x] * a + GREY * (1 - a));
    }
  }
  await writeJpg(outFile, img, W, H);
  return { box: at.box };
}

// The model takes minutes on a laptop's processor. It runs in a process of
// its own at low priority, so the dashboard keeps answering while it works.
function cutOutInWorker(inFile, outFile, { modelDir } = {}) {
  const { fork } = require('child_process');
  return new Promise((resolve, reject) => {
    const child = fork(__filename, ['--cutout'], { stdio: ['ignore', 'ignore', 'pipe', 'ipc'], env: { ...process.env, ...(modelDir ? { MOS_MODELS_DIR: modelDir } : {}) } });
    try { os.setPriority(child.pid, os.constants.priority.PRIORITY_BELOW_NORMAL); } catch (e) { /* not allowed here: normal priority */ }
    let err = '';
    child.stderr.on('data', (d) => { err = (err + d).slice(-400); });
    let answered = false;
    child.once('message', (m) => { answered = true; child.disconnect(); if (m && m.error) reject(new Error(m.error)); else resolve(m); });
    child.once('error', reject);
    child.once('exit', (code) => { if (!answered) reject(new Error(`the cut-out stopped (code ${code}) ${err.trim()}`.trim())); });
    child.send({ inFile, outFile });
  });
}

if (require.main === module && process.argv.includes('--cutout')) {
  process.once('message', ({ inFile, outFile }) => {
    createCutout().cutOut(inFile, outFile)
      .then((r) => process.send(r), (e) => process.send({ error: e.message }))
      .finally(() => setTimeout(() => process.exit(0), 200));
  });
}

module.exports = { createCutout, cutOutInWorker, pasteInto, placeBox, placeOnCanvas, keepMain, resize1, size, MODEL_URL };
