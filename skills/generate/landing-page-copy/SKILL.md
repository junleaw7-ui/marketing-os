---
name: landing-page-copy
description: Writes landing page copy (headline, subheadline, body sections, CTA) for a specific offer, informed by a chosen hook. Use for a dedicated landing page, not a social caption.
tier: fully-autonomous
stage: generate
buildsOn: hook-writing
replaces: Staring at a blank landing-page builder trying to write headline copy that doesn't sound like every other agency's page.
---

# Landing Page Copy

## When to use this skill

Use when a landing page is needed for a specific offer (e.g. the free
marketing audit, a lead magnet).

## Required inputs

- The offer being promoted
- Chosen hook or headline direction
- Any specific proof points or details to include (no numbers invented)

## Process

1. Read `BRAND.md` for voice and no-go list — landing pages are a common
   place overpromising creeps in, so this needs particular care.
2. Structure output as headline, subheadline, 2-3 body sections
   explaining the offer, and a closing CTA section.
3. Use only proof points and details actually provided — flag missing
   detail with a placeholder rather than inventing it.
4. Never guarantee a specific outcome from taking the offer.

## Output format

```
Landing Page Copy — [offer]

Headline: [headline]
Subheadline: [subheadline]

Body:
[section 1]
[section 2]

CTA section: [closing copy + button text]

Note: Draft only — review before publishing.
```

## Maturity ladder

- **Human-led**: landing page copy written from scratch per offer.
- **Human-assisted**: a full draft generated for the founder to refine
  and approve before it goes live.
- **Fully autonomous** (this skill's tier): complete landing page copy
  produced directly from the offer details and a chosen hook.

## Example

**Input:** Offer — free 30-minute marketing audit. Hook — "Most SME
marketing has 3 fixable problems. Let's find yours."

**Output:**
```
Landing Page Copy — Free 30-Minute Marketing Audit

Headline: Most SME Marketing Has 3 Fixable Problems. Let's Find Yours.
Subheadline: A free, no-obligation 30-minute audit of your current
marketing — what's working, what isn't, and what to fix first.

Body:
You're already doing marketing. The question is whether it's working as
hard as it could be. In 30 minutes, we'll look at your current channels
and give you a straight read — no sales pitch attached.

This is for Malaysian SME owners who want a second opinion before
spending more on marketing that isn't clearly working yet.

CTA section: Book your free audit — no obligation, no hard sell.
[Book My Free Audit]

Note: Draft only — review before publishing.
```
