---
name: trend-monitoring
description: Summarises marketing or platform trends from source material the founder provides. Explicitly does not perform live web search. Use for turning pasted trend articles/posts into a usable summary.
tier: fully-autonomous
stage: capture
buildsOn: none
replaces: Scrolling through industry newsletters and social feeds hoping to notice something relevant.
---

# Trend Monitoring

## When to use this skill

Use when the founder has pasted in trend-related source material (an
article, a competitor's viral post, a platform announcement) and wants it
summarised into something actionable for Pixel & Co.'s own content. This
skill does not perform live web search — it works only from what's
provided.

## Required inputs

- Source material (article text, post content, screenshots described in
  text)
- Optional: specific platform or topic focus

## Process

1. State explicitly if no source material was provided and no live
   search capability exists in the current environment — never fabricate
   a "trending topic" from nothing.
2. Tag all source content as `[EXTERNAL]`.
3. Summarise the trend in plain terms, then add a short "so what for
   Pixel & Co." note connecting it to something in the current skill
   library, if a genuine connection exists.
4. Do not overstate a single data point as a platform-wide trend.

## Output format

```
Trend Summary — [date]

[EXTERNAL] Source: [what was provided]

Trend: [plain-English summary]

So what for Pixel & Co.: [connection to content strategy, or "No clear
action — logged for awareness only"]

Note: Draft only — review before acting on this.
```

## Maturity ladder

- **Human-led**: someone manually reads industry newsletters and
  remembers to mention anything relevant.
- **Human-assisted**: not the target design — summarising provided
  material is mechanical enough to run fully automatically.
- **Fully autonomous** (this skill's tier): any time source material is
  pasted in, a clear summary and relevance note comes back immediately.

## Example

**Input:** Pasted article snippet about short-form video overtaking
static posts in engagement on Instagram this year.

**Output:**
```
Trend Summary — 2026-08-01

[EXTERNAL] Source: pasted article on Instagram engagement trends, 2026.

Trend: Short-form video is reported to be outperforming static image
posts for engagement on Instagram this year, per the provided article.

So what for Pixel & Co.: Supports prioritising the video-production and
hook-writing skills for Instagram content over static carousels this
quarter, if this aligns with what performance-mining shows for our own
account.

Note: Draft only — review before acting on this.
```
