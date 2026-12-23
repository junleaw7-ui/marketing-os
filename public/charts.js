/* ---------- Charts (SVG, no library) ----------
 * Drawn from numbers the server counted; these functions only draw them.
 * Style follows the Component Library's Living Charts: fixed figures that
 * never sit still. A soft light travels each line (a gradient mask, not a
 * dash, so it fades in and out at both ends), points breathe one after
 * another, bars are caught by a sweeping shimmer, and the ring turns
 * slowly. The motion is in how the numbers are drawn, never in the numbers:
 * every bar and point rests at its real value. Hover snaps a dashed
 * crosshair to the nearest point and the tooltip glides between points.
 * Reduced motion stops all of it (components.css).
 *
 * series: [{ name, color, values: [number|null], dashed }], labels: [string]
 */
(function () {
  const W = 640;
  const esc = (s) => (window.escapeHtml ? window.escapeHtml(s) : String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));
  const nice = (max) => {
    if (max <= 0) return 1;
    const p = 10 ** Math.floor(Math.log10(max));
    const n = max / p;
    return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p;
  };
  const fmt = (v, money) => (v === null || v === undefined ? '–' : money ? `RM ${Number(v).toLocaleString('en-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : Number(v).toLocaleString('en-MY'));
  let uid = 0;
  const nextId = (p) => `${p}${uid += 1}`;

  // The travelling light: a gradient rect slides through a mask, so whatever
  // is drawn inside the mask lights up as it passes and fades at both ends.
  // Ids are per chart, or every chart would share the first one's sweep.
  function sweepDefs(id, w, h, { frac = 0.42, dur = 4.5 } = {}) {
    const sw = w * frac;
    return `
      <linearGradient id="${id}-sg" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="0.35" stop-color="#fff" stop-opacity="0.7"/>
        <stop offset="0.5" stop-color="#fff" stop-opacity="1"/><stop offset="0.65" stop-color="#fff" stop-opacity="0.7"/>
        <stop offset="1" stop-color="#fff" stop-opacity="0"/>
      </linearGradient>
      <mask id="${id}-sm" maskUnits="userSpaceOnUse" x="${-w}" y="-20" width="${w * 3}" height="${h + 40}">
        <rect class="lv-sweep" y="-20" width="${sw.toFixed(1)}" height="${h + 40}" fill="url(#${id}-sg)" style="--from:${(-sw).toFixed(1)}px;--to:${w}px;animation-duration:${dur}s"/>
      </mask>`;
  }

  // A path through the points, broken where a value is missing.
  function pathOf(pts) {
    let d = '';
    pts.forEach((p, i) => { if (p) d += `${d && pts[i - 1] ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`; });
    return d;
  }

  // The hover layer every chart shares: x of each point, the top y at that
  // x, and the tooltip for it. Read by the pointer handlers at the bottom.
  function plotAttrs({ w, h, xs, ys, tips }) {
    return `tabindex="0" data-w="${w}" data-h="${h}" data-xs="${xs.map((x) => x.toFixed(1)).join(',')}" data-ys="${ys.map((y) => y.toFixed(1)).join(',')}" data-tips="${esc(JSON.stringify(tips))}"`;
  }
  // Tooltip body: the point's label, then one row per series with its dot.
  function tipHtml(label, rows) {
    return `<p class="lv-tip-h">${esc(label)}</p>${rows.map((r) => `<p class="lv-tip-r"><i style="background:${r.color}"></i><span>${esc(r.name)}</span><b>${esc(r.value)}</b></p>`).join('')}`;
  }

  // Line or area chart with a y axis and x labels.
  function lineChart(series, labels, { height = 220, area = true, money = false, stacked = false } = {}) {
    const id = nextId('lc');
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
    const tops = labels.map(() => H - pad.b);
    const dots = n <= 45;
    const marks = series.map((s, k) => {
      const vals = s.values.map((v, i) => (Number(v) || 0) + (stacked ? base[i] : 0));
      const low = stacked ? base.slice() : labels.map(() => 0);
      if (stacked) vals.forEach((v, i) => { base[i] = v; });
      const pts = vals.map((v, i) => [x(i), y(v)]);
      pts.forEach((p, i) => { tops[i] = Math.min(tops[i], p[1]); });
      const line = pathOf(pts);
      const fill = `${line} ${low.map((v, i) => [x(i), y(v)]).reverse().map((p) => `L${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ')} Z`;
      return `
        ${area ? `<path class="ch-area" d="${fill}" fill="url(#${id}-g${k})"/>` : ''}
        <path class="ch-line lv-base${s.dashed ? ' ch-dashed' : ''}" d="${line}" stroke="${s.color}" pathLength="1"/>
        ${n > 1 && !s.dashed ? `<g class="lv-glow" mask="url(#${id}-sm)"><path d="${line}" stroke="${s.color}" class="lv-halo"/><path d="${line}" stroke="${s.color}" class="lv-core"/></g>` : ''}
        ${dots ? pts.map((p, i) => `<circle class="lv-pt" style="--i:${i}" data-i="${i}" cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="3" fill="${s.color}"/>`).join('') : ''}`;
    }).join('');
    const grads = series.map((s, k) => `<linearGradient id="${id}-g${k}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${s.color}" stop-opacity="0.34"/><stop offset="1" stop-color="${s.color}" stop-opacity="0.02"/></linearGradient>`).join('');
    const tips = labels.map((lab, i) => tipHtml(lab, series.map((s) => ({ name: s.name, color: s.color, value: fmt(s.values[i], money) }))));
    return `
      <div class="chart lv-chart" data-chart="line">
        <div class="lv-plot" ${plotAttrs({ w: W, h: H, xs: labels.map((_, i) => x(i)), ys: tops, tips })}>
          <svg viewBox="0 0 ${W} ${H}" class="ch-svg" role="img" aria-label="${esc(series.map((s) => s.name).join(', '))} per day">
            <defs>${grads}${sweepDefs(id, W, H)}</defs>
            ${ticks.map((t) => `<g class="ch-tick"><line x1="${pad.l}" x2="${W - pad.r}" y1="${y(t).toFixed(1)}" y2="${y(t).toFixed(1)}"/><text x="${pad.l - 8}" y="${(y(t) + 4).toFixed(1)}" text-anchor="end">${esc(money ? Number(t).toLocaleString('en-MY') : Number.isInteger(t) ? t : t.toFixed(1))}</text></g>`).join('')}
            ${labels.map((lab, i) => (i % every === 0 || (i === n - 1 && (n - 1) % every >= every / 2) ? `<text class="ch-x lv-x" data-i="${i}" x="${x(i).toFixed(1)}" y="${H - 6}" text-anchor="middle">${esc(lab)}</text>` : '')).join('')}
            <line class="lv-cross" x1="0" x2="0" y1="${pad.t}" y2="${H - pad.b}" visibility="hidden"/>
            ${marks}
          </svg>
          <div class="lv-tip" hidden></div>
        </div>
        ${series.length > 1 ? `<div class="ch-legend">${series.map((s) => `<span><i style="background:${s.color}"></i>${esc(s.name)}</span>`).join('')}</div>` : ''}
      </div>`;
  }

  // Vertical bars, one per label: they rise one after another, then a
  // shimmer sweeps across them. Each rests at its real value.
  function barChart(values, labels, { height = 200, color = 'var(--ink)', money = false, highlight = -1 } = {}) {
    const id = nextId('bc');
    const H = height;
    const pad = { l: 40, r: 8, t: 12, b: 26 };
    const n = labels.length;
    if (!n) return '';
    const max = nice(Math.max(1, ...values.map((v) => Number(v) || 0)));
    const slot = (W - pad.l - pad.r) / n;
    const bw = Math.max(4, Math.min(38, slot * 0.62));
    const y = (v) => pad.t + (H - pad.t - pad.b) * (1 - v / max);
    const every = Math.max(1, Math.ceil(n / 10));
    const bars = values.map((v, i) => {
      const h = Math.max(0, H - pad.b - y(Number(v) || 0));
      const bx = pad.l + slot * i + (slot - bw) / 2;
      return { x: bx, y: H - pad.b - h, h, fill: i === highlight ? 'var(--tomato)' : color, i };
    });
    const rect = (b, cls, fill) => `<rect class="${cls}" data-i="${b.i}" x="${b.x.toFixed(1)}" y="${b.y.toFixed(1)}" width="${bw.toFixed(1)}" height="${b.h.toFixed(1)}" rx="4" fill="${fill}"/>`;
    const tips = labels.map((lab, i) => tipHtml(lab, [{ name: money ? 'Sales' : 'Total', color: bars[i].fill, value: fmt(values[i], money) }]));
    return `
      <div class="chart lv-chart" data-chart="bar">
        <div class="lv-plot" ${plotAttrs({ w: W, h: H, xs: bars.map((b) => b.x + bw / 2), ys: bars.map((b) => b.y), tips })}>
          <svg viewBox="0 0 ${W} ${H}" class="ch-svg" role="img" aria-label="${esc(labels.map((l, i) => `${l} ${fmt(values[i], money)}`).join(', '))}">
            <defs>${sweepDefs(id, W, H, { frac: 0.3, dur: 3.6 })}
              <linearGradient id="${id}-bg" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-opacity="0.45" stop-color="#000"/><stop offset="1" stop-opacity="0" stop-color="#000"/></linearGradient>
            </defs>
            ${[0, 0.5, 1].map((f) => max * f).map((t) => `<g class="ch-tick"><line x1="${pad.l}" x2="${W - pad.r}" y1="${y(t).toFixed(1)}" y2="${y(t).toFixed(1)}"/><text x="${pad.l - 8}" y="${(y(t) + 4).toFixed(1)}" text-anchor="end">${esc(Number(t).toLocaleString('en-MY'))}</text></g>`).join('')}
            <line class="lv-cross" x1="0" x2="0" y1="${pad.t}" y2="${H - pad.b}" visibility="hidden"/>
            ${bars.map((b) => `<g class="ch-bar-g" style="--i:${b.i}">${rect(b, `ch-bar lv-bar${b.i === highlight ? ' is-hi' : ''}`, b.fill)}${rect(b, 'lv-bar-shade', `url(#${id}-bg)`)}</g>`).join('')}
            <g class="lv-glow lv-shimmer" mask="url(#${id}-sm)">${bars.map((b) => rect(b, 'lv-bar-lit', '#fff')).join('')}</g>
            ${labels.map((lab, i) => (i % every === 0 ? `<text class="ch-x lv-x" data-i="${i}" x="${(pad.l + slot * i + slot / 2).toFixed(1)}" y="${H - 6}" text-anchor="middle">${esc(lab)}</text>` : '')).join('')}
          </svg>
          <div class="lv-tip" hidden></div>
        </div>
      </div>`;
  }

  // The ring: segments breathe one after another and the whole ring turns
  // slowly, with the big number in the middle.
  function donut(parts, { size = 168, center = '', sub = '', money = false } = {}) {
    const total = parts.reduce((s, p) => s + (Number(p.value) || 0), 0);
    const r = 15.9155;
    let at = 25;
    const segs = total ? parts.filter((p) => p.value > 0).map((p, i) => {
      const pct = (p.value / total) * 100;
      const gap = parts.filter((q) => q.value > 0).length > 1 ? Math.min(1.2, pct / 3) : 0;
      const seg = `<circle class="ch-seg lv-seg" style="--i:${i}" cx="21" cy="21" r="${r}" fill="none" stroke="${p.color}" stroke-linecap="round" stroke-dasharray="${(pct - gap).toFixed(3)} ${(100 - pct + gap).toFixed(3)}" stroke-dashoffset="${at.toFixed(3)}"><title>${esc(`${p.label}: ${fmt(p.value, money)} (${Math.round(pct)}%)`)}</title></circle>`;
      at -= pct;
      return seg;
    }).join('') : `<circle cx="21" cy="21" r="${r}" fill="none" stroke="var(--sand)" stroke-width="6"/>`;
    return `
      <div class="donut-wrap lv-ring-wrap">
        <div class="donut" style="width:${size}px;height:${size}px">
          <div class="lv-ring"><svg viewBox="0 0 42 42" role="img" aria-label="${esc(parts.map((p) => `${p.label} ${fmt(p.value, money)}`).join(', '))}">${segs}</svg></div>
          <div class="donut-mid"><b class="lv-breathe"${String(center).length > 6 ? ' style="font-size:var(--fs-lg)"' : ''}>${esc(center)}</b><span>${esc(sub)}</span></div>
        </div>
        <ul class="donut-legend">${parts.map((p, i) => `<li><i class="lv-dot" style="background:${p.color};--i:${i}"></i><span>${esc(p.label)}</span><b>${esc(fmt(p.value, money))}</b><em>${total ? Math.round((p.value / total) * 100) : 0}%</em></li>`).join('')}</ul>
      </div>`;
  }

  // A small line for number cards, with the same travelling light. A
  // missing day breaks the line rather than dropping it to 0.
  function sparkline(values, { color = 'var(--tomato)', width = 120, height = 32 } = {}) {
    const v = values.map((x) => (x === null || x === undefined || x === '' || Number.isNaN(Number(x)) ? null : Number(x)));
    const nums = v.filter((x) => x !== null);
    if (v.length < 2 || nums.length < 2) return '';
    const id = nextId('sp');
    const min = Math.min(...nums);
    const span = Math.max(...nums) - min || 1;
    const pts = v.map((x, i) => (x === null ? null : [(i * width) / (v.length - 1), height - ((x - min) / span) * (height - 5) - 2.5]));
    const d = pathOf(pts);
    return `<svg class="spark lv-spark" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" style="color:${color}" aria-hidden="true">
      <defs>${sweepDefs(id, width, height, { frac: 0.55, dur: 5 })}</defs>
      <path class="lv-spark-base" d="${d}" pathLength="1"/>
      <g class="lv-glow" mask="url(#${id}-sm)"><path class="lv-spark-core" d="${d}"/></g>
    </svg>`;
  }

  // Ranked horizontal bars: [{label, value, sub, thumb}]
  function rankBars(rows, { money = false, color = 'var(--ink)' } = {}) {
    const max = Math.max(1, ...rows.map((r) => Number(r.value) || 0));
    return `<ol class="rank-bars">${rows.map((r, i) => `
      <li style="--i:${i}">
        ${r.thumb ? `<img src="${esc(r.thumb)}" alt="" class="rb-thumb">` : `<span class="rb-n">${i + 1}</span>`}
        <div class="rb-body">
          <div class="rb-top"><span class="rb-label">${esc(r.label)}</span><b class="rb-val">${esc(fmt(r.value, money))}</b></div>
          <div class="rb-track"><span class="lv-fill" style="width:${Math.max(2, ((Number(r.value) || 0) / max) * 100).toFixed(1)}%;background:${r.color || color}"></span></div>
          ${r.sub ? `<div class="rb-sub">${esc(r.sub)}</div>` : ''}
        </div>
      </li>`).join('')}</ol>`;
  }

  /* ---------- Hover: shared by every .lv-plot (these charts and Insights) ---------- */
  // Snaps to the nearest point through the viewBox scale; the crosshair
  // jumps there and the tooltip glides (its left/top have a spring-like
  // transition in CSS) instead of reappearing at each point.
  function plotData(plot) {
    if (!plot.lvData) {
      let tips = [];
      try { tips = JSON.parse(plot.dataset.tips || '[]'); } catch (e) { tips = []; }
      plot.lvData = {
        w: Number(plot.dataset.w), h: Number(plot.dataset.h), tips,
        xs: (plot.dataset.xs || '').split(',').map(Number), ys: (plot.dataset.ys || '').split(',').map(Number),
      };
    }
    return plot.lvData;
  }
  function setActive(plot, i) {
    const d = plotData(plot);
    if (plot.lvActive === i) return;
    plot.lvActive = i;
    const cross = plot.querySelector('.lv-cross');
    const tip = plot.querySelector('.lv-tip');
    plot.querySelectorAll('.lv-pt.is-on, .lv-x.is-on, .lv-bar.is-on, .ic-dot.is-on, .ic-bar.is-on').forEach((el) => el.classList.remove('is-on'));
    if (i === null) {
      if (cross) cross.setAttribute('visibility', 'hidden');
      if (tip) tip.classList.remove('is-on');
      plot.classList.remove('is-hover');
      return;
    }
    plot.classList.add('is-hover');
    plot.querySelectorAll(`[data-i="${i}"]`).forEach((el) => { if (el.matches('.lv-pt, .lv-x, .lv-bar, .ic-dot, .ic-bar')) el.classList.add('is-on'); });
    if (cross) { cross.setAttribute('x1', d.xs[i]); cross.setAttribute('x2', d.xs[i]); cross.setAttribute('visibility', 'visible'); }
    if (!tip) return;
    const box = plot.querySelector('svg').getBoundingClientRect();
    const scale = box.width / d.w;
    const wasHidden = tip.hidden;
    tip.innerHTML = d.tips[i] || '';
    tip.hidden = false;
    const half = tip.offsetWidth / 2 + 4;
    const left = Math.min(Math.max(d.xs[i] * scale, half), box.width - half);
    // Below the point, unless that would run off the bottom.
    let top = d.ys[i] * scale + 14;
    if (top + tip.offsetHeight > box.height) top = Math.max(0, d.ys[i] * scale - tip.offsetHeight - 14);
    if (wasHidden || !tip.classList.contains('is-on')) {
      // First show: no glide from wherever it was last time.
      tip.style.transition = 'none';
      tip.style.left = `${left}px`; tip.style.top = `${top}px`;
      void tip.offsetWidth;
      tip.style.transition = '';
    } else { tip.style.left = `${left}px`; tip.style.top = `${top}px`; }
    tip.classList.add('is-on');
  }
  function nearest(plot, clientX) {
    const d = plotData(plot);
    const box = plot.querySelector('svg').getBoundingClientRect();
    const vx = ((clientX - box.left) / box.width) * d.w;
    let best = 0;
    d.xs.forEach((x, k) => { if (Math.abs(x - vx) < Math.abs(d.xs[best] - vx)) best = k; });
    return best;
  }
  document.addEventListener('pointermove', (e) => {
    const plot = e.target.closest && e.target.closest('.lv-plot');
    if (plot && plot.dataset.xs) setActive(plot, nearest(plot, e.clientX));
  });
  document.addEventListener('pointerout', (e) => {
    const plot = e.target.closest && e.target.closest('.lv-plot');
    if (plot && !(e.relatedTarget && plot.contains(e.relatedTarget))) setActive(plot, null);
  });
  // Keyboard: the plot is focusable; arrows step through the points.
  document.addEventListener('keydown', (e) => {
    const plot = e.target.closest && e.target.closest('.lv-plot');
    if (!plot || !['ArrowLeft', 'ArrowRight', 'Escape'].includes(e.key)) return;
    e.preventDefault();
    const n = plotData(plot).xs.length;
    if (e.key === 'Escape') { setActive(plot, null); return; }
    const at = plot.lvActive === null || plot.lvActive === undefined ? (e.key === 'ArrowRight' ? -1 : n) : plot.lvActive;
    setActive(plot, Math.max(0, Math.min(n - 1, at + (e.key === 'ArrowRight' ? 1 : -1))));
  });
  document.addEventListener('focusout', (e) => {
    const plot = e.target.closest && e.target.closest('.lv-plot');
    if (plot) setActive(plot, null);
  });

  window.CHARTS = { lineChart, barChart, donut, sparkline, rankBars, fmt, sweepDefs, tipHtml, plotAttrs, pathOf };
})();
