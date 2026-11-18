// Sample data (demo) MCP server: a few CSV tables standing in for a business's
// spreadsheets, so connected skills can be tried without real accounts.
// Speaks MCP over stdio (newline-delimited JSON-RPC). Read tools return a
// table; the one draft tool appends a row marked as a draft to the content
// calendar only. Every result is labelled as demo data.
const fs = require('fs');
const path = require('path');
const readline = require('readline');

const DATA_DIR = process.env.SAMPLE_DATA_DIR || path.join(__dirname, 'data');
const DRAFTABLE = new Set(['content-calendar']);
const LABEL = '[DEMO DATA: sample numbers for testing, not a real business]';

// The calendar receives draft rows, so it lives outside git and is recreated
// from the committed seed whenever it's missing (delete it to reset the demo).
const calendarPath = path.join(DATA_DIR, 'content-calendar.csv');
if (!fs.existsSync(calendarPath)) {
  fs.copyFileSync(path.join(__dirname, 'content-calendar.seed.csv'), calendarPath);
}

function tableNames() {
  return fs.readdirSync(DATA_DIR).filter((f) => f.endsWith('.csv')).map((f) => f.slice(0, -4));
}

function tablePath(name) {
  if (!/^[a-z0-9-]+$/.test(name || '') || !tableNames().includes(name)) return null;
  return path.join(DATA_DIR, `${name}.csv`);
}

function csvCell(value) {
  const s = String(value == null ? '' : value);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

const TOOLS = [
  {
    name: 'list_tables',
    description: 'List the available tables and their column headers.',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'read_table',
    description: 'Read every row of one table as CSV.',
    inputSchema: { type: 'object', properties: { table: { type: 'string', description: 'Table name from list_tables' } }, required: ['table'] },
  },
  {
    name: 'add_draft_row',
    description: 'Add one row to the content-calendar table. The row is always saved with status "Draft - owner to review"; nothing is published.',
    inputSchema: {
      type: 'object',
      properties: {
        table: { type: 'string', enum: ['content-calendar'] },
        row: { type: 'object', description: 'Column name to value, using the table\'s headers', additionalProperties: { type: 'string' } },
      },
      required: ['table', 'row'],
    },
  },
];

function callTool(name, args) {
  if (name === 'list_tables') {
    const lines = tableNames().map((t) => {
      const header = fs.readFileSync(path.join(DATA_DIR, `${t}.csv`), 'utf8').split(/\r?\n/)[0];
      return `- ${t}: ${header}`;
    });
    return `${LABEL}\nTables:\n${lines.join('\n')}`;
  }
  if (name === 'read_table') {
    const p = tablePath(args && args.table);
    if (!p) throw new Error(`Unknown table "${args && args.table}". Use list_tables first.`);
    return `${LABEL}\nTable ${args.table}:\n${fs.readFileSync(p, 'utf8').trim()}`;
  }
  if (name === 'add_draft_row') {
    const table = args && args.table;
    if (!DRAFTABLE.has(table)) throw new Error('Draft rows can only be added to content-calendar.');
    const p = tablePath(table);
    const header = fs.readFileSync(p, 'utf8').split(/\r?\n/)[0].split(',');
    const row = { ...(args.row || {}), status: 'Draft - owner to review' };
    const line = header.map((h) => csvCell(row[h])).join(',');
    fs.appendFileSync(p, (fs.readFileSync(p, 'utf8').endsWith('\n') ? '' : '\n') + line + '\n');
    return `${LABEL}\nAdded a draft row to content-calendar: ${line}`;
  }
  throw new Error(`Unknown tool "${name}".`);
}

const send = (msg) => process.stdout.write(JSON.stringify(msg) + '\n');
readline.createInterface({ input: process.stdin }).on('line', (line) => {
  let req;
  try { req = JSON.parse(line); } catch { return; }
  if (req.id === undefined) return; // notifications need no reply
  try {
    if (req.method === 'initialize') {
      send({ jsonrpc: '2.0', id: req.id, result: {
        protocolVersion: (req.params && req.params.protocolVersion) || '2025-06-18',
        capabilities: { tools: {} },
        serverInfo: { name: 'sample-data', version: '1.0.0' },
      } });
    } else if (req.method === 'tools/list') {
      send({ jsonrpc: '2.0', id: req.id, result: { tools: TOOLS } });
    } else if (req.method === 'tools/call') {
      const text = callTool(req.params.name, req.params.arguments || {});
      send({ jsonrpc: '2.0', id: req.id, result: { content: [{ type: 'text', text }] } });
    } else if (req.method === 'ping') {
      send({ jsonrpc: '2.0', id: req.id, result: {} });
    } else {
      send({ jsonrpc: '2.0', id: req.id, error: { code: -32601, message: `Method not found: ${req.method}` } });
    }
  } catch (err) {
    send({ jsonrpc: '2.0', id: req.id, result: { content: [{ type: 'text', text: `Error: ${err.message}` }], isError: true } });
  }
});
