// Icons for the dashboard.
//
// licon(name): a lucide icon (lucide.dev, ISC). Every stroke gets
// pathLength="1", so CSS can draw the icon on when its button or link is
// hovered (theme.css, .licon), the way lucide-animated's icons move on hover.
// brandIcon(id): the app's own logo on its own colour (simple-icons, CC0),
// for Instagram, Facebook, WhatsApp, Gmail and the rest. Shapes come from
// icons-data.js. Apps with no free logo (LinkedIn, Lazada, a website) get a
// plain lettered or lucide badge instead, never a drawn copy of their logo.
(function () {
  const DRAWN = /<(path|line|polyline|polygon|circle|rect|ellipse)\b/g;

  function licon(name, size, cls) {
    const inner = (window.LUCIDE || {})[name] || (window.LUCIDE || {}).sparkle || '';
    const s = size || 20;
    return `<svg class="licon${cls ? ` ${cls}` : ''}" viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${inner.replace(DRAWN, '<$1 pathLength="1"')}</svg>`;
  }

  // id → how its badge is painted. `bg` may be a gradient.
  const BRANDS = {
    instagram: { bg: 'radial-gradient(circle at 30% 107%, #fdf497 0%, #fdf497 5%, #fd5949 45%, #d6249f 60%, #285AEB 90%)', fg: '#fff' },
    facebook: { bg: '#0866FF', fg: '#fff' },
    whatsapp: { bg: '#25D366', fg: '#fff' },
    gmail: { bg: '#fff', fg: '#EA4335', ring: true },
    messenger: { bg: 'linear-gradient(45deg, #0099FF, #A033FF 60%, #FF5280 90%, #FF7061)', fg: '#fff' },
    tiktok: { bg: '#000', fg: '#fff' },
    youtube: { bg: '#FF0000', fg: '#fff' },
    shopee: { bg: '#EE4D2D', fg: '#fff' },
    x: { bg: '#000', fg: '#fff' },
    linkedin: { bg: '#0A66C2', fg: '#fff', text: 'in' },
    lazada: { bg: '#0F146D', fg: '#fff', text: 'Laz' },
    xiaohongshu: { bg: '#FF2442', fg: '#fff', text: '小' },
    website: { bg: '#161514', fg: '#fff', lucide: 'globe' },
    email: { bg: '#3d6cf5', fg: '#fff', lucide: 'mail' },
    canva: { bg: '#7D2AE8', fg: '#fff', text: 'C' },
    sheets: { bg: '#188038', fg: '#fff', lucide: 'table' },
    meta: { bg: '#0866FF', fg: '#fff', lucide: 'chart-column' },
    records: { bg: '#161514', fg: '#fff', lucide: 'folder-open' },
    websearch: { bg: '#161514', fg: '#fff', lucide: 'search' },
    gemini: { bg: '#1f6feb', fg: '#fff', lucide: 'sparkles' },
    pasted: { bg: '#6b665e', fg: '#fff', lucide: 'clipboard' },
  };

  function brandIcon(id, size, opts) {
    const b = BRANDS[id] || BRANDS.website;
    const s = size || 24;
    const glyph = Math.round(s * 0.58);
    const shape = (window.BRAND_ICONS || {})[id];
    let inner;
    if (b.text) inner = `<span class="brand-text" style="font-size:${Math.round(s * (b.text.length > 2 ? 0.34 : 0.46))}px">${b.text}</span>`;
    else if (shape) inner = `<svg viewBox="0 0 24 24" width="${glyph}" height="${glyph}" fill="${b.fg}" aria-hidden="true"><path d="${shape.path}"/></svg>`;
    else inner = licon(b.lucide || 'globe', glyph);
    const label = (opts && opts.label) || '';
    return `<span class="brand-icon brand-${id}${b.ring ? ' brand-ring' : ''}" style="width:${s}px;height:${s}px;background:${b.bg};color:${b.fg}"${label ? ` role="img" aria-label="${label}"` : ' aria-hidden="true"'}>${inner}</span>`;
  }

  // The app a platform name belongs to: "Instagram Reels" → instagram.
  function platformId(name) {
    const p = String(name || '').toLowerCase();
    if (/insta|\big\b|reel/.test(p) && !/facebook/.test(p)) return 'instagram';
    if (/messenger/.test(p)) return 'messenger'; // "Facebook Messenger" too
    if (/facebook|\bfb\b/.test(p)) return 'facebook';
    if (/whatsapp|\bwa\b/.test(p)) return 'whatsapp';
    if (/gmail/.test(p)) return 'gmail';
    if (/email|newsletter|e-mail/.test(p)) return 'email';
    if (/tiktok/.test(p)) return 'tiktok';
    if (/linkedin/.test(p)) return 'linkedin';
    if (/youtube/.test(p)) return 'youtube';
    if (/shopee/.test(p)) return 'shopee';
    if (/lazada/.test(p)) return 'lazada';
    if (/xiaohongshu|\bxhs\b|rednote|小红书/.test(p)) return 'xiaohongshu';
    if (/paste|manual/.test(p)) return 'pasted';
    return 'website';
  }

  // Fills every <span data-icon="name"> (and data-brand="id") under root.
  function hydrateIcons(root) {
    (root || document).querySelectorAll('[data-icon]:not([data-icon-done])').forEach((el) => {
      el.innerHTML = licon(el.dataset.icon, Number(el.dataset.size) || 20);
      el.setAttribute('data-icon-done', '');
    });
    (root || document).querySelectorAll('[data-brand]:not([data-icon-done])').forEach((el) => {
      el.innerHTML = brandIcon(el.dataset.brand, Number(el.dataset.size) || 24);
      el.setAttribute('data-icon-done', '');
    });
  }

  window.licon = licon;
  window.brandIcon = brandIcon;
  window.platformId = platformId;
  window.hydrateIcons = hydrateIcons;
})();
