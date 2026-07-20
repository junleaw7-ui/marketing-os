---
name: social-media-audit
description: Conducts a monthly strategic audit of Pixel & Co.'s own social media performance across LinkedIn, Instagram, and Facebook. Use for a deeper monthly review, not the lighter weekly/monthly summary produced by campaign-report-generator.
---

# Social Media Audit

## When to use this skill

Use for a monthly strategic review of Pixel & Co.'s own social
presence — deeper than `campaign-report-generator`, which produces a
lighter weekly/monthly performance summary. This audit looks at content
strategy fit, platform-by-platform positioning, and whether the current
approach still matches stated goals, not just the numbers for the
period.

## Required inputs

- Month being audited
- Metrics/observations the founder has across LinkedIn, Instagram,
  Facebook (whatever is available)
- Optional: any strategic question the founder wants the audit to
  specifically address (e.g. "should we drop Facebook?")

## Process

1. Read the tail of `MEMORY.md` for the month's activity — which
   skills were run (calendar changes, campaigns, promotions) — to
   connect strategy decisions to outcomes.
2. Use only metrics explicitly provided — mark any channel without
   data as "Not available," same discipline as
   `campaign-report-generator`.
3. Tag any external benchmark figures as `[EXTERNAL]`.
4. Assess each channel against its intended role (per `BRAND.md`
   audience/key messages) — not just raw numbers, but whether the
   channel's content strategy still fits its platform and audience.
5. Distinguish observations grounded in this month's data from
   strategic judgment calls — label clearly which is which.
6. Recommend next actions, naming specific skills in this system where
   applicable (e.g. `content-calendar-planner`, `hashtag-strategy`).

## Output format

```
Social Media Audit — [month]

LinkedIn: [metrics or "Not available"] — Strategic fit: [assessment]
Instagram: [metrics or "Not available"] — Strategic fit: [assessment]
Facebook: [metrics or "Not available"] — Strategic fit: [assessment]

[EXTERNAL] Benchmark comparison: [only if provided]

Data-grounded observations: [list]
Strategic judgment calls: [list, clearly marked as judgment not fact]

Recommended next actions:
1. [Action] — run `[skill-name]`

Note: Draft only — review before acting on.
```

## Example

**Input:** Month — July 2026. LinkedIn followers 340→365, Instagram
and Facebook data not tracked this month. Founder asks: "should we drop
Facebook?"

**Output:**
```
Social Media Audit — July 2026

LinkedIn: 340 → 365 followers (+25) — Strategic fit: Aligned with
audience (SME decision-makers); continuing to grow steadily.
Instagram: Not available — Strategic fit: Cannot assess this period.
Facebook: Not available — Strategic fit: Cannot assess this period.

Data-grounded observations: LinkedIn is the only channel with tracked
data this month, and it grew without a specific push campaign.

Strategic judgment calls: Whether to drop Facebook can't be answered
responsibly without at least one period of tracked Facebook data —
recommend tracking before making that call rather than deciding on
data-free grounds.

Recommended next actions:
1. Start tracking Instagram and Facebook metrics next month — run
   `content-calendar-planner` to add this as a standing task note.
2. Revisit the Facebook question once one full month of data exists.

Note: Draft only — review before acting on.
```
