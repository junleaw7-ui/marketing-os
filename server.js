require('dotenv').config();
const express = require('express');
const { execFile } = require('child_process');
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const SETTINGS = JSON.parse(fs.readFileSync(path.join(ROOT, 'settings.json'), 'utf8'));
const TIMEOUT_MS = SETTINGS.execution.timeoutMs;
const HOST = SETTINGS.server.host;
const PORT = 3000;

const app = express();
app.use(express.json());
app.use(express.static(path.join(ROOT, 'public')));

function buildSkillIndex() {
  const index = {};
  const skillsRoot = path.join(ROOT, 'skills');
  for (const domain of fs.readdirSync(skillsRoot)) {
    const domainPath = path.join(skillsRoot, domain);
    if (!fs.statSync(domainPath).isDirectory()) continue;
    for (const skillName of fs.readdirSync(domainPath)) {
      const skillMdPath = path.join(domainPath, skillName, 'SKILL.md');
      if (fs.existsSync(skillMdPath)) index[skillName] = { path: skillMdPath, domain };
    }
  }
  return index;
}

const SKILL_INDEX = buildSkillIndex();
const OUTPUT_DIR = path.join(ROOT, 'memory', 'obsidian-vault', 'output');
const CLIENTS_DIR = path.join(ROOT, 'clients');
const HISTORY_FILENAME_RE = /^(?:([a-z0-9-]+)__)?([a-z0-9-]+)-(\d+)\.md$/;
const CLIENT_NAME_RE = /^[a-z0-9-]+$/;

function resolveClientContext(clientName) {
  if (!CLIENT_NAME_RE.test(clientName)) return null;
  const clientDir = path.join(CLIENTS_DIR, clientName);
  const claudeMdPath = path.join(clientDir, 'CLAUDE.md');
  const brandMdPath = path.join(clientDir, 'BRAND.md');
  if (path.dirname(claudeMdPath) !== clientDir) return null;
  if (!fs.existsSync(claudeMdPath) || !fs.existsSync(brandMdPath)) return null;

  const memoryPath = path.join(clientDir, 'MEMORY.md');
  if (!fs.existsSync(memoryPath)) {
    fs.writeFileSync(memoryPath, `# ${clientName} — Memory Log\n\nAppend-only. One entry per skill run, newest at the bottom.\n`);
  }

  return { claudeMdPath, brandMdPath, memoryPath };
}

function buildOutputFrontmatter({ status, skill, client, timestamp }) {
  return `---\nstatus: ${status}\nskill: ${skill}\nclient: ${client || 'none'}\ntimestamp: ${timestamp}\n---\n`;
}

function parseOutputFile(content) {
  const match = content.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!match) {
    return { status: 'approved', skill: null, client: null, timestamp: null, body: content, hasFrontmatter: false };
  }
  const fields = {};
  for (const line of match[1].split('\n')) {
    const fieldMatch = line.match(/^(\w+):\s*(.*)$/);
    if (fieldMatch) fields[fieldMatch[1]] = fieldMatch[2];
  }
  return {
    status: fields.status || 'approved',
    skill: fields.skill || null,
    client: fields.client && fields.client !== 'none' ? fields.client : null,
    timestamp: fields.timestamp ? Number(fields.timestamp) : null,
    body: match[2],
    hasFrontmatter: true,
  };
}

function listClients() {
  if (!fs.existsSync(CLIENTS_DIR)) return [];
  return fs.readdirSync(CLIENTS_DIR).filter((name) => {
    if (!CLIENT_NAME_RE.test(name)) return false;
    const clientDir = path.join(CLIENTS_DIR, name);
    return fs.existsSync(path.join(clientDir, 'CLAUDE.md')) && fs.existsSync(path.join(clientDir, 'BRAND.md'));
  });
}

function parseSkillMd(content) {
  const frontmatterMatch = content.match(/^---\n([\s\S]*?)\n---/);
  let description = '';
  let tier = null;
  let buildsOn = null;
  let replaces = '';
  if (frontmatterMatch) {
    const descMatch = frontmatterMatch[1].match(/description:\s*(.+)/);
    if (descMatch) description = descMatch[1].trim();
    const tierMatch = frontmatterMatch[1].match(/tier:\s*(.+)/);
    if (tierMatch) tier = tierMatch[1].trim();
    const buildsOnMatch = frontmatterMatch[1].match(/buildsOn:\s*(.+)/);
    if (buildsOnMatch && buildsOnMatch[1].trim() !== 'none') buildsOn = buildsOnMatch[1].trim();
    const replacesMatch = frontmatterMatch[1].match(/replaces:\s*(.+)/);
    if (replacesMatch) replaces = replacesMatch[1].trim();
  }
  const whenMatch = content.match(/## When to use this skill\n+([\s\S]*?)\n##/);
  const whenToUse = whenMatch ? whenMatch[1].trim().replace(/\s+/g, ' ') : '';
  const ladderMatch = content.match(/## Maturity ladder\n+([\s\S]*?)\n##/);
  const ladder = ladderMatch ? ladderMatch[1].trim() : '';
  return { description, whenToUse, tier, buildsOn, replaces, ladder };
}

function extractSection(content, heading) {
  const re = new RegExp(`## ${heading}\\n+([\\s\\S]*?)(\\n## |$)`);
  const match = content.match(re);
  return match ? match[1].trim() : '';
}

function logLine(file, line) {
  fs.appendFileSync(path.join(ROOT, 'logs', file), line + '\n');
}

function appendMemory(memoryPath, skillName, status, outputFilename) {
  const timestamp = new Date().toISOString().slice(0, 16).replace('T', ' ');
  const pointerLine = outputFilename ? `Output: memory/obsidian-vault/output/${outputFilename}\n` : '';
  fs.appendFileSync(
    memoryPath,
    `\n## ${timestamp} — ${skillName}\nRun via dashboard. Status: ${status}.\n${pointerLine}`
  );
}

function runClaude(prompt, callback) {
  const child = execFile('claude', ['-p', prompt, '--model', SETTINGS.model], { cwd: ROOT, timeout: TIMEOUT_MS }, callback);
  // The prompt is passed as an argument, so close stdin immediately; otherwise
  // the CLI waits 3s for piped input on every run before starting.
  child.stdin.end();
}

function isValidSkillName(name) {
  return typeof name === 'string' && /^[a-z0-9-]+$/.test(name) && Object.prototype.hasOwnProperty.call(SKILL_INDEX, name);
}

function getMemoryTail(memoryPath, maxEntries) {
  const fullMemory = fs.readFileSync(memoryPath, 'utf8');
  const blocks = fullMemory.split(/(?=^## )/m);
  const header = blocks[0].trimEnd();
  const entries = blocks.slice(1);
  const tailEntries = entries.slice(-maxEntries);
  return [header, ...tailEntries].join('\n').trimEnd();
}

app.post('/run-skill', (req, res) => {
  const startedAt = Date.now();
  const { skillName, brief, clientName, referenceFile } = req.body || {};

  if (!isValidSkillName(skillName)) {
    return res.status(400).json({ error: 'Unknown or invalid skill name.' });
  }
  if (typeof brief !== 'string' || brief.trim().length === 0) {
    return res.status(400).json({ error: 'Brief is required.' });
  }

  let claudeMdPath = path.join(ROOT, 'CLAUDE.md');
  let brandMdPath = path.join(ROOT, 'BRAND.md');
  let memoryPath = path.join(ROOT, 'MEMORY.md');

  if (typeof clientName === 'string' && clientName.trim().length > 0) {
    const clientContext = resolveClientContext(clientName);
    if (!clientContext) {
      return res.status(400).json({ error: 'Unknown client.' });
    }
    ({ claudeMdPath, brandMdPath, memoryPath } = clientContext);
  }

  // A founder can explicitly attach one prior draft to build on (e.g. "review
  // this caption") rather than retyping it. MEMORY.md only ever holds a
  // one-line summary of past runs, so the full text has to be read here, on
  // demand, rather than injected into every prompt by default.
  let referenceBlock = '';
  if (typeof referenceFile === 'string' && referenceFile.trim().length > 0) {
    if (HISTORY_FILENAME_RE.test(referenceFile)) {
      const referencePath = path.join(OUTPUT_DIR, referenceFile);
      if (path.dirname(referencePath) === OUTPUT_DIR) {
        try {
          const referenceParsed = parseOutputFile(fs.readFileSync(referencePath, 'utf8'));
          const referenceMatch = referenceFile.match(HISTORY_FILENAME_RE);
          const referenceSkill = referenceParsed.skill || (referenceMatch && referenceMatch[2]) || 'unknown skill';
          referenceBlock = [
            ``,
            `--- REFERENCED PRIOR OUTPUT (explicitly attached by the founder, from "${referenceSkill}") ---`,
            referenceParsed.body.trim(),
            `--- END REFERENCED PRIOR OUTPUT ---`,
          ].join('\n');
        } catch (err) {
          // Reference file vanished or unreadable — proceed without it
          // rather than failing the whole run over an optional attachment.
        }
      }
    }
  }

  const claudeMd = fs.readFileSync(claudeMdPath, 'utf8')
    .split('## Git workflow')[0].trimEnd();
  const brandMd = fs.readFileSync(brandMdPath, 'utf8');
  const memoryTail = getMemoryTail(memoryPath, 15);
  const activeTodos = fs.readFileSync(path.join(ROOT, 'memory', 'active-todos.md'), 'utf8');
  const skillMd = fs.readFileSync(SKILL_INDEX[skillName].path, 'utf8');
  const prompt = [
    `Use the "${skillName}" skill as defined below. Follow its process and`,
    `output format exactly.`,
    ``,
    `--- AGENT CONTEXT (CLAUDE.md) ---`,
    claudeMd,
    `--- BRAND GUIDE (BRAND.md) ---`,
    brandMd,
    `--- SESSION MEMORY (MEMORY.md tail, last 15 entries) ---`,
    memoryTail,
    `--- ACTIVE TODOS ---`,
    activeTodos,
    `--- SKILL DEFINITION ---`,
    skillMd,
    `--- END SKILL DEFINITION ---`,
    referenceBlock,
    ``,
    `Brief: ${brief}`,
  ].join('\n');

  runClaude(prompt, (err, stdout, stderr) => {
    const durationMs = Date.now() - startedAt;
    logLine('timing.log', `${new Date().toISOString()} ${skillName} ${durationMs}ms`);

    if (err) {
      logLine('invocations.log', `${new Date().toISOString()} ${skillName} FAIL`);
      // stderr often holds only CLI warnings, so record the exit details and
      // stdout too — the actual failure reason is usually in one of those.
      logLine('errors.log', `[${new Date().toISOString()}] [${skillName}] code=${err.code} killed=${err.killed} signal=${err.signal}\n${err.message}\nstdout: ${(stdout || '').slice(0, 500)}\nstderr: ${stderr}`);
      appendMemory(memoryPath, skillName, 'failed');
      return res.status(500).json({
        error: 'The skill could not be completed. Please try again.',
      });
    }

    const timestampSlug = Date.now();
    const hasClient = typeof clientName === 'string' && clientName.trim().length > 0;
    const filenamePrefix = hasClient ? `${clientName}__` : '';
    const outputFilename = `${filenamePrefix}${skillName}-${timestampSlug}.md`;
    const outputPath = path.join(OUTPUT_DIR, outputFilename);
    const frontmatter = buildOutputFrontmatter({
      status: 'pending',
      skill: skillName,
      client: hasClient ? clientName : null,
      timestamp: timestampSlug,
    });
    fs.writeFileSync(outputPath, frontmatter + stdout);

    logLine('invocations.log', `${new Date().toISOString()} ${skillName} SUCCESS`);
    appendMemory(memoryPath, skillName, 'success', outputFilename);

    res.json({ output: stdout });
  });
});

app.get('/clients', (req, res) => {
  res.json(listClients());
});

app.get('/skills', (req, res) => {
  const skills = Object.entries(SKILL_INDEX).map(([skillName, { path: skillPath, domain }]) => {
    const content = fs.readFileSync(skillPath, 'utf8');
    const { description, whenToUse, tier, buildsOn, replaces, ladder } = parseSkillMd(content);
    return { skillName, domain, stage: domain, description, whenToUse, tier, buildsOn, replaces, ladder };
  });
  res.json(skills);
});

app.get('/history', (req, res) => {
  let files;
  try {
    files = fs.readdirSync(OUTPUT_DIR);
  } catch (err) {
    return res.json([]);
  }

  const entries = files
    .map((filename) => {
      const match = filename.match(HISTORY_FILENAME_RE);
      if (!match) return null;
      const [, filenameClient, filenameSkill, filenameTimestamp] = match;
      let content = '';
      try {
        content = fs.readFileSync(path.join(OUTPUT_DIR, filename), 'utf8');
      } catch (err) {
        return null;
      }
      const parsed = parseOutputFile(content);
      return {
        filename,
        skillName: parsed.skill || filenameSkill,
        client: parsed.hasFrontmatter ? parsed.client : (filenameClient || null),
        status: parsed.status,
        timestamp: parsed.timestamp || Number(filenameTimestamp),
        preview: parsed.body.slice(0, 150).trim(),
      };
    })
    .filter(Boolean)
    .sort((a, b) => b.timestamp - a.timestamp);

  res.json(entries);
});

app.get('/history/:filename', (req, res) => {
  const { filename } = req.params;
  if (!HISTORY_FILENAME_RE.test(filename)) {
    return res.status(400).json({ error: 'Invalid filename.' });
  }

  const resolvedPath = path.join(OUTPUT_DIR, filename);
  if (path.dirname(resolvedPath) !== OUTPUT_DIR) {
    return res.status(400).json({ error: 'Invalid filename.' });
  }

  try {
    const content = fs.readFileSync(resolvedPath, 'utf8');
    const parsed = parseOutputFile(content);
    res.json({ content: parsed.body, status: parsed.status, skill: parsed.skill, client: parsed.client });
  } catch (err) {
    res.status(404).json({ error: 'Output file not found.' });
  }
});

app.post('/history/:filename/revise', (req, res) => {
  const { filename } = req.params;
  const { notes } = req.body || {};

  if (!HISTORY_FILENAME_RE.test(filename)) {
    return res.status(400).json({ error: 'Invalid filename.' });
  }
  if (typeof notes !== 'string' || notes.trim().length === 0) {
    return res.status(400).json({ error: 'Describe what you want changed first.' });
  }

  const resolvedPath = path.join(OUTPUT_DIR, filename);
  if (path.dirname(resolvedPath) !== OUTPUT_DIR) {
    return res.status(400).json({ error: 'Invalid filename.' });
  }

  let originalBody;
  try {
    originalBody = parseOutputFile(fs.readFileSync(resolvedPath, 'utf8')).body;
  } catch (err) {
    return res.status(404).json({ error: 'Output file not found.' });
  }

  const prompt = [
    `You previously drafted the following marketing output:`,
    ``,
    `--- ORIGINAL DRAFT ---`,
    originalBody.trim(),
    `--- END ORIGINAL DRAFT ---`,
    ``,
    `The founder wants these changes made to it:`,
    notes.trim(),
    ``,
    `Rewrite the draft with these changes applied. Keep the same overall`,
    `format and platform/structure as the original unless the requested`,
    `changes say otherwise. Do not invent statistics, results, prices, or`,
    `testimonials that were not in the original draft or in the founder's`,
    `instructions above. Output ONLY the revised draft text — no preamble,`,
    `no commentary, no explanation of what changed.`,
  ].join('\n');

  runClaude(prompt, (err, stdout, stderr) => {
    if (err) {
      logLine('errors.log', `[${new Date().toISOString()}] [revise:${filename}] ${stderr || err.message}`);
      return res.status(500).json({ error: 'Could not generate a revision. Please try again.' });
    }
    res.json({ revised: stdout });
  });
});

app.post('/history/:filename/finalize', (req, res) => {
  const { filename } = req.params;
  const { finalText, notes } = req.body || {};

  if (!HISTORY_FILENAME_RE.test(filename)) {
    return res.status(400).json({ error: 'Invalid filename.' });
  }
  if (typeof finalText !== 'string' || finalText.trim().length === 0) {
    return res.status(400).json({ error: 'Final text is required.' });
  }

  const resolvedPath = path.join(OUTPUT_DIR, filename);
  if (path.dirname(resolvedPath) !== OUTPUT_DIR) {
    return res.status(400).json({ error: 'Invalid filename.' });
  }

  let originalContent;
  try {
    originalContent = parseOutputFile(fs.readFileSync(resolvedPath, 'utf8')).body;
  } catch (err) {
    return res.status(404).json({ error: 'Output file not found.' });
  }

  const match = filename.match(HISTORY_FILENAME_RE);
  const client = match[1];
  const skillName = match[2];
  const timestamp = new Date().toISOString().slice(0, 16).replace('T', ' ');

  let memoryPath = path.join(ROOT, 'MEMORY.md');
  if (client) {
    const clientContext = resolveClientContext(client);
    if (clientContext) memoryPath = clientContext.memoryPath;
  }

  const notesBlock = typeof notes === 'string' && notes.trim()
    ? `\nFounder asked for:\n${notes.trim()}\n`
    : '';

  fs.appendFileSync(
    memoryPath,
    `\n## ${timestamp} — ${skillName} (correction)\nOriginal draft (${filename}):\n${originalContent.trim()}\n${notesBlock}\nFounder's final version:\n${finalText.trim()}\n`
  );

  res.json({ ok: true });
});

app.get('/settings', (req, res) => {
  const claudeMd = fs.readFileSync(path.join(ROOT, 'CLAUDE.md'), 'utf8');
  const brandMd = fs.readFileSync(path.join(ROOT, 'BRAND.md'), 'utf8');
  const activeTodosRaw = fs.readFileSync(path.join(ROOT, 'memory', 'active-todos.md'), 'utf8');

  const businessNameMatch = claudeMd.match(/^#\s*(.+)/m);
  const businessName = businessNameMatch ? businessNameMatch[1].split('—')[0].trim() : 'Not available';

  const voiceSection = extractSection(brandMd, 'Voice');
  const brandVoiceSummary = voiceSection || 'Not available';

  const memoryTail = getMemoryTail(path.join(ROOT, 'MEMORY.md'), 5);
  const memoryBlocks = memoryTail.split(/(?=^## )/m).slice(1);
  const recentMemory = memoryBlocks.map((block) => block.trim().replace(/\n/g, ' ')).filter(Boolean);

  const activeTodos = [];
  for (const rawLine of activeTodosRaw.split('\n')) {
    const line = rawLine.trim();
    if (!line) continue;
    if (line.startsWith('-')) {
      activeTodos.push(line.replace(/^-\s*/, ''));
    } else if (activeTodos.length > 0 && !line.startsWith('#')) {
      activeTodos[activeTodos.length - 1] += ' ' + line;
    }
  }

  const domainCount = new Set(Object.values(SKILL_INDEX).map((s) => s.domain)).size;

  let lastInvocation = null;
  try {
    const invocations = fs.readFileSync(path.join(ROOT, 'logs', 'invocations.log'), 'utf8').trim().split('\n');
    const lastLine = invocations[invocations.length - 1];
    if (lastLine) {
      const isoMatch = lastLine.match(/^(\S+)/);
      if (isoMatch) lastInvocation = isoMatch[1];
    }
  } catch (err) {
    lastInvocation = null;
  }

  res.json({
    businessName,
    brandVoiceSummary,
    recentMemory,
    activeTodos,
    skillCount: Object.keys(SKILL_INDEX).length,
    domainCount,
    lastInvocation,
  });
});

fs.mkdirSync(path.join(ROOT, 'logs'), { recursive: true });
fs.mkdirSync(OUTPUT_DIR, { recursive: true });

app.listen(PORT, HOST, () => {
  console.log(`Pixel & Co. dashboard server running at http://${HOST}:${PORT}`);
});
