// Link previews for Insights → Competitors and Trends (15 Dec 2026, the
// owner's choice): the picture, title and, where the app allows it, the
// playable original of a link a check or a trend find really found.
//
// Read only on the owner's click (Check now, Find trends, Show previews),
// from public addresses only (library-import.js checkUrl), and kept per
// business in link-previews.json. Nothing here is shown to a model.

const MAX_KEPT = 300;

const decode = (s) => String(s || '')
  .replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'")
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').trim();

function metaOf(html) {
  const out = {};
  for (const m of String(html).match(/<meta\b[^>]*>/gi) || []) {
    const name = (m.match(/\b(?:property|name)=["']([^"']+)["']/i) || [])[1];
    const content = (m.match(/\bcontent=["']([^"']*)["']/i) || [])[1];
    if (name && content !== undefined && !(name.toLowerCase() in out)) out[name.toLowerCase()] = decode(content);
  }
  return out;
}

const httpUrl = (v, base) => {
  try { const u = new URL(v, base); return /^https?:$/.test(u.protocol) ? u.href : ''; } catch (e) { return ''; }
};

// The player the app itself offers for embedding, from the link alone.
// Only these hosts: their embed pages are made to be framed.
function embedOf(url) {
  let u;
  try { u = new URL(url); } catch (e) { return ''; }
  const host = u.hostname.replace(/^www\.|^m\./, '');
  if (host === 'youtu.be') { const id = u.pathname.slice(1).split('/')[0]; return /^[\w-]{6,20}$/.test(id) ? `https://www.youtube.com/embed/${id}` : ''; }
  if (host === 'youtube.com') {
    const id = u.searchParams.get('v') || (u.pathname.match(/^\/(?:shorts|embed|live)\/([\w-]{6,20})/) || [])[1];
    return id && /^[\w-]{6,20}$/.test(id) ? `https://www.youtube.com/embed/${id}` : '';
  }
  if (host === 'instagram.com') {
    const m = u.pathname.match(/^\/(?:[\w.]+\/)?(p|reel|tv)\/([\w-]+)/);
    return m ? `https://www.instagram.com/${m[1] === 'tv' ? 'p' : m[1]}/${m[2]}/embed` : '';
  }
  if (host === 'tiktok.com') {
    const id = (u.pathname.match(/\/video\/(\d{8,25})/) || [])[1];
    return id ? `https://www.tiktok.com/embed/v2/${id}` : '';
  }
  if (host === 'facebook.com' || host === 'fb.watch') {
    if (/\/videos\/|\/reel\/|\/watch|fb\.watch/.test(u.href)) return `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(u.href)}&show_text=false`;
    if (/\/posts\/|\/permalink|story_fbid/.test(u.href)) return `https://www.facebook.com/plugins/post.php?href=${encodeURIComponent(u.href)}`;
  }
  return '';
}

// One page's preview: what it says about itself (Open Graph, Twitter card).
function parsePreview(html, base) {
  const m = metaOf(html);
  const title = m['og:title'] || m['twitter:title'] || decode((String(html).match(/<title[^>]*>([^<]*)<\/title>/i) || [])[1]);
  const image = httpUrl(m['og:image:secure_url'] || m['og:image'] || m['twitter:image'] || m['twitter:image:src'] || '', base);
  const video = httpUrl(m['og:video:secure_url'] || m['og:video:url'] || m['og:video'] || '', base);
  let site = m['og:site_name'] || '';
  try { if (!site) site = new URL(base).hostname.replace(/^www\./, ''); } catch (e) { /* no site */ }
  return {
    title: title.slice(0, 200),
    text: (m['og:description'] || m.description || m['twitter:description'] || '').slice(0, 300),
    image, site: site.slice(0, 80), video: /\.mp4($|\?)/i.test(video) ? video : '',
    embed: embedOf(base),
  };
}

function createPreviews({ load, save, fetchPage }) {
  const all = (b) => { const d = load(b, 'link-previews.json', {}); return d && typeof d === 'object' ? d : {}; };
  // Reads the links not kept yet (at most `max` a time), keeps what it found,
  // and a failed read as { error } so it is not tried on every click.
  async function fill(b, urls, { max = 12, now = Date.now() } = {}) {
    const kept = all(b);
    const todo = [...new Set(urls.filter((u) => /^https?:\/\//i.test(String(u))))].filter((u) => !kept[u]).slice(0, max);
    await Promise.all(todo.map(async (url) => {
      try {
        const page = await fetchPage(url);
        kept[url] = { ...parsePreview(page.html, page.url), at: new Date(now).toISOString() };
      } catch (err) {
        kept[url] = { error: String(err.message || 'Could not read it.').slice(0, 120), embed: embedOf(url), at: new Date(now).toISOString() };
      }
    }));
    if (todo.length) {
      const list = Object.entries(kept).sort((x, y) => String(y[1].at).localeCompare(String(x[1].at))).slice(0, MAX_KEPT);
      save(b, 'link-previews.json', Object.fromEntries(list));
    }
    return { read: todo.length, previews: Object.fromEntries(urls.filter((u) => kept[u]).map((u) => [u, kept[u]])) };
  }
  return { all, fill };
}

module.exports = { parsePreview, embedOf, createPreviews, metaOf };
