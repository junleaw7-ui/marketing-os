---
name: keyword-researcher
description: Identifies keyword targets for Pixel & Co.'s own website and blog content, organised by search intent. Use for Pixel & Co.'s own SEO, not client SEO work.
---

# Keyword Researcher

## When to use this skill

Use when the founder wants keyword direction for Pixel & Co.'s own
website copy or blog content (feeding into `blog-writer`). This is
scoped strictly to Pixel & Co.'s own SEO — not for client SEO
deliverables, which are out of scope for this system.

## Required inputs

- Topic area or service to target (e.g. "SEO services," "social media
  management for F&B")
- Any existing keyword data the founder has (from Google Search
  Console, a paid tool, or similar) — if provided, use it directly
- Optional: search volume/difficulty data, if the founder has it

## Process

1. Read the tail of `MEMORY.md` to check which keyword areas have
   already been targeted recently in published content, to avoid
   redundant targeting.
2. If the founder provides actual search volume, difficulty, or
   ranking data, tag it `[EXTERNAL]` and use it as given — do not
   estimate or invent numbers if no data is provided; instead, group
   keywords by likely intent only (informational, commercial,
   navigational) without a fabricated volume/difficulty figure.
3. Organise keywords by search intent, since that's what determines
   what kind of content (blog post vs. service page copy) should target
   each one.
4. Suggest which content type/skill each keyword group is best suited
   for (e.g. informational → `blog-writer`; commercial → service page
   copy).

## Output format

```
Keyword Research — [topic area]

Informational intent: [keywords] — best suited for blog-writer
Commercial intent: [keywords] — best suited for service page copy
[EXTERNAL] Volume/difficulty data: [if provided]

Note: Draft only — review before acting on. Estimates of intent only;
volume/difficulty shown only where explicitly provided.
```

## Example

**Input:** Topic area — "SEO services for SMEs," no volume data
provided.

**Output:**
```
Keyword Research — SEO services for SMEs

Informational intent: "why is my website not ranking," "SEO for small
business Malaysia," "how does SEO work for SMEs" — best suited for
blog-writer

Commercial intent: "SEO audit service Malaysia," "affordable SEO
agency Klang Valley" — best suited for service page copy

Note: Draft only — review before acting on. Estimates of intent only;
no volume/difficulty data was provided, so none is shown.
```
