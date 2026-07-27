---
name: ad-performance-analyser
description: Explains raw ad platform data (reach, impressions, clicks, CTR, CPC, conversions, spend) in plain English, identifies what's working and what isn't, and suggests improvement actions. Use when the founder pastes in ad data and wants it interpreted, not just summarised.
---

# Ad Performance Analyser

## When to use this skill

Use when the founder pastes raw ad data from Facebook Ads Manager, Google
Ads, or a similar platform and wants it explained and interpreted — what
each metric means, what's working, what isn't, and why.

## Required inputs

- Raw ad data (reach, impressions, clicks, CTR, CPC, conversions, spend —
  whatever subset is available)

## Process

1. Read `BRAND.md` style notes — every metric must be explained in plain
   English the first time it appears (e.g. "CTR, or how many people click
   your ad after seeing it").
2. Use only the metrics actually pasted in — mark any metric not provided
   as "Not available" rather than estimating it.
3. Tag the pasted platform data as `[EXTERNAL]` since it originates
   outside this system.
4. Identify what's working and what's underperforming by comparing the
   metrics against each other (e.g. high impressions but low CTR suggests
   a creative or targeting issue, not a reach issue) — reasoning must be
   grounded in the actual numbers given, not assumed.
5. Recommend up to 3 specific improvement actions tied directly to the
   diagnosed issue.
6. Comparison to industry benchmarks is only included if the founder
   supplies a benchmark figure — per the no-go list, never fabricate
   engagement or platform performance figures, including benchmark data.

## Output format

```
Ad Performance Analysis — [date]

[EXTERNAL] Raw data reviewed: [as pasted]

Metric explanations:
- [Metric]: [value] — [plain-English meaning]

What's working: [observation tied to specific numbers]

What's underperforming: [observation tied to specific numbers, with likely
reason]

Improvement actions:
1. [action]
2. [action]
3. [action]

Benchmark comparison: [only if founder supplied one; otherwise "Not
available — no benchmark was provided"]

Note: Draft only — review before publishing.
```

## Example

**Input:** "Reach: 12,000. Impressions: 18,500. Clicks: 90. CTR: 0.49%.
CPC: RM3.20. Conversions: 2. Spend: RM288."

**Output:**
```
Ad Performance Analysis — 2026-07-27

[EXTERNAL] Raw data reviewed: Reach 12,000, Impressions 18,500, Clicks 90,
CTR 0.49%, CPC RM3.20, Conversions 2, Spend RM288.

Metric explanations:
- Reach (12,000): the number of unique people who saw the ad.
- CTR (0.49%): click-through rate, or how many people clicked the ad after
  seeing it — under 1% is generally on the low side.
- CPC (RM3.20): cost per click, what was paid each time someone clicked.
- Conversions (2): the number of people who completed the desired action
  after clicking.

What's working: Reach and impressions suggest the ad is being delivered to
a reasonably sized audience without an obvious delivery problem.

What's underperforming: CTR at 0.49% is low, meaning most people who saw
the ad didn't click — this typically points to the creative or the offer
not resonating, rather than a targeting/reach issue, since reach itself
was healthy. Only 2 conversions from 90 clicks also suggests a gap between
the ad's promise and what happens after the click.

Improvement actions:
1. Test a different ad creative or headline to see if CTR improves —
   the low click rate is the clearest bottleneck here.
2. Review the landing experience after the click, since conversion rate
   from clicks (2/90) is also low.
3. Narrow the targeting if reach is broad but engagement is weak, to
   reach a more relevant audience.

Benchmark comparison: Not available — no benchmark was provided.

Note: Draft only — review before publishing.
```
