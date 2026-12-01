// Read-only Google Sheets access for the server itself (Insights charts).
// Skills read Sheets through the MCP server; this is the dashboard reading
// the same shared folder to draw a chart from the rows a make card names.
// Read-only scopes, and only spreadsheets inside GOOGLE_DRIVE_FOLDER_ID.

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const SCOPES = 'https://www.googleapis.com/auth/drive.readonly https://www.googleapis.com/auth/spreadsheets.readonly';

function createSheetsReader({ env = process.env, fetchFn = (...a) => fetch(...a), now = () => Date.now() } = {}) {
  let token = null;

  function keyFile() {
    const p = env.GOOGLE_SERVICE_ACCOUNT_PATH;
    if (!p) throw new Error('Google Sheets is not set up (GOOGLE_SERVICE_ACCOUNT_PATH).');
    return JSON.parse(fs.readFileSync(path.resolve(p), 'utf8'));
  }

  async function accessToken() {
    if (token && token.expires > now() + 60000) return token.value;
    const k = keyFile();
    const b = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
    const t = Math.floor(now() / 1000);
    const unsigned = `${b({ alg: 'RS256', typ: 'JWT' })}.${b({ iss: k.client_email, scope: SCOPES, aud: k.token_uri, iat: t, exp: t + 3600 })}`;
    const jwt = `${unsigned}.${crypto.sign('RSA-SHA256', Buffer.from(unsigned), k.private_key).toString('base64url')}`;
    const res = await fetchFn(k.token_uri, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: `grant_type=${encodeURIComponent('urn:ietf:params:oauth:grant-type:jwt-bearer')}&assertion=${jwt}`,
    });
    const data = await res.json().catch(() => ({}));
    if (!data.access_token) throw new Error('Google Sheets sign-in failed.');
    token = { value: data.access_token, expires: now() + (data.expires_in || 3600) * 1000 };
    return token.value;
  }

  async function get(url) {
    const res = await fetchFn(url, { headers: { authorization: `Bearer ${await accessToken()}` } });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error((data.error && data.error.message) || `Google returned ${res.status}.`);
    return data;
  }

  // Rows of one tab. `spreadsheet` is a file name in the shared folder;
  // `tab` is optional (the first tab when missing).
  async function readTab(spreadsheet, tab) {
    const folder = env.GOOGLE_DRIVE_FOLDER_ID;
    if (!folder || !/^[A-Za-z0-9_-]+$/.test(folder)) throw new Error('Google Sheets is not set up (GOOGLE_DRIVE_FOLDER_ID).');
    const name = String(spreadsheet || '').replace(/'/g, "\\'");
    const q = encodeURIComponent(`'${folder}' in parents and trashed=false and mimeType='application/vnd.google-apps.spreadsheet' and name='${name}'`);
    const found = await get(`https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name)&supportsAllDrives=true&includeItemsFromAllDrives=true`);
    const file = (found.files || [])[0];
    if (!file) throw new Error(`No sheet called "${spreadsheet}" in the shared Google Drive folder.`);
    const meta = await get(`https://sheets.googleapis.com/v4/spreadsheets/${file.id}?fields=sheets(properties(title))`);
    const titles = (meta.sheets || []).map((s) => s.properties.title);
    const title = tab ? titles.find((t) => t.toLowerCase() === String(tab).toLowerCase()) : titles[0];
    if (!title) throw new Error(`"${spreadsheet}" has no tab called "${tab}". Its tabs: ${titles.join(', ')}.`);
    const range = encodeURIComponent(`'${title.replace(/'/g, "''")}'!A1:Z500`);
    const values = await get(`https://sheets.googleapis.com/v4/spreadsheets/${file.id}/values/${range}`);
    return { spreadsheet: file.name, tab: title, rows: values.values || [] };
  }

  return { readTab };
}

module.exports = { createSheetsReader };
