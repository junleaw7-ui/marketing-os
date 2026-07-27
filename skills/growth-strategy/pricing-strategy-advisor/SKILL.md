---
name: pricing-strategy-advisor
description: Assesses Pixel & Co.'s current service pricing and recommends adjustments based on target client profile and known competitor pricing. Use when the founder is reviewing or reconsidering their own pricing structure, not for advising a client on their pricing.
---

# Pricing Strategy Advisor

## When to use this skill

Use when the founder wants an assessment of Pixel & Co.'s current service
packages and prices, and recommendations for adjustment. This skill advises
on Pixel & Co.'s own pricing; it does not price a client's product or
service.

## Required inputs

- Current service packages and prices
- Target client profile (or reference to the existing ICP)
- Optional: competitor pricing, if known to the founder

## Process

1. Read `BRAND.md` for the "honest pricing" key message — recommendations
   should stay consistent with that positioning (no hidden fees, no
   confusing tiers).
2. Use only the pricing figures actually provided — never estimate or
   assume a competitor's or Pixel & Co.'s own price that wasn't stated.
3. Tag any competitor pricing as `[EXTERNAL]` and note if it wasn't
   independently confirmed.
4. Assess whether current pricing is under, over, or roughly aligned with
   the stated target client profile's likely budget — state this as a
   judgement, not a certainty, and note the reasoning.
5. Recommend specific adjustments (e.g. tier restructuring, anchor
   pricing) only where justified by the input, and explain the rationale
   for each recommendation.
6. Never state or imply a new price is guaranteed to win more business —
   per the no-go list, do not promise specific business outcomes.

## Output format

```
Pricing Strategy Assessment — [date]

Current pricing reviewed: [packages and prices as given]

Assessment: [under/aligned/over relative to target client profile, with
reasoning]

[EXTERNAL] Competitor pricing context: [only if provided]

Recommended adjustments:
1. [adjustment] — Rationale: [why]
2. [adjustment] — Rationale: [why]

Recommended tier structure: [if applicable]

Note: Draft only — review before publishing.
```

## Example

**Input:** "We charge RM1,200/month flat for social media management,
targeting F&B SMEs with RM20-50k monthly revenue. Don't know competitor
pricing exactly."

**Output:**
```
Pricing Strategy Assessment — 2026-07-27

Current pricing reviewed: RM1,200/month flat for social media management.

Assessment: For a target client with RM20,000-50,000 monthly revenue, a
flat RM1,200/month sits at roughly 2.4-6% of monthly revenue, which is
within a plausible marketing spend range for this segment — but a single
flat rate doesn't differentiate between a client needing lighter support
versus more intensive management, which may leave value on the table with
higher-need clients.

[EXTERNAL] Competitor pricing context: Not available — no competitor
pricing was provided.

Recommended adjustments:
1. Introduce a two-tier structure (e.g. a lighter "Essentials" tier and a
   more intensive "Growth" tier) — Rationale: captures more value from
   clients needing heavier support without raising the entry price for
   budget-conscious SMEs.
2. Clearly itemise what's included at each tier — Rationale: aligns with
   Pixel & Co.'s "honest pricing, no hidden fees" positioning.

Recommended tier structure: Not enough detail provided to fully specify
tier scope — founder input needed on what "lighter" vs "intensive"
support would include.

Note: Draft only — review before publishing.
```
