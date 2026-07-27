---
name: campaign-budget-optimiser
description: Assesses whether a running campaign is on track and recommends reallocating remaining budget across channels based on performance so far. Use mid-campaign when the founder wants to adjust spend before it ends.
---

# Campaign Budget Optimiser

## When to use this skill

Use mid-campaign, when the founder has spend and results data so far and
wants a recommendation on how to allocate the remaining budget for the
rest of the campaign. This is distinct from `ad-budget-planner` (used
before a campaign starts) and `roi-calculator` (a one-time full
calculation) — this skill is about adjusting an active campaign.

## Required inputs

- Spend to date
- Results to date
- Days remaining
- Remaining budget
- Performance by channel (if running on multiple channels)

## Process

1. Use only the performance figures actually given for each channel — do
   not estimate a channel's performance that wasn't reported.
2. Assess "on track" based only on what the founder states as their goal
   or expectation; if no target was given, state that on-track status
   can't be determined without one, rather than assuming a benchmark.
3. Identify which channel(s) are performing better or worse relative to
   each other (using the metrics given, e.g. CPL, CPA) and recommend
   increasing spend on stronger channels, pausing or reducing weaker
   ones.
4. Project final results only as an estimate based on the current run
   rate — clearly label it as a projection, not a guarantee.
5. Keep the recommendation actionable and specific to the remaining
   budget and days — don't recommend a reallocation that exceeds the
   stated remaining budget.

## Output format

```
Campaign Budget Optimisation — [date]

Status so far: Spend [x] of [total], [x] days remaining, [x] remaining
budget

On-track assessment: [assessment, or "Cannot be determined — no target
was provided"]

Channel performance:
| Channel | Spend to date | Results to date | Assessment |
|---|---|---|---|

Recommendation: [increase/pause/reduce, by channel]

Projected final results: [estimate, clearly labelled as a projection]

Note: Draft only — review before publishing.
```

## Example

**Input:** Spend RM800 of RM1,500 total. 5 days remaining, RM700
remaining. Facebook: RM500 spent, 8 leads. Instagram: RM300 spent, 2
leads. Goal was 20 leads total.

**Output:**
```
Campaign Budget Optimisation — 2026-07-27

Status so far: Spend RM800 of RM1,500, 5 days remaining, RM700 remaining
budget

On-track assessment: At 10 leads with 5 days and RM700 left, hitting the
20-lead goal would require a similar or better pace to continue — current
pace suggests the campaign is behind target.

Channel performance:
| Channel | Spend to date | Results to date | Assessment |
|---|---|---|---|
| Facebook | RM500 | 8 leads (RM62.50/lead) | Performing notably better |
| Instagram | RM300 | 2 leads (RM150/lead) | Underperforming relative to Facebook |

Recommendation: Shift a larger share of the remaining RM700 toward
Facebook (e.g. RM500 Facebook / RM200 Instagram) given its stronger
cost-per-lead so far, rather than an even split.

Projected final results: This is a rough projection only — if Facebook's
current rate holds, the reallocated remaining budget could add
approximately 8 more leads, landing short of the 20-lead goal at around
18 total. Actual results may vary.

Note: Draft only — review before publishing.
```
