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
      if (fs.existsSync(skillMdPath)) index[skillName] = skillMdPath;
    }
  }
  return index;
}

const SKILL_INDEX = buildSkillIndex();

function logLine(file, line) {
  fs.appendFileSync(path.join(ROOT, 'logs', file), line + '\n');
}

function appendMemory(skillName, status) {
  const timestamp = new Date().toISOString().slice(0, 16).replace('T', ' ');
  fs.appendFileSync(
    path.join(ROOT, 'MEMORY.md'),
    `\n## ${timestamp} — ${skillName}\nRun via dashboard. Status: ${status}.\n`
  );
}

function isValidSkillName(name) {
  return typeof name === 'string' && /^[a-z0-9-]+$/.test(name) && Object.prototype.hasOwnProperty.call(SKILL_INDEX, name);
}

function getMemoryTail(maxEntries) {
  const fullMemory = fs.readFileSync(path.join(ROOT, 'MEMORY.md'), 'utf8');
  const blocks = fullMemory.split(/(?=^## )/m);
  const header = blocks[0].trimEnd();
  const entries = blocks.slice(1);
  const tailEntries = entries.slice(-maxEntries);
  return [header, ...tailEntries].join('\n').trimEnd();
}

app.post('/run-skill', (req, res) => {
  const startedAt = Date.now();
  const { skillName, brief } = req.body || {};

  if (!isValidSkillName(skillName)) {
    return res.status(400).json({ error: 'Unknown or invalid skill name.' });
  }
  if (typeof brief !== 'string' || brief.trim().length === 0) {
    return res.status(400).json({ error: 'Brief is required.' });
  }

  const claudeMd = fs.readFileSync(path.join(ROOT, 'CLAUDE.md'), 'utf8')
    .split('## Git workflow')[0].trimEnd();
  const brandMd = fs.readFileSync(path.join(ROOT, 'BRAND.md'), 'utf8');
  const memoryTail = getMemoryTail(15);
  const activeTodos = fs.readFileSync(path.join(ROOT, 'memory', 'active-todos.md'), 'utf8');
  const skillMd = fs.readFileSync(SKILL_INDEX[skillName], 'utf8');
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
    ``,
    `Brief: ${brief}`,
  ].join('\n');

  const args = ['-p', prompt, '--model', SETTINGS.model];

  execFile('claude', args, { cwd: ROOT, timeout: TIMEOUT_MS }, (err, stdout, stderr) => {
    const durationMs = Date.now() - startedAt;
    logLine('timing.log', `${new Date().toISOString()} ${skillName} ${durationMs}ms`);

    if (err) {
      logLine('invocations.log', `${new Date().toISOString()} ${skillName} FAIL`);
      logLine('errors.log', `[${new Date().toISOString()}] [${skillName}] ${stderr || err.message}`);
      appendMemory(skillName, 'failed');
      return res.status(500).json({
        error: 'The skill could not be completed. Please try again.',
      });
    }

    const timestampSlug = Date.now();
    const outputPath = path.join(
      ROOT, 'memory', 'obsidian-vault', 'output',
      `${skillName}-${timestampSlug}.md`
    );
    fs.writeFileSync(outputPath, stdout);

    logLine('invocations.log', `${new Date().toISOString()} ${skillName} SUCCESS`);
    appendMemory(skillName, 'success');

    res.json({ output: stdout });
  });
});

fs.mkdirSync(path.join(ROOT, 'logs'), { recursive: true });
fs.mkdirSync(path.join(ROOT, 'memory', 'obsidian-vault', 'output'), { recursive: true });

app.listen(PORT, HOST, () => {
  console.log(`Pixel & Co. dashboard server running at http://${HOST}:${PORT}`);
});
