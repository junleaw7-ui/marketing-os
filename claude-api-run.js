// Runs the assistant through Claude's API instead of the claude program
// (13 Dec 2026): the online copy on Vercel cannot start a program, so with
// CLAUDE_VIA_API=1 (set by api/index.js) server.js sends the same prompt here.
//
// What the claude program could do there, and how it is done here:
// - Read a photo or PDF the owner attached: files.js names its path in the
//   prompt; those files are sent along as image or PDF blocks.
// - Search the web (competitor checks, trend finds): the API's own web
//   search tool, and nothing else. The links it found come back like the
//   program's, so scout.js keeps only points with a link really found.
// No other tool is given: it cannot post, send, spend or open the computer.
const fs = require('fs');
const path = require('path');

const MAX_FILES = 10;
const MAX_IMAGE = 5 * 1024 * 1024; // the API's limit for one picture
const MAX_PDF = 20 * 1024 * 1024;
const TYPES = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.pdf': 'application/pdf' };

// The photos and PDFs a prompt points at (files.js "open it with the Read
// tool at <path>"), only inside the server's own folder.
function attachmentsIn(prompt, root) {
  const out = [];
  const seenPaths = new Set();
  const base = path.resolve(root);
  for (const m of String(prompt).matchAll(/((?:[A-Za-z]:)?[\\/][^\s"'`<>|]+?\.(?:png|jpe?g|webp|gif|pdf))(?=[\s"'`)\],.;:]|$)/gi)) {
    const full = path.resolve(m[1]);
    if (seenPaths.has(full) || !full.startsWith(base + path.sep)) continue;
    seenPaths.add(full);
    const type = TYPES[path.extname(full).toLowerCase()];
    let buf;
    try { buf = fs.readFileSync(full); } catch (err) { continue; }
    if (buf.length > (type === 'application/pdf' ? MAX_PDF : MAX_IMAGE)) continue;
    const source = { type: 'base64', media_type: type, data: buf.toString('base64') };
    out.push(type === 'application/pdf' ? { type: 'document', source } : { type: 'image', source });
    if (out.length >= MAX_FILES) break;
  }
  return out;
}

function createApiRunner({ root, client = null, timeoutMs = 280000 } = {}) {
  let api = client;
  const sdk = () => {
    if (!api) {
      const Anthropic = require('@anthropic-ai/sdk');
      // Reads ANTHROPIC_API_KEY from the host's settings (Vercel).
      api = new Anthropic({ timeout: timeoutMs, maxRetries: 1 });
    }
    return api;
  };

  // run({ prompt, model, web }) -> { text, calls, outputs }
  // calls: [{ tool: 'WebSearch' }] per search; outputs: [{ tool, text }] with
  // the links each search returned (the shape connectors.parseStream gives).
  async function run({ prompt, model, web = false, maxSearches = 6 }) {
    const files = attachmentsIn(prompt, root);
    const messages = [{ role: 'user', content: [...files, { type: 'text', text: String(prompt) }] }];
    const tools = web ? [{ type: 'web_search_20260318', name: 'web_search', max_uses: maxSearches }] : undefined;
    const calls = [];
    const outputs = [];
    let text = '';
    // A web search turn may pause; it is continued at most a few times.
    for (let turn = 0; turn < 4; turn += 1) {
      // eslint-disable-next-line no-await-in-loop
      const msg = await sdk().beta.messages.stream({
        model,
        max_tokens: 32000,
        messages,
        ...(tools ? { tools } : {}),
        // If the model declines, the API tries the request on another model
        // by itself (refusal fallbacks).
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
      }).finalMessage();
      for (const b of msg.content) {
        if (b.type === 'text') text += b.text;
        else if (b.type === 'server_tool_use' && b.name === 'web_search') calls.push({ tool: 'WebSearch' });
        else if (b.type === 'web_search_tool_result' && Array.isArray(b.content)) {
          outputs.push({ tool: 'WebSearch', text: b.content.map((r) => `${r.title || ''} ${r.url || ''}`).join('\n') });
        }
      }
      if (msg.stop_reason === 'refusal') throw new Error('The assistant would not write this one.');
      if (msg.stop_reason !== 'pause_turn') break;
      messages.push({ role: 'assistant', content: msg.content });
    }
    return { text, calls, outputs };
  }

  return { run };
}

module.exports = { createApiRunner, attachmentsIn };
