#!/usr/bin/env node
// Google Sheets draft gateway (MCP, stdio). One tool: add_draft_row.
//
// Why this exists: the mcp-google-sheets server's only "add" tool inserts
// empty rows (at the top of the sheet by default), and its tools that write
// values can overwrite any cell. So skills get reads from that server, and
// drafts only through this gateway, which can do exactly one thing:
// - APPEND one row below the existing data (values:append with
//   INSERT_ROWS, so no existing cell is ever overwritten)
// - only to a spreadsheet inside the owner's shared Drive folder
// - only into columns that already exist in the sheet's header row
// - with the sheet's "status" column always set to "Draft - owner to review"
// - with values stored as plain text (RAW), so nothing runs as a formula
//
// Env: GOOGLE_SERVICE_ACCOUNT_PATH (key file), GOOGLE_DRIVE_FOLDER_ID.
// GOOGLE_API_BASE may point at http://127.0.0.1:<port> for tests only.
const fs = require('fs');
const crypto = require('crypto');
const readline = require('readline');

const KEY_PATH = process.env.GOOGLE_SERVICE_ACCOUNT_PATH || '';
const FOLDER_ID = process.env.GOOGLE_DRIVE_FOLDER_ID || '';
const TEST_BASE = process.env.GOOGLE_API_BASE || '';
const IS_TEST = /^http:\/\/127\.0\.0\.1:\d+$/.test(TEST_BASE);
const SHEETS = IS_TEST ? TEST_BASE : 'https://sheets.googleapis.com';
const DRIVE = IS_TEST ? TEST_BASE : 'https://www.googleapis.com';
const SCOPES = 'https://www.googleapis.com/auth/spreadsheets https://www.googleapis.com/auth/drive.metadata.readonly';
const STATUS = 'Draft - owner to review';
const LABEL = '[EXTERNAL: Google Sheets, draft row only]';

const ID_RE = /^[A-Za-z0-9_-]{10,100}$/;
const SHEET_RE = /^[^'!\[\]*?:\/\\]{1,100}$/;

let cachedToken = null;

const b64url = (data) => Buffer.from(data).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');

// Service-account sign-in: a signed JWT exchanged for a 1-hour access token.
async function accessToken() {
  if (cachedToken && cachedToken.expires > Date.now() + 60000) return cachedToken.value;
  if (!KEY_PATH || !fs.existsSync(KEY_PATH)) throw new Error('The service account key file is not set up (GOOGLE_SERVICE_ACCOUNT_PATH).');
  const key = JSON.parse(fs.readFileSync(KEY_PATH, 'utf8'));
  const tokenUri = IS_TEST ? `${TEST_BASE}/token` : (key.token_uri || 'https://oauth2.googleapis.com/token');
  const now = Math.floor(Date.now() / 1000);
  const unsigned = `${b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))}.${b64url(JSON.stringify({
    iss: key.client_email, scope: SCOPES, aud: tokenUri, iat: now, exp: now + 3600,
  }))}`;
  const signature = b64url(crypto.createSign('RSA-SHA256').update(unsigned).sign(key.private_key));
  const res = await fetch(tokenUri, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${unsigned}.${signature}` }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || !body.access_token) throw new Error(`Google sign-in failed: ${body.error_description || body.error || `HTTP ${res.status}`}`);
  cachedToken = { value: body.access_token, expires: Date.now() + (body.expires_in || 3600) * 1000 };
  return cachedToken.value;
}

async function google(method, url, body) {
  const res = await fetch(url, {
    method,
    headers: { Authorization: `Bearer ${await accessToken()}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.error) throw new Error(`Google returned an error: ${(data.error && data.error.message) || `HTTP ${res.status}`}`);
  return data;
}

const a1 = (sheet, range) => encodeURIComponent(`'${sheet}'!${range}`);

async function addDraftRow(args) {
  const id = String(args.spreadsheet_id || '');
  const sheet = String(args.sheet || '');
  const row = args.row && typeof args.row === 'object' && !Array.isArray(args.row) ? args.row : null;
  if (!ID_RE.test(id)) throw new Error('spreadsheet_id must be the ID from the sheet\'s URL.');
  if (!SHEET_RE.test(sheet)) throw new Error('sheet must be a tab name without quotes or special characters.');
  if (!row) throw new Error('row must be an object of column name to value.');
  if (!FOLDER_ID) throw new Error('No shared Drive folder is set up (GOOGLE_DRIVE_FOLDER_ID).');

  // Only spreadsheets inside the owner's shared folder.
  const file = await google('GET', `${DRIVE}/drive/v3/files/${id}?fields=parents,mimeType,name&supportsAllDrives=true`);
  if (file.mimeType !== 'application/vnd.google-apps.spreadsheet') throw new Error('That file is not a Google Sheet.');
  if (!(file.parents || []).includes(FOLDER_ID)) throw new Error('That spreadsheet is not in the shared marketing folder, so no draft was saved.');

  // Columns come from the existing header row; nothing new is created.
  const header = ((await google('GET', `${SHEETS}/v4/spreadsheets/${id}/values/${a1(sheet, '1:1')}`)).values || [[]])[0]
    .map((h) => String(h).trim());
  const statusCol = header.findIndex((h) => h.toLowerCase() === 'status');
  if (statusCol === -1) throw new Error(`The "${sheet}" tab needs a "status" column in its first row before drafts can be saved there.`);
  const lower = header.map((h) => h.toLowerCase());
  const unknown = Object.keys(row).filter((k) => k.toLowerCase() !== 'status' && !lower.includes(k.trim().toLowerCase()));
  if (unknown.length) throw new Error(`Unknown columns: ${unknown.join(', ')}. The tab's columns are: ${header.join(', ')}.`);

  const values = header.map((h, i) => {
    if (i === statusCol) return STATUS;
    const keyName = Object.keys(row).find((k) => k.trim().toLowerCase() === h.toLowerCase());
    return keyName === undefined ? '' : String(row[keyName]).slice(0, 1000);
  });

  const result = await google('POST',
    `${SHEETS}/v4/spreadsheets/${id}/values/${a1(sheet, 'A1')}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,
    { values: [values] });
  return { saved_to: `${file.name} > ${sheet}`, range: result.updates && result.updates.updatedRange, row: Object.fromEntries(header.map((h, i) => [h, values[i]])) };
}

const TOOLS = {
  add_draft_row: {
    description: `Save one draft row at the bottom of a tab in a Google Sheet in the owner's shared marketing folder (e.g. a content calendar). Uses the tab's existing column names; the "status" column is always set to "${STATUS}". Never overwrites or deletes anything, and nothing is published.`,
    schema: {
      type: 'object',
      properties: {
        spreadsheet_id: { type: 'string', description: 'The spreadsheet ID (from list_spreadsheets or the sheet URL)' },
        sheet: { type: 'string', description: 'The tab name, e.g. "Calendar"' },
        row: { type: 'object', description: 'Column name to value, using the tab\'s header row', additionalProperties: { type: 'string' } },
      },
      required: ['spreadsheet_id', 'sheet', 'row'],
    },
    run: addDraftRow,
  },
};

const send = (msg) => process.stdout.write(JSON.stringify(msg) + '\n');
readline.createInterface({ input: process.stdin }).on('line', async (line) => {
  let req;
  try { req = JSON.parse(line); } catch { return; }
  if (req.id === undefined) return;
  if (req.method === 'initialize') {
    return send({ jsonrpc: '2.0', id: req.id, result: {
      protocolVersion: (req.params && req.params.protocolVersion) || '2025-06-18',
      capabilities: { tools: {} },
      serverInfo: { name: 'sheets-draft-gateway', version: '1.0.0' },
    } });
  }
  if (req.method === 'tools/list') {
    return send({ jsonrpc: '2.0', id: req.id, result: { tools: Object.entries(TOOLS).map(([name, t]) => ({ name, description: t.description, inputSchema: t.schema })) } });
  }
  if (req.method === 'ping') return send({ jsonrpc: '2.0', id: req.id, result: {} });
  if (req.method === 'tools/call') {
    const tool = TOOLS[req.params && req.params.name];
    try {
      if (!tool) throw new Error(`Unknown tool "${req.params && req.params.name}".`);
      const data = await tool.run((req.params && req.params.arguments) || {});
      return send({ jsonrpc: '2.0', id: req.id, result: { content: [{ type: 'text', text: `${LABEL}\n${JSON.stringify(data, null, 2)}` }] } });
    } catch (err) {
      return send({ jsonrpc: '2.0', id: req.id, result: { content: [{ type: 'text', text: `Error: ${err.message}` }], isError: true } });
    }
  }
  send({ jsonrpc: '2.0', id: req.id, error: { code: -32601, message: `Method not found: ${req.method}` } });
});
