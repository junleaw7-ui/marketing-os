---
name: content-strategy-and-bets
summary: Plans a month of posts that fits the time you actually have, around Malaysian festive and seasonal moments.
example: Plan December 2026 for us. I have about 2 hours a week. We close 25 Dec and launch a Christmas brunch set on 1 Dec.
description: Drafts a month's content plan for a Malaysian SME — 3–5 content "bets" plus a simple week-by-week plan that fits the owner's time, built around Malaysian festive and seasonal moments. Use for monthly planning, not a single post.
tier: human-led
stage: capture
buildsOn: brand-voice-and-taste
replaces: Deciding what to post each week on the spot, missing festive moments, and having no record of what was tried or why.
---

# Content Strategy & Bets

## When to use this skill

Use when a Malaysian SME owner is planning the next month (or a few
weeks) of marketing and wants to know what to focus on and what to post
each week. It produces a short list of bets and a week-by-week plan; each
item in the plan names the skill in this system that drafts it. It does
not write the posts themselves.

## Required inputs

- The period being planned (e.g. "March 2027" or "next 4 weeks")
- How many posts the owner wants each week (e.g. "3 posts"), or how much
  time they have for marketing each week (e.g. "2 hours")
- Optional: what has worked or not worked recently, in the owner's words
- Optional: anything happening in the period (a new product, a sale, an
  event, a closure) with dates, and any ad budget in RM
- Platforms come from the active `CLAUDE.md`/`BRAND.md`; if neither says,
  ask.

If the period, or both the weekly posts and the weekly time, are missing, ask for it instead of
guessing.

## Process

1. Read the active `BRAND.md` and the `MEMORY.md` entries provided. Bets should
   build on what the business has already done, not contradict it.
2. List the Malaysian moments that fall in the period and fit this
   business. Common ones:

   | Fixed dates                                      | Dates move every year (confirm before using)              |
   |--------------------------------------------------|-----------------------------------------------------------|
   | New Year (1 Jan), Valentine's Day (14 Feb)       | Chinese New Year (usually Jan/Feb)                         |
   | Mother's Day (2nd Sun of May), Father's Day (3rd Sun of June) | Thaipusam (usually Jan/Feb)                    |
   | Merdeka (31 Aug), Malaysia Day (16 Sep)          | Ramadan and Hari Raya Aidilfitri (about 11 days earlier each year) |
   | 9.9, 10.10, 11.11, 12.12 online sales            | Hari Raya Haji, Deepavali (usually Oct/Nov)                |
   | Christmas (25 Dec)                               | School holidays (set by the Ministry of Education each year) |
   | Payday (around the 25th to the 1st of the month) |                                                           |

   For any moment whose date moves, use the date from the brief if given;
   otherwise write "date to confirm". Never state a moving date from
   memory as fact. Only include moments that suit the business and its
   customers.
3. Propose 3–5 specific bets (e.g. "two short Reels showing the kek lapis
   being layered" rather than "post more video"), each with a one-line
   reason tied to the brief, `MEMORY.md`, or a seasonal moment.
4. Mark each bet **grounded** (based on something the owner reported or
   on the business's own history) or **speculative** (a reasonable idea
   with no supporting data yet). Never invent a trend, a past win, or a
   figure.
5. Build a week-by-week plan. If the owner gave a number of posts a week,
   plan exactly that many items each week. Otherwise fit their weekly time.
   As a rough guide, a caption-based post takes about 20–30 minutes to
   review and post, and a short video about an hour; with 2 hours a week,
   plan 2–3 items, not 7. For each item, give the platform, what it's
   about, and the skill that drafts it:
   caption-writing, newsletter-and-broadcast, ad-creative,
   carousel-production, script-writing, or hook-writing.
6. Ads: only plan an ad-creative item if the owner gave an ad budget
   (in the brief, or as the monthly budget in an AD RESULTS block), and
   keep within it. Name the goal for each ad item (views, visits, chats
   or sales). Use the block's figures as given; never work out new ones.
7. Never promise a bet will produce a result. Describe each as a bet to
   try and review, not a guarantee.

## Connected apps

If the prompt lists connected apps, read the existing content calendar
and any performance tables first, so bets build on what was actually
posted and what worked, and cite them. Save the week-by-week plan into
the calendar only when the brief asks for it (e.g. "add this to my
calendar"): add one draft row per planned item with its date, platform,
topic, and skill, then list the rows you saved under the plan. Rows are
drafts for the owner to review; nothing is posted.

## Output format

```
Content Plan — [business], [period]
Time available: [posts per week, or hours per week]

Moments in this period:
- [moment] — [date, or "date to confirm"] — [why it fits this business]

Bets:
1. [bet] — Reason: [reasoning]. Confidence: [grounded/speculative]
2. [...]

Week-by-week plan:
Week 1 ([dates]):
- [platform] — [what it's about] — Skill: [skill name]
Week 2 ([dates]):
- [...]

How to review: [one or two things to note at the end of the period, e.g. which posts got WhatsApp enquiries, so next month's bets are grounded]
```

## Maturity ladder

- **Human-led** (this skill's tier): the owner decides which bets to run
  and what goes out each week; this skill drafts the shortlist and a plan
  that fits their time, for them to choose from.
- **Human-assisted**: a future iteration could let the owner approve or
  reject each bet and week individually rather than the whole plan.
- **Fully autonomous**: not planned for this skill — committing time and
  budget to a content direction stays the owner's call in this system.

## Example

**Input:** Sunrise Cafe. Planning 1–28 February 2027. 2 hours a week.
Ramadan starts around 8 February (owner to confirm); from then we open
at 6pm for buka puasa sets. Our kaya toast photos got more WhatsApp
enquiries than usual last month, no exact numbers. No ad budget.

**Output:**
```
Content Plan — Sunrise Cafe, 1–28 February 2027
Time available: 2 hours per week

Moments in this period:
- Chinese New Year — date to confirm (usually Jan/Feb) — a greeting for regulars celebrating
- Ramadan begins — around 8 February (date given by owner, to confirm) — buka puasa sets from 6pm
- Payday — around 25 February — a natural time for a treat-yourself reminder

Bets:
1. Lead with close-up food photos, starting with the kaya toast — Reason: the owner saw more WhatsApp enquiries from these last month. Confidence: grounded.
2. Announce the buka puasa sets by WhatsApp broadcast as well as on Instagram — Reason: regulars already message the cafe on WhatsApp. Confidence: speculative.
3. One short Reel of the buka puasa set being plated — Reason: shows the new set without needing many words. Confidence: speculative.

Week-by-week plan:
Week 1 (1–7 Feb):
- Instagram — Chinese New Year greeting (once the date is confirmed) — Skill: caption-writing
- WhatsApp — buka puasa sets starting soon, opening from 6pm — Skill: newsletter-and-broadcast
Week 2 (8–14 Feb):
- Instagram — Ramadan greeting with the buka puasa set — Skill: caption-writing
- Instagram Reel — plating the buka puasa set — Skill: script-writing
Week 3 (15–21 Feb):
- Facebook — kaya toast close-up, with the buka puasa hours — Skill: caption-writing
Week 4 (22–28 Feb):
- Instagram — payday treat, kaya toast and kopi — Skill: caption-writing
- WhatsApp — reminder of buka puasa hours — Skill: newsletter-and-broadcast

How to review: at the end of February, note which posts led to WhatsApp enquiries or walk-in mentions, and whether the broadcasts got replies.
```

## Credits

The idea of tying each planned piece to a reason and keeping a balance
of proven and experimental items is adapted from the `content-strategy`
skill in coreyhaines31/marketingskills
(https://github.com/coreyhaines31/marketingskills), MIT License. The
Malaysian seasonal calendar, time-based planning, and skill mapping were
written for this project.
