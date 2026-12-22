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
- No sign-in online, unless it is set to post (see "Posting from the online
  copy" below). Otherwise everyone shares one copy and sees each other's work.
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

Running on Railway since 18 Dec 2026, with AP Hair's made-up records on its
volume; its tests are `npm run test:online` and `npm run test:claude-api-run`.
Posting from it (below) first ran there on 23 Dec 2026, to the test accounts.

## Posting from the online copy (always on)

Instagram can't schedule a post through Meta's API: at the time, a program
must say "publish now". On your computer that only happens while it is on.
A Railway copy set to post is on all the time, so scheduled posts go out
with your computer off (22 Dec 2026, the owner's choice).

It posts only when **both** are true:

1. The host has `POSTING=1` (never with `OPEN=1`; it keeps `ACCESS_CODE`).
2. Someone has signed up there. With `POSTING=1` the access code opens
   `/signup`: the first person becomes the **owner**; anyone after waits
   until the owner lets them in (Settings → Team). From then on the team's
   sign-in replaces the access code. Never upload `actions/team.json`.

Set up, in order:

1. Railway → the service → **Variables**: add `POSTING=1`, and the Page's
   keys `META_PAGE_ID`, `META_PAGE_ACCESS_TOKEN`, `META_IG_USER_ID`
   (Meta's keys go here only: the repo on GitHub is public, and the online
   copy refuses Connect in Settings). Start with the **test Page**.
2. Redeploy. Open the address, type the access code, sign up as the owner.
3. Settings → Apps and team → Connected apps: switch on **Facebook and
   Instagram posting** for the business.
4. Only one copy may hold a Page's keys. Take them out of `.env` on your
   computer for that Page, or a post made on both could go out twice.
5. Settings → Business → **Download everything** saves the volume's data
   (`.tar.gz`, the owner only). There is no daily backup online.

Then work through the posting tests (every kind that goes out, on the test
Page) before AP Hair's own Page keys go in.

### What the owner's online copy does differently (checked 23 Dec 2026)

With `POSTING=1` the copy is the owner's own, so it runs the same jobs as the
installed one (`DEMO` in `server.js` is only a copy without `POSTING=1`):
the Video's clips, Gmail auto-reply's check every 2 minutes, competitors'
Instagram posts once a day, public Instagram numbers, Keep for next time and
the exchange rate for ad budgets. What still differs:

- **Email can't be sent from Railway on the Trial, Free or Hobby plan.**
  Railway: "SMTP is only available on the Pro plan and above"
  (docs.railway.com/reference/outbound-networking). Email posts and Gmail
  replies use Gmail's SMTP, so they go out from the computer, or from
  Railway on Pro. Reading Gmail (IMAP) is not named as blocked.
- Keys are put in Railway's **Variables**, never with Connect in Settings.
- The Video and AI photos need `GEMINI_API_KEY` and `HF_CREDENTIALS` in the
  Variables, with credit on each.
- The Chrome add-on saves to the computer's copy only.
- No daily backup: Settings → Business → **Download everything**.
- Open pages don't refresh their counts by themselves (`/live` answers 204);
  they refresh on the next click.
- Claude runs count against `DAILY_RUNS` (60 a day unless set).
- The words burned into a video need fonts: the `Dockerfile` installs
  DejaVu and Noto CJK (Chinese).
