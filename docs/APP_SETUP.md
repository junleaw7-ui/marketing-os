# Setting up connected apps

For whoever looks after the computer Marketing OS runs on. The **Connected apps** list
in the menu only switches apps on or off; an app has to be set up here once before its switch stays on.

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
4. In Settings → Ads, set the most for one ad and for a month, then choose **Real**.
5. Make one small ad first and look at it in Ads Manager: the amount, the end date and the Stop button.

Meta does not allow a post made by an app that is still in development mode to be used as an ad. Use a post put up from the phone, or switch the app to live first.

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

WhatsApp's own rules: a reply from here works within 24 hours of the customer's last message. After that Send opens WhatsApp with the reply ready instead. Sending to a broadcast list needs message templates that Meta approves and a fee for each message, so broadcasts stay a guided send (Posts → Who gets it).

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
3. Online, set `PUBLIC_URL` (for example `https://your-link.vercel.app`) so
   the redirect address matches.
4. Restart Marketing OS. Open it at `http://localhost:3000` (not
   127.0.0.1) for these and for fingerprint sign-in.

## Email newsletters (Brevo)

App id: `email-brevo`

1. Coming next: needs a Brevo account and an MCP token. Brevo's own MCP server (mcp.brevo.com) has separate modules for campaigns, analytics and contacts; only the analytics and draft tools would be allowed, never send or schedule.

## WhatsApp Business

App id: `whatsapp-business`

1. Coming next: needs a WhatsApp Business Platform account (Meta Business, a phone number ID and an access token). Sending messages would be blocked; you send broadcasts yourself.
