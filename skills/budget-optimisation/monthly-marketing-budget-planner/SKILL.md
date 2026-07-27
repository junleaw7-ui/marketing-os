---
name: monthly-marketing-budget-planner
description: Recommends a total monthly marketing budget as a percentage of revenue and a split between paid, organic, content, and tools, based on revenue, growth target, current spend, and business type. Use for overall monthly budget planning, not a single-campaign budget.
---

# Monthly Marketing Budget Planner

## When to use this skill

Use when the founder wants a recommended overall monthly marketing budget
and allocation — not a single ad campaign's budget (see
`ad-budget-planner` for that).

## Required inputs

- Monthly revenue
- Growth target
- Current marketing spend
- Business type (B2B or B2C)

## Process

1. Use general, widely-cited marketing-spend-as-percentage-of-revenue
   ranges as a reference point (commonly cited ranges are roughly 5-12%
   for maintaining current growth and higher for aggressive growth
   targets) — present this as general industry guidance, not a stat
   specific to Pixel & Co. or any named source, and do not cite a
   precise fabricated percentage as if it were a verified figure for this
   business.
2. Adjust the recommended range based on the stated growth target
   (higher growth targets generally warrant a higher percentage) and
   business type (B2C often skews more toward paid/content, B2B often
   skews more toward targeted/relationship-based spend) — frame these as
   general patterns, not guarantees.
3. Compare the recommended range to current spend and state whether
   current spend is under, within, or above the suggested range.
4. Recommend a split across paid, organic, content, and tools based on
   the business type and growth target, with a priority order for where
   to spend first if budget is limited.
5. Never state a recommended budget as certain to produce a specific
   growth outcome, per the no-go list.

## Output format

```
Monthly Marketing Budget Plan — [date]

Inputs: Monthly revenue [x], Growth target [x], Current spend [x],
Business type [x]

Recommended budget range: [x]% - [x]% of monthly revenue (general industry
guidance, not a guaranteed figure)

Current spend assessment: [under/within/above the suggested range]

Recommended split:
- Paid: [x]%
- Organic: [x]%
- Content: [x]%
- Tools: [x]%

Priority spending order: [1st, 2nd, 3rd... if budget is limited]

Note: Draft only — review before adopting.
```

## Example

**Input:** Monthly revenue RM35,000, growth target "moderate growth,"
current spend RM1,500/month, B2B (agency serving other businesses).

**Output:**
```
Monthly Marketing Budget Plan — 2026-07-27

Inputs: Monthly revenue RM35,000, Growth target moderate growth, Current
spend RM1,500/month, Business type B2B

Recommended budget range: Roughly 6%-10% of monthly revenue is a commonly
cited general range for businesses pursuing moderate growth — this is
general industry guidance, not a figure specific to Pixel & Co., and
actual needs vary by business and market.

Current spend assessment: RM1,500/month is approximately 4.3% of monthly
revenue — below the suggested range, which may be limiting growth pace
relative to the stated moderate growth target.

Recommended split:
- Paid: 30%
- Organic: 30%
- Content: 30%
- Tools: 10%

For a B2B agency, relationship-driven organic and content (case studies,
referral-worthy work) often carry more weight than paid alone, so paid
spend is balanced rather than dominant here.

Priority spending order: 1st, content (case studies/proof points that
support both organic and paid); 2nd, organic consistency; 3rd, paid to
extend reach once content exists to support it.

Note: Draft only — review before adopting.
```
