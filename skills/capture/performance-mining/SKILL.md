---
name: performance-mining
description: Mines founder-provided historical performance numbers for patterns — which angles, formats, or timing actually performed — to feed downstream content skills. Use when the founder has real numbers to analyse, not for generating new content.
tier: fully-autonomous
stage: capture
buildsOn: none
replaces: Numbers sitting in a spreadsheet or platform dashboard that nobody has time to actually look back through for patterns.
---

# Performance Mining

## When to use this skill

Use when the founder has real historical performance numbers (post
engagement, email open rates, ad results) and wants patterns pulled out
of them — which angles, formats, or posting times actually performed
better. This is an analysis skill; it does not draft new content itself.

## Required inputs

- Raw performance data as the founder has it (even partial/messy data is
  fine)
- The period the data covers

## Process

1. Read the tail of `MEMORY.md` to cross-reference which skill/content
   angle produced which entries, where the founder's data allows that
   link to be made.
2. Use only the numbers actually provided — mark any comparison that
   would require data not given as "Not available" rather than
   estimating.
3. Identify patterns only where the data genuinely supports them (e.g.
   at least a few data points pointing the same direction) — flag
   single-data-point "patterns" as anecdotal, not a trend.
4. Tag the raw data as `[EXTERNAL]` since it originates outside this
   system's own reasoning.
5. Output findings in a form downstream skills (e.g. hook-writing) can
   act on directly — specific, not vague.

## Output format

```
Performance Mining — [period]

[EXTERNAL] Data reviewed: [summary of what was provided]

Patterns found:
1. [pattern] — Evidence: [specific data points]. Strength: [trend/anecdotal]
2. [pattern] — Evidence: [...]. Strength: [...]

Not available: [any comparison the founder asked for that the data can't support]

Note: Draft only — review before acting on these findings.
```

## Maturity ladder

- **Human-led**: the founder eyeballs a spreadsheet occasionally, if at
  all, and rarely surfaces a clean pattern.
- **Human-assisted**: not the target design for this skill — mining raw
  numbers into patterns is a mechanical task suited to full automation
  once real data is supplied.
- **Fully autonomous** (this skill's tier): every time performance data is
  supplied, patterns are pulled automatically and made available to
  content-generation skills like hook-writing and ad-creative.

## Example

**Input:** "LinkedIn posts in July: case study posts got 40-60 reactions,
tip posts got 15-20. Both posted Tuesdays."

**Output:**
```
Performance Mining — July 2026

[EXTERNAL] Data reviewed: LinkedIn engagement for July, split by post
format (case study vs tip), all posted on Tuesdays.

Patterns found:
1. Case-study-format posts outperform tip posts on LinkedIn (40-60 vs
   15-20 reactions) — Evidence: consistent gap across the July posts
   described. Strength: trend (consistent direction across multiple
   posts).
2. Tuesday posting time — Evidence: only day tested this period.
   Strength: anecdotal (no comparison day provided, so timing itself
   isn't confirmed as a factor).

Not available: Comparison against non-Tuesday posting times, since none
were provided.

Note: Draft only — review before acting on these findings.
```
