---
name: pricing-vs-margin-checker
description: Checks whether a service/product price and planned ad spend are sustainable given cost to deliver and target margin — calculates gross margin, maximum allowable CPA, and break-even point. Use before committing ad budget to promote a specific priced offer.
---

# Pricing vs Margin Checker

## When to use this skill

Use when the founder wants to confirm that a specific price point can
sustainably support paid ad spend, given the cost to deliver and a target
margin — before committing budget to promote that offer.

## Required inputs

- Service/product price
- Cost to deliver
- Target margin
- Planned ad spend

## Process

1. Use only the figures provided — do not assume an industry-standard
   cost or margin if the founder hasn't stated one.
2. Calculate:
   - Gross margin = price - cost to deliver
   - Gross margin % = (gross margin / price) × 100
   - Maximum allowable CPA = gross margin × (1 - target margin buffer, if
     specified; otherwise use full gross margin as the ceiling and state
     this assumption clearly)
   - Break-even point = planned ad spend / gross margin (number of sales
     needed to break even on the spend)
3. State plainly whether the planned ad spend is sustainable against the
   margin, and why.
4. Do not guarantee that the break-even point will be reached — this is a
   feasibility calculation, not a sales forecast.

## Output format

```
Pricing vs Margin Check — [date]

Inputs: Price [x], Cost to deliver [x], Target margin [x], Planned ad
spend [x]

Gross margin: [value] ([percentage]%)
Maximum allowable CPA: [value] — [assumption stated if applicable]
Break-even point: [number] sales needed to cover the planned ad spend

Sustainability assessment: [is the plan sustainable given these numbers,
and why]

Recommendations: [specific, tied to the numbers]

Note: Draft only — review before publishing.
```

## Example

**Input:** Price RM1,200, cost to deliver RM400, target margin 50%,
planned ad spend RM600.

**Output:**
```
Pricing vs Margin Check — 2026-07-27

Inputs: Price RM1,200, Cost to deliver RM400, Target margin 50%, Planned
ad spend RM600

Gross margin: RM800 (66.7%)
Maximum allowable CPA: RM400 — assuming the 50% target margin must be
preserved even after ad spend, so CPA should not exceed half of gross
margin (RM800 × 50%).
Break-even point: 1 sale needed to cover the RM600 ad spend at this margin
level (RM800 gross margin per sale covers the spend after fewer than 1
sale).

Sustainability assessment: The plan is sustainable — gross margin per sale
comfortably exceeds the planned ad spend, and even a modest conversion
rate should recover the spend while preserving the target margin.

Recommendations: Given the healthy margin, there's room to test a higher
ad spend if lead volume from RM600 proves insufficient, without
threatening the 50% target margin — recalculate maximum allowable CPA if
spend is increased.

Note: Draft only — review before publishing.
```
