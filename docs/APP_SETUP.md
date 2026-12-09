# Setting up connected apps

For whoever looks after the computer Marketing OS runs on. The **Connected
apps** page and the plug menu in the top bar only switch apps on or off; an
app has to be set up here once before its switch stays on.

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

## Canva

App id: `canva`

1. In a terminal in this project folder, run: claude mcp add --transport http canva https://mcp.canva.com/mcp
2. Run claude, type /mcp, choose canva, and sign in to Canva in the browser window that opens.
3. Restart the dashboard, then run the check at the top of this page. It also reports any new Canva tool this system has not classified yet.
4. Brand templates and brand kits need Canva Pro or above; the other tools work on all plans.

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
4. On a post that is ready, press Schedule…, pick the time (or Post now) and the photo, then approve. Marketing OS must be running at the post time; the pause switch in Settings stops all posting at once.

## Gmail

App id: `gmail`

1. Turn on 2-Step Verification for the Gmail account, then create an App Password (Google Account → Security → App passwords).
2. Add GMAIL_USER (the address) and GMAIL_APP_PASSWORD (the 16 letters) to .env and restart the dashboard.
3. Switch Gmail on for the business the address belongs to. Its Inbox then shows emails from the last 7 days (not newsletters or automatic mail). Nothing in Gmail is marked read, moved or deleted.
4. Replies go out only after you approve them in the Outbox.

## WhatsApp messages

App id: `whatsapp`

1. In your Meta app, add the WhatsApp product and its test number (WhatsApp → API setup). Copy the access token and the phone number ID.
2. Add WHATSAPP_TOKEN, WHATSAPP_PHONE_NUMBER_ID, WHATSAPP_APP_SECRET (App settings → Basic) and WHATSAPP_VERIFY_TOKEN (any phrase you make up) to .env, and restart the dashboard.
3. Meta must reach this computer: run a secure tunnel such as Cloudflare Tunnel (cloudflared tunnel --url http://localhost:3000) and, in WhatsApp → Configuration, set the callback URL to the tunnel address + /webhooks/whatsapp with your verify phrase. Subscribe to the messages field.
4. Switch WhatsApp messages on for the one business that owns the number. Replies go out only after you approve them in the Outbox.

## Email newsletters (Brevo)

App id: `email-brevo`

1. Coming next: needs a Brevo account and an MCP token. Brevo's own MCP server (mcp.brevo.com) has separate modules for campaigns, analytics and contacts; only the analytics and draft tools would be allowed, never send or schedule.

## WhatsApp Business

App id: `whatsapp-business`

1. Coming next: needs a WhatsApp Business Platform account (Meta Business, a phone number ID and an access token). Sending messages would be blocked; you send broadcasts yourself.
