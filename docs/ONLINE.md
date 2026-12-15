# The online copy

A link other people can open to try Marketing OS: for teachers, examiners
and friends. The owner puts it online in their own way; nothing here goes
online by itself, and pushing to GitHub does not put it online.

- It runs only when the host sets `ONLINE=1` (`online.js`). On your own
  computer that module does nothing.
- `ACCESS_CODE` (10 characters or more) asks for a code before anything is
  shown, or `OPEN=1` lets anyone with the link in. `DAILY_RUNS` (a number)
  limits the drafts a day; an open copy has no limit unless it is set.
- `PUBLIC_URL` is the address people open (several, separated by commas).
- No sign-in online. Everyone shares one copy and sees each other's work.
- It starts with AP Hair's brand profile only: none of your customers,
  posts or photos.

What it does not do (it says "This needs Marketing OS installed on your own
computer", 需要安装到自己电脑上才能使用): posting and sending, connected
apps, ads, videos, and keeping the real product in AI photos (the cut-out).
Photos over 3 MB are made smaller before they are sent.

## Drafts on a host without the `claude` program

With `CLAUDE_VIA_API=1` and `ANTHROPIC_API_KEY`, `claude-api-run.js` sends
the same prompt the `claude` program gets on your computer to Claude's API,
with the attached photos and PDFs, and for competitor checks and trend
finds the API's web search tool and nothing else. If the model declines,
the API tries another model (refusal fallbacks).

## Ways to run it

- **A short try from this computer:** `npm run try`
  (`scripts/try-online.js`) makes a separate copy and a cloudflared link
  with an access code.
- **A server of its own:** the Railway set-up (`Dockerfile`,
  `railway.json`, `scripts/online-start.js`) runs the `claude` program on
  that server.

## Before sharing

Set a monthly spending limit on the Claude account
(platform.claude.com → Settings → Limits) and on the Gemini account
(Google Cloud billing → Budgets). Without a code, these limits are what
protect your money.

Not run on a real host yet: only on this computer (`npm run test:online`,
`npm run test:claude-api-run`).
