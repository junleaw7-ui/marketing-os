---
name: trending-topic-scanner
description: Summarises trending topics relevant to Pixel & Co.'s content strategy from founder-provided material. Use when the founder wants to check trends for content ideas, not for generating a post directly.
---

# Trending Topic Scanner

## When to use this skill

Use when the founder wants a summary of trending topics relevant to
Pixel & Co.'s audience (Malaysian SME marketing, small business
growth) to inform upcoming content. This is a research skill — it
identifies angles, it does not draft the post itself (use
`social-post-generator` or `carousel-creator` afterward).

## Required inputs

- Source material: trends, articles, or posts the founder has noticed
  or pasted in. If no source material is provided and no live search
  capability is available in the current environment, say so
  explicitly rather than fabricating trends.
- Optional: specific platform or sector focus

## Process

1. Read the tail of `MEMORY.md` to avoid re-flagging a trend already
   acted on recently.
2. Work only from material actually provided — never invent a "trending
   topic" that wasn't in the source material or founder's description.
3. Tag any trend sourced from outside this system as `[EXTERNAL]`.
4. For each trend identified, note why it's relevant to Pixel & Co.'s
   audience specifically, not just that it's generically popular.
5. Suggest a content angle per trend, but leave the actual drafting to
   the relevant content skill.

## Output format

```
Trending Topic Summary — [date]

1. [EXTERNAL] [Trend] — Relevance: [why it matters to our audience]
   Suggested angle: [content idea, not full draft]
2. ...

Note: Draft only — review before publishing. Trends based only on
material provided; no live search was performed.
```

## Example

**Input:** Founder pastes a note: "Saw a few SME LinkedIn posts this
week about AI tools for small business — seems to be getting traction."

**Output:**
```
Trending Topic Summary — 2026-07-19

1. [EXTERNAL] SME owners discussing AI tools for small business on
   LinkedIn — Relevance: directly overlaps with our audience's
   interests and our own service angle (we use AI-assisted workflows
   ourselves).
   Suggested angle: A post on "what AI marketing tools are actually
   worth an SME's time" — practical, not hype-driven, in line with our
   no-fluff positioning.

Note: Draft only — review before publishing. Trends based only on
material provided; no live search was performed.
```
