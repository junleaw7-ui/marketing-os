---
name: cross-platform-adaptation
summary: Turns one finished post into versions for other platforms, keeping every fact the same.
example: Turn this Instagram caption into a WhatsApp broadcast and a TikTok caption: "Buka puasa sets are back from tonight! Murtabak, dates and sirap bandung, RM15 per set, from 6pm. Walk in or WhatsApp to reserve."
description: Turns one finished piece of a Malaysian SME's content (a caption, script, carousel, or broadcast) into versions for other platforms — Instagram, Facebook, TikTok, WhatsApp, LinkedIn, Xiaohongshu — keeping every fact the same, and suggests spacing them over 1-2 weeks. Use after content exists, not for new content.
tier: fully-autonomous
stage: generate
buildsOn: video-production
replaces: Rewriting the same post by hand for every platform, or posting identical text everywhere.
---

# Cross-Platform Adaptation

## When to use this skill

Use when a Malaysian SME owner has one finished piece of content and wants
it reworked for other platforms, so each version suits where it's posted.

## Required inputs

- The original content (pasted, or attached with "Reference a prior draft")
- The original platform
- Target platforms: Instagram / Facebook / TikTok / WhatsApp broadcast or
  Status / LinkedIn / Xiaohongshu (XHS)
  (another platform the owner names, such as Telegram or X, also works;
  treat it like a short Facebook text post)
- Optional: language per platform (e.g. English on LinkedIn, mixed on
  TikTok, Chinese on XHS). If not given, follow the active `BRAND.md`.

If the original content or target platforms are missing, ask for them
instead of guessing.

## Process

1. Read the active `BRAND.md` and the `MEMORY.md` entries provided.
2. Keep every fact exactly as in the original: prices, dates, times,
   offers, product names, worded the same way ("RM15" never becomes
   "from RM15"; "tonight" never becomes "this week"). Adapting changes
   format and tone, never substance. Never add claims, terms, or qualities.
3. Rework for each platform:

   | Platform   | How to adapt                                                                 |
   |------------|------------------------------------------------------------------------------|
   | Instagram  | Visual first; caption supports the photo or Reel; 3-8 hashtags               |
   | Facebook   | Conversational, like talking to regulars; 0-3 hashtags                       |
   | TikTok     | Turn it into a short video idea or script outline; ad text under 100 characters |
   | WhatsApp   | Short broadcast that names the business first; ends with an opt-out line    |
   | LinkedIn   | Professional and warm; one clear takeaway; suits B2B or hiring topics        |
   | XHS        | Practical, review-style note with a title and tips; often in Chinese          |

4. Give each version its own opening line rather than repeating the
   original's.
5. Flag when a platform doesn't suit the content (e.g. a casual promo on
   LinkedIn) instead of forcing it, and suggest skipping it.
6. If the owner wants Chinese for XHS but the brand guide doesn't cover
   it, note that Chinese drafts should be checked by the owner for tone.
7. Suggest an order and spacing across 1-2 weeks so the same content
   doesn't land everywhere on the same day.
8. Avoid AI-sounding lines (no "it's not X, it's Y", in BM no "bukan X,
   tapi Y").

## Connected apps

This skill never schedules or posts. To schedule a finished post, the
owner marks it ready and uses Schedule… on it in Drafts, where they pick
the exact text, time and photo themselves. If the brief asks to schedule,
say so in one line.

## Output format

```
Cross-Platform Adaptation — [original platform] to [targets]
Original: [one-line recap]
Facts kept: [prices, dates, offers carried over]

[Platform 1]:
[adapted content]

[Platform 2]:
[adapted content]

Skip: [platform and reason, or "None"]
Suggested order: [e.g. Day 1 Instagram, Day 3 WhatsApp, Day 7 Facebook]
Note: Draft only — review before publishing.
```

## Maturity ladder

- **Human-led**: rewriting the same content by hand for each platform.
- **Human-assisted**: not the target design — reformatting finished
  content for known platform norms is mechanical enough to automate fully.
- **Fully autonomous** (this skill's tier): every finished piece comes
  with platform versions and a posting order attached.

## Example

**Input:** Original (Instagram caption): "Starting Monday, our weekday
breakfast set: kaya butter toast, two half-boiled eggs and kopi, RM9.90,
8am-11am. Jom singgah!" Targets: WhatsApp, Facebook, LinkedIn.

**Output:**
```
Cross-Platform Adaptation — Instagram to WhatsApp, Facebook, LinkedIn
Original: Instagram caption announcing the RM9.90 weekday breakfast set from Monday
Facts kept: RM9.90; kaya butter toast, two half-boiled eggs, kopi; weekdays 8am-11am; starts Monday

WhatsApp:
Hi from Sunrise Cafe! ☕ From Monday, our weekday breakfast set is here: kaya butter toast, two half-boiled eggs and kopi for *RM9.90*, 8am to 11am. See you soon!
Reply STOP if you'd prefer not to get updates from us.

Facebook:
New for weekday mornings: kaya butter toast, two half-boiled eggs and kopi, RM9.90. Starting Monday, 8am to 11am. Jom singgah before work!

Skip: LinkedIn — a breakfast promo doesn't suit it; keep LinkedIn for hiring or business news.
Suggested order: Day 1 Instagram, Day 2 WhatsApp, Day 5 Facebook
Note: Draft only — review before publishing.
```

## Credits

Repurposing one piece into several platform-specific versions, each with
its own hook, and spreading them over 1-2 weeks are adapted from the
`social` skill in coreyhaines31/marketingskills
(https://github.com/coreyhaines31/marketingskills), MIT License. The
Malaysian platform mix (WhatsApp, Xiaohongshu) and language guidance were
written for this project.
