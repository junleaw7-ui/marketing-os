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

## Sharing your live demo

The server is designed to run locally, where the `claude` CLI is already
installed and authenticated. To share a live session (e.g. for a
supervisor or examiner to try the dashboard remotely) without deploying
anywhere, use a Cloudflare quick tunnel:

1. Install `cloudflared`:
   - macOS: `brew install cloudflared`
   - Windows: `winget install --id Cloudflare.cloudflared`
   - Linux: see https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/
2. Start the dashboard locally as usual: `npm start`
3. In a separate terminal, run:
   ```
   cloudflared tunnel --url http://localhost:3000
   ```
4. `cloudflared` prints a temporary public URL (`*.trycloudflare.com`)
   that forwards to your local server. Share that URL for the duration of
   the demo.

This requires no Cloudflare account, no domain, and no fees. The tunnel
only stays live while both the local server and the `cloudflared` command
are running, and the URL changes every time the tunnel is restarted —
fine for a live demo, not suitable as a permanent link.

## Limitations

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
