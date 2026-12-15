// Save to Marketing OS: takes one ad the person pressed Save on to the
// Marketing OS that runs on this computer. Nothing goes anywhere else, and
// nothing is read without a press.
const ADDRESS = 'http://127.0.0.1:3000';
const MAX_VIDEO = 80 * 1024 * 1024;
const MAX_PICTURE = 7 * 1024 * 1024;

async function settings() {
  const s = await chrome.storage.local.get(['code', 'address', 'business']);
  return { code: s.code || '', address: s.address || ADDRESS, business: s.business === undefined ? null : s.business };
}

async function ask(path, body, { code, address }) {
  let res;
  try {
    res = await fetch(`${address}/from-chrome/${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Marketing-OS-Code': code }, body: JSON.stringify(body) });
  } catch (err) { throw new Error('Marketing OS is not running on this computer. Start it, then press Save again.'); }
  const out = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(out.error || 'Marketing OS could not save this.');
  return out;
}

function base64(buf) {
  const bytes = new Uint8Array(buf);
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(s);
}
// Only pictures and videos on Facebook's own media address.
async function take(url, max) {
  const u = new URL(url);
  if (u.protocol !== 'https:' || !/\.fbcdn\.net$/i.test(u.hostname)) throw new Error('Not a Facebook picture or video.');
  const res = await fetch(u.href, { credentials: 'omit' });
  if (!res.ok) throw new Error('Facebook did not give the file.');
  const buf = await res.arrayBuffer();
  if (buf.byteLength > max) throw new Error('That file is too big.');
  return { base64: base64(buf) };
}

async function save(ad) {
  const s = await settings();
  if (!s.code) throw new Error('Press the Marketing OS icon at the top right of Chrome and type your code first.');
  await ask('hello', {}, s);
  let video = null;
  const images = [];
  if (ad.video) { try { video = await take(ad.video, MAX_VIDEO); } catch (err) { /* its cover, below */ } }
  if (!video) {
    for (const url of ad.images.slice(0, 8)) { try { images.push(await take(url, MAX_PICTURE)); } catch (err) { /* the others may work */ } }
  }
  if (!video && !images.length) throw new Error('This ad could not be saved from here. In Marketing OS press Add an ad, then Record.');
  const out = await ask('ad', { adId: ad.adId, brand: ad.brand, words: ad.words, link: ad.link, ...(s.business === null ? {} : { business: s.business }), ...(video ? { video } : {}), images }, s);
  return { ...out, coverOnly: Boolean(ad.video && !video) };
}

chrome.runtime.onMessage.addListener((m, sender, reply) => {
  if (sender.id !== chrome.runtime.id || !m) return undefined;
  const work = m.type === 'save' ? save(m.ad)
    : m.type === 'connect' ? ask('hello', {}, { ...m, address: m.address || ADDRESS }) : null;
  if (!work) return undefined;
  work.then((out) => reply({ out }), (err) => reply({ error: err.message }));
  return true;
});
