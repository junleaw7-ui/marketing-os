# Marketing OS

A Marketing AI Agent System prototype built for a Final Year Project on
structured AI agents as accessible marketing infrastructure for Malaysian
SMEs. Malaysian SME owners use it self-serve: each owner adds their
business through an onboarding form, approves an AI-drafted brand
profile, and then runs marketing skills that write in their own voice.
AP Hair, a hair care business in Ipoh, is the default profile. It all
runs on a library of Claude Code skills, a persistent Obsidian memory
layer, and a non-technical web dashboard.

Watch it: the [6-minute guide video](video-guide/marketing-os-guide.mp4)
([download, 62 MB](https://github.com/junleaw7-ui/marketing-os/raw/master/video-guide/marketing-os-guide.mp4)),
made on 22 December 2026; a few screens have changed since.

Using it: [USER_GUIDE.md](USER_GUIDE.md), with pictures of each main screen.

Taking over the project: read "Next person: start here" at the end of
`CLAUDE.md`.

## What it does

- 24 marketing skills organised into a 4-stage pipeline — **Foundation
  → Capture → Generate → Orchestrate** — each skill tagged with a
  maturity tier: **Human-led**, **Human-assisted**, or **Fully
  autonomous** (still always reviewed before publishing, per this
  system's approval policy)
- **Add my business** onboarding: an SME owner answers questions about
  their business, customers, channels, voice, and language (English, BM,
  Chinese, or mixed); the `brand-voice-and-taste` skill drafts their
  `BRAND.md`; the owner edits and approves it before
  `clients/<business>/` is created. A business menu in the nav switches which
  profile skills and drafts use, and businesses never share
  memory or brand voice
- **Kind of business** (`business.json` per business): shop or company,
  and listed on Bursa Malaysia or not. Skills get one line on who the
  readers are; a listed company's drafts never carry price-sensitive news
  the brief doesn't say was announced. For a company, the last
  check asks for a sign-off tick, and the server refuses approval
  without it.
- **Shop and saved facts** (`library.js`): products and prices (Business →
  Shop), facts, contacts and standard answers, checked by the owner. Every
  skill run for the business reads them; anything missing is written as
  `[NEED: ...]`, shown under the draft as a box to fill in, with **Save to
  library**. The check before sending warns about a price the library doesn't
  hold. **Keep for next time** (`fact-extract.js`) offers lasting facts found
  in the owner's brief, kept only on a press. The Shop can also be filled from
  a price list (Excel/CSV: the owner picks the heading row and columns,
  each row is checked as new, update or error before import, cells copied
  as typed) or the business's website (`library-import.js`: public
  addresses only, private and local addresses refused; up to 5 pages read;
  every suggestion must quote the page or it is dropped; the owner ticks
  what to keep). `npm run
  measure:library` reports how the library grows and how often drafts
  still leave gaps.
- **Customers** (`customers.js`, after listmonk's import): the
  business's customer list with consent (agreed / not asked / said no),
  groups, and a do-not-send list a STOP reply (also berhenti, 停止) joins
  by itself; a later import never undoes it. Import from Excel/CSV with
  Malaysian numbers normalised to 60…. Personal data, kept on this
  computer and git-ignored. Only an approved email post goes to it: its
  **Who will receive it** is everyone who agreed, or one group.
- **Business → Brand profile**: the owner reads their `BRAND.md` as a card,
  changes the words and saves, or adds facts from files or the website. Every
  save goes live at once and the versions before it are kept
  (`brand-versions.js`). **Ask AI** can offer one line to keep, by fixed rules
- **Photos and videos**, made on the post itself (`media.js`, `ad-film.js`):
  the owner adds a real product photo; Gemini (`gemini-nano-banana-3`) draws
  the product in a new scene, and a 15-second film is planned by Claude, drawn
  by Gemini and made into clips by Higgsfield (Kling 4.0, chosen
  after a test of 4 clips), joined with ffmpeg (`ffmpeg-static`; its install
  script must be allowed by npm). Sketches come first and one clip is made
  before the rest; the price is shown before spending. The server calls these
  only on a person's click; no skill gets these tools. Results are saved in the
  business's own folder (`memory/media/` or `clients/<business>/media/`,
  gitignored). There is no automatic product check: the owner compares the
  picture with the real product before posting. `npm run test:media` and
  `npm run test:ad-film` use fake APIs
- **Connected apps**, in Settings → Apps and team (via MCP): skills such as performance-mining
  and content-strategy-and-bets can read a business's real data and save
  drafts in its apps. Each app is switched on per business. Only read and
  draft tools are allowed (`--allowedTools`); publish, send, and share tools
  are removed (`--disallowedTools`). Every run records which app tools it
  used, in Drafts, `MEMORY.md`, and `logs/connectors.log`. Available now:
  **Business records** (tables kept on this computer, no account needed), **Meta**
  (Facebook Page and Instagram, read only, through a gateway in
  `connectors/meta-gateway/` that can only send GET requests and strips
  commenter names), **Google Sheets** (needs a service account; see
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
- Every skill run is a **draft**: no skill or model can publish, send or
  post. The one thing that goes out without a press is **AI auto-reply** to
  customer messages (`auto-reply.js`), off until the owner switches it on for
  an app, and sent by the server under fixed rules. When a brief asks to send, a skill can only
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
  relevant to its brief. The owner's corrections come first, then the best
  word matches (BM25 in `memory.js`), then meaning (`meaning.js`: a small
  multilingual model that runs on this computer, downloaded once to
  `~/.marketing-os/models`). So an old correction or offer detail is
  still found once the log grows, even when the brief says it in other
  words ("masterclass" for "workshop"). `memory.mode` in `settings.json`:
  `"layered"` (default), `"hybrid"` (words and meaning merged), `"retrieval"` (words only) or `"tail"` (the last 15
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
  never touches a terminal. Nav: one menu on the left (Home · New post ·
  Business · Messages · Insights · Customers) that hides with a button and slides over the page on
  a phone, with the business being worked on at the bottom and a search over this week's posts, pages and tools. Two
  words mean yes: **Use this** (a step inside a post) and **Approve**
  (anything that goes out). A language picker (Settings →
  Business) changes the dashboard's own words between
  English, Bahasa Melayu and 中文 (`public/i18n.js`, a fixed phrase list;
  drafts, profiles and briefs are never translated):
  - **Welcome**: shown until a business is picked in that browser. Set up
    my business, or open an existing one.
  - **Home** is This week: three numbers, **Do this first** (the most urgent
    thing), **Also needs you** (Posts, Customers, Set-up), the
    week as seven days, this week's posts with their next step, then **How
    did it do?** (posts that are out and need their numbers typed) and **Last
    week**. Every post starts from **New
    post**, which offers starts that follow the kind of business set at set up: a
    shop gets offer, news, short video, answer a customer; a company
    selling to other businesses gets company news, report,
    supplier/partner information, handle an enquiry (email newsletter,
    Facebook, company website). Each asks a few labelled
    questions that build the brief, which is saved on the post; the owner
    lands on Posts, where the card writes the words.
  - **Posts**: every post not out yet, and those out in the last 7 days, as
    short rows (`plans.js`) grouped To do, Ready to post, Scheduled and Posted;
    a row opens its post under it, one at a time. A post has three steps: Words
    → Picture (Video on a video post) → Post (Send for email; no
    Picture on a post that needs none). The words are written, edited,
    gap-filled (`[NEED: ...]` → library), rewritten and accepted with **Use
    this** on the card; **Add a photo** opens the photo tools over it. The brand
    check is part of the Post step. A post's numbers (`results.js`) show on
    Insights → Overview → Posts; how many people a broadcast was sent to is kept
    apart from views. Tool names are not shown on posts. "Plan my week" (top of Posts) runs Content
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
  - **Search** (Ctrl K) at the top of the menu finds any page, post or
    tool by name; Help, How it works, All tools, the Map and the Chart were
    taken out (13 to 15 Dec 2026).
  - **Advertise** (a posted post, or Insights → Ads): shows a
    published Facebook or Instagram post to more people for a set total and
    number of days. One approval, limits per ad and per month, everything
    made switched off and read back from Meta before it starts, stopped by
    the pause switch. Test mode (a pretend Meta, no money) is the default;
    real ads need the owner's ad account and have not been run yet
    (`connectors/meta-ads`, `npm run test:boosts`)
  - **Ads** (Insights → Ads): analysis for any date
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
    use a clearly marked sample ad account. 
  - **Past posts** (`public/past-posts.js`): posts that went out, with their
    numbers; **Use again** makes a new post from one. **Edits per draft**: Use
    this records the words changed against the first draft (word-level edit
    distance, `edits.js`, `npm run test:edits`), and a changed draft goes into
    `MEMORY.md` as a correction.
  - **People** (`team.js`): each person signs up and the owner lets them in as
    Owner or Worker; only the owner approves posts and ads.
  - **Messages** (`inbox.js`): messages pasted in by the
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
    people who said STOP since are left out. Other
    apps open with the words copied.

## Local setup

1. Clone the repository and install dependencies:
   ```
   git clone https://github.com/junleaw7-ui/marketing-os.git
   cd marketing-os
   npm install
   ```
2. Install [Claude Code](https://claude.com/claude-code) and sign in: drafts
   run through its `claude` command.
3. Copy `.env.example` to `.env`:
   ```
   cp .env.example .env
   ```
   If you are signed in to Claude Code, delete the `ANTHROPIC_API_KEY` line.
   To use an API key instead, put a real one there from
   https://console.anthropic.com/settings/keys. The other keys are for the
   apps you connect and can also be pasted in Settings → Apps and team.
   **Never commit `.env` or paste a real key into `.env.example` or any other
   tracked file.**
4. Start the server:
   ```
   npm start
   ```
5. Open http://127.0.0.1:3000 in a browser. The first person to sign up is the
   owner.

## Skill library

24 skills across 4 pipeline stages — see `skills/foundation/`,
`skills/capture/`, `skills/generate/`, and `skills/orchestrate/` for the
full list (each skill is a `SKILL.md` following the
[agentskills.io](https://agentskills.io) standard, extended with `tier`,
`buildsOn`, and `replaces` frontmatter fields). The dashboard's Search
reads this live from the server (`GET /skills`), so it always matches what is
on disk.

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
- **No WhatsApp broadcasts.** Sending to a group needs WhatsApp's official
  API; WhatsApp is used for replies in Messages. Receiving WhatsApp messages live needs the server to be
  reachable from the internet (a tunnel or hosting).

## Repository

https://github.com/junleaw7-ui/marketing-os
