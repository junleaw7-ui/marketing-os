---
name: ad-budget-planner
description: Splits a total ad budget across channels and weeks, recommends a campaign objective per platform, and flags if the budget is too low for the stated goal. Use when planning ad spend for Pixel & Co.'s own promotion, before a campaign starts.
---

# Ad Budget Planner

## When to use this skill

Use when the founder has a total ad budget for Pixel & Co.'s own
promotion and needs it split across channels and weeks before launching.
This skill plans the budget; it does not analyse results after the fact
(see `ad-performance-analyser` or `campaign-budget-optimiser` for that).

## Required inputs

- Total budget
- Campaign goal (e.g. leads, awareness, enquiries)
- Available channels
- Campaign duration

## Process

1. Split the stated budget across the given channels and weeks in
   proportion to the stated goal — do not invent channels or platforms
   not listed as available.
2. Recommend one campaign objective per platform appropriate to the
   stated goal (e.g. lead generation objective for an enquiries goal),
   using general platform-objective knowledge, not fabricated platform
   data.
3. If the total budget is clearly too low to produce meaningful results
   over the stated duration and channel spread (e.g. under typical
   minimum daily spend thresholds), state this explicitly as a warning
   rather than silently producing a plan that won't work.
4. Provide a realistic outcome projection framed as a range or estimate,
   not a guarantee — per the no-go list, never promise a specific result.
5. Never fabricate specific reach, click, or conversion numbers as if
   they were confirmed — clearly label any projection as an estimate.

## Output format

```
Ad Budget Plan — [date]

Total budget: [amount] over [duration]
Goal: [goal]

Budget split:
| Channel | Weekly spend | Objective |
|---|---|---|
| [channel] | [amount] | [objective] |

Budget warning: [state if budget is too low, or "None — budget appears
workable for the stated goal and duration"]

Estimated outcome range: [rough estimate, clearly labelled as an estimate]

Note: Draft only — review before publishing.
```

## Example

**Input:** Budget RM500 total, over 2 weeks, goal is enquiries, channels
are Facebook and Instagram.

**Output:**
```
Ad Budget Plan — 2026-07-27

Total budget: RM500 over 2 weeks
Goal: Enquiries

Budget split:
| Channel | Weekly spend | Objective |
|---|---|---|
| Facebook | RM150 | Leads objective |
| Instagram | RM100 | Leads objective |

Budget warning: RM500 over 2 weeks across two platforms is on the low end
for a leads objective — results are likely to be limited in volume. This
may be better suited as a small test than a primary lead source.

Estimated outcome range: This is a rough estimate only, not a guarantee —
at this spend level, expect a modest number of enquiries rather than a
high-volume result. Actual performance depends on creative, targeting, and
audience response.

Note: Draft only — review before publishing.
```
