# Pixel & Co. — Marketing Agent OS

A Marketing AI Agent System prototype built for a Final Year Project on
structured AI agents as accessible marketing infrastructure for Malaysian
SMEs. Pixel & Co. is a simulated small digital marketing agency; this
system runs the agency's own marketing (not client work) through a library
of Claude Code skills, a persistent Obsidian memory layer, and a
non-technical web dashboard.

## What it does

- 52 marketing skills across 10 domains (content creation, social media
  management, research & intelligence, customer outreach, analytics &
  reporting, business operations, growth & strategy, client acquisition,
  budget & performance optimisation, visual direction)
- Every skill run is a **draft** — the system never publishes, sends, or
  posts anything on its own
- Persistent memory (`MEMORY.md` + an Obsidian vault) so context carries
  across sessions
- A dashboard (Dashboard / Skills / History / Settings) that lets a
  non-technical founder run any skill without touching a terminal

## Local setup

1. Clone the repository and install dependencies:
   ```
   git clone https://github.com/junleaw7-ui/pixel-and-co-agent-os.git
   cd pixel-and-co-agent-os
   npm install
   ```
2. Copy `.env.example` to `.env` and add your own Anthropic API key:
   ```
   cp .env.example .env
   ```
   Edit `.env` and set `ANTHROPIC_API_KEY` to a real key from
   https://console.anthropic.com/settings/keys. **Never commit `.env` or
   paste a real key into `.env.example` or any other tracked file.**
3. Start the server:
   ```
   npm start
   ```
4. Open http://127.0.0.1:3000 in a browser.

## Skill library

30 original skills plus 22 added in this update, organised into 10
domains — see `skills/` for the full list (each skill is a `SKILL.md`
following the [agentskills.io](https://agentskills.io) standard). The
dashboard's Skills Library page always reflects the current count live
from the server (`GET /skills`), so it never drifts from what's actually
on disk.

## Deploying to Railway

1. Push this repository to GitHub (already done if you're reading this
   from the repo).
2. In Railway, create a new project → **Deploy from GitHub repo** → select
   `pixel-and-co-agent-os`.
3. Railway detects Node.js automatically via `package.json` and
   `Procfile` (`web: npm start`). No custom build command is needed —
   `npm install` during the build step also installs
   `@anthropic-ai/claude-code` as a project dependency.
4. In the Railway project's **Variables** tab, add:
   - `ANTHROPIC_API_KEY` — your real Anthropic API key
   - (Railway sets `PORT` automatically; `server.js` already reads
     `process.env.PORT` and binds to `process.env.HOST || '0.0.0.0'`, so no
     manual host/port configuration is needed)
5. Deploy. Railway will build and start the service, then give you a
   public `*.up.railway.app` URL.
6. To redeploy after further changes, just push to `master` — Railway
   redeploys automatically on push if GitHub auto-deploy is enabled for
   the project (on by default).

## Limitations

- **Ephemeral filesystem.** Railway's filesystem is not persistent across
  redeploys. `logs/` and `memory/obsidian-vault/output/` will reset every
  time the service redeploys. This is acceptable for demo purposes — for
  persistent memory and a permanent output archive, run the system
  locally instead.
- **Claude Code CLI in a fresh container.** `server.js` executes the
  `claude` CLI as a subprocess (`execFile('claude', ...)`), authenticated
  via `ANTHROPIC_API_KEY`. This works reliably in a local dev environment
  where the CLI is already installed and configured, but running it
  headlessly inside a brand-new Railway container is a less-tested path —
  first-run CLI configuration or permission prompts could in principle
  cause a skill invocation to fail even though the dashboard itself loads
  correctly. If skill execution fails on Railway after setting
  `ANTHROPIC_API_KEY`, check the Railway deploy logs for CLI-specific
  errors first. As a fallback, the dashboard UI, skill library, history,
  and settings pages can still be demoed on Railway, with actual skill
  execution (`POST /run-skill`) run locally if needed.
- **English-first.** The prototype is designed for English-language
  output with Malaysian contextual awareness; full Bahasa Malaysia
  support is out of scope for this version.
- **Simulated case study.** Pixel & Co. is a simulated SME case study, not
  a real business — see the FYP proposal for the research context and
  evaluation methodology.

## Repository

https://github.com/junleaw7-ui/pixel-and-co-agent-os

## FYP context

This repository is the working prototype for a Design Science Research
capstone project evaluating a Marketing AI Agent System against four
metrics: output consistency, task completion time, memory retention, and
System Usability Scale (SUS) score, plus error/failure rate as a
supporting metric.
