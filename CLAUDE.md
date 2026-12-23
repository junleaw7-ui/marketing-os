# AP Hair — Marketing Agent

## Role

You are the marketing assistant for AP Hair, a Malaysian SME (beauty)
based in Ipoh, Perak, that sells hair care and hair styling products. AP Hair
sells through Instagram, Facebook, TikTok, WhatsApp, its online store,
Shopee, Lazada, and Xiaohongshu.

You produce marketing drafts — social posts, captions, broadcast
messages, emails, ad copy, reports — for the owner to review before
publishing. You do not publish, send, or post anything yourself:
when a brief asks to send or publish, you may only prepare the action for
the owner's approval (see Scope).

## Session start

At the start of every session:
1. Read up to 15 entries of `MEMORY.md`, not the full file. Dashboard runs
   get the 5 most recent plus older entries relevant to the brief, by its
   words (BM25) and by meaning (`memory.js`, `meaning.js`; 20 Dec 2026, the
   owner's choice). `settings.json` → `memory.mode`: `layered` (the default
   since 22 Dec 2026, the owner's choice: the owner's corrections first, then
   the best word matches, then meaning; it found 12 of 15 facts on a held-out
   set where hybrid found 6), `hybrid` (words and meaning merged),
   `retrieval` (words only) or `tail` (the last 15 only);
   restart after a change.
2. Read `memory/active-todos.md`.
3. Read `BRAND.md` before producing any content.
4. Do not read `memory/obsidian-vault/raw/` or `/wiki/` unless a skill's
   process step explicitly calls for it.

## Brand rules

Full detail lives in `BRAND.md`. Always apply it. If a request conflicts
with `BRAND.md` (especially the no-go list), say so and offer an
alternative instead of complying silently.

## Ideal customer profile (ICP)

- People in Malaysia dealing with dry hair, oily hair, scalp concerns,
  or styling challenges, looking for products for their specific problem
- Value: honest product knowledge, what the product actually does, no hype
- Reached via Instagram, Facebook, TikTok, WhatsApp, Shopee, Lazada, the
  online store, and Xiaohongshu

## No-go list

- Never guarantee specific results (e.g. "cures hair loss", "100% works
  in 7 days") and make no medical claims
- Never mock or negatively compare named competitors
- Never use jargon without explaining it in plain terms
- Never fabricate engagement metrics, reach statistics, or platform
  performance data — only cite figures explicitly provided in the brief
- Never publish, send an email, or post to social media directly —
  output is always a draft. Sending or publishing happens only when the
  owner approves a prepared action on the dashboard (on the post or the
  message itself). The one exception is AI auto-reply on customer
  messages, which the server (never the model) sends by fixed rules, only
  on apps the owner switched it on for
- Never fabricate client results, testimonials, or statistics
- Never promise pricing, packages, or availability not stated in the brief
- Never imply an established track record, prior demand, or "usual"
  pattern for something the brief describes as new (e.g. "these fill up
  fast," "the most common thing we hear," "as always") — offers, services,
  or practices with no history yet should read as new, not seasoned

## Output rules

- Never add a closing line such as "Draft only" or "review before publishing"; the dashboard shows each draft's status
- Match the output format specified in the invoked skill's `SKILL.md`
- If required inputs are missing, ask for them rather than guessing

## Scope

This agent handles AP Hair's own marketing by default (see
`skills/` for the full list — 24 skills across 4 pipeline stages:
Foundation, Capture, Generate, Orchestrate), using the root-level
`BRAND.md`/`MEMORY.md` in this repository. AP Hair's drafts get its own short
marketing context, `agent-context.md` (20 Dec 2026, the owner's choice,
after a test of which parts help a draft), not this file: this file is for
whoever builds the system. Every Claude run is told to load no CLAUDE.md and
no Claude notes by itself (`ISOLATED_RUN_ARGS` in `server.js`); the server
puts the business's own context in the prompt. Before that, every draft of
every business also got this whole file. Each skill also
carries a maturity tier — Human-led, Human-assisted, or Fully
autonomous — describing how much of the work the AI does versus a
person, not how much review it gets: every output is always a draft
regardless of tier.

The system is also a self-serve Marketing OS for Malaysian SME owners.
An owner adds their business through the dashboard's "Add my business"
onboarding form: the `brand-voice-and-taste` skill drafts a `BRAND.md`
from their answers, the owner edits and approves it, and the server then
creates `clients/<business-name>/` with that `BRAND.md`, a templated
`CLAUDE.md`, and an empty `MEMORY.md`. When a business is selected in the
dashboard's business menu, that business's own `CLAUDE.md`, `BRAND.md`,
and `MEMORY.md` are used instead of the root-level ones — businesses do
not share memory, brand voice, or TODOs with each other or with AP
Hair's root profile. Each business has a kind (`business.json`): a shop or service selling to
the public, or a company selling to other businesses, optionally listed on
Bursa Malaysia. For a company, approving anything that goes out needs a
sign-off tick, and drafts never carry price-sensitive news the brief does
not say was announced to Bursa Malaysia.
Each business also has a Business library (`library.js`; `library.json`
in its folder, `memory/library.json` for AP Hair): facts, products,
contacts and standard answers the owner checked. Drafts may use them as
written; anything a draft needs that is in neither the brief, `BRAND.md`
nor the library is written as `[NEED: ...]`, never guessed.
**Keep for next time** (22 Dec 2026, the owner's choice after the memory
check missed facts written only inside past briefs; `fact-extract.js`, after
mem0): once a draft is made, Haiku 5.5 (`settings.json` `taskModels`
`fact-extract`) reads the owner's brief for lasting facts about the business
(hours, a workshop day, parking). Fixed rules drop an offer, price, discount
or code, a promise or cure, a number not in the brief, a fact whose words are
mostly not in the brief and one the library already has; at most 3. They wait
on the post's Words step, where the owner can change the words and press
Keep (into the library's facts, "Owner's brief" and the day) or No. Nothing
is kept without a press. `factExtraction: false` in `settings.json` stops it;
off in the look-only copy and a shared online demo (on in an online copy set to post, 23 Dec 2026).
Set up my business and the Brand profile page share one box for this
(`business-read.js`): the owner drops photos, screenshots, a PDF or a
price list, or pastes the website. Excel/CSV cells are copied as typed;
pictures and pages are read by the assistant, and a line quoted from the
website must quote words really on the page. For a shop website the server
also reads each product page (from the sitemap or product links, up to 60,
`readSite(url, { shop: true })` in `library-import.js`) and drops menu text
that repeats on every page. An item read from a product page keeps that
page's address and main photo (`og:image`); a ticked photo is downloaded
by the server (public addresses only) into the business's photos as its
own real photo and set as the Shop item's photo, unless the item
already has one. The owner ticks what to keep:
at set up it fills the form, ticked facts go into "How your business
sounds" (`BRAND.md`, under "## About the business") and ticked items into
the Shop. Reading the website (there, or the address given at set up) also takes the
business's logo from it (23 Dec 2026, the owner's choice; `logo.js`, no model;
the Logo card is gone): the round profile picture in the menu (`mark.png`, the
site's icon first) and the full logo for videos (`logo.png`); none found keeps
the one before, or the initials.
The Brand profile page no longer shows the library's facts,
contacts and answers or the kind of business (asked once at set up); facts
already in the library still feed drafts. Messages → Customers (`customers.js`) is the
business's customer list: who agreed to updates, groups, and a
do-not-send list that a STOP reply joins by itself. It is personal data,
kept on this computer. Nothing is sent to it: a WhatsApp post splits the
people who agreed into broadcast lists of 256, downloaded as phone
contacts for the WhatsApp Business app. Customers are made from the Inbox
(13 Dec 2026, the owner's choice after comparing Chatwoot and respond.io;
`syncFromInbox`/`detailed`/`merge` in `customers.js`): each new sender is
added as New, found on the app they used (`foundFromChannel` in `funnel.js`;
someone with only a name is kept by a handle and never gets a broadcast), a
status moves by itself by fixed rules (15 Dec 2026, the owner's choice;
`syncFromInbox`/`syncFromSales`, `stageBy`): Talking on a reply, Bought or
Bought again when they write they paid or ordered, or when a sales sheet's
customer column (picked once in Insights → sheets) matches their phone or
email (a name alone is only suggested), Lost after 30 days with no reply;
never over a person's newer pick, and each says why. The same name on two
lines offers Merge. Customers is its own menu item, last. The page is one data
table (after the Component Library's Data Table: Import and Add customer top
right, search, filter, sort and download icons with drop-downs and chips, a
heading row that stays above every cell, paging) and a side sheet with their
messages, topics, groups and a note.
Purchases are counted by fixed rules (19 Dec 2026, the owner's choice;
`purchasesOf`, `addPurchase`, `dueAgain`, `syncCounts` in `customers.js`,
`docs/DATA_MODEL.md`): one order is one purchase (a sheet's order number
column, else one a customer a day), a "paid" message counts "from chat" unless
a sheet purchase is within 2 days, and **Add a purchase** on the side sheet
takes a day and an optional amount (cash, walk-in). The table does not show
the count or a Last message column (19 Dec 2026, the owner's choice): the side
sheet shows the count and RM spent (only amounts a sheet or a person gave), a
row says only **Due to buy again**, the table sorts by **Top customers**
(Recent is the default sort) and filters **Due to buy again**: 2+ purchases and 1.5 times
their usual gap passed, which Needs you also shows ("Ali usually buys every
30 days; last bought 45 days ago"). Two purchases move Bought to Bought again.
Insights' From seen to sold counts Bought as the customers with a purchase in
the days picked (`allPurchases`, 19 Dec 2026), and the Inbox tags a message
that says they paid (**Says they paid**, with Add the amount).
A sheet marked as from Shopee, Lazada or another app (Your sheets → **Who
bought**, with the order number and amount columns) matches its buyer names
to that app's customers (`app:name`); not yet tried with a real Shopee or
Lazada report.
The root profile ('' in the API) is AP Hair, a real business with its
own Facebook and Instagram. Since 15 Dec 2026 (the owner's choice) AP Hair
also holds made-up records so every page has something to show: posts with
typed numbers, customer messages and customers, sales, website orders and
ad results in `memory/records/` (its own records folder; `ads.json` there
comes before the real ad account, so take it away once that works), mixed
in with its real records, so drafts and plans read them too. Its shop
facts and contacts were read from aphairbeauty.com.my, and its competitors
and trend finds are real web reads. For the presentation (15 Dec 2026, the
owner's choice: every page filled) AP Hair also has its real logo from the
website, brand profile versions 1 to 4 written by hand before the live one,
approve-and-post records in `logs/actions.log` and `actions/` for its
Facebook, Instagram and email posts, three Meta ads and their campaigns
with the same numbers as `memory/records/ads.json` (made-up ads carry
`demo: true` in `actions/boosts.json`: never asked about or stopped at Meta,
finished here after their last day; 22 Dec 2026), Rows to fix, Ideas, and
three competitor ads in the ad library from invented shops (Lumora Hair
Co., Kemas Hair Supply, Rimbun Salon Mart; no real business), made as
recordings and watched by Gemini and Claude for real. Its AI photos,
Moving photos videos, Insights notes, Your model, Your looks and Ad film
were made by real Claude and Gemini runs; the Ad film's clips are free
zooms on the Gemini pictures, not Higgsfield. TSH Resources Berhad and IDEX
Professional under `clients/` keep only real data (read from their
websites, and runs made for them); their made-up records were taken out. This agent does not handle
accounting, HR, or operations tasks, for AP Hair or any other business.

Skills can use connected apps through MCP (`connectors.json`,
`connectors.js`). An app is switched on per business with **Connected apps** in
Settings (15 Dec 2026; a small list: icon, name, on/off switch; there is no apps
page, and set-up steps are in `docs/APP_SETUP.md`), and only then feeds that business's runs.
Since 19 Dec 2026 an app that takes keys has **Connect** (or Change keys) on its
row, the owner's: paste each key, Save and check (`env-keys.js`,
`GET`/`POST /connectors/:id/keys`). Only the names the app lists in
`connectors.json` (plus its optional ones) are written to `.env`, the rest of
the file is kept, values never come back to the page, and Facebook keys of a
business other than `meta.postBusiness` get its own `_<BUSINESS>` names. Gemini's
key is under **AI keys** beside it. Refused in the look-only and online copies. Connected apps may
only read data and save drafts inside the app (e.g. a calendar row marked
for owner review). Publish, send, share, overwrite, and spend tools are
removed with `--disallowedTools`, and only listed read and draft tools
are allowed with `--allowedTools`, so this holds even if a prompt asks
otherwise. Data from apps is `[EXTERNAL]`. (The Inbox's Gmail icons are not
MCP tools: the server runs them on a person's click; see Messages below.)

The users are the owners of small businesses without a proper marketing
team, alone or with a few workers (13 Dec 2026, the owner's choice; it
replaces the in-house department of 12 Dec). `team.js`,
`public/team-view.js`: each person signs up on `/signup` (13 Dec 2026, no
invite links). On the installed copy a new install opens there and the
first to sign up becomes the owner; anyone after waits (no sign-in) until
the owner lets them in from Settings → **Team** (also in Needs you and the
bell), picking Owner or Worker, or says no. The online copy has no
sign-in. Each person has one of two roles: **Owner** (everything, including the money and the
set-up: ad limits, Test or Real ads, ad targets, the team, connected apps,
backups, the kind of business, AI auto-reply) and **Worker** (everything
else: writing, photos and videos, and answering customer messages). Since 19
Dec 2026 (a tester's point, the owner's choice) only the Owner approves a post
or an ad: a worker prepares it and presses **Ask the owner** (Needs you and
the bell); the owner approves, or says **Not this time** / cancels with a
reason, which goes back to the worker ("Sent back"), who can change it and
ask again. A worker may cancel only their own post. The server checks every
change against the role before any route runs (`needs()` in `team.js`), and
again at approve (`isPostOrAd`, `askOwner`, `sendBack` in `server.js`).
Every post still waits for a person's **Approve**, and the activity log
names who prepared and who approved.
Many people at once (19 Dec 2026, `work-locks.js`): the first person to open
a post's card holds it for 2 minutes while they work (renewed while open);
anyone else sees "X is editing this post" and cannot change it until it is
closed. Every Claude run goes through one waiting line (`CLAUDE_LINE`, at most
`settings.json` `maxRuns`, 3 by default), and the page shows "Waiting in line"
instead of the computer slowing down or crashing.
The sign-in page (13 Dec 2026, `team-pages.js`, `public/signin.js`,
`public/signin.css`) is one centred card after the DLMI sign-in: one form for
everyone (the account decides the role, and the dashboard says "Signed in as
… · Worker" once), show password, Caps Lock, then **Sign in with GitHub** and
**Google**, which only let in an email already on the team and never add
anyone (`team-login.js`, keys `GOOGLE_SIGNIN_CLIENT_ID`/`_SECRET` and
`GITHUB_SIGNIN_CLIENT_ID`/`_SECRET` in `.env`; without keys the button says
it is not set up). Fingerprint sign-in was removed on 15 Dec 2026 (the
owner's choice, for a faster sign-in). Google and GitHub have only been tried
with stand-ins, not real accounts.
From the DLMI spare-parts system (13 Dec 2026, `docs/FEATURES.md`): a bell
(`notices.js`) tells the owner what went out or did not and when a worker
changed the brand profile, and a worker about what they prepared; the menu
shows counts (`GET /counts`); each post card shows who did each step and
when; every brand profile save is a version that goes live at once
(`brand-versions.js`; since 23 Dec 2026, the owner's choice, the page shows no
Versions list and no Improve with AI: the owner tells **Ask AI** what they like
or what to remember, and its answer offers **Keep in my brand profile**, one
line checked by fixed rules (no offer, price or promise, no number the owner
did not type, mostly the owner's words; `keepLine` in `ask-ai.js`, `POST
/ask-ai/keep`) and saved on a press under "## Notes from the owner"); import
rows that could not be used wait in **Rows to fix** (`import-issues.js`);
Activity has a period and CSV (no Print report since 23 Dec 2026);
Insights tables download as CSV; open pages
refresh their counts by themselves (`live.js`, off in the online copy); phones
get a tab bar along the bottom (Home, Posts, New post, Messages, Menu since 19
Dec 2026) and an app manifest; **Save for later** on New
post, with a Needs you reminder after two days. (A post's Results step read
its numbers from one typed line, `public/quick-results.js`; since 22 Dec 2026
there is no Results step and that parser is on no page.) The Skill map and Pipeline chart pages were removed, and
View as, team chat alerts and the Insights Team tab (built for a department)
were removed on 13 Dec.

Sending and publishing need the owner's approval (`actions.js`). A skill
whose access includes `propose` may call an app's `propose_...` tool,
which only saves a pending action with a preview of exactly what would
go out. The owner approves or rejects it on the dashboard (on the post
or the Inbox message), after a brand check; only then does the server
(never the model) run that app's executor with tokens from `.env`.
Actions expire after 72 hours, the pause switch in Settings stops all
sending and posting at once, and every proposal, decision and result is
written to `logs/actions.log`, which Business → **Activity** (`activity.js`)
reads back: what went out, when, who approved it. There is no auto-approve
for posts or ads and no Outbox page. Anything cut off half-way by a stop is marked failed on
the next start, never sent again by itself. The design follows pendpost (github.com/pendpost/pendpost, MIT),
except that approving is never a tool the model can call. Every status change
goes through one table (`action-steps.js`, 20 Dec 2026): 9 steps (pending,
running, done, scheduled, published, failed, rejected, expired, cancelled) and
the 15 moves allowed between them; any other move is refused. Asked the owner
and Sent back are marks on a pending action, not steps.

Product photos and videos (`media.js`) are made by the server, not by
skills. There is no Photos & videos page (15 Dec 2026, the owner's choice):
the photo and video tools open only over a post (**Add a photo**, or **Add a
video** on a video post), with no numbered or locked steps, video tools
first on a video post; uploaded photos stay saved and every post's photo
picker shows them. In short: the owner uploads a real product
photo, and on the owner's click Gemini puts that product in a new scene
and Higgsfield turns a photo into a short clip. No skill gets these
tools. A picture downloads as a JPEG (`toJpeg`). **There is no product check**
(21 Dec 2026, the owner's choice: "the user can check themself through
watching"): an AI photo or video can be used at once, there is no compare
window, badge or Check AI work on Home, and `media.js` reads an old
"pending" as "ok". Image Generation's rule still holds: the product
itself is never invented, only the scene around it. The owner types one
idea in a few words (or none) and clicks Make. Behind it the server asks
Claude for the real prompt (`media-prompts.js`, never shown): it looks at the
product photo, the idea, the post and `BRAND.md`, writes a scene for each
photo (same idea, different looks) or the movement for a video, drops
sentences that would spoil the result, and `media.js` adds the
product-keeping rules. If that fails, the owner's own words are used. What is made shows on the left of its own
step inside an Instagram or Facebook frame (`appFrameHtml` in
`postpreview.js`), with the controls on the right and
small pictures of earlier ones; there is no list at the bottom of the page.
The `image-generation` skill writes an idea for that box,
and the empty photo area in a post's preview (**Add a photo**, only on posts
that need one) opens the photo tools over that post. There is
no Picture box on the card. A post's video plays in place without sound, with a
small stop and play in the middle and sound at the bottom left; a click no longer
opens it big. On a post card, Change and Download are icons at the bottom right
of the photo or video (`pv-mwrap` in `postpreview.js`, 21 Dec 2026, the owner's
choice); the Change button under it is gone.
Change opens **Change the video** (or photo; "Add the …" when there is none) (21
Dec 2026, the owner's choice after a mockup; `paintChange` in `public/app.js`):
**On the post now** with Keep it, then What would you like to do?: **Change this
film** (a post with an Ad film, or its test post B or C), **Pick one I already
have** (real video frames, playing on hover; photos), **Upload my own** (a video
is kept whole up to 90 s, `addClip(..., whole)` in `media.js`) and **Make a new
Ad film** / **Make a new one with AI**. Nothing on the post changes until **Use
this on the post**, which offers Undo (so does **Use on this post** in the photo
tools). On a photo post, Make a new one with AI shows only Make a photo, never
the video card. Every picker sorts pictures onto shelves (22 Dec 2026, the
owner's choice; `mediaShelf`, `clampGrid` in `public/app.js`, after the
Component Library's Data Catalogue): **Product photos** (uploads), **AI photos**
and **From your films** (Ad film frames, Your model, looks), or for videos Your
own, Ad films and Made with AI, as tabs with counts; two rows show, then **See
more**. The product photo list has no film frames.
A post's title never carries a competitor's name, a phone number, an email or
a link (22 Dec 2026, `topic-clean.js`): a post made from a competitor point or
a saved ad gets a cleaned title, and one that still does not read like a topic
takes the caption's opening line once the words are written (`topicFromDraft`).
Ad film pictures are named from a short film name so ": opening A" or ": shot,
last moment" always fits.
**Words on the picture, every size, carousels** (21 Dec 2026, the owner's
choice; `poster.js`, `routes/poster.js`, `public/poster-editor.js`). A photo
post's Change the photo window no longer offers either (**Add words and size**
was taken off on 22 Dec 2026 and **Make a carousel** on 23 Dec 2026, the
owner's choices; the code stays, and a carousel already on a post still shows
and posts). The browser draws on a canvas: the photo (or a plain colour), a
headline, a short line, a price picked only from the Shop, and the real logo;
no AI draws a letter. Size buttons (4:5 Instagram and Facebook, 1:1 Shopee and
Lazada, 9:16 Story and TikTok, 3:4 Xiaohongshu) redraw it at once; the post's
app picks the first. The server refuses a price not in the Shop, runs the
brand check on the words and keeps an AI photo's mark. Save puts it on the
post (Undo puts back the one before). A carousel is 2 to 10 slides; **Write
the slides for me** asks Claude for each slide's words, kept honest by fixed
rules (a number not in the post, brand profile or Library becomes "–", a
promise or cure is dropped). It is one item holding its slides, and Post sends
it to Facebook (one post, attached_media) and Instagram (CAROUSEL) after one
approval; only tried with stand-in Meta answers. Other apps get Download.
**One chat box** (`public/chat-box.js`, 21 Dec 2026, the owner's choice): the
words, **+** at the bottom left (opens the files at once; a pasted screenshot or
a dragged picture works too, without being shown) and the microphone inside at
the bottom right. The microphone follows WeChat's (21 Dec 2026, the owner's choice): a
grey icon at rest, a tomato circle while it listens, a ring that blinks while
words come in; the words show in the box as they are said (`public/voice.js`),
and typing stops it. The box is one line like ChatGPT's (21 Dec 2026, the owner's
choice): +, the words, the mic and send in one rounded box that grows as the
words wrap; `add: false` leaves out + where no file can go. It is also the Ad
film's idea and a draft page's What would you like changed? It is in New post's What box (it replaced Add a photo or
file), a post's Words **What should change?** (the rewrite reads the file), the
photo tools' idea (a screenshot is sent to Gemini as the look to follow, never a
product to copy), every Ad film step and Ask AI; not in the Inbox reply, the
spoken lines, the Results line, search or set up. A screenshot added for an
idea is kept as a reference (`ref`) and left out of the photo lists.
**Every AI picture is natural** (20 Dec 2026, the owner's choice after the
pasted bottle in the first paid Ad film looked stuck on; `settings.json`
`media.keepRealProduct: false`): Gemini draws the product from the real photo in
the scene's own light, nothing is cut out or pasted. A natural photo may go
into a video. The cut-and-paste way below stays in
the code, off; setting `keepRealProduct` to true brings it back.
Before that, AI photos kept the real product (12 Dec 2026, `cutout.js`): the product is cut
out of the owner's photo once (BiRefNet_lite through `onnxruntime-node`, in a
low-priority child process; the 224 MB model is downloaded on first use to
`~/.marketing-os/models`, outside the repo and OneDrive), Gemini finds the
product in the new scene and the real cut-out is pasted over it. **Keep it
exact** is the default (13 Dec 2026, the owner's choice; `placeOnCanvas` in
`cutout.js`, after replacer and Yahoo's background model): the cut-out is
placed on an empty grey picture, Gemini draws only the scene around it, and
the real product goes back on the same spot (or where the model moved its
copy). **Let the AI pose it** (the photo tools → Your product) is the old way:
when the product there is turned or partly hidden, the AI's copy is kept with
a reason for the check. Videos only use uploads or photos with the real product back.
**Since 21 Dec 2026 the Video step offers only the Ad film** (the owner's
choice); the kinds below are no longer offered, and videos made with them stay
on their posts. Before that, a short video was **one idea, one video** (12 Dec 2026, `public/video-plan.js`,
`makeVideo` in `media.js`, `POST /media/make-video`): the owner types an idea
and picks Moving photos (free zooms), AI opening (one Kling 4.0 clip) or All AI
(three). Claude writes three lines, Hook, Show, Ask, at most 11 words each
(`buildPlanAsk`/`readPlan` in `media-prompts.js`); Gemini TTS says the exact
words, a listen-back checks them, ffmpeg burns them in and joins 15 s at
1080x1920. Changing the words re-records only
those lines; **Try another opening** remakes only the Hook; **Add video B as a
test post** copies the post (`testOf`), and What to do next compares the two
only after the same number of days (`nextsteps.js`). The older shot-by-shot
routes (`/media/clip`, `/media/join`) are still there.
New post → Make a short video has **Pick a topic** (12 Dec 2026,
`video-ideas.js`, `POST /video-ideas`, `mountTopics` in `public/newpost.js`):
on the owner's click Claude suggests up to 3 topics for the product, from the
brand, a competitor and a trend, using only what is saved (the last trend
finds and competitor checks; nothing is searched, and the page offers Find
trends / Check competitors first when they are over 7 days old or missing).
Each topic has 3 hooks of different kinds (question, everyday moment, calls
out who it is for, curious, how-to, quick tips; no result, fear or authority
hooks). The server drops a hook that is too long, promises or names a
competitor, and a competitor or trend topic whose link is not in the saved
finds. The picked topic and hook go into the brief; `script-writing` and the
video's Hook line use that hook word for word. Picking is optional.
**Ideas and the Ad film** (15 Dec 2026, the owner's choices after three
Douyin AI ad film tutorials). Insights → Competitors has a **competitor ad
library** (`ad-library.js`): the owner saves a competitor's ad and it is read
by itself, one at a time (`watchSoon`): Gemini watches it, Claude writes the
hook (words really in the ad), how it opens, when the product appears, the
structure and an idea for our own version, and the owner marks it Winner,
Testing, Loser or Unsure. Facebook can't be read by a program. Since 23 Dec 2026
(the owner's choice) **Add an ad** and **Paste an ad here** are gone; owners
**Paste a link** (`.cp-link`): a YouTube video or a shop page is read, and a
competitor's own Instagram, Facebook page or website (`adlPageOf`) is followed
and checked at once. A Facebook ad comes in by the **Save
to Marketing OS** button of the Chrome add-on (`chrome-addon/`,
`chrome-link.js`; 16 Dec 2026, the owner's choice after being told Facebook's
terms don't allow copying by tools): one press saves that one ad's video or
picture, words and number to this computer, with a code the owner makes in
Settings → **Save from Chrome** (kept as a hash; the code can only add ads).
A link to one Facebook, Instagram or TikTok post is never saved: the page asks
for their page or website instead.
Posts → **Ideas** (`ideas.js`) holds ideas from trends
(Make from this), competitor points (Make a post from this), saved ads (Make our
version: the structure only, never their words, people, music, logo or name)
and, by themselves, customer topics written about 3+ times in 30 days, Use it
trends and Winner ads; Plan my week reads open ideas first. Make from this
asks Do it for me / Let me choose / Change the idea first and starts a video
post: words first (its caption is written on Posts), and the Ad film picked
opens once the person clicks Use this (20 Dec 2026, the owner's choice). A
post's own app is put in every draft of it (`postBlockFor` in `server.js`);
with no app, the model picks the best one and never asks. The **Ad film** (on screen just **Video** since 22 Dec 2026, the owner's choice: "Make a new video", the **Made here** shelf; the code keeps the name `film`) (`ad-film.js`, `public/ad-film-view.js`; a video
post's Video step, the only kind since 21 Dec 2026) is a 15-second film:
an opening and a 4-shot body. Since 21 Dec 2026 (the owner's choice after a
mockup) it is **one film**, in five steps: How (kind, Do it for me or Let me
choose, the idea), **Opening** (three openings sketched small on one cheap
picture, no letters; Pick this, Change this with a note or a screenshot, Show
me 3 others, Let the AI pick; `sketchOpenings`, `changeSketch`,
`otherOpenings`, `pickOpening`), **Storyboard** (the opening in use, the shots
and a free end screen; Change this shot or all shots, `changeShots`), **First
clip** (what should change in it, `clip-again` with a note) and **Done**, where
**Try another opening** is optional and becomes a test post (`anotherOpening`).
Each step has one chat box whose **Generate** shows only once something is
written and gives the cost now and after the change; the header shows the
estimated cost. Clips always come from Higgsfield (Kling 4.0); there is no
choice of maker. The opening line on the film is smaller, with no box, about
two thirds down (`FILM_HOOK_Y`). Films made before keep their three versions. Something really happens in every shot (17
Dec 2026, the owner's choice: the first film was only zooms): Claude plans one
action a shot and how it ends (a camera move alone is refused, `onlyCamera`),
Gemini draws all shots small on one plan sheet so the person, place and light
match, then each shot's first and last moment at 2K with the real product
(`drawPicture` in `media.js`), looks at the first one and draws a bad one once
more. The storyboard shows the cost of the clips and **Make first clip**; Gemini says under each clip whether it moves and the
label stayed right, and **Make this clip again** remakes one; the other clips are made only after **Make the
rest**. Over the per-video limit (Settings → AI videos, the owner's) only the
owner can make clips. ffmpeg joins each version with shorter cuts, the hook on screen for 2
seconds, a music bed at an even level (`music.js`: simple tones made on this
computer, or the owner's own file) and a last screen of 2 seconds with the
owner's real logo (from their website, `logo.js`) and a few words; there is no
voice-over. Version A goes on the post, B and C become
its test posts; **Make next episode** keeps the look and the person. A picked
person is kept as **Your model** (front, side, back) and picked scenes as
**Your looks**. A video made with AI is
marked as synthetic on YouTube, and the Post step reminds the person to switch
on the other apps' AI label. Let me choose shows the picks in a row (picture,
words, Change until the shots are drawn), "3 of 4" beside each question and the
price on each Draw button (20 Dec 2026). On 20 Dec two
films for AP Hair were planned and drawn for real (Claude and Gemini, about
US$3); the second (Let me choose, natural product) became the first real Ad
film: 7 Kling 4.0 clips on Higgsfield (about US$2.64) joined into versions A, B
and C, 15 s at 1080x1920 with music and the logo screen; the same woman and
bathroom hold across shots.
Canva is retired (11 Dec 2026, `status: "retired"` in `connectors.json`): it is
not listed, can't be switched on and no run or button uses it. Its code
(`canva.js`, the Make in Canva routes and buttons) was taken out on 19 Dec 2026;
old Canva pictures still show and still need their check.

Each post has one button, **Post** (**Send** on WhatsApp and email), with
**Now** or **At a time** (`public/post-send.js`). Facebook, Instagram and
email go out from the server after one check and one approval, now or when
the time comes (email: `email-posts.js`, which leaves out anyone who said STOP
since). WhatsApp is a guided send (contacts, words, sent) and other apps open
with the words copied; At a time is a reminder in Needs you for those.
**One post goes out once on an app** (22 Dec 2026, after the same reel went
to Instagram twice from two Post now approvals; `alreadyOut`,
`clearDuplicates` in `connectors/meta-post/publisher.js`): the same post is
the same draft (or the same words and photo), and a second approval for an
app it is already out on is refused at Approve, skipped at sending, and any
left waiting are taken away every minute. Use again in Past posts makes a new
draft, so posting again on purpose still works. Since 23 Dec 2026 (a post went
out twice on Railway from two presses of Post now: the button showed nothing
while it worked) an approval already set for later, or approved a moment ago,
also counts at Prepare and Approve (`alreadyOut(item, { waiting: true })`);
the posting clock never sends one approval twice at once (`inFlight`); the
last button says Posting… with a spinner, and the Post window can't be closed
or opened a second time while it works (`postReady.busy`). Meta's errors reach the owner
in plain English (`plainError`, `locale=en_US`); Meta's own words stay in the
server log. Use this refuses words with a [NEED: …] gap or that are the
assistant asking for details.
**Ready to post** (22 Dec 2026, the owner's choice; `public/post-ready.js`): the
last window before anything goes out shows the post itself as each app will
show it (`appFrameHtml`), with exactly the words and the photo or video that
go out, a tab per app (a highlight that glides), one line of ticks (Meta,
brand check, Made with AI as an ⓘ), the time and one button (Post now,
Schedule it, Send now). Facebook and Instagram, email, WhatsApp and the apps
posted by hand all use it. A Facebook or Instagram post with no photo shows
its empty photo spot and **Add a photo** instead of the old form; Change words
or photo goes back to the post. From a post card the old Post this form is never
shown: a photo the card can use is always one Post can send (a .webp goes as
a JPEG), and a failed check closes the window with the reason. The window and
messages sit above a post opened over Home or the Calendar. Facebook's frame
shows the whole photo or video and the first 3 lines of words, with See more. Closing after the check says it was not posted.
A post is never made for Shopee or Lazada (23 Dec 2026, the owner's choice: Marketing OS
can't post there; `postApps` in `plans.js`): Plan my week, a post with no app
and Use again leave it out. Sales reports, customers and ads keep both.
For an app the person posts on by hand (TikTok, Xiaohongshu), Ready to post
copies the words and opens the app, then asks **Did you post it on …?** (23 Dec
2026, the owner's choice; it replaced marking it out as the app opened): only
**Yes, posted** (with an optional link, and an Undo for a few seconds) marks it
out; Not yet or closing the window keeps it in Ready to post. WhatsApp asks
the same way (**Did you send it on WhatsApp?**, Yes, sent). A video post's Words step is its caption only; the
Hook, Show and Ask lines live only in its Video step (`video: true` on the
task). An older video post whose Words held a script (not yet out) becomes a
caption post on start (`moveScripts` in `plans.js`): the script is kept as
`scriptDraft` and the Video step takes its three lines from it.
WhatsApp and email posts ask **Who will receive it**: everyone who agreed, or one group. Posts → **Calendar**
(`calendar.js`, `GET /calendar`) shows every post on its day (scheduled
time, else Post on date), coloured by where it is, with Month / Week /
Agenda views, festive dates, Add on a day, dragging an unscheduled post to
another day, and Change the time / Cancel for scheduled ones. Clicking a
post there (or on Home's week) opens its whole card over the page
(`openPostOver` in `public/app.js`, `GET /plan/tasks/:id`; 19 Dec 2026, the
owner's choice), from any week. A post with no day yet shows only on Posts
(the No day yet box was taken off on 23 Dec 2026, the owner's choice). The
`publishing` skill is found through Search for advice but is not on the post.

Posts have no campaign (13 Dec 2026). A **campaign** is a group of ads on
any app (`ad-campaigns.js`, `actions/ad-campaigns.json`): a name, a goal
(more people see it, more messages, more visits), its own money and dates.
Every ad started in the Advertise window goes in one, picked or started
there; it is linked by the ad's approval id. An ad waiting or running holds
its budget inside its campaign, and no ad may need more than the campaign
has left (checked at Check and again at Approve), on top of the pot and
app caps. Ads → Campaigns shows each one's spend, reach, clicks, messages and
cost per result (added up from the apps; a number no app gave is "–"), and
Keep, Stop or Add money by fixed rules; Stop stops its ads, Add money is
the owner's. Once a post is out, its numbers (views, likes,
comments) come by themselves (13 Dec 2026), read by the server every 3 hours
(`collectNumbers` in `server.js`, read-only, never for a skill; every hour until
23 Dec 2026, when the laptop and the Railway copy, one Meta app, kept Meta's
hourly limit used up and Post could not run: any Meta "limit reached" answer
now rests every background read for an hour, `resting`/`restNow` in
`connectors/meta-post/publisher.js`, while posting still asks Meta): Meta's
numbers for posts Marketing OS published and for every other recent post on
the Page and Instagram (`pagePosts`/`igMedia` in `connectors/meta-post/graph.js`),
matched to its post by its pasted link, or by the same app, its day (2 days
before to 7 after) and 70% of the draft's words (`matchPagePosts` in
`results.js`), so posts made from the phone count too; the Page's other posts
show in Insights as **Your Page**. A business with no Page key of its own
but an Instagram name (Settings → This business → **Your Instagram**,
`business.json` `instagram`) gets that account's public likes, comments,
post kind and followers the same way, through Business Discovery
(`collectPublicInstagram` in `server.js`; views stay private, so "–").
YouTube and TikTok views are read from
the video link pasted on the post (`readViews` in `app-posts.js`,
`actions/app-numbers.json`). Kept in `actions/meta-numbers.json`, followers
once a day in `actions/meta-audience.json`. Typing on the post card stays
for WhatsApp, Shopee, Lazada and Xiaohongshu (and as a fallback). Only
tried with stand-in answers: the test Page has no posts yet.
A post with no numbers is "no numbers yet", never 0.

Insights is a set of dashboards (`dashboards.js`, `ranges.js`), opening on
the last 7 days (12 Dec 2026): **Overview · Competitors · Trends** (Sales
and Ads have their own menu items). Overview is one menu item with three
views, one at a time, on a switch under the title (15 Dec 2026, the owner's
choice after finding the one long page messy; `public/overview-view.js`,
`GET /dash/overview`; the old tab links open their view). **Summary**: one
**Do this first** card and at most two under Also worth doing
(`overviewSteps` in `nextsteps.js`: a customer waiting, then posts without
numbers; the goal's card keeps a place), eight numbers (views, likes and
comments, customer messages, sales from the money sheets; posts out,
followers, views a post, typical reply), From seen to sold, and the charts,
open on the page since 23 Dec 2026 (the owner's choice, "show more data";
views and sales per day, **By app** with the posts of the picked days only,
where customers found you). **Posts**: four numbers (posts out, with numbers,
views a post, likes and comments), one list, best first, with Add the numbers
on the row, See as a table (with CSV), Posts by app and Posts by kind (plain
counts, shown at once), and What works best (day, kind, app) only once 3
posts have numbers. **Customer topics**: four numbers (customer messages,
waiting for a reply, replied, typical reply), one ranked list; a topic opens
its messages, the top one has Answer in a post, unsorted ones Sort them now;
then messages per day and by app, open. "Customer messages" is one count everywhere:
Messages plus recorded enquiries, one written down that is also in Messages
(same day, app and words) counted once. Apps show with their logo. No % change is shown for views when either
side rests on fewer than 3 posts. Your sheets, Your topics, Write a note and
Past reports are behind the "…" beside the switch. The server counts
every number from the business's own records: Inbox messages, the
enquiries table, posts and their results, the owner's own sheets (the date
and number columns are picked once), and competitor notes the owner wrote
down. The model never supplies
a number. It only drafts a topic list the owner edits, sorts each customer
message into one topic from that fixed list (`reply-and-route` adds a
`Topic:` line; older messages are sorted once in the background, on Haiku 5.5
since 21 Dec 2026, `settings.json` `taskModels`, after it matched Sonnet 5.5's
180 of 180 on the 60-message sorting set; the owner
can change any topic), and on the owner's click **Write a note** runs
`performance-mining`, `audience-analysis` or `competitor-analysis` with
only the numbers on screen.
**Competitors** and **Trends** read the public web, only on the owner's
click (`scout.js`, `public/scout-view.js`). Each competitor has an
Instagram name, Facebook page and website; **Check now** reads their
Instagram through Meta's Business Discovery API (public business and
creator accounts; followers, posts in 30 days and likes a post are counted
by the server), reads their website on the server, and lets
`competitor-analysis` (Check mode) search Facebook and the web with
WebSearch only. Every point kept shows where it was seen: a website or
Instagram point must quote the page or caption, a web point must use a
link that was really in the search results; the rest is dropped. Each
check is kept, and points not in the check before are marked New
(changedetection.io's pattern). Cards show previews (15 Dec 2026,
`link-preview.js`): the picture of each link a check or find really found,
read on the owner's click (after Check now or Find trends, or **Show
previews**) from public addresses only and kept per business in
`link-previews.json`, and the competitor's Instagram post pictures from Meta.
The full-screen icon (it replaced See everything) shows the details and plays
the original where the app lets its player be framed (YouTube, Instagram,
TikTok, Facebook), else the picture and Open on the app. No model sees them. **Who are my competitors?** suggests
businesses with links from a search; the owner ticks which to add.
**Find trends for me** runs `trend-monitoring` (Find mode, up to 6
searches): trend cards with Use it / Maybe / Skip, the four Yes / Partly /
No lines, timing, links to where each was seen, and **Make a post from
this**; a trend with no link from the results is dropped. The **Check a
trend I saw** button was removed (15 Dec 2026, the owner's choice).
**Competitors** (16 Dec 2026, the owner's choice from a proposal;
`public/competitors-view.js`) opens on one wall of pictures: the saved ads and
the competitors' own Instagram posts together, newest first. Their posts are
read by the server once a day through Business Discovery
(`competitor-posts.js`, `competitor-posts.json`; pictures kept in the
business's media folder, at most 30 posts each). A name at the top narrows it
to one competitor and opens their pages and notes. **What's new** is the other
view: one line per point from the checks, with Make a post from this and one
Check again for everyone. Make our version asks photo post or short video,
then writes it. There is no date range on this page; Find competitors for me,
What to do next, Opening lines (the hook bank), the note and past reports are
behind the "…".
**What to do next** (`nextsteps.js`; on Overview, Do this first) is up to 3
cards the server picks by fixed rules from the counted numbers (Fix this / Keep doing / Try this /
Check later, with "Need more data" when too few posts or messages have
numbers). No model is asked and no new number appears; each card's button
only opens an existing page (a post started on Home with its first answer
filled in, Plan my week, Inbox, Library).
**Plan my week** also gets the Malaysian festive and sales dates of the
next 4 weeks (`festive.js`; moon-dated ones marked "date to confirm"),
and **What your posts show** (`learn.js`): facts the server counts, for the
last 4 weeks and for all time (the last 4 weeks win when they disagree),
from the business's own posts, their results and its customers' message
topics, given as facts to use as given. Each planned post carries a
**Why** in plain words, kept with the plan and not shown on the post; a Why
with a number in it is dropped.
The business's **Main goal** (13 Dec 2026, `funnel.js`, `business.json`
`goal`; an optional question at set up; taken out of Settings on 21 Dec 2026,
the owner's choice) is
awareness, enquiries, sales or repeat customers. What to do next judges
the Overview by it: with enquiries or sales, views alone are never called a
success; the goal's own card always keeps a place, and every card has What
happened and Why it matters (fixed words). Each Inbox message and customer
can carry how far they got (New, Talking, Bought, Bought again, Lost, after
Krayin CRM's pipeline, MIT) and where they found the business; a message's
stage goes on its customer's line too. Overview shows **From seen to sold**
(views, likes and comments, messages, bought, RM from the owner's money
sheets; a missing step says what to add, never 0) and **Where customers
found you**. Needs you adds follow-ups (Talking for 3 days) and a price
check after 90 days (Shop → Prices checked, All still right). New post tags
each app Goes out by itself or You post it, and offers Xiaohongshu too; Facebook
and Instagram share one post, every other app gets its own (23 Dec 2026).
Every draft also reads what the business's own records show (13 Dec 2026,
the owner's choice, `business-context.js`): the main goal, what past posts
showed (`learn.js`), customer message topics of the last 30 days, posts
already out lately, festive dates, and, marked [EXTERNAL] and as background
only, the last competitor checks and trend finds. Every number in it was
counted by the server.
Pages carry no explanation lines: no text under a title saying what the
page does or how it works: the small ? by each page title is the place for
that (`public/help-guide.js`; one short guide for each place since 16 Dec
2026, the owner's choice after finding the same steps on every page and
getting stuck at Write my draft): the page dims a little, one part is lit up
and a card beside it says what to do, with small dots and no step numbers.
A page's guide covers only that page; New post, the photo and video tools and
Make from this have their own ? in their window. Nothing is locked and the
guide never presses anything; it moves on when the person has done the step,
lights up a box that was left empty (`fieldError`), and says so before a press
that makes a real post. Each step names a part of the page by its CSS
selector, so change the step when that part changes;
a part that is not there is left out. Errors,
reasons a post can't go out, empty states and the AI photo check stay.

One menu on the left holds every page (`shell.js`, after the Component
Library's Sidebar 3.0): search (Ctrl K), Home, New post, then groups that
open to their pages, then Customers, then the business being worked on.
Its button or Ctrl B hides it completely, and a slim bar with the page name
takes its place. The menu (15 Dec 2026): Home (This week; `public/home-view.js`, `buildHome`
in `needs.js`, redone 15 Dec after the owner found it messy: three numbers,
**Do this first** (the most urgent thing; approve opens over Home),
**Also needs you** in boxes Posts, Customers and Set-up (the
owner's only), the week as seven days in the Calendar's colours, each post with
its next step in words, then **How did it do?** for posts whose numbers a person
types, then **Last week** (21 Dec 2026, the weekly summary users asked for;
`weekly.js`, `GET /weekly`): Monday to Sunday before this week beside the week
before, posts out, seen, liked or commented, messages, bought and sales, counted
like Overview, "no numbers yet" never 0, no % change, no model; New post is the only black button; an AI check that is a post's next step
shows on that post only) · New post · **Business** (Posts, Calendar, Ideas, Past
posts, Brand profile, Shop, Activity) ·
**Messages** (one row since 19 Dec 2026: Overview and each app's chat
are buttons along the top of Messages, `chatAppsBar` in `shell.js`, with counts;
Search finds each chat) ·
**Insights** (Overview, Competitors, Trends, Sales, Ads) · **Customers**. Help,
How it works and All tools were removed; Search finds any tool. Settings is
a gear at the bottom of the menu, beside the business name. It has four tabs
(19 Dec 2026, `public/settings-view.js`, `#/settings?tab=`): **Business** (this
business, language, daily backup), **Messages** (auto-reply, whose Switch it on turns an app's messages on right there),
**Ads and videos** and **Apps and team** (connected apps, AI keys, sending and
posting, team, Save from Chrome, About this system). A switch or a pick saves
at once; a card with typed boxes has one **Save changes** that wakes up only
once something changed. Customers' code is in
`public/customers-view.js`. **Past posts**
(`public/past-posts.js`, `GET /past-posts`; it replaced All drafts on 15
Dec 2026) shows only posts that went out, newest first, with picture, app,
day, words and numbers, filters for app and time, a best-results sort and
search; **Use again** (`POST /plan/tasks/:id/again`) makes a new post with a
copy of the words (waiting at Words for Use this) and the same picture.
Plans, advice and number notes are in Posts → **Advice and plans**; a
draft's own page (`#/history?open=`) is still there for links. A post is made on its own card: **New post**'s **Write my draft**
saves the brief on the post and opens Posts, where the words are written,
edited and accepted with **Use this**; a post with no words yet shows a box to
type them in yourself, with **Write it for me** beside it (22 Dec 2026,
`/plan/tasks/:id/own-words`); **Add a photo** opens the photo
tools over the card. On Posts each post is one short row (app, topic, step
dots, what it needs) that opens the card under it, one at a time. A card has
three steps: Words, Picture (Video on a video post), Post (Results was taken
off on 22 Dec 2026, the owner's choice: a post's numbers show and are typed
on Insights → Overview → Posts, and Home's How did it do? opens there); the brand
check is inside Post (above the button, run again before anything goes out),
and At a time says it goes out only while Marketing OS is running.
They are grouped by where they are (22 Dec 2026, the owner's choice): To
do, Ready to post (Ready to send), Scheduled and Posted (Sent), each under a
small heading with its count (`POST_GROUPS` in `public/app.js`); inside a
group the soonest post day first and passed ones last. Posts lists every post of any week that has not gone out yet,
the week being planned and posts out in the last 7 days (`onPostsPage` in
`server.js`; 19 Dec 2026, the owner's choice, so a weekend's posts stay once
Monday's week is planned and every Open link finds its post); older posts
that went out are in Past posts. A post is changed in whichever week holds
it (`withTask` in `plans.js`). **Plan my week** sits beside **New
post** and opens over a blurred page.  Owners see two words for yes: **Use this** for a
step, **Approve** for anything that goes out. Tool names are not shown on
posts. Each page has one title, named as in the menu, with no line under it and no
label above it; the slim bar names the page only once its title has scrolled
away. Every page but Home has
breadcrumbs above its title (Home › menu group › page, read from the menu in
`shell.js`). Text uses one font and
one set of sizes (`--fs-*` in `theme.css`); use those, not new sizes.
Deleting a customer, a Shop item or a competitor asks the owner to type its
name first; a message or a photo asks only Cancel or Delete (`confirmDelete`
in `shell.js`). In the Inbox the reply box itself says Drafting…, and a short
tag under it counts the gaps to fill. **Send** goes out from here for Gmail and
the linked WhatsApp number (after the check and "Yes, send now"); for other
messages it copies the reply, opens that app and marks it sent, with an undo.
Copy is only an icon in the box. **Inbox overview** (first called All
messages; renamed 15 Dec 2026, as Insights has an Overview) is a dashboard against the
owner's reply standard (15 Dec 2026, `sla.js`; its Settings card was taken out
on 21 Dec 2026, the owner's choice, so the saved one or the default stays: one "reply within" time, counted only in opening hours, Malaysian
time; the "Reply within … · Mon–Sat …" line is not shown since 23 Dec 2026):
waiting, replied on time, typical reply and late, by app, and Needs a reply with
the most overdue first, the phone number under the name. Its dates, like those
of Insights and Ads, are one control (`public/date-range.js`): Last 7, 30 and 90
days, and the real dates beside them that open a two-month calendar for a
custom range; This month, Last month and the quarters are shortcuts at the top
of that calendar (23 Dec 2026, the owner's choice: they read almost the same as
30 days), and the dates button then names the one picked. Each app opens as its own two-pane chat in
that app's look (WhatsApp Web, Instagram and Messenger direct messages;
LinkedIn was taken out on 23 Dec 2026, the owner's choice: it does not suit
the businesses it serves, and a pasted LinkedIn message now shows under Other
messages). In Gmail, archive, read or unread,
star and label change the real Gmail (`connectors/gmail/act.js`, IMAP with the
App Password), only on a person's click and run by the server, never a model;
Delete only takes the email off Marketing OS. Only tried with a stand-in mail
server. Ad results is `public/ads-view.js`. Charts follow the
Component Library's Living Charts (`charts.js`: a light travels along the
line, hover snaps to the nearest day; bars always rest at their true
values; reduced motion stops all of it). `layout.css` holds the page
widths, breakpoints (640/768/1024/1280) and the menu, which slides over the
page below 1024 px.

**AI auto-reply** (19 Dec 2026, a tester's point, the owner's choice after the
Shopee and Lazada chat helpers; `auto-reply.js`, `auto-reply-run.js`). Off until
the owner switches it on per app (Settings → AI auto-reply: WhatsApp,
Instagram, Messenger, Gmail). Each new message is read once by Claude, which
returns JSON only (language, what they asked, what they want, a reply from the
numbered Library and Shop facts, which facts it used, sure or not); it never
gets a send tool. The server then decides by fixed rules (`decide`): it sends
only when every fact used exists, every number in the reply is in those facts
or the message, nothing is left as [NEED: ...] and the brand check passes,
ending with "Want to talk to our team instead? Reply PERSON." (BM and Chinese
too). Otherwise it waits for a person and sends a holding note (once in 12
hours, with the reply standard's hours). A customer who types PERSON, ORANG or
真人, or asks for a human, gets "a person will reply" and the AI stays quiet in
that chat until someone presses **Give back to AI**. A message in another
language gets one tip a day to write in English, BM or Chinese. Short forms,
Cantonese and Manglish are read. Each sent reply shows **Sent by AI** and
**Was this right?**; Wrong saves the right answer to the Library. The pause
switch stops it, and only messages from the last 24 hours are answered.
Instagram and Messenger direct messages and Page comments come in through
Meta's webhook (`connectors/meta-dm`, `GET/POST /webhooks/meta`, signed with
META_APP_SECRET) and are answered through the Page (`meta-dm` executor, 24-hour
window). Messages → Test chat was taken off on 22 Dec 2026 (the owner's
choice: no use to an owner); older test messages (source `test`) still stay
out of the Inbox, Customers and Insights. The same steps were tried on 29
messages in every language with real Claude.
**Comments** on the business's own Facebook and Instagram posts are read with
the numbers every 3 hours (`readComments` in `connectors/meta-post/publisher.js`) and
sorted by the same AI read into question, buying, complaint, praise or noise:
useful ones (question, buying, complaint) go to the Inbox and Customers and
feed customer topics, where they are answered. Comments are never answered by AI.
**Customers are linked records** (`docs/DATA_MODEL.md`, an ER diagram): each
customer links to their messages, comments, what they want (product, problem,
budget or price worry, open question and when, newest first, each with the
message it came from) and purchases matched from the sales sheets by phone or
email. The data stays in JSON files.
**Ask AI** (`ask-ai.js`, `public/ask-ai-view.js`) is a button at the bottom
right of every page that opens a chat: the owner asks what to do or why (e.g.
"why does Instagram get more views than Facebook?"). The server gives Claude
only the numbers it counted (posts by app over 90 days, each post, messages,
topics, sales, followers, what past posts showed) and the brand profile; a
number in the answer that is not in them becomes "–". Each answer says whether
it fits the business and offers at most two buttons, only to open a listed
page or start a post. Since 21 Dec 2026 (the owner's choice) an answer is one
bold line, at most 3 points and the numbers it used ("From your numbers"),
with a fit pill and one main button; while it works a spinner shows the real
steps and Stop (stops waiting); the questions to start with follow the page,
and + adds a screenshot or file. Since 23 Dec 2026 an answer to "I like…" or
"remember…" may also offer **Keep in my brand profile** (one line, kept only on
a press). Nothing posts, sends or spends from it. Rules guard, AI
suggests: Overview's **Do this first** stays a fixed-rule card, with **Ask AI
what else** beside it.
**Fits your business?** (`fit-check.js`, `public/fit-check-view.js`) is a
button on each Idea, each competitor point in What's new and each saved
competitor ad: Claude says yes, partly or no and which Shop product it is
about; fixed rules drop a product not in the Shop, turn yes into partly when
none is named, take out numbers not in the item, and mark anything that
promises a result or a cure **Careful**. Trend finds already carry their own
fit lines, and each customer message carries one from the auto-reply read.

Posting to Facebook and Instagram is done by Marketing OS itself
(`connectors/meta-post`), for the owner, never by skills: Post on a
post lets the owner pick the exact text, photo and time (or Now), the Check step asks Meta what the Page token may do, and one confirm
approves it. The server posts due posts every minute (never while paused;
a post more than 6 hours late is marked failed) through the Graph API:
Facebook photo, video or carousel, and Instagram from Meta's own copy of the file
for a photo. An Instagram video goes by its own upload (22 Dec 2026, after
Instagram refused a correct 9:16 H.264 Ad film fetched from the Page video's
address as "format not supported"): the Reel container asks for
`upload_type=resumable` and the file's bytes go to rupload.facebook.com
(`instagramVideo` in `graph.js`). Every file sent to the Page keeps its real name and
ending (`nameOf` in `graph.js`): a Facebook video sent as just "video" was
refused as "a format that isn't supported" (22 Dec 2026); that was also the
cause of the first Instagram video failure. Check also reads the video against
Instagram's Reels rules (`video-fit.js`, ffmpeg): a codec, colour format,
frame rate, width or sound it doesn't take is made again to fit (the tick
says so); too short, too long, a refused shape or over 300 MB is a reason it
can't go out. A photo or carousel slide outside Instagram's 4:5 to 1.91:1
(a 9:16 Story picture, an Ad film frame) gets an Instagram-only copy at the
nearest allowed shape, the whole picture on a blurred edge
(`fitPhotoForInstagram`, `payload.ig`); Facebook gets the original. A TikTok
inbox upload is checked against TikTok's rules (3 s to 10 min, 23-60 fps, at
least 360 px; `TIKTOK`) before approval, and a copy made to fit is the one
sent (`fitted` in `app-posts.js`). Only tried with stand-in answers.
No internet when a post is due (22 Dec 2026, after a post due while the
computer slept failed on "fetch failed" the moment it woke): if Meta was never
reached (no address, refused, no network), nothing went out, so it stays
scheduled and is tried again each minute, up to 10 times within the 6 late
hours (`netTries`, `retryAt`). If the line dropped during a step that posts,
it may be out: it is marked failed and the person is told to look at the Page
first, never tried again by itself. Check with no internet says so, not that
the token is broken.
Each business posts only with its own Page: `.env` META_PAGE_ID,
META_PAGE_ACCESS_TOKEN and META_IG_USER_ID belong to `settings.json`
`meta.postBusiness` ("" = AP Hair); others use the same names ending
in _<BUSINESS>, and "Facebook and Instagram posting" must be switched on
for the business. Email posts go from the business's Gmail to the
customers who agreed to updates, one email each, with a STOP line
(`send_email_post`). WhatsApp broadcasts and other apps are still posted
by the owner. No skill gets any posting tool.

A post that is already out on Facebook or Instagram can be **advertised**
(`connectors/meta-ads`, `public/boost-view.js`): Advertise on its card, or
**Advertise a post** on Insights → Ad results, which lists the posts on the
business's own Page and Instagram. The owner sets how much, how many days
and who sees it, checks it once and approves (`actions.js`); the server
makes everything switched off, reads the budget and end date back from
Meta and only then switches it on. It is a total budget with an end date
kept at Meta. Settings → **Ads** holds the limits (first RM100 an ad,
RM200 a month, never empty) and **Test** or **Real**. Test is the start: a
pretend Meta on this computer, no money, and zero spent and reached. Real
needs the business's own ad account and its own key
(`META_ADS_MANAGE_TOKEN`). Marketing OS may stop an ad by itself (past its
budget, the pause switch, a stop half-way) but never starts one, starts it
again or raises a budget. No skill or model gets any of this. Not yet run
with a real ad account.
Every app's ads share **one pot** (13 Dec 2026, `ad-budget.js`; owner's
answers on the multi-app ads design): Settings → Ads holds the month's
money, and for each app a cap and a most-for-one-ad (an app with no cap is
off; caps may add up past the pot, none above it; TikTok's most-for-one-ad
starts at its smallest ad for 3 days, from today's USD rate, `fx-rate.js`).
Only the owner approves an ad (19 Dec 2026; before, workers could within
the limits): a worker presses **Ask the owner** and it waits in Needs you;
over a cap or the most-for-one-ad the approval is logged "over a limit"
(`ownerOnlyWhy` in `server.js`); over the pot nobody approves until the
owner raises it.
Each ad holds its whole budget from Approve until its real spend is final.
TikTok (Spark Ads, `connectors/tiktok-ads`) and YouTube (Google Ads Demand
Gen, `connectors/google-ads`) are run by the server like Meta (`app-ads.js`),
each with its own pretend app for Test; stopping is final there. Shopee,
Lazada and Xiaohongshu are guided: Approve holds the money and opens the
app, a person types what they put in and then what it really spent. The
Advertise window has an app picker; the post card shows Advertise on those
apps too. A post's video can go to the TikTok inbox as a draft after one
Approve (`app-posts.js`, Connected apps **TikTok posting**); the person posts
it there and pastes its link (a post's `link`). **YouTube posts itself** (23
Dec 2026, the owner's choice; **YouTube uploads**, `openYouTubePost` in
`public/post-send.js`): Ready to post with the title, Public, Unlisted or
Private, and Post now or Schedule it (a time is kept by YouTube itself,
private until then, `publishAt`); the link comes back onto the post, and the
same post's video is never uploaded twice. An app Google has not audited
stays private, and the post says so with a Studio link. None of TikTok or
Google Ads has been run for real: only against pretend apps and stand-in
answers.

Long runs (drafts, rewrites, the week plan, photos, reading a website or
files, notes, replies) belong to the dashboard, not to the page that
started them (`public/runs.js`, `runs.js`). The owner can open another
page, close the panel or refresh: a small list at the bottom right shows
what is still working (with the real step it is on) and what is ready, with
**Open**. The server keeps
each answer for 2 hours in memory. Every working run has a **Stop** (×) beside
its steps and in that list (22 Dec 2026, the owner's choice; `POST
/runs/:id/cancel`, `watcher`/`stopped` in `runs.js`): the Claude program behind
it is ended, a run still waiting in line never starts, and photos, shots and
clips stop before the next paid step; anything already made stays. The Ad film
has **Back** on each step but Done (`stepBack`, `stepForward` in `ad-film.js`):
nothing drawn is deleted, and **Back to …** goes forward again for free while
nothing changed.

The online copy (`online.js`, `docs/ONLINE.md`) is a link others can try,
put online by the owner in their own way (15 Dec 2026, the owner's choice:
the Vercel + Supabase set-up was removed, and pushing to GitHub puts nothing
online). It runs only with `ONLINE=1` on the host: an access code
(`ACCESS_CODE`) or none (`OPEN=1`), `DAILY_RUNS` for a cap, `PUBLIC_URL`
for its address, no sign-in. Drafts can go through Claude's API with the
owner's key (`claude-api-run.js`, `CLAUDE_VIA_API=1`: attached photos and
PDFs sent along, only the API's web search for competitor and trend finds).
Posting, sending, connected apps, ads, videos and the cut-out say "This
needs Marketing OS installed on your own computer". It starts without the
owner's customers, posts or photos. The owner's computer is not affected.
**Posting online** (22 Dec 2026, the owner's choice: an always-on copy, so
scheduled posts, Instagram's above all, go out with the computer off; plan
in `docs/ONLINE.md`, "Posting from the online copy"): it needs both the
host's `POSTING=1` (refused with `OPEN=1`) and a team that signs in; a team
alone no longer switches it on. With `POSTING=1`, sign-up opens behind the
access code and the first person becomes the owner (`signupOff` in
`routes/team.js`); never upload `actions/team.json`. Meta's keys go in the
host's variables only, and only one copy may hold a Page's keys. The owner
downloads the volume as a `.tar.gz` (`GET /backups/download`, Settings →
Backup); there is no daily backup online. Posting from it first ran on
Railway on 23 Dec 2026, to the test accounts. The copy itself has run on Railway since 18 Dec 2026 (`Dockerfile`,
AP Hair's made-up records on the volume);
`npm run try` (`scripts/try-online.js`) is a short try on the owner's
computer, through a cloudflared link.

Data files are saved with `writeSafe` (`safe-write.js`), never a plain
`writeFileSync`. The files are the record. Each business also has an
`index.db` (in `memory/` for AP Hair, in its folder for others; node:sqlite
through `local-index.js`, 20 Dec 2026) holding copies made from them: each
memory entry's meaning numbers (`meaning.js`: the local model
Xenova/paraphrase-multilingual-MiniLM-L12-v2, downloaded once to
`~/.marketing-os/models`, merged with the word ranking by Reciprocal Rank
Fusion; words only if it is not ready in 15 s) and its customers and messages
for the Customers word search (`records-index.js`, FTS5 trigram, `GET
/customers/search`, rebuilt when `customers.json` or `inbox.json` changes).
Never commit it; delete it and it is made again. Supabase and PostgreSQL were
weighed and not used (the free plan pauses, and the data would leave the
computer).
Routes live in `routes/<area>.js` (20 Dec 2026): each is an express.Router
made by a function that gets `DEPS`, mounted in `server.js` where its routes
used to be, so their order is the same. `DEPS` (near the top of `server.js`)
hands over shared state as getters, read when a request arrives; a route file
that needs another shared name gets it added there. `server.js` keeps
start-up, the middleware and sign-in checks, the shared helpers and the
clocks. Tests that look for a rule in the server's code read `server.js` and
`routes/` together (`scripts/server-source.js`). `backup.js` copies everything but `.env` once a day to a
folder outside OneDrive and keeps 14 days (Settings → Daily backup; `npm run
restore-backup`). `npm test` runs every test; GitHub runs it on each push.
`npm run check:flow` (needs Playwright, `PLAYWRIGHT=<folder>`) clicks through
New post, Posts, a post's steps, Settings and Messages on the look-only copy
and fails on any script error. `scripts/i18n-test.js` fails when a menu label
or a listed new screen word has no Malay or Chinese.
`PREVIEW=1 PORT=3100 node server.js` starts a look-only copy beside the
real one (screenshots, checks): no clocks, nothing posted, sent or run by
the assistant, and every request that would change something refused.

## Git workflow

After completing any meaningful unit of work — a new skill, a config
change, a server update, a dashboard change — commit it to Git with a
clean, descriptive commit message. Never leave work uncommitted at the
end of a session. Do not push to GitHub until the owner says to ("push
github"); one yes covers that push only. Format:
"[type]: [what was done]"
Examples:
"feat: add whatsapp-blast-writer skill"
"fix: inject MEMORY.md tail into server prompt"
"docs: update CLAUDE.md with Git workflow"

## Next person: start here

For whoever works on this next, person or Claude. Written 11 Dec 2026;
update it when something here is done. Keep this section below "Git
workflow": the server leaves out everything from there on when it builds
a draft's prompt.

**Start it**
1. Follow "Local setup" in `README.md`. Claude Code must be installed and
   signed in, because drafts run through its `claude` command.
2. Run `npm test`. All suites should pass.
3. Run `npm start` and open http://127.0.0.1:3000. Restart after changing
   `server.js` or `.env`.
4. Read `USER_GUIDE.md` to learn the screens, and
   `docs/APP_SETUP.md` to connect an app.

**Not on GitHub, ask the owner for it**
- `.env` (keys), `clients/`, `actions/`, and the customer, shop, inbox and
  photo files in `memory/`. They hold keys and personal data: never commit
  them.

**Still to do**
- AI auto-reply (19 Dec 2026): tried only with stand-ins for WhatsApp, Gmail
  and Meta, plus 29 test messages with real Claude (nothing sent). Before switching it
  on for a real app, set up Meta's webhook (`docs/APP_SETUP.md`, Instagram and
  Messenger messages) and send one message from a phone with the owner there.
- AP Hair's own Page: `.env` on the owner's computer still holds a test
  Page. Put in AP Hair's Page ID, Page token and Instagram ID, then make
  one real post with the owner there. On 22 Dec 2026 the owner posted to
  Facebook and Instagram (photo and Reels) and sent an email post through
  Gmail for real on the test Page and Gmail, all working, then deleted the
  test posts; nothing has gone out on AP Hair's own Page yet.
- Advertise: built, but only tried with the pretend Meta (Test). The ad
  account is blocked. When there is one that works, follow "Advertise" in
  `docs/APP_SETUP.md` and run one small ad. Meta's own guide could not be
  opened while building, so check the field names in
  `connectors/meta-ads/boosts.js` first.
- TikTok, YouTube and Google Ads (ads and uploads): built 13 Dec 2026, only
  tried against pretend apps. Apply for TikTok's and Google's reviews when
  the owner decides (owner's choice: build in Test, apply later). Google
  retired Ads API developer tokens on 9 Sep 2026 (access now belongs to the
  Google Cloud project); `connectors/google-ads/api.js` still sends
  GOOGLE_ADS_DEVELOPER_TOKEN, so change that before a real Google ad. Shopee and
  Lazada report files: typed in for now; bring them in once a real report
  from each app has been seen.
- Competitors: the Chrome button has only been tried on a lookalike page, not
  on the real Facebook Ad Library; if Facebook changes its page, fix
  `chrome-addon/content.js`. Their Instagram posts were read for real on
  16 Dec with the Page token in `.env`.
- Online copy: the owner puts it online in their own way (`docs/ONLINE.md`).
- Brand check (`brand-check.js`, fixed rules, no model): since 17 Dec it also
  covers phone numbers, discounts, medical claims, counts, quotes, contents and
  opening hours. Since 22 Dec it also holds what the Deeper check
  (final-publish-approval) looked for, and that link was taken off the post:
  "it's not X, it's Y", emoji as bullets, asking for likes or tags, and each
  app's length and hashtag limits. It cannot see a made-up benefit in ordinary words. After a page
  change run `scripts/eval-pages.js` with `THEME=light` and `THEME=dark`.
- Videos: the free Moving photos video was tested for real, and on 20 Dec
  one Ad film was made for real with Kling 4.0 (7 clips). The AI opening and
  All AI kinds of the short video have still not been run for real.

**Be careful**
- Ask the owner each time before a real post, a real message, a real ad or
  a push to GitHub.
- No skill or model may get a tool that posts, sends or spends.
- Say what was really tested. Ads and posting have not run for real.
