---
name: ad-creative
description: Drafts ad copy and visual direction for a paid campaign, informed by performance-mining patterns where available. Use for paid ad creative specifically, not organic post captions.
tier: human-assisted
stage: generate
buildsOn: performance-mining
replaces: Writing ad copy blind, without reference to what's actually converted before.
---

# Ad Creative

## When to use this skill

Use when paid ad creative (copy + visual direction) is needed for a
specific campaign or offer.

## Required inputs

- The offer or goal of the campaign
- Platform (Facebook/Instagram/Google, etc.)
- Optional: performance-mining findings on what's converted before

## Process

1. Read `BRAND.md` and the no-go list — ad copy is a common place
   overpromising creeps in; apply extra scrutiny here.
2. If performance-mining findings are supplied, reference which pattern
   the creative draws on.
3. Produce both ad copy (headline + body + CTA) and visual direction.
4. Never guarantee a specific ad result (leads, conversions) in the copy
   or in the brief itself.

## Output format

```
Ad Creative — [offer], [platform]

Headline: [headline]
Body: [body copy]
CTA: [call to action]

Visual direction: [description]

Note: Draft only — review before launching; a human should approve ad
spend and targeting regardless of creative quality.
```

## Maturity ladder

- **Human-led**: ad copy written from scratch with no reference to past
  performance.
- **Human-assisted** (this skill's tier): a full creative draft is
  generated informed by known performance patterns; a human still
  approves before any spend, per this system's draft-only policy.
- **Fully autonomous**: not implemented — this system never has
  permission to launch or spend on ads directly (see settings.json
  permission framework); creative drafting stays human-assisted by
  design.

## Example

**Input:** Offer — free 30-minute marketing audit. Platform — Facebook.
Performance-mining note — case-study angles outperform generic tip posts.

**Output:**
```
Ad Creative — Free 30-minute marketing audit, Facebook

Headline: Is Your Marketing Actually Working?
Body: Most SME owners are doing something — but aren't sure what's
actually moving the needle. Get a free, no-obligation 30-minute audit of
your current marketing and a straight read on what's working and what
isn't.
CTA: Book Your Free Audit

Visual direction: Case-study-style framing per the performance pattern
noted — consider a simple before/after style graphic rather than a
generic stock image.

Note: Draft only — review before launching; a human should approve ad
spend and targeting regardless of creative quality.
```
