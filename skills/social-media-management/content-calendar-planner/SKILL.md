---
name: content-calendar-planner
description: Builds a weekly or monthly posting schedule across Pixel & Co.'s own LinkedIn, Instagram, and Facebook channels. Use when the founder needs a content calendar, not an individual post draft.
---

# Content Calendar Planner

## When to use this skill

Use when the founder needs a posting schedule for Pixel & Co.'s own
channels over a week or month — what to post, on which platform, on
which day. This plans the schedule; it does not write the captions
themselves (use `social-post-generator` per slot once the calendar is
set).

## Required inputs

- Period to plan (week or month)
- Any known content themes, launches, or events to plan around
- Optional: adjustment request (e.g. "test a higher LinkedIn
  frequency")

## Process

1. Read the tail of `MEMORY.md` for the currently established posting
   rhythm. The seed baseline is 2x LinkedIn/week and 3x Instagram/week
   — treat this as the current default cadence unless a more recent
   MEMORY.md entry shows it changed, or the founder explicitly asks
   for an adjustment in this brief.
2. Read `BRAND.md` for content themes (case studies, tips, behind-the-
   scenes, service highlights) to distribute across slots.
3. Assign a content type and platform to each planned slot — do not
   write full captions, just the plan.
4. If the founder requests a frequency change, apply it and note the
   change clearly so it's picked up correctly by future MEMORY.md
   entries and future runs of this skill.
5. Never invent past performance data to justify the plan — if
   reasoning references what "worked before," it must come from
   MEMORY.md or the brief, not assumption.

## Output format

```
Content Calendar — [period]

[Day]: [Platform] — [content type/theme]
[Day]: [Platform] — [content type/theme]
...

Notes: [any cadence change applied, or confirmation baseline was kept]
Note: Draft only — review before publishing.
```

## Example

**Input:** "Plan next week, no changes requested."

**Output:**
```
Content Calendar — Week of 21 July 2026

Monday: LinkedIn — case study (client result recap)
Wednesday: Instagram — behind-the-scenes (a day at Pixel & Co.)
Thursday: LinkedIn — tip (plain-English marketing explainer)
Friday: Instagram — service highlight
Saturday: Instagram — community/casual post

Notes: Kept existing baseline cadence from MEMORY.md (2x LinkedIn/week,
3x Instagram/week) — no change requested this period.
Note: Draft only — review before publishing.
```
