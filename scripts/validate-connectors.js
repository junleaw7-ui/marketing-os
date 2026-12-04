// Checks connectors.json before it can reach a skill run.
//
//   node scripts/validate-connectors.js
//
// For every app:
// - each skill it names exists in skills/, with access "read" or "read+draft"
// - no tool is listed twice, and read tools don't look like writes
// - a skill with only "read" access is not the only reason draft tools exist
// For apps whose MCP server is local (command "node"), it also starts the
// server, asks for its tool list, and fails if any tool the server offers is
// not classified as read, draft, or blocked: a new tool must be classified on
// purpose before any skill can see it.
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const ROOT = path.join(__dirname, '..');
const catalog = JSON.parse(fs.readFileSync(path.join(ROOT, 'connectors.json'), 'utf8'));
delete catalog._comment;

const skills = new Set();
for (const stage of fs.readdirSync(path.join(ROOT, 'skills'))) {
  const dir = path.join(ROOT, 'skills', stage);
  if (!fs.statSync(dir).isDirectory()) continue;
  for (const name of fs.readdirSync(dir)) {
    if (fs.existsSync(path.join(dir, name, 'SKILL.md'))) skills.add(name);
  }
}

// Words that mean a tool changes something outside this system.
const WRITE_WORDS = /(^|_)(post|publish|send|create|update|delete|remove|share|activate|pause|schedule|upload|reply|comment_create|edit|write|set|add|insert|batch|copy|rename|move)(_|$)/;

const problems = [];
const fail = (app, msg) => problems.push(`${app}: ${msg}`);

function listTools(app, mcp) {
  return new Promise((resolve) => {
    const expand = (s) => String(s)
      .replace(/\$\{PROJECT_ROOT\}/g, ROOT.replace(/\\/g, '/'))
      .replace(/\$\{([A-Z0-9_]+)(:-[^}]*)?\}/g, '');
    const env = { ...process.env };
    for (const [k, v] of Object.entries(mcp.env || {})) env[k] = expand(v);
    const child = spawn(mcp.command, mcp.args.map(expand), { env, stdio: ['pipe', 'pipe', 'ignore'] });
    let buf = '';
    const timer = setTimeout(() => { child.kill(); resolve(null); }, 10000);
    child.stdout.on('data', (d) => {
      buf += d;
      for (const line of buf.split('\n')) {
        try {
          const msg = JSON.parse(line);
          if (msg.id === 2 && msg.result) {
            clearTimeout(timer);
            child.kill();
            resolve(msg.result.tools.map((t) => t.name));
          }
        } catch (err) { /* partial line */ }
      }
    });
    child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'validate', version: '1' } } }) + '\n');
    child.stdin.write(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) + '\n');
    child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'tools/list' }) + '\n');
  });
}

(async () => {
  for (const [app, entry] of Object.entries(catalog)) {
    for (const [skill, access] of Object.entries(entry.skills || {})) {
      if (!skills.has(skill)) fail(app, `skill "${skill}" does not exist`);
      if (!['read', 'read+draft', 'read+propose', 'read+draft+propose'].includes(access)) fail(app, `skill "${skill}" has unknown access "${access}"`);
    }
    if (entry.status === 'coming-next') continue;

    const read = entry.readTools || [];
    const draft = entry.draftTools || [];
    const propose = entry.proposeTools || [];
    const blocked = entry.blockedTools || [];
    const all = [...read, ...draft, ...propose, ...blocked];
    // Approval tools only save a pending action; the name says so, and the
    // app must have an executor the server runs after the owner approves.
    for (const t of propose) if (!/^propose_/.test(t)) fail(app, `approval tool "${t}" must be named propose_...`);
    if (propose.length && !entry.executor) fail(app, 'has approval tools but no executor');
    if (propose.length && !Object.values(entry.skills || {}).some((a) => a.includes('propose'))) fail(app, 'has approval tools but no skill may propose');
    const dupes = all.filter((t, i) => all.indexOf(t) !== i);
    // serverTools: tools only the server's own owner-clicked jobs may use;
    // each must stay in blockedTools so no skill run ever gets it.
    for (const t of entry.serverTools || []) if (!blocked.includes(t)) fail(app, `server tool "${t}" must also be in blockedTools`);
    if ((entry.serverTools || []).length && !entry.serverToolsNote) fail(app, 'serverTools needs a serverToolsNote saying why');
    if (dupes.length) fail(app, `tools listed more than once: ${[...new Set(dupes)].join(', ')}`);
    // reviewedReadTools: read tools whose name sounds like a write, checked by
    // hand (e.g. pendpost's publish_preview only returns a preview). Each
    // needs a reason in reviewedReadToolsNote.
    const reviewed = entry.reviewedReadTools || [];
    if (reviewed.length && !entry.reviewedReadToolsNote) fail(app, 'reviewedReadTools needs a reviewedReadToolsNote saying why');
    for (const t of read) {
      if (WRITE_WORDS.test(t) && !reviewed.includes(t)) fail(app, `read tool "${t}" looks like it changes something; move it to draftTools or blockedTools`);
    }
    if (draft.length && !Object.values(entry.skills || {}).some((a) => a.includes('draft'))) {
      fail(app, 'has draft tools but no skill is allowed to draft');
    }
    // An app made of Claude's own tools: only known read-only tools allowed.
    if (entry.builtinTools) {
      const SAFE_BUILTIN = ['WebSearch'];
      const bad = entry.builtinTools.filter((t) => !SAFE_BUILTIN.includes(t));
      if (bad.length) fail(app, `built-in tools not on the read-only list: ${bad.join(', ')}`);
      if (draft.length || entry.mcp || entry.draftMcp) fail(app, 'a built-in-tools app is read only and has no MCP server');
      if (!bad.length) console.log(`${app}: uses Claude's built-in ${entry.builtinTools.join(', ')} (read only)`);
      continue;
    }
    // An app only the server uses (e.g. Gmail): no MCP server, no skill access.
    if (!entry.mcp && entry.serverOnly) {
      if (Object.keys(entry.skills || {}).length || draft.length || (entry.readTools || []).length) fail(app, 'a server-only app gives skills no tools');
      else console.log(`${app}: server only, no skill gets it`);
      continue;
    }
    if (!entry.mcp || !(entry.mcp.command || entry.mcp.url)) { fail(app, 'missing mcp.command or mcp.url'); continue; }
    if (entry.mcp.url && !/^https:\/\//.test(entry.mcp.url) && !/^http:\/\/127\.0\.0\.1:\d+\//.test(entry.mcp.url)) fail(app, 'a server must use https, or run locally on 127.0.0.1');
    entry.mcp.args = entry.mcp.args || [];

    // With a separate draft server, the main server must offer no draft
    // tools, and the draft server must offer exactly the draft tools.
    // Tools on separate gateways (draftMcp, proposeMcp) are not on the main server.
    const onMain = (list, gateway) => (gateway ? [] : list);
    const mainTools = [...read, ...onMain(draft, entry.draftMcp), ...onMain(propose, entry.proposeMcp), ...blocked];
    const mainExpected = [...read, ...onMain(draft, entry.draftMcp), ...onMain(propose, entry.proposeMcp)];

    // If the main server is told which tools to register, that list must be
    // exactly the read tools (plus draft tools when they live on it).
    const inc = entry.mcp.args.indexOf('--include-tools');
    if (inc > -1) {
      const included = String(entry.mcp.args[inc + 1] || '').split(',').filter(Boolean).sort();
      if (included.join(',') !== [...mainExpected].sort().join(',')) fail(app, `--include-tools must list exactly: ${mainExpected.join(', ')}`);
      else console.log(`${app}: server registers only its ${included.length} listed tools (--include-tools)`);
    }
    if (entry.mcp.args.some((a) => /@latest$/.test(a))) fail(app, 'pin the server version instead of @latest');

    if (entry.mcp.command === 'node') {
      const offered = await listTools(app, entry.mcp);
      if (!offered) { fail(app, 'local server did not answer tools/list within 10s'); continue; }
      const unclassified = offered.filter((t) => !mainTools.includes(t));
      if (unclassified.length) fail(app, `server offers unclassified tools: ${unclassified.join(', ')}`);
      const missing = mainExpected.filter((t) => !offered.includes(t));
      if (missing.length) fail(app, `listed tools the server doesn't offer: ${missing.join(', ')}`);
      if (!unclassified.length && !missing.length) console.log(`${app}: server offers ${offered.length} tools, all classified`);
    } else {
      console.log(`${app}: external server, catalogue checked (tool list checked at connection test)`);
    }

    if (entry.proposeMcp) {
      if (entry.proposeMcp.command !== 'node') { fail(app, 'proposeMcp must be a local node gateway'); continue; }
      const offered = await listTools(`${app}-approvals`, entry.proposeMcp);
      if (!offered) { fail(app, 'approvals gateway did not answer tools/list within 10s'); continue; }
      if ([...offered].sort().join(',') !== [...propose].sort().join(',')) fail(app, `approvals gateway must offer exactly the approval tools (${propose.join(', ')}); it offers ${offered.join(', ')}`);
      else console.log(`${app}: approvals gateway offers only ${offered.join(', ')}`);
    }

    if (entry.draftMcp) {
      if (entry.draftMcp.command !== 'node') { fail(app, 'draftMcp must be a local node gateway'); continue; }
      const offered = await listTools(`${app}-drafts`, entry.draftMcp);
      if (!offered) { fail(app, 'draft gateway did not answer tools/list within 10s'); continue; }
      if ([...offered].sort().join(',') !== [...draft].sort().join(',')) fail(app, `draft gateway must offer exactly the draft tools (${draft.join(', ')}); it offers ${offered.join(', ')}`);
      else console.log(`${app}: draft gateway offers only ${offered.join(', ')}`);
    }
  }

  if (problems.length) {
    console.error(`\n${problems.length} problem(s):\n- ${problems.join('\n- ')}`);
    process.exit(1);
  }
  console.log('\nconnectors.json OK');
})();
