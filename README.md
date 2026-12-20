# Marketing OS

A Marketing AI Agent System prototype built for a Final Year Project on
structured AI agents as accessible marketing infrastructure for Malaysian
SMEs. Malaysian SME owners use it self-serve: each owner adds their
business through an onboarding form, approves an AI-drafted brand
profile, and then runs marketing skills that write in their own voice.
AP Hair, a hair care business in Ipoh, is the default profile. It all
runs on a library of Claude Code skills, a persistent Obsidian memory
layer, and a non-technical web dashboard.

Using it: `USER_GUIDE.md` (day-to-day) and `docs/OWNER_WALKTHROUGH.md`
(the whole flow button by button, and all 24 tools one by one).

Taking over the project: read "Next person: start here" at the end of
`CLAUDE.md`.

## What it does

- 24 marketing skills organised into a 4-stage pipeline — **Foundation
  → Capture → Generate → Orchestrate** — each skill tagged with a
  maturity tier: **Human-led**, **Human-assisted**, or **Fully
  autonomous** (still always reviewed before publishing, per this
  system's draft-only policy)
- **Add my business** onboarding: an SME owner answers questions about
  their business, customers, channels, voice, and language (English, BM,
  Chinese, or mixed); the `brand-voice-and-taste` skill drafts their
  `BRAND.md`; the owner edits and approves it before
  `clients/<business>/` is created. A business menu in the nav switches
  which profile skills and Drafts use, and businesses never share
  memory or brand voice
- **Kind of business** (`business.json` per business): shop or company,
  and listed on Bursa Malaysia or not. Skills get one line on who the
  readers are; a listed company's drafts never carry price-sensitive news
  the brief doesn't say was announced. For a company, the last
  check asks for a sign-off tick, and the server refuses approval
  without it.
- **My business → Business library** (`library.js`): facts we can say
  (with their source), products and prices, how to reach us, and standard
  answers, checked once by the owner. Every skill run for the business
  reads them; anything missing is written as `[NEED: ...]`, shown under the
  draft as a box to fill in, with **Save to library**. The check before sending
  warns about a price the library doesn't hold. It can also be filled from
  a price list (Excel/CSV: the owner picks the heading row and columns,
  each row is checked as new, update or error before import, cells copied
  as typed) or the business's website (`library-import.js`: public
  addresses only, private and local addresses refused; up to 5 pages read;
  every suggestion must quote the page or it is dropped; the owner ticks
  what to keep). **Missing answers, most asked first** (`library-gaps.js`)
  lists the `[NEED: ...]` gaps drafts keep leaving. `npm run
  measure:library` reports how the library grows and how often drafts
  still leave gaps.
- **Messages → Customers** (`customers.js`, after listmonk's import): the
  business's customer list with consent (agreed / not asked / said no),
  groups, and a do-not-send list a STOP reply (also berhenti, 停止) joins
  by itself; a later import never undoes it. Import from Excel/CSV with
  Malaysian numbers normalised to 60…. Personal data, kept on this
  computer and git-ignored. Nothing is sent to it: a WhatsApp post's **Who
  gets it** splits the people who agreed into broadcast lists of 256,
  each downloaded as a vCard file for the WhatsApp Business app.
- **My business → Brand profile**: the owner reads their `BRAND.md` as a card, adds facts from files or the website, or pastes a
  post they liked/disliked (or a note like "less formal") and the
  `brand-voice-and-taste` skill suggests an updated profile to review.
  Nothing is saved until the owner clicks Save; the replaced version is
  kept as `BRAND.previous.md`
- **Create → Photos & videos**: the owner uploads a real product photo;
  Gemini (`gemini-nano-banana-3`) puts that same product in a new scene
  (clean shop photo, real setting, festive, flat lay, space for text) and
  Higgsfield turns a photo into a 5-second video with sound using Kling
  4.0 (720p, about US$0.63 a video; background sound only, no talking;
  same shape as the photo). Chosen with `scripts/video-compare.js`. Lengths and model are set in `settings.json`
  → `media`; lengths longer than a model's longest clip are made in
  parts joined with ffmpeg (`ffmpeg-static`; its install script must be
  allowed by npm). The server calls both only on the owner's click; no skill gets
  these tools. Results are saved in the business's own folder
  (`memory/media/` or `clients/<business>/media/`, gitignored). Every AI
  photo or video starts as "needs check": the owner compares it side by
  side with the real photo and ticks that the product matches before it
  can be used in the Schedule form or animated. A label shows when a
  daily limit is reached, and the video price (from Higgsfield's estimate
  endpoint) is shown before spending.
  Code in `media.js`; tested against fake APIs with `npm run test:media`
- **Connected apps**, at the bottom of the menu (via MCP): skills such as performance-mining
  and content-strategy-and-bets can read a business's real data and save
  drafts in its apps. Each app is switched on per business. Only read and
  draft tools are allowed (`--allowedTools`); publish, send, and share tools
  are removed (`--disallowedTools`). Every run records which app tools it
  used, in Drafts, `MEMORY.md`, and `logs/connectors.log`. Available now:
  a **Sample data (demo)** app for testing without accounts, **Meta**
  (Facebook Page and Instagram, read only, through a gateway in
  `connectors/meta-gateway/` that can only send GET requests and strips
  commenter names), and **Google Sheets** (needs a service account; see
  `docs/APP_SETUP.md`). Sheets reads use `mcp-google-sheets`, pinned and started with
  only its read tools; drafts go through `connectors/sheets-draft-gateway/`,
  which can only append one row, marked "Draft - owner to review", to a
  sheet inside the owner's shared folder (the vendor's own add/update tools
  can insert at the top or overwrite cells, so they are blocked), and **Web search** (Claude's built-in
  WebSearch, read only, no key) for Competitor Analysis and Trend
  Monitoring, and a **Web page reader** (the official mcp-server-fetch,
  pinned, public pages only) for Competitor Analysis and Landing Page
  Copy, **Gmail** (read the inbox, send approved replies), **WhatsApp
  messages** (Cloud API webhook in, approved replies out) and **Facebook and
  Instagram posting** (`connectors/meta-post`, for the owner only). Each skill's box in the dashboard says which apps it uses,
  could use, or that it needs none. Run `npm run validate` after changing `connectors.json`:
  it starts each local app server and fails if any tool it offers isn't
  classified as read, draft, or blocked, if a draft gateway offers anything
  beyond its draft tools, or if a server version isn't pinned
- Every skill run is a **draft** — the system never publishes, sends, or
  posts anything on its own. When a brief asks to send, a skill can only
  *prepare* the action: it waits on its post or message with a preview
  and a brand check (placeholders, hard-to-prove claims, pressure wording,
  missing opt-out, a weekday that doesn't match its date). Only the
  owner's approval there makes the server send it. Actions expire after
  72 hours, one switch pauses all sending, and every step is logged in
  `logs/actions.log`. Design reference: pendpost (MIT). **Business →
  Activity** (`activity.js`) reads that log back: what went out, when, who
  approved it, what failed and why. If the server stops while something is
  going out, it is marked failed on the next start and never sent again by
  itself (`recover` in `actions.js`)
- Safe saving and a daily backup: data files are written to a temporary file
  first, then swapped in (`safe-write.js`), and a file found cut off is kept
  aside. Once a day everything but `.env` is copied outside OneDrive
  (`backup.js`, `%LOCALAPPDATA%\MarketingOS\backups` or `BACKUP_DIR`),
  unchanged files stored once, 14 days kept. `npm run restore-backup` lists
  the days and brings one back
- Tests: `npm test` runs every `test:*` script, with no internet or model
  calls, and GitHub runs them on every push (`.github/workflows/tests.yml`)
- Persistent memory (`MEMORY.md` + an Obsidian vault) so context carries
  across sessions. Each run's entry records a line from its brief. A run's
  prompt gets 15 entries: the 5 most recent plus the older entries most
  relevant to its brief, found by its words (BM25 in `memory.js`) and by
  meaning (`meaning.js`: a small multilingual model that runs on this
  computer, downloaded once to `~/.marketing-os/models`), the two rankings
  merged by Reciprocal Rank Fusion. So an old correction or offer detail is
  still found once the log grows, even when the brief says it in other
  words ("masterclass" for "workshop"). `memory.mode` in `settings.json`:
  `"hybrid"` (default), `"retrieval"` (words only) or `"tail"` (the last 15
  only, the original design). `npm run test:memory` compares them on
  synthetic logs of 15, 50, and 150 entries without a model;
  `node scripts/memory-retrieval-test.js --hybrid` adds the real model
- A rebuildable index per business (`index.db`, SQLite built into Node;
  `local-index.js`, `records-index.js`): the meaning numbers of memory
  entries and the customers and their messages, so the Customers search also
  finds people by words they wrote. The JSON files stay the record; delete
  `index.db` and it is made again
- One table for the steps of anything that goes out (`action-steps.js`):
  9 steps and the 15 moves allowed between them; any other move is refused
- The server's routes are in `routes/`, one file per area (an Express router
  each, mounted by `server.js`, which keeps start-up, middleware and the
  shared helpers)
- A dashboard built around one post at a time, so a non-technical owner
  never touches a terminal. Nav: one menu on the left (Home · Posts · Messages ·
  Insights · Business) that hides with a button and slides over the page on
  a phone, with the business being worked on at the bottom and a search over this week's posts, pages and tools. Two
  words mean yes: **Use this** (a step inside a post) and **Approve**
  (anything that goes out). A language picker (Welcome screen and
  Business → Settings) changes the dashboard's own words between
  English, Bahasa Melayu and 中文 (`public/i18n.js`, a fixed phrase list;
  drafts, profiles and briefs are never translated):
  - **Welcome**: shown until a business is picked in that browser. Set up
    my business, or open an existing one.
  - **Home** is This week: three numbers, **Do this first** (the most urgent
    thing), **Also needs you** (Posts, Check AI work, Customers, Set-up), the
    week as seven days, this week's posts with their next step, then **How
    did it do?** (posts that are out and need their numbers typed). Every post starts from **New
    post**, which offers starts that follow the kind of business set at set up: a
    shop gets offer, news, short video, answer a customer; a company
    selling to other businesses gets company news, report,
    supplier/partner information, handle an enquiry (LinkedIn, email
    newsletter, Facebook, company website). Each asks a few labelled
    questions that build the brief, which is saved on the post; the owner
    lands on Posts, where the card writes the words.
  - **Posts**: this week's posts as short rows (`plans.js`),
    the soonest campaign's posts first; a row opens its post under it, one at
    a time. Each row's dots are one status
    ladder of four steps: Words → Picture (Video on a video post) → Post →
    Results (Send instead of Post for WhatsApp and email; no Picture on a
    post that needs none). The brand check is part of the Post step: what it
    finds shows above the Post button, and Scheduled is a state of that step. Results hold views, likes, comments, replies
    and orders (`results.js`). Its steps are inline:
    the words are written, edited, gap-filled (`[NEED: ...]` → library),
    rewritten and accepted with **Use this** on the card; **Make the
    picture** opens Photos & videos as a sheet over the card. Tool names
    are not shown on posts. "Plan my week" (top of Posts) runs Content
    Strategy & Bets for one week with the owner's note, the festive dates,
    the latest Performance Mining draft, this month's ad results and what
    was posted last week, plus **What your posts show** (`learn.js`, step D),
    the last 4 weeks and all time (the last 4 weeks win when they disagree):
    posts that went out, most and least seen, kinds
    of post and platforms compared only with 2+ posts each, and the top
    customer topics, all counted by the server and given to the plan as
    facts to use as given. Each planned post keeps a reason in the
    plan (only without digits; not shown on the post). Plans, reports and checks are folded under
    **Advice and plans**. Ticking a post as posted adds a MEMORY.md line.
  - **Business → Help**: one tab strip for **How it works** (the four
    pipeline stages, the three maturity tiers), **All tools** (nine goals
    from a fixed table, each with the 2-4 skills that do it; Search finds any
    tool too), the **Map** and the **Chart**. The skill panel shows its skill name
    and tier; the maturity ladder is under "How this tool works".
  - **Advertise** (a posted post, or Insights → Ad results): shows a
    published Facebook or Instagram post to more people for a set total and
    number of days. One approval, limits per ad and per month, everything
    made switched off and read back from Meta before it starts, stopped by
    the pause switch. Test mode (a pretend Meta, no money) is the default;
    real ads need the owner's ad account and have not been run yet
    (`connectors/meta-ads`, `npm run test:boosts`)
  - **Results** (Insights → Ad results): analysis for any date
    range (this or last month or quarter, or custom), compared with the
    previous period or a range the owner picks, ending with "Plan my week
    from these results". Total Ads Spend and Total Sales (Meta tracked on
    the website); Total Leads,
    Total Cost, Cost per Lead and CTR; every campaign with its campaign ID
    (CSV download); and recommendations: which campaigns work and which
    need attention, judged against the business's own other campaigns with
    the same goal by written rules (advice only). All maths in `ads.js`,
    never by the model; read
    only through `connectors/meta-gateway/ads-fetch.js`. Demo businesses
    use a clearly marked sample ad account. The old usage dashboards
    ("Command Centers") are under My business → Settings.
  - **All drafts**: every draft with its stage (Draft → Ready → Waiting
    for your OK → Sent). In the skill panel or here, the owner edits the
    text, asks for changes, and clicks **Use this**; changed drafts go
    into `MEMORY.md` as a correction. Under each new draft, next-step
    chips (from `buildsOn`) open the next skill with the draft attached.
    **Edits per draft**: Use this records the words changed against the
    first draft (word-level edit distance, `edits.js`, `npm run
    test:edits`) and Ask for changes counts rewrites; the page shows the
    average share changed and each ready draft's own.
  - **Inbox** (`inbox.js`, Messages tab): messages pasted in by the
    owner, or read from Gmail (`connectors/gmail/read.js`: IMAP with an
    App Password, mailbox opened read-only and fetched with BODY.PEEK, so
    nothing is marked read; newsletters and automatic mail skipped;
    checked every 15 minutes while the dashboard is open, at most once a
    minute), or received from WhatsApp: Meta calls
    `/webhooks/whatsapp` through the owner's tunnel (verify phrase on GET;
    every POST must carry Meta's `X-Hub-Signature-256`, checked with the
    app secret, or it is refused; status updates skipped; the same message
    id never added twice). **Draft a reply**
    runs the `reply-and-route` skill with the message as `[EXTERNAL]`
    data: type, urgency, who handles it, and a reply from the business
    library with `[NEED: ...]` gaps. Unanswered messages show in Needs
    you. **Send** on an email shows the check (refused while a
    `[NEED: ...]` gap is left); after the owner clicks **Yes, send now**, the server sends it with nodemailer
    through Gmail SMTP (`connectors/gmail/execute.js`), in the same thread.
    A WhatsApp reply goes through the Cloud API
    (`connectors/whatsapp/execute.js`) only within 24 hours of the
    customer's last message, as WhatsApp requires; after that the owner
    copies it into WhatsApp. For any other message **Send** copies the
    reply, opens that app and marks the message as sent, with an undo; a
    missing answer can be saved to the library from the card.
  - **Post / Send** on every post card (`public/post-send.js`): Now or At
    a time. Facebook and Instagram go out from the server
    (`connectors/meta-post`) and email from the business's Gmail, now or at
    the picked time (`email-posts.js`), after one check and one approval;
    people who said STOP since are left out. WhatsApp broadcasts are a
    guided send, and other apps open with the words copied.
  - **My business**: brand profile, business library, settings. Connected apps are
    switched on with Connected apps in the menu.
  A search bar in the nav finds any skill by name.

## Local setup

1. Clone the repository and install dependencies:
   ```
   git clone https://github.com/junleaw7-ui/marketing-os.git
   cd marketing-os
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

24 skills across 4 pipeline stages — see `skills/foundation/`,
`skills/capture/`, `skills/generate/`, and `skills/orchestrate/` for the
full list (each skill is a `SKILL.md` following the
[agentskills.io](https://agentskills.io) standard, extended with `tier`,
`buildsOn`, and `replaces` frontmatter fields). The dashboard's Create,
Map, and Chart pages all read this live from the server (`GET /skills`),
so none of them drift from what's actually on disk.

Each skill declares a maturity tier:

| Tier | Meaning | Count |
|---|---|---|
| Human-led | A person drives it; the skill only drafts supporting text | 4 |
| Human-assisted | AI drafts, a human approves before it's used | 6 |
| Fully autonomous | AI produces a ready draft unattended (still reviewed before publishing) | 14 |

## Limitations

- **Languages.** The dashboard's own words are in English, Bahasa Melayu
  and 中文 from a fixed phrase list; drafts follow the language each
  brand profile asks for (English, BM, Chinese or mixed). Output quality
  was checked mainly in English.
- **WhatsApp broadcasts are sent by the owner.** The dashboard prepares
  the words and the broadcast lists; sending happens in the WhatsApp
  Business app. Receiving WhatsApp messages live needs the server to be
  reachable from the internet (a tunnel or hosting).
- **Simulated case study.** The first case study (CP1) was a simulated
  agency, not a real business — see the FYP proposal for the research
  context and evaluation methodology.

## Repository

https://github.com/junleaw7-ui/marketing-os

## FYP context

This repository is the working prototype for a Design Science Research
capstone project evaluating a Marketing AI Agent System against four
metrics: output consistency, task completion time, memory retention, and
System Usability Scale (SUS) score, plus error/failure rate as a
supporting metric.

The CP2 evaluation plan, revised after CP1 supervisor feedback, is in
[evaluation/](evaluation/README.md): scenarios, the fixed baseline prompt,
the rating guide, the owner session script with SUS, and the task survey.
`node scripts/eval-run.js` generates the blinded outputs. Results and real
participants' business folders are gitignored and never pushed.
