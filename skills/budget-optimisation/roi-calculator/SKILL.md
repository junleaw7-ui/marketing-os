---
name: roi-calculator
description: Calculates CPC, CPL, CPA, revenue generated, ROAS, and net ROI percentage from ad spend and results, with a plain-English verdict on whether the campaign was worth it. Use when the founder has actual campaign numbers to evaluate.
---

# ROI Calculator

## When to use this skill

Use when the founder has real spend and results figures from a completed
or in-progress campaign and wants the return calculated and explained in
plain English. This skill only calculates from numbers actually given —
it does not estimate or forecast results.

## Required inputs

- Total spend
- Results (clicks, leads, or sales — whichever is available)
- Average sale value
- Close rate (if converting leads to sales)

## Process

1. Use only the figures explicitly provided — if a figure needed for a
   calculation (e.g. average sale value) is missing, state that specific
   metric as "Not calculable — missing [figure]" rather than assuming a
   value.
2. Calculate each metric using standard formulas:
   - CPC = spend / clicks
   - CPL = spend / leads
   - CPA = spend / sales (or leads × close rate, if sales count isn't
     directly given)
   - Revenue = sales × average sale value
   - ROAS = revenue / spend
   - Net ROI % = ((revenue - spend) / spend) × 100
3. Show the calculation, not just the result, so the founder can verify
   it.
4. Give a plain-English verdict on whether the campaign was worth it
   based strictly on the calculated numbers — do not soften a genuinely
   poor result to sound more positive, and do not overstate a good result
   beyond what the numbers show.
5. Explain each metric in plain terms the first time it's used (e.g.
   "CPC, or cost per click") per `BRAND.md` style notes.

## Output format

```
ROI Calculation — [date]

Inputs: Spend [x], Results [x], Average sale value [x], Close rate [x if
given]

CPC (cost per click): [value or "Not calculable"] — calculation: [shown]
CPL (cost per lead): [value or "Not calculable"] — calculation: [shown]
CPA (cost per acquisition): [value or "Not calculable"] — calculation: [shown]
Revenue generated: [value] — calculation: [shown]
ROAS (return on ad spend): [value] — calculation: [shown]
Net ROI: [percentage] — calculation: [shown]

Verdict: [plain-English assessment of whether the campaign was worth it,
based only on these numbers]

Note: Draft only — review before publishing.
```

## Example

**Input:** Spend RM500, 10 leads, 3 sales, average sale value RM800.

**Output:**
```
ROI Calculation — 2026-07-27

Inputs: Spend RM500, Results 10 leads / 3 sales, Average sale value RM800

CPC (cost per click): Not calculable — click data not provided.
CPL (cost per lead): RM50 — calculation: RM500 / 10 leads.
CPA (cost per acquisition): RM166.67 — calculation: RM500 / 3 sales.
Revenue generated: RM2,400 — calculation: 3 sales × RM800.
ROAS (return on ad spend): 4.8x — calculation: RM2,400 / RM500.
Net ROI: 380% — calculation: ((RM2,400 - RM500) / RM500) × 100.

Verdict: Based on these numbers, this campaign was strongly profitable —
every RM1 spent returned RM4.80 in revenue. Worth continuing or scaling
cautiously, though a single campaign's result isn't enough on its own to
confirm this performance will repeat.

Note: Draft only — review before publishing.
```
