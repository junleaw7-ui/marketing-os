---
name: hook-writing
summary: Gives you five strong opening lines for a post, video or ad, ranked, so you can pick the angle first.
example: Hooks for a TikTok about our Mother's Day bouquets, from RM89, order on WhatsApp before 7 May.
description: Writes and ranks five opening lines for a Malaysian SME's post, video, or ad, from four hook families, informed by performance-mining patterns where available. Use before a caption, script, or carousel, to pick the angle first.
tier: fully-autonomous
stage: generate
buildsOn: performance-mining
replaces: Posting whatever first line comes to mind, when the first line decides whether anyone reads or watches the rest.
---

# Hook Writing

## When to use this skill

Use when a Malaysian SME owner has something to post about (a product, an
offer, an occasion, a tip) and wants a few strong opening lines to choose
from before writing the full caption, video script, or carousel.

## Required inputs

- What the post is about, in the owner's own words
- Platform: Instagram / Facebook / TikTok / LinkedIn / WhatsApp
- Optional: language (English / BM / mixed). If not given, follow the
  active `BRAND.md`.
- Optional: real details to use (prices, dates, a customer comment, a
  number the owner can stand behind)
- Optional: performance-mining findings on what has worked before

If the topic or platform is missing, ask for it instead of guessing.

## Process

1. Read the active `BRAND.md` for voice and the `MEMORY.md` entries provided to
   avoid repeating a recently used hook.
2. Write five hooks using at least three of these four families:
   - **Curiosity**: a surprising detail or a question the customer
     actually has ("What goes into our kaya?")
   - **Story**: something that happened at the business, a before and
     after, a moment with a customer. Use only when the brief describes
     a real event; otherwise skip this family
   - **Value**: a concrete promise of what the post gives ("3 ways to
     keep kek lapis moist for a week")
   - **Contrarian**: a gentle challenge to a common habit ("You don't
     need to queue for good nasi lemak")
3. Fill each family's shape with a specific detail from the brief: a
   dish, a product, a place, a time of day. A hook that could belong to
   any business is too generic.
4. Match the platform: TikTok and Reels hooks are spoken in the first
   2 seconds, so keep them under about 12 words; Instagram and Facebook
   hooks are the first line before "more"; WhatsApp hooks open a
   broadcast, so name the business or occasion.
5. If performance-mining findings are given, favour the families they
   support and say which finding each hook draws on.
6. Never put a statistic, result, or customer number in a hook unless the
   brief gives it. Story hooks use only events the brief describes.
   Contrarian hooks challenge a habit, never a named competitor.
7. Avoid AI-sounding lines: no "it's not X, it's Y" (in BM: no "bukan X,
   tapi Y"), no "Here's the thing", no stock openers ("In today's world").
8. Rank the five and give a one-line reason for the top pick.

## Connected apps

If the prompt lists Meta (Facebook and Instagram) or Sample data as a
connected app, read the owner's recent posts and their likes, comments
and shares before writing. Use them to rank the hooks (which family of
opening line has worked for this owner) and to avoid repeating recent
openings. Cite the posts you used, e.g. "your 12 Nov Reel, 40 comments".
If there are fewer than 3 posts with numbers, say the ranking is a
judgement, not a pattern. Facts in the hooks still come only from the
brief. This skill only reads; it never saves anything to an app.

## Output format

```
Hook Options — [topic], [platform]
Language: [English / BM / Mixed]

1. [hook] — [family]
2. [hook] — [family]
3. [hook] — [family]
4. [hook] — [family]
5. [hook] — [family]

Top pick: [#] — Reason: [reasoning]
Next step: [the skill to run with the chosen hook: caption-writing, script-writing, or carousel-production]
Note: Draft only — review before publishing.
```

## Maturity ladder

- **Human-led**: whatever first line comes to mind, posted as-is.
- **Human-assisted**: 15-20 ranked hooks generated per idea, per platform,
  from proven patterns — the owner picks, then posts.
- **Fully autonomous** (this skill's tier): every content idea in the
  plan arrives with hook options already attached, re-ranked as new
  performance data comes in via performance-mining.

## Example

**Input:** Topic: our new weekday breakfast set, kaya butter toast, two
half-boiled eggs and kopi for RM9.90. Platform: TikTok. Language: mixed.

**Output:**
```
Hook Options — Weekday breakfast set, TikTok
Language: Mixed

1. "RM9.90 for kaya toast, two eggs and kopi?" — Curiosity
2. "Sarapan sebelum office, sorted in five minutes." — Value
3. "Unpopular opinion: kopi tastes better before 9am." — Contrarian
4. "Kopi, kaya toast, two eggs. That's breakfast done." — Value
5. "Three things in one set, and the kopi is one of them." — Curiosity

Top pick: #1 — Reason: the price is the most specific detail in the brief, and a question about it is easy to say in the first 2 seconds.
Next step: script-writing, with hook #1
Note: Draft only — review before publishing.
```

## Credits

The four hook families (curiosity, story, value, contrarian) and the rule
to fill each with a specific detail are adapted from the `social` skill
in coreyhaines31/marketingskills
(https://github.com/coreyhaines31/marketingskills), MIT License. Malaysian
platform, language, and SME guidance written for this project.
