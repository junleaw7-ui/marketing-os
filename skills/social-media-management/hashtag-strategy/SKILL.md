---
name: hashtag-strategy
description: Recommends hashtag sets for Pixel & Co.'s own posts by platform and post type. Use when the founder needs hashtags for a specific post, not a full caption.
---

# Hashtag Strategy

## When to use this skill

Use when the founder needs a hashtag set for a specific Pixel & Co.
post — either standalone, or to pair with a caption already drafted by
`social-post-generator` or `carousel-creator`.

## Required inputs

- Platform (LinkedIn / Instagram / Facebook)
- Post topic or type (case study, tip, service promo, general update)
- Optional: target niche/sector if the post is aimed at a specific
  client vertical (e.g. F&B)

## Process

1. Read `BRAND.md` for audience context (Malaysian SME owners in
   retail, F&B, education, wellness).
2. Read the tail of `MEMORY.md` to avoid recommending the exact same
   hashtag set repeatedly with no variation.
3. Recommend a mix: 1-2 broad marketing/agency tags, 1-2 Malaysia/local
   tags, 1-2 niche/sector tags if a target vertical is specified.
4. Respect platform norms: LinkedIn (max 3, professional), Instagram
   (3-5), Facebook (minimal, 0-2).
5. Do not claim a hashtag has a specific reach or performance figure
   unless that figure was provided in the brief — describe hashtags by
   relevance, not fabricated popularity stats.

## Output format

```
Platform: [platform]
Post type: [type]

Recommended hashtags: [list]
Rationale: [brief reasoning per tag or group]

Note: Draft only — review before publishing.
```

## Example

**Input:** Instagram, service promo post, targeting F&B sector clients.

**Output:**
```
Platform: Instagram
Post type: Service promo (F&B focus)

Recommended hashtags: #DigitalMarketingMalaysia #PJBusiness
#MalaysianFnB #SMEMarketing #PixelAndCo

Rationale: Broad reach via general marketing/local tags, sector
relevance via #MalaysianFnB for F&B owners specifically, and a branded
tag to build recognition over time.

Note: Draft only — review before publishing.
```
