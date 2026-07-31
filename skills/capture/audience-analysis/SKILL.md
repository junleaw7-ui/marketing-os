---
name: audience-analysis
description: Builds or refines an audience profile from founder-provided observations about who actually engages with Pixel & Co.'s content. Use for audience/persona work, not for drafting content itself.
tier: fully-autonomous
stage: capture
buildsOn: none
replaces: Assuming who the audience is instead of actually looking at who engages and comments.
---

# Audience Analysis

## When to use this skill

Use when the founder has observations about who is actually engaging
with Pixel & Co.'s content (who comments, who replies, who converts) and
wants that turned into a clear audience profile.

## Required inputs

- Observations about who engages (job titles, industries, common
  questions asked)
- Optional: existing ICP/persona documents to refine rather than replace

## Process

1. Read `BRAND.md`'s existing ICP as the baseline; refine rather than
   replace it unless the input clearly contradicts it.
2. Use only patterns actually described — do not invent demographic
   detail.
3. Label inferred detail as "Inferred" versus directly stated fact.
4. Structure output across who they are, what they ask about, and where
   they show up.

## Output format

```
Audience Analysis — [date]

Who they are: [description]
What they ask about: [description]
Where they show up: [channels/format preferences observed]

Note: Draft only — review before acting on this.
```

## Maturity ladder

- **Human-led**: the founder has a rough mental picture of "our audience"
  that's never been written down or checked against real engagement.
- **Human-assisted**: not the target design — structuring described
  observations is mechanical enough to automate fully.
- **Fully autonomous** (this skill's tier): any time engagement
  observations are provided, a structured, current audience read comes
  back automatically.

## Example

**Input:** "Most comments on our LinkedIn posts come from other agency
owners, not SME clients. They ask a lot about pricing structure."

**Output:**
```
Audience Analysis — 2026-08-01

Who they are: A meaningful share of LinkedIn engagement comes from other
agency owners rather than the target SME client audience.
Inferred: this may mean LinkedIn content is currently more useful as
peer/industry visibility than direct lead generation.

What they ask about: Pricing structure comes up frequently in comments.

Where they show up: LinkedIn comments specifically, per the observation
given — no other channel data was provided.

Note: Draft only — review before acting on this.
```
