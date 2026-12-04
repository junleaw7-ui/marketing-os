// Insights: where the reading skills' results live (performance-mining,
// audience-analysis, competitor-analysis, content-strategy-and-bets,
// trend-monitoring). Drafts are for things ready to post; findings go here.
//
// A chart or table make card only names its source (app, table, columns).
// This module reads those rows itself, at view time, from the app or the
// attached file, so every number on a chart was really there. Nothing the
// model typed is ever plotted.

const { unwrapLines } = require('./unwrap');
const fs = require('fs');
const path = require('path');

const INSIGHT_SKILLS = ['performance-mining', 'audience-analysis', 'competitor-analysis', 'content-strategy-and-bets', 'trend-monitoring'];
const MAX_REPORTS = 30;
const MAX_ROWS = 200;
const CACHE_MS = 2 * 60 * 1000;
const TOTAL_RE = /^(total|grand total|sum|jumlah|合计|总计)\b/i;

// "Content calendar → Enquiries & sales", "sales.xlsx > Nov", "a / b"
function splitTable(table) {
  return String(table || '').split(/\s*(?:→|›|»|>|\|)\s*/).map((s) => s.trim()).filter(Boolean);
}

const norm = (s) => String(s || '').trim().toLowerCase().replace(/[\s_-]+/g, '_');

// Picks the named columns from a header row + rows. Returns { columns, rows }
// or { error } naming the columns that do exist.
function pickColumns(allRows, wanted) {
  const rows = (allRows || []).filter((r) => Array.isArray(r) && r.some((c) => String(c ?? '').trim() !== ''));
  if (!rows.length) return { error: 'That table is empty.' };
  const header = rows[0].map((h) => String(h ?? '').trim());
  const idx = wanted.map((w) => header.findIndex((h) => norm(h) === norm(w)));
  const missing = wanted.filter((w, i) => idx[i] === -1);
  if (missing.length) return { error: `Column${missing.length > 1 ? 's' : ''} ${missing.map((m) => `"${m}"`).join(', ')} not found. The columns are: ${header.filter(Boolean).join(', ')}.` };
  const body = rows.slice(1).map((r) => idx.map((i) => String(r[i] ?? '').trim()));
  return { columns: idx.map((i) => header[i]), rows: body.slice(0, MAX_ROWS), truncated: body.length > MAX_ROWS };
}

// A trend check's scorecard: four Yes / Partly / No lines and the verdict,
// read from the text trend-monitoring writes (its fixed output format).
const SCORE_LINES = [['brand', 'Fits our brand'], ['customers', 'Fits our customers'], ['effort', 'Easy to make'], ['timing', 'Good timing']];
function trendScorecard(body) {
  const text = String(body || '');
  const line = (label) => {
    const m = text.match(new RegExp(`^\\s*\\**${label}:?\\**\\s*:?\\s*\\**(Yes|Partly|No)\\b\\**\\s*[—–-]?\\s*(.*)$`, 'im'));
    return m ? { score: m[1].charAt(0).toUpperCase() + m[1].slice(1).toLowerCase(), why: m[2].trim() } : null;
  };
  const rows = SCORE_LINES.map(([key, label]) => ({ key, label, ...(line(label) || {}) })).filter((r) => r.score);
  const v = text.match(/^\s*\**Fit for [^:\n]*:?\**\s*:?\s*\**(Use it|Maybe|Skip)\b\**\s*[—–-]?\s*(.*)$/im);
  const trend = text.match(/^\s*Trend Check\s*[—–-]\s*(.+?)(?:,\s*\d{4}-\d{2}-\d{2})?\s*$/im);
  const how = text.match(/^\s*How to join in\s*:\s*(.+)$/im);
  if (!rows.length && !v) return null;
  return { trend: trend ? trend[1].trim() : '', rows, verdict: v ? v[1] : '', why: v ? v[2].trim() : '', how: how ? how[1].trim() : '' };
}

function createInsights({ root, outputDir, filenameRe, parseOutputFile, decodeCards, files, connectors, sheets, now = () => Date.now() }) {
  const cache = new Map();

  function linked(business, appId) {
    const app = connectors.list(business).find((a) => a.id === appId);
    return Boolean(app && app.linked);
  }

  function reportOf(filename) {
    const m = filename.match(filenameRe);
    if (!m) return null;
    let parsed;
    try { parsed = parseOutputFile(fs.readFileSync(path.join(outputDir, filename), 'utf8')); } catch { return null; }
    const skill = parsed.skill || m[2];
    return {
      filename,
      business: m[1] || '',
      skill,
      timestamp: parsed.timestamp || Number(m[3]),
      brief: parsed.brief || '',
      apps: String(parsed.apps || '').replace(/Sample data \(demo\)/g, 'Business records'),
      files: parsed.files || '',
      cards: decodeCards(parsed.make, skill),
      body: unwrapLines(parsed.body),
      scorecard: skill === 'trend-monitoring' ? trendScorecard(parsed.body) : null,
    };
  }

// The reading skills' results for one business, newest first.
  function list(business) {
    if (!fs.existsSync(outputDir)) return [];
    const out = [];
    for (const f of fs.readdirSync(outputDir)) {
      const m = f.match(filenameRe);
      if (!m || (m[1] || '') !== business || !INSIGHT_SKILLS.includes(m[2])) continue;
      out.push({ f, t: Number(m[3]) });
    }
    return out.sort((a, b) => b.t - a.t).slice(0, MAX_REPORTS).map(({ f }) => reportOf(f)).filter(Boolean);
  }

  async function readSource(business, source) {
    const parts = splitTable(source.table);
    if (source.app === 'file') {
      const want = (parts[0] || '').toLowerCase();
      const meta = files.list(business).find((f) => f.name.toLowerCase() === want);
      if (!meta) return { error: `The attached file "${parts[0]}" is no longer here.` };
      const sheetList = files.sheets(business, meta.id);
      if (!sheetList) return { error: `"${meta.name}" is not a sheet, so it can't be charted.` };
      const sheet = parts[1] ? sheetList.find((s) => s.name.toLowerCase() === parts[1].toLowerCase()) : sheetList.find((s) => s.rows.length);
      if (!sheet) return { error: `"${meta.name}" has no sheet called "${parts[1]}".` };
      return { rows: sheet.rows, label: `Attached file › ${meta.name}${sheetList.length > 1 ? ` › ${sheet.name}` : ''}` };
    }
    if (source.app === 'sample-data') {
      if (!linked(business, 'sample-data')) return { error: 'Business records is not switched on for this business.' };
      const name = (parts[0] || '').toLowerCase().replace(/\.csv$/, '');
      if (!/^[a-z0-9-]+$/.test(name)) return { error: `There is no table called "${parts[0]}".` };
      const file = path.join(connectors.recordsDir(business), `${name}.csv`);
      if (!fs.existsSync(file)) return { error: `There is no table called "${parts[0]}".` };
      const { parseCsv } = require('./files');
      return { rows: parseCsv(fs.readFileSync(file, 'utf8')), label: `Business records › ${name}`, demo: true };
    }
    if (source.app === 'google-sheets') {
      if (!linked(business, 'google-sheets')) return { error: 'Google Sheets is not switched on for this business.' };
      const t = await sheets.readTab(parts[0], parts[1]);
      return { rows: t.rows, label: `Google Sheets › ${t.spreadsheet} › ${t.tab}` };
    }
    if (source.app === 'meta') return { error: 'Charts straight from Facebook and Instagram are not drawn here yet. Your ad numbers are on the Ad results page.' };
    return { error: 'Unknown source.' };
  }

  // The rows behind one chart or table card of a report, read now.
  async function cardData(business, filename, index) {
    const m = String(filename || '').match(filenameRe);
    if (!m || (m[1] || '') !== business || !INSIGHT_SKILLS.includes(m[2])) return { error: 'That report is not here.' };
    const report = reportOf(filename);
    const card = report && report.cards[Number(index)];
    if (!card || (card.type !== 'chart' && card.type !== 'table')) return { error: 'That chart is not here.' };
    const key = `${business}|${filename}|${index}`;
    const hit = cache.get(key);
    if (hit && now() - hit.at < CACHE_MS) return hit.value;

    let value;
    try {
      const src = await readSource(business, card.source);
      if (src.error) value = { error: src.error };
      else {
        const wanted = card.type === 'chart' ? [card.x, ...card.y] : card.source.columns;
        const picked = pickColumns(src.rows, wanted);
        if (picked.error) value = { error: picked.error };
        else {
          // A "Total" row would plot as one more week; it stays in tables only.
          const rows = card.type === 'chart' ? picked.rows.filter((r) => r[0] && !TOTAL_RE.test(r[0])) : picked.rows;
          const flat = src.rows.flat().map((c) => String(c ?? ''));
          value = {
            type: card.type, kind: card.kind, title: card.title,
            columns: picked.columns, rows, truncated: picked.truncated,
            source: src.label, readAt: now(),
            demo: Boolean(src.demo),
            example: flat.some((c) => /\[EXAMPLE\]|made-up numbers/i.test(c)),
          };
        }
      }
    } catch (err) {
      value = { error: `Couldn't read the numbers: ${err.message}` };
    }
    cache.set(key, { at: now(), value });
    return value;
  }

  return { list, cardData, readSource, INSIGHT_SKILLS };
}

module.exports = { createInsights, pickColumns, splitTable, trendScorecard, INSIGHT_SKILLS };
