# Marketing OS: feature checklist

What the system does, where it lives, and how far each part has really been
tried. Update a line when its state changes; say only what was really run.

- **Tests**: covered by `npm test` (`scripts/*-test.js`).
- **Looked at**: opened in a browser on the look-only copy
  (`PREVIEW=1 PORT=3100 node server.js`), where nothing can be changed.
- **Real**: used for real, with real accounts.
- **Not run for real**: built and tested, but never against the real service.

Last updated 13 Dec 2026 (owner and workers; goal, funnel and customer stages).

**Tried on a test copy**: a separate copy of the project on port 3101, with
no `.env` keys and its own backup folder, where changes are allowed and
nothing can be posted or sent.

## Set up and brand

| Feature | Where | State |
|---|---|---|
| Add my business (form, drop files, read the website) | `business-read.js`, `library-import.js` | Tests |
| Brand profile (`BRAND.md`) | Business → Brand profile | Tests |
| Brand profile versions (each save goes live, earlier ones kept) | `brand-versions.js` | Tests |
| Business library (facts, products, contacts, answers) | `library.js` | Tests |
| Prices checked date on Shop, All still right, and a Needs you reminder after 90 days | `public/shop.js`, `needs.js` | Tests; tried on a test copy |

## Posts

| Feature | Where | State |
|---|---|---|
| New post → Write my draft | `public/newpost.js` | Tests, real drafts (Study A, C) |
| Save for later, and a Needs you reminder after two days | `public/newpost.js`, `needs.js` | Tests; button looked at |
| Each app on New post says Goes out by itself or You post it | `public/newpost.js` | Looked at on a test copy |
| Post card: Words, Picture, Post, Results | `public/app.js` | Looked at |
| Who did each step and when, on the card | `postTrail` in `server.js` | Looked at with made-up data |
| Plan my week (festive dates, What your posts show) | `festive.js`, `learn.js` | Tests |
| Calendar (Month, Week, Agenda) | `calendar.js` | Tests, looked at |
| Photos & videos (AI scene, real product pasted back) | `media.js`, `cutout.js` | Tests |
| Keep it exact: the real product placed first, the AI draws around it, pasted back on the same spot (Let the AI pose it as second choice) | `cutout.js` `placeOnCanvas`, `media.js` | Tests; one real Gemini photo on a copy of IDEX's photos, 13 Dec 2026 |
| Short video (Moving photos) | `public/video-plan.js` | Real (Study E7 v2) |
| Short video (paid AI opening) | `media.js` | Not run for real (no Higgsfield credit) |
| Pick a topic for a video | `video-ideas.js` | Tests |

## Going out

| Feature | Where | State |
|---|---|---|
| Approve before anything goes out, pause switch, 72-hour expiry | `actions.js` | Tests |
| Facebook and Instagram posting | `connectors/meta-post` | Tested with the owner's test Page; not yet AP Hair's own Page |
| Email posts to customers who agreed | `email-posts.js` | Tests |
| WhatsApp broadcast (guided, by the owner) | `public/post-send.js` | Tests |
| Advertise a post | `connectors/meta-ads` | Test mode only; not run for real |
| One monthly pot for every app's ads, caps per app, owner-only over a limit | `ad-budget.js` | Tests |
| TikTok Spark Ads and YouTube (Google Ads) ads | `app-ads.js`, `connectors/tiktok-ads`, `connectors/google-ads` | Test mode only (pretend apps); never run against TikTok or Google |
| Shopee, Lazada, Xiaohongshu ads (money put in by hand, typed back) | `app-ads.js` | Tests |
| Video to the TikTok inbox (draft) or YouTube (private) | `app-posts.js` | Tests with stand-in answers; never run against TikTok or YouTube |

## Messages and customers

| Feature | Where | State |
|---|---|---|
| Inbox with drafted replies | `public/inbox-view.js` | Tests |
| Customers, groups, STOP list | `customers.js` | Tests |
| Customers made from the Inbox (New, found on the app; reply moves to Talking; Lost suggested after 30 days; Merge for the same name), one table and a side sheet | `customers.js`, `funnel.js` `foundFromChannel` | Tests; looked at on a test copy with 4 made-up messages, 1280 px wide |
| Rows to fix after an import (customers, shop, sales) | `import-issues.js`, `public/issues-view.js` | Tests; looked at with made-up rows |
| How far a customer got (New, Talking, Bought, Bought again, Lost) and where they found you, on Inbox messages and Customers; a message's stage goes on its customer's line too | `funnel.js`, `public/lead-view.js` | Tests; tried on a test copy |
| Follow up customers left at Talking for 3 days (Needs you) | `needs.js` | Tests |

## Insights

| Feature | Where | State |
|---|---|---|
| Overview, Posts, Customer topics, Competitors, Trends, Sales, Ads | `dashboards.js` | Tests, looked at |
| What to do next (fixed rules), with What happened and Why it matters | `nextsteps.js` | Tests; looked at on a test copy |
| Main goal (Settings, the owner's; asked at set up): What to do next judges by it | `funnel.js`, `nextsteps.js` | Tests; tried on a test copy |
| From seen to sold (funnel) and Where customers found you, on Overview | `funnel.js`, `dashboards.js` | Tests; looked at on a test copy, 1280 and 390 px wide |
| Download a table as CSV; each table remembers its sort | `public/app.js` | Looked at (download read back in the browser) |
| Results from Meta every hour | `collectNumbers` in `server.js` | Built; not yet with AP Hair's own Page |
| Type a post's numbers in one line (quick results) | `public/quick-results.js` | Tests; looked at |
| Competitors and Trends from the web | `scout.js` | Tests |

## Owner and workers

| Feature | Where | State |
|---|---|---|
| Sign-in, sign-up with the owner letting people in, two roles (Owner, Worker) | `team.js` | Tests; a worker signed in and was refused an owner-only change on the look-only copy; sign-up, waiting, Let in and Say no tried in a throwaway copy (13 Dec) |
| Sign-in page: one card, show password, Caps Lock, GitHub and Google, fingerprint or face | `team-pages.js`, `team-login.js`, `public/signin.js` | Tests with stand-ins for Google, GitHub and the passkey checks; on the look-only copy in Edge with a virtual fingerprint device: password, offer, set up, then fingerprint sign-in. Not tried with real Google or GitHub keys or a real phone |
| The bell (the owner hears what went out or did not; a worker, what they prepared) | `notices.js`, `public/notices-view.js` | Tests, looked at |
| Counts on the menu (messages, posts to finish, waiting for an OK) | `GET /counts` | Looked at |
| Live updates (counts, bell and Needs you catch up by themselves) | `live.js` | Tests; the page's connection looked at. A change reaching another open page was not tried, because the look-only copy refuses changes |
| Activity: what went out, who prepared and approved it | `activity.js`, `public/activity-view.js` | Tests, looked at |
| Activity: period, CSV and Print report (with sign-off lines) | `public/activity-view.js` | Looked at |

## Everywhere

| Feature | Where | State |
|---|---|---|
| One menu, search (Ctrl K), breadcrumbs | `public/shell.js` | Looked at |
| Tab bar along the bottom on phones | `public/shell.js`, `public/layout.css` | Looked at, 390 px wide |
| Add to home screen (app manifest and icons) | `public/manifest.webmanifest` | Manifest served; installing on a real phone not tried |
| English, Bahasa Melayu, 中文 | `public/i18n.js` | Looked at |
| Daily backup outside OneDrive | `backup.js` | Tests |
| Online copy for friends | `online.js`, `docs/ONLINE.md` | Tests; never run on a real host |

## Removed

- Skill map and Pipeline chart pages (12 Dec 2026): All tools and Settings
  → Usage cover them.
- Canva (11 Dec 2026): retired.
- View as, Team chat alerts and the Insights Team tab (13 Dec 2026): built
  for an in-house department; Marketing OS is now for a small business
  owner, alone or with a few workers.
