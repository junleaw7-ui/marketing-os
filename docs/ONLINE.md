# The online copy (Vercel link)

Friends open a Vercel link, type an access code, and can write drafts and
make photos while the owner's computer is off.

- **Vercel** holds the link and passes every page on to the server.
- **Railway** runs the server all day and keeps what people make on a disk.
- Both update by themselves each time GitHub is updated.

The online copy starts empty: AP Hair's brand profile and to-do list only,
with no customers, posts, photos or run history. Everyone with the code
shares one copy and sees each other's work. Posting, sending, connected
apps and videos are switched off there (`online.js`).

## Short try from your own computer

No Railway, Vercel or GitHub push needed. Run `npm run try`: it prints a
link and an access code. Keep the window open and the computer awake;
Ctrl+C closes the link. The link and code are new each time. It runs a
separate copy without your customers, posts or photos, and uses this
computer's Claude sign-in (at most 30 runs a day) and your Gemini key.

## You need

- A Claude API key with credit: https://platform.claude.com
- A Gemini API key with billing on, for photos
- A Railway account on a paid plan, and a Vercel account, both signed in with GitHub

## 1. Railway (the server)

1. New project → Deploy from GitHub repo → `junleaw7-ui/marketing-os`.
2. Add a volume to the service with the mount path `/data`.
3. Variables:

   | Name | Value |
   |---|---|
   | `ANTHROPIC_API_KEY` | your Claude API key |
   | `GEMINI_API_KEY` | your Gemini key |
   | `ACCESS_CODE` | the code friends type, 10 characters or more |
   | `PUBLIC_URL` | the Vercel address, e.g. `https://marketing-os-try.vercel.app` |
   | `DAILY_RUNS` | optional: Claude runs a day for everyone together (60 if left out) |

   Do not add the Meta, Gmail or Higgsfield keys.
4. Settings → Networking → Generate Domain. Copy the address.

## 2. Vercel (the link)

1. Add New → Project → import `junleaw7-ui/marketing-os`.
2. Environment variable `BACKEND_URL` = the Railway address, with `https://`.
3. Deploy. If the address Vercel gives is not the one in `PUBLIC_URL`,
   correct `PUBLIC_URL` in Railway.

## 3. Before sharing

1. Set a monthly spending limit on the Claude and Gemini accounts.
2. Open the Vercel link on a phone, type the code, write one draft, upload
   one phone photo and make one picture.
3. Send friends the link and the code separately.

To lock everyone out, change `ACCESS_CODE` in Railway.

## For your marketing team (posting and sending on)

The same online copy becomes the team's own once someone turns on sign-in:

1. Open the Vercel link, type the access code, go to Settings → Team and
   turn on sign-in. You are the admin. From then on the access code is not
   asked: everyone signs in with their own email and password.
2. Invite each person with a link (Settings → Team) and pick what they may
   do: Admin, Manager, Writer or Viewer.
3. Posting to Facebook and Instagram, email posts and replies now work
   online. A writer prepares and clicks Send for approval; a manager
   approves on Activity. Ads, their budgets and their limits are the
   admin's only.
4. For posting, add the business's own keys to Railway (the same names as
   in `.env`, see `docs/APP_SETUP.md`): `META_PAGE_ID`,
   `META_PAGE_ACCESS_TOKEN`, `META_IG_USER_ID`, and for email
   `GMAIL_USER` and `GMAIL_APP_PASSWORD`. The Claude program never gets
   these keys. Facebook and Instagram numbers are then read every hour.
5. The server posts scheduled posts only while it runs: keep the Railway
   service always on.

Not run on a real host yet.
