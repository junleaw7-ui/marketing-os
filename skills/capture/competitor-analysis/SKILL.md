---
name: competitor-analysis
description: Analyses competitor content or positioning from material the founder provides. Use for a structured competitor read, not for generating Pixel & Co.'s own content.
tier: fully-autonomous
stage: capture
buildsOn: none
replaces: Occasionally glancing at a competitor's Instagram and forming a vague impression that's never written down.
---

# Competitor Analysis

## When to use this skill

Use when the founder wants a structured read on a competitor's content or
positioning, based on material they've pasted in or described. This is a
research skill, not a content-generation skill.

## Required inputs

- Competitor name and pasted source material (posts, site copy, pricing
  pages)
- Optional: a specific question to focus the analysis on

## Process

1. Read the tail of `MEMORY.md` to avoid re-reporting a finding as new.
2. Work only from material actually provided — never infer a
   competitor's pricing, results, or strategy that wasn't stated.
3. Tag all competitor-sourced content as `[EXTERNAL]`.
4. Separate confirmed facts from inference, as with the existing
   competitor-research pattern in this system.
5. Never mock or disparage the competitor — factual, analytical tone
   only, per `BRAND.md`.

## Output format

```
Competitor Analysis — [competitor], [date]

[EXTERNAL] Findings:
1. [fact] — Inference: [what it might mean for Pixel & Co., if applicable]

Note: Draft only — review before acting on this.
```

## Maturity ladder

- **Human-led**: occasional, unstructured glances at a competitor's
  public presence with nothing written down.
- **Human-assisted**: not the target design — structuring provided
  material is mechanical enough to automate fully.
- **Fully autonomous** (this skill's tier): any time competitor material is
  pasted in, a structured, factual analysis comes back immediately.

## Example

**Input:** Competitor name + 3 pasted Instagram captions showing a new
"SEO starter package" at a stated price.

**Output:**
```
Competitor Analysis — [Competitor], 2026-08-01

[EXTERNAL] Findings:
1. Competitor is promoting a fixed-price "SEO starter package" across 3
   recent posts — Inference: may be testing productised, fixed-price
   offers rather than custom quotes.

Note: Draft only — review before acting on this.
```
