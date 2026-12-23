# Setting up connected apps

For whoever looks after the computer Marketing OS runs on. The **Connected apps** list
is in Settings → Apps and team. An app has to be set up once before its switch stays on.

Since 19 Dec 2026 the keys need no editing of `.env` by hand: the owner presses
**Connect** on the app's row, pastes each key named below and presses **Save and
check**. Marketing OS writes them into `.env` (keeping everything else in it) and
uses them at once. Gemini's key is under **AI keys** on the same tab. The steps
below say where each key comes from; anything that is not a key (a webhook, an
app review, a file such as the Google key file) is still done by hand.

To check an app after setting it up, restart Marketing OS and run this in a
terminal, with the app id shown under each heading (it only reads):

```bash
curl -X POST http://localhost:3000/connectors/APP_ID/test
```

## Business records

App id: `sample-data`

1. Nothing to set up. Switch it on for a business so its tools can read these tables.

## Google Sheets

App id: `google-sheets`

1. In Google Cloud Console, create a project and enable the Google Sheets API and Google Drive API.
2. Create a service account, add a JSON key, and save the file somewhere outside this project.
3. Create a Google Drive folder for your marketing sheets and share it with the service account's email (Editor).
4. Calendar tabs that should receive drafts need a "status" column in their first row.
5. In .env, set GOOGLE_SERVICE_ACCOUNT_PATH to the key file's full path and GOOGLE_DRIVE_FOLDER_ID to the folder's ID (the last part of its URL).
6. Install uv once (pip install uv) and make sure uvx is on your PATH, then restart the dashboard.

## Meta (Facebook and Instagram)

App id: `meta`

1. Go to developers.facebook.com, create an app (type: Business), and open Tools > Graph API Explorer.
2. Select your app, then 'Get User Access Token' with these permissions: pages_show_list, pages_read_engagement, read_insights, instagram_basic, instagram_manage_insights, instagram_manage_comments, and (for ad results) ads_read.
3. Exchange it for a long-lived user token (Access Token Debugger > Extend Access Token), then call me/accounts with that token to get your Page's ID and its Page access token, which then doesn't expire.
4. In .env, set META_PAGE_ID and META_PAGE_ACCESS_TOKEN. For ad results, also set META_AD_ACCOUNT_ID (the number after act_) and META_ADS_ACCESS_TOKEN (the long-lived user token).
5. Restart the dashboard, then run the check at the top of this page.

## Web search

App id: `web-search`

1. Nothing to set up: it uses Claude's built-in web search. Switch it on for each business that wants it.

## Web page reader

App id: `web-page`

1. Nothing to set up beyond uv (already installed for Google Sheets). Switch it on for each business that wants it.
2. It only reads public pages: local and private network addresses are refused, and sites that ask robots not to fetch are respected.

## Facebook and Instagram posting

App id: `meta-post`

1. In Meta for Developers (Graph API Explorer), pick your app and your Page, and make a Page access token with pages_manage_posts, pages_read_engagement, read_insights, instagram_basic, instagram_content_publish and instagram_manage_insights.
2. Add META_PAGE_ID, META_PAGE_ACCESS_TOKEN and (for Instagram) META_IG_USER_ID to .env and restart Marketing OS. These belong to the business in settings.json meta.postBusiness ("" = AP Hair).
3. Another business uses its own Page: the same names ending in _<BUSINESS>, e.g. META_PAGE_ID_IDEX_PROFESSIONAL. A business without its own Page cannot post.
4. On a post whose words are ready, pick **Now** or **At a time**, press **Post**, read the check, then click **Post now** or **Schedule it**. Marketing OS must be running at the post time; the pause switch in Settings stops all posting at once.

## Advertise

Pays Meta to show a post that is already out to more people. It starts in **Test**: the same steps, no money, nothing reaches Meta. For Test only the Facebook and Instagram posting set-up above is needed.

For real ads:

1. In Meta Business Suite, use an ad account that pays in ringgit (MYR), has a payment method and can advertise your Page. Also set a spending limit on the ad account there: it holds even if something here goes wrong.
2. Make a key for that ad account with ads_management and pages_read_engagement (Meta may also ask for pages_manage_ads). It is a separate key on purpose: META_ADS_ACCESS_TOKEN only reads.
3. Add META_AD_ACCOUNT_ID and META_ADS_MANAGE_TOKEN to .env and restart Marketing OS. They belong to the business in settings.json ads.liveBusiness ("" = AP Hair); another business uses the same names ending in _<BUSINESS>.
4. In Settings → Ads, set the ad money for the month, Facebook and Instagram's cap and the most for one ad, then choose **Real** on its row.
5. Make one small ad first and look at it in Ads Manager: the amount, the end date and the Stop button.

Meta does not allow a post made by an app that is still in development mode to be used as an ad. Use a post put up from the phone, or switch the app to live first.

## Ad money for every app (Settings → Ads)

One pot of ad money a month for the whole business (`ad-budget.js`), with a cap and a most-for-one-ad for each app. Only the owner changes them.

- An app with no cap is off. Caps may add up to more than the month's money; no cap can be more than it.
- An ad that fits the limits: anyone on the team approves it, and the owner hears about it in the bell.
- Over an app's cap or its most-for-one-ad: a worker presses **Ask the owner**; it waits in the owner's Needs you, and the owner's Approve is logged as over a limit.
- Over the month's money: nobody can approve it. The owner raises the month's money first.
- Every ad holds its whole budget from its Approve. When it is over, what it really spent takes its place.
- Also set a spending limit inside each app (Meta, TikTok, Google): it holds even if something here goes wrong.

## TikTok

Two separate things, each with its own keys.

**Ads (Spark Ads: pays TikTok to show a post the business already made).** Starts in **Test**, a pretend TikTok on this computer.

1. Make a TikTok for Business ad account that pays in ringgit (MYR), and a Marketing API app in TikTok API for Business. Ask for the ad management permissions and wait for TikTok to approve the app.
2. Put TIKTOK_ADVERTISER_ID and TIKTOK_ADS_ACCESS_TOKEN in .env (another business: the same names ending in _<BUSINESS>), restart, set TikTok's cap in Settings → Ads and choose **Real**.
3. To advertise a post: in TikTok, open the post → ⋯ → Ad settings → switch on and **Generate code**. Paste the post's full link and that code in Advertise.
4. TikTok's smallest ad is more than USD 20 a day. Marketing OS works it out in ringgit from today's rate (read once a day from open.er-api.com; nothing about the business is sent) and refuses less before anyone approves.
5. Before the first Real ad, check the field names in `connectors/tiktok-ads/api.js` against TikTok's guide: they have only been tried against the pretend TikTok. Make one small ad and look at it in TikTok Ads Manager.

**Posting (the video to your TikTok inbox, as a draft).**

1. In TikTok for Developers, make an app with Login Kit and the Content Posting API, with the video.upload scope.
2. Sign in once with the business's TikTok account and put TIKTOK_CLIENT_KEY, TIKTOK_CLIENT_SECRET and TIKTOK_POST_REFRESH_TOKEN in .env. TikTok gives a new refresh key each time; Marketing OS keeps the newest in actions/app-tokens.json.
3. Switch on **TikTok posting** in Connected apps. On a TikTok post with a checked video, Post → **Approve and send** puts it in the TikTok inbox. Finish it in TikTok and paste the post's link.
4. Until TikTok audits the app, nothing is posted publicly from here.

## YouTube and Google Ads

**Posting (the video on YouTube, by Marketing OS).**

1. In Google Cloud, switch on the YouTube Data API v3 and make an OAuth client (GOOGLE_OAUTH_CLIENT_ID, GOOGLE_OAUTH_CLIENT_SECRET).
2. Sign in once with the business's channel, scopes youtube.upload and youtube.readonly, and put the refresh key in YOUTUBE_REFRESH_TOKEN. The same key reads a pasted video's views every 3 hours; with youtube.upload alone Google refuses that read ("insufficient authentication scopes").
3. Switch on **YouTube uploads** in Connected apps. On a YouTube post with a video, **Post** opens Ready to post: the title, who can see it (Public, Unlisted or Private) and one press, **Post now** or **Schedule it**. At a time, the video is uploaded at once as private and YouTube itself makes it public then (publishAt), so the computer may be off. The video's link is saved on the post, so its views are read by themselves.
4. Google keeps uploads from an API project it has not audited private (YouTube API Services audit). Until then the post says so and links to YouTube Studio, where the owner makes it public.

**Ads (a YouTube video shown as a Demand Gen ad, with a total budget and an end date).** Starts in **Test**.

1. A Google Ads account in ringgit, the account's 10-digit id (GOOGLE_ADS_CUSTOMER_ID) and a refresh key with the adwords scope (GOOGLE_ADS_REFRESH_TOKEN). A manager account also needs GOOGLE_ADS_LOGIN_CUSTOMER_ID.
2. Restart, set YouTube's cap in Settings → Ads and choose **Real**.
3. Advertise asks for the video's link, where people go when they tap, a headline, one line, and your logo (read from your website). At least 3 days.
4. A real account needs **Explorer** access: Google Cloud → Google Ads API → Access levels → Apply for access. Google no longer uses developer tokens.
5. The API version (GOOGLE_ADS_API_VERSION, default v26) and the field names in `connectors/google-ads/api.js` were checked against Google's published schema on 23 Dec 2026. No Real ad has been made yet, so start with a small one.

## Shopee, Lazada, Xiaohongshu ads

These apps keep their ad tools for approved partners, so the money is put in by hand. Set a cap for the app in Settings → Ads. Advertise → **Approve** holds the amount in the month's money and opens the app's ad page; type how much you put in, then **It ended** with what it really spent. Nothing needs to be connected.

## Gmail

App id: `gmail`

1. Turn on 2-Step Verification for the Gmail account, then create an App Password (Google Account → Security → App passwords).
2. Add GMAIL_USER (the address) and GMAIL_APP_PASSWORD (the 16 letters) to .env and restart the dashboard.
3. Switch Gmail on for the business the address belongs to. Its Inbox then shows emails from the last 7 days (not newsletters or automatic mail). Nothing in Gmail is marked read, moved or deleted.
4. Replies go out only after you click **Send** and **Yes, send now**.

## WhatsApp messages

App id: `whatsapp`

With this on, WhatsApp messages from customers arrive in the Inbox and **Send** replies to them straight from here. Without it, Send copies the reply and opens WhatsApp for you.

You need a phone number that is **not** used in the WhatsApp or WhatsApp Business app. Meta gives each app a free test number, which is enough to try it (it can message up to 5 numbers you add).

1. At developers.facebook.com open your Meta app (or **Create app**, type Business) and add the **WhatsApp** product. Pick or create your Meta Business account when asked.
2. In **WhatsApp → API setup**, copy the **Phone number ID** of the test number, and add your own phone under **To** so you can test. For your real number, click **Add phone number** there and confirm it with the code Meta sends.
3. Make a token that does not end: business.facebook.com → **Settings → System users → Add**, give it your app and your WhatsApp account, then **Generate token** with `whatsapp_business_messaging` and `whatsapp_business_management`. (The token shown in API setup ends after about a day.)
4. Copy the **App secret** from **App settings → Basic** in your Meta app.
5. Add these four lines to .env, then restart Marketing OS:
   - `WHATSAPP_TOKEN=` the token from step 3
   - `WHATSAPP_PHONE_NUMBER_ID=` the ID from step 2
   - `WHATSAPP_APP_SECRET=` the secret from step 4
   - `WHATSAPP_VERIFY_TOKEN=` any phrase you make up
6. Let Meta reach this computer: run `cloudflared tunnel --url http://localhost:3000` and keep it open. In **WhatsApp → Configuration**, set the callback URL to the address it prints plus `/webhooks/whatsapp`, with your phrase from step 5, then subscribe to **messages**. The free address changes each time the tunnel restarts, so set it again then.
7. In **Connected apps**, switch **WhatsApp messages** on for the one business that owns the number.
8. Test: message the number from your phone. It shows in the Inbox. Write a reply, press **Send**, then **Yes, send now**.

WhatsApp's own rules: a reply from here works within 24 hours of the customer's last message. After that Send opens WhatsApp with the reply ready instead. Sending to a broadcast list needs message templates that Meta approves and a fee for each message, so broadcasts stay a guided send (Posts → Who will receive it).

## Instagram and Messenger messages

App id: `meta-dm`

With this on, Instagram and Messenger direct messages, and comments on the Page's and Instagram's posts, arrive in Messages. **Send** replies to a direct message through the Page, and AI auto-reply can answer them when the owner switches it on. Comments are only read and sorted: a person answers them on the post.

It uses the same Page and token as **Facebook and Instagram posting** (`META_PAGE_ID`, `META_PAGE_ACCESS_TOKEN`, `META_IG_USER_ID`; set that up first).

1. In your Meta app add the **Messenger** and **Instagram** products (developers.facebook.com → your app → **Add product**).
2. Give the Page token these permissions as well: `pages_messaging`, `pages_read_engagement`, `pages_manage_metadata`, `instagram_basic`, `instagram_manage_messages`, `instagram_manage_comments`. Make the token again in Graph API Explorer or under System users with them ticked, and put it in `.env`.
3. Copy the **App secret** from **App settings → Basic**.
4. Add two lines to .env, then restart Marketing OS:
   - `META_APP_SECRET=` the secret from step 3
   - `META_VERIFY_TOKEN=` any phrase you make up
5. Let Meta reach this computer: run `cloudflared tunnel --url http://localhost:3000` and keep it open. In the app's **Webhooks** settings, for **Page** set the callback URL to the printed address plus `/webhooks/meta`, with your phrase from step 4, and subscribe to **messages** and **feed**. For **Instagram** use the same address and subscribe to **messages** and **comments**. Then subscribe the Page to the app (Messenger → Settings → **Add or remove Pages**).
6. In **Connected apps**, switch **Instagram and Messenger messages** on for the business that owns the Page.
7. Test: from another account, send the Page a message and comment on a post. Both show in Messages; the comment is sorted (question, buying, complaint, praise or noise).
8. AI auto-reply: Settings → **AI auto-reply** (owner only). Switch on one app at a time.

Meta's own rules: a reply through the Page works within 24 hours of the customer's last message, and is at most 1,000 characters. The free tunnel address changes each time it restarts, so set it again in Webhooks then.

Not yet run with a real Page: only with stand-in messages.

## Save from Chrome (competitors' ads)

Puts a **Save to Marketing OS** button on each ad in Facebook Ad Library. It
works in Chrome and Edge on the computer where Marketing OS runs, while it is
running. You press Save on one ad at a time; it never collects ads by itself.
Facebook's terms don't allow tools to copy its pages, so use it at your own
choice.

1. In Marketing OS: Settings → **Save from Chrome** → **Get my code**.
2. In Chrome, open `chrome://extensions` and switch on **Developer mode**.
3. **Load unpacked** → pick the `chrome-addon` folder (Settings shows where).
4. Press the Marketing OS icon at the top right of Chrome, type the code,
   **Connect**.
5. Open Facebook Ad Library and press **Save to Marketing OS** under an ad. It
   shows on Insights → Competitors.

If a video does not come through, only its cover is saved. **Disconnect Chrome** in Settings ends the code. After
Marketing OS is updated, press the round arrow on the add-on in
`chrome://extensions`.

## Sign in with Google or GitHub

Not an app in the list: these are extra ways for people already on the team
to sign in. They never add anyone; invite people in Settings → Team first.

1. Google: in Google Cloud Console → APIs & Services → Credentials, make an
   **OAuth client ID** of type *Web application*. Add the redirect address
   `http://localhost:3000/team/oauth/google/back` (or your online address with
   the same ending). Put the ID and secret in `.env` as
   `GOOGLE_SIGNIN_CLIENT_ID` and `GOOGLE_SIGNIN_CLIENT_SECRET`.
2. GitHub: Settings → Developer settings → **OAuth Apps** → New OAuth App.
   Callback URL `http://localhost:3000/team/oauth/github/back`. Put the
   Client ID and a new client secret in `.env` as `GITHUB_SIGNIN_CLIENT_ID`
   and `GITHUB_SIGNIN_CLIENT_SECRET`.
3. Online, set `PUBLIC_URL` (for example `https://your-link.example.com`) so
   the redirect address matches.
4. Restart Marketing OS. Open it at `http://localhost:3000` (not
   127.0.0.1) for these and for fingerprint sign-in.
