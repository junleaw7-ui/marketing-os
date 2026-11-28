---
name: performance-mining
summary: Looks at your numbers (likes, WhatsApp enquiries, sales) and tells you what is working, with the maths shown.
example: October: Raya promo post got 40 WhatsApp messages, the kopi Reel got 2,300 views and 11 messages, normal photo posts got about 5 each. What worked?
description: Finds patterns in the real numbers a Malaysian SME owner provides (Meta Business Suite, TikTok, Shopee/Lazada, WhatsApp enquiries, walk-ins), showing every calculation and marking weak evidence as anecdotal, then points to what to try next. Use when the owner has numbers to look at, not for drafting content.
tier: fully-autonomous
stage: capture
buildsOn: none
replaces: Numbers sitting in Meta Business Suite, the Shopee seller centre, or a notebook of WhatsApp orders that nobody has time to look back through.
---

# Performance Mining

## When to use this skill

Use when a Malaysian SME owner has real numbers from their own marketing
or sales (post reach and likes, follower counts, WhatsApp enquiries,
Shopee or Lazada orders, walk-ins, email opens) and wants to know what
they show: which posts, formats, days, or offers did better. It analyses;
it does not draft new content.

## Required inputs

- The numbers, as the owner has them. Partial or messy data is fine:
  screenshots described in words, a pasted table, or notes like "the Raya
  post got about 30 WhatsApp messages"
- The period they cover
- Optional: what the owner wants to know (e.g. "which posts bring
  WhatsApp orders?")

If no numbers are given, ask for them instead of guessing.

## Process

1. Read the active `BRAND.md` and the `MEMORY.md` entries provided, to link
   results to what was posted where the owner's data allows it.
2. Use only the numbers given. Mark any comparison that needs data not
   provided as "Not available" rather than estimating.
3. Show every calculation, e.g. "365 − 340 = 25 new followers (25 ÷ 340 =
   7.4% growth)". Round percentages to one decimal place.
4. Only compare like with like: the same period length, the same kind of
   number. A rate (e.g. enquiries per post) must use a numerator and
   denominator from the same period. Don't compare a week with a month.
5. Small-number caution: a pattern seen in fewer than about three posts,
   or a difference of a handful of enquiries, is **anecdotal**, not a
   trend. Say so plainly; small businesses often have small numbers, and
   that's fine.
6. Prefer the numbers that matter to the business (WhatsApp enquiries,
   orders, walk-ins) over likes and reach, and say which one each pattern
   is about.
7. Tag the owner's data `[EXTERNAL]`, since it comes from outside this
   system.
8. Turn each pattern into a specific next step and the skill that drafts
   it (e.g. "two more close-up food photo posts — caption-writing").
   Never promise the next step will repeat the result.

## Connected apps

If the prompt has an AD RESULTS block, it was computed by the dashboard:
use its figures exactly and never recalculate them. Judge each kind of
campaign by its own number: views by cost per 1,000 people reached,
visits by cost per click, chats by cost per chat, sales by ROAS. Never
judge a views or visits campaign by sales. Say that Shopee sales are not
in Meta's figures. If the block says SAMPLE AD ACCOUNT, say the ad
figures are sample numbers, not the business's.


If the prompt lists connected apps, read the owner's numbers from them
before asking for numbers: list the tables or sheets, then read the ones
that match the period and platform in the brief. Cite the table or sheet
each number came from. If the data is labelled as demo data, say so. If
nothing matches the period, say what was available and ask for the rest.
This skill only reads; it never saves anything to an app.

## Output format

```
Performance Mining — [period]

[EXTERNAL] Data reviewed: [summary of what was provided]

Calculations:
- [each calculation, shown step by step]

Patterns found:
1. [pattern] — Evidence: [specific numbers]. Strength: [trend / anecdotal]
2. [...]

What to try next:
1. [specific step] — Skill: [skill name]

Not available: [comparisons the data can't support, or "None"]
Note: Draft only — review before publishing.
```

## Maturity ladder

- **Human-led**: the owner eyeballs the numbers occasionally, if at all,
  and rarely surfaces a clear pattern.
- **Human-assisted**: not the target design for this skill — turning raw
  numbers into patterns is a mechanical task suited to full automation
  once real data is supplied.
- **Fully autonomous** (this skill's tier): every time numbers are
  supplied, patterns are pulled out and passed to content skills like
  hook-writing and ad-creative.

## Example

**Input:** October, Instagram: 3 close-up food photo posts brought 9, 11
and 7 WhatsApp enquiries. 2 cafe interior posts brought 2 and 3.
Followers went from 410 to 432.

**Output:**
```
Performance Mining — October 2026

[EXTERNAL] Data reviewed: WhatsApp enquiries for 5 Instagram posts (3 food close-ups, 2 interior shots) and follower counts at the start and end of October.

Calculations:
- Food close-ups: 9 + 11 + 7 = 27 enquiries over 3 posts = 9.0 per post
- Interior shots: 2 + 3 = 5 enquiries over 2 posts = 2.5 per post
- Followers: 432 − 410 = 22 new followers (22 ÷ 410 = 5.4% growth)

Patterns found:
1. Food close-ups brought more WhatsApp enquiries than interior shots (9.0 vs 2.5 per post) — Evidence: all three food posts beat both interior posts. Strength: trend, though based on only 5 posts.
2. Follower growth of 5.4% in October — Evidence: one month of counts. Strength: anecdotal (no earlier month to compare).

What to try next:
1. Make the next two posts food close-ups and note their enquiries — Skill: caption-writing
2. Test a food close-up as a short video — Skill: script-writing

Not available: which posts the new followers came from; enquiries that became orders.
Note: Draft only — review before publishing.
```

## Credits

The rules to compute figures explicitly rather than estimate them, keep
rate numerators and denominators in the same period, and argue each
recommendation from the stated goal are adapted from the `analytics`
skill in coreyhaines31/marketingskills
(https://github.com/coreyhaines31/marketingskills), MIT License. The
Malaysian SME data sources and small-number guidance were written for
this project.
