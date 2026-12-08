/* ---------- Charts (SVG, no library) ----------
 * Drawn from numbers the server counted; these functions only draw them.
 * Style follows the Component Library's Living Charts: the line draws itself
 * on, a light travels along it, bars rise one after another, and hovering
 * shows the exact value. theme.css holds the motion; reduced motion turns
 * it off.
 *
 * series: [{ name, color, values: [number|null] }], labels: [string]
 */
(function () {
  const W = 640;
  const esc = (s) => (window.escapeHtml ? window.escapeHtml(s) : String(s));
  const nice = (max) => {
    if (max <= 0) return 1;
    const p = 10 ** Math.floor(Math.log10(max));
    const n = max / p;
    return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p;
  };
  const fmt = (v, money) => (v === null || v === undefined ? '–' : money ? `RM ${Number(v).toLocaleString('en-MY', { maximumFractionDigits: 2 })}` : Number(v).toLocaleString('en-MY'));
  let uid = 0;

  // Line or area chart with a y axis, x labels and a hover column per point.
  function lineChart(series, labels, { height = 220, area = true, money = false, stacked = false } = {}) {
    const id = `lc${uid += 1}`;
    const H = height;
    const pad = { l: 44, r: 12, t: 14, b: 26 };
    const n = labels.length;
    if (!n) return '';
    const totals = labels.map((_, i) => series.reduce((s, se) => s + (Number(se.values[i]) || 0), 0));
    const max = nice(Math.max(1, ...(stacked ? totals : series.flatMap((s) => s.values.map((v) => Number(v) || 0)))));
    const x = (i) => pad.l + (n === 1 ? (W - pad.l - pad.r) / 2 : (i * (W - pad.l - pad.r)) / (n - 1));
    const y = (v) => pad.t + (H - pad.t - pad.b) * (1 - v / max);
    const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => max * f);
    const every = Math.max(1, Math.ceil(n / 8));
    const base = labels.map(() => 0);
    const paths = series.map((s, k) => {
      const vals = s.values.map((v, i) => (Number(v) || 0) + (stacked ? base[i] : 0));
      const low = stacked ? base.slice() : labels.map(() => 0);
      if (stacked) vals.forEach((v, i) => { base[i] = v; });
      const pts = vals.map((v, i) => [x(i), y(v)]);
      const line = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
      const fill = `${line} ${low.map((v, i) => [x(i), y(v)]).reverse().map((p) => `L${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ')} Z`;
      return `
        ${area ? `<path class="ch-area" d="${fill}" fill="url(#${id}-g${k})"/>` : ''}
        <path class="ch-line${s.dashed ? ' ch-dashed' : ''}" d="${line}" stroke="${s.color}" pathLength="1"/>
        ${n > 1 && !s.dashed ? `<circle class="ch-spark" r="3.5" fill="${s.color}"><animateMotion dur="3.2s" repeatCount="indefinite" path="${line}"/></circle>` : ''}
        ${pts.map((p, i) => `<circle class="ch-dot" cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="3" fill="#fff" stroke="${s.color}" data-i="${i}"/>`).join('')}`;
    }).join('');
    const grads = series.map((s, k) => `<linearGradient id="${id}-g${k}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${s.color}" stop-opacity="0.28"/><stop offset="1" stop-color="${s.color}" stop-opacity="0"/></linearGradient>`).join('');
    const colW = n > 1 ? (W - pad.l - pad.r) / (n - 1) : W - pad.l - pad.r;
    const hovers = labels.map((lab, i) => {
      const rows = series.map((s) => `${s.name}: ${fmt(s.values[i], money)}`).join('\n');
      return `<rect class="ch-hit" x="${(x(i) - colW / 2).toFixed(1)}" y="${pad.t}" width="${colW.toFixed(1)}" height="${H - pad.t - pad.b}" data-tip="${esc(`${lab}\n${rows}`)}"><title>${esc(`${lab}\n${rows}`)}</title></rect>`;
    }).join('');
    return `
      <div class="chart" data-chart="line">
        <svg viewBox="0 0 ${W} ${H}" class="ch-svg" role="img" aria-label="${esc(series.map((s) => s.name).join(', '))} per day">
          <defs>${grads}</defs>
          ${ticks.map((t) => `<g class="ch-tick"><line x1="${pad.l}" x2="${W - pad.r}" y1="${y(t).toFixed(1)}" y2="${y(t).toFixed(1)}"/><text x="${pad.l - 8}" y="${(y(t) + 4).toFixed(1)}" text-anchor="end">${esc(money ? Number(t).toLocaleString('en-MY') : Number.isInteger(t) ? t : t.toFixed(1))}</text></g>`).join('')}
          ${labels.map((lab, i) => (i % every === 0 || (i === n - 1 && (n - 1) % every >= every / 2) ? `<text class="ch-x" x="${x(i).toFixed(1)}" y="${H - 6}" text-anchor="middle">${esc(lab)}</text>` : '')).join('')}
          ${paths}
          ${hovers}
        </svg>
        <div class="ch-tipbox" hidden></div>
        ${series.length > 1 ? `<div class="ch-legend">${series.map((s) => `<span><i style="background:${s.color}"></i>${esc(s.name)}</span>`).join('')}</div>` : ''}
      </div>`;
  }

  // Vertical bars, one per label, rising one after another.
  function barChart(values, labels, { height = 200, color = 'var(--ink)', money = false, highlight = -1 } = {}) {
    const H = height;
    const pad = { l: 40, r: 8, t: 12, b: 26 };
    const n = labels.length;
    if (!n) return '';
    const max = nice(Math.max(1, ...values.map((v) => Number(v) || 0)));
    const slot = (W - pad.l - pad.r) / n;
    const bw = Math.max(4, Math.min(38, slot * 0.62));
    const y = (v) => pad.t + (H - pad.t - pad.b) * (1 - v / max);
    const every = Math.max(1, Math.ceil(n / 10));
    return `
      <div class="chart" data-chart="bar">
        <svg viewBox="0 0 ${W} ${H}" class="ch-svg" role="img" aria-label="Bar chart">
          ${[0, 0.5, 1].map((f) => max * f).map((t) => `<g class="ch-tick"><line x1="${pad.l}" x2="${W - pad.r}" y1="${y(t).toFixed(1)}" y2="${y(t).toFixed(1)}"/><text x="${pad.l - 8}" y="${(y(t) + 4).toFixed(1)}" text-anchor="end">${esc(Number(t).toLocaleString('en-MY'))}</text></g>`).join('')}
          ${values.map((v, i) => {
            const h = Math.max(0, H - pad.b - y(Number(v) || 0));
            const bx = pad.l + slot * i + (slot - bw) / 2;
            return `<g class="ch-bar-g" style="--i:${i}"><rect class="ch-bar${i === highlight ? ' is-hi' : ''}" x="${bx.toFixed(1)}" y="${(H - pad.b - h).toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" rx="4" fill="${i === highlight ? 'var(--tomato)' : color}" data-tip="${esc(`${labels[i]}\n${fmt(v, money)}`)}"><title>${esc(`${labels[i]}: ${fmt(v, money)}`)}</title></rect></g>`;
          }).join('')}
          ${labels.map((lab, i) => (i % every === 0 ? `<text class="ch-x" x="${(pad.l + slot * i + slot / 2).toFixed(1)}" y="${H - 6}" text-anchor="middle">${esc(lab)}</text>` : '')).join('')}
        </svg>
        <div class="ch-tipbox" hidden></div>
      </div>`;
  }

  // Donut with the big number in the middle (Movents budget style).
  function donut(parts, { size = 168, center = '', sub = '', money = false } = {}) {
    const total = parts.reduce((s, p) => s + (Number(p.value) || 0), 0);
    const r = 15.9155;
    let at = 25;
    const segs = total ? parts.filter((p) => p.value > 0).map((p, i) => {
      const pct = (p.value / total) * 100;
      const seg = `<circle class="ch-seg" style="--i:${i}" cx="21" cy="21" r="${r}" fill="none" stroke="${p.color}" stroke-width="6" stroke-dasharray="${pct.toFixed(3)} ${(100 - pct).toFixed(3)}" stroke-dashoffset="${at.toFixed(3)}"><title>${esc(`${p.label}: ${fmt(p.value, money)} (${Math.round(pct)}%)`)}</title></circle>`;
      at -= pct;
      return seg;
    }).join('') : `<circle cx="21" cy="21" r="${r}" fill="none" stroke="var(--sand)" stroke-width="6"/>`;
    return `
      <div class="donut-wrap">
        <div class="donut" style="width:${size}px;height:${size}px">
          <svg viewBox="0 0 42 42" role="img" aria-label="${esc(parts.map((p) => `${p.label} ${fmt(p.value, money)}`).join(', '))}">${segs}</svg>
          <div class="donut-mid"><b>${esc(center)}</b><span>${esc(sub)}</span></div>
        </div>
        <ul class="donut-legend">${parts.map((p) => `<li><i style="background:${p.color}"></i><span>${esc(p.label)}</span><b>${esc(fmt(p.value, money))}</b><em>${total ? Math.round((p.value / total) * 100) : 0}%</em></li>`).join('')}</ul>
      </div>`;
  }

  // A small line for number cards.
  function sparkline(values, { color = 'var(--tomato)', width = 120, height = 32 } = {}) {
    const v = values.map((x) => Number(x) || 0);
    if (v.length < 2) return '';
    const max = Math.max(1, ...v);
    const pts = v.map((x, i) => `${((i * width) / (v.length - 1)).toFixed(1)},${(height - 2 - (x / max) * (height - 4)).toFixed(1)}`);
    return `<svg class="spark" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" aria-hidden="true"><polyline points="${pts.join(' ')}" fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" pathLength="1"/></svg>`;
  }

  // Ranked horizontal bars: [{label, value, sub, thumb}]
  function rankBars(rows, { money = false, color = 'var(--ink)' } = {}) {
    const max = Math.max(1, ...rows.map((r) => Number(r.value) || 0));
    return `<ol class="rank-bars">${rows.map((r, i) => `
      <li style="--i:${i}">
        ${r.thumb ? `<img src="${esc(r.thumb)}" alt="" class="rb-thumb">` : `<span class="rb-n">${i + 1}</span>`}
        <div class="rb-body">
          <div class="rb-top"><span class="rb-label">${esc(r.label)}</span><b class="rb-val">${esc(fmt(r.value, money))}</b></div>
          <div class="rb-track"><span style="width:${Math.max(2, ((Number(r.value) || 0) / max) * 100).toFixed(1)}%;background:${r.color || color}"></span></div>
          ${r.sub ? `<div class="rb-sub">${esc(r.sub)}</div>` : ''}
        </div>
      </li>`).join('')}</ol>`;
  }

  // One tooltip per chart, following the hovered point or bar.
  document.addEventListener('pointerover', (e) => {
    const hit = e.target.closest && e.target.closest('.chart [data-tip]');
    if (!hit) return;
    const chart = hit.closest('.chart');
    const box = chart.querySelector('.ch-tipbox');
    if (!box) return;
    box.textContent = hit.getAttribute('data-tip');
    box.hidden = false;
    const cr = chart.getBoundingClientRect();
    const hr = hit.getBoundingClientRect();
    box.style.left = `${Math.min(cr.width - 150, Math.max(0, hr.left - cr.left + hr.width / 2 - 60))}px`;
    box.style.top = `${Math.max(0, hr.top - cr.top - 8)}px`;
    chart.querySelectorAll('.ch-dot').forEach((d) => d.classList.toggle('is-on', d.dataset.i === hit.dataset.i || (hit.tagName === 'rect' && hit.classList.contains('ch-hit') && d.dataset.i === String([...hit.parentNode.querySelectorAll('.ch-hit')].indexOf(hit)))));
  });
  document.addEventListener('pointerout', (e) => {
    const hit = e.target.closest && e.target.closest('.chart [data-tip]');
    if (!hit) return;
    const box = hit.closest('.chart').querySelector('.ch-tipbox');
    if (box) box.hidden = true;
  });

  window.CHARTS = { lineChart, barChart, donut, sparkline, rankBars, fmt };
})();
