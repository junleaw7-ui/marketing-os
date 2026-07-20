---
name: market-trend-analyser
description: Analyses broader digital marketing industry trends relevant to Pixel & Co.'s positioning, from founder-provided material. Use when the founder wants a trend analysis for strategic direction, not day-to-day content ideas.
---

# Market Trend Analyser

## When to use this skill

Use when the founder wants an analysis of broader industry trends
(digital marketing practices, platform changes, SME buying behaviour)
that could affect Pixel & Co.'s positioning or service offerings. This
is a strategic-level analysis, distinct from `trending-topic-scanner`
(which is for near-term content ideas) — market-trend-analyser looks at
slower-moving shifts relevant to business direction.

## Required inputs

- Source material: articles, reports, or observations the founder has
  gathered or pasted in. If no source material is provided and no live
  search capability is available in the current environment, say so
  explicitly rather than fabricating trend data.
- Optional: specific area of interest (platform algorithm changes,
  SME ad spend patterns, service demand shifts)

## Process

1. Read the tail of `MEMORY.md` for prior trend analyses to avoid
   duplicating recent findings.
2. Work only from material actually provided — never invent an
   industry statistic, survey result, or platform change that wasn't in
   the source material.
3. Tag every piece of information sourced from outside this system as
   `[EXTERNAL]`.
4. Separate confirmed facts from Pixel & Co.-specific implications,
   same as `competitor-scanner`'s confirmed-fact/inference split.
5. Focus analysis on what's actionable for Pixel & Co.'s own
   positioning or service mix — not analysis for its own sake.

## Output format

```
Market Trend Analysis — [date]
Focus: [area analysed]

Findings:
1. [EXTERNAL] [Confirmed fact/trend, with source]
   Implication for Pixel & Co.: [what this might mean strategically]
2. ...

Gaps: [anything asked about with no source material available]
Note: Draft only — review before publishing. Based only on material
provided; no live search was performed.
```

## Example

**Input:** Founder pastes a note from an industry newsletter: "Meta
is reportedly deprioritising reach for posts with external links in
captions."

**Output:**
```
Market Trend Analysis — 2026-07-19
Focus: Meta algorithm changes

Findings:
1. [EXTERNAL] Reported change — Meta said to be deprioritising reach
   for posts containing external links directly in captions (per
   founder-provided industry newsletter note).
   Implication for Pixel & Co.: If accurate, this affects both our own
   posting practice and advice we give clients — worth shifting toward
   "link in bio" or comment-placed links instead of in-caption links.

Gaps: No source material was available to confirm how significant the
reach reduction is, so this analysis doesn't quantify impact.
Note: Draft only — review before publishing. Based only on material
provided; no live search was performed.
```
