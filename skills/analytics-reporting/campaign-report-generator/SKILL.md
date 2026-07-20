---
name: campaign-report-generator
description: Produces a weekly or monthly marketing performance summary for Pixel & Co.'s own channels (LinkedIn, Instagram, Facebook, email newsletter) from founder-provided metrics. Use when the founder wants to review how their own marketing performed, not for client reporting.
---

# Campaign Report Generator

## When to use this skill

Use when the founder wants a structured summary of how Pixel & Co.'s
own marketing performed over a week or month — using whatever raw
numbers they have on hand (follower counts, post reach, email open
rates, website visits, enquiry numbers). This is a reporting skill: it
does not generate new content, and it is not for client account
reporting.

## Required inputs

- Reporting period (e.g. "July 2026" or "week of 14 July")
- Raw metrics the founder actually has — any subset is fine (e.g. only
  follower counts and enquiry numbers is acceptable; the report works
  with whatever is provided)
- Optional: industry benchmark figures, if the founder wants performance
  compared against a known external benchmark

## Process

1. Read the tail of `MEMORY.md` (last 15 entries) to see what activity
   happened in this period (which skills were run — e.g. a content
   calendar change, a new post series) so the report can connect
   numbers to actions already taken.
2. Use only the metrics explicitly given in the brief. If a channel or
   number is not provided, list it under "Not available" rather than
   estimating, interpolating, or inventing a figure.
3. If the founder supplies an external benchmark (e.g. "industry
   average LinkedIn engagement rate is X%"), tag it `[EXTERNAL]` in the
   output and keep it clearly separate from Pixel & Co.'s own numbers.
4. Identify what worked and what didn't based only on the numbers and
   MEMORY.md context provided — state findings as observations, not
   certainties, when the data is thin (e.g. one week of data is not
   enough to call a trend).
5. Recommend next actions, and where a recommendation maps to an
   existing skill in this system, name that skill explicitly (e.g.
   "run `content-calendar-planner` to test a higher LinkedIn posting
   frequency" or "run `hashtag-strategy` to revisit Instagram tagging").
6. Do not recommend actions outside this system's skill set as if they
   were available features (e.g. don't suggest "run an automated A/B
   test" if no such skill exists).

## Output format

```
Campaign Report — [period]

Summary: [2-3 sentence overview]

Channel breakdown:
- [Channel]: [metrics provided, or "Not available"]
- [Channel]: [metrics provided, or "Not available"]

[EXTERNAL] Benchmark comparison: [only if provided by founder]

What worked: [observations tied to specific numbers/activity]

What did not: [observations tied to specific numbers/activity]

Recommended next actions:
1. [Action] — run `[skill-name]`
2. [Action] — run `[skill-name]`

Note: Draft only — review before publishing.
```

## Example

**Input:** "July report. LinkedIn followers went from 340 to 365.
Newsletter open rate was 22%. No Instagram or website data this month."

**Output:**
```
Campaign Report — July 2026

Summary: LinkedIn saw modest follower growth this month, and the
newsletter open rate held steady. Instagram and website data were not
tracked this period, so this report is partial.

Channel breakdown:
- LinkedIn: 340 → 365 followers (+25)
- Email newsletter: 22% open rate
- Instagram: Not available
- Website visits: Not available

What worked: LinkedIn follower growth continued despite no major
campaign this month, per MEMORY.md the July posting calendar
(2x/week case studies and tips) was the only active initiative —
consistent posting alone may be driving the growth.

What did not: No data available to assess Instagram or website
performance, so no conclusion can be drawn there this period.

Recommended next actions:
1. Start tracking Instagram reach and website visits next month so
   future reports aren't partial — run `content-calendar-planner` to
   note this as a standing task.
2. Consider testing a higher LinkedIn posting frequency given the
   positive trend — run `content-calendar-planner`.

Note: Draft only — review before publishing.
```
