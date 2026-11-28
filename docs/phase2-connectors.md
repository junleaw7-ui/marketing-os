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

## 2. Meta Ads: read results with `ads_read` only

Status: **built, waiting for test.**

- **Server:** the same Meta gateway, tool `ads_results` (spend,
  impressions, reach, clicks, actions per campaign for a date range).
  Meta's own ads MCP servers can create and change campaigns; this one
  can't.
- **Scopes:** `ads_read` only, on a separate user token
  (`META_ADS_ACCESS_TOKEN`) so the Page token never needs ad access.
- **Allowed:** `ads_results`. **Approval-gated:** none. **Blocked:**
  creating, editing, activating or pausing ads, and changing budgets (no
  code path).
- **Skills:** Performance Mining (results by campaign, shown with the
  maths); Ad Creative (which past ad's angle earned more clicks, as a
  suggestion only; it never forecasts results).
- **Test (when set up):** Performance Mining for the last 30 days; the
  draft cites `ads_results` and the log shows the call.
- **Owner setup:** the ad account ID from Ads Manager (`act=` digits) as
  `META_AD_ACCOUNT_ID`; the long-lived user token (with `ads_read`) as
  `META_ADS_ACCESS_TOKEN`. It lasts about 60 days; renew it the same way.

## 3. pendpost (replaces Postiz): drafts, and scheduling only after approval

Status: **built and tested in mock mode, 27 Nov 2026.** Live posting waits
for Meta publish permissions. Postiz needs Docker or a server; pendpost runs on plain Node,
which this PC already has.

Mock test so far: Publishing (Sunrise Cafe), asked to schedule a Telegram
post, called plan_list → campaign_create → plan_create_post →
platform_validate → propose_schedule_post, and said it was waiting for
approval. The preview showed platform, Malaysia time, photo status,
pendpost's readiness and the exact caption. In pendpost itself, the
agent's own approve_post call was refused ("cannot approve it (no
self-approval)"), and an owner approval was published by the mock
scheduler at its time. A second proposal had its caption changed after
proposing; the owner's approval of it was refused ("The post changed after
it was sent for approval") and it stayed a draft. The other was approved
by the owner and is approved in pendpost. A post for a platform not
connected in pendpost (LinkedIn) is now refused before it reaches the
owner. Bug found and fixed: publish_preview returns every post in a
campaign, so the gateway now picks the post by id.

Limitation: pendpost's local MCP endpoint (127.0.0.1:8090/mcp) has no
password, so any program on this computer could call approve_post as
"owner". Skills can't: approve_post is not among the 8 tools they get,
and they have no shell or network tools. Keep this computer's accounts
to people you trust.

- **Server:** `pendpost` from npm, MIT, zero dependencies, Node 22+, binds
  127.0.0.1 only. Pin: the newest release at least two weeks old at
  install time: 2.13.1 (12 Nov 2026), installed with `--ignore-scripts`;
  one package, no dependencies, integrity recorded in
  `connectors/pendpost/package-lock.json`. Run with its cloud address pointed at a dead local address so
  it never contacts pendpost's servers; its install ping is already off by
  default.
- **Why:** closest open-source match to this plan (draft → approved →
  scheduled, a human approval queue, activity log, kill switch,
  Instagram/Facebook publishing, a mock driver for testing).
- **Allowed for skills (read and draft):** `plan_list`, `plan_get`,
  `publish_preview`, `platform_validate`, `brand_lint`, `campaign_create`,
  `plan_create_post`, `plan_update_post`. In pendpost a new post is always
  a draft. (`account_status` is blocked: it shows the end of the Meta
  token.)
- **Approval-gated:** scheduling a post. The skill calls our
  `propose_schedule_post` (campaign, post id, time). The preview shows the
  final caption per platform from `publish_preview`, the platforms and
  the time. On approval, our executor calls pendpost's own approve
  endpoint as the owner; pendpost then publishes at that time.
- **Blocked (about 140 tools):** `approve_post`, `reject_post`,
  `publish_due_run`, `scheduler_set`, `reschedule`, `unschedule`,
  `mark_posted`, `edit_published`, replies, comment moderation, profile
  changes, `config_set`, `token_refresh`, Radar, engagement and cloud
  tools. The validator lists every tool pendpost offers and fails if any is
  unclassified.
- **Skills:** Publishing (creates the post from the final draft, then
  proposes the schedule); Cross-Platform Adaptation (one draft per platform
  in one campaign, then one proposal).
- **Platform permissions (in pendpost's own setup):** Facebook
  `pages_manage_posts`; Instagram `instagram_content_publish` and a public
  image URL. Until Meta grants these, only drafts are possible.
- **Test:** pendpost in mock mode: create a draft, propose, approve on the
  Outbox page, check the mock driver "published" it and both logs agree.
- **Owner setup:** none to build and test in mock mode. For real posts:
  the Meta publish permissions above.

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
