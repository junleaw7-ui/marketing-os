// The business's own logo, taken from its website when the owner has the
// site read (23 Dec 2026, the owner's choice: no Logo card to fill in).
// Two files in the business's media folder: logo.png is the full logo, for
// the last screen of a video; mark.png is the small round profile picture.
// Never drawn by AI: only a picture the website really shows.
const fs = require('fs');
const path = require('path');
const { writeSafe } = require('./safe-write');

const LOGO_EXT = ['png', 'jpg'];
const MARK = 192;
const MAX_TRIES = 6;

const logoFile = (dir) => LOGO_EXT.map((e) => path.join(dir, `logo.${e}`)).find((f) => fs.existsSync(f)) || '';
// The round picture; a logo saved before mark.png existed is shown whole.
const markFile = (dir) => (fs.existsSync(path.join(dir, 'mark.png')) ? path.join(dir, 'mark.png') : logoFile(dir));

/* ---------- finding it on the page ---------- */

const attr = (tag, name) => {
  const m = tag.match(new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, 'i'));
  return m ? (m[1] !== undefined ? m[1] : m[2]).replace(/&amp;/g, '&').trim() : '';
};
// Logos of someone else that shops often show: payment, delivery, apps.
const NOT_OURS = /visa|master-?card|paypal|fpx|grab|touch-?n-?go|tng|boost|atome|payment|partner|sponsor|client|courier|j&t|poslaju|shopee|lazada|whatsapp|facebook|instagram|tiktok|halal/i;

function findLogos(html, base) {
  const text = String(html || '');
  const link = (v) => {
    if (!v || /^data:/i.test(v)) return '';
    try { const u = new URL(v, base); return /^https?:$/.test(u.protocol) ? u.href : ''; } catch (e) { return ''; }
  };
  const named = [];
  const inSrc = [];
  for (const m of text.matchAll(/<script\b[^>]*ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    const l = m[1].match(/"logo"\s*:\s*(?:"([^"]+)"|\{[^{}]*?"(?:url|contentUrl)"\s*:\s*"([^"]+)")/i);
    if (l) named.push(link((l[1] || l[2]).replace(/\\\//g, '/')));
  }
  for (const [tag] of text.matchAll(/<img\b[^>]*>/gi)) {
    const srcset = (attr(tag, 'srcset') || attr(tag, 'data-srcset')).split(/,\s+/).pop().trim().split(/\s+/)[0];
    const src = link(attr(tag, 'data-src')) || link(attr(tag, 'src')) || link(srcset);
    const says = `${attr(tag, 'id')} ${attr(tag, 'class')} ${attr(tag, 'alt')} ${attr(tag, 'itemprop')}`;
    if (!src || NOT_OURS.test(`${says} ${src.split('/').pop()}`)) continue;
    if (/logo/i.test(says)) named.push(src);
    else if (/logo/i.test(src)) inSrc.push(src);
  }
  for (const [tag] of text.matchAll(/<meta\b[^>]*>/gi)) {
    const src = link(attr(tag, 'content'));
    if (/^(og:image|og:image:secure_url|twitter:image)$/i.test(attr(tag, 'property') || attr(tag, 'name')) && /logo/i.test(src)) inSrc.push(src);
  }
  const icons = [];
  for (const [tag] of text.matchAll(/<link\b[^>]*>/gi)) {
    const rel = attr(tag, 'rel').toLowerCase();
    const href = link(attr(tag, 'href'));
    if (!href || !/(^|\s)(icon|apple-touch-icon(-precomposed)?)(\s|$)/.test(rel)) continue;
    icons.push({ href, size: parseInt(attr(tag, 'sizes'), 10) || (rel.includes('apple') ? 180 : 0) });
  }
  const once = (list) => [...new Set(list.filter(Boolean))].slice(0, MAX_TRIES);
  return { logos: once([...named, ...inSrc]), icons: once(icons.sort((a, b) => b.size - a.size).map((i) => i.href)) };
}

/* ---------- keeping it ---------- */

// Any picture the site uses (SVG and WebP too) -> a PNG with its empty edges
// cut off. null when it is too small, or so pale it would vanish on white
// (a white logo made for a dark header).
async function readPicture(buf) {
  const sharp = require('sharp');
  const open = (o) => sharp(buf, { limitInputPixels: 40e6, ...o });
  const meta = await open().metadata();
  const png = await open(meta.format === 'svg' ? { density: Math.min(2400, Math.max(72, Math.round((72 * 800) / (meta.width || 800)))) } : {})
    .rotate().resize(1600, 1600, { fit: 'inside', withoutEnlargement: true }).png().toBuffer();
  const { data, info } = await sharp(png).resize(100, 100, { fit: 'inside' }).flatten({ background: '#ffffff' }).toColourspace('srgb').removeAlpha().raw().toBuffer({ resolveWithObject: true });
  let seen = 0;
  for (let i = 0; i < data.length; i += info.channels) {
    if (Math.min(data[i], data[i + 1] ?? data[i], data[i + 2] ?? data[i]) < 225) seen += 1;
  }
  if (seen / (info.width * info.height) < 0.01) return null;
  const cut = await sharp(png).trim().png().toBuffer({ resolveWithObject: true }).catch(() => null);
  const out = cut || await sharp(png).png().toBuffer({ resolveWithObject: true });
  return { png: out.data, width: out.info.width, height: out.info.height };
}

// Saves what the website shows. The profile picture is the first squarish
// one (the site's icon first: a wide logo is too small to read in a circle),
// else the whole logo on white. Nothing usable: what was there stays.
async function saveLogo(dir, found, { fetchImage }) {
  const cache = new Map();
  const get = async (url) => {
    if (!cache.has(url)) cache.set(url, await fetchImage(url).then(readPicture).catch(() => null));
    return cache.get(url);
  };
  const first = async (urls, ok) => {
    for (const u of urls) {
      // eslint-disable-next-line no-await-in-loop
      const p = await get(u);
      if (p && ok(p)) return p;
    }
    return null;
  };
  const long = (p) => Math.max(p.width, p.height);
  const compact = (most) => (p) => long(p) >= 48 && long(p) / Math.min(p.width, p.height) <= most;
  const logo = await first(found.logos, (p) => long(p) >= 100) || await first(found.icons, (p) => long(p) >= 128);
  const mark = await first(found.icons, compact(2)) || await first(found.logos, compact(1.5)) || logo || await first(found.icons, (p) => long(p) >= 24);
  if (!logo && !mark) return false;
  const sharp = require('sharp');
  fs.mkdirSync(dir, { recursive: true });
  if (logo) {
    writeSafe(path.join(dir, 'logo.png'), logo.png);
    fs.rmSync(path.join(dir, 'logo.jpg'), { force: true });
  }
  const fit = (MARK * 0.92) / Math.hypot(mark.width, mark.height); // its corners just touch the circle
  const pic = await sharp(mark.png).resize(Math.max(1, Math.round(mark.width * fit)), Math.max(1, Math.round(mark.height * fit)), { fit: 'fill' }).toBuffer();
  writeSafe(path.join(dir, 'mark.png'), await sharp({ create: { width: MARK, height: MARK, channels: 3, background: '#ffffff' } })
    .composite([{ input: pic, gravity: 'centre' }]).png().toBuffer());
  return true;
}

module.exports = { logoFile, markFile, findLogos, readPicture, saveLogo };
