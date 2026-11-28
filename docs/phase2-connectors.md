# Phase 2: connected apps that act, with the owner's approval

Phase 1 skills plan and write. Phase 2 lets them read real data, save real
drafts, and (only after the owner says yes) publish or send.

## Rules

1. Read first, draft second, act last. Every connector starts read-only.
2. Anything that sends, publishes, posts, spends money, or deletes needs
   the owner's approval: the skill prepares it, the Outbox page shows a
   preview, and nothing happens without the owner's "yes". No auto-approve.
3. Least privilege: only the scopes a skill needs. Tokens live in `.env`
   only, never in code, logs, prompts, previews, or action files.
4. Official MCP servers first; otherwise a pinned, reviewed version or a
   thin gateway written here. No unofficial scrapers.
5. Every action is logged (`logs/actions.log`): time, skill, connector,
   action, input summary, result, who approved.
6. One connector at a time; each passes its test before the next is
   called done. Connectors waiting on the owner's account setup are built
   ahead and marked "waiting for test".

## Step 0: the approval system (done, tested 27 Nov 2026)

Design reference: pendpost (github.com/pendpost/pendpost, MIT): drafts
wait for a human decision in a dashboard queue, with an activity log, a
pause switch and a brand check. One difference: in pendpost `approve_post`
is itself an MCP tool (guarded by an actor rule); here approving is never
a tool the model can call.

| Part | How |
|---|---|
| Prepare | A skill whose access includes `propose` may call an app's `propose_...` tool. It only saves `actions/<id>.json`: the exact preview the owner will see, and the payload the executor will use. |
| Review | Dashboard → **Outbox** (was Approvals): preview, a brand check (placeholders, hard-to-prove claims, pressure wording, missing opt-out, links, a weekday that doesn't match its date, words BRAND.md says to avoid), Approve → "Yes, send it now", or Reject. Warnings need a tick to confirm. |
| Act | `POST /actions/:id/decide`, accepted only from the dashboard page (same origin, a dashboard header, `confirm: true`). The server runs the app's executor (`connectors/<app>/execute.js`), which checks the payload again and reads tokens from `.env`. The payload hash must match what was proposed. |
| Limits | Expires after 72 hours. **Pause all sending** blocks every approval for every business. |
| Log | `proposed`, `approved`/`rejected`, `done`/`failed`, `expired`, `paused`/`resumed`, each with business, skill, connector, action, summary, result and `by`. Shown on the Outbox page. |

Test: Newsletter & Broadcast (Sunrise Cafe) proposed a WhatsApp message
through Sample data. Requests without the dashboard header, without
`confirm`, or from another origin were refused; approving while paused
returned 423; the brand check flagged "Saturday 1 Dec" (a Tuesday);
after ticking the warning, approval wrote the message to the local demo
outbox. Log: proposed → paused → resumed → approved → done.

---

## 1. Instagram (through the Meta app): read insights and comments

Status: **built, waiting for test** (owner setup below).

- **Server:** `connectors/meta-gateway/server.js`, written here (v1). Meta
  has no official MCP server for reading a Page and its Instagram account;
  general community servers include publish and ad tools. This gateway
  only sends `GET` requests to `graph.facebook.com`, to fixed paths with
  validated IDs, never returns the token, and strips commenter names, IDs
  and @mentions.
- **Scopes (Page token from `me/accounts`):**

  | Scope | Why |
  |---|---|
  | `pages_show_list` | find the Page and get its token |
  | `pages_read_engagement` | Page posts, and the Instagram account linked to the Page |
  | `read_insights` | Page insights |
  | `instagram_basic` | Instagram profile and media list |
  | `instagram_manage_insights` | Instagram post and Reel insights |
  | `instagram_manage_comments` | read comments on Instagram posts. Meta has no read-only comment scope; the gateway never writes. Skip it if you prefer: everything else still works and comments report "not allowed". |
  | `business_management` | only if the Page belongs to a Business portfolio (needed to list it) |

- **Allowed (read):** `page_overview`, `page_posts`, `page_insights`,
  `list_comments`, `ig_profile`, `ig_media`, `ig_media_insights`.
  **Approval-gated:** none yet. Publishing to Instagram stays off until
  Meta grants `instagram_content_publish`, and will then go through
  connector 3. **Blocked:** everything else (the gateway has no write code).
- **Skills and tool use:**

  | Skill | Reads | Uses it for |
  |---|---|---|
  | Performance Mining | `ig_media`, `ig_media_insights` | the numbers in its calculations, each cited |
  | Hook Writing | `ig_media` (likes, comments) | ranking hook families by what worked |
  | Caption Writing | `ig_media` (recent captions) | not repeating a recent angle |
  | Audience Analysis | `list_comments`, `ig_profile` | customer questions and words, follower count |
  | Script Writing, Final Publish Approval, Brand Voice | `ig_media` | Reel style; repeated offers; how the owner writes |

- **Test (when set up):** Apps → Meta → Test connection (lists the
  Instagram account), then one Performance Mining run on real posts.
  Log: `logs/connectors.log` line with `Meta (Facebook and Instagram):
  ig_media; ig_media_insights`.
- **Owner setup:** switch Instagram to a Business or Creator account; link
  it to the Facebook Page; generate a new token with the Instagram
  account ticked; extend it; get the Page token from `me/accounts`;
  replace `META_PAGE_ACCESS_TOKEN` in `.env`.

## 2. Meta Ads: read results with `ads_read` only, analysed by date range

Status: **built 28 Nov 2026; tested with a sample ad account and a fake
Graph API server; waiting for a real ad account to test.**

- **Read:** `connectors/meta-gateway/ads-fetch.js`, shared by the gateway's
  `ads_results` tool (skills) and the dashboard's Results page. GET only,
  to `act_<id>/insights` only, fields `objective, spend, impressions, reach,
  frequency, clicks, ctr, cpm, actions, action_values, purchase_roas`,
  campaign, ad or account level, a `date_preset` (this/last month or
  quarter, last 7 or 30 days) or an exact `time_range` (since/until), optional
  daily rows. It cannot create, edit, pause or re-budget anything.
- **Maths in code, not the model:** `ads.js` maps Meta's objective to a goal
  (views, visits, chats, leads, sales), works out results, cost per result,
  sales value and ROAS for any date range and a compare range, totals
  (spend, sales including entered Shopee sales, leads from lead and chat
  campaigns, cost per lead, CTR), checks each campaign against the
  business's other campaigns with the same goal, and suggests a budget
  from its own past cost per result (for skills). Skills
  that plan or write ads (Ad Creative, Performance Mining, Content
  Strategy) get an AD RESULTS block with these figures, to use as given.
- **Owner's answers (28 Nov):** the owners sell on a website (Meta pixel
  tracks purchases, so ROAS per campaign) or on Shopee (Meta can't see
  those sales: the owner enters weekly Shopee sales, counted only in the
  month's "ROAS including sales you entered"). Advice only: no budget is
  ever changed by the system.
- **Which account:** the real ad account belongs to `settings.json`
  `ads.liveBusiness` ("" = Pixel & Co.), with Meta switched on for it.
  Other businesses see the sample ad account
  (`connectors/sample-data/ads-sample.json`, clearly marked) when Sample
  data is on for them.
- **Results page changed 29 Nov** at the owner's request: analysis first.
  Date range picker and compare; Total Ads Spend, Total Sales, Total
  Leads, Total Cost, Cost per Lead, CTR; campaign IDs; recommendations
  split into working well and needs attention. The monthly budget,
  targets, budget planner, "by goal" cards and daily chart were taken off
  the page (targets are still read by skills if saved).
- **Rules (Results page):** no result after RM 50: "No results"; fewer
  than 5 results: "Too early to judge"; ROAS below 1: "Losing money";
  cost per result at most 85% of the other same-goal campaigns' (judged
  ones only; else the compare range): "Working well"; 125% or more:
  "Costing more than the rest"; frequency over 3.5: "Tiring"; CTR under
  60% of the account's after 1,000 impressions: "Few clicks". Working
  well with frequency under 3: may raise by up to 20% at a time.
- **Sample ad account over any range:** `ads.js` spreads each sample
  month over its days with a fixed uneven weight (a whole month is exact)
  and reuses last month, a little smaller, for older months.
- **Tests:** `npm run test:ads` (13 checks: goals, exact maths, no ROAS
  on views/visits, target verdicts, the 20% cap, pacing, budget
  suggestion, date ranges, compare ranges, sample spreading and merging,
  totals with leads/CPL/CTR, the campaign checks, and the Meta request:
  GET only, the right fields, time_range, no token in errors).
- **Owner setup:** the ad account ID from Ads Manager as
  `META_AD_ACCOUNT_ID`; a long-lived user token with `ads_read` only as
  `META_ADS_ACCESS_TOKEN` (about 60 days; renew the same way). Meta also
  offers developer sandbox ad accounts for testing calls without spend.

## 3. pendpost (replaces Postiz): the owner schedules, pendpost posts

Status: **reworked 28 Nov 2026, tested in mock mode.** Live posting waits
for Meta publish permissions.

**How it works now.** No skill touches pendpost. On a Ready draft the
owner clicks **Schedule…**, picks the exact text (prefilled from the
draft's Caption and Hashtags), Facebook and/or Instagram, the time, and a
photo or video, and clicks **Check**. The dashboard server
(`connectors/pendpost/schedule.js`) uploads the file, creates the post in
pendpost as a draft, runs pendpost's readiness check (`publish_preview`)
and our brand check, and saves a pending action with the exact preview.
**Schedule it** is the owner's one confirm: it goes through the same
`/actions/:id/decide` route as any approval (pause switch, brand-check
acknowledgement, payload hash, `logs/actions.log`), and the executor
approves the post in pendpost as "owner". The action is then
**Scheduled**. When the Outbox, Drafts or Home loads, the server reads each
scheduled post's state from pendpost and moves it to **Published**,
**Failed** (with pendpost's reason) or **Cancelled**. Scheduled posts can be
cancelled or moved to a new time from the Outbox (`unschedule`,
`reschedule`, owner only, logged).

Why it changed (review of 28 Nov):
- The executor didn't recheck the time: a proposal approved after its time
  went to pendpost anyway. It now refuses times in the past or under 2
  minutes away.
- An approved pendpost action showed as "Sent" though nothing had posted,
  and a later failure never came back. It is now Scheduled, then synced.
- One pendpost workspace served every business. Each business is now its
  own pendpost client (Pixel & Co. = "default", others by folder name),
  and in LIVE mode only `settings.json` `pendpost.liveBusiness` ("" =
  Pixel & Co.) can schedule; the demo businesses can schedule in mock mode
  only, so a demo post can never reach a real account.
- Scheduling took a whole skill run and the model re-typed the final
  caption. Publishing and Cross-Platform Adaptation no longer have pendpost
  steps; the approvals gateway (`propose_schedule_post`) was removed.
- The pause switch only blocked new approvals; posts already approved in
  pendpost would still go out. Pause now also stops pendpost's scheduler for
  every business (`scheduler_set`), and resume starts it again.

Mock test (28 Nov, Sunrise Cafe, throwaway pendpost workspace): input
checks refused a time under 5 minutes, TikTok, a missing photo, a .gif,
a business with pendpost switched off, and a request without the dashboard
header. Check created the post with the photo attached; Instagram was
blocked with "needs a public image URL" (as expected without a public media
host); Facebook only was ready. Schedule it while sending was paused was
refused (423). Reject deleted the post from pendpost. The executor refused
a past time. pendpost's states were mapped: posted → Published,
terminal publish-failed → Failed, retrying → still Scheduled, overdue under
15 minutes → still Scheduled, parked → Cancelled. Pause stopped and resume
restarted the scheduler for both clients. Approving and the publish itself
were not run end to end here because sending was paused on this computer.

- **Server:** `pendpost` from npm, MIT, zero dependencies, Node 22+, binds
  127.0.0.1 only (`PENDPOST_PORT`, default 8090). Pin: 2.13.1, installed
  with `--ignore-scripts`; integrity in
  `connectors/pendpost/package-lock.json`. Cloud address pointed at a dead
  local address, so it never contacts pendpost's servers.
- **Tools:** all 138 are blocked for models in `connectors.json` (the
  validator still checks the full list). The server uses `client_list`,
  `client_create`, `plan_list`, `campaign_create`, `asset_upload`,
  `plan_create_post`, `plan_get`, `publish_preview`, `approve_post`
  (after the owner's confirm only), `unschedule`, `reschedule`,
  `plan_delete_post` and `scheduler_set`.
- **Media:** uploaded with `asset_upload` into the business's client and
  referenced as `path: data/media/<file>` (a bare `file` is resolved from
  the client root and reads as missing). Photos .jpg/.png up to 4 MB
  (Facebook's limit), videos .mp4/.mov up to 50 MB, posted as a Reel.
- **Platform permissions (in pendpost's own setup):** Facebook
  `pages_manage_posts`, and Facebook enabled in pendpost's config (it is
  off by default). Instagram `instagram_content_publish`. Instagram photos
  also need a public media host set once in pendpost's Settings (Meta's API
  cannot take a photo from this computer); Instagram videos upload directly.
- **Limitation:** pendpost's own page and its local MCP endpoint have no
  password, so a person at this computer could approve there, skipping the
  brand check and our log. The setup steps say to approve only in the
  dashboard.

## 4. Brevo (free plan): read stats, save draft campaigns, send after approval

Status: **designed; needs a Brevo account to test.**

- **Server:** Brevo's official hosted MCP (`https://mcp.brevo.com`), used
  per module: campaign analytics (read) and email campaign management
  (create draft). Tool names are classified from the live server at the
  first connection test.
- **Scopes:** Brevo API keys can't be limited to read-only, so least
  privilege comes from the tool allow-list (only analytics reads and
  draft creation) plus the approval step for sending.
- **Allowed:** campaign and contact-list statistics; create a campaign as
  a draft. **Approval-gated:** sending or scheduling a campaign: the skill
  calls `propose_send_campaign`; the preview shows subject, sender,
  list name and size, and the full email text; the executor sends it
  through Brevo's API after approval. **Blocked:** sending, scheduling,
  deleting, contact import/export and template edits as model tools.
- **Skills:** Newsletter & Broadcast (email round-ups: draft campaign,
  then proposal); Performance Mining (open and click rates).
- **Test (when set up):** read last campaign's stats; create one draft;
  approve a send to a one-address test list.
- **Owner setup:** free Brevo account; verify the sender email; create a
  small test list with only your own address; create the MCP token.

## 5. WhatsApp Business: draft template messages, send after approval

Status: **designed; owner can set up a test number.**

- **Server:** a thin gateway written here over the WhatsApp Cloud API.
  Meta's own WhatsApp MCP covers setup and test messages; community
  servers mix send tools into the same server.
- **Scopes (System User token, this WhatsApp account only):**
  `whatsapp_business_management` (read and create templates),
  `whatsapp_business_messaging` (used only by the executor, after
  approval).
- **Allowed:** list approved templates; create a new template (it goes to
  Meta for review, not to customers). **Approval-gated:** sending a
  template to a list: `propose_send_template`. The preview shows the
  template text with values filled in, the recipient list name and count,
  and Meta's per-message charge (marketing messages cost money). Phone
  numbers are never shown to the model: the executor reads the opted-in
  list (a sheet in the shared Drive folder) only at send time.
  **Blocked:** free-form messages, deleting templates, changing the
  business profile.
- **Skills:** Newsletter & Broadcast (picks or drafts a template, then
  proposes the send).
- **Test:** Meta's free test number, sending to your own phone (added as a
  test recipient).
- **Owner setup:** add the WhatsApp use case to the Marketing OS app;
  note the test phone number ID and WhatsApp Business Account ID; add your
  own phone as a test recipient; create a System User with only the two
  WhatsApp scopes and only this account; put the IDs and token in `.env`.
  Business verification and display-name approval are needed later for a
  real number.

---

Skipped for now: Google Trends and competitor-ad scrapers (unofficial
endpoints; web search covers trend checks).
