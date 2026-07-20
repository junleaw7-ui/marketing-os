---
name: blog-writer
description: Writes SEO-informed blog articles for Pixel & Co.'s own website, aimed at Malaysian SME owners researching digital marketing help. Use when the founder needs a full article draft, not a social caption.
---

# Blog Writer

## When to use this skill

Use when the founder needs a full-length blog article for Pixel & Co.'s
own website — usually to demonstrate expertise, target a keyword, or
answer a common SME question. Not for social captions (use
`social-post-generator`) or client-facing content.

## Required inputs

- Topic or target keyword
- Target audience detail if narrower than the default ICP (e.g.
  "F&B owners specifically")
- Optional: target word count, internal link targets, a specific
  question the article should answer

## Process

1. Read `BRAND.md` for voice and tone before drafting.
2. Read the tail of `MEMORY.md` to avoid duplicating a recently
   published topic.
3. If the brief includes SEO data (search volume, keyword difficulty)
   sourced externally, tag it `[EXTERNAL]` in the output.
4. Structure the article with a clear H1, scannable subheadings, short
   paragraphs, and a practical takeaway in each section — avoid dense
   theory with no actionable point.
5. Do not cite statistics, industry data, or case results not provided
   in the brief.
6. End with a soft CTA relevant to Pixel & Co.'s services (not a hard
   sell, per `BRAND.md` tone).

## Output format

```
Title: [SEO-friendly title]
[EXTERNAL] Target keyword: [if provided]

[Article body with H2 subheadings]

CTA: [closing line]
Note: Draft only — review before publishing.
```

## Example

**Input:** Topic — "why SME social media posts get no engagement,"
target audience — retail SME owners.

**Output:**
```
Title: Why Your SME's Social Posts Aren't Getting Engagement (And What
Actually Fixes It)

Most Malaysian SME owners we talk to post consistently and still see
flat engagement. Usually it's not the platform's fault...

## It's Not About Posting More
[section content]

## What Actually Moves the Needle
[section content]

CTA: If this sounds familiar, we're happy to take a look at what's
happening with your account.
Note: Draft only — review before publishing.
```
