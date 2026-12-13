# The online copy (Vercel + Supabase)

A link anyone can open to try Marketing OS while your computer is off: for
teachers, examiners and friends. It runs on Vercel alone, keeps what people
make in Supabase, and updates by itself each time GitHub is updated.

- **Vercel** runs Marketing OS (`api/index.js`). It writes drafts through
  Claude's API with your key, and makes photos with your Gemini key.
- **Supabase** keeps everything people make (`cloud-store.js`): text files
  in a table, photos in Storage.
- **No password and no daily limit** (your choice, 13 Dec 2026): anyone
  with the link can use it and spend your Claude and Gemini credit. Set a
  monthly spending limit on both accounts (step 4).
- No sign-in online. Everyone shares one copy and sees each other's work.
- It starts with AP Hair's brand profile only: none of your customers,
  posts or photos.

What it does not do (it says "This needs Marketing OS installed on your own
computer", 需要安装到自己电脑上才能使用): posting and sending, connected
apps, ads, videos, and keeping the real product in AI photos (the cut-out).
Photos over 3 MB are made smaller before they are sent.

## You need

- A Claude API key with credit: https://platform.claude.com → API keys
- A Gemini API key with billing on, for photos (the same one as in `.env`)
- A Vercel account and a Supabase account, both signed in with GitHub (the
  free plans are enough)

## 1. Supabase (where things are kept)

1. https://supabase.com → New project. Any name, a strong database
   password (keep it; Marketing OS does not need it), region Singapore.
2. When it is ready: SQL Editor → New query, paste this, Run:

   ```sql
   create table if not exists mos_files (
     path text primary key,
     body text,
     is_binary boolean not null default false,
     size bigint not null default 0,
     deleted boolean not null default false,
     updated_at timestamptz not null default now()
   );
   create index if not exists mos_files_updated on mos_files (updated_at);
   alter table mos_files enable row level security;
   ```

   "Success. No rows returned" is right. Row level security with no rules
   means only the server's secret key can read or change it.
3. Storage → New bucket: name `marketing-os`, **not** public.
4. Project Settings → API (or API Keys): copy the **Project URL** and the
   **secret** key (`sb_secret_...`; on older projects the `service_role`
   key). Never put the secret key in GitHub or in a page.

## 2. Vercel (the link)

1. https://vercel.com → Add New → Project → import
   `junleaw7-ui/marketing-os`. Leave Framework as "Other"; `vercel.json`
   sets the rest.
2. Before Deploy, open Environment Variables and add:

   | Name | Value |
   |---|---|
   | `ANTHROPIC_API_KEY` | your Claude API key |
   | `GEMINI_API_KEY` | your Gemini key |
   | `SUPABASE_URL` | the Project URL from step 1.4 |
   | `SUPABASE_SECRET_KEY` | the secret key from step 1.4 |

   Optional: `DAILY_RUNS` (a number) puts back a daily limit on drafts;
   `ACCESS_CODE` (10 characters or more) puts back a code to get in.
   Do not add the Meta, Gmail, TikTok, Google or Higgsfield keys.
3. Deploy. The address is on the project page (`https://....vercel.app`).

## 3. Try it

Open the link on a phone. Set up a business or open AP Hair, write one
draft, upload one phone photo and make one picture. Open the link on a
second device: the same draft and photo are there. In Supabase, Table
Editor → `mos_files` now has rows.

## 4. Before sharing

Set a monthly spending limit on the Claude account
(platform.claude.com → Settings → Limits) and on the Gemini account
(Google Cloud billing → Budgets). Without a password, these limits are
what protect your money.

## How it works (for whoever looks after it)

- `vercel.json` sends every address to one function, `api/index.js`
  (up to 300 seconds a request, which covers a draft or a week plan).
- On each start the function copies the app's data folders to `/tmp`,
  fills them from Supabase, and loads `server.js` with `MOS_SERVERLESS=1`
  (no listening, no clocks) and `CLAUDE_VIA_API=1`.
- `claude-api-run.js` sends the same prompt the `claude` program gets on
  your computer to Claude's API, with the attached photos and PDFs, and
  for competitor checks and trend finds the API's web search tool and
  nothing else. If the model declines, the API tries another model
  (refusal fallbacks).
- Before each request the function brings in what other instances
  changed; after it, it saves what changed (`cloud-store.js`). A run's
  answer is also kept as `actions/runs/<id>.json`, so a refreshed page
  finds it on any instance. If two people change the same file at the
  same moment, the later save wins.
- Without `SUPABASE_URL` it still runs, but forgets everything whenever
  Vercel starts a new instance.

The Railway set-up (`Dockerfile`, `railway.json`, `scripts/online-start.js`)
still works for a copy that runs the `claude` program on a server of its own,
but is no longer needed.

Not run on Vercel or Supabase yet: only on this computer, with a pretend
Supabase and a pretend Claude (`npm run test:cloud-store`,
`npm run test:claude-api-run`).
