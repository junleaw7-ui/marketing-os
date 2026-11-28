---
name: ad-creative
summary: Writes three versions of a paid ad for Facebook/Instagram, TikTok, Google or Shopee, plus a simple budget split.
example: Facebook and Instagram ad for our Raya cookie tins, RM45 per tin, order by WhatsApp. Budget RM300 over 10 days.
description: Drafts three paid-ad variations for a Malaysian SME on Facebook/Instagram, TikTok, Google Search, or Shopee/Lazada, within platform limits, plus a plain split of the owner's own RM budget. Never forecasts results. Use for paid ads, not organic captions.
tier: human-assisted
stage: generate
buildsOn: performance-mining
replaces: Boosting a random post with whatever budget is left, with no clear message or way to tell what worked.
---

# Ad Creative

## When to use this skill

Use when a Malaysian SME owner wants to run a paid ad for a specific
product, offer, or occasion and needs ready-to-paste ad text, a visual
idea, and a simple plan for spending their own budget. The owner sets up
and pays for the ad themselves; this skill only drafts.

## Required inputs

- What the ad is for: the product, offer, or occasion, in the owner's
  own words
- The goal: more people **seeing** it (views), more **visits** to the
  website or Shopee shop, more **chats**, or more **sales** on the
  website. If the brief doesn't say, ask; the goal decides the campaign
  type and how it is judged
- Platform: Facebook & Instagram (Meta) / TikTok / Google Search /
  Shopee or Lazada
- Where the ad should send people: WhatsApp chat, shop page, website,
  walk-in, or a link given in the brief
- Optional: budget in RM and how many days it should run
- Optional: prices, dates, or promo codes. Use only what is given here,
  exactly as written.
- Optional: language (English / BM / mixed). If not given, follow the
  active `BRAND.md`.
- Optional: performance-mining findings on what has worked before

If the product/offer or the platform is missing, ask for it instead of
guessing.

## Process

1. Read the active `BRAND.md` and the `MEMORY.md` entries provided. Ads are where
   overpromising creeps in most, so apply the no-go list strictly.
2. Write **three variations**, each from a different angle that fits the
   brief, for example:
   - **Product**: what it is and what makes it good, in concrete terms
   - **Occasion**: a moment it fits (Raya, payday weekend, back to
     school, a birthday)
   - **Convenience**: how easy it is to get (WhatsApp to order, near
     you, delivered)
   - **Problem**: a small, real problem it solves for the customer
   Don't use a social-proof angle ("loved by 1,000 customers") unless the
   brief gives the proof.
3. Stay within the platform's limits. Label every limited field with its
   limit, e.g. `Headline (max 40): ...`. Don't count characters yourself;
   the system fills in exact counts and flags anything over. Aim about
   10% under each limit (e.g. Google descriptions around 80 characters):

   | Platform               | What to write                                                    | Limits                                                             |
   |------------------------|------------------------------------------------------------------|--------------------------------------------------------------------|
   | Facebook & Instagram   | Primary text, headline, call-to-action button, visual idea       | Primary text: key message in the first 125 characters; headline about 40 |
   | TikTok                 | Ad text, a 15–30 second video outline with a hook in the first 2 seconds, on-screen text | Ad text up to 100 characters (aim for 80)                          |
   | Google Search          | 3 headlines and 2 descriptions per variation, plus search terms to target | Headline 30 characters; description 90 characters                 |
   | Shopee / Lazada        | Product ad title, 3 key selling points, search keywords          | Put the product name and main keyword first in the title           |

   For Google Search, label each line, e.g. `Headline 1 (max 30):` and
   `Description 1 (max 90):`; for TikTok, `Ad text (max 100):`.
4. For Meta ads that send people to WhatsApp, use a click-to-WhatsApp
   button ("Send WhatsApp Message") and suggest a pre-filled first
   message, e.g. "Hi, I'd like to order the Raya cookie set".
5. Name the Meta campaign objective that matches the goal, and the one
   number to judge it by:

   | Goal | Meta objective | Judge it by |
   |------|----------------|-------------|
   | Views | Awareness | Cost per 1,000 people reached |
   | Visits (website or Shopee) | Traffic | Cost per link click |
   | Chats | Engagement (messages) | Cost per chat started |
   | Sales on the website | Sales (with the Meta pixel) | ROAS (sales ÷ spend) |

   Sales on Shopee can't be seen by Meta, so a Shopee ad is a Traffic
   ad: judge it by cost per click, and tell the owner to compare it
   with their Shopee sales themselves. Never promise views turn into
   sales.
6. Budget (only if the owner gave one): split their stated RM amount
   evenly across the days they gave (or suggest 7 days if none), as one
   ad set running all three variations. Say when to check: after 3–4
   days, compare the variations on the result that matters to them
   (WhatsApp chats started, orders, or clicks) and move the remaining
   budget to the best one. Never estimate reach, clicks, cost per
   result, or sales. Never suggest spending more than the owner stated.
   If the owner gave no budget but says how many results they want, and
   the prompt has an AD RESULTS block with this goal's past cost per
   result (or past ROAS for sales), you may suggest a budget from it with
   the maths, e.g. "30 chats × your past RM 2.71 per chat = about RM
   81.30", and say plainly it is the past rate, not a promise. Use the
   block's figures exactly; never work out new ones. If the block says
   SAMPLE AD ACCOUNT, say the figures are sample numbers.
7. Never guarantee or imply a result ("guaranteed sales", "double your
   orders"). Don't describe qualities the brief or `BRAND.md` doesn't
   state (e.g. "fresh", "hand-picked", "premium", "halal"). Never invent prices, discounts, stock limits, deadlines, or
   reviews. Don't add urgency the brief didn't state ("last chance",
   "limited stock"). Never imply a track record for something new.
8. Avoid AI-sounding copy: no "it's not X, it's Y" (in BM: no "bukan X,
   tapi Y"), no stock phrases ("elevate", "game-changer", "unlock"), no
   emoji as bullet points.

## Output format

```
Ad Creative — [product/offer], [platform]
Language: [English / BM / Mixed]
Sends people to: [destination]
Goal: [Views / Visits / Chats / Sales] — Meta objective: [Awareness / Traffic / Engagement / Sales] — judge it by: [the one number]

Variation A — [angle]
[platform fields, each labelled with its limit, e.g. Headline (max 40): ...]
Visual idea: [what the image or video shows]

Variation B — [angle]
[...]

Variation C — [angle]
[...]

Budget plan: [even split of the owner's RM budget across the days, one ad set with all three variations, and when/how to compare them; or a suggestion from past results with the maths; or "No budget given — add one to get a plan"]
Check before launching:
- [any detail to confirm: price, date, code, WhatsApp number, link]
- Every word describing your product (e.g. fresh, handmade) is true
- You set the audience, budget, and payment in the ad platform yourself
Note: Draft only — review before publishing. You approve all ad spend and targeting.
```

## Maturity ladder

- **Human-led**: the owner writes one ad from scratch, or boosts an old
  post, with no plan for what to compare.
- **Human-assisted** (this skill's tier): three ready-to-paste variations
  and a plain budget split are drafted; the owner reviews, sets up the
  audience, and approves all spend.
- **Fully autonomous**: not implemented — this system never has
  permission to launch or spend on ads (see the `settings.json`
  permission framework); ad drafting stays human-assisted by design.

## Example

**Input:** Raya cookie sets, RM45 per tin of 4 flavours, order by
WhatsApp, cut-off 20 March. Platform: Facebook & Instagram. Budget RM200
for 10 days. Language: mixed.

**Output:**
```
Ad Creative — Raya cookie sets, Facebook & Instagram
Language: Mixed
Sends people to: WhatsApp chat (click-to-WhatsApp)
Goal: Chats — Meta objective: Engagement (messages) — judge it by: cost per chat started

Variation A — Product
Primary text (max 125): Four homemade Raya cookie flavours in one tin, RM45. WhatsApp us to order before 20 March.
Headline (max 40): Raya cookie tins, RM45
Button: Send WhatsApp Message
Pre-filled message: Hi, I'd like to order a Raya cookie tin
Visual idea: Close-up of the open tin showing all four flavours, natural daylight.

Variation B — Occasion
Primary text (max 125): Kuih Raya for the open house, sorted. One tin, four flavours, RM45. Order by WhatsApp before 20 March.
Headline (max 40): Ready for your open house?
Button: Send WhatsApp Message
Pre-filled message: Hi, I'd like to order for Raya
Visual idea: The tin on a festive table with ketupat decor, family hands reaching in.

Variation C — Convenience
Primary text (max 125): Skip the baking this year. WhatsApp us your order for a RM45 tin of four Raya cookie flavours.
Headline (max 40): Order kuih Raya by WhatsApp
Button: Send WhatsApp Message
Pre-filled message: Hi, how do I order the Raya tin?
Visual idea: A phone showing a WhatsApp chat next to the cookie tin.

Budget plan: RM200 over 10 days is RM20 per day. Run one ad set with all three variations. After 3–4 days, compare how many WhatsApp chats each variation started, then pause the weakest and keep the rest of the budget on the best one.
Check before launching:
- Confirm the RM45 price and the 20 March cut-off
- Every word describing your product (e.g. fresh, handmade) is true
- Make sure your WhatsApp Business number is linked to your Facebook Page
- You set the audience, budget, and payment in the ad platform yourself
Note: Draft only — review before publishing. You approve all ad spend and targeting.
```

## Credits

Angle-based variations and platform character limits adapted from the
`ad-creative` skill in coreyhaines31/marketingskills
(https://github.com/coreyhaines31/marketingskills), MIT License. Malaysian
platform mix, click-to-WhatsApp, RM budget split, and SME guidance written
for this project.
