---
name: marketing-insight-generator
description: Turns raw founder-provided data (sales enquiries, website visits, social metrics) into actionable recommendations for Pixel & Co.'s own marketing. Use for the "so what does this mean" interpretation layer, not for raw reporting.
---

# Marketing Insight Generator

## When to use this skill

Use when the founder has raw numbers (enquiries, website visits, social
metrics, or similar) and wants interpretation and recommendations, not
just a formatted report. This is distinct from
`campaign-report-generator` (structures a report) and `social-media-audit`
(monthly strategic channel review) — this skill's job is specifically
the interpretive "so what" layer connecting numbers to action.

## Required inputs

- Raw data points the founder has (any subset — enquiries, visits,
  social metrics, whatever is available)
- Optional: a specific question the founder wants answered from the
  data (e.g. "why did enquiries drop last week")

## Process

1. Read the tail of `MEMORY.md` for recent activity that could explain
   patterns in the data (e.g. a campaign launch, a posting frequency
   change).
2. Use only the data actually provided — never fill a gap with an
   assumed or industry-average figure unless explicitly tagged
   `[EXTERNAL]` and given by the founder.
3. Look for correlations between MEMORY.md activity and the data
   provided, but state these as possible explanations, not confirmed
   causes — a single data point rarely proves causation, and say so
   when the data is thin.
4. Produce specific, actionable recommendations — not generic advice
   like "post more consistently" without tying it to what the data
   actually shows.
5. Name specific skills in this system where a recommendation maps to
   one (e.g. `content-calendar-planner`, `campaign-planner`).

## Output format

```
Marketing Insight — [period/data described]

Data provided: [list of raw figures]
Observed pattern: [what the data shows]
Possible explanation: [tied to MEMORY.md activity if applicable —
labelled as possible, not confirmed]

Recommendations:
1. [specific action] — run `[skill-name]`

Note: Draft only — review before acting on. Explanations are
interpretive, not proven causal links from this data alone.
```

## Example

**Input:** "Enquiries dropped from 8 in June to 3 in July. Why?"

**Output:**
```
Marketing Insight — June vs July enquiries

Data provided: June enquiries = 8, July enquiries = 3.

Observed pattern: Enquiries dropped by more than half month-over-month.

Possible explanation: Per MEMORY.md, no promotion or campaign ran in
July (the last active promotion was the June newsletter feature) — the
drop may partly reflect the absence of active outbound activity that
month rather than a demand or market issue, though this can't be
confirmed from two data points alone.

Recommendations:
1. Run a deliberate campaign this month rather than relying on organic
   activity — run `campaign-planner` to structure it.
2. Track enquiries against specific activity going forward (which week
   a promotion ran vs. which didn't) so future insight has more to work
   with than two monthly totals.

Note: Draft only — review before acting on. Explanations are
interpretive, not proven causal links from this data alone.
```
